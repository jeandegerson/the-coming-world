-- Private capability per draft. Never reuse a player credential.
create table tcw.drafts (
 proof bytea primary key, revision bigint not null, plan jsonb not null,
 updated_at timestamptz not null default now()
);
alter table tcw.drafts enable row level security;
revoke all on tcw.drafts from public,anon,authenticated;
create function public.tcw_draft(secret text, expected bigint default null, draft jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare k bytea; r tcw.drafts;
begin
 if secret is null or secret !~ '^[a-f0-9]{64}$' then raise exception 'Invalid draft key';end if;
 k:=sha256(decode(secret,'hex'));
 if draft is null then
 select * into r from tcw.drafts where proof=k;
 else
 if jsonb_typeof(draft)<>'object' or octet_length(draft::text)>400000 or
 jsonb_typeof(draft->'objects') is distinct from 'array' or jsonb_typeof(draft->'strokes') is distinct from 'array'
 then raise exception 'Invalid or oversized draft';end if;
 if expected=0 then
 insert into tcw.drafts values(k,1,draft,now()) on conflict do nothing returning * into r;
 else
 update tcw.drafts set revision=revision+1,plan=draft,updated_at=now()
 where proof=k and revision=expected returning * into r;
 end if;
 if r.revision is null then raise exception 'Newer draft exists. Load before saving.';end if;
 end if;
 return jsonb_build_object('revision',coalesce(r.revision,0),'plan',r.plan);
end $$;
revoke all on function public.tcw_draft(text,bigint,jsonb) from public;
grant execute on function public.tcw_draft(text,bigint,jsonb) to anon,authenticated;
notify pgrst,'reload schema';
