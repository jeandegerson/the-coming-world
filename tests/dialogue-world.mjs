import assert from "node:assert/strict";
import {R,T,L} from "../tools/scene.mjs";
import {trips} from "../routes.js";
import {enqueue,flush,conversation,routineTime,acceptInteraction,TALK_PAUSE} from "../dialogue.js";
import {workForge} from "../actors.js";
import {instructor,train} from "../fencing.js";
L.populate(trips);const smith=T.forge(),master=instructor();R.bake();
const dt=T.Time.deltaTime=.04;
const w=L.folk.find(w=>w.i===2);
let time=1797610000000;
for(let attempt=0;attempt<3600;attempt++,time+=1000){L.routines(dt,time);if(!w.asleep&&!w.common&&w.moving)break;}
assert(w.moving&&!w.asleep);
const q=w.f.root.position.clone(),e={id:"speaker",npc:w.i,line:0,rare:false,at:time,x:q.x,y:q.y,z:q.z,tx:q.x+1,tz:q.z};
assert(enqueue(e,time));L.routines(dt,time+600);
flush(time+600,()=>{});
L.routines(dt,time+600);
const start=w.f.root.position.clone();
for(let i=1;i<=40;i++)L.routines(dt,time+600+i*40);
assert(w.talk&&!w.moving);assert(w.f.root.position.subtract(start).length()<.001);
assert(Math.abs(Math.sin(w.f.root.rotation.y-Math.atan2(e.tx-start.x,e.tz-start.z)))<.04);
let prev=w.f.root.position.clone(),maxStep=0;
for(let i=41;i<=550;i++){L.routines(dt,time+600+i*40);const p=w.f.root.position;maxStep=Math.max(maxStep,p.subtract(prev).length());prev=p.clone();}
assert(!w.talk);assert(maxStep<.20, "NPC returned without teleporting: "+maxStep);
const settled=w.f.root.position.clone();L.routines(dt,time+22640);assert(w.f.root.position.subtract(settled).length()<.20);
// Forge stops striking without moving through the anvil; master faces the player, then returns to practice.
let t=time+30000;
workForge(smith,t,R.V(13,0,40));
const p=smith.root.position.clone();
assert(enqueue({...e,npc:60,at:t,x:p.x,y:p.y,z:p.z,tx:p.x+1,tz:p.z},t));
flush(t+600,()=>{});
workForge(smith,t+600,R.V(13,0,40),conversation(60,t+600),routineTime(60,t+600));
const stop=smith.root.position.clone();
for(let i=1;i<40;i++)workForge(smith,t+600+40*i,R.V(13,0,40),conversation(60,t+600+40*i),routineTime(60,t+600+40*i));
assert(smith.root.position.equalsWithEpsilon(stop,.00001));
assert(smith.sparks.every(s=>!s.isEnabled()));
t+=10000;
const m=master.f.root.position.clone(),visitor=R.V(m.x+2,15,m.z);
master.talk={tx:visitor.x,tz:visitor.z};
for(let i=0;i<40;i++)train(master,t+i*40,dt,visitor,0,null,null,()=>{},()=>{},()=>{},()=>true);
assert(master.f.root.position.equalsWithEpsilon(m,.00001));
assert(Math.abs(master.f.root.rotation.y-Math.PI/2)<.1);
master.talk=null;train(master,t+6500,dt,visitor,0,null,null,()=>{},()=>{},()=>{},()=>true);
assert(!master.b);
console.log("Real villager route pause, facing, bounded smooth catch-up, smith work interruption, idle master and resumption passed");

// Luc was observed to vanish during a house purchase. Hold him across
// the real scheduled transition to sleep and keep the same room position.
const {rhythm}=await import("../rhythm.js");
const luc=L.folk.find(w=>w.i===1);
let when=1797620000000;
for(let i=0;i<5000;i++,when+=1000)if(!rhythm(1,when).asleep&&rhythm(1,when+1500).asleep)break;
assert(!rhythm(1,when).asleep&&rhythm(1,when+1500).asleep);
L.routines(dt,when);
const anchor=luc.f.root.position.clone();
const lease={npc:1,id:"test-service",at:when,since:when,end:false,x:anchor.x,y:anchor.y,z:anchor.z,tx:anchor.x+.8,tz:anchor.z};
assert(acceptInteraction(lease,when));
for(let i=0;i<=750;i++){
 const at=when+i*40;
 if(i&&i%35===0)assert(acceptInteraction({...lease,at},at));
 L.routines(dt,at);
 assert(!luc.asleep&&!luc.moving&&luc.talk);
 assert(anchor.equalsWithEpsilon(luc.f.root.position,.00001),"Luc moved during ledger");
}
const end=when+30000;
assert(acceptInteraction({...lease,at:end,end:true},end));
let last=anchor;
for(let i=1;i<=50;i++){
 L.routines(dt,end+i*40);
 const p=luc.f.root.position.clone();
 assert(p.subtract(last).length()<.25,"Luc suddenly disappeared after closing the ledger");
 last=p;
}
assert(!luc.talk);
console.log("Luc stays in place across a real sleep boundary for a thirty-second renewed housing conversation");
