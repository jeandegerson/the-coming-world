-- Preserve the installed function's grants, account checks and movement speed checks.
do $migration$
declare
  body text := pg_get_functiondef('tcw.perform_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
  old_bounds text := 'px between -24 and 24 and pz between -5 and 99';
  valley text := 'px between -40 and 65 and pz between -1560 and 1610';
begin
  if position(old_bounds in body)>0 then
    execute replace(body,old_bounds,valley);
  elsif position(valley in body)=0 then
    raise exception 'Unexpected position validation';
  end if;
end $migration$;
