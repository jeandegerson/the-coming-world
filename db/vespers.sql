-- Keep cell occupancy aligned with the five brothers' staggered rest periods.
do $change$
declare body text:=pg_get_functiondef('tcw.rhythm(integer,bigint)'::regprocedure);
begin
 body:=replace(body,'if t<0 then',$s$
 if i between 19 and 23 then
   s:=ms/1000-(i-19)*64;
   n:=floor(s/3600.0);
   t:=s-n*3600;
   x:=(n*7919+i*3253+1237+65521*4)%65521;
   rest:=120+x*x%65521%100;
   return case when t<rest then 0 when t<rest+10 or t>=3590 then 1 else 2 end;
 end if;
 if t<0 then$s$);
 if strpos(body,'i between 19 and 23')=0 then raise exception 'Unexpected rhythm';end if;
 execute body;
 body:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
 body:=replace(body,'sku in (''mint'',''sage''','sku in (''egg'',''mint'',''sage''');
 if strpos(body,'sku in (''egg'',''mint''')=0 then raise exception 'Unexpected food rules';end if;
 execute body;
end $change$;
update tcw.players p set started=null,rev=rev+1 where started is not null and exists
 (select from tcw.objects o where o.id=p.hand and o.owner=p.uid and o.sku='egg');
