import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {R,T} from "../tools/scene.mjs";
import {prop,portion} from "../actors.js";
import {resourceDistance,distantResource} from "../gather.js";
const V=R.V,src=readFileSync("main.js","utf8"),drops=new Map();
const z=55.6778,cx=T.RiverCenter(z);
const rod={id:"dropped-rod",sku:"rod",x:31.8786,z,remaining:40000,dropped:10};
assert(T.InRiver(rod),"exact reported coordinates reproduce the old filter");
const floor=[rod,{...rod,id:"wet-rod",x:cx},{...rod,id:"wet-gold",sku:"gold",x:cx+.6},
 {...rod,id:"wet-log",sku:"log",x:cx-1},{...rod,id:"dry-rod",x:37},
 {...rod,id:"bridge-rod",x:T.RiverCenter(36.6),z:36.6},
 {...rod,id:"lake-rod",x:113,z:149}];
const wild=[{...rod,id:"wild-stone",sku:"stone",x:cx}];
const context={T,V,prop,portion,performance,resourceDistance,distantResource,drops,pos:V(rod.x+1,0,z),
 world:{now:()=>2000,state:{},preview:true},Camp:{camps:new Map()},makeResourceBatches:()=>({sync(){}}),
 activity:{},stair:false,sleeping:false,passage:false,mounted:false,boat:{},cutting:false,yaw:0,pitch:0,
 project:p=>({x:p.x*100,y:p.z*100,z:.5}),obstructed:()=>false,focusAction:a=>context.selected=a,
 f:{},reading:false,$:()=>({hidden:true}),document:{}};
runInNewContext(src.slice(src.indexOf("function stackLogs"),src.indexOf("const grid ="))+
 src.slice(src.indexOf("let tapped=null"),src.indexOf("function obstructed")),context);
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
context.refreshDrops({floor:floor.filter(o=>o.id!=="wet-rod"),wild});
assert(!drops.has("wet-rod"));context.updateFocus(1100);assert.equal(context.selected,null);
console.log("Reported rod coordinates, visible wet drops, bridge height, shaft selection and swimmer retrieval passed");
