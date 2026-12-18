import assert from "node:assert/strict";
import {R,T,L} from "../tools/scene.mjs";
import {trips} from "../routes.js";
import {boat,buildBoat,afloat,syncBoat,row,land} from "../skiff.js";
L.populate(trips);
buildBoat();
assert.equal(L.homes.length,24);
assert.equal(L.homes.filter(h=>!h.owner).length,4);
assert.equal(new Set(L.folk.map(w=>w.h.id)).size,T.people.length);
const walls=R.solids.filter(b=>b.p.y+b.h.y>.24);
const hits=({x,y,z})=>walls.find(b=>Math.abs(x-b.p.x)<b.h.x+.255 &&
 Math.abs(z-b.p.z)<b.h.z+.255 && b.p.y+b.h.y>y+.24 && b.p.y-b.h.y<y+1.67);
for(const [id,paths] of Object.entries(trips)){
 for(const points of paths)for(let i=1;i<points.length;i++){
  const [a,b]=points[i-1],[c,d]=points[i],n=Math.ceil(Math.hypot(c-a,d-b)*12);
  let h=T.floorHeight(a,b);
  for(let j=0;j<=n;j++){
    const x=a+(c-a)*j/n,z=b+(d-b)*j/n,y=T.floorHeight(x,z);
    const hit=hits({x,y,z});
    assert(!hit && T.canExplore({x,z}) && Math.abs(y-h)<=.18,JSON.stringify([id,x,z,y,h,hit?.name]));
    h=y;
  }
 }
}
const actions=L.folk.map(()=>new Set());
T.Time.deltaTime=.04;
for(let n=0;n<1200;n++){
  L.routines(.04,n*1000);
  for(const [j,w] of L.folk.entries()){
    actions[j].add(w.action);
    if(w.asleep) assert(w.h.bed.equals(w.f.root.position));
    assert.equal(w.kit.isEnabled(),w.carrying);
    assert(Number.isFinite(w.f.root.position.y));
  }
}
for(const list of actions)assert(list.has("Sleeping")&&list.has("Walking home")&&list.has("Putting things away")&&list.has("Making rounds"));
console.log("All job routes clear and every household completes a full day");
const crew=[0,1,2].map(slot=>({slot,id:String(slot),sit:slot===1}));
syncBoat({id:"0",boat:{x:33,z:19,yaw:0,stamp:1,crew}});
const actors=crew.map(a=>T.CreateFigure("Traveler",T.sage,55+a.slot));
R.bake();
const peers=new Map(crew.map(p=>[p.id,{f:actors[p.slot]}]));
const ashore=land(p=>T.canExplore(p)&&!hits(p));
assert(ashore && ashore[0]>=35.1);
for(const sign of [1,-1]){
 Object.assign(boat,{x:33,z:19,yaw:0,drive:0});
 for(let i=0;i<7800;i++){
   const before=boat.z;
   row(Math.sin(i*.017),sign,.05);
   assert(Math.abs(boat.z-before)<.22);
   const {x,z,yaw}=boat;
   const center=T.RiverCenter(z);
   assert(T.channelDepth(x,z)>.65,JSON.stringify([x,z]));
   if(Math.abs(z-19)<3.3)assert(x<33.55);
   for(const b of T.crossings)if(Math.abs(z-b.z)<b.half+3)assert(Math.abs(x-center)<1);
   if(i%10===0) {
    afloat(.05,i*50,peers,actors[0]);
    for(const f of actors)assert(Math.abs(f.root.position.y-T.waterLevel(z))<.21);
   }
 }
 assert.equal(boat.z,sign>0?1518:-1554);
}
console.log("Jetty, seated and standing passengers, both spans and 3 km river course passed");
