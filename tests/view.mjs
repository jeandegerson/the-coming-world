import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import assert from "node:assert/strict";
import B from "babylonjs";const {Vector3}=B;
import {smooth,brook,clearing} from "../woodmap.js";
const source=readFileSync("main.js","utf8");
const view=source.slice(source.indexOf("let followHeight"),source.indexOf('window.addEventListener("item-animation-error"'));
for(const [x,z,expected] of [[0,0,1],[-622,brook(622),0],[-947,183,0],[-300,18,.485]]){
 let sound;
 runInNewContext(view+"\nboom=4.48;view(.033); const before=camera.position.clone(); const startSeat=pos.clone(); seat={}; blend=1;pos.x+=.85;view(.5);if(!camera.position.equalsWithEpsilon(before,.00001))throw Error('Camera moved');",{
  millOrbit:()=>null,boat:{},activity:{},pos:new Vector3(x,0,z),camera:{},degree:Math.PI/180,pitch:.5,
  sleeping:null,mounted:null,seat:null,rising:null,blend:0,smooth,ease:smooth,
  yaw:0,boom:4,V:(...args)=>new Vector3(...args),f:{root:{setEnabled(){}}},
  T:{RiverCenter:()=>30,riverWidth:()=>8,floorHeight:()=>0,cameraGround:()=>0,waterContact:()=>null,inChurch:()=>false},inChapel:()=>x===-947,
  sheltered:()=>false,brook,clearing,acousticSources:null,world:{now:()=>1},
  audio:{surroundings(){},VillageSoundscape(...args){sound=args}},bubbles:[]
 });
 assert(Math.abs(sound[4]-expected)<.01);
 assert(sound[1]>=0&&sound[1]<=1&&sound[3]>0);
}
console.log("First camera and sound updates passed");

// Exercise the real camera with the real river and tarn terrain, crossing
// both shores in both directions and looking in four compass directions
// at the steepest ordinary downward/upward camera angles.
const {T}=await import("../tools/scene.mjs");
function shoreTrace(x,z,toX,toZ,yaw,pitch,dt){
 const ctx={millOrbit:()=>null,boat:{},activity:{},pos:new Vector3(x,0,z),camera:{},degree:Math.PI/180,pitch,
  sleeping:null,mounted:null,seat:null,rising:null,blend:0,smooth,ease:smooth,yaw,boom:4.48,
  V:(...args)=>new Vector3(...args),f:{root:{setEnabled(){}}},T,inChapel:()=>false,
  sheltered:()=>false,brook,clearing,channel:()=>126,acousticSources:null,world:{now:()=>1},
  audio:{surroundings(){},VillageSoundscape(){}},bubbles:[]};
 runInNewContext(view+"\nthis.step=view;",ctx);
 let max=0,nearMax=0,angular=0,past=null,pastTilt,swimChanges=0,lastSwim=false,minClearance=Infinity;
 const length=Math.hypot(toX-x,toZ-z);
 let travel=0;
 for(let j=0;;j++){
   ctx.pos.x=x+(toX-x)*travel/length;ctx.pos.z=z+(toZ-z)*travel/length;
   const wet=T.waterContact(ctx.pos.x,ctx.pos.z);
   ctx.pos.y=wet?.y??T.floorHeight(ctx.pos.x,ctx.pos.z);
   const swimming=(wet?.swim||0)>.28;
   ctx.activity.water=wet;ctx.activity.swimming=swimming;
   ctx.step(dt);
   const q=ctx.camera.position,water=T.waterContact(q.x,q.z,true);
   if(water?.depth>=.38)minClearance=Math.min(minClearance,q.y-water.level);
   if(past){
     const delta=Vector3.Distance(q,past);
     max=Math.max(max,delta);
     if(swimming!==lastSwim){swimChanges++;nearMax=Math.max(nearMax,delta);}
     angular=Math.max(angular,Math.abs(ctx.camera.rotation.x-pastTilt));
   }
   past=q.clone();pastTilt=ctx.camera.rotation.x;lastSwim=swimming;
   if(travel>=length)break;
   travel=Math.min(length,travel+dt*(wet?.depth>.03?2.25-.78*smooth(wet.depth/.75)-.28*wet.swim:2.25));
 }
 assert(swimChanges>=1);
 assert(minClearance>=.259,"camera underwater");
 return {max,nearMax,angular};
}
let worst=0,threshold=0,angle=0;
const c=T.RiverCenter(45),w=T.riverWidth(45);
for(const dt of [1/30,1/60])for(const pitch of [-22*Math.PI/180,4*Math.PI/180,.65])
 for(const yaw of [0,Math.PI/2,Math.PI,3*Math.PI/2])
  for(const [x,z,tx,tz] of [[c-w-7,45,c+w+7,45],[c+w+7,45,c-w-7,45],[113,167,113,147],[113,147,113,167]]){
   const r=shoreTrace(x,z,tx,tz,yaw,pitch,dt);
   worst=Math.max(worst,r.max);threshold=Math.max(threshold,r.nearMax);angle=Math.max(angle,r.angular);
   assert(r.max<.22,"shoreline orbit snap: "+JSON.stringify({x,z,tx,tz,yaw,pitch,dt,...r}));
   assert(r.nearMax<.14,"snap at swim threshold: "+JSON.stringify({x,z,tx,tz,yaw,pitch,dt,...r}));
  }
console.log("River and tarn camera sweeps, 30/60 FPS, four bearings and three angles:",{worst,threshold,angle});
// Mill: all structural occlusion uses the renderer. The walking orbit
// is identical indoors, outdoors and on stairs when terrain is clear.
for(const yaw of [-Math.PI,-1.1,0,.8,Math.PI/2])for(const pitch of [-.38,-.16,0,.07,.45,.73]){
 const ctx={boat:{},activity:{},pos:new Vector3(34.75,0,87.8),camera:{},degree:Math.PI/180,pitch,
  sleeping:null,mounted:null,seat:null,rising:null,blend:0,smooth,ease:smooth,yaw,boom:4.48,
  V:(...args)=>new Vector3(...args),f:{root:{setEnabled(){}}},T:{...T,cameraGround:()=>0,waterContact:()=>null},inChapel:()=>false,
  sheltered:()=>false,brook,clearing,channel:()=>126,acousticSources:null,world:{now:()=>1},
  audio:{surroundings(){},VillageSoundscape(){}},bubbles:[]};
 runInNewContext(view+"\nthis.step=view;",ctx);
 for(const [x,y,z] of [[34.75,.5,90.6],[35.55,.5,91.85],[37,1.5,92.2],[37,2.7,94.9],[35.5,2.7,92.6]]){
   ctx.pos=new Vector3(x,y,z);
   for(let i=0;i<15;i++)ctx.step(1/60);
   assert(Math.abs(ctx.camera.rotation.x-(pitch-1.6*Math.PI/180))<1e-9);
   assert.equal(ctx.camera.rotation.y,yaw);
   assert(Math.abs(ctx.camera.fov-62*Math.PI/180)<1e-9);
   const dx=ctx.camera.position.x-x,dz=ctx.camera.position.z-z;
   assert(Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw))<1e-8,"camera shifted sideways");
   assert(Math.abs(Vector3.Distance(ctx.camera.position,ctx.pos.add(new Vector3(0,1.46,0)))-4.48)<1e-8,"building changed camera distance");
 }
}
console.log("Mill entrance, lower floor, stairs and loft preserve exact 4.48m distance, pitch/yaw, lens and centered orbit across 30 views");
