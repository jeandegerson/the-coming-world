-- Two attached kitchen gardens. Existing lock generations, inventories,
-- communal beds, natural sites and ownership remain exactly as they were.
create table tcw.housing_gardens(
 id text primary key references tcw.housing_locks(id),
 property text not null unique references tcw.housing_properties(id),
 door_x real not null,door_z real not null,
 cx real not null,cz real not null,hx real not null,hz real not null,
 check(hx>1 and hz>1)
);
alter table tcw.housing_gardens enable row level security;
revoke all on tcw.housing_gardens from public,anon,authenticated;
insert into tcw.housing_locks(id,kind,name,state) values
 ('garden-eastwood','door','Eastwood garden door','closed'),
 ('garden-farmstead','door','Farmhouse garden door','closed');
insert into tcw.housing_gardens values
 ('garden-eastwood','house-eastwood',74.5,12.55,76.25,11,1.75,2.4),
 ('garden-farmstead','house-farmstead',-40.7,-42.15,-38.9,-44,1.8,2.75);
update tcw.housing_properties set description='A shingled cottage at the woodland edge, with a bed, work table and enclosed kitchen garden.' where id='house-eastwood';

alter table tcw.crop_plots add column garden text references tcw.housing_gardens(id);
insert into tcw.crop_plots(id,kind,x,z,planted,ready,garden) values
 (61,'turnip',75.35,9.40,null,null,'garden-eastwood'),(62,'turnip',76.50,9.40,null,null,'garden-eastwood'),
 (63,'cabbage',75.35,10.55,null,null,'garden-eastwood'),(64,'cabbage',76.50,10.55,null,null,'garden-eastwood'),
 (65,'leek',75.35,12.00,null,null,'garden-eastwood'),(66,'leek',76.50,12.00,null,null,'garden-eastwood'),
 (67,'turnip',-39.85,-45.85,null,null,'garden-farmstead'),(68,'turnip',-38.00,-45.85,null,null,'garden-farmstead'),
 (69,'cabbage',-39.85,-44.60,null,null,'garden-farmstead'),(70,'cabbage',-38.00,-44.60,null,null,'garden-farmstead'),
 (71,'leek',-39.85,-43.35,null,null,'garden-farmstead'),(72,'leek',-38.00,-43.35,null,null,'garden-farmstead');
create or replace function tcw.crop_state(px real,pz real) returns jsonb language sql stable set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'kind',c.kind,'planted',c.planted,'ready',c.ready) order by c.id),'[]'::jsonb)
 from tcw.crop_plots c left join tcw.housing_gardens g on g.id=c.garden
 where (c.garden is null and (px-10.6)^2+(pz+17.6)^2<10000)
    or (c.garden is not null and (px-g.cx)^2+(pz-g.cz)^2<10000)
$$;

-- The garden and the house remain two different physically enclosed spaces.
-- The east wall's inner margin joins the garden boundary without a gap in
-- checked checkpoints. No distant action can claim access through a fence.
create function tcw.garden_inside(x real,z real) returns text language sql stable set search_path='' as $$
 select g.id from tcw.housing_gardens g
 where x>=g.cx-g.hx-.12 and x<g.cx+g.hx-.10 and abs(z-g.cz)<g.hz-.10 limit 1
$$;
create function tcw.housing_escape(x real,z real,lid text) returns boolean language sql stable set search_path='' as $$
 select case when exists(select from tcw.housing_gardens where id=lid)
 then tcw.garden_inside(x,z) is not distinct from lid
 else tcw.housing_inside(x,z) is not distinct from lid end
$$;
create or replace function tcw.housing_same_room(ax real,az real,bx real,bz real) returns boolean
language sql stable set search_path='' as $$
 select coalesce(tcw.garden_inside(ax,az),tcw.housing_inside(ax,az))
 is not distinct from coalesce(tcw.garden_inside(bx,bz),tcw.housing_inside(bx,bz))
$$;
-- A house key (also on a ring) operates its garden door. Replacing
-- the house lock invalidates old keys for BOTH doors, independently of
-- the latch state. Garden locks have no separate legal owner or spare key.
create or replace function tcw.housing_has_key(who uuid,lid text) returns boolean
language sql stable set search_path='' as $$
 select exists(select from tcw.housing_keys k join tcw.housing_locks l on l.id=k.lock_id and k.generation=l.generation
 where k.lock_id=coalesce((select g.property from tcw.housing_gardens g where g.id=lid),lid)
 and tcw.housing_key_carried(who,k.id))
$$;
create or replace function tcw.housing_check_move(ax real,az real,bx real,bz real) returns void
language plpgsql stable set search_path='' as $$
declare a text:=tcw.housing_inside(ax,az); b text:=tcw.housing_inside(bx,bz);
 ga text:=tcw.garden_inside(ax,az); gb text:=tcw.garden_inside(bx,bz); pa text; pb text;
begin
 if ga is not distinct from gb and ga is not null then return;end if;
 if ga is distinct from gb then
  if ga is not null then
   select property into strict pa from tcw.housing_gardens where id=ga;
   if exists(select from tcw.housing_locks where id=ga and state<>'open')
      or (b is distinct from pa and exists(select from tcw.housing_locks where id=pa and state<>'open'))
   then raise exception 'Open the garden door first';end if;
   if b=pa and gb is null then return;end if;
  end if;
  if gb is not null then
   select property into strict pb from tcw.housing_gardens where id=gb;
   if exists(select from tcw.housing_locks where id=gb and state<>'open')
      or (a is distinct from pb and exists(select from tcw.housing_locks where id=pb and state<>'open'))
   then raise exception 'Open the garden door first';end if;
   if a=pb and ga is null then return;end if;
  end if;
 end if;
 if a is distinct from b and exists(select from tcw.housing_locks where id in (a,b) and state<>'open')
 then raise exception 'Open the house door first';end if;
end $$;
revoke all on function tcw.garden_inside(real,real),tcw.housing_escape(real,real,text) from public,anon,authenticated;

-- Extend the existing validated operation, preserving row locking,
-- threshold occupancy checks, and all other house and chest behaviour.
do $garden$
declare body text:=pg_get_functiondef('tcw.housing_action(tcw.players,text,text,bigint)'::regprocedure);
 old text; new text;
begin
 old:=$a$ l tcw.housing_locks; h tcw.housing_properties;$a$;
 new:=$a$ l tcw.housing_locks; h tcw.housing_properties; g tcw.housing_gardens;$a$;
 if strpos(body,old)=0 then raise exception 'Unknown housing declaration';end if;
 body:=replace(body,old,new);
 old:=$a$     select * into strict h from tcw.housing_properties where id=lid;$a$;
 new:=$a$     select * into g from tcw.housing_gardens where id=lid;
     if found then
       select * into strict h from tcw.housing_properties where id=g.property;
       if tcw.housing_inside(p.x,p.z) is distinct from g.property and tcw.garden_inside(p.x,p.z) is distinct from g.id
       then raise exception 'Approach the garden door from the house or garden';end if;
       h.door_x:=g.door_x;h.door_z:=g.door_z;
     else
       select * into strict h from tcw.housing_properties where id=lid;
     end if;$a$;
 if strpos(body,old)=0 then raise exception 'Unknown house door handler';end if;
 body:=replace(body,old,new);
 old:=$a$tcw.housing_inside(p.x,p.z) is not distinct from l.id$a$;
 new:=$a$tcw.housing_escape(p.x,p.z,l.id)$a$;
 if strpos(body,old)=0 then raise exception 'Unknown door unlock handler';end if;
 body:=replace(body,old,new);execute body;
 body:=pg_get_functiondef('tcw.housing_state(tcw.players)'::regprocedure);
 old:=$a$tcw.housing_inside(p.x,p.z)=l.id$a$;
 new:=$a$tcw.housing_escape(p.x,p.z,l.id)$a$;
 if strpos(body,old)=0 then raise exception 'Unknown door state handler';end if;
 body:=replace(body,old,new);execute body;
 body:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
 old:=$a$   seed:=c.kind||'Seed';$a$;
 new:=$a$   if c.garden is not null and tcw.garden_inside(p.x,p.z) is distinct from c.garden
   then raise exception 'Enter the private garden first';end if;
   seed:=c.kind||'Seed';$a$;
 if strpos(body,old)=0 then raise exception 'Unknown crop interaction handler';end if;
 body:=replace(body,old,new);execute body;
end $garden$;
notify pgrst,'reload schema';
