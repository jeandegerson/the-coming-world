import {visits} from "../visits.js";
import assert from "node:assert/strict";
import {R,T,L} from "../tools/scene.mjs";
import {trips} from "../routes.js";
import {boat,buildBoat,afloat,syncBoat,row,land} from "../skiff.js";
L.populate(trips);
buildBoat();
assert.equal(L.homes.length,67);
assert.equal(L.homes.filter(h=>!h.owner).length,12);
assert.equal(new Set(L.folk.map(w=>w.h.id)).size,T.people.length);
T.forge();R.bake();
const walls=R.solids.filter(b=>b.p.x>=-181 && b.p.y+b.h.y>.24);
const hits=({x,y,z})=>walls.find(b=>Math.abs(x-b.p.x)<b.h.x+.255 &&
 Math.abs(z-b.p.z)<b.h.z+.255 && b.p.y+b.h.y>y+.24 && b.p.y-b.h.y<y+1.67);
for(const [id,paths] of Object.entries(trips)){
 if(visits[id])assert.deepEqual(visits[id][0],paths[2][0]);
 for(const points of visits[id]?[...paths,visits[id]]:paths)for(let i=1;i<points.length;i++){
  const [a,b]=points[i-1],[c,d]=points[i],n=Math.ceil(Math.hypot(c-a,d-b)*12);
  const height=(x,z)=>id==="8"?T.indoorHeight(x,z,0):T.floorHeight(x,z);
  let h=height(a,b);
  for(let j=0;j<=n;j++){
    const x=a+(c-a)*j/n,z=b+(d-b)*j/n,y=height(x,z);
    const hit=hits({x,y,z});
    assert(!hit && T.canExplore({x,z}) && Math.abs(y-h)<=.18,JSON.stringify([id,x,z,y,h,hit?.name]));
    h=y;
  }
 }
}
const actions=L.folk.map(()=>new Set());
import {outerPaths} from "../countryside.js";
const {PRIVATE_GARDENS}=await import("../housing-spec.js");
assert.equal(T.doors.length,79+PRIVATE_GARDENS.length);
assert.equal(T.doors.filter(d=>d.id).length,25+PRIVATE_GARDENS.length);
assert(PRIVATE_GARDENS.every(g=>T.doors.some(d=>d.id===g.id)));
assert(!T.canExplore({x:113,z:149}));
assert(T.canExplore({x:113,z:138}));
for(const [name,points] of Object.entries(outerPaths))for(let i=1;i<points.length;i++){
 const [a,b]=points[i-1],[c,d]=points[i],n=Math.ceil(Math.hypot(c-a,d-b)*9);
 let h=T.floorHeight(a,b);
 for(let j=0;j<=n;j++){
   const x=a+(c-a)*j/n,z=b+(d-b)*j/n,y=T.floorHeight(x,z);
   assert(!hits({x,y,z})&&T.canExplore({x,z})&&Math.abs(y-h)<.18,JSON.stringify([name,x,z]));
   h=y;
 }
}
console.log("Outer paths clear and fishing jetty reachable");
assert.equal(T.lofts.length,18);
for(const {x,z,side} of T.lofts){
  let p={x:x+side*3.1,y:0,z:z-.67};
  function walkTo(u,v){
    const a=x+side*u,b=z+v;
    for(let j=Math.ceil(Math.hypot(a-p.x,b-p.z)/.08);j>0;j--){
      const nx=p.x+(a-p.x)/j,nz=p.z+(b-p.z)/j;
      const q={x:nx,y:T.indoorHeight(nx,nz,p.y),z:nz};
      assert(!hits(q) && Math.abs(q.y-p.y)<.18 && T.canExplore(q),JSON.stringify(q));
      p=q;
    }
  }
  walkTo(1.64,-.67);walkTo(1.64,-2);walkTo(-1.62,-2);
  if(x===6.5&&z===14){walkTo(-1.62,-1);assert.equal(p.y,2.2);}
  else {walkTo(-1.62,-.54);walkTo(0,0);assert.equal(p.y,2.2);walkTo(-1.62,-.54);}walkTo(-1.62,-2);walkTo(1.64,-2);
  walkTo(1.64,-.67);walkTo(3.1,-.67);assert.equal(p.y,0);
}
console.log("All 18 entrances, stairways and upper rooms accessible in both directions");
T.Time.deltaTime=.04;
for(let n=0;n<6000;n++){
  L.routines(.04,n*1000);
  for(const [j,w] of L.folk.entries()){
    actions[j].add(w.action);
    if(w.action==="At work" && !w.moving && !w.f.stride && n%20===0)for(const foot of w.f.boots){
      const sole=BABYLON.Vector3.TransformCoordinates(R.V(0,-.072,0),foot.computeWorldMatrix(true));
      assert(Math.abs(sole.y-w.f.root.position.y)<.001,w.job);
    }
    if(w.asleep) assert(w.h.bed.equals(w.f.root.position));
    assert.equal(w.kit.isEnabled(),w.carrying);
    assert(Number.isFinite(w.f.root.position.y));
  }
}
for(const [j,list] of actions.entries())assert(list.has("Sleeping")&&list.has("Walking home")&&list.has("Putting things away")&&(L.folk[j].i===2||list.has("Making rounds")));
console.log("All job routes clear and every household returns independently");
assert(actions.every((list,j)=>L.folk[j].i===2||["Taking a pause","In silence","Watching the water"].some(a=>list.has(a))));
assert(actions.some(list=>[...list].some(a=>a.startsWith("Keeping company"))));
const snapshot=ms=>{
  L.routines(.04,ms);
  return L.folk.map(w=>[w.action,w.carrying,...w.f.root.position.asArray()]);
};
const instant=1797610000123, before=snapshot(instant);
assert.notDeepEqual(snapshot(instant+1200000),before);
snapshot(instant+36000000);
assert.deepEqual(snapshot(instant),before);
const crew=[0,1,2].map(slot=>({slot,id:String(slot),sit:slot===1}));
syncBoat({id:"0",boat:{x:33,z:19,yaw:0,stamp:1,crew}});
const actors=crew.map(a=>T.CreateFigure("Traveler",T.sage,55+a.slot));
R.bake();
const peers=new Map(crew.map(p=>[p.id,{f:actors[p.slot]}]));
const ashore=land(p=>T.canExplore(p)&&!hits(p));
assert(ashore && ashore[0]>=35.1);
function reset(z=50,yaw=0){
  Object.assign(boat,{x:T.RiverCenter(z),z,yaw,drive:0,slip:0,spin:0});
}
function steer(x,z,seconds,fps=60){
  for(let i=0;i<Math.round(seconds*fps);i++)row(x,z,1/fps);
}
const angle=d=>Math.atan2(Math.sin(d),Math.cos(d));
for(const sign of [1,-1]){
  reset();
  steer(sign,0,1);
  assert(Math.abs(boat.yaw-sign*1.42)<.04);
  assert.equal(boat.x,T.RiverCenter(50));
  assert.equal(boat.z,50);
  steer(0,0,1);
  const heading=boat.yaw;
  steer(0,1,.8);
  assert((boat.x-T.RiverCenter(50))*sign>1.6);
  assert(Math.abs(angle(boat.yaw-heading))<.001);
  const max=boat.drive;
  steer(0,0,.25);
  assert(boat.drive>0 && boat.drive<max);
  steer(0,-1,1);
  assert(boat.drive<0);
  reset();
  steer(sign,0,1.95);
  steer(0,1,1);
  assert(boat.z<48,"Full turn must reverse travel direction");
}
reset();
steer(.04,.05,5);
assert.equal(boat.spin,0);
assert.equal(boat.drive,0);
const runs=[20,30,60,120].map(fps=>{
  reset();
  steer(.55,.84,1.8,fps);
  steer(0,0,.5,fps);
  return [boat.x,boat.z,boat.yaw];
});
for(const result of runs)result.forEach((n,i)=>assert(Math.abs(n-runs[0][i])<.035));
reset(50,Math.PI/2);
steer(0,1,4);
assert(boat.drive<.08);
const bank=boat.x;
steer(0,-1,1);
assert(boat.x<bank-1);
reset(50,Math.PI-.03);
boat.helm=false;
peers.get("0").afloat={x:boat.x,z:boat.z,yaw:-Math.PI+.03};
afloat(.04,1000,peers,actors[0]);
assert(Math.abs(boat.yaw)>3.10,"Passenger took the long way around the angle seam");
boat.helm=true;
console.log("Pivots, coasting, reversal, bank recovery, passenger turns and 20–120 fps steering passed");
// A test helmsman steers toward a point ahead. No automatic course in the game.
for(const sign of [1,-1]){
  reset(19,sign===1?0:Math.PI);
  boat.x=33;
  for(let i=0;i<12000;i++){
    const before=boat.z;
    const target=Math.atan2(T.RiverCenter(before+sign*4)-boat.x,sign*4);
    const err=angle(target-boat.yaw);
    row(Math.sign(err)*Math.min(1,.108+Math.abs(err)*2.7),1,.05);
    assert(Math.abs(boat.z-before)<.22);
    const {x,z,yaw}=boat;
    assert(Math.abs(yaw)<=Math.PI);
    assert(T.channelDepth(x,z)>.65,JSON.stringify([x,z]));
    if(Math.abs(z-19)<3.3)assert(x<33.55);
    for(const b of T.crossings)if(Math.abs(z-b.z)<b.half+3)assert(Math.abs(x-T.RiverCenter(z))<1.15);
    if(i%10===0) {
      afloat(.05,i*50,peers,actors[0]);
      for(const f of actors)assert(Math.abs(f.root.position.y-T.waterLevel(z))<.21);
    }
    if(z===(sign>0?1518:-1554))break;
  }
  assert.equal(boat.z,sign>0?1518:-1554);
}
console.log("Jetty, seated and standing passengers, both spans and 3 km river course passed");
const privateDoor=T.doors.find(d=>d.home===0);
const owner=L.homes[0].worker.f.root;
owner.position=R.V(0,0,0);
const outside=R.V(privateDoor.x-1,0,privateDoor.z);
T.updateDoors(1,{doors:{home0:true}},L.homes,outside,new Map());
assert(T.doorBlocks(R.V(privateDoor.x,0,privateDoor.z),.26));
owner.position=outside;
T.updateDoors(1,{},L.homes,outside,new Map());
assert(!T.doorBlocks(R.V(privateDoor.x,0,privateDoor.z),.26));
owner.position=R.V(0,0,0);
T.updateDoors(1,{},L.homes,outside,new Map());
assert.equal(privateDoor.open,0);
console.log("Residents control private thresholds");
for(const h of L.homes.filter(h=>h.cell)){
 const d=T.doors.find(d=>d.home===L.homes.indexOf(h));
 assert(d && !d.id && d.z===h.z);
 assert(Math.max(...h.worker.f.wool.color)<.13);
 const p=R.V(d.x,0,d.z);
 for(const [x,blocked] of [[-27,true],[-29,false],[-32.74,true]]){
   h.worker.f.root.position=R.V(x,0,d.z);
   T.updateDoors(1,{},L.homes,R.V(0,0,0),new Map());
   assert.equal(T.doorBlocks(p,.26),blocked);
 }
 T.updateDoors(1,{},L.homes,R.V(-31,0,d.z),new Map());
 assert(!T.doorBlocks(p,.26));
}
assert(T.inChurch(0,81)&&T.inChurch(4,71)&&!T.inChurch(-14,82));
console.log("Five private cells, black habits and church boundary passed");
for(const d of T.doors.filter(d=>d.reverse)){
  const z=d.z+.67;
  for(let j=0;j<=90;j++){
    const angle=(90+d.side*j)*Math.PI/180;
    for(let k=0;k<=20;k++){
      const a=d.width*k/20;
      const depth=-d.side*Math.cos(angle)*a;
      if(depth>.84)assert(d.hinge.position.z-Math.sin(angle)*a-.09>z-1.43);
    }
  }
}
for(const stack of R.solids.filter(b=>b.name==="Chimney")){
  assert(R.solids.some(b=>b.name==="Fireback" && Math.hypot(stack.p.x-b.p.x,stack.p.z-b.p.z)<.3)
      || R.solids.some(b=>b.name==="Oven flue" && Math.abs(stack.p.x-b.p.x)<=stack.h.x+b.h.x+.01
         && Math.abs(stack.p.z-b.p.z)<.05 && Math.abs(stack.p.y-b.p.y)<=stack.h.y+b.h.y));
}
assert(T.fires.length>5);
for(const [i,f] of T.fires.entries()){
  assert(T.feedLog(i,100));
  T.burnLogs(650);
  assert(f.log.isEnabled() && !T.feedLog(i,700));
  T.burnLogs(12100);
  assert(!f.log.isEnabled());
}
console.log("Door sweeps, connected stacks and log feeding passed");
