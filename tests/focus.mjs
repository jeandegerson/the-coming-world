import assert from "node:assert/strict";
import B from "babylonjs";
import {propertyByDoor} from "../housing-spec.js";
import {attackPace,footSpeed,waterSpeed,movementEffort,swingEffort} from "../nourishment.js";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
globalThis.BABYLON=B;
const {turn,backstep,retreatYaw,smooth}=await import("../actors.js");
const {MILL,millUpper,inMill,inBakery,ovenSlot}=await import("../mill.js");
const src=readFileSync("main.js","utf8");
const V=(...v)=>new B.Vector3(...v);
const ctx={propertyByDoor,defer:()=>{},lockableChest:sku=>["smallChest","largeChest"].includes(sku),housingSingleton:sku=>["houseKey","keyRing","smallChest","largeChest"].includes(sku),chestHalf:sku=>sku==="largeChest"?[.50,.30]:[.32,.22],MILL,inMill,millUpper,inBakery,ovenSlot,attackPace,footSpeed,waterSpeed,movementEffort,swingEffort,physical:()=>1,spendEffort:()=>{},pans:new Map(),panAction:o=>o.metadata,duelUpdate:0,duelWear:0,smooth,turn,backstep,retreatYaw,performance,V,B,T:{indoorHeight:()=>0,waterContact:()=>null,waterLevel:()=>-.54,fires:[],doors:[]},pos:V(),yaw:0,pitch:0,f:{},seat:null,world:{state:{},preview:true},
  innerWidth:844,innerHeight:390,reading:false,document:{},$:()=>({hidden:true}),
  passage:false,stair:null,cutting:null,shearJob:null,mounted:false,sleeping:false,boat:{root:{position:V()}},
  activity:{canTalk:()=>true,canTrade:()=>true,atShop:()=>true},animals:[],homes:[],drops:new Map(),targets:[],
  nearby(){},held(){},obstructed:()=>false,smith:{root:{isEnabled:()=>true,action:{person:60},position:V(0,0,2)}},
  focusAction:a=>ctx.selected=a,project:p=>({x:422+100*p.x,y:195+60*(ctx.height-p.y),z:.9}),height:1.2};
runInNewContext(src.slice(src.indexOf("function stackLogs"),src.indexOf("let lastPatch"))+
 src.slice(src.indexOf("let tapped"),src.indexOf("function obstructed")),ctx);
let time=0;
function aim(){ctx.updateFocus(time+=70);return ctx.selected}
assert.equal(aim().person,60);
ctx.yaw=Math.PI;assert.equal(aim(),null);
ctx.yaw=0;ctx.smith.root.position.x=1;assert.equal(aim(),null);
ctx.smith.root.position=V(0,0,5);assert.equal(aim(),null);
ctx.smith.root.position=V(0,0,2);ctx.obstructed=()=>true;assert.equal(aim(),null);
ctx.obstructed=()=>false;ctx.height=.1;
ctx.T.fires=[{p:V(0,.2,2)}];
assert.equal(aim(),null);
for(const sku of ["fish","meat","log"]){
 ctx.held=()=>({sku});assert.equal(aim().fire,0);
 ctx.yaw=Math.PI;assert.equal(aim(),null);ctx.yaw=0;
 ctx.T.fires[0].p.z=3;assert.equal(aim(),null);ctx.T.fires[0].p.z=2;
}
ctx.held=()=>null;ctx.T.fires=[];
const log=(x,id,y=0)=>({x,y,z:2,id,angle:0,root:{position:V(),rotation:V(),metadata:{sku:"log",id,x,z:2,floor:true},isEnabled:()=>true}});
const wood=Array.from({length:6},(_,i)=>log((i-2.5)*.36,String(i)));
ctx.stackLogs([...wood].reverse().concat(log(5,"far"),log(0,"loft",2.2)));
assert(wood.every(o=>o.root.metadata.pile===6));
assert.equal(new Set(wood.map(o=>o.root.position.toString())).size,6);
for(const o of wood)ctx.drops.set(o.id,o.root);
assert.equal(aim().id,"5");
ctx.pick(422,195);
assert.equal(aim().id,"5");
ctx.yaw=Math.PI;assert.equal(aim(),null);ctx.yaw=0;
ctx.drops.clear();
const pair=[log(0,"a"),log(.4,"b")];
ctx.stackLogs(pair);
assert(pair[1].root.position.y>pair[0].root.position.y);
ctx.stackLogs(pair.slice(0,1));assert.equal(pair[0].root.metadata.pile,1);
assert.equal(aim(),null);
console.log("Camera focus, reach, obstruction, log piles and pickup passed");
// Real updateFocus: ripe wheat is a standing crop, not a tap-only drop.
ctx.drops.clear();
ctx.smith.root.position=V(10,0,10);
const wheat=(x,z,id,wild=true)=>({position:V(x,.31,z),rotation:V(),metadata:{sku:"wheat",wild,id,x,z,floor:true},isEnabled:()=>true});
const crop=wheat(.1,2,"wild:wheat/1/0/0"),other=wheat(1.3,2.7,"wild:wheat/1/0/1");
ctx.drops.set(crop.metadata.id,crop);ctx.drops.set(other.metadata.id,other);
ctx.height=1.6;
assert.equal(aim().id,crop.metadata.id);
ctx.yaw=Math.PI;assert.equal(aim(),null);ctx.yaw=0;
ctx.obstructed=()=>true;assert.equal(aim(),null);ctx.obstructed=()=>false;
ctx.pos.z=-2;assert.equal(aim(),null);ctx.pos.z=0;
// Both orientations expose the action without precision tapping.
ctx.innerWidth=390;ctx.innerHeight=844;
ctx.project=p=>({x:195+100*p.x,y:422+150*(ctx.height-p.y),z:.9});
assert.equal(aim().id,crop.metadata.id);
ctx.pick(205,Math.round(422+150*(ctx.height-(crop.position.y+.55))));
assert.equal(aim().id,crop.metadata.id);
ctx.drops.delete(crop.metadata.id);assert.equal(aim().id,other.metadata.id);
ctx.drops.clear();assert.equal(aim(),null);
const bundled=wheat(.1,2,"bag-drop",false);ctx.drops.set(bundled.metadata.id,bundled);
ctx.height=.31;assert.equal(aim().id,bundled.metadata.id);
ctx.obstructed=()=>true;assert.equal(aim(),null);ctx.obstructed=()=>false;
ctx.drops.clear();ctx.innerWidth=844;ctx.innerHeight=390;
ctx.height=.1;ctx.project=p=>({x:422+100*p.x,y:195+60*(ctx.height-p.y),z:.9});
for(const sku of ["stone","branch","gold","bread","rod","map","wool","cabbage","houseKey","keyRing","sword","mushroom"]){
 const o={position:V(0,.1,2),rotation:V(),metadata:{sku,id:sku,x:0,z:2,floor:true,wild:["stone","branch","mushroom"].includes(sku)},isEnabled:()=>true};
 ctx.drops.set(sku,o);assert.equal(aim()?.id,sku,sku+" gaze");
 ctx.obstructed=()=>true;assert.equal(aim(),null);ctx.obstructed=()=>false;
 ctx.pos.z=-2;assert.equal(aim(),null);ctx.pos.z=0;
 ctx.drops.clear();
}
console.log("Ground items, food, tools, resources and valuables are selectable by gaze and respect reach/occlusion.");
ctx.project=p=>({x:422+100*p.x,y:195+60*(ctx.height-p.y),z:.9});
ctx.height=.1;
console.log("Wheat: visible standing crop focus in portrait and landscape, tap, depletion, reach and occlusion passed");
const station=(mill,point)=>({action:{mill},position:V(...point),mesh:{isEnabled:()=>true}});
ctx.targets=[station("hopper",[34,4.12,93.03]),station("lever",MILL.lever),station("sack",MILL.sack)];
const aimStation=(x,y,z,target,offset=.0)=>{
 ctx.pos=V(x,y,z);ctx.yaw=Math.atan2(target[0]-x,target[2]-z)+offset;
 ctx.project=p=>({x:ctx.innerWidth/2+100*((p.x-x)*Math.cos(ctx.yaw)-(p.z-z)*Math.sin(ctx.yaw)),y:ctx.innerHeight*.68-70*(p.y-y-1.15),z:.8});
 return aim();
};
ctx.smith.root.position=V(0,0,2);
for(const [w,h] of [[390,760],[844,390]]){
 ctx.innerWidth=w;ctx.innerHeight=h;
 for(const p of [[35.5,2.7,92.6],[34,2.7,94.2],[34,2.7,91.0]]){
  assert.equal(aimStation(...p,MILL.hopper,.28)?.mill,"hopper");
 }
 assert.equal(aimStation(35.55,.50,91.85,MILL.lever)?.mill,"lever");
 assert.equal(aimStation(35.55,.50,93.65,MILL.sack)?.mill,"sack");
 assert.equal(aimStation(35.5,.50,92.6,MILL.hopper)?.mill==="hopper",false);
 assert.equal(aimStation(35.5,2.70,92.6,MILL.lever)?.mill==="lever",false);
 assert.equal(aimStation(36.8,2.70,92.6,MILL.hopper),null);
 assert.equal(aimStation(35.5,2.70,92.6,MILL.hopper,Math.PI),null);
 ctx.obstructed=()=>true;assert.equal(aimStation(35.5,2.70,92.6,MILL.hopper),null);ctx.obstructed=()=>false;
}
ctx.targets=[];ctx.pos=V();ctx.yaw=0;ctx.held=()=>null;ctx.innerWidth=844;ctx.innerHeight=390;
ctx.project=p=>({x:422+100*p.x,y:195+60*(ctx.height-p.y),z:.9});
console.log("Whole mill station focus from three loft approaches and both orientations; correct reach, facing, obstruction and floor passed");


ctx.drops.clear();
ctx.smith.root.position=V(10,0,10);
ctx.world.now=()=>900000;
ctx.Camp={phase:c=>c.phase};
const ring={id:1000,p:V(.6,.12,2),phase:"cold",root:{isEnabled:()=>true},stonePoints:[V(.25,.1,2),V(.8,.1,2)]};
ctx.activity.camps=new Map([[1000,ring]]);
ctx.height=.1;
ctx.pick(447,195);assert.equal(aim().camp,1000);
assert.equal(ctx.selected.phase,"cold");
ring.phase="embers";assert.equal(aim().phase,"embers");
ctx.obstructed=()=>true;assert.equal(aim(),null);
ctx.obstructed=()=>false;
ring.phase="cold";ctx.pick(447,195);ctx.pos.z=-2;assert.equal(aim(),null);
ctx.pos.z=0;ctx.pick(447,195);ctx.activity.camps.clear();assert.equal(aim(),null);
ctx.smith.root.position=V(0,0,2);
console.log("Tap a visible camp stone, follow phase, reject obstruction and distance, clear removed target passed");

const chair={position:V(0,0,1.2),height:.46};
ctx.targets=[{mesh:{isEnabled:()=>true},position:chair.position,action:chair}];
assert.equal(aim(),null);
chair.position.z=.9;assert.equal(aim(),chair);
let clock=100;
Object.assign(ctx,{stick:V(),keys:{},world:{state:{},peers:new Map(),now:()=>clock},held:()=>({sku:"sword"}),
  rising:null,facing:0,window:{addEventListener(){}},audio:{cue(){}},bladeDuration:(await import("../actors.js")).bladeDuration});
runInNewContext(src.slice(src.indexOf("let swordInput"),src.indexOf("let smith,cutting")),ctx);
const press=(mode="Attack")=>ctx.activity.blade(mode,12,{style:{}});
const release=(ok=true)=>ctx.activity.endBlade(12,ok);
press();clock+=65;release();
assert(ctx.f.blade.power<.05);
clock+=500;press();assert.equal(ctx.f.blade.mode,"cut");
clock+=200;press();assert.equal(ctx.f.blade.mode,"wind");
clock+=1600;release();assert.equal(ctx.f.blade.power,1);
clock+=1100;press();assert.equal(ctx.f.blade.mode,"cut");
clock+=410;press("Defend");assert.equal(ctx.f.blade.mode,"guard");
release(false);assert.equal(ctx.f.blade,null);
console.log("Close seating, taps, charge, recovery and guard cancellation passed");
ctx.mounted="Ash";press("Defend");assert.equal(ctx.f.blade.mode,"guard");
release(false);press();clock+=400;release();assert.equal(ctx.f.blade.mode,"cut");
clock+=2000;ctx.mounted=null;ctx.stick=V(-1,0,0);press("Defend");assert.equal(ctx.f.blade.side,-1);
ctx.stick=V(1,0,0);ctx.swordFrame(clock+=100);assert.equal(ctx.f.blade.side,1);
release(false);ctx.stick=V(0,0,-1);press();release();assert.equal(ctx.f.blade.side,2);
Object.assign(ctx,{pos:V(),yaw:0,landing:false,acceleration:0,free:()=>true,updateWater:()=>null,updateFishing:()=>{},updateTower(){},dist:0,draw(){}});
ctx.f.root={rotation:{}};
ctx.T.Animate=()=>{};
runInNewContext(src.slice(src.indexOf("function walk(dt)"),src.indexOf("let followHeight")),ctx);
ctx.stick=V(1,0,0);
for(const mode of ["wind","cut","guard","lower"]){
 ctx.f.blade={mode};const start=ctx.pos.x;
 ctx.walk(.04);
 assert(ctx.pos.x>start&&ctx.facing===0);
}
console.log("Continuous strafing through windup, release and guard passed");
clock+=3000;ctx.stick=V();press();
assert.equal(ctx.f.blade.mode,"wind");
ctx.activity.blade("Defend",12,{style:{}});
assert(ctx.f.blade.mode==="guard"&&ctx.f.blade.auto);
ctx.stick=V(0,0,1);ctx.swordFrame(clock+=100);
assert(!ctx.f.blade.auto&&ctx.f.blade.side===0);
release();assert.equal(ctx.f.blade.mode,"lower");
press("Defend");assert.equal(ctx.f.blade.mode,"guard");
console.log("Wind cancellation, automatic guard and manual correction passed");
release();press();assert.equal(ctx.f.blade.mode,"wind");
clock+=60;release();press("Defend");
clock+=410;ctx.swordFrame(clock);assert.equal(ctx.f.blade.mode,"guard");
release();press();release();release(false);
clock+=280;ctx.swordFrame(clock);assert.equal(ctx.f.blade.mode,"cut");
clock+=2000;ctx.swordFrame(clock);
Object.assign(ctx,{$:()=>({hidden:true,style:{}}),dist:-100});
ctx.stick=V(0,0,1);ctx.stick.sprint=.5;
for(let i=0;i<20;i++)ctx.walk(1/60);
assert.equal(ctx.f.sprint,.5);
const jogStart=ctx.pos.z;
for(let i=0;i<60;i++)ctx.walk(1/60);
assert(Math.abs(ctx.pos.z-jogStart-3.425)<.001);
ctx.stick.sprint=1;
for(let i=0;i<30;i++)ctx.walk(1/60);
assert.equal(ctx.f.sprint,1);
const z=ctx.pos.z;
for(let i=0;i<60;i++)ctx.walk(1/60);
assert(Math.abs(ctx.pos.z-z-4.6)<.001);
ctx.stick.sprint=0;
for(let i=0;i<21;i++)ctx.walk(1/60);
assert.equal(ctx.f.sprint,0);
console.log("Alternating attack and guard, capture loss and sprint speed passed");
clock+=2000;
ctx.stick=V(-1,0,0);press();clock+=180;press("Defend");
ctx.stick=V(1,0,0);press();clock+=90;release();
assert.equal(ctx.f.blade.quick,true);
clock+=2000;
ctx.separate(clock,false,{perfect:true,force:.9,time:clock},true);
press();clock+=100;release();
assert.equal(ctx.f.blade.quick,true);
clock+=2000;
ctx.f.sprint=ctx.f.advance=1;
press();clock+=1350;release();
assert(!ctx.f.blade.quick);
const miss=ctx.f.blade;
clock+=1370;press();assert.equal(ctx.f.blade,miss);
clock+=220;ctx.swordFrame(clock);assert.equal(ctx.f.blade.mode,"wind");
clock+=1350;release();
ctx.f.bind={at:ctx.f.blade.at};
clock+=360;ctx.swordFrame(clock);
clock+=1000;press();assert.equal(ctx.f.blade.mode,"wind");
console.log("Feint, riposte, running miss and connected recovery passed");
release(false);clock+=2500;ctx.swordFrame(clock);
ctx.f.sprint=1;ctx.stick=V(0,0,-1);ctx.stick.sprint=1;
const backZ=ctx.pos.z;
for(let i=0;i<60;i++)ctx.walk(1/60);
assert(Math.abs(ctx.pos.z-backZ+2.25)<.001&&ctx.f.sprint===0);
ctx.mounted="Ash";ctx.stick=V(0,0,1);ctx.held=()=>null;
for(const [pace,speed] of [[0,2.85],[.5,5.15],[1,8.3],[1,5.15]]){
 if(pace===1&&speed===5.15)ctx.held=()=>({sku:"sword"});
 ctx.stick.sprint=pace;
 for(let i=0;i<60;i++)ctx.walk(1/60);
 const z=ctx.pos.z;
 for(let i=0;i<60;i++)ctx.walk(1/60);
 assert(Math.abs(ctx.pos.z-z-speed)<.001,ctx.pos.z-z);
}
console.log("Backstep cap, three horse speeds and one-handed limit passed");
ctx.mounted=null;
const jump={classList:{add(){},remove(){}},style:{setProperty(){}}};
Object.assign(ctx,{jumpPhase:(await import("../actors.js")).jumpPhase,grid:new Map(),key:()=>0,
 $:id=>id==="jump"?jump:{hidden:true,style:{}},audio:{cue(){},VillageFootstep(){}}});
runInNewContext(src.slice(src.indexOf("const jumpButton="),src.indexOf("function walk(dt)")),ctx);
for(const [time,peak,move] of [[45,.18,"Attack"],[800,.74,"Defend"]]){
 ctx.startJump(7);press(move);clock+=time;ctx.endJump(7,true);
 assert(Math.abs(ctx.f.jump.peak-peak)<.001);
 ctx.updateJump(clock+=200);
 assert(ctx.f.jumpState.height>0);
 const start=ctx.pos.z;ctx.walk(.03);assert(ctx.pos.z>start);
 ctx.startJump(8);assert(ctx.f.jump.release);
 release();assert.equal(ctx.f.blade.mode,move==="Attack"?"cut":"lower");
 ctx.updateJump(clock+=2000);assert(!ctx.f.jump);ctx.swordFrame(clock);
}
ctx.startJump(10);ctx.endJump(10,false);assert(!ctx.f.jump);
console.log("Tap and held jumps during movement, attack, guard and cancellation passed");
ctx.grid.set(0,[{p:V(0,.25,0),h:V(1,.25,1)}]);
Object.assign(ctx,{hits:()=>true,T:{...ctx.T,towerBase:()=>false,waterContact:()=>null,indoorHeight:()=>0,doorBlocks:()=>false},
 bounds:()=>true,horses:[],blockedByPerson:()=>false});
runInNewContext(src.slice(src.indexOf("function chestCollision("),src.indexOf("activity.canPlaceChest="))+src.slice(src.indexOf("function free(p,"),src.indexOf("activity.leadPos=()")),ctx);
ctx.f.jumpState={height:.18};
assert(!ctx.free(ctx.pos.clone(),true));
ctx.f.jumpState={height:.65,air:.98};
assert(ctx.free(ctx.pos.clone(),true));
ctx.jumpSupport(.016);assert.equal(ctx.f.support,.5);
ctx.f.jumpState=null;ctx.jumpSupport(.016);assert.equal(ctx.f.support,.5);
ctx.grid.clear();ctx.jumpSupport(.2);assert.equal(ctx.f.support,0);
console.log("Low obstacle clearance and landing passed");
for(const hit of [false,true]){
 clock+=2000;
 ctx.stagger(clock,900,hit,.8,1);
 ctx.stick=V(1,0,0);
 const start=ctx.pos.clone();
 ctx.walk(.04);
 assert(ctx.pos.x>start.x);
 ctx.stick=V(0,0,-1);ctx.walk(.04);
 assert(ctx.pos.z<start.z);
 ctx.startJump(14);clock+=80;ctx.endJump(14,true);
 ctx.updateJump(clock+=200);assert(ctx.f.jumpState.height>0);
 press();assert.equal(ctx.f.blade.mode,"stun");
 press("Defend");clock+=619;ctx.swordFrame(clock);
 assert.equal(ctx.f.blade.mode,"stun");
 ctx.swordFrame(++clock);assert.equal(ctx.f.blade.mode,"guard");
 release();ctx.updateJump(clock+=1100);
}
console.log("Stagger permits strafing, retreat and jumping while both sword actions stay locked passed");
const {sweep}=await import("../actors.js");
let clashes=0;
Object.assign(ctx,{sweep,clash:()=>clashes++,inWard:()=>true,obstructed:()=>false});
ctx.audio.swordImpact=()=>{};
ctx.world.online=true;ctx.pos=V();ctx.facing=0;
ctx.f.blade={mode:"cut",side:0,power:1,at:clock};
const opponent={x:0,z:1.5,yaw:Math.PI,item:{sku:"sword"},blade:{mode:"cut",side:1,power:.91,at:clock+20}};
const peer={samples:[opponent],f:{root:{position:V(0,0,1.5)}},last:performance.now()};
ctx.world.peers.set("foe",peer);
runInNewContext("readyAt=world.now()+1350",ctx);
for(let i=0;i<30;i++)ctx.swordFrame(clock+=17);
assert.equal(clashes,1);
assert.equal(ctx.f.bind.result,"lock");
assert.equal(peer.f.bind.at,opponent.blade.at);
assert(ctx.f.engaged);
console.log("Paired multiplayer swings bind once without damage passed");
ctx.f.blade=null;ctx.f.sprint=1;ctx.f.stride=1;
ctx.stick=V(0,0,1);ctx.stick.sprint=1;
for(const phase of [0,Math.PI]){
 ctx.f.phase=phase+Math.PI;
 ctx.startJump(20);clock+=400;
 ctx.walk(1/60);ctx.f.phase=phase;
 ctx.endJump(20,true);
 assert(ctx.f.jump.run>.99);
 assert.equal(ctx.f.jump.lead,phase===0?1:-1);
 ctx.updateJump(clock+=1500);
}
ctx.stick=V();ctx.walk(.016);ctx.startJump(21);clock+=75;ctx.endJump(21,true);
assert.equal(ctx.f.jump.run,0);
console.log("Jump samples movement and support leg at release passed");
ctx.world.peers.clear();ctx.world.online=false;
clock+=3000;ctx.swordFrame(clock);ctx.stick=V(1,0,0);press();
ctx.stick=V();ctx.swordFrame(clock+=120);release();
assert.equal(ctx.f.blade.side,3);
clock+=400;press();release();ctx.stick=V(1,0,0);ctx.swordFrame(clock+=320);
assert.equal(ctx.f.blade.side,3);
clock+=2000;ctx.swordFrame(clock);
ctx.stick=V();press();ctx.stick=V(0,0,1);release();
assert.equal(ctx.f.blade.side,0);
console.log("Neutral thrust, buffered release direction and descending cut passed");

// Exercise the real walk() at all nourishment levels, preserving the earlier
// fully nourished movement and input tests above.
let factor=1,spent=0;
Object.assign(ctx,{physical:()=>factor,spendEffort:a=>{spent+=a},EFFORT:(await import("../nourishment.js")).EFFORT,
  waterSpeed,footSpeed,movementEffort,held:()=>null,mounted:null,seat:null,reading:false,passage:false,
  sleeping:false,landing:null,activity:{...ctx.activity,swimming:false,water:null,tutor:null,down:false},
  stick:V(0,0,1),keys:{},pos:V(),facing:0,yaw:0,free:()=>true,updateWater:()=>null,draw(){},choose(){}});
ctx.f.blade=null;ctx.f.jumpState=null;ctx.f.rebound=null;ctx.f.sprint=0;ctx.f.casting=false;
for(const p of [.9,.925,.95,.975,1]){
 factor=p;ctx.activity.water=null;ctx.activity.swimming=false;
 for(const [pace,speed] of [[0,2.25],[.5,3.425],[1,4.6*p]]){
  ctx.stick.sprint=pace;ctx.f.sprint=pace;const begin=ctx.pos.z;
  for(let i=0;i<60;i++)ctx.walk(1/60);
  assert(Math.abs(ctx.pos.z-begin-speed)<.001,JSON.stringify([p,pace,ctx.pos.z-begin,speed]));
 }
 ctx.activity.water={depth:2,swim:1};ctx.activity.swimming=true;
 const begin=ctx.pos.z;ctx.f.sprint=0;
 for(let i=0;i<60;i++)ctx.walk(1/60);
 assert(Math.abs(ctx.pos.z-begin-waterSpeed(ctx.activity.water,p,true))<.001);
}
ctx.stick=V();const beforeSpend=spent;for(let i=0;i<60;i++)ctx.walk(1/60);assert.equal(spent,beforeSpend);
ctx.activity.swimming=false;ctx.activity.water=null;ctx.stick=V(0,0,1);ctx.stick.sprint=.5;ctx.f.sprint=.5;
for(let i=0;i<60;i++)ctx.walk(1/60);assert.equal(spent,beforeSpend);
console.log("Actual walk/swim integrator at all five nourishment levels, no drain while idle or jogging passed");
