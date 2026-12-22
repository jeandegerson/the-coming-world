-- Fishing and boarding deliberately use different geometry. Do not broaden
-- tcw.bank: it also authorizes recovering an unattended boat from shore.
create or replace function tcw.fishing_spot(x double precision,z double precision)
returns boolean language sql immutable set search_path='' as $$
 select coalesce(
   (z between -1560 and 1599 and abs(x-c.cx)<=c.w+3.0 and
       abs(x-c.cx)>=c.w*(1-.52*1.02/least(3.55+.38*sin(z*.063),c.w*.56)))
   or (abs(z-36.6)<=1.32 and abs(x-c.cx)<=12.5)
   or (abs(z-69)<=1.83 and abs(x-c.cx)<=12.5)
   or ((x-113)/22)^2+((z-149)/16)^2 between .62 and 1.3924
   or (abs(x-113)<1.09 and z between 131 and 139.14),false)
 from tcw.channel(z) c
$$;
revoke all on function tcw.fishing_spot(double precision,double precision) from public,anon,authenticated;

do $migration$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
 body:=replace(body,
  'if not tcw.bank(p.x,p.z) and ((p.x-113)/22)^2+((p.z-149)/16)^2>1.3456 then',
  'if not tcw.fishing_spot(p.x,p.z) then');
 if strpos(body,'if not tcw.fishing_spot(p.x,p.z) then')=0 then raise exception 'Unexpected land fishing rule';end if;
 execute body;
end $migration$;

do $migration$
declare body text:=pg_get_functiondef('tcw.perform_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
 -- The boat's authoritative captain resumes steering after stowing the rod.
 -- Passengers never obtain movement authority, and shore coordinates remain intact.
 body:=replace(body,'if u=captain and op<>''read'' then',
 $steer$if u=captain and op<>'read' and not exists(
   select 1 from tcw.players p join tcw.objects o on o.id=p.hand and o.owner=p.uid
   where p.uid=u and o.sku='rod' and o.place='bag') then$steer$);
 body:=replace(body,'       if op=''leave'' then',
 $leave$       if op='leave' then
         update tcw.players set bite=null where uid=u;$leave$);
 body:=replace(body,$old$       elsif op not in ('save','read') then raise exception 'Leave the boat first';end if;$old$,
 $fish$       elsif op='hold' then
         if not exists(select from tcw.objects where owner=u and id=target and place='bag' and sku='rod') then raise exception 'Only a fishing rod can be held aboard';end if;
         update tcw.players set hand=target,bite=null,started=null where uid=u;
       elsif op='stow' then
         if not exists(select from tcw.players p join tcw.objects o on o.owner=p.uid and o.id=p.hand where p.uid=u and o.id=target and o.sku='rod') then raise exception 'Item no longer held';end if;
         update tcw.players set hand=null,bite=null,started=null where uid=u;
       elsif op in ('cast','fish') then
         if not exists(select from tcw.players p join tcw.objects o on o.owner=p.uid and o.id=p.hand where p.uid=u and o.place='bag' and o.sku='rod') then raise exception 'Equip a fishing rod';end if;
         if op='fish' then
           if not exists(select from tcw.players where uid=u and bite is not null and ms>=bite and ms<=bite+60000) then raise exception 'Cast again';end if;
           insert into tcw.objects(id,sku,place,owner,remaining) values(gen_random_uuid()::text,'fish','bag',u,1);
         end if;
         update tcw.players set bite=ms+12000+floor(random()*18000)::bigint where uid=u;
       elsif op='uncast' then
         update tcw.players set bite=null where uid=u;
       elsif op not in ('save','read') then raise exception 'Leave the boat first';end if;$fish$);
 if strpos(body,'Only a fishing rod can be held aboard')=0 or strpos(body,'o.sku=''rod'' and o.place=''bag''')=0 then raise exception 'Unexpected boat fishing rule';end if;
 execute body;
end $migration$;
