alter table tcw.objects add column dropped_ms bigint;
do $upgrade$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
 body:=replace(body,$a$h.name is not null and op not in ('read','save','dismount','release')$a$,$a$h.name is not null and op not in ('read','save','dismount','release','scavenge')$a$);
 body:=replace(body,$a$'trade','chop'$a$,$a$'trade','scavenge','chop'$a$);
 body:=replace(body,$a$elsif op='chop' then$a$,$a$elsif op='scavenge' then
  delete from tcw.objects where place='floor' and not loft and sku in ('meat','fish','bread')
    and dropped_ms<=ms-8000 and id||'@'||dropped_ms=target and (x-p.x)^2+(z-p.z)^2<55^2;
 elsif op='chop' then$a$);
 body:=replace(body,$a$set loft=p.loft,place='floor',owner=null$a$,$a$set dropped_ms=ms,loft=p.loft,place='floor',owner=null$a$);
 body:=replace(body,$a$'z',z,'loft',loft)) from tcw.objects$a$,$a$'z',z,'loft',loft,'dropped',dropped_ms)) from tcw.objects$a$);
 body:=replace(body,$a$(60,'sword',20,$a$,$a$(0,'meat',2,'Innkeeper',5,14,18),(42,'meat',2,'Innkeeper',106,582,33),(60,'sword',20,$a$);
 body:=replace(body,$a$in ('sword','axe','map','rod'$a$,$a$in ('meat','sword','axe','map','rod'$a$);
 if body not like '%set dropped_ms=ms%' or body not like '%''dropped'',dropped_ms%' or body not like '%''scavenge'',''chop''%' or body not like '%''meat'',2%' then raise exception 'Unexpected floor rules';end if;
 execute body;
end $upgrade$;
