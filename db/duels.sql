-- Both clients participate. A swing alone cannot disarm anyone.
create table tcw.swings(
 fighter uuid primary key, blade text not null, token bigint not null,
 points int not null check(points between 1 and 3), recorded bigint not null,
 x real not null,z real not null, used boolean default false
);
create table tcw.duels(
 a uuid,b uuid,primary key(a,b),check(a<b),
 goal int not null default (15+floor(random()*6)::int),
 hits_a int not null default 0, hits_b int not null default 0,
 changed bigint not null,finished boolean not null default false
);
revoke all on tcw.swings,tcw.duels from public,anon,authenticated;
do $upgrade$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
 body:=replace(body,'declare', 'declare swing tcw.swings; duel tcw.duels; foe uuid; swing_token bigint; accepted boolean:=false;');
 body:=replace(body,$a$'scavenge','chop'$a$,$a$'swing','contact','scavenge','chop'$a$);
 body:=replace(body,$a$'release','scavenge')$a$,$a$'release','swing','contact','scavenge')$a$);
 body:=replace(body,$a$elsif op='scavenge' then$a$,$a$elsif op in ('swing','contact') then
  if exists(select from tcw.objects where owner=u and id=p.hand and place='bag' and sku='sword') then
   swing_token:=split_part(target,':',1)::bigint;
   if op='swing' and swing_token between ms-4000 and ms+2000 then
    insert into tcw.swings values(p.id,p.hand,swing_token,split_part(target,':',2)::int,ms,p.x,p.z,false)
    on conflict(fighter) do update set blade=excluded.blade,token=excluded.token,points=excluded.points,
       recorded=ms,x=p.x,z=p.z,used=false where tcw.swings.token<excluded.token;
   elsif op='contact' and split_part(target,':',3)=p.hand then
    foe:=split_part(target,':',2)::uuid;
    select * into swing from tcw.swings where fighter=foe and fighter<>p.id and tcw.swings.token=split_part(target,':',1)::bigint
      and recorded>=ms-2800 and (x-p.x)^2+(z-p.z)^2<=16 and not used for update;
    if found and exists(select from tcw.players where id=foe and hand=swing.blade) then
     update tcw.swings set used=true where fighter=foe;
     insert into tcw.duels(a,b,changed) values(least(foe,p.id),greatest(foe,p.id),ms)
       on conflict(a,b) do nothing;
     select * into duel from tcw.duels where a=least(foe,p.id) and b=greatest(foe,p.id) for update;
     if not duel.finished or swing.recorded>duel.changed+1200 then
      if duel.finished then
       duel.hits_a:=0;duel.hits_b:=0;duel.goal:=15+floor(random()*6)::int;
      end if;
      if foe=duel.a then duel.hits_a:=duel.hits_a+swing.points;
      else duel.hits_b:=duel.hits_b+swing.points;end if;
      accepted:=true;
      duel.finished:=greatest(duel.hits_a,duel.hits_b)>=duel.goal;
      update tcw.duels set hits_a=duel.hits_a,hits_b=duel.hits_b,finished=duel.finished,goal=duel.goal,
       changed=ms where a=duel.a and b=duel.b;
      if duel.finished then
       update tcw.objects set place='floor',owner=null,x=p.x+.44*sin(p.yaw),z=p.z+.44*cos(p.yaw),
         loft=(split_part(target,':',4)='1'),dropped_ms=ms where id=p.hand and owner=u and sku='sword';
       p.hand:=null;dirty:=true;
      end if;
     end if;
    end if;
   end if;
  end if;
 elsif op='scavenge' then$a$);
 body:=replace(body,$a$return jsonb_build_object('now',ms,'id',p.id$a$,$a$return jsonb_build_object('accepted',accepted,'duel',(
    select jsonb_build_object('at',changed,'goal',goal,'done',finished,
      'mine',case when a=p.id then hits_a else hits_b end,'theirs',case when a=p.id then hits_b else hits_a end)
    from tcw.duels where p.id in(a,b) and changed>ms-9000 order by changed desc limit 1
   ),'now',ms,'id',p.id$a$);
 if body not like '%''accepted'',accepted%' or body not like '%''contact'',''scavenge'',''chop''%' or body not like '%insert into tcw.swings%' then raise exception 'Unexpected duel rules';end if;
 execute body;
end $upgrade$;
