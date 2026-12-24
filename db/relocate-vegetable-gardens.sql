-- Reuse the existing cultivated enclosure east of the southern lane.
-- Preserve the plot ids, planted/ready timestamps and all player belongings.
with beds(bed,kind,cx,cz) as (values
 (0,'turnip',11.1,-11.4),(1,'cabbage',11.0,-17.6),(2,'leek',9.8,-23.8)
), layout as (
 select case when i<9 then bed*9+i+1 else 28+bed*11+i-9 end id,
 kind,cx-2.8+(i%5)*1.4 x,cz-2.025+(i/5)*1.35 z
 from beds cross join generate_series(0,19)i
)
insert into tcw.crop_plots(id,kind,x,z,planted,ready)
select id,kind,x,z,null,null from layout
on conflict(id) do update set x=excluded.x,z=excluded.z;
-- New spots start empty. An existing garden never loses its harvest or timer.
create or replace function tcw.crop_state(px real,pz real) returns jsonb language sql stable set search_path='' as $$
 select case when (px-10.6)^2+(pz+17.6)^2<10000 then
 coalesce((select jsonb_agg(jsonb_build_object('id',id,'kind',kind,'planted',planted,'ready',ready) order by id) from tcw.crop_plots),'[]'::jsonb)
 else '[]'::jsonb end
$$;
-- Only one edible vegetable per plot. Two seed portions remain harvestable
-- to support replanting and expansion without mandatory seed purchases.
do $crop$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
 if position($old$c.kind,'bag',u,40000,'crafted','garden:'||c.id from generate_series(1,2)$old$ in body)=0
 then raise exception 'Unexpected vegetable harvest implementation';end if;
 body:=replace(body,$old$c.kind,'bag',u,40000,'crafted','garden:'||c.id from generate_series(1,2)$old$,$new$c.kind,'bag',u,40000,'crafted','garden:'||c.id$new$);
 execute body;
end $crop$;
notify pgrst,'reload schema';
