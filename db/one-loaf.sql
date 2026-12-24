-- Correct future batches only. Preserve every previously baked item.
do $migration$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
 rules text:=pg_get_functiondef('tcw.mill_rules()'::regprocedure);
begin
 if strpos(body,'from (values (-1,30.17),(-2,30.59)) as slots(slot,z)')=0
    or strpos(rules,$old$'loaves',2$old$)=0 then
   raise exception 'Unexpected oven recipe';
 end if;
 body:=replace(body,'from (values (-1,30.17),(-2,30.59)) as slots(slot,z)','from (values (-1,30.38)) as slots(slot,z)');
 rules:=replace(rules,$old$'loaves',2$old$,$new$'loaves',1$new$);
 execute body;
 execute rules;
end $migration$;
