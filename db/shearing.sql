-- One row per existing sheep. Stable animal IDs/paths are shared with animals.js.
create table tcw.sheep_fleece(
 id int primary key,x real not null,z real not null,dx real not null,dz real not null,walk double precision not null,rest double precision not null,
 shorn bigint not null default 0,holder uuid references tcw.players(uid) on delete set null,tool text,
 started bigint not null default 0,frozen bigint not null default 0,ends bigint not null default 0
);
alter table tcw.sheep_fleece enable row level security;
revoke all on tcw.sheep_fleece from public,anon,authenticated;
insert into tcw.sheep_fleece(id,x,z,dx,dz,walk,rest)
 select 11+i,-33+i*2,-42-i%3,1,-4,9+i*.6,18+i from generate_series(0,6)i
 union all select * from (values(25,-225,-18,5,2,11,24),(26,-222,-15,5,2,11,24),
 (32,-1302,91,5,2,11,24),(33,-1308,94,5,2,11,24),(41,198,402,5,2,11,24),(46,728,529,5,2,11,24)) v;
-- Configuration is intentionally small and private.
create function tcw.shear_rules() returns jsonb language sql immutable set search_path='' as $$
 select jsonb_build_object('duration',10000,'regrow',3600000,'minYield',2,'maxYield',3,'grace',6000,'bagCapacity',null)
$$;
create function tcw.sheep_clock(r tcw.sheep_fleece, ms bigint) returns double precision language sql immutable set search_path='' as $$
 select case when r.started=0 or ms<r.started then ms::double precision
 when ms<=r.ends then r.frozen::double precision
 else ms-(r.ends-r.frozen)*(1-(t*t*(3-2*t))) end
 from (select greatest(0::double precision,least(1::double precision,(ms-r.ends)/14000.0)) t) s
$$;
create function tcw.sheep_position(r tcw.sheep_fleece, ms bigint) returns table(x double precision,z double precision)
 language sql immutable set search_path='' as $$
 with phase as(select tcw.sheep_clock(r,ms)/1000.0+r.id*19.731 t,r.walk+r.rest h),
 progress as(select greatest(0::double precision,least(1::double precision,(t-floor(t/h)*h)/r.walk)) q,mod(floor(t/h)::bigint,2)=1 back from phase),
 u as(select case when back then 1-q else q end n from progress)
 select r.x+r.dx*n+.24*sin(n*2*pi()+r.id),r.z+r.dz*n from u
$$;
revoke all on function tcw.shear_rules(),tcw.sheep_clock(tcw.sheep_fleece,bigint),tcw.sheep_position(tcw.sheep_fleece,bigint) from public,anon,authenticated;
-- Both existing smiths carry the same spring shears; normal resale is supported.
insert into tcw.offers(merchant,kind,ask,bid,units,payee,cx,cz,radius)
 select merchant,'shears',8,4,12,payee,cx,cz,radius from tcw.offers where kind='axe' and merchant in(40,60);
do $migration$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
 body:=replace(body,'accepted boolean:=false;','accepted boolean:=false; shear_reward jsonb:=null;');
 body:=replace(body,$a$'plan','build','ignite'$a$,$a$'shear_begin','shear_finish','shear_cancel','plan','build','ignite'$a$);
 -- Cancel a reservation on incompatible actions or actual out-of-range movement.
 body:=replace(body,$a$ if op='save' then p.loft:=$a$,$a$ if op<>'read' and op not in ('shear_begin','shear_finish','shear_cancel') then
   update tcw.sheep_fleece s set holder=null,tool=null,ends=least(s.ends,ms)
   where s.holder=u and (op not in ('save') or s.ends<=ms or exists(
      select from tcw.sheep_position(s,ms) q where (q.x-p.x)^2+(q.z-p.z)^2>5.5225));
 end if;
 if op='save' then p.loft:=$a$);
 body:=replace(body,$a$ if op in ('shear_begin','shear_finish','shear_cancel','plan','build','ignite','fuel','douse','clearcamp','restorecamp') then$a$,$a$ if op in ('shear_begin','shear_finish','shear_cancel') then
  declare r tcw.sheep_fleece; q record; rules jsonb:=tcw.shear_rules(); duration int; regrow int; n int; bag_n int; slots int; token bigint; phase bigint;
  begin
   duration:=(rules->>'duration')::int;regrow:=(rules->>'regrow')::int;
   if target !~ '^[0-9]+(:[0-9]+)?$' then raise exception 'Unknown sheep';end if;
   select * into r from tcw.sheep_fleece where id=split_part(target,':',1)::int for update;
   if not found then raise exception 'Unknown sheep';end if;
   if op='shear_cancel' then
     if r.holder=u and r.started::text=split_part(target,':',2) then
       update tcw.sheep_fleece set holder=null,tool=null,ends=least(ends,ms) where id=r.id;
     end if;
   else
     if p.started is not null or h.name is not null or p.loft or not exists(select from tcw.objects where owner=u and id=p.hand and sku='shears' and place='bag') then raise exception 'Hold shears on foot';end if;
     select * into q from tcw.sheep_position(r,ms);
     if (q.x-p.x)^2+(q.z-p.z)^2>5.5225 then raise exception 'Move closer to the sheep';end if;
     if op='shear_begin' then
       if r.shorn>0 and ms-r.shorn<regrow then raise exception 'The fleece is still growing';end if;
       if r.holder is not null and r.ends>ms then raise exception 'This sheep is already being shorn';end if;
       if exists(select from tcw.sheep_fleece where holder=u and ends>ms and id<>r.id) then raise exception 'Finish the other sheep first';end if;
       if r.ends>0 and ms-r.ends<1200 then raise exception 'Give the sheep a moment';end if;
       phase:=floor(tcw.sheep_clock(r,ms));
       update tcw.sheep_fleece set holder=u,tool=p.hand,started=ms,frozen=phase,ends=ms+duration+(rules->>'grace')::int where id=r.id;
     else
       token:=nullif(split_part(target,':',2),'')::bigint;
       if r.holder is distinct from u or r.started is distinct from token or r.tool is distinct from p.hand or ms<r.started+duration or ms>r.ends or r.shorn>0 and ms-r.shorn<regrow then raise exception 'Shearing not completed';end if;
       n:=(rules->>'minYield')::int+floor(random()*((rules->>'maxYield')::int-(rules->>'minYield')::int+1))::int;
       -- Existing bags are unlimited by default. A future finite capacity
       -- leaves any surplus together on the safe, dry sheep path.
       slots:=(rules->>'bagCapacity')::int;
       bag_n:=case when slots is null then n else least(n,greatest(0,slots-(select count(*)::int from tcw.objects where owner=u and place='bag'))) end;
       insert into tcw.objects(id,sku,place,owner,remaining,origin,source_site,protected,x,z)
         select 'wool/'||r.id||'/'||ms||'/'||i,'wool',case when i<=bag_n then 'bag' else 'floor' end,
         case when i<=bag_n then u end,1,'player','sheep:'||r.id,true,
         case when i>bag_n then q.x+.42 end,case when i>bag_n then q.z end from generate_series(1,n)i;
       shear_reward:=jsonb_build_object('bag',bag_n,'floor',n-bag_n);
       update tcw.sheep_fleece set shorn=ms,holder=null,tool=null,ends=ms where id=r.id;
       dirty:=true;
     end if;
   end if;
  end;
 elsif op in ('plan','build','ignite','fuel','douse','clearcamp','restorecamp') then$a$);
 body:=replace(body,$a$'flower','chamomile','mushroom')$a$,$a$'flower','chamomile','mushroom','shears','wool')$a$);
 body:=replace(body,$a$'nourishment',p.nourishment$a$,$a$'shearReward',shear_reward,'shearRules',tcw.shear_rules(),'fleece',coalesce((select jsonb_object_agg(s.id,jsonb_build_object('shorn',s.shorn,'holder',case when s.ends>ms then v.id end,'start',s.started,'frozen',s.frozen,'end',s.ends)) from tcw.sheep_fleece s left join tcw.players v on v.uid=s.holder where s.shorn>0 or s.ends>ms-14000),'{}'::jsonb),'nourishment',p.nourishment$a$);
 if position('tcw.sheep_position(r,ms)' in body)=0 or position('shear_reward jsonb:=null' in body)=0 or position('''shearRules'',tcw.shear_rules()' in body)=0 or position('''mushroom'',''shears'',''wool''' in body)=0 then raise exception 'Unexpected land_action definition';end if;
 execute body;
end $migration$;
