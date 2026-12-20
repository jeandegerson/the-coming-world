import assert from "node:assert/strict";
import {R,T} from "../tools/scene.mjs";
import {populateAnimals,animals,updateAnimals,react} from "../animals.js";
populateAnimals();
assert.equal(animals.length,56);
for(const a of animals){
  const r=a.deer?.65:a.sheep?.63:a.dog?.43:.2;
  for(let i=0;i<=40;i++){
    const x=a.x+a.dx*i/40+(a.dog?.55:a.sheep?.24:0)*Math.sin(i/40*Math.PI*2+a.id),z=a.z+a.dz*i/40,y=T.floorHeight(x,z);
    if(!a.crow){
      assert(T.canExplore({x,z})&&!T.InRiver({x,z}));
      const hit=R.solids.find(b=>Math.abs(x-b.p.x)<b.h.x+r&&Math.abs(z-b.p.z)<b.h.z+r&&b.p.y+b.h.y>y+.12&&b.p.y-b.h.y<y+1.25);
      assert(!hit,a.kind+" "+a.id+" "+hit?.name);
    }
    updateAnimals(1800000000000+i*1000,.03,a.crow?a.root.position.clone():R.V(x+7,y,z),()=>{});
    assert(a.root.isEnabled()&&a.root.position.asArray().every(Number.isFinite));
    for(const {hip,knee} of a.legs)assert(Number.isFinite(hip.rotation.x+knee.rotation.x));
    assert(Number.isFinite(a.skull.rotation.x+a.head.rotation.y+a.body.position.y));
  }
}
const deer=animals.find(a=>a.deer);
let fled=false;
updateAnimals(1800000041000,.03,deer.root.position.clone(),()=>fled=true);
assert(fled);
console.log("Animal routes, animations and deer alert passed");

// Exercise the generated audio without requiring a sound device.
const {audio}=await import("../audio.js");
const ctx={
  state:"running",currentTime:1,
  createBuffer:(_,length)=>{const samples=new Float32Array(length);return {getChannelData:()=>samples};},
  createBufferSource:()=>({playbackRate:{},connect(){},start(){}}),
  createGain:()=>({gain:{},connect(){}})
};
const mix={context:ctx};
for(const name of ["cat","dog","sheep","crow","hen","deer","horse","snort","purr"]){
  audio.animal(name,1,0,false,mix);
  const data=mix.calls.get(name).getChannelData(0);
  assert(data.every(n=>Number.isFinite(n)&&Math.abs(n)<1));
  assert(data.some(n=>Math.abs(n)>.05));
  ctx.currentTime+=20;
}
console.log("Animal voices passed");

const {strokeBack}=await import("../actors.js");
const f=T.CreateFigure("Traveler",T.sage,12), Vec=BABYLON.Vector3;
const point=(node,y,z=0)=>Vec.TransformCoordinates(R.V(0,y,z),node.computeWorldMatrix(true));
for(const a of animals.filter(a=>a.cat||a.dog)){
  a.body.position.y=a.h;
  for(const angle of [0,Math.PI/2,Math.PI]){
    a.root.rotation.y=angle;
    f.root.position=a.root.position.add(R.V(0,0,a.cat?-.61:-.72));
    f.root.rotation.y=.22;
    for(const t of [.39,.52,.65]){
      T.Animate(f,0);
      strokeBack(f,a,t);
      for(const foot of f.boots)assert(Math.abs(point(foot,-.072).y-f.root.position.y)<.001);
      const err=Vec.Distance(point(f.leftElbow,-.308),point(a.body,a.cat?.185:.235,t===.52?.19:-.08));
      assert(err<.045,a.kind+" palm error "+err);
    }
    T.Animate(f,0);
    assert(!f.leftArm.rotationQuaternion&&!f.leftElbow.rotationQuaternion);
  }
}
console.log("Grounded cat and dog strokes passed");
const flock=animals.filter(a=>a.kind==="crow"&&Math.abs(a.x)<10);
const base=1800000060000;
let nave=false,homes=false;
for(let k=0;k<360;k++){
  updateAnimals(base+k*500,.05,R.V(0,0,41),()=>{});
  for(const bird of flock){
    if(bird.trip)continue;
    const {x,y,z}=bird.root.position;
    if(x===0){assert(z>72&&z<90&&Math.abs(y-11.23)<.09);nave=true}
    else{assert(T.lofts.some(h=>h.x===x&&Math.abs(h.z-z)<2.8&&Math.abs(h.ridge-y)<.06));homes=true}
  }
}
assert(nave&&homes);
let clock=base+181000;
for(const n of [1,2,3]){
 for(const a of flock){a.trip=a.meal=null;a.retry=0;a.untilFlight=clock+80000}
 const meal=[{id:"lunch",sku:"meat",x:0,z:17,dropped:clock-clock%3+n-1,pecks:0}];
 const tick=(x,peers)=>updateAnimals(clock+=100,.1,R.V(x,0,17),()=>{},0,[],meal,(op,target)=>{
   assert.equal(op,"scavenge");assert.equal(target,"lunch@"+meal[0].dropped+"@"+meal[0].pecks);
   if(++meal[0].pecks===5)meal.length=0;
 },peers);
 for(let k=0;k<30;k++)tick(1);
 assert(!flock.some(a=>a.meal));
 for(let k=0;k<10;k++)tick(5);
 assert.equal(flock.filter(a=>a.meal).length,n);
 tick(5,new Map([[1,{f:{root:{position:R.V(0,0,18)}}}]]));
 assert(!flock.some(a=>a.meal));
 for(let k=0;k<550&&meal.length;k++)tick(5);
 assert.equal(meal.length,0);
 tick(5);
}
console.log("House and nave landings, group feeding and human proximity passed");
