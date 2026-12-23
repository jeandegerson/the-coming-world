import assert from "node:assert/strict";
import {R,T} from "../tools/scene.mjs";
import {populateAnimals,animals,updateAnimals,applyFleece} from "../animals.js";
import {woolGrowth,occupied,canShear,sheepClock,sheepPosition,SHEAR_MS,REGROW_MS} from "../shearing.js";
import {prop,hold,portion} from "../actors.js";
import {portraits} from "../portraits.js";
const B=BABYLON;
populateAnimals();
const sheep=animals.filter(a=>a.kind==="sheep"),expected=[11,12,13,14,15,16,17,25,26,32,33,41,46];
assert.deepEqual(sheep.map(a=>a.id),expected);
const now=1800000000000;
for(const a of sheep){
 const original=a.root.scaling.asArray(),head=a.head.position.asArray(),legs=a.legs.map(l=>l.hip.position.asArray());
 applyFleece(a,null,now);
 assert.deepEqual(a.fleece.scaling.asArray(),[1,1,1]);assert(a.tufts.isEnabled(false));
 applyFleece(a,{shorn:now},now);
 assert(a.fleece.scaling.x<.75&&!a.tufts.isEnabled(false));
 assert(a.legFleece.every(l=>l.scaling.x<.8&&l.scaling.y===1));
 assert.deepEqual(a.root.scaling.asArray(),original);assert.deepEqual(a.head.position.asArray(),head);assert.deepEqual(a.legs.map(l=>l.hip.position.asArray()),legs);
 applyFleece(a,{shorn:now},now+REGROW_MS/2);
 assert(a.fleece.scaling.x>.75&&a.fleece.scaling.x<.95);
 applyFleece(a,{shorn:now},now+REGROW_MS);
 assert.deepEqual(a.fleece.scaling.asArray(),[1,1,1]);
 assert(!canShear(a,{shorn:now},now+REGROW_MS-1));assert(canShear(a,{shorn:now},now+REGROW_MS));
}
const a=sheep[0],lease={holder:"a",start:now,frozen:now,end:now+SHEAR_MS+6000,shorn:0};
assert(occupied(lease,now));assert(!canShear(a,lease,now));assert(!canShear(animals.find(a=>a.kind==="goat"),null,now));
const frozen=sheepPosition(a,now);
for(let i=0;i<10;i++){
 const t=now+i*1000;const p=sheepPosition(a,sheepClock(lease,t));
 assert.deepEqual(p,frozen);updateAnimals(t,.04,R.V(p.x,T.floorHeight(p.x,p.z),p.z),()=>{},0,[],[],null,null,{[a.id]:lease});
 assert(Math.hypot(a.root.position.x-frozen.x,a.root.position.z-frozen.z)<.001);
}
const ended={...lease,holder:null,end:now+SHEAR_MS,shorn:now+SHEAR_MS};
assert.equal(sheepClock(ended,ended.end),now);assert.equal(sheepClock(ended,ended.end+14000),ended.end+14000);
const point=sheepPosition(a,ended.end+14000);
updateAnimals(ended.end+14000,.04,R.V(point.x,0,point.z),()=>{},0,[],[],null,null,{[a.id]:ended});
assert(Math.hypot(a.root.position.x-point.x,a.root.position.z-point.z)<.001);
assert(a.growth<.02);
assert.equal(woolGrowth({shorn:now},now+REGROW_MS/2),.5);
const f=T.CreateFigure("Shearer",T.sage,12);R.bake();
for(const sku of ["shears","wool"]){
 assert(portraits[sku]?.startsWith("data:image/png;base64,"));
 const item={sku,id:sku,remaining:1};assert.equal(portion(item,null,now),1);
 const loose=prop(item,null,R.V(),1);assert(loose.getChildMeshes().length>0);loose.dispose();
 T.Animate(f,0);f.shearing={start:now,duration:SHEAR_MS};
 hold(f,item,null,now+900,true);assert.equal(f.held,sku);assert(f.prop);
 if(sku==="shears"){
   assert.equal(f.prop.jaws.length,2);
   const before=f.prop.jaws[0].rotation.z;
   T.Animate(f,0);hold(f,item,null,now+1100,true);
   assert.notEqual(f.prop.jaws[0].rotation.z,before);
   for(const boot of f.boots){
     const sole=B.Vector3.TransformCoordinates(R.V(0,-.072,0),boot.computeWorldMatrix(true));
     assert(Math.abs(sole.y-f.root.position.y)<.001);
   }
 }
 f.shearing=null;T.Animate(f,0);hold(f,item,null,now+SHEAR_MS,true);
 assert(!f.failedAction);
}
console.log("All 13 sheep: independent fleece size, unchanged legs/head/individual proportions, partial and full regrowth, shared freeze/rejoin, held shears jaws and grounded animation, actual-model icons passed");
