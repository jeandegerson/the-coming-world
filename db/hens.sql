-- Distances and timing match populateAnimals. All observers share one laying
-- schedule per hen. A forgotten egg stays where it was laid until collected.
create table tcw.hen_runs(
 hen int primary key, x numeric,z numeric,dx numeric,dz numeric,
 walk int,rest int,due bigint,egg text
);
alter table tcw.hen_runs enable row level security;
revoke all on tcw.hen_runs from public,anon,authenticated;
insert into tcw.hen_runs(hen,x,z,dx,dz,walk,rest,due)
select n,x,z,dx,dz,n+6,n+2,floor(extract(epoch from clock_timestamp())*1000)+(n-5)*180000
from (values (5,-10.7,2,6,0),(6,-10.2,2.2,-1.1,5.6),(7,-15.8,3.6,5.4,1.5),
 (8,-16,8.3,5,-1.6),(9,-10.6,-2.5,5.8,-1.2),(10,-11,-4.9,3.8,-3.2)) r(n,x,z,dx,dz);

create function tcw.lay_eggs(ms bigint) returns void language plpgsql set search_path='' as $$
declare r tcw.hen_runs; t numeric; progress numeric; token text;
begin
 for r in select * from tcw.hen_runs where due<=ms order by hen for update skip locked loop
   -- Even if an older collected egg has been dropped back in the yard,
   -- do not add another to that hen's existing ground stock.
   if exists(select from tcw.objects o where o.place='floor' and o.sku='egg'
      and o.id like 'hen-'||r.hen||'-%') then
     update tcw.hen_runs set due=ms+30000 where hen=r.hen;
     continue;
   end if;
   t:=mod(ms/1000.0+r.hen*19.731,2*(r.walk+r.rest));
   progress:=case when t<r.walk+r.rest then least(1,t/r.walk)
     else greatest(0,1-(t-r.walk-r.rest)/r.walk) end;
   token:='hen-'||r.hen||'-'||gen_random_uuid()::text;
   insert into tcw.objects(id,sku,place,x,z,remaining)
     values(token,'egg','floor',r.x+r.dx*progress,r.z+r.dz*progress,40000);
   update tcw.hen_runs set egg=token,due=null where hen=r.hen;
 end loop;
end $$;
revoke all on function tcw.lay_eggs(bigint) from public,anon,authenticated;

create function tcw.egg_collected() returns trigger language plpgsql set search_path='' as $$
begin
 update tcw.hen_runs set egg=null,due=floor(extract(epoch from clock_timestamp())*1000)+900000+floor(random()*600000)
 where egg=old.id;
 return null;
end $$;
revoke all on function tcw.egg_collected() from public,anon,authenticated;
create trigger egg_taken after update of place on tcw.objects for each row
 when(old.sku='egg' and old.place='floor' and new.place='bag') execute function tcw.egg_collected();

do $change$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
 body:=replace(body,'select i+5,-10+(i%3)*1.68,1.67+(i/3)*.66,1.18,0,3+i*.2,4+i from generate_series(0,5) i',
 'select hen,x,z,dx,dz,walk,rest from tcw.hen_runs');
 body:=replace(body,'return jsonb_build_object(''accepted''',$s$
 if op='read' and (p.x+10)^2+p.z^2<1600 then perform tcw.lay_eggs(ms);end if;
 return jsonb_build_object('accepted'$s$);
 if strpos(body,'perform tcw.lay_eggs(ms)')=0 or strpos(body,'from tcw.hen_runs')=0 then raise exception 'Unexpected hen rules';end if;
 execute body;
end $change$;
