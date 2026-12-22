// Rebuild individual finds in the same collision world players use.
import {T,R} from "./scene.mjs";
import {brook,width} from "../woodmap.js";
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
 const ok=(x,z)=>{
  if(!T.canExplore({x,z})||T.InRiver({x,z})||T.tarnRadius(x,z)<1.05||x< -170&&Math.abs(z-brook(-x))<width(-x)+1||z>230&&Math.abs(x-streamX(z))<2)return false;
  const y=T.floorHeight(x,z);
  return !R.sheltered(x,y+.4,z)&&!(cells.get(key(x,z))||[]).some(b=>Math.abs(b.p.x-x)<b.h.x+.48&&Math.abs(b.p.z-z)<b.h.z+.48&&b.p.y+b.h.y>y+.05&&b.p.y-b.h.y<y+1.2);
 };
// A fixed seed makes the same random landscape available to every client.
const finds=[],bins=new Map();
function place(x,z,branch){
 x=Math.round(x*4)/4;z=Math.round(z*4)/4;
 if(x>-34&&x<27&&z>-12&&z<97||T.OnRiverWalk(x,z)||!ok(x,z))return;
 const y=T.floorHeight(x,z);
 for(const [dx,dz] of [[.4,0],[-.4,0],[0,.4],[0,-.4]])
   if(Math.abs(T.floorHeight(x+dx,z+dz)-y)>(branch?.095:.17))return;
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
   for(const o of bins.get(key(x+8*i,z+8*j))||[])
     if((x-o.x)**2+(z-o.z)**2<(branch===o.branch?15:5))return;
 const spot={x,z,branch},k=key(x,z);
 if(!bins.has(k))bins.set(k,[]);
 bins.get(k).push(spot);finds.push(spot);
 return true;
}
for(const {tree,p} of R.solids){
 if(!tree||rand()>(Math.abs(p.x)<165&&p.z<224?.39:.29))continue;
 for(let i=0;i<3;i++){
  const a=rand()*Math.PI*2,r=1.1+rand()*3.1;
  if(place(p.x+Math.sin(a)*r,p.z+Math.cos(a)*r,true))break;
 }
}
for(const [l,r,b,t,n] of [[-162,162,-135,222,1400],[-1465,-165,-420,500,12200],[65,1305,224,996,10700]])
 for(let i=0;i<n;i++)place(l+(r-l)*rand(),b+(t-b)*rand(),false);
const packed=Buffer.alloc(finds.length*4);
finds.forEach(({x,z,branch},i)=>{
 packed.writeUInt16BE((x+1600)*4+(branch?32768:0),i*4);
 packed.writeUInt16BE((z+1600)*4,i*4+2);
});
for(const branch of [true,false]){
 const list=finds.filter(o=>o.branch===branch);
 console.log({branch,total:list.length,near:list.filter(o=>Math.hypot(o.x,o.z)<100).length});
}
writeFileSync('/tmp/scatter',packed.toString("base64"));
