import {R,T,L} from "../tools/scene.mjs";
import {roads as ways,homes as residents} from "../alp.js";
import {trips} from "../routes.js";
L.populate(trips);
const map=new Map();
for(const b of R.solids){
 const {x,z}=b.p;
 for(let i=Math.floor((x-b.h.x-1)/8);i<=Math.floor((x+b.h.x+1)/8);i++)
 for(let j=Math.floor((z-b.h.z-1)/8);j<=Math.floor((z+b.h.z+1)/8);j++){
 let k=i*10000+j;if(!map.has(k))map.set(k,[]);map.get(k).push(b)
 }
}
function probe(id,points,r){
 let hits=new Set(),worst=0,at;
 for(let j=1;j<points.length;j++){
 const [a,b]=points[j-1],[c,d]=points[j],n=Math.ceil(Math.hypot(a-c,b-d)/.16);
 let prev=T.floorHeight(a,b);
 for(let i=0;i<=n;i++){
 const x=a+(c-a)*i/n,z=b+(d-b)*i/n,y=T.floorHeight(x,z);
 const hit=map.get(Math.floor(x/8)*10000+Math.floor(z/8))?.find(({p,h})=>Math.abs(p.x-x)<h.x+r&&Math.abs(p.z-z)<h.z+r&&p.y+h.y>y+.24&&p.y-h.y<y+(r>.4?2.72:1.68));
 if(hit)hits.add([hit.name,hit.p.x.toFixed(1),hit.p.z.toFixed(1)].join(' '));
 if(Math.abs(y-prev)>worst){worst=Math.abs(y-prev);at=[x.toFixed(),z.toFixed()]};prev=y;
 }}
 assert(!hits.size&&worst<=.18,JSON.stringify([id,[...hits],worst,at]))
}
ways.forEach((p,i)=>probe('road'+i,p.map(([u,z])=>[u,z]),.5));
for(const w of residents)probe('home'+w.id,w.paths.flat(),.257)
for(const w of residents)if(w.alternate){
 assert.deepEqual(w.paths[1].at(-1),w.alternate[0]);
 probe("alternate"+w.id,w.alternate,.257);
}
import {trailX,stairs} from "../alp.js";
probe("cart",Array.from({length:717},(_,i)=>[trailX(224+i),224+i]),.5)
for(let [x,z,n,h,e] of stairs)probe("stairs"+x,[[x,z-1],[x,x===94?572:e-.2]],.257)
import assert from "node:assert/strict";probe("donjon",[[112,817],[101,817],[101,842]],.257);assert.equal(T.floorHeight(101,842),132);
import {errands} from "../alp.js";for(const [id,p] of Object.entries(errands))probe(id,p,.257);
for(const [a,b] of [[90,572],[138,840]])probe("cellar",[[a,b-1],[a,b+7]],.257);
// Continue on both mounts past the old fishing jetty to the start of the climb.
const approach=[[113,131],[132,133],[141,145],[136,162],[114,170],[121,192],[115.15,217.8],[112,224]];
for(const radius of [.257,.5])probe("Tarn approach",approach,radius);
import {landings} from "../village.js";
for(const z of landings){
 const side=Math.sign(Math.sin(z-8));
 const mid=T.RiverCenter(z),w=T.riverWidth(z);
 for(let offset=-.42;offset<2.31;offset+=.15){
  const x=mid+side*(w+offset);
  assert(T.canExplore({x,z})&&Math.abs(T.floorHeight(x,z)-T.waterLevel(z)-.573)<.001);
 }
 assert(T.InRiver({x:mid,z}));
}
console.log("Village landings and both sides of the Tarn approach passed");

import {channel,streamWidth,streamSurface,marchHeight} from "../alp.js";
for(let z=224;z<=762;z+=.25){
 const x=channel(z), water=streamSurface(z);
 assert(marchHeight(x,z)-.077<water,"Buried bed at "+z);
 for(const sign of [-1,1]){
  const bank=marchHeight(x+sign*(streamWidth(z)+.9),z);
  if(z>=247&&z<=750)assert(bank-.077>water,"Uncontained creek at "+z);
 }
}
for(let z=226;z<=996;z++){
 assert(Math.abs(T.floorHeight(63.99,z)-marchHeight(63.99,z))<.001);
}
probe("valley link",[[15,246],[trailX(246),246]],.5);
console.log("Creek bed, banks, western seam and valley connection passed");

import {descent} from "../alp.js";
probe("west descent",descent,.5);
for(const [x,z] of descent)assert(T.canExplore({x,z}),[x,z].join());
