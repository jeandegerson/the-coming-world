do $migration$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
 if position($a$'rod','cast'$a$ in body)=0 or position($a$elsif op='rod' then$a$ in body)=0 or position($a$sku in ('rod','fish'$a$ in body)=0 then raise exception 'Unexpected land action'; end if;
 body:=replace(body,$a$'rod','cast'$a$,$a$'map','rod','cast'$a$);
 body:=replace(body,$a$sku in ('rod','fish'$a$,$a$sku in ('map','rod','fish'$a$);
 body:=replace(body,$a$elsif op='rod' then$a$,$a$elsif op='map' then
   if not ((p.x+6.3)^2+(p.z-5.3)^2<20 or (p.x-5)^2+(p.z-15.25)^2<20 or (p.x+5)^2+(p.z-14)^2<20 or (p.x between -8 and 8 and p.z between 1 and 18)) then raise exception 'Visit the village scribe';end if;
   if p.gold<5+(case when p.hand='gold' then 1 else 0 end) then raise exception 'Not enough gold';end if;
   p.gold:=p.gold-5;dirty:=true;
   insert into tcw.earnings values('scribe',5) on conflict(seller) do update set gold=tcw.earnings.gold+5;
   insert into tcw.objects(id,sku,place,owner,remaining) values(gen_random_uuid()::text,'map','bag',u,1);
 elsif op='rod' then$a$);
 execute body;
end $migration$;
