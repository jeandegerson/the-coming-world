-- The village mill is a single shared physical workshop. No public table
-- access, separate crafting endpoint or per-client production timer.
create table tcw.mill_batch(
 singleton boolean primary key check(singleton),owner uuid references tcw.players(uid) on delete set null,
 wheat integer not null default 0 check(wheat>=0),flour integer not null default 0 check(flour>=0),
 running boolean not null default false,progress bigint not null default 0,tick bigint not null default 0,
 touched bigint not null default 0,angle double precision not null default 0
);
insert into tcw.mill_batch(singleton) values(true);
create table tcw.mill_returns(owner uuid primary key references tcw.players(uid) on delete cascade,
 wheat int not null default 0 check(wheat>=0),flour int not null default 0 check(flour>=0));
create table tcw.baker_jobs(owner uuid primary key references tcw.players(uid) on delete cascade,ready bigint not null,loaves int not null check(loaves>0));
alter table tcw.mill_batch enable row level security;
alter table tcw.mill_returns enable row level security;
alter table tcw.baker_jobs enable row level security;
revoke all on tcw.mill_batch,tcw.mill_returns,tcw.baker_jobs from public,anon,authenticated;
create function tcw.mill_rules() returns jsonb language sql immutable set search_path='' as $$
 select jsonb_build_object('ratio',2,'period',10000,'capacity',20,'abandon',300000,'bakeMs',15000,'loaves',2,'npcPeriod',90000,'npcFlourCapacity',16)
$$;

-- Keep the original two wheat plots. A ripe sheaf is a normal gatherable
-- item, subject to the same atomic collection and unseen renewal rules.
insert into tcw.renewal_config(sku,interval_ms) values('wheat',300000);
with fields(id,ax,az,bx,bz,cx,cz,dx,dz) as(values
 (1,-67.,-2.4,-42.,-5.3,-44.5,-17.4,-69.,-13.4),
 (2,-42.,-23.,-10.,-20.,-14.,-34.,-49.,-33.)),
 positions as(select f.id,i,j,(i+.5)/6.0 u,(j+.5)/4.0 v,ax,az,bx,bz,cx,cz,dx,dz
 from fields f cross join generate_series(0,5)i cross join generate_series(0,3)j)
insert into tcw.gathering(id,sku,x,z,height,habitat)
 select 'wild:wheat/'||id||'/'||i||'/'||j,'wheat',
 (1-v)*((1-u)*ax+u*bx)+v*((1-u)*dx+u*cx),
 (1-v)*((1-u)*az+u*bz)+v*((1-u)*dz+u*cz),.31,'field' from positions;

-- Selling harvested wheat is worth 1 coin; two purchased wheat cost 4,
-- one flour costs 5. Flour from the mill can be sold to the baker for 3.
insert into tcw.offers(merchant,kind,ask,bid,units,payee,cx,cz,radius) values
 (8,'wheat',2,1,24,'Miller',35,93,57),(8,'flour',5,2,16,'Miller',35,93,57),
 (2,'flour',6,3,0,'Baker',10,29,21);

-- Only take the mill row lock if a production boundary or expiry is due,
-- or the interacting player explicitly needs to commit partial progress.
-- No other owner's player row is locked: abandoned goods go to a private
-- receipt and enter their existing bag atomically on their next request.
create function tcw.advance_mill(ms bigint,force_tick boolean default false) returns void
language plpgsql set search_path='' as $$
declare b tcw.mill_batch;rules jsonb:=tcw.mill_rules(); ratio int;period int;abandon int;elapsed bigint;made int;
begin
 ratio:=(rules->>'ratio')::int;period:=(rules->>'period')::int;abandon:=(rules->>'abandon')::int;
 if not force_tick and not exists(select from tcw.mill_batch where singleton and owner is not null and
   (touched+abandon<=ms or running and tick+period-progress<=ms)) then return;end if;
 select * into strict b from tcw.mill_batch where singleton for update;
 if b.owner is null then return;end if;
 if b.running then
   elapsed:=greatest(0,least(ms,b.touched+abandon)-b.tick);
   elapsed:=least(elapsed,greatest(0,((b.wheat/ratio)*period)::bigint-b.progress));
   made:=least(b.wheat/ratio,((b.progress+elapsed)/period)::int);
   b.wheat:=b.wheat-ratio*made;b.flour:=b.flour+made;
   b.progress:=case when b.wheat>=ratio then (b.progress+elapsed)%period else 0 end;
   b.running:=b.wheat>=ratio;b.tick:=ms;b.angle:=mod((b.angle+elapsed*.0009)::numeric,6.283185307179586)::double precision;
 end if;
 if b.touched+abandon<=ms then
   if b.wheat>0 or b.flour>0 then
     insert into tcw.mill_returns(owner,wheat,flour) values(b.owner,b.wheat,b.flour)
     on conflict(owner) do update set wheat=tcw.mill_returns.wheat+excluded.wheat,flour=tcw.mill_returns.flour+excluded.flour;
   end if;
   b.owner:=null;b.running:=false;b.wheat:=0;b.flour:=0;b.progress:=0;b.touched:=0;
 end if;
 update tcw.mill_batch set owner=b.owner,wheat=b.wheat,flour=b.flour,running=b.running,progress=b.progress,tick=b.tick,touched=b.touched,angle=b.angle where singleton;
end $$;
-- Marcel mills his own stock only while the shared workshop is free.
-- A nonblocking lock order prevents a merchant sale from waiting on the mill.
create function tcw.npc_mill(ms bigint) returns void
language plpgsql set search_path='' as $$
declare f tcw.offers;w tcw.offers;rules jsonb:=tcw.mill_rules();ratio int;
begin
 ratio:=(rules->>'ratio')::int;
 if not exists(select from tcw.mill_batch where singleton and owner is null)
    or not exists(select from tcw.offers where merchant=8 and kind='flour' and units<(rules->>'npcFlourCapacity')::int and made+(rules->>'npcPeriod')::int<=ms)
    then return;end if;
 perform 1 from tcw.mill_batch where singleton and owner is null for update skip locked;
 if not found then return;end if;
 select * into f from tcw.offers where merchant=8 and kind='flour' for update skip locked;
 if not found or f.units>=(rules->>'npcFlourCapacity')::int or f.made+(rules->>'npcPeriod')::int>ms then return;end if;
 select * into w from tcw.offers where merchant=8 and kind='wheat' for update skip locked;
 if not found or w.units<ratio then return;end if;
 update tcw.offers set units=units-ratio where merchant=8 and kind='wheat';
 update tcw.offers set units=units+1,made=ms where merchant=8 and kind='flour';
end $$;
create function tcw.mill_state() returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('owner',p.id,'wheat',b.wheat,'flour',b.flour,'running',b.running,'progress',b.progress,'tick',b.tick,'expires',b.touched+(tcw.mill_rules()->>'abandon')::bigint,'angle',b.angle)
 from tcw.mill_batch b left join tcw.players p on p.uid=b.owner where b.singleton
$$;
revoke all on function tcw.mill_rules(),tcw.advance_mill(bigint,boolean),tcw.npc_mill(bigint),tcw.mill_state() from public,anon,authenticated;

do $migration$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
 body:=replace(body,$a$'shear_begin','shear_finish','shear_cancel','plan'$a$,$a$'mill_load','mill_start','mill_stop','mill_collect','mill_return','bake_bread','shear_begin','shear_finish','shear_cancel','plan'$a$);
 body:=replace(body,$a$ if op in ('shear_begin','shear_finish','shear_cancel') then$a$,$a$
 if op in ('mill_load','mill_start','mill_stop','mill_collect','mill_return') then
  declare b tcw.mill_batch;rules jsonb:=tcw.mill_rules(); n int; ratio int; capacity int; sx real;sz real;up boolean;ids text[];
  begin
   ratio:=(rules->>'ratio')::int;capacity:=(rules->>'capacity')::int;
   if p.started is not null or h.name is not null then raise exception 'Work at the mill on foot';end if;
   -- The same blueprint points as mill.js. Include a floor check so a
   -- player cannot pour through the ceiling or collect from above.
   up:=op in ('mill_load','mill_return');
   sx:=case when up then 34.0 when op='mill_collect' then 34.85 else 35.12 end;
   sz:=case when up then 92.6 when op='mill_collect' then 94.25 else 91.2 end;
   if p.loft is distinct from up or (p.x-sx)^2+(p.z-sz)^2>5.5225 or p.x not between 32.12 and 37.68 or p.z not between 89.6 and 95.6
      then raise exception 'Stand beside the correct mill station';end if;
   if target !~ '^[1-9][0-9]{0,2}$' then raise exception 'Invalid quantity';end if;
   n:=target::int;
   perform tcw.advance_mill(ms,true);
   select * into strict b from tcw.mill_batch where singleton for update;
   if b.owner is not null and b.owner<>u then raise exception 'Another player is using the mill';end if;
   if op='mill_load' then
     if n>capacity-b.wheat then raise exception 'Not enough room in the hopper';end if;
     if not exists(select from tcw.objects where owner=u and place='bag' and id=p.hand and sku='wheat') then raise exception 'Hold wheat first';end if;
     select array_agg(g.id) into ids from(select id from tcw.objects where owner=u and place='bag' and sku='wheat' order by (id=p.hand) desc,id limit n for update) g;
     if cardinality(ids) is distinct from n then raise exception 'Not enough wheat';end if;
     delete from tcw.objects where id=any(ids) and owner=u;
     select id into p.hand from tcw.objects where owner=u and place='bag' and sku='wheat' order by id limit 1;
     b.owner:=u;b.wheat:=b.wheat+n;
   else
     if b.owner is distinct from u then raise exception 'There is no batch of yours in the mill';end if;
     if op='mill_start' then
       if b.wheat<ratio then raise exception 'Put at least two wheat in the hopper';end if;
       b.running:=true;b.tick:=ms;
     elsif op='mill_stop' then b.running:=false;b.tick:=ms;
     elsif op='mill_collect' then
       if n>b.flour then raise exception 'Not enough flour in the sack';end if;
       insert into tcw.objects(id,sku,place,owner,remaining,origin,source_site)
       select gen_random_uuid()::text,'flour','bag',u,1,'crafted','mill' from generate_series(1,n);
       b.flour:=b.flour-n;
     elsif op='mill_return' then
       if b.running or n>b.wheat then raise exception 'Stop the mill and check the hopper';end if;
       insert into tcw.objects(id,sku,place,owner,remaining,origin,source_site)
       select gen_random_uuid()::text,'wheat','bag',u,1,'player','mill-return' from generate_series(1,n);
       b.wheat:=b.wheat-n;
       if b.wheat<ratio then b.progress:=0;end if;
     end if;
   end if;
   b.touched:=ms;
   if b.wheat=0 and b.flour=0 then b.owner:=null;b.running:=false;b.progress:=0;b.touched:=0;end if;
   update tcw.mill_batch set owner=b.owner,wheat=b.wheat,flour=b.flour,running=b.running,
    progress=b.progress,tick=b.tick,touched=b.touched,angle=b.angle where singleton;
   dirty:=true;
  end;
 elsif op='bake_bread' then
   if p.loft or p.started is not null or h.name is not null or (p.x-15.25)^2+(p.z-30.38)^2>5.5225 then raise exception 'Stand beside the bakery oven';end if;
   if exists(select from tcw.baker_jobs where owner=u) then raise exception 'Your bread is already baking';end if;
   delete from tcw.objects where id=p.hand and owner=u and sku='flour' and place='bag';
   if not found then raise exception 'Hold flour first';end if;
   insert into tcw.baker_jobs values(u,ms+(tcw.mill_rules()->>'bakeMs')::int,(tcw.mill_rules()->>'loaves')::int);
   select id into p.hand from tcw.objects where owner=u and place='bag' and sku='flour' order by id limit 1;
   dirty:=true;
 elsif op in ('shear_begin','shear_finish','shear_cancel') then$a$);
 -- Read/other valid actions settle due work without extra frontend requests.
 body:=replace(body,$a$ if dirty then p.rev:=p.rev+1;end if;$a$,$a$
 perform tcw.advance_mill(ms);
 perform tcw.npc_mill(ms);
 -- A nearby owner remains in control, including when standing still.
 update tcw.mill_batch set touched=ms where singleton and owner=u and touched<ms-30000 and (p.x-34.9)^2+(p.z-92.6)^2<100;
 declare receipt tcw.mill_returns; baked tcw.baker_jobs;
 begin
   delete from tcw.mill_returns where owner=u returning * into receipt;
   if found then
     insert into tcw.objects(id,sku,place,owner,remaining,origin,source_site)
       select gen_random_uuid()::text,'wheat','bag',u,1,'player','mill-return' from generate_series(1,receipt.wheat)
       union all select gen_random_uuid()::text,'flour','bag',u,1,'crafted','mill' from generate_series(1,receipt.flour);
     dirty:=true;
   end if;
   delete from tcw.baker_jobs where owner=u and ready<=ms returning * into baked;
   if found then
     insert into tcw.objects(id,sku,place,owner,remaining,origin,source_site)
       select gen_random_uuid()::text,'bread','bag',u,40000,'crafted','bakery' from generate_series(1,baked.loaves);
     dirty:=true;
   end if;
 end;
 if dirty then p.rev:=p.rev+1;end if;$a$);
 body:=replace(body,$a$     if item.ready_ms>ms then raise exception 'Still cooking';end if;$a$,$a$     if item.ready_ms>ms then raise exception 'Still cooking';end if;
     if op='pickup' and item.x between 32 and 37.8 and item.z between 89.66 and 95.7 and coalesce(item.loft,false)<>p.loft then raise exception 'Use the correct mill floor';end if;$a$);
 body:=replace(body,$a$'mushroom','shears','wool')$a$,$a$'mushroom','shears','wool','wheat','flour')$a$);
 body:=replace(body,$a$'shearReward',shear_reward$a$,$a$'mill',tcw.mill_state(),'millRules',tcw.mill_rules(),'baking',(select ready from tcw.baker_jobs where owner=u),'shearReward',shear_reward$a$);
 if position('tcw.advance_mill(ms,true)' in body)=0 or position('''mill'',tcw.mill_state()' in body)=0 or position('''wool'',''wheat'',''flour''' in body)=0 or position('delete from tcw.mill_returns where owner=u' in body)=0 then raise exception 'Unexpected land_action definition';end if;
 execute body;
end $migration$;
