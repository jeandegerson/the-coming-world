-- A bite opens a short reaction window, not an automatic inventory reward.
-- Both land and boat RPCs already lock the player row; consume the bite once.
do $migration$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
        old text:=$old$   if op='fish' then
     if p.bite is null or ms<p.bite or ms>p.bite+60000 then raise exception 'Cast again';end if;
     insert into tcw.objects(id,sku,place,owner,remaining) values(gen_random_uuid()::text,'fish','bag',u,1);
   end if;
   p.bite:=ms+12000+floor(random()*18000)::bigint;dirty:=true;$old$;
begin
 if strpos(body,old)=0 then raise exception 'Unexpected land fishing implementation';end if;
 body:=replace(body,old,$new$   if op='fish' then
     if target is distinct from 'pull' then raise exception 'Reload to use manual fishing';end if;
     if p.bite is null or ms<p.bite then raise exception 'Wait for a bite';end if;
     if ms<=p.bite+10000 and random()<0.5 then
       insert into tcw.objects(id,sku,place,owner,remaining) values(gen_random_uuid()::text,'fish','bag',u,1);
     end if;
     p.bite:=null;
   else
     if p.bite is not null and ms<=p.bite+10000 then raise exception 'Already fishing';end if;
     p.bite:=ms+45000+floor(random()*60000)::bigint;
   end if;
   dirty:=true;$new$);
 execute body;
end $migration$;

do $migration$
declare body text:=pg_get_functiondef('tcw.perform_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
        old text:=$old$         if op='fish' then
           if not exists(select from tcw.players where uid=u and bite is not null and ms>=bite and ms<=bite+60000) then raise exception 'Cast again';end if;
           insert into tcw.objects(id,sku,place,owner,remaining) values(gen_random_uuid()::text,'fish','bag',u,1);
         end if;
         update tcw.players set bite=ms+12000+floor(random()*18000)::bigint where uid=u;$old$;
begin
 if strpos(body,old)=0 then raise exception 'Unexpected boat fishing implementation';end if;
 body:=replace(body,old,$new$         if op='fish' then
           if target is distinct from 'pull' then raise exception 'Reload to use manual fishing';end if;
           if not exists(select from tcw.players where uid=u and bite is not null and ms>=bite) then raise exception 'Wait for a bite';end if;
           if exists(select from tcw.players where uid=u and ms<=bite+10000) and random()<0.5 then
             insert into tcw.objects(id,sku,place,owner,remaining) values(gen_random_uuid()::text,'fish','bag',u,1);
           end if;
           update tcw.players set bite=null where uid=u;
         else
           if exists(select from tcw.players where uid=u and bite is not null and ms<=bite+10000) then raise exception 'Already fishing';end if;
           update tcw.players set bite=ms+45000+floor(random()*60000)::bigint where uid=u;
         end if;$new$);
 execute body;
end $migration$;
