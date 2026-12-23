-- Old rings were all built with exactly five stones. Existing rings retain
-- their materials; a partial ring can be repaired or dismantled later.
alter table tcw.camps add column stones smallint not null default 5
  check(stones between 1 and 5);

-- Normalize only nearby existing loose items, never food on a hearth, logs,
-- held property, or gathering sites. Keep every object's identity/portion.
lock table tcw.objects in share row exclusive mode;
do $piles$
declare r record; a tcw.objects;
begin
 for r in select id from tcw.objects where place='floor' and hearth_id is null
    and sku<>'log' order by id loop
   select * into a from tcw.objects where id=r.id;
   update tcw.objects o set x=a.x,z=a.z
   where o.id>a.id and o.place='floor' and o.hearth_id is null and o.sku=a.sku
     and coalesce(o.loft,false)=coalesce(a.loft,false)
     and (o.x-a.x)^2+(o.z-a.z)^2<=.25 and (o.x<>a.x or o.z<>a.z);
 end loop;
end $piles$;

do $migration$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
 old_drop text:='p.x+(case when p.loft then .16 else .62 end)*sin(p.yaw),p.z+(case when p.loft then .16 else .62 end)*cos(p.yaw)';
 old_qty text:='(o.x-item.x)^2+(o.z-item.z)^2<=0.25';
 old_camp text:=$old$     delete from tcw.camps where id=c.id;
     insert into tcw.objects(id,sku,place,owner,remaining)
       select gen_random_uuid()::text,'stone','bag',u,1 from generate_series(1,5);$old$;
begin
 if strpos(body,old_drop)=0 or strpos(body,old_qty)=0 or strpos(body,old_camp)=0
   or strpos(body,'''fade'',c.fade,''expires''')=0 then raise exception 'Unexpected inventory/camp implementation';end if;
 body:=replace(body,'declare transfer_qty int:=1;','declare drop_x real; drop_z real; anchor_x real; anchor_z real; drop_kind text; transfer_qty int:=1;');
 -- Serialize drop placement so simultaneous nearby drops converge on the
 -- same stationary anchor even if they were issued by different players.
 body:=replace(body,$old$elsif op='drop' then
     if target='gold' then$old$,$new$elsif op='drop' then
     drop_x:=p.x+(case when p.loft then .16 else .62 end)*sin(p.yaw);
     drop_z:=p.z+(case when p.loft then .16 else .62 end)*cos(p.yaw);
     if target='gold' then drop_kind:='gold';
     else select sku into drop_kind from tcw.objects where id=target and owner=u and place='bag';end if;
     if drop_kind is not null and drop_kind<>'log' then
       perform pg_advisory_xact_lock(194226);
       select o.x,o.z into anchor_x,anchor_z from tcw.objects o
       where o.place='floor' and o.hearth_id is null and o.sku=drop_kind
         and coalesce(o.loft,false)=coalesce(p.loft,false)
         and (o.x-drop_x)^2+(o.z-drop_z)^2<=.25
       order by (o.x-drop_x)^2+(o.z-drop_z)^2,o.id limit 1;
       if found then drop_x:=anchor_x;drop_z:=anchor_z;end if;
     end if;
     if target='gold' then$new$);
 body:=replace(body,old_drop,'drop_x,drop_z');
 body:=replace(body,'x=p.x+(case when p.loft then .16 else .62 end)*sin(p.yaw),z=p.z+(case when p.loft then .16 else .62 end)*cos(p.yaw)','x=drop_x,z=drop_z');
 body:=replace(body,old_qty,'o.x=item.x and o.z=item.z');
 body:=replace(body,'''douse'',''clearcamp''','''douse'',''clearcamp'',''restorecamp''');
 body:=replace(body,$old$    select * into c from tcw.camps where id=target::int and (x-p.x)^2+(z-p.z)^2<=7.29 for update;$old$,
 $new$    n:=null;
    if op='clearcamp' and target ~ '^[0-9]+[|]' then
      n:=split_part(target,'|',1)::int;
      target:=substr(target,strpos(target,'|')+1);
    end if;
    select * into c from tcw.camps where id=target::int and (x-p.x)^2+(z-p.z)^2<=7.29 for update;$new$);
 body:=replace(body,$old$    if op='ignite' then
     if kind is distinct from 'flint'$old$,$new$    if op in ('ignite','fuel') and c.stones<>5 then raise exception 'Replace missing stones first';end if;
    if op='restorecamp' then
     if c.stones=5 or ms<c.fade+180000 then raise exception 'Ring does not need stones';end if;
     n:=5-c.stones;
     select array_agg(t.id) into transfer_ids from (
       select o.id from tcw.objects o where o.place='bag' and o.owner=u and o.sku='stone'
       order by (o.id=p.hand),o.id limit n for update
     ) t;
     if cardinality(transfer_ids) is distinct from n then raise exception 'Not enough stones';end if;
     if p.hand=any(transfer_ids) then p.hand:=null;end if;
     delete from tcw.objects where id=any(transfer_ids);
     update tcw.camps set stones=5 where id=c.id;
    elsif op='ignite' then
     if kind is distinct from 'flint'$new$);
 body:=replace(body,old_camp,$new$     n:=coalesce(n,c.stones);
     if n<1 or n>c.stones then raise exception 'Stone count changed';end if;
     if n=c.stones then delete from tcw.camps where id=c.id;
     else update tcw.camps set stones=c.stones-n where id=c.id;end if;
     insert into tcw.objects(id,sku,place,owner,remaining)
       select gen_random_uuid()::text,'stone','bag',u,1 from generate_series(1,n);$new$);
 body:=replace(body,'''fade'',c.fade,''expires''','''fade'',c.fade,''stones'',c.stones,''expires''');
 if strpos(body,'pg_advisory_xact_lock(194226)')=0 or strpos(body,'x=drop_x,z=drop_z')=0
   or strpos(body,'n:=coalesce(n,c.stones)')=0 or strpos(body,'Replace missing stones first')=0
   or strpos(body,'''stones'',c.stones')=0 then raise exception 'Stack migration did not match';end if;
 execute body;
end $migration$;
