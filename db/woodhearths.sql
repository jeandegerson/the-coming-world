do $west$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
body:=replace(body,'(11,69.8,-109.01)) as hearth','(11,69.8,-109.01),(12,-241,11.42),(13,-355,133.92),(14,-543,-87.08),(15,-577,-128.28),(16,-612,-81.98),(17,-661,-150.58),(18,-749,306.92),(19,-925,158.92),(20,-1076,-316.08),(21,-1328,96.22),(22,-446,-341.98),(23,-1182,-33.58),(24,-582,-104.17)) as hearth');
if position('(24,-582,-104.17)) as hearth' in body)=0 then raise exception 'Unexpected hearth rules';end if;
execute body;
end $west$;
