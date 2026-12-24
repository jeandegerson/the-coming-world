-- One physical keyboard and one bellows position. Leases survive races but
-- require a current authenticated character session and the saved position.
create table tcw.organ_leases(
 role text primary key check(role in ('play','pump')),
 player uuid not null references tcw.players(uid) on delete cascade,
 session uuid not null,
 generation uuid not null default gen_random_uuid(),
 expires bigint not null
);
alter table tcw.organ_leases enable row level security;
revoke all on tcw.organ_leases from public,anon,authenticated;
create function public.tcw_organ(proof text, operation text default 'read', station text default 'play')
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=tcw.account_uid(); p tcw.players; s tcw.character_sessions; l tcw.organ_leases;
 ms bigint:=floor(extract(epoch from clock_timestamp())*1000); target_x real; target_z real;
begin
 if proof is null or proof !~ '^[0-9a-f]{64}$' or station not in ('play','pump') or operation not in ('read','claim','release') then raise exception 'Invalid organ action'; end if;
 select * into p from tcw.players where account=u;
 select * into s from tcw.character_sessions where player=p.uid;
 if not found or s.expires<ms or s.proof<>sha256(decode(tcw_organ.proof,'hex')) then raise exception 'Character session ended'; end if;
 if operation<>'read' then
   perform pg_advisory_xact_lock(hashtext('tcw.organ.leases'));
   select * into l from tcw.organ_leases where role=station;
   if operation='release' then
     delete from tcw.organ_leases where role=station and player=p.uid and session=s.generation;
   else
     target_x:=case station when 'play' then 3.12 else 3.05 end;
     target_z:=case station when 'play' then 85.92 else 83.05 end;
     if (p.x-target_x)^2+(p.z-target_z)^2>4 or p.x is null or p.z is null then raise exception 'Move closer to the organ';end if;
     if found and l.expires>ms and (l.player<>p.uid or l.session<>s.generation) and exists(select from tcw.character_sessions cs where cs.player=l.player and cs.generation=l.session and cs.expires>ms) then raise exception 'Someone is already using this station';end if;
     if exists(select from tcw.organ_leases o where o.player=p.uid and o.session=s.generation and o.role<>station and o.expires>ms) then raise exception 'Leave the other station first';end if;
     insert into tcw.organ_leases(role,player,session,expires) values(station,p.uid,s.generation,ms+16000)
     on conflict(role) do update set player=excluded.player,session=excluded.session,expires=excluded.expires,
       generation=case when organ_leases.player=excluded.player and organ_leases.session=excluded.session and organ_leases.expires>ms then organ_leases.generation else gen_random_uuid() end;
   end if;
 end if;
 return coalesce((select jsonb_object_agg(o.role,jsonb_build_object('id',pl.id,'generation',o.generation,'expires',o.expires))
 from tcw.organ_leases o join tcw.players pl on pl.uid=o.player join tcw.character_sessions cs on cs.player=o.player and cs.generation=o.session where o.expires>ms and cs.expires>ms),'{}'::jsonb);
end $$;
revoke all on function public.tcw_organ(text,text,text) from public,anon,authenticated;
grant execute on function public.tcw_organ(text,text,text) to authenticated;
notify pgrst,'reload schema';
