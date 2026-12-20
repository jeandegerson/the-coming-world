-- Allow sustained 4.60 m/s running. Retain the existing limits for leading and riding.
do $migration$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
 if position('h.name is null or h.led then .0032 else .0108 end' in body)=0 then raise exception 'Unexpected movement rule';end if;
 execute replace(body,'h.name is null or h.led then .0032 else .0108 end',
                      'h.name is null then .0051 when h.led then .0032 else .0108 end');
end $migration$;
