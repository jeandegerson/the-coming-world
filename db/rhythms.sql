-- 0 sleeping, 1 at home without tools, 2 carrying tools.
create function tcw.rhythm(p integer,ms bigint) returns integer
language plpgsql immutable strict set search_path='' as $$
declare
 i int:=p/29;
 stride int:=1091+i*31;
 s bigint:=ms/1000+i*523;
 n bigint:=s/stride;
 x bigint:=(n*7919+i*3253+65521*4)%65521;
 t bigint:=s-n*stride-x*x%65521%337;
 remaining bigint;
 rest int;
begin
 if t<0 then
   n:=n-1;
   x:=(x+65521-7919)%65521;
   t:=s-n*stride-x*x%65521%337;
 end if;
 rest:=82+(x+1237)*(x+1237)%65521%205;
 remaining:=(n+1)*stride+(x+7919)*(x+7919)%65521%337-s;
 return case when t<rest then 0 when t<rest+10 or remaining<=10 then 1 else 2 end;
end $$;
revoke all on function tcw.rhythm(integer,bigint) from public,anon,authenticated;
do $change$
declare
 body text:=pg_get_functiondef('tcw.perform_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
 body:=replace(body,'(ms/1000+house.phase)%1200<210','tcw.rhythm(house.phase,ms)=0');
 body:=replace(body,'(ms/1000+d.phase)%1200<220 or (ms/1000+d.phase)%1200>=1190','tcw.rhythm(d.phase,ms)<>2');
 if regexp_count(body,'tcw[.]rhythm')<>3 or position('%1200' in body)>0 then
   raise exception 'Unexpected resident rules';
 end if;
 execute body;
end $change$;
