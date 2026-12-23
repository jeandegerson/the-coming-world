-- Shorter, still unpredictable wait on land and aboard. Leave all reward,
-- reaction-window, cancellation, ownership and position checks unchanged.
do $migration$
declare
  signature text;
  body text;
  old constant text := 'ms+45000+floor(random()*60000)::bigint';
  fresh constant text := 'ms+3000+floor(random()*57001)::bigint';
begin
  foreach signature in array array[
    'tcw.land_action(uuid,text,text,real,real,real,bigint)',
    'tcw.perform_action(uuid,text,text,real,real,real,bigint)'
  ] loop
    body:=pg_get_functiondef(signature::regprocedure);
    if strpos(body,old)=0 or (length(body)-length(replace(body,old,'')))<>length(old) then
      raise exception 'Unexpected bite timing in %',signature;
    end if;
    execute replace(body,old,fresh);
  end loop;
end $migration$;
