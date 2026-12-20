import {R,T,L} from "./scene.mjs"
import fs from "node:fs";
let trees=new Map;
for(let b of R.solids)if(b.tree){
 const x=Math.round(b.p.x*100),z=Math.round(b.p.z*100);
 const n=Math.max(1,Math.min(6,Math.round((b.size||b.h.y*3.6)/3)));
 trees.set(x+":"+z,[x,z,n]);
}
const packed=Buffer.alloc(trees.size*7);
let i=0;for(let [x,z,n] of trees.values()){
 packed.writeIntBE(x,i,3);packed.writeIntBE(z,i+3,3);packed[i+6]=n;i+=7;
}
fs.writeFileSync('/tmp/trees',packed.toString("base64"))
fs.writeFileSync('/tmp/chests',L.homes.map((h,j)=>"('home"+j+"',"+h.cx+","+h.cz+")").join(","))
console.log(trees.size,[...trees.values()].filter(([x,z])=>Math.abs(x)<3200&&Math.abs(z)<4500).slice(0,6))
