update tcw.dwellings set trade='Cook monk',tool='ladle' where key='home21';
insert into tcw.offers values
 (20,'mint',2,null,12,'Monastery',-14,82,10),
 (20,'sage',3,null,12,'Monastery',-14,82,10),
 (20,'liqueur',15,null,6,'Monastery',-20,82,14),
 (21,'stew',3,null,12,'Monastery',-25,82,8),
 (21,'pie',4,null,8,'Monastery',-25,82,8);
alter table tcw.offers add column made bigint default 0;
-- One cellar record for both counters. Replenish only during active work,
-- at most one unit per batch, with no catch-up for elapsed absences.
do $change$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
 body:=replace(body,'select * into offer from tcw.offers',$s$
   if vendor=21 and product='liqueur' then vendor:=20;end if;
   select * into offer from tcw.offers$s$);
 body:=replace(body,'case when product=''pie'' then 40000 else 1 end',
  'case when product in (''pie'',''stew'') then 40000 when product=''liqueur'' then 180000 else 1 end');
 body:=replace(body,'sku in (''meat'',''sword''','sku in (''mint'',''sage'',''meat'',''sword''');
 body:=replace(body,'set units=units+case when selling','set made=case when merchant in (20,21) and units=case kind when ''liqueur'' then 6 when ''pie'' then 8 else 12 end then ms else made end,units=units+case when selling');
 body:=replace(body,'return jsonb_build_object(''accepted''',$s$
 if (p.x+20)^2+(p.z-82)^2<625 and op='read' and tcw.rhythm(609,ms)=2 and tcw.rhythm(580,ms)=2 then
   update tcw.offers set units=units+1,made=ms
    where merchant in (20,21) and ms-made>=case when kind='liqueur' then 300000 else 90000 end
    and units<case kind when 'liqueur' then 6 when 'pie' then 8 else 12 end;
 end if;
 return jsonb_build_object('accepted'$s$);
 if strpos(body,'then vendor:=20')=0 or strpos(body,'then 180000 else 1')=0 or strpos(body,'ms-made')=0 or strpos(body,'''mint'',''sage''')=0 then
  raise exception 'Unexpected monastery trading rules';
 end if;
 execute body;
end $change$;
