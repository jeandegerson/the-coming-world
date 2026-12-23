import {R,T,L} from "../tools/scene.mjs";
import {traveler,hold,workForge,bladeContact,bladeDuration} from "../actors.js";
import assert from "node:assert/strict";
const npc=T.forge(),player=traveler("ccbb0012");
R.bake();
assert(npc.root.getChildMeshes().length);
assert(R.targets.some(o=>o.action.coffer==="forge"));
T.Time.deltaTime=.025;
for(const sku of ["axe","log","axe","sword"]){
 player.chopping=sku==="axe"?0:null;
 for(let k=0;k<150;k++){
  if(sku==="sword")player.blade={mode:["wind","cut","guard","lower","stun"][Math.floor(k/30)],at:Math.floor(k/30)*750,power:.8,length:750};
  T.Animate(player,0);
  hold(player,{id:sku,sku,remaining:1},null,k*25,false);
  if(sku==="axe")for(const boot of player.boots){
    const p=boot.computeWorldMatrix(true).getTranslation();
    assert(Math.abs(p.y-.072)<.0001&&Math.abs(p.z)<.0001,"ankle "+p);
  }
  assert(!player.failedAction&&player.prop);
  assert(player.prop.computeWorldMatrix(true).asArray().every(Number.isFinite));
 }
}
for(let ms=0;ms<30000;ms+=40){workForge(npc,ms,R.V(12,0,42));assert(npc.hammer.computeWorldMatrix(true).asArray().every(Number.isFinite))}
const b=R.solids.find(b=>b.tree&&b.name==="Ash trunk");
const key=R.treeKey(b.p);
const trees=BABYLON.EngineStore.LastCreatedScene.meshes.filter(m=>m.name==="Ash trunk");
const treeVertices=trees.map(m=>Array.from(m.getVerticesData("position")));
R.syncForest({[key]:[100,1]},T.floorHeight);
for(let i=0;i<90;i++)R.fallTrees(100+i*20);
assert(trees.some((m,i)=>Array.from(m.getVerticesData("position")).some((v,j)=>v!==treeVertices[i][j])),"tree visually fell");
R.syncForest({},T.floorHeight);
for(let i=0;i<trees.length;i++)assert(Array.from(trees[i].getVerticesData("position")).every((v,j)=>Math.abs(v-treeVertices[i][j])<.0001),"regrowth restores exact original artwork within GPU precision");
R.syncForest({[key]:[2000,1]},T.floorHeight);R.fallTrees(4000);
R.syncForest({},T.floorHeight);
for(let i=0;i<trees.length;i++)assert(Array.from(trees[i].getVerticesData("position")).every((v,j)=>Math.abs(v-treeVertices[i][j])<.0001),"already-felled load can regrow");
console.log("Forge, axe swings, carrying, tree fall and exact mesh regrowth passed",key);
const {world}=await import("../network.js"),{activity}=await import("../outdoors.js"),{ui,choose,held}=await import("../ui.js");
const elements={};
function el(){return {hidden:true,dataset:{},style:{},children:[],addEventListener(){},setAttribute(){},querySelector:el,replaceChildren(){this.children=[]},append(c){this.children.push(c)},insertAdjacentHTML(){},set innerHTML(value){this.children=[];this.heading=value}}}
globalThis.document={getElementById:id=>elements[id]??=el(),createElement:el};
const controls=()=>elements.actions.children.flatMap(row=>row.children).filter(b=>b.className!=="actionSubject");
const subjects=()=>elements.actions.children.map(row=>row.children.find(b=>b.className==="actionSubject")?.textContent);
const timer=globalThis.setInterval;globalThis.setInterval=()=>{};
ui({currentSeat:()=>null});
globalThis.setInterval=timer;
activity.atShop=()=>true;
for(const sku of ["fish","meat"]){
 world.state={stock:[],floor:[],bag:[{sku,id:"test-"+sku,remaining:1}],hand:"test-"+sku};
 choose({fire:0});
 assert.equal(controls()[0].textContent,"Cook "+sku);
}
world.state.hand=null;
choose({fire:0,food:"cookedFish",seconds:6,id:"meal"});
assert.equal(controls()[0].textContent,"Cooking fish · 6 s");
choose({fire:0,food:"cookedFish",seconds:0,id:"meal"});
assert.equal(controls()[0].textContent,"Pick up cooked fish");
const cards=()=>elements.items.children[1].children.flatMap(section=>section.children[1].children);
const confirmTrade=()=>elements.items.children[2].children[1];
world.state={offers:[[60,"axe",10,5,12],[60,"sword",20,10,12],[1,"map",5,null,40],[2,"bread",2,null,null],[17,"fish",5,3,8]],stock:["bread-0"],bag:[{id:"gold",sku:"gold",count:20}]};
for(const [person,expected] of [[60,"Axe · 10 gold"],[1,"World map · 5 gold"],[2,"Bread · 2 gold"]]){
 choose({person});
 controls().find(b=>b.textContent==="Trade").onclick();
 const first=cards()[0];
 assert.equal(first.children[0].textContent+" · "+first.children[2].textContent,expected);
 assert(confirmTrade().hidden);
 first.onclick();assert(!confirmTrade().hidden&&confirmTrade().textContent==="Buy");
}
world.state.bag.push({sku:"log",id:"L"});world.state.hand="L";
choose({coffer:"forge"});
assert(held().sku==="log"&&elements.actions.children[0].children.some(b=>b.textContent==="Store log"));
console.log("Merchant and chest controls passed");

{
const a={x:0,z:0,yaw:0},b={x:0,z:1.5,yaw:Math.PI};
assert.equal(bladeContact(a,b,null,500),"hit");
assert.equal(bladeContact(a,b,{mode:"guard",at:400},500),"parry");
assert.equal(bladeContact(a,b,{mode:"guard",at:10},500),"block");
assert(!bladeContact(a,{...b,z:-1},null,500));
assert(bladeDuration(1)>bladeDuration(0));
world.state.bag.push({sku:"fish",id:"F"});world.state.hand=null;choose({person:17});controls().find(b=>b.textContent==="Trade").onclick();
assert(cards().some(b=>b.disabled&&b.children[0].textContent==="Log"));
cards().find(b=>b.children[2].textContent==="3 gold").onclick();
assert.equal(confirmTrade().textContent,"Sell");
choose({person:60});controls().find(b=>b.textContent==="Trade").onclick();
assert(cards().some(b=>b.children[0].textContent==="Sword"&&b.children[2].textContent==="20 gold"));
world.state.bag.push({id:"S",sku:"sword"});world.state.hand="S";choose(null);
for(const name of ["Attack","Defend"])assert(controls().some(b=>b.textContent===name));
console.log("Planted boots, guard timing, sword actions and merchants passed");
}
choose({horse:"Ash"});
const rows=()=>elements.actions.children.map(row=>row.children.filter(b=>b.className!=="actionSubject").map(b=>b.textContent));
assert.deepEqual(rows(),[["Mount","Lead horse"],["Attack","Defend","Stow","Drop"]]);
assert.deepEqual(subjects(),["Ash:","Sword:"]);
world.state.mount="Ash";choose(null);
assert.deepEqual(rows(),[["Dismount"],["Attack","Defend","Stow"]]);
assert.deepEqual(subjects(),["Ash:","Sword:"]);
player.inSaddle=true;
for(const mode of ["cut","guard"]){
  T.Animate(player,0);T.PoseSeated(player,1.52);
  const reins=player.leftArm.rotation.clone();
  player.blade={mode,power:.8,at:0};
  hold(player,{id:"S",sku:"sword"},null,190,false);
  assert(player.leftArm.rotation.equals(reins)&&!player.leftArm.rotationQuaternion&&!player.failedAction);
}
console.log("Mounted action groups and free rein hand passed");
for(const side of [-1,0,1,2])for(const block of [-1,0,1,2]){
 const result=bladeContact({x:0,z:0,yaw:0},{x:0,z:1.4,yaw:Math.PI},{mode:"guard",side:block,at:50},200,side);
 assert.equal(result,block===(Math.abs(side)===1?-side:side)?"parry":"partial");
}
console.log("All sixteen directional exchanges passed");
player.inSaddle=false;
for(const step of [1/60,1/30]){
 T.Time.deltaTime=step;
 for(const side of [-1,1,2,0])for(let k=0;k<20;k++){
  const old=player.swordPose;
  T.Animate(player,0);
  player.blade={mode:"guard",side,at:0};
  hold(player,{id:"S",sku:"sword"},null,500+k*1000*step,false);
  const next=player.swordPose;
  assert(!player.failedAction&&next!==old);
  assert(BABYLON.Vector3.Distance(next.grip,old.grip)<=step*4.31);
  assert(2*Math.acos(Math.min(1,Math.abs(BABYLON.Quaternion.Dot(next.angle,old.angle))))<=step*13.1);
 }
}
console.log("Guard transition speed checks passed at 30 and 60 fps");
const {retreatYaw,backstep}=await import("../actors.js");
const origin={x:0,y:0,z:0};
const foe=(x,z)=>({samples:[{item:{sku:"sword"}}],last:500,f:{root:{position:{x,y:0,z}}}});
assert.equal(retreatYaw(0,origin,[foe(0,-1),foe(1,2)],600),Math.atan2(1,2));
assert.equal(retreatYaw(0,origin,[foe(1,2)],3000),0);
assert(backstep(origin,{x:1,z:-1},0));
assert(!backstep(origin,{x:0,z:1},0));
const phase=player.phase;
T.Animate(player,1,true);
assert(player.phase<phase);
for(const side of [0,1,-1,2]){
 player.blade={mode:"wind",side,at:0};
 let prior;
 for(let ms=0;ms<=1350;ms+=25){
  T.Animate(player,0);
  hold(player,{id:"S",sku:"sword"},null,ms,false);
  if([400,800,1350].includes(ms)){
   const pose=player.swordPose;
   if(prior){
    assert(pose.grip.z<prior.grip.z-.04);
    assert(pose.knees>prior.knees);
    assert(Math.abs(BABYLON.Quaternion.Dot(prior.angle,pose.angle))<.999);
   }
   prior=pose;
  }
 }
}
console.log("Retreat, reverse gait and four directional charge poses passed");
let challenged=false;
world.state.mount=null;
activity.practice=practice=>challenged=practice?"lesson":"duel";
world.state.bag.push({sku:"sword",id:"ward-test"});world.state.hand="ward-test";
choose({practice:true});
elements.actions.children[0].children.find(b=>b.textContent==="Duel").onclick();
assert.equal(challenged,"duel");
elements.actions.children[0].children.find(b=>b.textContent==="Practise").onclick();
assert.equal(challenged,"lesson");
console.log("Duel control with sword equipped passed");
const {speech,bubbles}=await import("../ui.js");
const {lessons}=await import("../fencing.js");
const savedTimer=globalThis.setTimeout;
globalThis.setTimeout=()=>0;
speech("sword-master",lessons.opening,1.4);
globalThis.setTimeout=savedTimer;
assert.equal(elements.lines.children.at(-1).textContent,lessons.opening);
assert.equal(bubbles.get("sword-master").textContent,lessons.opening);
console.log("Master uses the nearby log and speech bubble passed");
