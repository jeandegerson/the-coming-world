-- Reuse the two unoccupied, existing ferry cottages. No road, resident,
-- existing property, lock, inventory, natural site or growing crop changes.
insert into tcw.dwellings(key,x,z,phase) values
 ('home65',54.81,-102.38,1885),('home66',66.31,-109.38,1914);
-- Keep the legacy public door rows as inert compatibility records. The
-- new physical doors have distinct IDs, and only their own locks govern access.
insert into tcw.housing_locks(id,kind,name,state)
 select 'house-ferry-cottage','door','Ferry Cottage',case when coalesce((select opened from tcw.public_doors where key='ferry'),false) then 'open' else 'closed' end
 union all
 select 'house-ferry-lodge','door','Ferry Lodge',case when coalesce((select opened from tcw.public_doors where key='lodge'),false) then 'open' else 'closed' end;
insert into tcw.housing_locks(id,kind,name,state) values
 ('garden-ferry-cottage','door','Ferry Cottage garden door','closed'),
 ('garden-ferry-lodge','door','Ferry Lodge garden door','closed');
insert into tcw.housing_properties(id,name,description,location,price,door_x,door_z,cx,cz,hx,hz,bed,loft) values
 ('house-ferry-cottage','Ferry Cottage','A broad timber and lime-washed cottage overlooking the eastern landing, with a hearth, bed and enclosed kitchen garden.','On the east bank, just north of the ferry landing',600,57,-107,57,-104,3,3,'home65',false),
 ('house-ferry-lodge','Ferry Lodge','A smaller thatched dwelling east of the landing, with a bed, hearth and sheltered kitchen garden.','East of the ferry landing, beyond the quay path',500,68,-114,68,-111,2.5,3,'home66',false);
insert into tcw.housing_gardens(id,property,door_x,door_z,cx,cz,hx,hz) values
 ('garden-ferry-cottage','house-ferry-cottage',57,-101,57,-98.4,2.8,2.6),
 ('garden-ferry-lodge','house-ferry-lodge',68,-108,67.9,-105.4,2.2,2.6);
insert into tcw.crop_plots(id,kind,x,z,planted,ready,garden) values
 (73,'turnip',55.6,-100.05,null,null,'garden-ferry-cottage'),
 (74,'turnip',57,-100.05,null,null,'garden-ferry-cottage'),
 (75,'turnip',58.4,-100.05,null,null,'garden-ferry-cottage'),
 (76,'cabbage',55.6,-98.4,null,null,'garden-ferry-cottage'),
 (77,'cabbage',57,-98.4,null,null,'garden-ferry-cottage'),
 (78,'cabbage',58.4,-98.4,null,null,'garden-ferry-cottage'),
 (79,'leek',55.6,-96.85,null,null,'garden-ferry-cottage'),
 (80,'leek',57,-96.85,null,null,'garden-ferry-cottage'),
 (81,'leek',58.4,-96.85,null,null,'garden-ferry-cottage'),
 (82,'turnip',66.55,-107.05,null,null,'garden-ferry-lodge'),
 (83,'turnip',67.9,-107.05,null,null,'garden-ferry-lodge'),
 (84,'turnip',69.25,-107.05,null,null,'garden-ferry-lodge'),
 (85,'cabbage',66.55,-105.4,null,null,'garden-ferry-lodge'),
 (86,'cabbage',67.9,-105.4,null,null,'garden-ferry-lodge'),
 (87,'cabbage',69.25,-105.4,null,null,'garden-ferry-lodge'),
 (88,'leek',66.55,-103.85,null,null,'garden-ferry-lodge'),
 (89,'leek',67.9,-103.85,null,null,'garden-ferry-lodge'),
 (90,'leek',69.25,-103.85,null,null,'garden-ferry-lodge');
-- Both original east-wall gardens and the new rear-facing gardens use
-- the same access, lock generation, crop, and item transfer functions.
-- Determine the attachment edge from the surveyed physical door position.
create or replace function tcw.garden_inside(x real,z real) returns text language sql stable set search_path='' as $$
 select g.id from tcw.housing_gardens g
 where case when abs(g.door_z-g.cz)>g.hz-.10
 then z>=g.cz-g.hz-.12 and z<g.cz+g.hz-.10 and abs(x-g.cx)<g.hx-.10
 else x>=g.cx-g.hx-.12 and x<g.cx+g.hx-.10 and abs(z-g.cz)<g.hz-.10 end limit 1
$$;
revoke all on function tcw.garden_inside(real,real) from public,anon,authenticated;
notify pgrst,'reload schema';
