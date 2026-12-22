-- A fire can go cold, but its ring and ashes are a persistent world object.
-- Only clearcamp deliberately dismantles it and returns the five stones.
do $change$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
 cleanup text:='delete from tcw.camps a where expires<ms and not exists(select from tcw.objects where hearth_id=a.id);';
 placement text:='(x-job.x)^2+(z-job.z)^2<100 and expires>=ms';
 interaction text:='(x-p.x)^2+(z-p.z)^2<=7.29 and expires>=ms for update';
 listing text:='and (c.expires>ms or exists(select from tcw.objects where hearth_id=c.id))';
begin
 if strpos(body,cleanup)=0 or strpos(body,placement)=0 or strpos(body,interaction)=0 or strpos(body,listing)=0
    or strpos(body,'''expires'',c.expires')=0 then
   raise exception 'Unexpected camp rules; migration not applied';
 end if;
 -- Keep the construction lock and all existing distance/fuel/food checks.
 body:=replace(body,cleanup,'');
 body:=replace(body,placement,'(x-job.x)^2+(z-job.z)^2<100');
 body:=replace(body,interaction,'(x-p.x)^2+(z-p.z)^2<=7.29 for update');
 body:=replace(body,listing,'');
 -- Backward-compatible response for older clients which still shrink/hide
 -- the ring according to expires. The actual burn/ember phase is unchanged.
 body:=replace(body,'''expires'',c.expires','''expires'',greatest(c.expires,4102444800000::bigint)');
 execute body;
end $change$;
