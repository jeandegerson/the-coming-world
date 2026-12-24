-- Run only when the account client is live and email delivery is verified.
-- Do not discard any guest proof or unclaimed player data.
revoke all on function public.tcw_play(text,text,real,real,real,bigint,text) from public,anon,authenticated;
notify pgrst,'reload schema';
