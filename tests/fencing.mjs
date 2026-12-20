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
 think(b,2000,1.6,wind);think(b,2200,1.6,wind);assert(!b.move);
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
const lesson=bout(0,()=>.5);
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
