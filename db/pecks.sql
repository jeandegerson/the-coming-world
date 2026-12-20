alter table tcw.objects add column pecks smallint not null default 0,add column last_peck bigint;
do $upgrade$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
 body:=replace(body,$a$delete from tcw.objects where place='floor' and not loft and sku in ('meat','fish','bread')
    and dropped_ms<=ms-8000 and id||'@'||dropped_ms=target and (x-p.x)^2+(z-p.z)^2<55^2;$a$,
 $a$update tcw.objects set pecks=pecks+1,last_peck=ms
    where place='floor' and not loft and sku in ('meat','fish','bread')
    and dropped_ms<=ms-4000 and coalesce(last_peck,0)<=ms-2100
    and id||'@'||dropped_ms||'@'||pecks=target and (x-p.x)^2+(z-p.z)^2 between 9 and 3025
    returning id into item.id;
  if found then delete from tcw.objects where id=item.id and pecks>=5;end if;$a$);
 body:=replace(body,$a$'dropped',dropped_ms$a$,$a$'dropped',dropped_ms,'pecks',pecks$a$);
 if body not like '%last_peck=ms%' or body not like '%''pecks'',pecks%' then raise exception 'Unexpected feeding rules';end if;
 execute body;
end $upgrade$;
