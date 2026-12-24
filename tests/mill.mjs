import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {R,T,L} from "../tools/scene.mjs";
import {MILL,MILL_DEFAULT,MILL_DRIVE,millAngles,millHeight,millUpper,inMill,millSnapshot,millNodes,millFrame,ovenStage,ovenSlot,BAKER,bakerPhase,bakeryCount} from "../mill.js";
import {trips} from "../routes.js";
const B=BABYLON,V=R.V,source=readFileSync("main.js","utf8");
const ctx={B,V,T,inMill,mounted:false,stair:null,activity:{},world:{state:{},peers:new Map()},horses:[],drops:new Map(),lockableChest:sku=>["smallChest","largeChest"].includes(sku),chestHalf:sku=>sku==="largeChest"?[.50,.30]:[.32,.22],f:{},solids:R.solids,treeKey:R.treeKey};
runInNewContext(source.slice(source.indexOf("const grid = new Map()"),source.indexOf("function restoreHorseSpace"))+
"\nfunction blockedByPerson(){return false};\n"+source.slice(source.indexOf("function chestCollision("),source.indexOf("activity.canPlaceChest="))+source.slice(source.indexOf("function free(p,"),source.indexOf("activity.leadPos=()"))+"\nindex();this.free=free;",ctx);
const m=MILL;ctx.pos=V(m.doorX,0,87.9);
function walkTo(x,z){
 const from=ctx.pos.clone(),steps=Math.ceil(Math.hypot(x-from.x,z-from.z)/.06);
 for(let i=1;i<=steps;i++){
  const p=V(from.x+(x-from.x)*i/steps,ctx.pos.y,from.z+(z-from.z)*i/steps);
  assert(ctx.free(p,true),"Blocked mill path "+p.toString()+" from "+ctx.pos.toString());
  ctx.pos=p;
 }
}
walkTo(m.doorX,90.6);assert(Math.abs(ctx.pos.y-m.ground)<.002);
walkTo(35.55,91.85);walkTo(35.75,90.35);walkTo(37,90.35);
walkTo(37,94.90);assert(millUpper(ctx.pos.x,ctx.pos.y,ctx.pos.z));
walkTo(35.5,94.9);walkTo(35.4,92.6);assert(Math.abs(ctx.pos.y-m.upper)<.002);
assert(T.waterContact(32.3,95)==null);
walkTo(35.5,94.9);walkTo(37,94.9);walkTo(37,90.35);walkTo(35.75,90.35);
assert(Math.abs(ctx.pos.y-m.ground)<.002);
walkTo(m.doorX,90.6);walkTo(m.doorX,87.9);assert(Math.abs(ctx.pos.y)<.002);
assert.equal(T.indoorHeight(35.3,92.6,2.2),m.upper);
assert.equal(T.indoorHeight(35.3,92.6,0),m.ground);
console.log("Actual movement collision through mill door, stairs, both working floors and exit passed");
T.doors.find(d=>d.id==="bakery").open=1;ctx.pos=V(10.7,0,30.33);
walkTo(12.5,30.33);walkTo(12.5,32.25);walkTo(13.7,32.25);
walkTo(14.15,32.62);walkTo(14.15,31.25);walkTo(14.45,30.38);
walkTo(13.0,30.33);walkTo(10.7,30.33);
assert(R.targets.filter(o=>o.action.mill==="dough").length>=3);
console.log("Bakery entrance, sales counter, preparation table and oven approach clear");
ctx.pos=V(12.36,0,30.60);
walkTo(12.36,29);walkTo(15.62,29);walkTo(15.62,30.30);walkTo(15.4,30.70);
assert.equal(ctx.pos.y,2.2);
walkTo(15.62,30.30);walkTo(15.62,29);walkTo(12.36,29);walkTo(12.36,30.6);
assert.equal(ctx.pos.y,0);

const node=millNodes();
const time=1000000,rules=MILL_DEFAULT,state={owner:"p",wheat:20,flour:0,progress:0,tick:time,expires:time+rules.abandon,running:true,angle:0};
assert.deepEqual(millSnapshot(state,time+20000,rules),{owner:"p",wheat:16,flour:2,running:true,progress:0});
assert.deepEqual(millSnapshot(state,time+200000,rules),{owner:"p",wheat:0,flour:10,running:false,progress:0});
assert.equal(millSnapshot(state,time+rules.abandon+1,rules).owner,null);
millFrame(state,rules,time+22000,V(35,0,93));const angle=node.runner.rotation.y,wheel=node.wheel.rotation.x;
assert(node.trickle.isEnabled()&&node.grainFill.isEnabled());
millFrame({...state,running:false,angle},rules,time+26000,V(35,0,93));
assert.equal(node.runner.rotation.y,angle);assert.notEqual(node.wheel.rotation.x,wheel);assert(!node.trickle.isEnabled());
assert(R.targets.some(o=>o.action.mill==="hopper"));assert(R.targets.some(o=>o.action.mill==="lever"));assert(R.targets.some(o=>o.action.mill==="sack"));assert(R.targets.some(o=>o.action.mill==="oven"));
L.populate(trips);
const miller=L.folk.find(w=>w.i===8);assert(miller.routes[2].segments.some(s=>s.endY===MILL.upper));
let upstairs=false,downstairs=false;
const baker=L.folk.find(w=>w.i===2),bakerActions=new Set();
let sleptUpstairs=false,walkedStairs=false,workedAtCapacity=false,carriedBread=false;
const beginning=1800000000000;
for(let now=beginning;now<beginning+10000000;now+=2000){
 const started=now-((now-beginning)%40000)+1;
 L.routines(.033,now,V(35,0,93),{count:12,started});const p=miller.f.root.position;
 if(["Kneading dough","Tending oven"].includes(baker.action)){bakerActions.add(baker.action);assert(baker.f.root.position.x>13.9&&baker.f.root.position.x<14.6&&baker.f.root.position.z>30&&baker.f.root.position.z<33);}
 if(baker.asleep){sleptUpstairs=true;assert.equal(baker.f.root.position.y,2.2);}
 walkedStairs||=baker.f.root.position.y>0&&baker.f.root.position.y<2.2;
 carriedBread||=baker.action==="Stacking bread"&&baker.carrying;
 upstairs||=millUpper(p.x,p.y,p.z)&&p.y===m.upper;
 downstairs||=inMill(p.x,p.z)&&p.y===m.ground;
}
assert(sleptUpstairs&&walkedStairs&&carriedBread);
for(let i=0;i<20;i++){const now=beginning+i*30000;L.routines(.033,now,V(14,0,31),{count:20,started:now-18000});workedAtCapacity||=["Kneading dough","Tending oven","Stacking bread"].includes(baker.action);}
assert(!workedAtCapacity);
for(const n of [20,19,8,0,1,20]){T.bakeryFrame({baker:{count:n}},beginning);assert.equal(T.bakeryLoaves.filter(o=>o.isEnabled()).length,n);}
assert.equal(bakeryCount({stock:["bread-0-abc","bread-3","bread-80","cheese-0"]}),2);
assert.equal(bakerPhase({count:2,started:beginning},beginning+16000).action,"Tending oven");
assert.equal(bakerPhase({count:2,started:beginning},beginning+35000).action,"Stacking bread");
console.log("Martin sleeps upstairs, descends the stairs, makes individual loaves, carries and stacks, and stops at 20");
assert(upstairs&&downstairs,"Miller visits both storeys");
assert.equal(bakerActions.size,2,"Baker works at both stations");
console.log("Mill production projection, wheel clutch, contextual stations and miller routes passed");
// Matched tooth pitch and exactly linked angular rates. A stopped spindle
// does not move while the waterwheel, pit gear and lantern keep turning.
assert.equal(MILL_DRIVE.teeth/MILL_DRIVE.staves,2);
assert(Math.abs(MILL_DRIVE.pitRadius/MILL_DRIVE.teeth-MILL_DRIVE.pinionRadius/MILL_DRIVE.staves)<1e-10);
assert.equal(MILL_DRIVE.stoneRate,MILL_DRIVE.wheelRate*2);
const g=millAngles(1024,0,1024),h=millAngles(2024,0,2024);
assert(Math.abs((h.pinion-g.pinion)-2*(h.wheel-g.wheel))<1e-9);
assert(Math.abs((h.stone-g.stone)-(h.pinion-g.pinion))<1e-9);
const idle={owner:"p",wheat:4,flour:2,angle:.9,tick:time,running:false,expires:time+900000};
millFrame(idle,rules,time+41000,V(35.2,.5,92.3));
const initial=node.runner.rotation.y,pin=node.pinion.rotation.y;
millFrame(idle,rules,time+42000,V(35.2,.5,92.3));
assert.equal(node.runner.rotation.y,initial);assert.notEqual(node.pinion.rotation.y,pin);
assert.equal(node.shaft.rotation.x,node.wheel.rotation.x);
assert.equal(node.spindle.rotation.y,node.runner.rotation.y);
for(let j=0;j<20;j++)millFrame({...idle,running:true,tick:time+42000},rules,time+42000+j*30,V(35.2,.5,92.3));
assert(node.lever.rotation.z<-.35);
assert(node.clutch.position.y<2.21);
assert(node.trickle.isEnabled());
const cues=[],audio={cue:(name,level,scene,pan)=>cues.push({name,level,pan})};
for(let j=0;j<100;j++)millFrame({...idle,running:true,tick:time+42000},rules,time+43000+j*33,V(35.4,.5,92.3),null,audio,.2);
assert(cues.some(c=>c.name==="wood")&&cues.some(c=>c.name==="pulley")&&cues.some(c=>c.name==="bootSkid"));
assert(cues.every(c=>c.level>0&&Math.abs(c.pan)<=.85));
assert(cues.length<20,"bounded spatial cue rate");
cues.length=0;
for(let j=0;j<100;j++)millFrame(idle,rules,time+49000+j*33,V(100,0,130),null,audio);
assert.equal(cues.length,0);
assert(R.targets.filter(o=>o.action.mill==="hopper").length>=6);
console.log("24:12 mechanical drive, clutch easing and bounded spatial sound passed");

assert(ovenSlot({hearth:-1})&&ovenSlot({hearth:-2})&&!ovenSlot({hearth:1}));
const loaf={ready:15000};assert.equal(ovenStage(loaf,0),0);assert.equal(ovenStage(loaf,7500),1);assert.equal(ovenStage(loaf,15000),2);

ctx.pos=V(70,0,6);
const crate={metadata:{id:"test",sku:"largeChest",x:71,z:6},position:V(71,.087,6),isEnabled:()=>true};
ctx.drops.set("test",crate);
assert(ctx.chestCollision(V(70.5,0,6),false,.257));
assert(!ctx.chestCollision(V(70,0,6),false,.257));
assert(!ctx.chestCollision(V(71,2.2,6),false,.257),"loft floor remains separate");
ctx.pos=V(70.6,0,6);assert(!ctx.chestCollision(V(70.45,0,6),true,.257),"can step away from a newly placed chest");
console.log("Physical chest collision, separate floors and safe stepping away passed");
