do $upgrade$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure); rule_name text;
begin
 select conname into strict rule_name from pg_constraint where conrelid='tcw.objects'::regclass and contype='c' and pg_get_constraintdef(oid) like '%log%' and pg_get_constraintdef(oid) like '%bag%';
 execute format('alter table tcw.objects drop constraint %I',rule_name);
 update tcw.objects set place='bag' where place='carry';
 body:=replace(body,$a$if op in ('pickup','hold','stow','mount','lead') and exists(select from tcw.objects where owner=u and place='carry') then raise exception 'Drop or store your log first';end if;$a$,'');
 body:=replace(body,$a$place=case when sku='log' then 'carry' else 'bag' end$a$,$a$place='bag'$a$);
 body:=replace(body,$a$where id=p.hand and owner=u and place='carry'$a$,$a$where id=p.hand and owner=u and place='bag' and sku='log'$a$);
 body:=replace(body,$a$set place='carry',owner=u,coffer=null$a$,$a$set place='bag',owner=u,coffer=null$a$);
 body:=replace(body,$a$'carry',(select jsonb_build_object('id',id,'sku',sku,'remaining',1) from tcw.objects where owner=u and place='carry'),$a$,'');
 if body like '%''carry''%' or body like '%Drop or store%' then raise exception 'Unrecognized log rules';end if;
 execute body;
end $upgrade$;
