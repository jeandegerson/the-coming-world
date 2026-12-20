do $migration$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
 if position($a$h.name is not null and op not in ('read','save','dismount','release')$a$ in body)=0 or position($a$if p.hand is not null then raise exception 'Stow your item first'$a$ in body)=0 then raise exception 'Unexpected mount rules'; end if;
 body:=replace(body,$a$h.name is not null and op not in ('read','save','dismount','release')$a$,$a$h.name is not null and op not in ('read','save','dismount','release') and (h.led or op not in ('hold','stow','start','stop'))$a$);
 body:=replace(body,$a$if p.hand is not null then raise exception 'Stow your item first'$a$,$a$if p.hand is not null and (op='lead' or p.bite is not null) then raise exception 'Stow your item first'$a$);
 execute body;
end $migration$;
