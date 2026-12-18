-- Apply after skiff-fix.sql. Crew leases expire, the saved vessel does not.
do $migration$
declare
  body text := pg_get_functiondef('tcw.perform_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
  body := replace(body,$reset$   if op='board' and captain is null and b.stamp+180000<ms then
     update tcw.skiff set x=33,z=19,yaw=0 where singleton is true returning * into b;
   end if;$reset$,'');
  body := replace(body,$read$ if b.stamp+180000<ms and not exists(select from tcw.places where berth is not null and expires>ms) then
   b.x:=33;b.z:=19;b.yaw:=0;
 end if;$read$,'');
  -- Recover an empty boat after a mid-channel disconnect without relocating it.
  body := replace(body,'if (px-b.x)^2+(pz-b.z)^2>18.49 then',
    $boarding$if (px-b.x)^2+(pz-b.z)^2>18.49 and not (
          captain is null and tcw.bank(px,pz) and abs(pz-b.z)<=5
          and (px-b.x)^2+(pz-b.z)^2<=121
       ) then$boarding$);
  if position('b.stamp+180000' in body)>0 or position('captain is null and tcw.bank(px,pz)' in body)=0
    or position('update tcw.skiff set x=33' in body)>0 or position('b.x:=33' in body)>0 then
    raise exception 'Unexpected skiff action definition';
  end if;
  execute body;
end $migration$;
