-- Communal beds: biological growth is elapsed time, not a global calendar.
create table tcw.crop_plots(
 id int primary key,kind text not null check(kind in ('turnip','cabbage','leek')),
 x real not null,z real not null,planted bigint,ready bigint,
 check((planted is null and ready is null) or (planted is not null and ready>planted))
);
alter table tcw.crop_plots enable row level security;
revoke all on tcw.crop_plots from public,anon,authenticated;
create function tcw.crop_duration(kind text) returns bigint language sql immutable set search_path='' as $$
 select case kind when 'turnip' then 720000 when 'cabbage' then 960000 when 'leek' then 1200000 end::bigint
$$;
insert into tcw.crop_plots(id,kind,x,z,planted,ready)
select bed*9+i+1,kind,-7.7+(i%3)*1.7,-19.6-bed*5.6+(i/3)*1.35,
 case when i in (0,1,3,4,6) then ms-tcw.crop_duration(kind)-1000 when i in (5,7) then ms-tcw.crop_duration(kind)*3/5 end,
 case when i in (0,1,3,4,6) then ms-1000 when i in (5,7) then ms+tcw.crop_duration(kind)*2/5 end
 from (values(0,'turnip'),(1,'cabbage'),(2,'leek')) beds(bed,kind)
 cross join generate_series(0,8)i cross join (select floor(extract(epoch from clock_timestamp())*1000)::bigint ms)t;
create function tcw.crop_state(px real,pz real) returns jsonb language sql stable set search_path='' as $$
 select case when (px+6)^2+(pz+23.85)^2<10000 then
 coalesce((select jsonb_agg(jsonb_build_object('id',id,'kind',kind,'planted',planted,'ready',ready) order by id) from tcw.crop_plots),'[]'::jsonb)
 else '[]'::jsonb end
$$;
revoke all on function tcw.crop_duration(text),tcw.crop_state(real,real) from public,anon,authenticated;
-- The gardener stocks starter seed; successful communal harvests yield
-- seed as well, so the fields never rely on periodic resets.
insert into tcw.offers(merchant,kind,ask,bid,units,payee,cx,cz,radius) values
 (20,'turnipSeed',1,null,60,'Monastery',-20,82,24),
 (20,'cabbageSeed',1,null,60,'Monastery',-20,82,24),
 (20,'leekSeed',1,null,60,'Monastery',-20,82,24),
 (21,'turnip',2,1,0,'Monastery',-25,82,24),
 (21,'cabbage',2,1,0,'Monastery',-25,82,24),
 (21,'leek',2,1,0,'Monastery',-25,82,24);
-- Integrate the existing authenticated land-action transaction: row-lock,
-- bag mutation, inventory revision and shared world snapshot are atomic.
do $crop$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
 body:=replace(body,$a$op not in ('mill_load'$a$,$a$op not in ('crop_sow','crop_harvest','mill_load'$a$);
 body:=replace(body,$a$ if op in ('mill_load','mill_start','mill_stop','mill_collect','mill_return') then$a$,$a$
 if op in ('crop_sow','crop_harvest') then
  declare c tcw.crop_plots; seed text; held_seed text;
  begin
   if p.loft or p.started is not null or h.name is not null or target !~ '^[1-9][0-9]?$' then raise exception 'Work at the garden on foot';end if;
   select * into c from tcw.crop_plots where id=target::int for update;
   if not found or (p.x-c.x)^2+(p.z-c.z)^2>5.5225 then raise exception 'Stand beside the garden bed';end if;
   seed:=c.kind||'Seed';
   if op='crop_sow' then
     if c.planted is not null then raise exception 'This soil is already planted';end if;
     if p.hand is not null and not exists(select from tcw.objects where id=p.hand and owner=u and sku=seed and place='bag') then raise exception 'Stow the held item first';end if;
     select id into held_seed from tcw.objects where owner=u and place='bag' and sku=seed order by (id=p.hand) desc,id limit 1 for update;
     if not found then raise exception 'You need seed from the gardener or a harvest';end if;
     delete from tcw.objects where id=held_seed and owner=u;
     if p.hand=held_seed then p.hand:=null;end if;
     update tcw.crop_plots set planted=ms,ready=ms+tcw.crop_duration(c.kind) where id=c.id;
   else
     if p.hand is not null then raise exception 'Stow the held item first';end if;
     if c.ready is null or c.ready>ms then raise exception 'The crop is not ripe';end if;
     insert into tcw.objects(id,sku,place,owner,remaining,origin,source_site)
     select gen_random_uuid()::text,c.kind,'bag',u,40000,'crafted','garden:'||c.id from generate_series(1,2)
     union all select gen_random_uuid()::text,seed,'bag',u,1,'crafted','garden:'||c.id from generate_series(1,2);
     update tcw.crop_plots set planted=null,ready=null where id=c.id;
   end if;
   dirty:=true;
  end;
 elsif op in ('mill_load','mill_start','mill_stop','mill_collect','mill_return') then$a$);
 body:=replace(body,$a$'wool','wheat','flour','dough')$a$,$a$'wool','wheat','flour','dough','turnipSeed','cabbageSeed','leekSeed')$a$);
 body:=replace(body,$a$product in ('pie','stew')$a$,$a$product in ('pie','stew','turnip','cabbage','leek')$a$);
 body:=replace(body,$a$'baker',tcw.baker_state(ms)$a$,$a$'crops',tcw.crop_state(p.x,p.z),'baker',tcw.baker_state(ms)$a$);
 if position('crop_sow' in body)=0 or position('tcw.crop_state(p.x,p.z)' in body)=0 or position('''turnipSeed'',''cabbageSeed'',''leekSeed''' in body)=0 then raise exception 'Unexpected land_action definition';end if;
 execute body;
end $crop$;
do $food$
declare body text:=pg_get_functiondef('tcw.food_nourishment(text,bigint)'::regprocedure);
begin
 body:=replace(body,$a$('pie',80,40000)$a$,$a$('turnip',15,40000),('cabbage',20,40000),('leek',15,40000),('pie',80,40000)$a$);
 if position('''turnip'',15,40000' in body)=0 then raise exception 'Unexpected food function';end if;
 execute body;
end $food$;
notify pgrst,'reload schema';
