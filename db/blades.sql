do $upgrade$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
 body:=replace(body,$a$elsif op='trade' then$a$,$a$elsif op='trade' and split_part(target,':',2)='sellfish' then
  if split_part(target,':',1)<>'17' or (p.x-46)^2+(p.z-19)^2>324 then raise exception 'Visit the fisherman';end if;
  delete from tcw.objects where id=split_part(target,':',3) and sku='fish' and place='bag' and owner=u;
  if not found then raise exception 'No such fish in your bag';end if;
  if p.hand=split_part(target,':',3) then p.hand:=null;end if;
  p.gold:=p.gold+3;dirty:=true;
 elsif op='trade' then$a$);
 body:=replace(body,$a$(60,'axe',10,$a$,$a$(60,'sword',20,'Smith',13,42,5),(40,'sword',20,'Smith',149,581,38),(60,'axe',10,$a$);
 body:=replace(body,$a$in ('axe','map','rod'$a$,$a$in ('sword','axe','map','rod'$a$);
 if body not like '%sellfish%' or body not like '%product in (''sword''%' or body not like '%''sword'',20%' then raise exception 'Unexpected trade rules';end if;
 execute body;
end $upgrade$;
