import assert from "node:assert/strict";
import {R,T} from "../tools/scene.mjs";
import {wheatBatch,fieldWheat,wheatStem,finishWheat,specimen} from "../gather.js";
import {portraits} from "../portraits.js";
const {V,Joint,bake}=R;
const body=(fn,leaf)=>{const b=wheatBatch();fn(b,V(),.74,1.2,.065,.09,.6,leaf);return b};
for(const fn of [fieldWheat,wheatStem]){
  const batch=body(fn,true),points=batch.flatMap(v=>v.v);
  assert(points.every(p=>[p.x,p.y,p.z].every(Number.isFinite)));
  assert.equal(Math.min(...points.map(p=>p.y)),0);
  assert.equal(Math.max(...points.map(p=>p.y)),.74);
  assert(batch.every(a=>a.t.every(i=>i>=0&&i<a.v.length)));
}
assert(body(fieldWheat,true).reduce((s,x)=>s+x.v.length,0)<=17);
const root=Joint(null,"Ripe wheat test",V(-50,.31,-10));
specimen(root,"wheat",true,"wild:wheat/1/2/2");
const sheaf=Joint(null,"Held sheaf test",V());
specimen(sheaf,"wheat",false,"wheat-item");
bake();
const getBounds=r=>{
 let low=Infinity,high=-Infinity;
 for(const m of r.getChildMeshes()){m.computeWorldMatrix(true);const x=m.getBoundingInfo().boundingBox;low=Math.min(low,x.minimumWorld.y);high=Math.max(high,x.maximumWorld.y)}
 return [low,high];
};
const [lo,hi]=getBounds(root),[a,b]=getBounds(sheaf);
assert(Math.abs(lo)<.001&&hi>.99&&hi<1.17);
assert(b-a<.55&&b-a>.35);
assert(portraits.wheat.startsWith("data:image/png;base64,"));
assert.equal(T.floorHeight(-50,-10),0);
assert(!R.solids.some(s=>/wheat|furrow/i.test(s.name)));
console.log("Rooted wheat correct ground/height, compact held sheaf, actual-model icon, no collision, and <=17 vertices per distant plant");
