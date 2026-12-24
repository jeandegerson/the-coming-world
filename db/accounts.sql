-- Identity is separate from the existing persistent player and possessions.
-- No guest record, account, world object or public player ID is deleted.
create table tcw.characters(
 player uuid primary key references tcw.players(uid) on delete cascade,
 name text not null check(char_length(name) between 2 and 24),
 appearance jsonb not null,
 created_at timestamptz not null default now()
);
create unique index tcw_character_names on tcw.characters(lower(name));
create unique index tcw_one_character_account on tcw.players(account) where account is not null;
create table tcw.character_sessions(
 player uuid primary key references tcw.players(uid) on delete cascade,
 proof bytea not null, generation uuid not null default gen_random_uuid(),
 public_key jsonb not null, expires bigint not null
);
alter table tcw.characters enable row level security;
alter table tcw.character_sessions enable row level security;
revoke all on tcw.characters,tcw.character_sessions from public,anon,authenticated;

create function tcw.account_uid() returns uuid language plpgsql stable set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null or not exists(select 1 from auth.users where id=u and email_confirmed_at is not null) then
   raise exception 'Sign in with a verified email first';
 end if;
 return u;
end $$;
create function tcw.public_identity(p uuid) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('id',pl.id,'name',c.name,'appearance',c.appearance) from tcw.players pl
 join tcw.characters c on c.player=pl.uid where pl.uid=p
$$;
create function tcw.character_directory(ms bigint) returns jsonb language sql stable set search_path='' as $$
 select coalesce(jsonb_agg(tcw.public_identity(s.player)||jsonb_build_object('generation',s.generation,'key',s.public_key,'expires',s.expires)),'[]'::jsonb)
 from tcw.character_sessions s where s.expires>ms
$$;
create function tcw.valid_appearance(a jsonb) returns boolean language sql immutable set search_path='' as $$
 select jsonb_typeof(a)='object' and a ?& array['body','face','skin','hair','hairColor','beard','outfit','color']
 and (select count(*) from jsonb_object_keys(a))=8
 and (a->>'body') ~ '^[01]$' and (a->>'face') ~ '^[0-3]$'
 and (a->>'skin') ~ '^[0-5]$' and (a->>'hair') ~ '^[0-4]$'
 and (a->>'hairColor') ~ '^[0-4]$' and (a->>'beard') ~ '^[0-3]$'
 and (a->>'outfit') ~ '^[0-2]$' and (a->>'color') ~ '^[0-5]$'
 and (a->>'body'='0' or a->>'beard'='0')
 and not exists(select from jsonb_each(a) j where jsonb_typeof(j.value)<>'number')
$$;

create function public.tcw_character(guest text default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=tcw.account_uid(); p uuid; old_player boolean:=false;
begin
 select uid into p from tcw.players where account=u;
 if guest ~ '^[0-9a-f]{64}$' and p is null then
   old_player:=exists(select from tcw.guests g join tcw.players pl on pl.uid=g.player where g.proof=sha256(decode(guest,'hex')) and pl.account is null);
 end if;
 return jsonb_build_object('character',tcw.public_identity(p),'canClaim',old_player);
end $$;
create function public.tcw_create_character(character_name text,appearance jsonb,guest text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=tcw.account_uid(); p uuid; existing uuid; name_clean text:=btrim(character_name);
begin
 -- Serializes creating/claiming across tabs for the same account.
 perform pg_advisory_xact_lock(hashtext(u::text));
 select uid into existing from tcw.players where account=u;
 if exists(select from tcw.characters where player=existing) then raise exception 'You already have a character';end if;
 if name_clean is null or name_clean !~ '^[[:alpha:]][[:alpha:] .''-]{1,23}$' or name_clean ~ '  ' or lower(name_clean) in ('system','you','admin','moderator') then raise exception 'Choose a name of 2–24 letters, spaces, apostrophes or hyphens';end if;
 if tcw.valid_appearance(appearance) is distinct from true then raise exception 'Invalid appearance';end if;
 if existing is not null then p:=existing;
 elsif guest is not null then
   if guest !~ '^[0-9a-f]{64}$' then raise exception 'Invalid former traveller proof';end if;
   select pl.uid into p from tcw.guests g join tcw.players pl on pl.uid=g.player where g.proof=sha256(decode(guest,'hex')) and pl.account is null for update of pl;
   if not found then raise exception 'Former traveller is not available';end if;
   update tcw.players set account=u where uid=p;
 else
   insert into tcw.players(uid,account,stamp) values(gen_random_uuid(),u,floor(extract(epoch from clock_timestamp())*1000)) returning uid into p;
 end if;
 insert into tcw.characters(player,name,appearance) values(p,name_clean,appearance);
 return tcw.public_identity(p);
exception when unique_violation then raise exception 'That name or character is already in use';
end $$;

create function public.tcw_enter(proof text,jwk jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=tcw.account_uid(); p uuid; s tcw.character_sessions; now_ms bigint:=floor(extract(epoch from clock_timestamp())*1000); digest bytea;
begin
 if proof is null or proof !~ '^[0-9a-f]{64}$' or jsonb_typeof(jwk) is distinct from 'object' or jwk->>'kty' is distinct from 'EC' or jwk->>'crv' is distinct from 'P-256'
 or coalesce(jwk->>'x','') !~ '^[A-Za-z0-9_-]{43}$' or coalesce(jwk->>'y','') !~ '^[A-Za-z0-9_-]{43}$' then raise exception 'Invalid session';end if;
 select pl.uid into p from tcw.players pl join tcw.characters c on c.player=pl.uid where pl.account=u for update of pl;
 if p is null then raise exception 'Create a character first';end if;
 digest:=sha256(decode(proof,'hex'));
 select * into s from tcw.character_sessions where player=p for update;
 if found and s.expires>now_ms and s.proof<>digest then raise exception 'Your character is already in the world. Close the other session and try again shortly';end if;
 if found and s.proof=digest then
   if s.public_key is distinct from jsonb_build_object('kty','EC','crv','P-256','x',jwk->>'x','y',jwk->>'y') then raise exception 'Invalid session key';end if;
   update tcw.character_sessions set expires=now_ms+45000 where player=p returning * into s;
 else
   insert into tcw.character_sessions(player,proof,public_key,expires) values(p,digest,jsonb_build_object('kty','EC','crv','P-256','x',jwk->>'x','y',jwk->>'y'),now_ms+45000)
   on conflict(player) do update set proof=excluded.proof,public_key=excluded.public_key,expires=excluded.expires,generation=gen_random_uuid() returning * into s;
 end if;
 return jsonb_build_object('character',tcw.public_identity(p),'generation',s.generation,'directory',tcw.character_directory(now_ms),'now',now_ms);
end $$;
create function public.tcw_session_play(proof text,op text default 'read',target text default '',px real default null,pz real default null,heading real default null,revision bigint default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=tcw.account_uid(); p uuid; s tcw.character_sessions; reported bigint; data jsonb; ms bigint:=floor(extract(epoch from clock_timestamp())*1000);
begin
 if proof is null or proof !~ '^[0-9a-f]{64}$' then raise exception 'Invalid session';end if;
 select uid into p from tcw.players where account=u for update;
 select * into s from tcw.character_sessions where player=p for update;
 if not found or s.proof<>sha256(decode(tcw_session_play.proof,'hex')) then raise exception 'Character session ended. Return to the menu';end if;
 -- The same tab can renew after backgrounding, unless another tab has
 -- acquired a new generation. No other session can mutate the character.
 update tcw.character_sessions set expires=ms+45000 where player=p;
 if left(target,3)='!n:' then
   if target !~ '^!n:[0-9]{1,12}:' then raise exception 'Invalid effort checkpoint';end if;
   reported:=split_part(target,':',2)::bigint; target:=substr(target,5+length(reported::text));
   update tcw.players set nourishment=greatest(0,nourishment-(reported-effort_milli)::numeric/1000),effort_milli=reported
    where uid=p and reported>effort_milli and reported-effort_milli<=100000;
 end if;
 data:=tcw.perform_action(p,op,target,px,pz,heading,revision);
 return data||jsonb_build_object('character',tcw.public_identity(p),'generation',s.generation,'directory',tcw.character_directory(ms));
end $$;
create function public.tcw_leave(proof text) returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=tcw.account_uid(); p uuid;
begin
 if proof is null or proof !~ '^[0-9a-f]{64}$' then return false;end if;
 select uid into p from tcw.players where account=u for update;
 delete from tcw.character_sessions where player=p and character_sessions.proof=sha256(decode(tcw_leave.proof,'hex'));
 return found;
end $$;
-- Best-effort final checkpoint for Safari closing a tab. An invalid
-- final position never replaces the last valid location.
create function public.tcw_depart(proof text,px real,pz real,heading real,target text default '') returns boolean
language plpgsql security definer set search_path='' as $$
begin
 begin
   perform public.tcw_session_play(proof,'save',target,px,pz,heading,null);
 exception when others then null;
 end;
 return public.tcw_leave(proof);
end $$;
revoke all on function public.tcw_depart(text,real,real,real,text) from public,anon,authenticated;
grant execute on function public.tcw_depart(text,real,real,real,text) to authenticated;
revoke all on function tcw.account_uid(),tcw.public_identity(uuid),tcw.character_directory(bigint),tcw.valid_appearance(jsonb) from public,anon,authenticated;
revoke all on function public.tcw_character(text),public.tcw_create_character(text,jsonb,text),public.tcw_enter(text,jsonb),public.tcw_session_play(text,text,text,real,real,real,bigint),public.tcw_leave(text) from public,anon,authenticated;
grant execute on function public.tcw_character(text),public.tcw_create_character(text,jsonb,text),public.tcw_enter(text,jsonb),public.tcw_session_play(text,text,text,real,real,real,bigint),public.tcw_leave(text) to authenticated;
-- Until account email delivery has been verified, retain the existing
-- production guest client. Once a guest is claimed it can NEVER use the
-- legacy endpoint, so a browser proof cannot bypass the account lease.
do $legacy$
declare body text:=pg_get_functiondef('public.tcw_play(text,text,real,real,real,bigint,text)'::regprocedure);
 old text:=$old$ if left(target,3)='!n:' then$old$;
begin
 if strpos(body,old)=0 then raise exception 'Unexpected existing guest RPC';end if;
 body:=replace(body,old,$new$ if auth.uid() is not null or exists(select from tcw.players where uid=u and account is not null) then raise exception 'Use your character account instead';end if;
 if left(target,3)='!n:' then$new$);
 execute body;
end $legacy$;
notify pgrst,'reload schema';
