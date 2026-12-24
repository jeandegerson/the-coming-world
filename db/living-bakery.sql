create index if not exists tcw_stock_sku_region on tcw.objects(sku,z) where place='stock';
-- Martin's real stock remains ordinary stock objects; player purchases
-- still move the exact object into a bag, not a separate notional counter.
-- New bread IDs retain the existing main-village merchant prefix.
do $init$
declare n int;
begin
 select count(*) into n from tcw.objects where sku='bread' and place='stock' and z<500;
 insert into tcw.objects(id,sku,place,x,z,remaining,price,seller,origin,source_site)
 select 'bread-0-'||gen_random_uuid()::text,'bread','stock',12.86,33.1,40000,2,'Baker','crafted','bakery'
 from generate_series(1,greatest(0,20-n));
end $init$;
update tcw.offers set made=0 where merchant=2 and kind='bread';
-- Preserve the old cottage and any stored items under a separate vacant
-- dwelling key. Martin's existing identity, trade and rhythm remain home2.
insert into tcw.dwellings(key,x,z,phase) select 'home60',x,z,60*29 from tcw.dwellings where key='home2';
insert into tcw.coffers(key,x,z) select 'home60',x,z from tcw.coffers where key='home2';
update tcw.objects set coffer='home60' where coffer='home2';
update tcw.places set bed='home60' where bed='home2';
update tcw.dwellings set x=15.4,z=32.43 where key='home2';
update tcw.coffers set x=12.55,z=32.84 where key='home2';

-- Allow time to get downstairs and to return to bed after the batch.
create function tcw.baker_working(ms bigint) returns boolean
language sql immutable set search_path='' as $$
 select tcw.rhythm(58,ms-20000)=2 and tcw.rhythm(58,ms+40000)=2
$$;
create function tcw.advance_baker(ms bigint) returns void
language plpgsql set search_path='' as $$
declare o tcw.offers; n int; cursor_ms bigint; period constant int:=40000; capacity constant int:=20;
begin
 select count(*) into n from tcw.objects where sku='bread' and place='stock' and z<500;
 if not exists(select from tcw.offers where merchant=2 and kind='bread' and
   ((n<capacity and (made=0 or made+period<=ms)) or (n>=capacity and made<>0))) then return; end if;
 -- Same merchant lock as trade, avoiding duplicate production by concurrent clients.
 select * into o from tcw.offers where merchant=2 and kind='bread' for update skip locked;
 if not found then return;end if;
 select count(*) into n from tcw.objects where sku='bread' and place='stock' and z<500;
 if n>=capacity then
   if o.made<>0 then update tcw.offers set made=0 where merchant=2 and kind='bread';end if;
   return;
 end if;
 -- At most a bounded hour of catch-up (90 candidate cycles, <=20 loaves).
 -- Skip periods when Martin is asleep or walking upstairs/downstairs.
 cursor_ms:=case when o.made=0 then ms else greatest(o.made,ms-3600000) end;
 while cursor_ms+period<=ms and n<capacity loop
   if tcw.baker_working(cursor_ms) then
     insert into tcw.objects(id,sku,place,x,z,remaining,price,seller,origin,source_site)
      values('bread-0-'||gen_random_uuid()::text,'bread','stock',12.86,33.1,40000,o.ask,o.payee,'crafted','bakery');
     n:=n+1;
   end if;
   cursor_ms:=cursor_ms+period;
 end loop;
 if n>=capacity then cursor_ms:=0;end if;
 if cursor_ms<>o.made then update tcw.offers set made=cursor_ms where merchant=2 and kind='bread';end if;
end $$;
create function tcw.baker_state(ms bigint) returns jsonb
language sql stable set search_path='' as $$
 select jsonb_build_object('count',(select count(*) from tcw.objects where sku='bread' and place='stock' and z<500),
   'started',case when made>0 and tcw.baker_working(made) then made else null end,'period',40000,'capacity',20)
 from tcw.offers where merchant=2 and kind='bread'
$$;
revoke all on function tcw.baker_working(bigint),tcw.advance_baker(bigint),tcw.baker_state(bigint) from public,anon,authenticated;
do $migration$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
 if strpos(body,'perform tcw.npc_mill(ms);')=0 or strpos(body,$old$'mill',tcw.mill_state()$old$)=0 then raise exception 'Unexpected workshop function';end if;
 body:=replace(body,'perform tcw.npc_mill(ms);','perform tcw.npc_mill(ms); perform tcw.advance_baker(ms);');
 body:=replace(body,$old$'mill',tcw.mill_state()$old$,$new$'baker',tcw.baker_state(ms),'mill',tcw.mill_state()$new$);
 execute body;
end $migration$;
