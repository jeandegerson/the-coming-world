create table tcw.public_doors(key text primary key,x real not null,z real not null,opened boolean not null default false);
alter table tcw.public_doors enable row level security;
revoke all on tcw.public_doors from public, anon, authenticated;
insert into tcw.public_doors(key,x,z) values
('library',-4.15,5.33),('inn',4.25,13.33),('bakery',11.75,30.33),
('pottery',-119,26),('ferry',57,-107),('lodge',68,-114);
create table tcw.ferry(singleton boolean primary key default true check(singleton),east boolean not null default true, departed bigint not null default 0, passenger uuid);
alter table tcw.ferry enable row level security;
revoke all on tcw.ferry from public,anon,authenticated;
insert into tcw.ferry default values;
do $migration$
declare
 body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
 shared_action text:=pg_get_functiondef('tcw.perform_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
 body:=replace(body,'between -74 and 82','between -165 and 165');
 body:=replace(body,'if not tcw.bank(p.x,p.z) then','if not tcw.bank(p.x,p.z) and ((p.x-113)/22)^2+((p.z-149)/16)^2>1.3456 then');
 shared_action:=replace(shared_action,'result:=tcw.land_action(u,op,target,px,pz,heading,revision);',$doors$
 if op in ('cross','summon') then
   result:=tcw.land_action(u,'save','',px,pz,heading,revision);
   if result->>'mount' is not null or result->>'leading' is not null or result->>'hand' is not null then raise exception 'Cross on foot with empty hands';end if;
   if abs(pz+110)>1.25 or abs(abs(px-36.25)-7.5)>2.2 then raise exception 'Stand on the landing';end if;
   perform 1 from tcw.ferry where singleton for update;
   if (select departed+9000>ms from tcw.ferry) then raise exception 'Ferry underway';end if;
   if exists(select from tcw.skiff where abs(z+110)<4.5) then raise exception 'Wait for the boat to pass';end if;
   if (select east=(px>36.25) from tcw.ferry)<>(op='cross') then raise exception 'Check the other landing';end if;
   update tcw.ferry set departed=ms,east=not east,passenger=case when op='cross' then (result->>'id')::uuid end where singleton;
   if op='cross' then
     dx:=case when px>36.25 then 29 else 43.5 end;
     update tcw.players set x=dx,z=-110,rev=rev+1 where uid=u;
     result:=tcw.land_action(u,'read');
   end if;
 elsif op in ('open','close') then
   result:=tcw.land_action(u,'save','',px,pz,heading,revision);
   if result->>'mount' is not null or result->>'leading' is not null then raise exception 'Leave the horse outside';end if;
   update tcw.public_doors set opened=(op='open')
     where key=target and (x-px)^2+(z-pz)^2<=16;
   if not found then raise exception 'Only nearby public doors can be used';end if;
 else
   result:=tcw.land_action(u,op,target,px,pz,heading,revision);
 end if;$doors$);
 shared_action:=replace(shared_action,$a$'boat',jsonb_build_object$a$,$a$'ferry',(select jsonb_build_object('east',east,'departed',departed,'passenger',case when departed+9000>ms then passenger end) from tcw.ferry),'doors',(select jsonb_object_agg(key,opened) from tcw.public_doors),'boat',jsonb_build_object$a$);
 if position('1.3456' in body)=0 or position('px between -165' in body)=0 or position('h.x between -165' in body)=0 or position('update tcw.public_doors' in shared_action)=0 or position('jsonb_object_agg(key,opened)' in shared_action)=0 then raise exception 'Unexpected world rules';end if;
 execute body;
 execute shared_action;
end $migration$;
