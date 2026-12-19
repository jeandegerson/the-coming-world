-- The same path phase as animals.js, using the server's millisecond clock.
do $migration$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
body:=replace(body,$a$'feed','mount','lead'$a$,$a$'offer','feed','mount','lead'$a$);
body:=replace(body,$a$if op='feed' then$a$,$a$
 if op='offer' then
   if p.started is not null then raise exception 'Stop eating first';end if;
   if not exists(
     with routes(i,x,z,dx,dz,walk,rest) as (
       values (0,3,6,0,4,7,24),(1,5,28,0,6,9,16),(2,-21,77,0,9,12,32),
         (3,0,4,0,16,14,11),(4,1,25,0,14,13,17)
       union all select i+5,-10+(i%3)*1.68,1.67+(i/3)*.66,1.18,0,3+i*.2,4+i from generate_series(0,5) i
       union all select i+11,-33+i*2,-42-i%3,1,-4,9+i*.6,18+i from generate_series(0,6) i
     ), phases as (select *,mod(ms/1000.0+i*19.731,2*(walk+rest)) as t from routes where i::text=target),
     loc as (select *,case when t<walk+rest then least(1,t/walk) else greatest(0,1-(t-walk-rest)/walk) end as u0 from phases)
     select from loc where (x+dx*u0+(case when i in (3,4) then .55 when i>=11 then .24 else 0 end)*sin(u0*2*pi()+i)-p.x)^2+(z+dz*u0-p.z)^2<=9
   ) then raise exception 'Move closer to the animal';end if;
   delete from tcw.objects where owner=u and id=p.hand and place='bag' and
     case when target::int<5 then sku='fish' when target::int<11 then sku in ('bread','strawberry') else sku in ('apples','pear') end;
   if not found then raise exception 'Hold suitable food first';end if;
   p.hand:=null;dirty:=true;
 elsif op='feed' then$a$);
if position('Hold suitable food first' in body)=0 or position('''offer'',''feed''' in body)=0 then raise exception 'Unexpected world rules';end if;
execute body;
end $migration$;
