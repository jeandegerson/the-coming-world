import {L} from './scene.mjs';
import {writeFileSync} from 'node:fs';
const rows=L.homes.map((h,i)=>{
 const row=L.roster.find(r=>r[0]===i);
 const fields=row?row.slice(1,5).map(s=>"'"+s.replaceAll("'","''")+"'"):Array(4).fill('null');
 return "('"+h.id+"',"+[+h.bx.toFixed(3),+h.bz.toFixed(3),i*29,...fields].join(',')+")";
});
writeFileSync('db/homes.sql',"insert into tcw.dwellings values\n"+rows.join(',\n')+";\n");
