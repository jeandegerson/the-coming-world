-- Keep the last coordinates independently of the temporary right to handle a horse.
alter table tcw.horses add column led boolean not null default false;
alter table tcw.objects add column loft boolean not null default false;
alter table tcw.players add column loft boolean not null default false;
do $migration$
declare
 body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
 shared_action text:=pg_get_functiondef('tcw.perform_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
 body:=replace(body,'set rider=null where rider=u','set rider=null,led=false where rider=u');
 body:=replace(body,$a$('mount','dismount','rod'$a$,$a$('mount','lead','release','dismount','rod'$a$);
 body:=replace(body,$a$('read','save','dismount')$a$,$a$('read','save','dismount','release')$a$);
 body:=replace(body,$a$if op='mount' then$a$,$a$
 if op='save' then p.loft:=coalesce(target='loft',false);end if;
 if op='drop' then
   p.loft:=left(target,5)='loft:';
   if p.loft then target:=substr(target,6);end if;
 end if;
 if h.led and op in ('save','release') and left(target,1)='[' then
   h.x:=(target::jsonb->>0)::real;
   h.z:=(target::jsonb->>1)::real;
   h.yaw:=(target::jsonb->>2)::real;
   if (h.x between -74 and 82 and h.z between -1560 and 1610 and abs(h.yaw)<=3.15
       and (h.x-p.x)^2+(h.z-p.z)^2<=16) is not true then raise exception 'Keep the horse close';end if;
 end if;
 if op in ('mount','lead') then$a$);
 body:=replace(body,'if h.until_ms<=ms then h.x:=14;h.z:=h.stall;h.yaw:=-1.570796;end if;','');
 body:=replace(body,$a$p.x:=h.x;p.z:=h.z;p.yaw:=h.yaw;dirty:=true;$a$,$a$
   h.led:=op='lead';
   if not h.led then p.x:=h.x;p.z:=h.z;p.yaw:=h.yaw;end if;
   p.loft:=false;dirty:=true;
 elsif op='release' then
   if h.led is not true then raise exception 'No horse on lead'; end if;
   update tcw.horses set rider=null,led=false,x=h.x,z=h.z,yaw=h.yaw,until_ms=0 where name=h.name;
   h:=null;dirty:=true;$a$);
 body:=replace(body,'if h.name is null then raise','if h.name is null or h.led then raise');
 body:=replace(body,'set rider=u,x=p.x,z=p.z,yaw=p.yaw,until_ms=ms+75000',
 'set rider=u,led=h.led,x=case when h.led then h.x else p.x end,z=case when h.led then h.z else p.z end,yaw=case when h.led then h.yaw else p.yaw end,until_ms=ms+75000');
 body:=replace(body,'when h.name is null then .0032','when h.name is null or h.led then .0032');
 body:=replace(body,'update tcw.players set bite=', 'update tcw.players set loft=p.loft,bite=');
 body:=replace(body,$a$'mount',h.name$a$,$a$'loft',p.loft,'mount',case when not h.led then h.name end,'leading',case when h.led then h.name end$a$);
 body:=replace(body,'case when m.until_ms>ms then m.x else 14 end','m.x');
 body:=replace(body,'case when m.until_ms>ms then m.z else m.stall end','m.z');
 body:=replace(body,'case when m.until_ms>ms then m.yaw else -1.570796 end',$a$m.yaw,'led',m.led and m.until_ms>ms$a$);
 body:=replace(body,'Move closer to the fisherman','Move closer to the boatyard');
 body:=replace(body,$a$tcw.objects(id,sku,place,x,z,remaining) values(gen_random_uuid()::text,'gold'$a$,
   $a$tcw.objects(loft,id,sku,place,x,z,remaining) values(p.loft,gen_random_uuid()::text,'gold'$a$);
 body:=replace(body,$a$set place='floor',owner=null$a$,$a$set loft=p.loft,place='floor',owner=null$a$);
 body:=replace(body,$a$'x',x,'z',z$a$,$a$'x',x,'z',z,'loft',loft$a$);
 body:=replace(body,'p.x+.62*sin(p.yaw)','p.x+(case when p.loft then .16 else .62 end)*sin(p.yaw)');
 body:=replace(body,'p.z+.62*cos(p.yaw)','p.z+(case when p.loft then .16 else .62 end)*cos(p.yaw)');
 shared_action:=replace(shared_action,$a$result->>'mount' is not null$a$,$a$result->>'mount' is not null or result->>'leading' is not null$a$);
 if position('h.stall' in body)>0 or position('m.stall' in body)>0 or position('No horse on lead' in body)=0
 or position('led=h.led' in body)=0 or position('leading' in shared_action)=0 then raise exception 'Unexpected horse rules';end if;
 execute body;
 execute shared_action;
end $migration$;
