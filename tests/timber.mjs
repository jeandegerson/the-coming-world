import {R,T,L} from "../tools/scene.mjs";
import {traveler,hold,workForge} from "../actors.js";
import assert from "node:assert/strict";
const npc=T.forge(),player=traveler("ccbb0012");
R.bake();
assert(npc.root.getChildMeshes().length);
assert(R.targets.some(o=>o.action.coffer==="forge"));
T.Time.deltaTime=.025;
for(const sku of ["axe","log","axe"]){
 player.chopping=sku==="axe"?0:null;
 for(let k=0;k<150;k++){
  T.Animate(player,0);
  hold(player,{id:sku,sku,remaining:1},null,k*25,false);
  assert(!player.failedAction&&player.prop);
  assert(player.prop.computeWorldMatrix(true).asArray().every(Number.isFinite));
 }
}
for(let ms=0;ms<30000;ms+=40){workForge(npc,ms,R.V(12,0,42));assert(npc.hammer.computeWorldMatrix(true).asArray().every(Number.isFinite))}
const b=R.solids.find(b=>b.tree&&b.name==="Ash trunk");
const key=R.treeKey(b.p);
R.syncForest({[key]:[100,1]},T.floorHeight);
for(let i=0;i<90;i++)R.fallTrees(100+i*20);
console.log("Forge, axe swings, carrying and tree fall passed",key);
const {world}=await import("../network.js"),{activity}=await import("../outdoors.js"),{ui,choose,held}=await import("../ui.js");
const elements={};
function el(){return {hidden:true,style:{},children:[],addEventListener(){},setAttribute(){},querySelector:el,replaceChildren(){this.children=[]},append(c){this.children.push(c)},insertAdjacentHTML(){},set innerHTML(value){this.children=[];this.heading=value}}}
globalThis.document={getElementById:id=>elements[id]??=el(),createElement:el};
const timer=globalThis.setInterval;globalThis.setInterval=()=>{};
ui({currentSeat:()=>null});
globalThis.setInterval=timer;
activity.atShop=()=>true;
world.state={stock:["bread-0"],bag:[{id:"gold",sku:"gold",count:20}]};
for(const [person,expected] of [[60,"Axe · 10 gold"],[1,"World map · 5 gold"],[2,"Bread · 2 gold"]]){
 choose({person});
 elements.actions.children.find(b=>b.textContent==="Trade").onclick();
 assert(elements.items.children[0].textContent.startsWith(expected));
}
world.state.bag.push({sku:"log",id:"L"});world.state.hand="L";
choose({coffer:"forge"});
assert(held().sku==="log"&&elements.actions.children.some(b=>b.textContent==="Store log"));
console.log("Merchant and chest controls passed");
