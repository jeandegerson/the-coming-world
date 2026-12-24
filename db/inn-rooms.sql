-- Two existing loft chambers, rented rather than sold. Fixed coffers use
-- the same item ledger, keys, lock states and atomic transfer operations.
create table tcw.inn_rooms(
 id text primary key references tcw.housing_locks(id),
 coffer text not null unique references tcw.housing_locks(id),
 bed text not null unique references tcw.dwellings(key),
 cx real not null,cz real not null,hx real not null,hz real not null,
 door_x real not null,door_z real not null,
 renter uuid references tcw.players(uid),
 until_ms bigint not null default 0,
 price integer not null default 10 check(price>0),
 hours integer not null default 24 check(hours>0)
);
create table tcw.inn_claims(id text primary key references tcw.objects(id) on delete cascade,renter uuid not null references tcw.players(uid));
create index inn_claims_renter on tcw.inn_claims(renter);
alter table tcw.inn_rooms enable row level security;
alter table tcw.inn_claims enable row level security;
revoke all on tcw.inn_rooms,tcw.inn_claims from public,anon,authenticated;
alter table tcw.objects drop constraint housing_object_place,add constraint housing_object_place check(place in ('stock','bag','floor','carry','chest','housing','ring','inn'));
insert into tcw.dwellings(key,x,z,phase) values('home63',4.98,15.60,1827),('home64',8.02,15.60,1856);
insert into tcw.objects(id,sku,place,x,z,remaining,loft,origin,source_site,protected) values
 ('inn-west-coffer','smallChest','floor',6.05,16.18,1,true,'crafted','inn',true),
 ('inn-east-coffer','smallChest','floor',6.95,16.18,1,true,'crafted','inn',true);
insert into tcw.housing_locks(id,kind,name,state,capacity) values
 ('inn-west','door','West guest room','locked',null),('inn-east','door','East guest room','locked',null),
 ('inn-west-coffer','chest','West room coffer','locked',40),('inn-east-coffer','chest','East room coffer','locked',40);
insert into tcw.inn_rooms(id,coffer,bed,cx,cz,hx,hz,door_x,door_z) values
 ('inn-west','inn-west-coffer','home63',5.36,15.195,1.07,1.545,5.36,13.65),
 ('inn-east','inn-east-coffer','home64',7.64,15.195,1.07,1.545,7.64,13.65);
create function tcw.inn_at(px real,pz real,upper_floor boolean) returns text language sql stable set search_path='' as $$
 select id from tcw.inn_rooms where upper_floor and abs(px-cx)<hx and abs(pz-cz)<hz limit 1
$$;
create function tcw.inn_same(ax real,az real,au boolean,bx real,bz real,bu boolean) returns boolean language sql stable set search_path='' as $$
 select tcw.inn_at(ax,az,au) is not distinct from tcw.inn_at(bx,bz,bu)
$$;
create function tcw.inn_move(ax real,az real,au boolean,bx real,bz real,bu boolean) returns void language plpgsql set search_path='' as $$
declare a text:=tcw.inn_at(ax,az,au);b text:=tcw.inn_at(bx,bz,bu);
begin
 if a is not null or b is not null then
   perform 1 from tcw.housing_locks where id in(a,b) order by id for update;
 end if;
 if a is distinct from b then
   if (b is not null and not au and az>12.58)
       or exists(select from tcw.housing_locks where id in(a,b) and state<>'open')
   then raise exception 'Use the guest room door and stairs';end if;
 end if;
end $$;
create or replace function tcw.housing_has_key(who uuid,lid text) returns boolean language sql stable set search_path='' as $$
 select exists(select from tcw.housing_keys k join tcw.housing_locks l on l.id=k.lock_id and k.generation=l.generation
 where k.lock_id=coalesce((select g.property from tcw.housing_gardens g where g.id=lid),(select r.id from tcw.inn_rooms r where r.coffer=lid),lid)
 and tcw.housing_key_carried(who,k.id))
$$;
create or replace function tcw.housing_chest_near(p tcw.players,o tcw.objects) returns boolean language sql stable set search_path='' as $$
 select coalesce(o.place='floor' and o.sku in ('smallChest','largeChest') and p.loft=o.loft
 and (o.x-p.x)^2+(o.z-p.z)^2<=5.5225 and tcw.housing_same_room(p.x,p.z,o.x,o.z)
 and tcw.inn_same(p.x,p.z,p.loft,o.x,o.z,o.loft),false)
$$;
create function tcw.inn_state(p tcw.players) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('rooms',coalesce((select jsonb_agg(jsonb_build_object(
 'id',r.id,'name',l.name,'mine',coalesce(r.renter=p.uid,false),'until',r.until_ms,'price',r.price,'hours',r.hours,
 'available',r.renter is null or r.until_ms<=floor(extract(epoch from now())*1000)) order by r.id)
 from tcw.inn_rooms r join tcw.housing_locks l on l.id=r.id),'[]'::jsonb),
 'claim',(select count(*) from tcw.inn_claims where renter=p.uid))
$$;
create function tcw.inn_action(p tcw.players,op text,target text,ms bigint) returns tcw.players
language plpgsql set search_path='' as $$
declare r tcw.inn_rooms; old_owner uuid; n integer; ids text[];
begin
 if p.loft or p.started is not null or (p.x-4.9)^2+(p.z-15.28)^2>9 then raise exception 'Visit Agnès at the inn';end if;
 if op='inn_claim' then
   select array_agg(c.id) into ids from (select id from tcw.inn_claims where renter=p.uid for update) c;
   if ids is null then return p;end if;
   select count(*) into n from tcw.objects where id=any(ids) and sku='gold' and place='inn';
   delete from tcw.objects where id=any(ids) and sku='gold' and place='inn';
   update tcw.objects set owner=p.uid,place='bag',x=null,z=null,loft=false where id=any(ids) and place='inn';
   delete from tcw.inn_claims where renter=p.uid and id=any(ids);
   p.gold:=p.gold+n;return p;
 end if;
 select * into r from tcw.inn_rooms where id=target for update;
 if not found then raise exception 'Unknown guest room';end if;
 if op='inn_checkout' and r.renter is distinct from p.uid then raise exception 'Only the renter may return the room';end if;
 if op='inn_rent' and p.gold-r.price<(case when p.hand='gold' then 1 else 0 end) then raise exception 'Not enough gold';end if;
 if r.renter=p.uid and op='inn_rent' then
   -- Renew the same reservation without changing the physical locks or keys.
   if not tcw.housing_has_key(p.uid,r.id) then perform tcw.housing_issue_key(p.uid,r.id);end if;
   update tcw.inn_rooms set until_ms=greatest(ms,r.until_ms)+r.hours*3600000::bigint where id=r.id;
 else
   if op='inn_rent' and r.renter is not null and r.until_ms>ms then raise exception 'This room is already reserved';end if;
   -- Keep occupied rooms safe; no locking a live guest in or silently
   -- confiscating possessions. Serialize against ongoing lock/transfers.
   perform 1 from tcw.housing_locks where id=r.id for update;
   perform 1 from tcw.objects where id=r.coffer for update;
   perform 1 from tcw.housing_locks where id=r.coffer for update;
   if exists(select from tcw.players q where tcw.inn_at(q.x,q.z,q.loft)=r.id and
       (q.stamp>ms-65000 or exists(select from tcw.character_sessions s where s.player=q.uid and s.expires>ms)))
     or exists(select from tcw.places where bed=r.bed and expires>ms)
   then raise exception 'The previous guest has not left the room yet';end if;
   old_owner:=r.renter;
   if old_owner is not null then
     -- Retain each original item identity (including nested keys, rings and
     -- portable chests). Gold is accounted for only when claimed.
     with stored as (
       update tcw.objects set place='inn',housing_parent=null,x=null,z=null,loft=false
       where (housing_parent=r.coffer and place='housing')
          or (place='floor' and id<>r.coffer and tcw.inn_at(x,z,loft)=r.id)
       returning id
     ) insert into tcw.inn_claims(id,renter) select id,old_owner from stored;
   else
     if exists(select from tcw.objects where place='floor' and id<>r.coffer and tcw.inn_at(x,z,loft)=r.id) then
       raise exception 'Ask the innkeeper to clear the room first';end if;
   end if;
   -- A disconnected occupant resumes just outside the room, not imprisoned
   -- inside a newly reassigned chamber. Their possessions are untouched.
   delete from tcw.places where bed=r.bed and expires<=ms;
   update tcw.players set x=r.door_x,z=13.07,loft=true where tcw.inn_at(x,z,loft)=r.id and stamp<=ms-65000;
   update tcw.housing_locks set generation=generation+1,state='locked' where id in(r.id,r.coffer);
   if op='inn_checkout' then
     update tcw.inn_rooms set renter=null,until_ms=0 where id=r.id;return p;
   end if;
   update tcw.inn_rooms set renter=p.uid,until_ms=ms+r.hours*3600000::bigint where id=r.id;
   perform tcw.housing_issue_key(p.uid,r.id);
 end if;
 p.gold:=p.gold-r.price;
 insert into tcw.earnings(seller,gold) values('Innkeeper',r.price)
 on conflict(seller) do update set gold=tcw.earnings.gold+excluded.gold;
 return p;
end $$;
revoke all on function tcw.inn_at(real,real,boolean),tcw.inn_same(real,real,boolean,real,real,boolean),tcw.inn_move(real,real,boolean,real,real,boolean),tcw.inn_state(tcw.players),tcw.inn_action(tcw.players,text,text,bigint) from public,anon,authenticated;
-- Extend the existing migration-backed authoritative operations.
do $patch$
declare body text; old text; new text;
begin
 body:=pg_get_functiondef('tcw.housing_action(tcw.players,text,text,bigint)'::regprocedure);
 old:=$a$ g tcw.housing_gardens;$a$;
 new:=$a$ g tcw.housing_gardens; r tcw.inn_rooms;$a$;
 if strpos(body,old)=0 then raise exception 'Unknown housing declarations';end if;body:=replace(body,old,new);
 old:=$a$     select * into g from tcw.housing_gardens where id=lid;$a$;
 new:=$a$     select * into r from tcw.inn_rooms where id=lid;
     if found then
       if not p.loft or (p.x-r.door_x)^2+(p.z-r.door_z)^2>5.5225 or abs(p.x-r.door_x)>1.05 then raise exception 'Stand beside the upstairs door';end if;
       if op in ('lock_close','lock_lock') and exists(select from tcw.players q where q.loft and (q.uid=p.uid or q.stamp>ms-6000)
         and abs(q.x-r.door_x)<.8 and abs(q.z-r.door_z)<.32)
        then raise exception 'Keep the doorway clear first';end if;
       if tcw.inn_at(p.x,p.z,p.loft) is not null and tcw.inn_at(p.x,p.z,p.loft)<>r.id then raise exception 'Use the corridor';end if;
     else
     select * into g from tcw.housing_gardens where id=lid;$a$;
 if strpos(body,old)=0 then raise exception 'Unknown garden lookup';end if;body:=replace(body,old,new);
 old:=$a$   else
     if not tcw.housing_chest_near(p,chest)$a$;
 new:=$a$     end if;
   else
     if not tcw.housing_chest_near(p,chest)$a$;
 if strpos(body,old)=0 then raise exception 'Unknown chest gate';end if;body:=replace(body,old,new);
 old:=$a$tcw.housing_escape(p.x,p.z,l.id)$a$;
 new:=$a$(case when r.id is not null then tcw.inn_at(p.x,p.z,p.loft)=r.id else tcw.housing_escape(p.x,p.z,l.id) end)$a$;
 if strpos(body,old)=0 then raise exception 'Unknown escape gate';end if;body:=replace(body,old,new);
 -- NULL must never be accepted by the NOT test above (locked from outside).
 body:=replace(body,$a$then tcw.inn_at(p.x,p.z,p.loft)=r.id$a$,$a$then coalesce(tcw.inn_at(p.x,p.z,p.loft)=r.id,false)$a$);
 execute body;
 body:=pg_get_functiondef('tcw.housing_state(tcw.players)'::regprocedure);
 old:=$a$'properties',coalesce$a$;new:=$a$'inn',tcw.inn_state(p),'properties',coalesce$a$;
 if strpos(body,old)=0 then raise exception 'Unknown housing snapshot';end if;body:=replace(body,old,new);
 old:=$a$tcw.housing_escape(p.x,p.z,l.id) and not p.loft$a$;
 new:=$a$(tcw.housing_escape(p.x,p.z,l.id) and not p.loft or tcw.inn_at(p.x,p.z,p.loft)=l.id)$a$;
 if strpos(body,old)=0 then raise exception 'Unknown escape snapshot';end if;body:=replace(body,old,new);execute body;
 body:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
 old:=$a$op not in ('house_buy'$a$;new:=$a$op not in ('inn_rent','inn_checkout','inn_claim','house_buy'$a$;
 if strpos(body,old)=0 then raise exception 'Unknown action list';end if;body:=replace(body,old,new);
 old:=$a$ if op in ('house_buy'$a$;new:=$a$ if op in ('inn_rent','inn_checkout','inn_claim') then
   p:=tcw.inn_action(p,op,target,ms);dirty:=true;
 elsif op in ('house_buy'$a$;
 if strpos(body,old)=0 then raise exception 'Unknown action dispatch';end if;body:=replace(body,old,new);
 old:=$a$   perform tcw.housing_check_move(p.x,p.z,px,pz);$a$;
 new:=$a$   perform tcw.housing_check_move(p.x,p.z,px,pz);
   perform tcw.inn_move(p.x,p.z,p.loft,px,pz,case when op='save' then target='loft' when op='drop' then left(target,5)='loft:' else p.loft end);$a$;
 if strpos(body,old)=0 then raise exception 'Unknown position gate';end if;body:=replace(body,old,new);
 old:=$a$if not tcw.housing_same_room(p.x,p.z,item.x,item.z)$a$;
 new:=$a$if not tcw.housing_same_room(p.x,p.z,item.x,item.z) or not tcw.inn_same(p.x,p.z,p.loft,item.x,item.z,item.loft)$a$;
 if strpos(body,old)=0 then raise exception 'Unknown pickup gate';end if;body:=replace(body,old,new);
 old:=$a$if not tcw.housing_same_room(p.x,p.z,drop_x,drop_z)$a$;
 new:=$a$if not tcw.housing_same_room(p.x,p.z,drop_x,drop_z) or not tcw.inn_same(p.x,p.z,p.loft,drop_x,drop_z,p.loft)$a$;
 if strpos(body,old)=0 then raise exception 'Unknown drop gate';end if;body:=replace(body,old,new);
 -- Legacy ground-floor coffers cannot be operated through the guest floor.
 old:=$a$and tcw.housing_same_room(p.x,p.z,c.x,c.z)$a$;
 new:=$a$and tcw.housing_same_room(p.x,p.z,c.x,c.z) and tcw.inn_at(p.x,p.z,p.loft) is null$a$;
 if strpos(body,old)=0 then raise exception 'Unknown legacy coffer gate';end if;body:=replace(body,old,new);
 execute body;
 body:=pg_get_functiondef('tcw.perform_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
 old:=$a$result:=tcw.land_action(u,'save','',px,pz,heading,revision);$a$;
 new:=$a$result:=tcw.land_action(u,'save',case when op='sleep' and exists(select from tcw.inn_rooms where bed=target) and exists(select from tcw.players where uid=u and loft) then 'loft' else '' end,px,pz,heading,revision);$a$;
 if strpos(body,old)=0 then raise exception 'Unknown bed save';end if;body:=replace(body,old,new);
 old:=$a$       if house.resident is not null and tcw.rhythm(house.phase,ms)=0$a$;
 new:=$a$       if exists(select from tcw.inn_rooms r where r.bed=target and not coalesce(tcw.inn_at(px,pz,(result->>'loft')::boolean)=r.id,false)) then raise exception 'Enter the guest room first';end if;
       if house.resident is not null and tcw.rhythm(house.phase,ms)=0$a$;
 if strpos(body,old)=0 then raise exception 'Unknown guest bed check';end if;body:=replace(body,old,new);execute body;
end $patch$;
notify pgrst,'reload schema';
