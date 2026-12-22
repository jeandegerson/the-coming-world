alter table tcw.objects add column hearth_id integer,add column ready_ms bigint;
create unique index tcw_one_serving on tcw.objects(hearth_id) where hearth_id is not null;
do $change$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
 a int:=strpos(body,'elsif op=''feed'' then');
 b int:=strpos(body,') as hearth(i,x,z)');
 sites text;
begin
 sites:=substring(body from a for b-a);
 sites:=substring(sites from strpos(sites,'(values '));
 if a=0 or b<a or strpos(sites,'(0,')=0 then raise exception 'Missing hearth positions';end if;
 body:=replace(body,'''offer'',''feed'',''mount''','''offer'',''cook'',''feed'',''mount''');
 body:=replace(body,'elsif op=''feed'' then',$cook$
 elsif op='cook' then
   declare site record;
   begin
    select * into site from $cook$||sites||$cook$) as hearth(i,x,z)
      where i::text=target and (p.x-x)^2+(p.z-z)^2<=6.8;
    if not found or coalesce(p.loft,false) then raise exception 'Move closer to the hearth';end if;
    update tcw.objects set place='floor',owner=null,x=site.x,z=site.z,loft=false,
      hearth_id=site.i,ready_ms=ms+10000,dropped_ms=ms,remaining=40000,
      sku=case sku when 'fish' then 'cookedFish' else 'cookedMeat' end
      where id=p.hand and owner=u and place='bag' and sku in ('fish','meat');
    if not found then raise exception 'Hold raw fish or meat first';end if;
    p.hand:=null;dirty:=true;
   exception when unique_violation then raise exception 'This fire is occupied';
   end;
 elsif op='feed' then$cook$);
 body:=replace(body,'if sqrt((item.x-p.x)^2+(item.z-p.z)^2)>3.6 then',$pick$
     if item.ready_ms>ms then raise exception 'Still cooking';end if;
     if item.hearth_id is not null and coalesce(p.loft,false) then raise exception 'Move closer to the hearth';end if;
     if sqrt((item.x-p.x)^2+(item.z-p.z)^2)>3.6 then$pick$);
 body:=replace(body,'set owner=u,place=''bag'',x=null,z=null where id=target',
   'set owner=u,place=''bag'',x=null,z=null,hearth_id=null,ready_ms=null where id=target');
 body:=replace(body,'''pecks'',pecks)', '''pecks'',pecks,''hearth'',hearth_id,''ready'',ready_ms)');
 if strpos(body,'Still cooking')=0 or strpos(body,'hearth_id=null')=0 or strpos(body,'''ready'',ready_ms')=0
    or strpos(body,'''cook'',''feed''')=0 then raise exception 'Unexpected cooking rules';end if;
 execute body;
end $change$;
