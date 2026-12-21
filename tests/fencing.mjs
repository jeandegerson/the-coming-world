import assert from "node:assert/strict";
import {R,T} from "../tools/scene.mjs";
import {instructor,train,think,bout,inWard,contact} from "../fencing.js";
const m=instructor(),p=R.V(40.5,15,135.3),weapon={sku:"sword",id:"mine"};
R.bake();
const notes=[],drops=[],stuns=[];
T.Time.deltaTime=.025;
const run=(now,blade=null,item=weapon)=>train(m,now,.025,p,0,blade,item,(...a)=>stuns.push(a),s=>notes.push(s),id=>drops.push(id),()=>true);
const start=now=>m.b={...bout(now,()=>.4),weapon:weapon.id};
run(0);
assert.equal(m.f.held,"ward-blade");
assert.equal(T.indoorHeight(40.5,136.8,15),15);
assert(!inWard(R.V(39,15,131)));
const wind={mode:"wind",at:0,side:1};
for(const n of [0,4]){
 const b=bout(0,()=>.8);b.next=3000;b.history=Array(n).fill(1);
 think(b,2000,1.6,wind);think(b,2160,1.6,wind);assert(!b.move);
 think(b,2250,1.6,wind);
 assert.equal(b.move?.mode==="guard",n===4);
 if(n)assert.equal(b.move.side,-1);
}
let b=start(1000);
b.mine=b.goal-3;
run(1375,{mode:"cut",at:1000,power:1,side:0});
assert(!m.b&&m.fallen&&!drops.length);
for(let t=1400;t<=7500;t+=25)run(t);
assert(!m.fallen&&m.f.held==="ward-blade");
b=start(7600);
for(let t=7600;t<95000&&m.b;t+=25){
 run(t);
 assert(inWard(m.f.root.position)&&!m.f.failedAction);
}
assert(!m.b&&stuns.length>0);
assert.deepEqual(drops,["mine"]);
start(99000);run(99100,null,null);assert(!m.b);
start(99500);p.z=131;run(99600);assert(!m.b);
const me={x:0,z:0,yaw:0},foe={x:0,z:1.5,yaw:Math.PI};
b=bout(0);b.move={mode:"cut",at:0,power:.7,side:1};
contact(b,350,me,foe,{mode:"guard",at:50,side:-1},assert.fail);
assert.equal(b.move.mode,"stun");assert.equal(b.theirs,0);
console.log("Master of arms passed",notes);
const walls=R.solids.filter(b=>Math.abs(b.p.z-139)<20&&Math.abs(b.p.x-39)<20);
const clear=q=>!walls.some(b=>b.p.y+b.h.y>15.24&&b.p.y-b.h.y<16.68&&Math.abs(q.x-b.p.x)<b.h.x+.28&&Math.abs(q.z-b.p.z)<b.h.z+.28);
let clock=101000;
for(const [x,z] of [[32.4,144],[45.6,144],[39,131.5],[33,132.1],[45,132.1]]){
 p.set(x,15,z);assert(inWard(p)&&clear(p));
 start(clock);
 for(let j=0;j<800&&BABYLON.Vector3.Distance(p,m.f.root.position)>2.3;j++){
   clock+=25;
   train(m,clock,.025,p,0,null,weapon,()=>{},()=>{},()=>{},clear);
 }
 assert(m.b&&BABYLON.Vector3.Distance(p,m.f.root.position)<=2.3,JSON.stringify([x,z,m.f.root.position.asArray()]));
}
assert(!inWard(R.V(39,15,143)));
console.log("Both flanks, gate and front corners reachable");
const {recover,fallDuration,traveler,hold}=await import("../actors.js");
const actor=traveler("adced123");
for(const fps of [30,60]){
 T.Time.deltaTime=1/fps;
 actor.downAt=10000;
 for(let t=0;t<fallDuration+50;t+=1000/fps){
  T.Animate(actor,0);hold(actor,null,null,10000+t,false);recover(actor,10000+t);
  for(const joint of [actor.head,actor.leftKnee,actor.rightKnee,...actor.boots,actor.leftElbow,actor.rightElbow]){
   const y=joint.computeWorldMatrix(true).getTranslation().y;
   assert(y>.025&&y<1.8,JSON.stringify([t,joint.name,y]));
   if(t>1200&&t<3100)assert(y<.32);
  }
 }
 assert(!actor.downAt&&actor.body.position.y>.85);
 const depths=[];
 for(const power of [0,.55,1]){
  actor.swordPose=null;
  const length=240+power*640;
  actor.blade={mode:"stun",at:0,length,power,hit:true,side:1};
  let min=1;
  for(let t=0;t<length;t+=1000/fps){
    T.Animate(actor,0);hold(actor,weapon,null,t,false);
    min=Math.min(min,actor.body.position.y);
  }
  depths.push(min);
 }
 assert(depths[0]>depths[1]&&depths[1]>depths[2],JSON.stringify(depths));
}
console.log("Ground clearance, recovery and graded recoil passed");
const {bladeContact}=await import("../actors.js");
const guard={mode:"guard",at:0,side:0,auto:true};
for(const side of [-1,1,2,0]){
 assert.equal(bladeContact(me,foe,guard,1000,side,.5),"block");
 assert.equal(bladeContact(me,foe,guard,1000,side,.9),"partial");
 assert.equal(bladeContact(me,foe,guard,500,side,.9),"block");
}
assert.equal(bladeContact(me,{...foe,yaw:0},guard,500),"hit");
assert.equal(bladeContact(me,foe,{...guard,mode:"lower",at:950,since:0},1050),"block");
assert.equal(bladeContact(me,foe,{...guard,mode:"lower",at:900,since:0},1050),"hit");
assert.equal(bladeContact(me,foe,{...guard,auto:false,changed:700},1050),"parry");
const lesson=bout(0,()=>.5,true);
for(let i=1;i<=3;i++){
 lesson.move={mode:"cut",at:i*2000,power:.5,side:1};
 contact(lesson,i*2000+350,me,foe,null,()=>{});
}
think(lesson,9000,1.5,null);
assert(lesson.skill<-.25&&lesson.pause>0&&!lesson.feint);
const prior=lesson.skill;
lesson.move={mode:"cut",at:10000,power:.95,side:1};
contact(lesson,10400,me,foe,{mode:"guard",side:-1,at:10200},assert.fail);
assert(lesson.skill>prior);
console.log("Neutral cover, release grace, corrected parry and adaptive instructor passed");
const {sweep,contactForce,impactDelay}=await import("../actors.js");
const cut={mode:"cut",at:20000,power:.65,side:0,drive:0};
assert(contactForce({...cut,drive:1},.85)>contactForce(cut,.85));
assert(contactForce(cut,.85)>contactForce({...cut,drive:-1},.85));
assert(contactForce(cut,.85)>contactForce(cut,.19));
const check=(x,z,side,drive=0)=>sweep({...cut,side,drive},me,{...foe,x,z},null,20500,{},"test");
assert(!check(.63,1.28,0)&&check(.63,1.28,1));
assert(!check(0,1.9,0)&&!check(0,-1,2));
assert(check(0,1.8,0,1)&&!check(0,1.8,0,-1));
for(const fps of [20,30,60])for(const side of [-1,1,0,2]){
 const tracker={};let count=0;
 const swing={...cut,side};
 for(let ms=0;ms<620;ms+=1000/fps){
   if(sweep(swing,me,foe,guard,20000+ms,tracker,"test"))count++;
 }
 assert.equal(count,1);
}
T.Time.deltaTime=1/60;
function tip(side,blocked){
 const a=traveler("ea111111");
 const move={...cut,side,power:1};
 const target={...foe,z:1.4};
 const impact=move.at+impactDelay(1);
 const tracker={};
 const trajectory=[];
 for(let i=-100;i<=6;i++){
   const t=impact+i*1000/60;
   a.blade=t<move.at?{mode:"wind",at:move.at-1350,side}:move;
   const hit=sweep(move,me,target,blocked?{...guard,at:move.at}:null,t,tracker,"test");
   if(hit)a.bind=hit;
   T.Animate(a,0);hold(a,weapon,null,t,false);
   if(i>=0)trajectory.push(BABYLON.Vector3.TransformCoordinates(R.V(0,1.02,0),a.prop.computeWorldMatrix(true)));
 }
 assert.equal(a.bind.result,blocked?"block":"hit");
 if(!blocked)assert(trajectory[0].z>1.27);
 else assert(trajectory.every(v=>v.y>0));
 return trajectory.at(-1);
}
assert(tip(1,false).x<0&&tip(1,true).x>0);
assert(tip(-1,false).x>0&&tip(-1,true).x<0);
assert(tip(0,false).y<tip(0,true).y);
assert(tip(2,false).y>tip(2,true).y);
console.log("Reach, footwork, frame rates and four blade deflections passed");
const riposte=bout(0,()=>.2);
riposte.move={mode:"guard",at:2220,side:-1};riposte.lower=3000;
const quick={mode:"cut",side:1,at:2100,power:.1};
contact(riposte,2400,me,foe,quick,()=>{});
think(riposte,2510,1.45,null);
assert.equal(riposte.move?.mode,"wind");
assert(riposte.release<2800);
const veteran=bout(0,()=>.3);
veteran.next=2200;
const passive={mode:"guard",auto:true,at:1000};
think(veteran,1800,1.6,passive);think(veteran,2250,1.6,passive);
assert(veteran.release-2250>900);
console.log("Riposte and sustained guard counter passed");
for(const pace of [.5,1])for(const fps of [30,60]){
 const runner=traveler("adced123");
 T.Time.deltaTime=1/fps;
 runner.sprint=pace;runner.stride=1;
 let min=1,max=-1;
 for(let i=0;i<fps;i++){
  T.Animate(runner,1);
  for(const boot of runner.boots){
   const y=BABYLON.Vector3.TransformCoordinates(R.V(0,-.072,0),boot.computeWorldMatrix(true)).y;
   min=Math.min(min,y);max=Math.max(max,y);
  }
 }
 console.log("Gait clearance",pace,fps,min,max);
 assert(min>-.05&&min<.045&&(pace===1?max>.22:max>.11&&max<.21));
}
const {clash,strikeDelay}=await import("../actors.js");
const timed=age=>sweep(cut,me,foe,{mode:"guard",side:0,at:check(0,1.5,0).time-age},20500,{},"test");
assert(timed(110).perfect);
assert(!timed(175).perfect&&timed(175).result==="parry");
assert(!timed(450).perfect&&timed(450).result==="block");
assert.equal(strikeDelay(cut)-strikeDelay({...cut,quick:true}),60);
const lure=bout(0,()=>.15);
lure.history=[1,1,1];
think(lure,2000,1.55,null);
assert(lure.bait&&lure.move.side!==-1);
think(lure,2010,1.55,wind);think(lure,2190,1.55,wind);
assert.equal(lure.move.side,-1);
const scene=actor.root.getScene(),before=scene.meshes.length;
clash(actor,m.f,timed(100));clash(actor,m.f,timed(100));
assert.equal(scene.meshes.length,before+4);
console.log("Tight parry window, faster return, master bait and spark reuse passed");
const {jumpPose,jumpPhase}=await import("../actors.js");
for(const fps of [30,60])for(const peak of [.18,.74]){
 const f=traveler("adced123");
 const j={start:0,release:peak===.18?45:800,lead:-1,peak};
 let high=0,land=0;
 T.Time.deltaTime=1/fps;
 for(let t=0;t<2000;t+=1000/fps){
  T.Animate(f,1);
  f.blade={mode:"cut",at:j.release,power:.6,side:1};
  hold(f,weapon,null,t,false);
  const state=jumpPhase(t<j.release?{start:0}:j,t);
  jumpPose(f,j,state);
  high=Math.max(high,state.height);
  if(state.landed&&!land)land=t;
  assert(!f.failedAction&&Number.isFinite(f.body.position.y));
  if(state.done){assert(t-land>=140&&state.height===0);break}
 }
 assert(land&&Math.abs(high-peak)<.004);
}
console.log("Jump apex, sword handling and recovery at 30 and 60 FPS passed");
p.set(40.5,15,135.3);
m.f.root.position.set(40.5,15,136.8);
const recovering=start(110000);
recovering.move={mode:"stun",at:111500,length:900};
recovering.ready=112400;
const origin=m.f.root.position.clone();
run(111600);
assert.equal(recovering.move.mode,"stun");
assert(BABYLON.Vector3.Distance(m.f.root.position,origin)>.01);
console.log("Master keeps moving during stagger passed");
const steel=bout(0);
const heavy={...cut,power:.9,at:22000};
steel.move={...heavy,at:22030,side:1};
for(let t=22000;t<22700;t+=16)contact(steel,t,me,foe,heavy,assert.fail);
assert.equal(steel.studentBind.result,"lock");
assert.equal(steel.teacherBind.at,22030);
assert.equal(steel.mine+steel.theirs,0);
assert.equal(sweep(heavy,me,foe,{...heavy,at:22200},22500,{},"test").result,"hit");
const ready=traveler("adced123");
ready.engaged=true;ready.wear=0;
function poseFor(wear,engaged){
 ready.wear=wear;ready.engaged=engaged;
 for(let i=0;i<80;i++){
  T.Animate(ready,0);hold(ready,weapon,null,i*16,false);
  assert(!ready.failedAction&&Number.isFinite(ready.body.position.y));
 }
 return ready.swordPose.grip.y;
}
const alert=poseFor(0,true);
assert(poseFor(1,true)<alert-.05);
assert(poseFor(0,false)<alert-.08);
for(const side of [-1,0,1,2]){
 ready.fallSide=side;ready.downAt=100;
 for(let t=0;t<fallDuration;t+=16){
  recover(ready,100+t);
  for(const joint of [ready.head,...ready.boots,ready.leftKnee,ready.rightKnee]){
   const y=joint.computeWorldMatrix(true).getTranslation().y;
   assert(y>.012&&y<1.85,JSON.stringify([side,t,joint.name,y]));
  }
 }
}
console.log("Matched heavy lock, relaxed and fatigued guard, directional falls passed");
const closeBout=start(120000);
m.f.root.position.set(40.5,15,136.8);m.f.root.rotation.y=Math.PI;
closeBout.mine=closeBout.goal-1;closeBout.theirs=closeBout.goal-1;
closeBout.move={mode:"cut",side:0,at:122000,power:.8};
run(122380);
assert(!m.b&&m.saluteAt);
run(m.saluteAt+410);
assert.equal(m.f.blade.mode,"guard");
run(m.saluteAt+1200);
assert.equal(m.f.blade.mode,"lower");
console.log("Close duel ends with a salute from the winning master");
for(const fps of [30,60])for(const run of [.5,1])for(const lead of [-1,1])for(const peak of [.18,.74]){
 const f=traveler("adced123");
 T.Time.deltaTime=1/fps;
 f.sprint=run;f.stride=1;
 const j={start:0,release:peak===.18?45:800,lead,peak,run};
 const front=lead===-1?0:1;
 const sole=i=>BABYLON.Vector3.TransformCoordinates(R.V(0,-.072,0),f.boots[i].computeWorldMatrix(true));
 let min=1,apex=0,landed=false;
 for(let t=0;t<2200;t+=1000/fps){
   T.Animate(f,1);
   const move=t<j.release?{start:0}:j;
   const state=jumpPhase(move,t);
   jumpPose(f,move,state);
   const a=sole(front),b=sole(1-front);
   min=Math.min(min,a.y,b.y);
   if(state.height>apex){
     apex=state.height;
     if(state.air>.99){
       assert(a.z-b.z>.52);
       assert((f.leftArm.rotation.x-f.rightArm.rotation.x)*lead<0);
     }
   }
   if(state.landed&&!landed){
     assert(a.y<.055&&b.y>a.y+.065,JSON.stringify({a,b,lead,run,peak,fps}));
     landed=true;
   }
   if(state.done)break;
 }
 assert(landed&&min>-.035,JSON.stringify({min,lead,run,peak,fps}));
}
console.log("Alternating push-off, split stride, opposite arms and lead-foot landing passed");
const thrust={...cut,side:3,power:1};
const thrustAt=(x,z,g=null,move=thrust)=>sweep(move,me,{...foe,x,z},g,move.at+480,{},"point");
assert.equal(thrustAt(0,1.99).result,"hit");
assert(!thrustAt(.26,1.3)&&!thrustAt(0,2.1)&&!thrustAt(0,1.99,null,{...thrust,power:0}));
assert(strikeDelay(thrust)<impactDelay(1));
const highGuard={mode:"guard",at:thrust.at+165,side:0};
assert.equal(thrustAt(0,1.5,highGuard).result,"parry");
assert.equal(thrustAt(0,1.5,{...highGuard,auto:true}).result,"block");
assert.equal(thrustAt(0,1.5,{...highGuard,side:1}).result,"partial");
for(const fps of [30,60]){
 T.Time.deltaTime=1/fps;
 const fig=traveler("adced123");
 fig.engaged=true;
 let far=0,pointX,contacts=0;
 const tracker={};
 for(let t=-1350;t<1500;t+=1000/fps){
  fig.blade=t<0?{mode:"wind",side:3,at:thrust.at-1350}:thrust;
  T.Animate(fig,0);hold(fig,weapon,null,t+thrust.at,false);
  assert(!fig.failedAction);
  const v=BABYLON.Vector3.TransformCoordinates(R.V(0,1.02,0),fig.prop.computeWorldMatrix(true));
  if(v.z>far){far=v.z;pointX=v.x}
  if(sweep(thrust,me,foe,null,t+thrust.at,tracker,"one"))contacts++;
 }
 console.log("Thrust tip",fps,far,pointX);
 assert.equal(contacts,1);
 assert(far>1.9&&Math.abs(pointX)<.06);
}
