-- Apply after life.sql. PostgREST uses safeupdate even for a one-row table.
do $migration$
declare
  body text := pg_get_functiondef('tcw.perform_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
  body := replace(body,'if captain is null and b.stamp+180000<ms then',
    'if op=''board'' and captain is null and b.stamp+180000<ms then');
  body := replace(body,'update tcw.skiff set x=33,z=19,yaw=0 returning',
    'update tcw.skiff set x=33,z=19,yaw=0 where singleton is true returning');
  body := replace(body,'update tcw.skiff set stamp=ms;',
    'update tcw.skiff set stamp=ms where singleton is true;');
  body := replace(body,'update tcw.skiff set x=px,z=pz,yaw=heading,stamp=ms returning',
    'update tcw.skiff set x=px,z=pz,yaw=heading,stamp=ms where singleton is true returning');
  if regexp_count(body,'update tcw.skiff set [^;]+where singleton is true',1,'i') <> 3
    or position('if op=''board'' and captain is null and b.stamp+180000<ms then' in body)=0 then
    raise exception 'Unexpected skiff action definition';
  end if;
  execute body;
end $migration$;
