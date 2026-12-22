// Rebuild deterministic clumps in the same collision world players use.
import {T,R} from "./scene.mjs";
import {brook,width,pathDistance} from "../woodmap.js";
import {streamX} from "../alp.js";
import {writeFileSync} from "node:fs";
const cells=new Map(), key=(x,z)=>Math.floor(x/8)*4096+Math.floor(z/8);
for(const b of R.solids){
 if(b.h.x>20||b.h.z>20)continue;
 for(let x=Math.floor((b.p.x-b.h.x-1)/8);x<=Math.floor((b.p.x+b.h.x+1)/8);x++)
 for(let z=Math.floor((b.p.z-b.h.z-1)/8);z<=Math.floor((b.p.z+b.h.z+1)/8);z++){
  const k=x*4096+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(b);
 }
}
let seed=401291;
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const groups=[],used=new Set();
function add(x,z){
 x=Math.round(x);z=Math.round(z);
 if(x>-42&&x<39&&z>-26&&z<100||used.has(key(x,z)))return;
 const ok=(x,z)=>{
  if(!T.canExplore({x,z})||T.InRiver({x,z})||T.tarnRadius(x,z)<1.05||x< -170&&Math.abs(z-brook(-x))<width(-x)+1||z>230&&Math.abs(x-streamX(z))<2)return false;
  const y=T.floorHeight(x,z);
  return !R.sheltered(x,y+.4,z)&&!(cells.get(key(x,z))||[]).some(b=>Math.abs(b.p.x-x)<b.h.x+.48&&Math.abs(b.p.z-z)<b.h.z+.48&&b.p.y+b.h.y>y+.05&&b.p.y-b.h.y<y+1.2);
 };
 const loc=[[0,0],[.64,.27],[-.29,.6],[.36,-.57],[-.72,-.31],[1.7,.6],[2.5,-.5],[1.6,-1.3]];
 if(!loc.every(([dx,dz])=>ok(x+dx,z+dz)))return;
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)used.add(key(x+8*a,z+8*b));
 groups.push([x,z]);
}
for(let z=-400;z<500;z+=5)for(let x=-1450;x<-165;x+=5){
 const d=pathDistance(-x,z);
 if(d>3&&d<7)add(x,z);
}
for(let z=-128;z<217;z+=13){
 for(const side of [-1,1])add(T.RiverCenter(z)+side*(T.riverWidth(z)+4),z);
}
for(const [l,r,b,t,step] of [[-160,160,-132,221,19],[-1455,-165,-415,494,37],[65,1305,234,990,38]])
 for(let z=b;z<t;z+=step)for(let x=l;x<r;x+=step)
  for(let k=0;k<3;k++)add(x+step*rand(),z+step*rand());
console.log(groups.length,groups.filter(([x,z])=>Math.abs(x)<160&&z<220).length);
const packed=Buffer.alloc(groups.length*4);
groups.forEach(([x,z],i)=>{packed.writeInt16BE(x+1600,i*4);packed.writeInt16BE(z+500,i*4+2)});
writeFileSync('/tmp/supplies',packed.toString("base64"));
