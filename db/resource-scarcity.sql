-- Keep all generated locations and their regrowth timestamps for rollback.
-- Change only natural resource points, never player inventories or floor drops.
alter table tcw.gathering add column if not exists enabled boolean not null default true;
with ranked as (
  select id,row_number() over(partition by sku order by md5(id),id) n
  from tcw.gathering where sku in ('branch','stone')
)
update tcw.gathering g set enabled=((r.n-1)%5=0)
from ranked r where r.id=g.id;
-- The old 35m fetch radius remains for smaller food/plants. Send branches and
-- stones well ahead of the client draw radius, including between checkpoints.
do $change$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
 previous text:='from tcw.gathering g where g.ready<=ms and g.x between p.x-35 and p.x+35 and g.z between p.z-35 and p.z+35 and (g.x-p.x)^2+(g.z-p.z)^2<1225';
 replacement text:='from tcw.gathering g where g.enabled and g.ready<=ms and g.x between p.x-82 and p.x+82 and g.z between p.z-82 and p.z+82 and (g.x-p.x)^2+(g.z-p.z)^2<case when g.sku in (''branch'',''stone'') then 6724 else 1225 end';
begin
 if strpos(body,previous)=0 or strpos(body,'where g.id=target and g.ready<=ms')=0 then
   raise exception 'Unexpected resource rules; migration not applied';
 end if;
 body:=replace(body,previous,replacement);
 body:=replace(body,'where g.id=target and g.ready<=ms','where g.id=target and g.enabled and g.ready<=ms');
 execute body;
end $change$;
