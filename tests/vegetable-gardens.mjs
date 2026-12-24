import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import B from "babylonjs";globalThis.BABYLON=B;
const R=await import("../render.js"),T=await import("../town.js"),C=await import("../crops.js");
const scene=new B.Scene(new B.NullEngine());R.renderer(scene);T.town();C.buildCropFields(T.floorHeight);R.bake();
assert.equal(C.PUBLIC_CROP_PLOTS.length,60);assert.equal(C.PRIVATE_CROP_PLOTS.length,30);assert.equal(C.CROP_PLOTS.length,90);
assert.equal(new Set(C.CROP_PLOTS.map(p=>p.id)).size,90);
for(const p of C.CROP_PLOTS){
 const y=T.floorHeight(p.x,p.z);
 assert(T.canExplore(p));assert(!R.solids.some(({p:q,h})=>Math.abs(q.x-p.x)<h.x+.257&&Math.abs(q.z-p.z)<h.z+.257&&q.y+h.y>y+.24&&q.y-h.y<y+1.68),'Blocked plot '+p.id);
}
// Check the entire field footprint, not just the plant centres. Every
// sampled point must avoid all actual road polylines, river and solid objects.
const {walks,outerPaths}=await import("../countryside.js");
const routes=[...Object.values(walks),...Object.values(outerPaths),[[0,-40],[0,0]]];
function distance(x,z,route){
 return Math.min(...route.slice(1).map(([b,d],i)=>{
  const [a,c]=route[i],u=b-a,v=d-c,t=Math.max(0,Math.min(1,((x-a)*u+(z-c)*v)/(u*u+v*v)));
  return Math.hypot(x-a-u*t,z-c-v*t);
 }));
}
for(const bed of C.CROP_FIELDS)for(let x=bed.x-C.CROP_HALF_WIDTH-.06;x<=bed.x+C.CROP_HALF_WIDTH+.06;x+=.25)
 for(let z=bed.z-C.CROP_HALF_LENGTH;z<=bed.z+C.CROP_HALF_LENGTH;z+=.25){
  assert(routes.every(r=>distance(x,z,r)>2.25),'field overlaps road '+x+','+z);
  assert(T.canExplore({x,z}),'field not dry walkable land');
  assert(!R.solids.some(({p:q,h})=>Math.abs(q.x-x)<h.x+.1&&Math.abs(q.z-z)<h.z+.1&&q.y+h.y>T.floorHeight(x,z)+.24&&q.y-h.y<T.floorHeight(x,z)+1.68),'field intersects solid');
 }
const now=1e6,rows=C.PUBLIC_CROP_PLOTS.map(p=>({id:p.id,kind:p.kind,planted:p.id%3===1?0:null,ready:p.id%3===1?now-1:null}));
C.syncCrops({crops:rows},now,R.V(10.6,0,-17.6),T.floorHeight);
const live=()=>scene.transformNodes.filter(n=>n.name.startsWith('Growing '));
assert.equal(live().length,20);
// Use the production selection function for both a growing plant and an
// empty plot, including exact restoration of the shared soil batch.
const main=readFileSync("main.js","utf8"),ctx={cropTarget:C.cropTarget,brighten:R.brighten,targets:R.targets};
runInNewContext(main.slice(main.indexOf("let litTarget=null"),main.indexOf("let tapped=null")),ctx);
const values=m=>Array.from(m.getVerticesData("color"),Math.fround);
const ready=C.cropTarget(1),other=C.cropTarget(4),plant=ready.getChildMeshes()[0],neighbor=other.getChildMeshes()[0];
const base=values(plant),neighborBefore=values(neighbor);
const check=(on,before,start=0,end=before.length)=>{
 for(let i=0;i<before.length;i++)assert(Math.abs(on[i]-before[i]*(i>=start&&i<end&&i%4!==3?1.3:1))<.000002,"wrong highlight or neighboring pigment "+i);
};
for(let i=0;i<20;i++){
 ctx.highlightTarget({crop:1,kind:"turnip",stage:3});check(values(plant),base);
 assert.deepEqual(values(neighbor),neighborBefore);
 ctx.highlightTarget(null);assert.deepEqual(values(plant),base);
}
const empty=C.cropTarget(2),range=empty.highlightRange,soil=values(range.mesh);
assert(range&&C.cropTarget(3).highlightRange.mesh===range.mesh);
for(let i=0;i<20;i++){
 ctx.highlightTarget({crop:2,kind:"turnip",stage:0});
 check(values(range.mesh),soil,range.start,range.end);
 ctx.highlightTarget(null);assert.deepEqual(values(range.mesh),soil);
}
ctx.highlightTarget({crop:1}); // harvest during a highlight
const row=rows[0];row.planted=null;row.ready=null;
C.syncCrops({crops:rows},now+400,R.V(10.6,0,-17.6),T.floorHeight);assert.equal(live().length,19);
const harvested=C.cropTarget(1).highlightRange;ctx.highlightTarget({crop:1});check(values(harvested.mesh),soil,harvested.start,harvested.end);ctx.highlightTarget(null);assert.deepEqual(values(harvested.mesh),soil);
row.planted=now;row.ready=now+C.CROP_KINDS[row.kind].duration;
C.syncCrops({crops:rows},now+800,R.V(10.6,0,-17.6),T.floorHeight);assert.equal(live().length,20);
assert.equal(C.cropStage(row,now+1),1);assert.equal(C.cropStage(row,now+C.CROP_KINDS[row.kind].duration*.5),2);assert.equal(C.cropStage(row,row.ready),3);
C.syncCrops({crops:rows},row.ready+1000,R.V(100,0,100),T.floorHeight);assert.equal(live().length,0);
const {portraits}=await import("../portraits.js");for(const [kind,{seed}] of Object.entries(C.CROP_KINDS))assert(portraits[kind]&&portraits[seed]);
console.log("Vegetable beds accessible, growth visual stages, harvested plant removal, distant mesh cleanup and six inventory portraits passed.");
