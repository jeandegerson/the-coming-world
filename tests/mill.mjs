import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {R,T,L} from "../tools/scene.mjs";
import {MILL,MILL_DEFAULT,MILL_DRIVE,millAngles,millHeight,millUpper,inMill,millOrbit,millSnapshot,millNodes,millFrame} from "../mill.js";
import {trips} from "../routes.js";
const B=BABYLON,V=R.V,source=readFileSync("main.js","utf8");
const ctx={B,V,T,inMill,mounted:false,stair:null,activity:{},world:{state:{},peers:new Map()},horses:[],f:{},solids:R.solids,treeKey:R.treeKey};
runInNewContext(source.slice(source.indexOf("const grid = new Map()"),source.indexOf("function restoreHorseSpace"))+
"\nfunction blockedByPerson(){return false};\n"+source.slice(source.indexOf("function free(p,"),source.indexOf("activity.leadPos=()"))+"\nindex();this.free=free;",ctx);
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
for(let now=1800000000000;now<1800000000000+10000000;now+=5000){
 L.routines(.033,now,V(35,0,93));const p=miller.f.root.position;
 upstairs||=millUpper(p.x,p.y,p.z);downstairs||=inMill(p.x,p.z)&&p.y===m.ground;
}
assert(upstairs&&downstairs,"Miller visits both storeys");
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
for(const y of [.50,2.70]){
 const p=V(35.5,y,92.8),o=millOrbit(p,-Math.PI/2,.07);
 assert(o.range<=.75,"camera stays on aisle side of stair enclosure");
}
assert(R.targets.filter(o=>o.action.mill==="hopper").length>=6);
// Even entering, leaving, or climbing with extreme legal pitch values
// must preserve the selected pitch; only the collision range is permitted.
for(const y of [.50,1.4,2.70])for(const yaw of [-Math.PI,-1.1,0,.8,Math.PI/2]){
 for(const pitch of [-.38,-.16,0,.07,.45,.73]){
  const orbit=millOrbit(V(35.5,y,92.8),yaw,pitch);
  assert.equal(orbit.tilt,pitch);assert(orbit.range>=.45&&orbit.range<=4.48);
 }
}
assert.equal(millOrbit(V(34.75,.1,88.5),0,.3),null);
assert.equal(millOrbit(V(34.75,.5,90.5),0,.07).range,4.48);
console.log("24:12 mechanical drive, clutch easing, bounded spatial sound, unchanged pitch and doorway camera range passed");
