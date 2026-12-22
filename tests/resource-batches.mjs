import assert from "node:assert/strict";
import {R,T} from "../tools/scene.mjs";
import {specimen,makeResourceBatches,resourceDistance} from "../gather.js";
const B=BABYLON,scene=new B.Scene(new B.NullEngine());
R.renderer(scene);
const rows=[{id:"wild:scatter12",sku:"branch",x:33,z:20},{id:"wild:scatter72",sku:"stone",x:28,z:23}];
const ground=()=>2;
const expected=new Map();
for(const i of rows){
 const root=R.Joint(null,i.sku,R.V(i.x,2+(i.sku==="branch"?.038:.066),i.z));
 specimen(root,i.sku,true,i.id);R.bake();
 const m=root.getChildMeshes()[0],data=m.getVerticesData("position"),matrix=m.computeWorldMatrix(true);
 expected.set(i.id,Array.from({length:data.length/3},(_,j)=>B.Vector3.TransformCoordinates(B.Vector3.FromArray(data,j*3),matrix)));
 root.dispose();
}
const batched=makeResourceBatches(ground);
assert.deepEqual(batched.sync(rows),{tiles:1,rebuilt:1});
const m=scene.meshes.find(m=>m.isWorldMatrixFrozen&&m.name==="Fieldstone"||m.isWorldMatrixFrozen&&m.name==="Bark");
assert(m,"ground tile mesh");
const data=m.getVerticesData("position");
const all=[...expected.values()].flat();
assert.equal(data.length,all.length*3);
for(let j=0;j<all.length;j++){
 const pt=B.Vector3.FromArray(data,3*j);
 assert(B.Vector3.Distance(pt,all[j])<.00015,"near/far position mismatch "+j);
}
assert.deepEqual(batched.sync([...rows].reverse()),{tiles:1,rebuilt:0});
assert.deepEqual(batched.sync([rows[0]]),{tiles:1,rebuilt:1});
assert(m.isDisposed());
assert.deepEqual(batched.sync([]),{tiles:0,rebuilt:0});
assert(resourceDistance({x:8,z:0},{x:0,z:0}));
assert(!resourceDistance({x:10,z:0},{x:0,z:0}));
assert(resourceDistance({x:10,z:0},{x:0,z:0},true));
assert(!resourceDistance({x:13,z:0},{x:0,z:0},true));
console.log("Near/far resource geometry matches exactly; tiles reused, removal and hysteresis passed");
