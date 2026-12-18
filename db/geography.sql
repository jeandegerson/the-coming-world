-- Preserve existing guest and account identities and the speed/distance checks.
-- Only former shop interiors and their stock move. Other positions stay valid.
do $$
declare
 body text := pg_get_functiondef('tcw.perform_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
 if strpos(body,'px between -24 and 24 and pz between -5 and 99')=0 then
   raise exception 'Unexpected movement bounds or already migrated';
 end if;
 execute replace(body,'px between -24 and 24 and pz between -5 and 99',
   'px between -300 and 440 and pz between -360 and 360');
 update tcw.objects set x=x-34,z=z-10 where (place='stock' and sku='ale') or (place='floor' and abs(x-6.5)<2.4 and abs(z-14)<2.85);
 update tcw.objects set x=x+10 where (place='stock' and sku='bread') or (place='floor' and abs(x-14)<2.4 and abs(z-31)<2.85);
 update tcw.players set x=x-34,z=z-10 where abs(x-6.5)<2.4 and abs(z-14)<2.85;
 update tcw.players set x=x+10 where abs(x-14)<2.4 and abs(z-31)<2.85;
 update tcw.players set x=x-20.6,z=z+32 where abs(x+6.4)<2.4 and abs(z-6)<2.85;
 update tcw.objects set x=x-20.6,z=z+32 where place='floor' and abs(x+6.4)<2.4 and abs(z-6)<2.85;
end $$;
