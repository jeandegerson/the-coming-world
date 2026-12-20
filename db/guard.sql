-- Consume an intercepted swing once. The server still determines the original strength.
do $guard$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
 if body not like '%update tcw.swings set used=true where fighter=foe;%' or body like '%''partial''%' then
   raise exception 'Unexpected duel rules';
 end if;
 body:=replace(body,'update tcw.swings set used=true where fighter=foe;', $change$
     update tcw.swings set used=true where fighter=foe;
     if split_part(target,':',5)='partial' then
       swing.points:=greatest(0,swing.points-1);
     end if;$change$);
 execute body;
end $guard$;
