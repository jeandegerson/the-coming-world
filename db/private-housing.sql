-- Physical housing and access. No ownership-based entry check: a closed
-- unlocked door can be opened by anyone. Registered ownership is solely
-- the authority to purchase/replace a lock and move an empty coffer.
create table tcw.housing_locks(
 id text primary key,
 kind text not null check(kind in ('door','chest')),
 name text not null,
 owner uuid references tcw.players(uid) on delete set null,
 state text not null default 'closed' check(state in ('open','closed','locked')),
 generation bigint not null default 1 check(generation>0),
 capacity integer check((kind='door' and capacity is null) or (kind='chest' and capacity in (40,100)))
);
create table tcw.housing_properties(
 id text primary key references tcw.housing_locks(id),
 name text not null, description text not null, location text not null,
 price integer not null check(price>0),
 door_x real not null, door_z real not null,
 cx real not null, cz real not null, hx real not null, hz real not null,
 bed text not null unique references tcw.dwellings(key),
 loft boolean not null,
 check(hx>1 and hz>1)
);
create table tcw.housing_keys(
 id text primary key references tcw.objects(id) on delete cascade,
 lock_id text not null references tcw.housing_locks(id),
 generation bigint not null check(generation>0)
);
alter table tcw.housing_locks enable row level security;
alter table tcw.housing_properties enable row level security;
alter table tcw.housing_keys enable row level security;
revoke all on tcw.housing_locks,tcw.housing_properties,tcw.housing_keys from public,anon,authenticated;
create index housing_locks_owner on tcw.housing_locks(owner) where owner is not null;
create index housing_keys_lock on tcw.housing_keys(lock_id,generation);
-- Add two storage places to the existing item ledger. Every child has the
-- identity and provenance of its original row; the parent cannot be deleted
-- while it contains anything. The old NPC coffers remain untouched.
do $places$
declare rule_name text;
begin
 select conname into strict rule_name from pg_constraint where conrelid='tcw.objects'::regclass and contype='c' and pg_get_constraintdef(oid) like '%stock%' and pg_get_constraintdef(oid) like '%floor%' and pg_get_constraintdef(oid) like '%chest%';
 execute format('alter table tcw.objects drop constraint %I',rule_name);
end $places$;
alter table tcw.objects add column housing_parent text references tcw.objects(id),
 add constraint housing_object_place check(place in ('stock','bag','floor','carry','chest','housing','ring')),
 add constraint housing_parent_place check((place in ('housing','ring'))=(housing_parent is not null)),
 add constraint housing_self_parent check(id is distinct from housing_parent);
create index housing_object_contents on tcw.objects(housing_parent) where housing_parent is not null;
-- Real furniture in the world: five vacated/unused existing dwellings, and
-- two new cottages. No NPC residence, item or old container is removed.
insert into tcw.dwellings(key,x,z,phase) values
 ('home61',70.65,12.08,61*29),('home62',-46.13,-42.58,62*29);
insert into tcw.housing_locks(id,kind,name,state) values
 ('house-north-lane','door','North Lane House','open'),
 ('house-west-court','door','West Court House','open'),
 ('house-pear-court','door','Pear Court House','open'),
 ('house-garden-lane','door','Garden Lane House','open'),
 ('house-bakers-cottage','door','Old Baker''s House','open'),
 ('house-eastwood','door','Eastwood Cottage','open'),
 ('house-farmstead','door','South Field Farmhouse','open');
insert into tcw.housing_properties(id,name,description,location,price,door_x,door_z,cx,cz,hx,hz,bed,loft) values
 ('house-north-lane','North Lane House','A compact timber house with a hearth and open loft, near the northern gate.','West of the main street, near the north gate',500,-4.15,40.33,-6.4,41,2.25,2.74,'home5',true),
 ('house-west-court','West Court House','A two-storey stone and timber dwelling with a quiet upper room and an oak stair.','The western side of the old courtyard, south house',800,-26.75,13.33,-24.5,14,2.25,2.74,'home11',true),
 ('house-pear-court','Pear Court House','A two-storey household beside the old court, with a muted wool hanging and a sheltered hearth.','The western side of the old courtyard, north house',800,-26.75,24.33,-24.5,25,2.25,2.74,'home12',true),
 ('house-garden-lane','Garden Lane House','The quiet upper lane leads past the kitchen gardens to this two-storey house and its dresser.','Behind the northern part of the west street',800,-18.16,45.77,-20.41,46.44,2.25,2.74,'home14',true),
 ('house-bakers-cottage','Old Baker''s House','The baker''s former compact home, now vacant, with a bed, hearth and loft.','East side of the main village street, south of the square',500,4.25,20.33,6.5,21,2.25,2.74,'home60',true),
 ('house-eastwood','Eastwood Cottage','A single-room shingled cottage in the trees just beyond the boatyard, with a bed and small work table.','East of the boatyard, at the edge of the woodland',300,72,8.3,72,11,2.5,2.7,'home61',false),
 ('house-farmstead','South Field Farmhouse','A broad thatched farmhouse with a private kitchen garden, a long table and an open hearth.','South of the wheat fields, beside the road toward the ferry',1200,-44,-47,-44,-44,3.3,3,'home62',false);
-- Refuse a registration if the architectural source was modified into an
-- occupied home independently. This makes the migration additive and safe.
do $vacant$
begin
 if exists(select from tcw.housing_properties h join tcw.dwellings d on d.key=h.bed where d.resident is not null)
 then raise exception 'A new private property overlaps an NPC dwelling';end if;
end $vacant$;
create function tcw.housing_inside(x real,z real) returns text language sql stable set search_path='' as $$
 select h.id from tcw.housing_properties h
 where abs(h.cx-x)<h.hx-.12 and abs(h.cz-z)<h.hz-.12 limit 1
$$;
create function tcw.housing_same_room(ax real,az real,bx real,bz real) returns boolean
language sql stable set search_path='' as $$
 select tcw.housing_inside(ax,az) is not distinct from tcw.housing_inside(bx,bz)
$$;
-- Client collision handles walls and normal walking. Additionally protect
-- the server's settled position from crossing a closed/locked private
-- house boundary, so the "unlock from inside" escape can't be spoofed by
-- sending a point beyond a closed door. A subsequent save can catch up
-- after a player legitimately walks through an open door.
create function tcw.housing_check_move(ax real,az real,bx real,bz real) returns void
language plpgsql stable set search_path='' as $$
declare a text:=tcw.housing_inside(ax,az); b text:=tcw.housing_inside(bx,bz);
begin
 if a is distinct from b and exists(select from tcw.housing_locks where id in (a,b) and state<>'open')
 then raise exception 'Open the house door first';end if;
end $$;
create function tcw.housing_threshold(h tcw.housing_properties,x real,z real) returns boolean
language sql immutable set search_path='' as $$
 select case when abs(h.door_x-h.cx)>=h.hx-.2
 then abs(h.door_x-x)<.38 and abs(h.door_z-z)<1.05
 else abs(h.door_z-z)<.38 and abs(h.door_x-x)<1.05 end
$$;
create function tcw.housing_singleton(s text) returns boolean
language sql immutable set search_path='' as $$ select s in ('houseKey','keyRing','smallChest','largeChest') $$;
create function tcw.housing_key_carried(who uuid,k text) returns boolean
language sql stable set search_path='' as $$
 select exists(select from tcw.objects o left join tcw.objects r on r.id=o.housing_parent
 where o.id=k and o.sku='houseKey' and
  ((o.place='bag' and o.owner=who) or (o.place='ring' and r.place='bag' and r.owner=who and r.sku='keyRing')))
$$;
create function tcw.housing_has_key(who uuid,lid text) returns boolean
language sql stable set search_path='' as $$
 select exists(select from tcw.housing_keys k join tcw.housing_locks l on l.id=k.lock_id and k.generation=l.generation
 where k.lock_id=lid and tcw.housing_key_carried(who,k.id))
$$;
create function tcw.housing_issue_key(who uuid,lid text) returns text
language plpgsql set search_path='' as $$
declare k text:=gen_random_uuid()::text; g bigint;
begin
 select generation into strict g from tcw.housing_locks where id=lid;
 insert into tcw.objects(id,sku,place,owner,remaining,origin,source_site,protected)
 values(k,'houseKey','bag',who,1,'crafted','locksmith',true);
 insert into tcw.housing_keys(id,lock_id,generation) values(k,lid,g);
 return k;
end $$;
create function tcw.housing_key_info(kid text) returns jsonb
language sql stable set search_path='' as $$
 select jsonb_build_object('id',k.id,'lock',l.id,'name','Key to '||l.name,'valid',k.generation=l.generation)
 from tcw.housing_keys k join tcw.housing_locks l on l.id=k.lock_id where k.id=kid
$$;
create function tcw.housing_chest_near(p tcw.players,o tcw.objects) returns boolean
language sql stable set search_path='' as $$
 select coalesce(o.place='floor' and o.sku in ('smallChest','largeChest') and p.loft=o.loft
 and (o.x-p.x)^2+(o.z-p.z)^2<=5.5225 and tcw.housing_same_room(p.x,p.z,o.x,o.z),false)
$$;
-- Scope key details to physical objects the observer can see. No account or
-- legal owner's identifier is transmitted. Closed chests expose no contents.
create function tcw.housing_state(p tcw.players) returns jsonb
language sql stable set search_path='' as $$
 with chest as (
  select l.*,o.place,o.x,o.z,o.loft,
    tcw.housing_chest_near(p,o) near
  from tcw.housing_locks l join tcw.objects o on o.id=l.id
  where l.kind='chest' and (l.owner=p.uid or o.owner=p.uid or
    (o.place='floor' and o.x>p.x-60 and o.x<p.x+60 and o.z>p.z-120 and o.z<p.z+120))
 ), visible as (
  select o.id,o.sku from tcw.objects o where
   (o.place='bag' and o.owner=p.uid)
    or (o.place='floor' and o.x>p.x-60 and o.x<p.x+60 and o.z>p.z-120 and o.z<p.z+120)
    or (o.place='housing' and exists(select from chest c where c.id=o.housing_parent and c.near and c.state='open'))
 ), rings as (
  select v.id from visible v where v.sku='keyRing'
 ), keys as (
  select v.id from visible v where v.sku='houseKey'
  union select o.id from tcw.objects o join rings r on r.id=o.housing_parent where o.place='ring'
 )
 select jsonb_build_object(
  'properties',coalesce((select jsonb_agg(jsonb_build_object('id',h.id,'name',h.name,'description',h.description,'location',h.location,
  'price',h.price,'x',h.door_x,'z',h.door_z,'owned',coalesce(l.owner=p.uid,false),'available',l.owner is null) order by h.id)
  from tcw.housing_properties h join tcw.housing_locks l on l.id=h.id),'[]'::jsonb),
  'locks',coalesce((select jsonb_object_agg(l.id,jsonb_build_object('state',l.state,'name',l.name,'kind',l.kind,
    'owner',coalesce(l.owner=p.uid,false),'hasKey',tcw.housing_has_key(p.uid,l.id),'canUnlock',tcw.housing_has_key(p.uid,l.id)
      or coalesce(l.kind='door' and tcw.housing_inside(p.x,p.z)=l.id and not p.loft,false)))
   from tcw.housing_locks l where l.kind='door' or exists(select from chest c where c.id=l.id)),'{}'::jsonb),
  'chests',coalesce((select jsonb_object_agg(c.id,jsonb_build_object('capacity',c.capacity,'x',c.x,'z',c.z,'loft',c.loft,'place',c.place,
    'count',case when c.near and (c.state='open' or c.owner=p.uid) then (select count(*) from tcw.objects o where o.housing_parent=c.id and o.place='housing') end,
    'items',case when c.near and c.state='open' then coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'sku',o.sku,'remaining',o.remaining) order by o.id)
    from tcw.objects o where o.housing_parent=c.id and o.place='housing'),'[]'::jsonb) end))
   from chest c),'{}'::jsonb),
  'keys',coalesce((select jsonb_object_agg(k.id,tcw.housing_key_info(k.id)) from keys k),'{}'::jsonb),
  'rings',coalesce((select jsonb_object_agg(r.id,coalesce((select jsonb_agg(tcw.housing_key_info(o.id) order by o.id)
    from tcw.objects o where o.housing_parent=r.id and o.place='ring'),'[]'::jsonb)) from rings r),'{}'::jsonb)
 )
$$;
create function tcw.housing_action(p tcw.players,op text,target text,ms bigint) returns tcw.players
language plpgsql set search_path='' as $$
declare
 l tcw.housing_locks; h tcw.housing_properties; item tcw.objects; chest tcw.objects; ring tcw.objects; k tcw.housing_keys;
 args jsonb; lid text; iid text; n int; cost int:=0; vendor text; ids text[]; chest_name text;
begin
 if p.started is not null then raise exception 'Finish eating or drinking first';end if;
 if target is null or length(target)>500 then raise exception 'Invalid housing action';end if;
 if op='house_buy' then
   if p.loft or (p.x+6.35)^2+(p.z-5.36)^2>9 then raise exception 'Visit Luc, the village steward';end if;
   select * into h from tcw.housing_properties where id=target;
   if not found then raise exception 'Unknown property';end if;
   select * into strict l from tcw.housing_locks where id=h.id for update;
   if l.owner is not null then raise exception 'Property is already owned';end if;
   cost:=h.price;vendor:='Village steward';
   if p.gold-cost<(case when p.hand='gold' then 1 else 0 end) then raise exception 'Not enough gold';end if;
   update tcw.housing_locks set owner=p.uid where id=l.id;
   perform tcw.housing_issue_key(p.uid,l.id);
 elsif op in ('locksmith_buy','key_duplicate','lock_replace') then
   if p.loft or (p.x-13)^2+(p.z-42)^2>25 then raise exception 'Visit the village blacksmith';end if;
   vendor:='Smith';
   if op='locksmith_buy' then
     if target not in ('smallChest','largeChest','keyRing') then raise exception 'Unknown locksmith item';end if;
     cost:=case target when 'smallChest' then 40 when 'largeChest' then 80 else 5 end;
     if p.gold-cost<(case when p.hand='gold' then 1 else 0 end) then raise exception 'Not enough gold';end if;
     iid:=gen_random_uuid()::text;
     insert into tcw.objects(id,sku,place,owner,remaining,origin,source_site,protected)
       values(iid,target,'bag',p.uid,1,'crafted','locksmith',true);
     if target<>'keyRing' then
       chest_name:=(case target when 'smallChest' then 'Small oak chest ' else 'Large oak chest ' end)||upper(left(iid,4));
       insert into tcw.housing_locks(id,kind,name,owner,capacity) values(iid,'chest',chest_name,p.uid,case target when 'smallChest' then 40 else 100 end);
       perform tcw.housing_issue_key(p.uid,iid);
     end if;
   elsif op='key_duplicate' then
     select * into k from tcw.housing_keys where id=target;
     if not found or not tcw.housing_key_carried(p.uid,target) then raise exception 'Carry the key first';end if;
     select * into strict l from tcw.housing_locks where id=k.lock_id for update;
     if k.generation<>l.generation then raise exception 'This key no longer fits its lock';end if;
     cost:=10;
     if p.gold-cost<(case when p.hand='gold' then 1 else 0 end) then raise exception 'Not enough gold';end if;
     perform tcw.housing_issue_key(p.uid,l.id);
   else
     select * into l from tcw.housing_locks where id=target for update;
     if not found or l.owner is distinct from p.uid then raise exception 'Only the registered owner may replace the lock';end if;
     cost:=25;
     if p.gold-cost<(case when p.hand='gold' then 1 else 0 end) then raise exception 'Not enough gold';end if;
     -- Replacing a lock does not remotely open, close or lock its door.
     update tcw.housing_locks set generation=generation+1 where id=l.id;
     perform tcw.housing_issue_key(p.uid,l.id);
   end if;
 elsif op in ('ring_attach','ring_remove') then
   args:=target::jsonb;
   if jsonb_typeof(args)<>'array' or jsonb_array_length(args)<>2 then raise exception 'Invalid ring operation';end if;
   select * into ring from tcw.objects where id=args->>0 and sku='keyRing' and owner=p.uid and place='bag' for update;
   if not found then raise exception 'Carry the key ring first';end if;
   iid:=args->>1;
   if op='ring_attach' then
     if (select count(*) from tcw.objects where housing_parent=ring.id and place='ring')>=24 then raise exception 'Key ring is full';end if;
     update tcw.objects set place='ring',owner=null,housing_parent=ring.id,x=null,z=null
     where id=iid and sku='houseKey' and place='bag' and owner=p.uid;
     if not found then raise exception 'Carry the key first';end if;
     if p.hand=iid then p.hand:=null;end if;
   else
     update tcw.objects set place='bag',owner=p.uid,housing_parent=null,x=null,z=null
     where id=iid and sku='houseKey' and housing_parent=ring.id and place='ring';
     if not found then raise exception 'Key is no longer on this ring';end if;
   end if;
 elsif op in ('lock_open','lock_close','lock_lock','lock_unlock','chest_deposit','chest_withdraw') then
   if op in ('chest_deposit','chest_withdraw') then
     args:=target::jsonb;
     if jsonb_typeof(args)<>'array' or jsonb_array_length(args)<>3 or coalesce(args->>2,'') !~ '^[1-9][0-9]{0,2}$' then raise exception 'Invalid transfer quantity';end if;
     lid:=args->>0;iid:=args->>1;n:=(args->>2)::int;
     if n>100 then raise exception 'Invalid transfer quantity';end if;
   else lid:=target;end if;
   -- All chest paths acquire the physical object before its lock. A
   -- concurrent pickup, lid close or storage mutation cannot interleave.
   select * into chest from tcw.objects where id=lid and sku in ('smallChest','largeChest') for update;
   select * into l from tcw.housing_locks where id=lid for update;
   if not found then raise exception 'Unknown lock';end if;
   if l.kind='door' then
     if op in ('chest_deposit','chest_withdraw') then raise exception 'This is not a chest';end if;
     select * into strict h from tcw.housing_properties where id=lid;
     if p.loft or (p.x-h.door_x)^2+(p.z-h.door_z)^2>5.5225 then raise exception 'Stand beside the door';end if;
     -- An occupied threshold remains safe. A recently reported occupant
     -- may step clear before the latch is closed or locked.
     if op in ('lock_close','lock_lock') and (tcw.housing_threshold(h,p.x,p.z) or exists(
        select from tcw.players q where q.uid<>p.uid and not q.loft and q.stamp>ms-6000
           and tcw.housing_threshold(h,q.x,q.z)))
       then raise exception 'Keep the doorway clear first';end if;
   else
     if not tcw.housing_chest_near(p,chest) then raise exception 'Stand beside the chest on its floor';end if;
   end if;
   if op='lock_open' then
     if l.state='locked' then raise exception 'Unlock it first';end if;
     if l.state<>'closed' then raise exception 'Already open';end if;
     update tcw.housing_locks set state='open' where id=l.id;
   elsif op='lock_close' then
     if l.state<>'open' then raise exception 'Already closed';end if;
     update tcw.housing_locks set state='closed' where id=l.id;
   elsif op='lock_lock' then
     if l.state<>'closed' then raise exception 'Close it before locking';end if;
     if not tcw.housing_has_key(p.uid,l.id) then raise exception 'You do not possess the correct key';end if;
     update tcw.housing_locks set state='locked' where id=l.id;
   elsif op='lock_unlock' then
     if l.state<>'locked' then raise exception 'Already unlocked';end if;
     if not tcw.housing_has_key(p.uid,l.id)
       and not (l.kind='door' and tcw.housing_inside(p.x,p.z) is not distinct from l.id)
       then raise exception 'You do not possess the correct key';end if;
     update tcw.housing_locks set state='closed' where id=l.id;
   else
     if l.state<>'open' then raise exception 'Open the chest first';end if;
     if op='chest_deposit' then
       if l.capacity-(select count(*) from tcw.objects where housing_parent=l.id and place='housing')<n then raise exception 'Not enough room in the chest';end if;
       if iid='gold' then
         if p.gold<n then raise exception 'Not enough gold';end if;
         p.gold:=p.gold-n;
         if p.gold=0 and p.hand='gold' then p.hand:=null;end if;
         insert into tcw.objects(id,sku,remaining,place,housing_parent,origin,protected)
           select gen_random_uuid()::text,'gold',1,'housing',l.id,'player',true from generate_series(1,n);
       else
         select * into item from tcw.objects where id=iid and place='bag' and owner=p.uid for update;
         if not found then raise exception 'Item not in your bag';end if;
         if item.sku in ('smallChest','largeChest') then raise exception 'Chests cannot be put inside chests';end if;
         if tcw.housing_singleton(item.sku) and n<>1 then raise exception 'Handle this item individually';end if;
         select array_agg(q.id) into ids from (
           select o.id from tcw.objects o where o.owner=p.uid and o.place='bag' and o.sku=item.sku
           order by (o.id=iid) desc,o.remaining,o.id limit n for update
         )q;
         if cardinality(ids) is distinct from n then raise exception 'Not enough items';end if;
         update tcw.objects set place='housing',owner=null,housing_parent=l.id,x=null,z=null,loft=false,
          dropped_ms=null,hearth_id=null,ready_ms=null where id=any(ids);
         if p.hand=any(ids) then p.hand:=null;end if;
       end if;
     else
       if iid='gold' then select * into item from tcw.objects where housing_parent=l.id and place='housing' and sku='gold' order by id limit 1 for update;
       else select * into item from tcw.objects where id=iid and housing_parent=l.id and place='housing' for update;end if;
       if not found then raise exception 'Item no longer in this chest';end if;
       if tcw.housing_singleton(item.sku) and n<>1 then raise exception 'Handle this item individually';end if;
       select array_agg(q.id) into ids from(
        select o.id from tcw.objects o where o.housing_parent=l.id and o.place='housing' and o.sku=item.sku
        order by (o.id=item.id) desc,o.remaining,o.id limit n for update
       )q;
       if cardinality(ids) is distinct from n then raise exception 'Chest contents changed';end if;
       if item.sku='gold' then
         delete from tcw.objects where id=any(ids);p.gold:=p.gold+n;
       else
         update tcw.objects set place='bag',owner=p.uid,housing_parent=null,x=null,z=null,loft=false where id=any(ids);
       end if;
     end if;
   end if;
 else raise exception 'Unknown housing action';end if;
 if cost>0 then
   p.gold:=p.gold-cost;
   insert into tcw.earnings(seller,gold) values(vendor,cost) on conflict(seller) do update set gold=tcw.earnings.gold+excluded.gold;
 end if;
 return p;
end $$;
-- Private helpers can only be entered through the existing verified
-- character session function and land_action's checked actor/revision.
revoke all on function tcw.housing_inside(real,real),tcw.housing_same_room(real,real,real,real),
 tcw.housing_check_move(real,real,real,real),tcw.housing_threshold(tcw.housing_properties,real,real),tcw.housing_singleton(text),tcw.housing_key_carried(uuid,text),
 tcw.housing_has_key(uuid,text),tcw.housing_issue_key(uuid,text),tcw.housing_key_info(text),
 tcw.housing_chest_near(tcw.players,tcw.objects),tcw.housing_state(tcw.players),
 tcw.housing_action(tcw.players,text,text,bigint) from public,anon,authenticated;
-- Integrate additive operations where the authoritative player row is
-- already locked, after the existing verified position/revision tests.
-- Guard the exact anchors so an unexpected prior release cannot partially
-- patch the world.
do $patch$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
 old text; new text;
begin
 old:=$a$op not in ('crop_sow'$a$;
 new:=$a$op not in ('house_buy','locksmith_buy','key_duplicate','lock_replace','ring_attach','ring_remove','lock_open','lock_close','lock_lock','lock_unlock','chest_deposit','chest_withdraw','crop_sow'$a$;
 if strpos(body,old)=0 then raise exception 'Unknown land action list';end if;
 body:=replace(body,old,new);
 old:=$a$   p.x:=px;p.z:=pz;p.yaw:=heading;p.stamp:=ms;$a$;
 new:=$a$   perform tcw.housing_check_move(p.x,p.z,px,pz);
   p.x:=px;p.z:=pz;p.yaw:=heading;p.stamp:=ms;$a$;
 if strpos(body,old)=0 then raise exception 'Unknown movement gate';end if;
 body:=replace(body,old,new);
 old:=$a$ if op in ('crop_sow','crop_harvest') then$a$;
 new:=$a$ if op in ('house_buy','locksmith_buy','key_duplicate','lock_replace','ring_attach','ring_remove','lock_open','lock_close','lock_lock','lock_unlock','chest_deposit','chest_withdraw') then
   p:=tcw.housing_action(p,op,target,ms);dirty:=true;
 elsif op in ('crop_sow','crop_harvest') then$a$;
 if strpos(body,old)=0 then raise exception 'Unknown housing integration point';end if;
 body:=replace(body,old,new);
 old:=$a$'turnipSeed','cabbageSeed','leekSeed')) then raise exception 'Inedible'$a$;
 new:=$a$'turnipSeed','cabbageSeed','leekSeed','houseKey','keyRing','smallChest','largeChest')) then raise exception 'Inedible'$a$;
 if strpos(body,old)=0 then raise exception 'Unknown food exclusions';end if;
 body:=replace(body,old,new);
 old:=$a$     if item.ready_ms>ms then raise exception 'Still cooking';end if;$a$;
 new:=$a$     if op='pickup' then
       if not tcw.housing_same_room(p.x,p.z,item.x,item.z) then raise exception 'Enter the house first';end if;
       if tcw.housing_inside(p.x,p.z) is not null and item.loft is distinct from p.loft then raise exception 'Use the correct floor';end if;
       if tcw.housing_singleton(item.sku) and transfer_qty<>1 then raise exception 'Handle this item individually';end if;
       if item.sku in ('smallChest','largeChest') then
         if not tcw.housing_chest_near(p,item) then raise exception 'Stand beside the chest on its floor';end if;
         if not exists(select from tcw.housing_locks where id=item.id and owner=u and state='closed' for update)
          or exists(select from tcw.objects where housing_parent=item.id)
          then raise exception 'Only the owner may move an empty, closed unlocked chest';end if;
       end if;
     end if;
     if item.ready_ms>ms then raise exception 'Still cooking';end if;$a$;
 if strpos(body,old)=0 then raise exception 'Unknown pickup gate';end if;
 body:=replace(body,old,new);
 old:=$a$     if drop_kind is not null and drop_kind<>'log' then$a$;
 new:=$a$     if tcw.housing_singleton(drop_kind) and transfer_qty<>1 then raise exception 'Handle this item individually';end if;
     if drop_kind in ('smallChest','largeChest') then
       drop_x:=p.x+.95*sin(p.yaw);drop_z:=p.z+.95*cos(p.yaw);
       perform pg_advisory_xact_lock(194226);
       if not exists(select from tcw.housing_locks where id=target and owner=u and state='closed' for update)
         or exists(select from tcw.objects where housing_parent=target)
         then raise exception 'Only the owner may place an empty, closed unlocked chest';end if;
       if exists(select from tcw.housing_locks l join tcw.housing_properties q on q.id=l.id where (q.door_x-drop_x)^2+(q.door_z-drop_z)^2<1.44)
         or exists(select from tcw.public_doors d where (d.x-drop_x)^2+(d.z-drop_z)^2<1.44)
         or exists(select from tcw.objects o where o.place='floor' and o.sku in ('smallChest','largeChest') and o.loft=p.loft and (o.x-drop_x)^2+(o.z-drop_z)^2<2.25)
         or (not p.loft and ((drop_x-113)/22)^2+((drop_z-149)/16)^2<1.05)
         or (not p.loft and drop_z<=1600 and exists(select from tcw.channel(drop_z) c where abs(drop_x-c.cx)<c.w+.5))
         then raise exception 'Choose clear, dry space away from the doorway';end if;
     end if;
     if not tcw.housing_same_room(p.x,p.z,drop_x,drop_z) then raise exception 'Place the item on your side of the wall';end if;
     if drop_kind is not null and drop_kind<>'log' and not tcw.housing_singleton(drop_kind) then$a$;
 if strpos(body,old)=0 then raise exception 'Unknown drop gate';end if;
 body:=replace(body,old,new);
 old:=$a$         and (o.x-drop_x)^2+(o.z-drop_z)^2<=.25$a$;
 new:=$a$         and (o.x-drop_x)^2+(o.z-drop_z)^2<=.25 and tcw.housing_same_room(p.x,p.z,o.x,o.z)$a$;
 if strpos(body,old)=0 then raise exception 'Unknown stack gate';end if;
 body:=replace(body,old,new);
 old:=$a$where c.key=target and (c.x-p.x)^2+(c.z-p.z)^2<17$a$;
 new:=$a$where c.key=target and (c.x-p.x)^2+(c.z-p.z)^2<17 and tcw.housing_same_room(p.x,p.z,c.x,c.z)$a$;
 if strpos(body,old)=0 then raise exception 'Unknown legacy coffer access';end if;
 body:=replace(body,old,new);
 old:=$a$'crops',tcw.crop_state(p.x,p.z)$a$;
 new:=$a$'housing',tcw.housing_state(p),'crops',tcw.crop_state(p.x,p.z)$a$;
 if strpos(body,old)=0 then raise exception 'Unknown world snapshot';end if;
 body:=replace(body,old,new);
 execute body;
end $patch$;
do $doors$
declare body text:=pg_get_functiondef('tcw.perform_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
 old text;new text;
begin
 -- House IDs never enter legacy public_doors, so old open/close calls
 -- cannot bypass the lock state. Merge the authoritative booleans solely
 -- in the returned snapshot so the existing door animation/collision works.
 old:=$a$'doors',(select jsonb_object_agg(key,opened) from tcw.public_doors)$a$;
 new:=$a$'doors',coalesce((select jsonb_object_agg(key,opened) from tcw.public_doors),'{}'::jsonb) ||
     coalesce((select jsonb_object_agg(id,state='open') from tcw.housing_locks where kind='door'),'{}'::jsonb)$a$;
 if strpos(body,old)=0 then raise exception 'Unknown door snapshot';end if;
 body:=replace(body,old,new);
 old:=$a$if not found or (px-house.x)^2+(pz-house.z)^2>12.96 then raise exception 'Move closer to the bed';end if;$a$;
 new:=$a$if not found or (px-house.x)^2+(pz-house.z)^2>12.96 or not tcw.housing_same_room(px,pz,house.x,house.z) then raise exception 'Move closer to the bed';end if;$a$;
 if strpos(body,old)=0 then raise exception 'Unknown bed check';end if;
 body:=replace(body,old,new);
 execute body;
end $doors$;
notify pgrst,'reload schema';
