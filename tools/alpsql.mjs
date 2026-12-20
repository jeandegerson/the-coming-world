import {T} from "./scene.mjs";
import {homes as residents,animals as fauna} from "../alp.js";
const routes=fauna.flatMap(([k,u,z],i)=>['dog','sheep'].includes(k)?[`(${41+i},${u},${z},5,2,${k==='dog'?6:11},24)`]:[]).join(',');
console.log(`do $east$
declare body text:=pg_get_functiondef('tcw.land_action(uuid,text,text,real,real,real,bigint)'::regprocedure);
begin
if position('px between 165 and 1310' in body)=0 then
${['p','h.'].map(k=>{const cond=k+'x between -165 and 165 and '+k+'z between -1560 and 1610';return `body:=replace(body,'${cond}','((${cond}) or (${k}x between 165 and 1310 and ${k}z between 224 and 996))');`}).join('\n')}
body:=replace(body,'(33,-1308,94,5,2,11,24)','(33,-1308,94,5,2,11,24),${routes}');
body:=replace(body,'i in (3,4,27)','i in (3,4,27,43)');
body:=replace(body,'target::int=27','target::int in (27,43)');
body:=replace(body,'(24,-582,-104.17)) as hearth','(24,-582,-104.17),${T.fires.slice(25).map(({p},i)=>'('+[25+i,p.x,p.z.toFixed(3)]+')')}) as hearth');
if position('h.x between 165 and 1310' in body)=0 or position('(25,90,' in body)=0 or position('(41,198,' in body)=0 then raise exception 'Unexpected rules'; end if;
execute body;
end if;
end $east$;
insert into tcw.public_doors(key,x,z) values ${T.doors.filter(d=>d.id&&d.z>224).map(d=>"('"+d.id+"',"+d.x+","+d.z+")")} on conflict do nothing;
insert into tcw.objects(id,sku,place,x,z,remaining,price,seller) values
${[["ale",103,576,3,"Innkeeper"],["bread",123,576,2,"Baker"],["cheese",119,594,3,"Cheesemonger"]].flatMap(([s,x,z,p,n])=>Array.from({length:5},(_,i)=>"('"+s+"-"+(80+i)+"','"+s+"','stock',"+(x-.78+i*.39).toFixed(2)+","+z+",180000,"+p+",'"+n+"')"))} on conflict do nothing;
insert into tcw.dwellings(key,x,z,phase,resident,trade,tool,keepsake) values
${residents.map(({id,bx,bz,job,item,keep})=>`('home${id}',${bx},${bz},${id*29},'Resident ${id}','${job}','${item}','${keep}')`).join(',\n')} on conflict do nothing;
insert into tcw.dwellings(key,x,z,phase) values ('home59',94,574.23,0) on conflict do nothing;
insert into tcw.gathering(id,sku,x,z,height) values
${Array.from({length:96},(_,i)=>({sku:i<72?"mushroom":"stone",x:340+i*4.9,z:685+Math.sin(i*22.51)*51,height:.08})).map(({sku,x,z,height},i)=>`('wild:east${i}','${sku}',${x.toFixed(3)},${z.toFixed(3)},${height})`).join(',\n')} on conflict do nothing;`)
