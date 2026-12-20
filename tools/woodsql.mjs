import {survey,residents,fauna} from "../woodmap.js";
const routes=fauna.flatMap(([k,u,z],i)=>['dog','sheep'].includes(k)?[`(${25+i},${-u},${z},5,2,${k==='dog'?6:11},24)`]:[]).join(',');
console.log(`do $west$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
if position('-1465' in body)=0 then
${['p','h.'].map(k=>{const cond=k+'x between -165 and 165 and '+k+'z between -1560 and 1610';return `body:=replace(body,'${cond}','((${cond}) or (${k}x between -1465 and -165 and ${k}z between -420 and 500))');`}).join('\n')}
body:=replace(body,'from generate_series(0,6) i','from generate_series(0,6) i union all values ${routes}');
body:=replace(body,'when i in (3,4)','when i in (3,4,27)');
body:=replace(body,'when target::int<5 then','when target::int<5 or target::int=27 then');
if position('px between -1465' in body)=0 or position('h.x between -1465' in body)=0 or position('union all values (25,' in body)=0 then raise exception 'Unexpected world rules';end if;
execute body;
end if;
end $west$;
insert into tcw.public_doors(key,x,z) values ('woodchapel',-947,176.5) on conflict do nothing;
insert into tcw.dwellings(key,x,z,phase,resident,trade,tool,keepsake) values
${residents.map(({id,bx,bz,job,item,keep})=>`('home${id}',${bx},${bz},${id*29},'Resident ${id}','${job}','${item}','${keep}')`).join(',\n')} on conflict do nothing;
insert into tcw.gathering(id,sku,x,z,height) values
${survey().map(({sku,x,z,height},i)=>`('wild:west${i}','${sku}',${x.toFixed(3)},${z.toFixed(3)},${height})`).join(',\n')} on conflict do nothing;`)
