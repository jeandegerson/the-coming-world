do $migration$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
 if position('h.name is null or h.led then .0032 else .0065 end' in body)=0 then raise exception 'Unexpected riding guard';end if;
 execute replace(body,'h.name is null or h.led then .0032 else .0065 end','h.name is null or h.led then .0032 else .0108 end');
end $migration$;
