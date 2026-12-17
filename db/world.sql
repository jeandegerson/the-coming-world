-- Apply once. No changes to the host project's existing tables or auth settings.
create schema tcw;
revoke all on schema tcw from public,anon,authenticated;
create table tcw.players(
 uid uuid primary key references auth.users on delete cascade,
 id uuid unique default gen_random_uuid(), x real default 0,z real default -2.3,yaw real default 0,
 stamp bigint default 0, gold integer default 20 check(gold>=0),
 hand text,started bigint, rev bigint default 0
);
create table tcw.objects(
 id text primary key, sku text not null, place text check(place in ('stock','bag','floor')),
 owner uuid references tcw.players on delete cascade, x real,z real,
 remaining int not null check(remaining>0),price int,seller text,
 check((place='bag')=(owner is not null))
);
create index tcw_owners on tcw.objects(owner);
create index tcw_floor on tcw.objects(x,z) where place='floor';
create table tcw.earnings(seller text primary key,gold bigint not null);
create table tcw.changes(region text,id text, state jsonb,primary key(region,id));
alter table tcw.players enable row level security;
alter table tcw.objects enable row level security;
alter table tcw.earnings enable row level security;
alter table tcw.changes enable row level security;
insert into tcw.objects(id,sku,place,x,z,remaining,price,seller)
select kind||'-'||i, kind,'stock',
 case when n=27 then 4.8+i/3*.45+(i%3%2)*.09 else x-.82+i*.30 end,
 case when n=27 then z+(i%3-1)*.26 when kind='ale' then z+(i%2)*.23 else z end,
 case when kind='ale' then 180000 else 40000 end,cost,vendor
from (values('ale',5,6.5,15.27,3,'Innkeeper'),('bread',5,14,32.31,2,'Baker'),
 ('apples',27,6.6,26.3,2,'Fruit seller'),('cheese',27,6.6,35.7,3,'Cheesemonger')) a(kind,n,x,z,cost,vendor)
cross join lateral generate_series(0,n-1) i;

create function public.tcw_play(op text default 'read', target text default '', px real default null,pz real default null,heading real default null,revision bigint default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); p tcw.players; item tcw.objects; ms bigint; left_ms int; dirty boolean:=false;
begin
 if u is null then raise exception 'Sign in first'; end if;
 select * into p from tcw.players where uid=u for update;
 if not found then
   insert into tcw.players(uid) values(u) on conflict do nothing;
   select * into strict p from tcw.players where uid=u for update;
 end if;
 ms:=floor(extract(epoch from clock_timestamp())*1000);
 if op is null or op not in ('read','save','buy','pickup','hold','stow','drop','start','stop') then raise exception 'Unknown action';end if;
 if op not in ('read','save') and revision is distinct from p.rev then raise exception 'Refresh inventory';end if;
 if op<>'read' then
   if px is null or pz is null or heading is null or not (px between -24 and 24 and pz between -5 and 99 and abs(heading)<=3.15)
    or sqrt((px-p.x)^2+(pz-p.z)^2)>1.2+greatest(0,ms-p.stamp)*.0032 then raise exception 'Invalid position';end if;
   p.x:=px;p.z:=pz;p.yaw:=heading;p.stamp:=ms;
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
     if target='gold' then raise exception 'Inedible';end if;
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
   update tcw.players set x=p.x,z=p.z,yaw=p.yaw,stamp=p.stamp,hand=p.hand,gold=p.gold,started=p.started,rev=p.rev where uid=u;
 end if;
 return jsonb_build_object('now',ms,'id',p.id,'x',p.x,'z',p.z,'yaw',p.yaw,'rev',p.rev,'hand',p.hand,'started',p.started,
 'bag',coalesce((select jsonb_agg(jsonb_build_object('id',id,'sku',sku,'remaining',remaining) order by id) from tcw.objects where owner=u),'[]') ||
 case when p.gold>0 then jsonb_build_array(jsonb_build_object('id','gold','sku','gold','count',p.gold)) else '[]'::jsonb end,
 'stock',coalesce((select jsonb_agg(id) from tcw.objects where place='stock'),'[]'),
 'floor',coalesce((select jsonb_agg(jsonb_build_object('id',id,'sku',sku,'remaining',remaining,'x',x,'z',z)) from tcw.objects where place='floor' and abs(x-p.x)<60 and abs(z-p.z)<120),'[]'),
 'changes',coalesce((select jsonb_object_agg(id,state) from tcw.changes where region='village'),'{}'));
end $$;
revoke all on function public.tcw_play(text,text,real,real,real,bigint) from public,anon;
grant execute on function public.tcw_play(text,text,real,real,real,bigint) to authenticated;
