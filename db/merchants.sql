-- Null units means the pieces are already represented by displayed world objects.
create table tcw.offers (
 merchant int, kind text, ask int not null check(ask>0), bid int check(bid>0 and bid<ask),
 units int check(units>=0), payee text not null, cx int, cz int, radius int,
 primary key(merchant,kind)
);
alter table tcw.offers enable row level security;
revoke all on tcw.offers from public,anon,authenticated;
insert into tcw.offers values
 (0,'ale',3,null,null,'Innkeeper',5,14,18),(0,'pie',4,null,16,'Innkeeper',5,14,18),(0,'meat',2,null,20,'Innkeeper',5,14,18),
 (42,'ale',3,null,null,'Innkeeper',106,582,33),(42,'pie',4,null,16,'Innkeeper',106,582,33),(42,'meat',2,null,20,'Innkeeper',106,582,33),
 (60,'axe',10,5,12,'Smith',13,42,5),(60,'sword',20,10,12,'Smith',13,42,5),
 (40,'axe',10,5,12,'Smith',149,581,38),(40,'sword',20,10,12,'Smith',149,581,38),
 (1,'map',5,null,40,'scribe',0,15,30),
 (17,'rod',5,null,20,'fisherman',46,19,18),(17,'fish',5,3,8,'fisherman',46,19,18),
 (2,'bread',2,null,null,'Baker',10,29,21),(38,'bread',2,null,null,'Baker',114,576,32),
 (3,'apples',2,null,null,'Fruit seller',4,26,20),
 (4,'cheese',3,null,null,'Cheesemonger',4,34,20),(39,'cheese',3,null,null,'Cheesemonger',122,580,30);

do $migration$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
 a int:=strpos(body,'elsif op=''trade'' and split_part');
 b int:=strpos(body,'elsif op in (''swing'',''contact'')');
begin
 if a=0 or b<=a or strpos(body,'''stock'',coalesce')=0 then raise exception 'Unexpected merchant function';end if;
 body:=overlay(body placing $trade$
 elsif op='trade' then
  declare offer tcw.offers; selling boolean;
  begin
   vendor:=split_part(target,':',1)::int;
   product:=split_part(target,':',2);
   selling:=left(product,4)='sell';
   if selling then product:=substr(product,5);end if;
   select * into offer from tcw.offers where merchant=vendor and kind=product
    and (p.x-cx)^2+(p.z-cz)^2<=radius^2 for update;
   if not found then raise exception 'Visit the merchant';end if;
   if selling then
    if offer.bid is null then raise exception 'This merchant does not buy that item';end if;
    delete from tcw.objects where id=split_part(target,':',3) and sku=product and place='bag' and owner=u;
    if not found then raise exception 'No such % in your bag',product;end if;
    if p.hand=split_part(target,':',3) then p.hand:=null;end if;
    cost:=-offer.bid;
   else
    cost:=offer.ask;
    if p.gold<cost+(case when p.hand='gold' then 1 else 0 end) then raise exception 'Not enough gold';end if;
    if offer.units is null then
     update tcw.objects set place='bag',owner=u,x=null,z=null where id=(select o.id from tcw.objects o
      where o.place='stock' and o.sku=product and (o.z>500)=(vendor>=36) order by id limit 1 for update skip locked);
     if not found then raise exception 'Sold out';end if;
    else
     if offer.units=0 then raise exception 'Sold out';end if;
     insert into tcw.objects(id,sku,place,owner,remaining) values(gen_random_uuid()::text,product,'bag',u,case when product='pie' then 40000 else 1 end);
    end if;
   end if;
   if offer.units is not null then
    update tcw.offers set units=units+case when selling then 1 else -1 end where merchant=vendor and kind=product;
   end if;
   insert into tcw.earnings values(offer.payee,cost) on conflict(seller) do update set gold=tcw.earnings.gold+excluded.gold;
   p.gold:=p.gold-cost;dirty:=true;
  end;
 $trade$ from a for b-a);
 body:=replace(body,'''stock'',coalesce',$offers$
 'offers',(select jsonb_agg(jsonb_build_array(merchant,kind,ask,bid,units) order by merchant,kind) from tcw.offers),
 'stock',coalesce$offers$);
 execute body;
end $migration$;
