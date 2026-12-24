-- The two reserved negative hearth slots are the bakery's physical oven.
-- Use the existing world object, cooking deadline and atomic pickup logic;
-- old queued jobs retain their previously promised delivery.
do $migration$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
 old text:=$old$   if exists(select from tcw.baker_jobs where owner=u) then raise exception 'Your bread is already baking';end if;
   delete from tcw.objects where id=p.hand and owner=u and sku='dough' and place='bag';
   if not found then raise exception 'Hold dough first';end if;
   insert into tcw.baker_jobs values(u,ms+(tcw.mill_rules()->>'bakeMs')::int,(tcw.mill_rules()->>'loaves')::int);$old$;
 new text:=$new$   -- The unique hearth slot index also protects concurrent placement.
   -- Serialize only oven loading; the existing pickup locks each item.
   perform pg_advisory_xact_lock(194228);
   if exists(select from tcw.objects where hearth_id in (-1,-2)) then raise exception 'The oven is occupied; collect the bread first';end if;
   delete from tcw.objects where id=p.hand and owner=u and sku='dough' and place='bag';
   if not found then raise exception 'Hold dough first';end if;
   insert into tcw.objects(id,sku,place,owner,x,z,loft,remaining,origin,source_site,hearth_id,ready_ms,dropped_ms)
     select gen_random_uuid()::text,'bread','floor',null,15.22,z,false,40000,'crafted','bakery',slot,ms+(tcw.mill_rules()->>'bakeMs')::int,ms
     from (values (-1,30.17),(-2,30.59)) as slots(slot,z);$new$;
begin
 if strpos(body,old)=0 then raise exception 'Unexpected bakery definition';end if;
 body:=replace(body,old,new);
 -- Ordinary pickup is already forbidden before ready_ms and on an upper
 -- floor. Require the same ground-floor bakery bounds as placement.
 if strpos(body,$old$     if item.ready_ms>ms then raise exception 'Still cooking';end if;$old$)=0 then raise exception 'Missing pickup gate';end if;
 body:=replace(body,$old$     if item.ready_ms>ms then raise exception 'Still cooking';end if;$old$,$new$     if item.ready_ms>ms then raise exception 'Still cooking';end if;
     if item.hearth_id in (-1,-2) and (p.loft or p.started is not null or h.name is not null
       or p.x not between 11.86 and 16.14 or p.z not between 28.35 and 33.55
       or (p.x-15.03)^2+(p.z-30.38)^2>5.5225) then raise exception 'Stand beside the bakery oven';end if;$new$);
 execute body;
end $migration$;
