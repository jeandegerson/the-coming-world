-- Upgrade only the existing authenticated workshop actions. In-flight
-- baking jobs, existing inventories and world objects are left untouched.
do $migration$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
 if strpos(body,$old$'mill_return','bake_bread'$old$)=0 or strpos(body,$old$elsif op='bake_bread' then$old$)=0
    or strpos(body,$old$sku='flour' and place='bag'$old$)=0 then
   raise exception 'Unexpected bakery definition';
 end if;
 body:=replace(body,$old$'mill_return','bake_bread'$old$,$new$'mill_return','mix_dough','bake_bread'$new$);
 body:=replace(body,$old$elsif op='bake_bread' then
   if p.loft or p.started is not null or h.name is not null or (p.x-15.25)^2+(p.z-30.38)^2>5.5225 then raise exception 'Stand beside the bakery oven';end if;
   if exists(select from tcw.baker_jobs where owner=u) then raise exception 'Your bread is already baking';end if;
   delete from tcw.objects where id=p.hand and owner=u and sku='flour' and place='bag';
   if not found then raise exception 'Hold flour first';end if;
   insert into tcw.baker_jobs values(u,ms+(tcw.mill_rules()->>'bakeMs')::int,(tcw.mill_rules()->>'loaves')::int);
   select id into p.hand from tcw.objects where owner=u and place='bag' and sku='flour' order by id limit 1;
   dirty:=true;$old$,$new$elsif op='mix_dough' then
   -- The filled water crock is a permanent, freely used ingredient at
   -- the kneading station. Only owned flour in hand can be transformed.
   if p.loft or p.started is not null or h.name is not null
      or p.x not between 11.86 and 16.14 or p.z not between 28.35 and 33.55
      or (p.x-14.72)^2+(p.z-32.62)^2>5.5225 then raise exception 'Stand beside the kneading table';end if;
   update tcw.objects set sku='dough',remaining=1,origin='crafted',source_site='bakery'
     where id=p.hand and owner=u and sku='flour' and place='bag';
   if not found then raise exception 'Hold flour first';end if;
   dirty:=true;
 elsif op='bake_bread' then
   if p.loft or p.started is not null or h.name is not null
      or p.x not between 11.86 and 16.14 or p.z not between 28.35 and 33.55
      or (p.x-15.03)^2+(p.z-30.38)^2>5.5225 then raise exception 'Stand beside the bakery oven';end if;
   if exists(select from tcw.baker_jobs where owner=u) then raise exception 'Your bread is already baking';end if;
   delete from tcw.objects where id=p.hand and owner=u and sku='dough' and place='bag';
   if not found then raise exception 'Hold dough first';end if;
   insert into tcw.baker_jobs values(u,ms+(tcw.mill_rules()->>'bakeMs')::int,(tcw.mill_rules()->>'loaves')::int);
   select id into p.hand from tcw.objects where owner=u and place='bag' and sku='dough' order by id limit 1;
   dirty:=true;$new$);
 body:=replace(body,$old$'wool','wheat','flour')$old$,$new$'wool','wheat','flour','dough')$new$);
 if strpos(body,$new$set sku='dough'$new$)=0 or strpos(body,$new$Hold dough first$new$)=0 or strpos(body,$new$'wool','wheat','flour','dough'$new$)=0
 then raise exception 'Bakery migration did not match the installed function';end if;
 execute body;
end $migration$;
