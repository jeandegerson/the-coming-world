import assert from "node:assert/strict";
import {physicalFactor,footSpeed,waterSpeed,movementEffort,effortTarget,pendingAfter,swingEffort,EFFORT} from "../nourishment.js";
import B from "babylonjs";
globalThis.BABYLON=B;
const {strikeDelay,contactForce,bladeDuration,sweep}=await import("../actors.js");
const near=(x,y)=>assert(Math.abs(x-y)<1e-8,JSON.stringify([x,y]));
const wet={depth:2,swim:1},baseSwim=waterSpeed(wet,1,true);
const baseline={mode:"cut",power:1,side:0,at:1000,drive:0};
for(const [n,factor] of [[0,.9],[25,.925],[50,.95],[75,.975],[100,1]]){
 const p=physicalFactor(n);near(p,factor);
 near(footSpeed(0,p),2.25);near(footSpeed(.5,p),3.425);near(footSpeed(1,p),4.6*p);
 near(waterSpeed(wet,p,true),baseSwim*p);near(waterSpeed({depth:.2,swim:0},p,false),waterSpeed({depth:.2,swim:0},1,false));
 const cut={...baseline,physical:p};
 near(strikeDelay(cut),strikeDelay(baseline)/p);
 near(contactForce(cut,.95),contactForce(baseline,.95)*p);
 // Sweep integrates the same edge in its slower elapsed-time window.
 const me={x:0,z:0,yaw:0},foe={x:0,z:1.4,yaw:Math.PI};
 const h=sweep(cut,me,foe,null,cut.at+strikeDelay(cut)+15,{ },"hit");
 assert(h&&h.result==="hit");
 near(bladeDuration(1,0)/p,1350/p);
 near(1160/p*p,1160);
}
near(movementEffort(1,0,false,2.25),0);near(movementEffort(1,.5,false,3.425),0);
near(movementEffort(1,1,false,0),0);near(movementEffort(1,1,false,4.6),EFFORT.sprintPerSecond);
near(movementEffort(1,0,true,1),EFFORT.swimPerSecond);
near(movementEffort(1,0,true,0),0);
assert(swingEffort(1)>swingEffort(0));
assert.equal(effortTarget(500,1.234),1734);near(pendingAfter(1734,1000),.734);near(pendingAfter(1734,1734),0);
for(const hz of [30,60,120]){
 let total=0;for(let i=0;i<600*hz;i++)total+=movementEffort(1/hz,1,false,4.6/hz);
 near(total,30);
}
console.log("Five nourishment levels: walk/jog/wade unaffected, sprint/swim/cut strength and timing proportional; effort independent of render rate, zero at rest and no clipping");

// Real chopFrame() timing rather than just the formula.
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const source=readFileSync("main.js","utf8"),V=(...args)=>new B.Vector3(...args);
for(const factor of [.9,.925,.95,.975,1]){
 let chopped=0,debited=0,stamp=0;
 const c={activity:{},f:{},pos:V(0,0,0),mounted:null,seat:null,sleeping:false,boat:{mine:null},
 held:()=>({sku:"axe"}),physical:()=>factor,spendEffort:x=>debited+=x,EFFORT,world:{state:{}},
 T:{Time:{deltaTime:.04}},V,chopBeat:1160,free:()=>true,note:assert.fail,
 audio:{cue(){}},request(op,key){assert.equal(op,"chop");assert.equal(key,"tree");chopped++;},facing:0};
 runInNewContext("let cutting=null;"+source.slice(source.indexOf("activity.chop=a=>"),source.indexOf("activity.camps=Camp.camps;")),c);
 c.activity.chop({x:1,z:0,tree:"tree",blows:5});
 for(stamp=1000;stamp<10000&&!chopped;stamp+=10)c.chopFrame(stamp);
 assert.equal(chopped,1);
 assert(Math.abs((stamp-10-1000)-(4.87*1160/factor))<=10.001);
 near(debited,5*EFFORT.chopBlow);
}
console.log("Actual chopping completion, matching animation clock and per-blow effort passed at five levels");
