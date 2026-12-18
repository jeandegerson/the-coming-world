-- Extend only the coordinate envelope, preserving speed, ownership and inventory rules.
do $migration$
declare
  body text := pg_get_functiondef('tcw.perform_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
  old_bounds text := 'px between -40 and 65 and pz between -1560 and 1610';
  countryside text := 'px between -74 and 82 and pz between -1560 and 1610';
begin
  if position(old_bounds in body)>0 then
    execute replace(body,old_bounds,countryside);
  elsif position(countryside in body)=0 then
    raise exception 'Unexpected position validation';
  end if;
end $migration$;
