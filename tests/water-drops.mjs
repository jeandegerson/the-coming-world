import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {R,T} from "../tools/scene.mjs";
import {propertyByDoor} from "../housing-spec.js";
import {prop,portion} from "../actors.js";
import {resourceDistance,distantResource} from "../gather.js";
import {MILL,inBakery,ovenSlot,ovenStage} from "../mill.js";
const V=R.V,src=readFileSync("main.js","utf8"),drops=new Map();
const z=55.6778,cx=T.RiverCenter(z);
const rod={id:"dropped-rod",sku:"rod",x:31.8786,z,remaining:40000,dropped:10};
assert(T.InRiver(rod),"exact reported coordinates reproduce the old filter");
const floor=[rod,{...rod,id:"wet-rod",x:cx},{...rod,id:"wet-gold",sku:"gold",x:cx+.6},
 {...rod,id:"wet-log",sku:"log",x:cx-1},{...rod,id:"dry-rod",x:37},
 {...rod,id:"bridge-rod",x:T.RiverCenter(36.6),z:36.6},
 {...rod,id:"lake-rod",x:113,z:149}];
const wild=[{...rod,id:"wild-stone",sku:"stone",x:cx}];
const context={brighten:R.brighten,targets:R.targets,innerWidth:844,innerHeight:390,propertyByDoor,lockableChest:sku=>["smallChest","largeChest"].includes(sku),housingSingleton:sku=>["houseKey","keyRing","smallChest","largeChest"].includes(sku),MILL,inBakery,ovenSlot,ovenStage,T,V,prop,portion,performance,resourceDistance,distantResource,drops,pos:V(rod.x+1,0,z),
 world:{now:()=>2000,state:{},preview:true},Camp:{camps:new Map()},makeResourceBatches:()=>({sync(){}}),
 activity:{},stair:false,sleeping:false,passage:false,mounted:false,boat:{},cutting:false,shearJob:null,yaw:0,pitch:0,
 project:p=>({x:p.x*100,y:p.z*100,z:.5}),obstructed:()=>false,focusAction:a=>context.selected=a,
 f:{},reading:false,$:()=>({hidden:true}),document:{}};
runInNewContext(src.slice(src.indexOf("function stackLogs"),src.indexOf("const grid ="))+
 src.slice(src.indexOf("let litTarget=null"),src.indexOf("function obstructed")),context);
context.refreshDrops({floor,wild});R.bake();
assert.equal(drops.size,floor.length,"every persistent object stays visible");
assert(!drops.has("wild-stone"),"do not reintroduce submerged random gathering");
const actual=drops.get(rod.id);
assert(Math.abs(actual.position.y-(T.waterContact(rod.x,z).bed+.087))<.001);
assert(actual.getChildMeshes().length>0);
assert.equal(drops.get("bridge-rod").metadata.waterDrop,false);
assert(drops.get("lake-rod").metadata.waterDrop);
for(const id of ["wet-rod","wet-gold","wet-log"]) {
 const m=drops.get(id);assert(m.metadata.waterDrop);
 assert(m.position.y>=T.waterLevel(z)&&m.position.y<T.waterLevel(z)+.2);
}
context.pick(rod.x*100,(z+2.4)*100);
assert.equal(context.selected.id,rod.id,"tap the actual long shaft, not only its root");
context.activity.swimming=true;context.pos=V(cx,T.waterLevel(z)-.96,z);
context.pick(cx*100,(z+2)*100);
assert.equal(context.selected.id,"wet-rod");
context.updateFocus(1000);assert.equal(context.selected.id,"wet-rod");
const moved={...rod,x:cx+.2};
context.refreshDrops({floor:floor.map(o=>o.id===rod.id?moved:o),wild});
assert.equal(drops.get(rod.id).position.x,moved.x,"shared item moved between snapshots");
assert(drops.get(rod.id).metadata.waterDrop);
context.refreshDrops({floor:floor.filter(o=>o.id!=="wet-rod").map(o=>o.id===rod.id?moved:o),wild});
assert(!drops.has("wet-rod"));context.updateFocus(1100);assert.equal(context.selected,null);
// The same submerged drop can be focused by looking, without a tap.
context.pos=V(cx+.2,T.waterLevel(z)-.96,z-1);
context.project=p=>({x:422+100*(p.x-(cx+.2)),y:195+100*(p.z-z),z:.5});
context.updateFocus(1200);assert.equal(context.selected.id,rod.id);
context.yaw=Math.PI;context.updateFocus(1300);assert.equal(context.selected,null);
context.yaw=0;context.project=p=>({x:p.x*100,y:p.z*100,z:.5});
console.log("Reported rod coordinates, visible wet drops, bridge height, shaft selection, swimmer gaze and tap retrieval passed");

const pile=Array.from({length:17},(_,j)=>({...rod,id:"coin-"+String(j).padStart(2,"0"),sku:"gold",x:42,z:56}));
const stones=Array.from({length:4},(_,j)=>({...rod,id:"stone-"+j,sku:"stone",x:43,z:56}));
const loft={...pile[0],id:"loft-coin",loft:true};
context.refreshDrops({floor:[...pile,...stones,loft],wild:[]});R.bake();
assert.equal(drops.size,12+4+1);
assert.equal(drops.get("coin-00").metadata.pile,17);assert.equal(drops.get("loft-coin").metadata.pile,1);
const coinMeshes=[...drops.values()].filter(o=>o.metadata.sku==="gold"&&!o.metadata.loft).flatMap(o=>o.getChildMeshes());
const loftMesh=drops.get("loft-coin").getChildMeshes()[0],loftBefore=Array.from(loftMesh.getVerticesData("color"),Math.fround);
const pigments=coinMeshes.map(m=>Array.from(m.getVerticesData("color"),Math.fround));
context.highlightTarget(drops.get("coin-00").metadata);
for(const [j,m] of coinMeshes.entries())m.getVerticesData("color").forEach((v,i)=>assert(Math.abs(v-pigments[j][i]*(i%4===3?1:1.3))<.000002));
assert.deepEqual(Array.from(loftMesh.getVerticesData("color"),Math.fround),loftBefore);
context.highlightTarget(null);
for(const [j,m] of coinMeshes.entries())assert.deepEqual(Array.from(m.getVerticesData("color"),Math.fround),pigments[j]);
assert.equal(new Set([...drops.values()].filter(o=>o.metadata.sku==="stone").map(o=>o.position.toString())).size,4);
context.refreshDrops({floor:[pile[0],stones[0],loft],wild:[]});
assert.equal(drops.get("coin-00").metadata.pile,1);assert.equal(drops.get("coin-00").position.x,42);
console.log("Capped visible gold and stone piles preserve full counts; shrink after pickup, separate lofts");

// A bake is a real persistent floor object, rendered at oven-deck height.
context.activity.swimming=false;context.pos=V(13.7,0,30.38);
let now=1000;context.world.now=()=>now;
const loaves=[{id:"a",sku:"bread",hearth:-1,ready:16000,remaining:40000,x:15.22,z:30.17},{id:"b",sku:"bread",hearth:-2,ready:16000,remaining:40000,x:15.22,z:30.59}];
context.refreshDrops({floor:loaves});R.bake();
assert.equal(drops.get("a").ovenStage,0);assert.equal(drops.get("a").name,"dough");assert(drops.get("a").position.y>.85);
context.pick(1522,3017);assert.equal(context.selected.id,"a");assert(context.selected.ovenBread);
now=9000;context.refreshDrops({floor:loaves});assert.equal(drops.get("a").ovenStage,1);
now=16000;context.refreshDrops({floor:loaves});assert.equal(drops.get("a").ovenStage,2);assert.equal(drops.get("a").name,"bread");
context.refreshDrops({floor:[loaves[1]]});assert(!drops.has("a"));assert(drops.has("b"));
console.log("Visible oven dough, risen dough, finished bread and individual pickup snapshots passed");

const identityDrops=[{id:"key-a",sku:"houseKey",x:42,z:56,remaining:1},{id:"key-b",sku:"houseKey",x:42,z:56,remaining:1},{id:"ring",sku:"keyRing",x:42,z:56,remaining:1}];
context.refreshDrops({floor:identityDrops,wild:[],housing:{rings:{ring:[{id:"k"}]}}});R.bake();
assert.equal(drops.size,3);assert.equal(drops.get("ring").metadata.keyCount,1);
assert(!drops.get("key-a").metadata.pile&&!drops.get("key-b").metadata.pile,"distinct physical keys never pile as one sku");
console.log("Keys and rings retain separate floor identities and attached-count geometry");
