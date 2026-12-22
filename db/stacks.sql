-- Keep distinct objects and their food portions. Transfer in one player transaction.
do $migration$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
body:=replace(body,'declare swing tcw.swings;', 'declare transfer_qty int:=1; transfer_ids text[]; swing tcw.swings;');
body:=replace(body,'if op in (''buy'',''pickup'') then',$parse$
 if op in ('drop','pickup') and target ~ '^[0-9]+[|]' then
   transfer_qty:=split_part(target,'|',1)::int;
   target:=substr(target,strpos(target,'|')+1);
   if transfer_qty<1 or left(target,5)='wild:' then raise exception 'Invalid quantity';end if;
 end if;
 if op in ('buy','pickup') then$parse$);
body:=replace(body,'if item.sku=''gold'' then
       delete from tcw.objects where id=target;p.gold:=p.gold+1;p.hand:=''gold'';', $pickup$
 if transfer_qty>1 then
   if item.sku='log' or item.hearth_id is not null then raise exception 'Handle individually';end if;
   select array_agg(t.id) into transfer_ids from (
    select o.id from tcw.objects o where o.place='floor' and o.sku=item.sku
     and o.hearth_id is null and coalesce(o.ready_ms,0)<=ms
     and coalesce(o.loft,false)=coalesce(item.loft,false)
     and (o.x-item.x)^2+(o.z-item.z)^2<=0.25 and (o.x-p.x)^2+(o.z-p.z)^2<=12.96
    order by (o.id=target) desc,o.id limit transfer_qty for update skip locked
   ) t;
   if cardinality(transfer_ids) is distinct from transfer_qty then raise exception 'Pile changed or out of reach';end if;
   if item.sku='gold' then
     delete from tcw.objects where id=any(transfer_ids);
     p.gold:=p.gold+transfer_qty;p.hand:='gold';
   else
     update tcw.objects set owner=u,place='bag',x=null,z=null,hearth_id=null,ready_ms=null where id=any(transfer_ids);
   end if;
 elsif item.sku='gold' then
       delete from tcw.objects where id=target;p.gold:=p.gold+1;p.hand:='gold';$pickup$);
body:=replace(body,'p.gold:=p.gold-1;
       insert into tcw.objects(loft,id,sku,place,x,z,remaining) values(p.loft,gen_random_uuid()::text,''gold'',''floor'',p.x+(case when p.loft then .16 else .62 end)*sin(p.yaw),p.z+(case when p.loft then .16 else .62 end)*cos(p.yaw),1);',$coins$
       if transfer_qty>p.gold then raise exception 'Not enough gold';end if;
       p.gold:=p.gold-transfer_qty;
       insert into tcw.objects(loft,id,sku,place,x,z,remaining)
       select p.loft,gen_random_uuid()::text,'gold','floor',p.x+(case when p.loft then .16 else .62 end)*sin(p.yaw),p.z+(case when p.loft then .16 else .62 end)*cos(p.yaw),1 from generate_series(1,transfer_qty);$coins$);
body:=replace(body,'update tcw.objects set dropped_ms=ms,loft=p.loft,place=''floor'',owner=null,x=p.x+(case when p.loft then .16 else .62 end)*sin(p.yaw),z=p.z+(case when p.loft then .16 else .62 end)*cos(p.yaw) where id=target and owner=u;', $drop$
       select * into item from tcw.objects where id=target and owner=u and place='bag' for update;
       if not found then raise exception 'Item unavailable';end if;
       if transfer_qty>1 and item.sku='log' then raise exception 'Handle individually';end if;
       select array_agg(t.id) into transfer_ids from (
         select o.id from tcw.objects o where o.place='bag' and o.owner=u and o.sku=item.sku
         order by (o.id=target) desc,o.remaining,o.id limit transfer_qty for update
       ) t;
       if cardinality(transfer_ids) is distinct from transfer_qty then raise exception 'Not enough items';end if;
       update tcw.objects set dropped_ms=ms,loft=p.loft,place='floor',owner=null,
       x=p.x+(case when p.loft then .16 else .62 end)*sin(p.yaw),z=p.z+(case when p.loft then .16 else .62 end)*cos(p.yaw)
       where id=any(transfer_ids);$drop$);
if strpos(body,'Pile changed')=0 or strpos(body,'Not enough items')=0 or strpos(body,'p.gold-transfer_qty')=0 or strpos(body,'Invalid quantity')=0 then raise exception 'Stack migration mismatch';end if;
execute body;
end $migration$;
