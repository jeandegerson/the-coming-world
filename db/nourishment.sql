-- Additive player state; existing and newly created players are fully nourished.
alter table tcw.players add column nourishment numeric(8,5) not null default 100 check(nourishment between 0 and 100);
alter table tcw.players add column effort_milli bigint not null default 0 check(effort_milli>=0);
-- Keep the old integer swing tier and partial-block rules, but snapshot the
-- attacker's actual server-side strength at registration.
alter table tcw.swings add column strength numeric(8,6) not null default 1 check(strength between .9 and 1);
alter table tcw.duels alter column hits_a type numeric(12,6),alter column hits_b type numeric(12,6);
create function tcw.nourishment_max_loss() returns numeric language sql immutable set search_path='' as $$select .10::numeric$$;
create function tcw.nourishment_factor(n numeric) returns numeric language sql immutable set search_path='' as $$
 select 1-tcw.nourishment_max_loss()*(1-least(100,greatest(0,n))/100)
$$;
-- Central food balancing table as a pure function, based on existing item durations.
-- Raw ingredients that cannot currently be eaten remain inedible.
create function tcw.food_nourishment(k text, consumed_ms bigint) returns numeric language sql immutable set search_path='' as $$
 select coalesce((select v.points*least(1::numeric,greatest(0,consumed_ms)::numeric/v.duration)
 from (values ('blackberry',10,40000),('strawberry',10,40000),('grapes',10,40000),
 ('apples',15,40000),('pear',15,40000),('chestnut',20,40000),('bread',25,40000),
 ('cheese',30,40000),('cookedFish',50,40000),('cookedMeat',60,40000),
 ('pie',80,40000),('stew',100,40000),('ale',5,180000),('liqueur',3,180000)) v(sku,points,duration)
 where v.sku=k),0)
$$;
revoke all on function tcw.nourishment_max_loss(),tcw.nourishment_factor(numeric),tcw.food_nourishment(text,bigint) from public,anon,authenticated;

do $migration$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure); old text:=body;
begin
 body:=replace(body,'accepted boolean:=false;','accepted boolean:=false; nourished numeric:=0;');
 body:=replace(body,$a$   if left_ms<=0 then
     delete from tcw.objects where id=p.hand;$a$,$a$   if left_ms<=0 then
     nourished:=tcw.food_nourishment(item.sku,item.remaining);
     p.nourishment:=least(100,p.nourishment+nourished);
     delete from tcw.objects where id=p.hand;$a$);
 body:=replace(body,$a$     update tcw.objects set remaining=left_ms where id=p.hand;
     p.started:=null;$a$,$a$     nourished:=tcw.food_nourishment(item.sku,item.remaining-left_ms);
     p.nourishment:=least(100,p.nourishment+nourished);
     update tcw.objects set remaining=left_ms where id=p.hand;
     p.started:=null;$a$);
 body:=replace(body,'update tcw.players set loft=p.loft,bite=p.bite,','update tcw.players set nourishment=p.nourishment,loft=p.loft,bite=p.bite,');
 body:=replace(body,$a$insert into tcw.swings values(p.id,p.hand,swing_token,split_part(target,':',2)::int,ms,p.x,p.z,false)$a$,$a$insert into tcw.swings(fighter,blade,token,points,recorded,x,z,used,strength)
    values(p.id,p.hand,swing_token,split_part(target,':',2)::int,ms,p.x,p.z,false,tcw.nourishment_factor(p.nourishment))$a$);
 body:=replace(body,'recorded=ms,x=p.x,z=p.z,used=false where tcw.swings.token<excluded.token;', 'recorded=ms,x=p.x,z=p.z,used=false,strength=excluded.strength where tcw.swings.token<excluded.token;');
 body:=replace(body,'duel.hits_a+swing.points','duel.hits_a+swing.points*swing.strength');
 body:=replace(body,'duel.hits_b+swing.points','duel.hits_b+swing.points*swing.strength');
 body:=replace(body,$a$'now',ms,'id',p.id,'x',p.x$a$,$a$'nourishment',p.nourishment,'effortMilli',p.effort_milli,'nourished',nourished,'maxLoss',tcw.nourishment_max_loss(),'now',ms,'id',p.id,'x',p.x$a$);
 if body=old or position('tcw.food_nourishment(item.sku,item.remaining)' in body)=0 or position('tcw.food_nourishment(item.sku,item.remaining-left_ms)' in body)=0 or position('nourishment=p.nourishment' in body)=0 or position('strength=excluded.strength' in body)=0 or position('duel.hits_b+swing.points*swing.strength' in body)=0 or position('''effortMilli'',p.effort_milli' in body)=0 then raise exception 'Unexpected land_action definition';end if;
 execute body;
end $migration$;

-- The established RPC accepts an optional effort envelope on target; all old
-- clients and original targets still work. Guest/auth identity is resolved by
-- the existing function before this code runs. The debit and game action are
-- one transaction; errors roll the debit back. Only actual effort writes.
do $migration$
declare body text:=pg_get_functiondef('public.tcw_play(text,text,real,real,real,bigint,text)'::regprocedure); old text:=body;
begin
 body:=replace(body,'digest bytea;','digest bytea; reported bigint;');
 body:=replace(body,' return tcw.perform_action(u,op,target,px,pz,heading,revision);',$a$ if left(target,3)='!n:' then
   if target !~ '^!n:[0-9]{1,12}:' then raise exception 'Invalid effort checkpoint';end if;
   reported:=split_part(target,':',2)::bigint;
   target:=substr(target,5+length(reported::text));
   update tcw.players set nourishment=greatest(0,nourishment-(reported-effort_milli)::numeric/1000),effort_milli=reported
    where uid=u and reported>effort_milli and reported-effort_milli<=100000;
 end if;
 return tcw.perform_action(u,op,target,px,pz,heading,revision);$a$);
 if body=old or position('reported>effort_milli' in body)=0 then raise exception 'Unexpected tcw_play definition';end if;
 execute body;
end $migration$;
