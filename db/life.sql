-- After outdoors.sql. Keep the existing economy implementation and public RPC intact.
create table tcw.dwellings(
 key text primary key,x real not null,z real not null,phase int not null,
 resident text,trade text,tool text,keepsake text
);
create table tcw.skiff(
 singleton boolean primary key default true check(singleton),
 x real not null default 33,z real not null default 19,yaw real not null default 0,
 stamp bigint not null default 0
);
insert into tcw.skiff default values;
create table tcw.places(
 uid uuid primary key references tcw.players(uid) on delete cascade,
 berth int unique check(berth between 0 and 2),
 bed text unique references tcw.dwellings(key),
 seated boolean not null default false,joined bigint not null,expires bigint not null,
 check((berth is null)<>(bed is null))
);
alter table tcw.dwellings enable row level security;
alter table tcw.skiff enable row level security;
alter table tcw.places enable row level security;
revoke all on tcw.places,tcw.dwellings,tcw.skiff from public,anon,authenticated;

-- Keep identical river geometry for fishing, boat movement and safe exits.
create function tcw.channel(z double precision,out cx double precision,out w double precision)
language sql immutable set search_path='' as $$
 with bends as (select tcw.ease((z-96)/42) u,tcw.ease((31-z)/24) d,tcw.ease((z-1520)/80) h),
 river as (select
 (23.7+2.1*tcw.ease((60-z)/20)+.65*sin((z-55)*.17))*(1-u-d)
 +u*(7+6*sin(z*.048)+3*cos(z*.091))-5*tcw.ease((z-100)/27)*(1-tcw.ease((z-155)/34))
 +d*(32+4*sin(z*.042)+2*sin(z*.113)) as cx,
 (7.6+1.12*sin(z*.051)*tcw.ease((abs(z-75)-25)/42)+.48*cos(z*.107)*tcw.ease((abs(z-75)-25)/50))*(1-h)+1.28*h as w
 from bends) select cx,w from river
$$;
revoke all on function tcw.channel(double precision) from public,anon,authenticated;

alter function tcw.perform_action(uuid,text,text,real,real,real,bigint) rename to land_action;
revoke all on function tcw.land_action(uuid,text,text,real,real,real,bigint) from public,anon,authenticated;

create function tcw.perform_action(actor uuid, op text default 'read', target text default '', px real default null,pz real default null,heading real default null,revision bigint default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 ms bigint:=floor(extract(epoch from clock_timestamp())*1000);
 u uuid:=actor; result jsonb; b tcw.skiff; seat tcw.places; house tcw.dwellings;
 captain uuid; slot int; dx real; dz real; cx float8; w float8; channel_limit float8;
begin
 -- Keep land coordinates as a recovery point while sleeping or afloat.
 perform 1 from tcw.players where uid=u for update;
 select * into seat from tcw.places where uid=u;
 if seat.uid is not null or op in ('board','sleep','leave','wake','sitboat','standboat') then
   select * into b from tcw.skiff for update;
   delete from tcw.places where expires<=ms;
   select * into seat from tcw.places where uid=u;
   select uid into captain from tcw.places where berth is not null order by joined,berth limit 1;
   if captain is null and b.stamp+180000<ms then
     update tcw.skiff set x=33,z=19,yaw=0 returning * into b;
   end if;
   if op not in ('save','read') and revision is distinct from (select rev from tcw.players where uid=u) then
     raise exception 'Refresh inventory';
   end if;
   if seat.uid is null and op in ('board','sleep') then
     result:=tcw.land_action(u,'save','',px,pz,heading,revision);
     if result->>'hand' is not null or result->>'mount' is not null then raise exception 'Dismount and stow your item first';end if;
     if op='board' then
       if (px-b.x)^2+(pz-b.z)^2>18.49 then raise exception 'Move closer to the boat';end if;
       select i into slot from generate_series(0,2) i where not exists(select from tcw.places where berth=i) order by i limit 1;
       if slot is null then raise exception 'Boat full · three people aboard';end if;
       insert into tcw.places(uid,berth,joined,expires) values(u,slot,ms,ms+65000);
       if captain is null then update tcw.skiff set stamp=ms;end if;
     else
       select * into house from tcw.dwellings where key=target;
       if not found or (px-house.x)^2+(pz-house.z)^2>12.96 then raise exception 'Move closer to the bed';end if;
       if house.resident is not null and (ms/1000+house.phase)%1200<210 then raise exception 'Resident asleep';end if;
       if exists(select from tcw.places where bed=target) then raise exception 'Bed occupied';end if;
       insert into tcw.places(uid,bed,joined,expires) values(u,target,ms,ms+65000);
     end if;
   elsif seat.uid is not null then
     if seat.berth is not null then
       if u=captain and op<>'read' then
         if px is null or pz is null or heading is null or not (px between -74 and 82 and pz between -1554 and 1518 and abs(heading)<=3.15)
            or sqrt((px-b.x)^2+(pz-b.z)^2)>1.3+greatest(0,ms-b.stamp)*.009 then raise exception 'Boat position out of reach';end if;
         select c.cx,c.w into cx,w from tcw.channel(pz) c;
         channel_limit:=case when abs(pz-36.6)<4.2 or abs(pz-69)<4.8 then 1.15 else w-1.42 end;
         if abs(px-cx)>channel_limit or (abs(pz-19)<3.3 and px>33.55) then raise exception 'Steer into the channel';end if;
         update tcw.skiff set x=px,z=pz,yaw=heading,stamp=ms returning * into b;
       end if;
       if op='leave' then
         dx:=(target::jsonb->>0)::real;dz:=(target::jsonb->>1)::real;
         select c.cx,c.w into cx,w from tcw.channel(dz) c;
         if dx is null or dz is null or not (dx between -74 and 82 and dz between -1560 and 1610)
           or (dx-b.x)^2+(dz-b.z)^2>19.36 or
           (abs(dx-cx)<w+.51 and not (dx between 35.1 and 44.4 and abs(dz-19)<=1.14))
           then raise exception 'Bring the boat alongside the bank';end if;
         update tcw.players set x=dx,z=dz,stamp=ms where uid=u;
         delete from tcw.places where uid=u;
       elsif op in ('sitboat','standboat') then
         update tcw.places set seated=(op='sitboat') where uid=u;
       elsif op not in ('save','read') then raise exception 'Leave the boat first';end if;
     else
       select * into house from tcw.dwellings where key=seat.bed;
       if op='wake' or (house.resident is not null and (ms/1000+house.phase)%1200<210) then
         delete from tcw.places where uid=u;
       elsif op not in ('read','save') then raise exception 'Wake up first';end if;
     end if;
     update tcw.places set expires=ms+65000 where uid=u;
   elsif op not in ('read','save','wake','leave') then raise exception 'Place expired';end if;
   if op not in ('read','save') then update tcw.players set rev=rev+1 where uid=u;end if;
   result:=tcw.land_action(u,'read');
 else
   result:=tcw.land_action(u,op,target,px,pz,heading,revision);
 end if;
 select * into b from tcw.skiff;
 if b.stamp+180000<ms and not exists(select from tcw.places where berth is not null and expires>ms) then
   b.x:=33;b.z:=19;b.yaw:=0;
 end if;
 return result||jsonb_build_object(
   'boat',jsonb_build_object('x',b.x,'z',b.z,'yaw',b.yaw,'stamp',b.stamp,'crew',
    coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'slot',a.berth,'sit',a.seated) order by a.joined,a.berth)
      from tcw.places a join tcw.players p on p.uid=a.uid where a.berth is not null and a.expires>ms),'[]')),
   'sleeping',(select bed from tcw.places where uid=u and expires>ms),
   'chest',case when op='read' and target like 'home%' then
    (select jsonb_build_object('key',d.key,'goods',jsonb_strip_nulls(jsonb_build_object('keepsake',d.keepsake,
      'tool',case when (ms/1000+d.phase)%1200<220 or (ms/1000+d.phase)%1200>=1190 then d.tool end)))
     from tcw.dwellings d where d.key=target) end);
end $$;
revoke all on function tcw.perform_action(uuid,text,text,real,real,real,bigint) from public,anon,authenticated;
