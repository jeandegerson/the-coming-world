-- Run once after countryside.sql. Only tcw_play exposes these changes.
alter table tcw.players add column bite bigint;
create table tcw.horses(
 name text primary key, stall real not null,
 rider uuid unique references tcw.players(uid) on delete set null,
 x real not null default 14,z real not null,yaw real not null default -1.570796,
 until_ms bigint not null default 0
);
alter table tcw.horses enable row level security;
revoke all on tcw.horses from public,anon,authenticated;
insert into tcw.horses(name,stall,z) values
 ('Sorrel',11.8,11.8),('Ash',15.4,15.4),('Bay',19,19);

-- Mirror the smooth bends, headwaters and bank widths from town.js.
create function tcw.ease(t double precision) returns double precision
language sql immutable set search_path='' as $$
 select case when t<=0 then 0 when t>=1 then 1 else t*t*(3-2*t) end
$$;
create function tcw.bank(x double precision,z double precision) returns boolean
language sql immutable set search_path='' as $$
 with bends as (select tcw.ease((z-96)/42) u,tcw.ease((31-z)/24) d,tcw.ease((z-1520)/80) h),
 river as (select
 (23.7+2.1*tcw.ease((60-z)/20)+.65*sin((z-55)*.17))*(1-u-d)
 +u*(7+6*sin(z*.048)+3*cos(z*.091))-5*tcw.ease((z-100)/27)*(1-tcw.ease((z-155)/34))
 +d*(32+4*sin(z*.042)+2*sin(z*.113)) as cx,
 (7.6+1.12*sin(z*.051)*tcw.ease((abs(z-75)-25)/42)+.48*cos(z*.107)*tcw.ease((abs(z-75)-25)/50))*(1-h)+1.28*h as w
 from bends)
 select z<=1600 and abs(x-cx)<=w+2.81 and
 ((abs(x-cx)>=w+.51 and abs(z-36.6)>1.32 and abs(z-69)>1.83)
 or (x between 35.09 and 44.41 and abs(z-19)<=1.15)) from river
$$;
revoke all on function tcw.ease(double precision),tcw.bank(double precision,double precision) from public,anon,authenticated;

create or replace function tcw.perform_action(actor uuid, op text default 'read', target text default '', px real default null,pz real default null,heading real default null,revision bigint default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 h tcw.horses; u uuid:=actor; p tcw.players; item tcw.objects; ms bigint; left_ms int; dirty boolean:=false;
begin
 if u is null then raise exception 'Sign in first'; end if;
 select * into p from tcw.players where uid=u for update;
 if not found then
   insert into tcw.players(uid,account) values(u,auth.uid()) on conflict do nothing;
   select * into strict p from tcw.players where uid=u for update;
 end if;
 ms:=floor(extract(epoch from clock_timestamp())*1000);
 select * into h from tcw.horses where rider=u for update;
 if h.until_ms<=ms then
   update tcw.horses set rider=null where rider=u;
   h:=null;
 end if;
 if op is null or op not in ('mount','dismount','rod','cast','fish','uncast','read','save','buy','pickup','hold','stow','drop','start','stop') then raise exception 'Unknown action';end if;
 if op not in ('read','save') and revision is distinct from p.rev then raise exception 'Refresh inventory';end if;
 if op<>'read' then
   if px is null or pz is null or heading is null or not (px between -74 and 82 and pz between -1560 and 1610 and abs(heading)<=3.15)
    or sqrt((px-p.x)^2+(pz-p.z)^2)>1.2+greatest(0,ms-p.stamp)*(case when h.name is null then .0032 else .0065 end) then raise exception 'Invalid position';end if;
   if p.bite is not null and (abs(px-p.x)>.005 or abs(pz-p.z)>.005 or op not in ('cast','fish','save')) then
     p.bite:=null;dirty:=true;
   end if;
   p.x:=px;p.z:=pz;p.yaw:=heading;p.stamp:=ms;
 end if;
 if h.name is not null and op not in ('read','save','dismount') then raise exception 'Dismount first'; end if;
 if op='mount' then
   if p.hand is not null then raise exception 'Stow your item first';end if;
   select * into h from tcw.horses where name=target for update;
   if not found or (h.rider is not null and h.until_ms>ms) then raise exception 'Horse unavailable';end if;
   if h.until_ms<=ms then h.x:=14;h.z:=h.stall;h.yaw:=-1.570796;end if;
   if (p.x-h.x)^2+(p.z-h.z)^2>12.96 then raise exception 'Move closer';end if;
   p.x:=h.x;p.z:=h.z;p.yaw:=h.yaw;dirty:=true;
 elsif op='dismount' then
   if h.name is null then raise exception 'Already on foot';end if;
   update tcw.horses set rider=null,x=p.x,z=p.z,yaw=p.yaw,until_ms=ms+180000 where name=h.name;
   h:=null;dirty:=true;
 elsif op='rod' then
   if (p.x-46.4)^2+(p.z-18.5)^2>12.96 then raise exception 'Move closer to the fisherman';end if;
   if p.gold<5+(case when p.hand='gold' then 1 else 0 end) then raise exception 'Not enough gold';end if;
   p.gold:=p.gold-5;dirty:=true;
   insert into tcw.earnings values('fisherman',5) on conflict(seller) do update set gold=tcw.earnings.gold+5;
   insert into tcw.objects(id,sku,place,owner,remaining) values(gen_random_uuid()::text,'rod','bag',u,1);
 elsif op in ('cast','fish') then
   if not exists(select from tcw.objects where owner=u and id=p.hand and sku='rod') then raise exception 'Equip a fishing rod';end if;
   if not tcw.bank(p.x,p.z) then raise exception 'Move closer to the river';end if;
   if op='fish' then
     if p.bite is null or ms<p.bite or ms>p.bite+60000 then raise exception 'Cast again';end if;
     insert into tcw.objects(id,sku,place,owner,remaining) values(gen_random_uuid()::text,'fish','bag',u,1);
   end if;
   p.bite:=ms+12000+floor(random()*18000)::bigint;dirty:=true;
 elsif op='uncast' then p.bite:=null;dirty:=true;
 end if;
 if h.name is not null and op<>'read' then
   update tcw.horses set rider=u,x=p.x,z=p.z,yaw=p.yaw,until_ms=ms+75000 where name=h.name;
 end if;
 if p.started is not null then
   select * into strict item from tcw.objects where owner=u and id=p.hand for update;
   left_ms:=item.remaining-greatest(0,ms-p.started);
   if left_ms<=0 then
     delete from tcw.objects where id=p.hand;
     p.hand:=null;p.started:=null;dirty:=true;op:='save';
   elsif op in ('stow','drop','stop','hold','pickup') then
     update tcw.objects set remaining=left_ms where id=p.hand;
     p.started:=null;
   elsif op='start' then raise exception 'Already eating or drinking';
   end if;
 elsif op='stop' then raise exception 'Already stopped';
 end if;
 if op in ('buy','pickup','hold','stow','drop','start','stop') then
   dirty:=true;
   if op in ('buy','pickup') then
     select * into item from tcw.objects where id=target and place=case when op='buy' then 'stock' else 'floor' end for update;
     if not found then raise exception 'Item no longer available';end if;
     if sqrt((item.x-p.x)^2+(item.z-p.z)^2)>3.6 then raise exception 'Move closer';end if;
     if op='buy' then
       if p.gold-(case when p.hand='gold' then 1 else 0 end)<item.price then raise exception 'Not enough gold';end if;
       p.gold:=p.gold-item.price;
       insert into tcw.earnings values(item.seller,item.price) on conflict(seller) do update set gold=tcw.earnings.gold+excluded.gold;
     else p.hand:=target;
     end if;
     if item.sku='gold' then
       delete from tcw.objects where id=target;p.gold:=p.gold+1;p.hand:='gold';
     else update tcw.objects set owner=u,place='bag',x=null,z=null where id=target;
     end if;
   elsif op='hold' then
     if not coalesce((target='gold' and p.gold>0) or exists(select 1 from tcw.objects where id=target and owner=u),false) then raise exception 'Item no longer available';end if;
     p.hand:=target;
   elsif p.hand is null or p.hand is distinct from target then raise exception 'Item no longer held';
   elsif op='stow' then p.hand:=null;
   elsif op='start' then
     if target='gold' or exists(select from tcw.objects where id=target and sku in ('rod','fish')) then raise exception 'Inedible';end if;
     p.started:=ms;
   elsif op='drop' then
     if target='gold' then
       p.gold:=p.gold-1;
       insert into tcw.objects(id,sku,place,x,z,remaining) values(gen_random_uuid()::text,'gold','floor',p.x+.62*sin(p.yaw),p.z+.62*cos(p.yaw),1);
     else
       update tcw.objects set place='floor',owner=null,x=p.x+.62*sin(p.yaw),z=p.z+.62*cos(p.yaw) where id=target and owner=u;
     end if;
     p.hand:=null;
   end if;
 end if;
 if dirty then p.rev:=p.rev+1;end if;
 if dirty or op='save' then
   update tcw.players set bite=p.bite,x=p.x,z=p.z,yaw=p.yaw,stamp=p.stamp,hand=p.hand,gold=p.gold,started=p.started,rev=p.rev where uid=u;
 end if;
 return jsonb_build_object('now',ms,'id',p.id,'x',p.x,'z',p.z,'yaw',p.yaw,'rev',p.rev,'hand',p.hand,'started',p.started,
 'bite',p.bite,'mount',h.name,
 'horses',(select jsonb_agg(jsonb_build_object('name',m.name,
 'x',case when m.until_ms>ms then m.x else 14 end,
 'z',case when m.until_ms>ms then m.z else m.stall end,
 'yaw',case when m.until_ms>ms then m.yaw else -1.570796 end,
 'rider',case when m.until_ms>ms then r.id end))
 from tcw.horses m left join tcw.players r on r.uid=m.rider),
 'bag',coalesce((select jsonb_agg(jsonb_build_object('id',id,'sku',sku,'remaining',remaining) order by id) from tcw.objects where owner=u),'[]') ||
 case when p.gold>0 then jsonb_build_array(jsonb_build_object('id','gold','sku','gold','count',p.gold)) else '[]'::jsonb end,
 'stock',coalesce((select jsonb_agg(id) from tcw.objects where place='stock'),'[]'),
 'floor',coalesce((select jsonb_agg(jsonb_build_object('id',id,'sku',sku,'remaining',remaining,'x',x,'z',z)) from tcw.objects where place='floor' and abs(x-p.x)<60 and abs(z-p.z)<120),'[]'),
 'changes',coalesce((select jsonb_object_agg(id,state) from tcw.changes where region='village'),'{}'));
end $$;
