import assert from "node:assert/strict";
import {R,T,L} from "../tools/scene.mjs";
import {ways,residents,ground,brook} from "../woodmap.js";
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
 if(hits.size||worst>.154)assert.fail([id,[...hits].slice(0,6).join(','),worst.toFixed(2),at].join(" "))
}
ways.forEach((p,i)=>probe('road'+i,p.map(([u,z])=>[-u,z]),.5));
for(const w of residents)probe('home'+w.id,w.paths.flat(),.257)
probe('trip',L.homes[24].worker.exchange.segments.map(s=>[s.x,s.z]),.257)
for(const path of ways) for(const [u,z] of path)if(u<1465)assert(T.canExplore({x:-u,z}));
console.log("Woodland road, home and interregional clearance passed");
const {O}=await import("../tools/scene.mjs");
const {stream}=await import("../longwood.js");
const f=T.CreateFigure("Traveler",T.sage,53);R.bake();
const route=[[-7,-37],[-12,-51],[-39,-50],[-73,-43],[-97,-24],...ways[0].slice(0,-1).map(([u,z])=>[-u,z])];
for(const mounted of [false,true]){
 const r=mounted?.5:.257;
 let prev;
 for(let j=1;j<route.length;j++){
  const [a,b]=route[j-1],[c,d]=route[j],n=Math.ceil(Math.hypot(a-c,b-d)/(mounted?.28:.13));
  for(let i=0;i<=n;i++){
   const x=a+(c-a)*i/n,z=b+(d-b)*i/n,y=T.floorHeight(x,z),p=R.V(x,y,z);
   assert(T.canExplore(p)&&!T.doorBlocks(p,r));
   assert(!prev||Math.abs(prev.y-y)<Math.max(.18,.98*Math.hypot(x-prev.x,z-prev.z)),[x,z]);
   const hit=map.get(Math.floor(x/8)*10000+Math.floor(z/8))?.find(({p,h})=>Math.abs(p.x-x)<h.x+r&&Math.abs(p.z-z)<h.z+r&&p.y+h.y>y+.24&&p.y-h.y<y+(mounted?2.72:1.68));
   assert(!hit,[x,z,hit?.name]);
   f.root.position=p;
   f.root.rotation.y=Math.atan2(c-a,d-b);
   stream(p);
   if(mounted)O.ride({mount:"Ash"},new Map(),f,.05,(i+n*j)*50);
   prev=p;
  }
 }
 route.reverse();
 console.log(mounted?"Mounted return passed":"Outbound walk passed");
}
