create table tcw.timber(key text primary key,x real not null,z real not null,yield int check(yield between 1 and 6),cut bigint,angle real);
create index cut_timber on tcw.timber(cut) where cut is not null;
create table tcw.coffers(key text primary key,x real not null,z real not null);
insert into tcw.coffers values ('home0',5.05,8.86),('home1',-4.95,14.86),('home2',5.05,22.86),('home3',-4.95,28.86),('home4',-4.95,35.86),('home5',-4.95,42.86),('home6',5.05,43.86),('home7',-4.95,49.86),('home8',5.05,50.86),('home9',-12.55,14.86),('home10',-12.55,26.86),('home11',-25.95,15.86),('home12',-25.95,26.86),('home13',-12.620000000000001,48.15),('home14',-18.96,48.3),('home15',-13.58,1.5),('home16',-31.58,114.35),('home17',58.42,21.35),('home18',56.42,79.6),('home19',-31.3,76.29),('home20',-31.3,80.29),('home21',-31.3,84.29),('home22',-31.3,88.29),('home23',-31.3,92.29),('home24',-238,11.38),('home25',-356.7,133.88),('home26',-540.8,-87.12),('home27',-578.7,-128.32),('home28',-614.85,-82.02000000000001),('home29',-659.5,-150.62),('home30',-750.8,306.88),('home31',-923,158.88),('home32',-1078.5,-316.12),('home33',-1326.4,96.17999999999999),('home34',-448.4,-342.02),('home35',-1183.4,-33.62),('home36',92.5,566.83),('home37',85.5,567.33),('home38',123,566.83),('home39',132.5,574.33),('home40',149,575.33),('home41',160.5,573.83),('home42',94,596.83),('home43',86,596.33),('home44',102.5,598.33),('home45',130,597.33),('home46',154,599.83),('home47',160,598.33),('home48',89,622.33),('home49',127,620.83),('home50',152.5,619.33),('home51',97,647.33),('home52',150.5,847.83),('home53',161.5,847.33),('home54',166,831.33),('home55',210.5,419.83),('home56',445,715.33),('home57',736.5,539.33),('home58',975,786.83),('home59',94,576.3),('forge',11.35,41);
revoke all on tcw.timber,tcw.coffers from public,anon,authenticated;
-- Catalog generated from the same collision volumes as the client.
create function tcw.seed_timber(encoded text) returns void language sql set search_path='' as $seed$
 with data as (select decode(encoded,'base64') v), coords as (
 select ((get_byte(v,i)#128)-128)*65536+get_byte(v,i+1)*256+get_byte(v,i+2) a,
 ((get_byte(v,i+3)#128)-128)*65536+get_byte(v,i+4)*256+get_byte(v,i+5) b,get_byte(v,i+6) n
 from data,generate_series(0,length(v)-7,7)i)
 insert into tcw.timber(key,x,z,yield) select a||':'||b,a/100.,b/100.,n from coords on conflict do nothing;
$seed$;
revoke all on function tcw.seed_timber(text) from public,anon,authenticated;
alter table tcw.objects drop constraint objects_check,drop constraint objects_place_check,
 add column coffer text references tcw.coffers(key),
 add check(place in ('stock','bag','floor','carry','chest')),
 add check((place in ('bag','carry'))=(owner is not null)),
 add check((place='chest')=(coffer is not null));
update tcw.objects o set place='carry' from tcw.players p where o.sku='log' and p.uid=o.owner and p.hand=o.id;
update tcw.objects o set place='floor',x=p.x,z=p.z,owner=null from tcw.players p where o.sku='log' and p.uid=o.owner and o.place='bag';
alter table tcw.objects add check(sku<>'log' or place<>'bag');
create unique index one_load on tcw.objects(owner) where place='carry';
do $patch$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
body:=replace(body,'dirty boolean:=false;', 'dirty boolean:=false; tree tcw.timber; vendor int; product text; cost int;');
body:=replace(body,$a$'map','rod','cast'$a$,$a$'trade','chop','store','take','cast'$a$);
body:=replace(body,$a$elsif op='map' then$a$,$a$elsif op='trade' then
  vendor:=split_part(target,':',1)::int;product:=split_part(target,':',2);
  select price,seller into cost,item.seller from (values
   (60,'axe',10,'Smith',13,42,5),(40,'axe',10,'Smith',149,581,38),
   (1,'map',5,'scribe',0,15,30),(17,'rod',5,'fisherman',46,19,18),
   (0,'ale',3,'Innkeeper',5,14,18),(2,'bread',2,'Baker',10,29,21),
   (3,'apples',2,'Fruit seller',4,26,20),(4,'cheese',3,'Cheesemonger',4,34,20),
   (42,'ale',3,'Innkeeper',106,582,33),(38,'bread',2,'Baker',114,576,32),
   (39,'cheese',3,'Cheesemonger',122,580,30)
  ) v(id,sku,price,seller,x,z,r) where v.id=vendor and v.sku=product and (p.x-v.x)^2+(p.z-v.z)^2<=v.r^2;
  if not found then raise exception 'Visit the merchant';end if;
  if p.gold<cost+(case when p.hand='gold' then 1 else 0 end) then raise exception 'Not enough gold';end if;
  if product in ('axe','map','rod') then
   insert into tcw.objects(id,sku,place,owner,remaining) values(gen_random_uuid()::text,product,'bag',u,1);
  else
   update tcw.objects set place='bag',owner=u,x=null,z=null where id=(select o.id from tcw.objects o where o.place='stock' and o.sku=product and (o.z>500)=(vendor>=36) order by id limit 1 for update skip locked);
   if not found then raise exception 'Sold out'; end if;
  end if;
  insert into tcw.earnings values(item.seller,cost) on conflict(seller) do update set gold=tcw.earnings.gold+excluded.gold;
  p.gold:=p.gold-cost;dirty:=true;
 elsif op='chop' then
  if not exists(select from tcw.objects where owner=u and id=p.hand and sku='axe') then raise exception 'Hold an axe';end if;
  update tcw.timber set cut=ms,angle=atan2(x-p.x,z-p.z) where key=target and cut is null and (x-p.x)^2+(z-p.z)^2<=8 returning * into tree;
  if not found then raise exception 'Move closer to a standing tree';end if;
  insert into tcw.objects(id,sku,place,x,z,remaining)
  select 'wood/'||tree.key||'/'||i,'log','floor',tree.x+.36*(i-(tree.yield+1)*.5)*cos(tree.angle),tree.z-.36*(i-(tree.yield+1)*.5)*sin(tree.angle),1 from generate_series(1,tree.yield)i;
  dirty:=true;
 elsif op in ('store','take') then
  if not exists(select from tcw.coffers c where c.key=target and (c.x-p.x)^2+(c.z-p.z)^2<17) then raise exception 'Move closer to the chest';end if;
  if op='store' then
    update tcw.objects set place='chest',owner=null,coffer=target where id=p.hand and owner=u and place='carry';
    if not found then raise exception 'Carry a log first'; end if;
    p.hand:=null;
  else
    if p.hand is not null then raise exception 'Free your hands first';end if;
    update tcw.objects set place='carry',owner=u,coffer=null where id=(select o.id from tcw.objects o where o.coffer=target limit 1 for update skip locked) returning id into p.hand;
    if not found then raise exception 'No logs left';end if;
  end if;
  dirty:=true;
 elsif op='map' then$a$);
body:=replace(body,$a$if op is null or op not in$a$,$a$if op='buy' then raise exception 'Trade with the merchant';end if;
 if op in ('pickup','hold','stow','mount','lead') and exists(select from tcw.objects where owner=u and place='carry') then raise exception 'Drop or store your log first';end if;
 if op is null or op not in$a$);
body:=replace(body,$a$set owner=u,place='bag',x=null,z=null where id=target$a$,$a$set owner=u,place=case when sku='log' then 'carry' else 'bag' end,x=null,z=null where id=target$a$);
body:=replace(body,$a$sku in ('map','rod','fish'$a$,$a$sku in ('axe','map','rod','fish'$a$);
body:=replace(body,$a$'bag',coalesce((select jsonb_agg$a$,$a$'cuts',coalesce((select jsonb_object_agg(key,jsonb_build_array(cut,angle)) from tcw.timber where cut is not null),'{}'),
 'loads',coalesce((select jsonb_object_agg(coffer,n) from (select coffer,count(*) n from tcw.objects where place='chest' group by coffer) c),'{}'),
 'carry',(select jsonb_build_object('id',id,'sku',sku,'remaining',1) from tcw.objects where owner=u and place='carry'),
 'bag',coalesce((select jsonb_agg$a$);
body:=replace(body,$a$order by id) from tcw.objects where owner=u$a$,$a$order by id) from tcw.objects where owner=u and place='bag'$a$);
if position('tcw.timber set' in body)=0 or position('one_load' in body)>0 or position('''carry'',(' in body)=0 then raise exception 'Unexpected action version';end if;
execute body;
end $patch$;
