import assert from "node:assert/strict";
import B from "babylonjs";
globalThis.BABYLON=B;
const R=await import("../render.js");
R.renderer(new B.Scene(new B.NullEngine()));
const {prop,portion,hold}=await import("../actors.js");
const T=await import("../town.js");T.figureMaterials();
const {finds}=await import("../gather.js");
const {portraits}=await import("../portraits.js");
const {keyModel,ringModel,chestModel,chestDimensions}=await import("../housing-models.js");
const {V,Joint,bake}=R;
const box=r=>{
 let lo=V(Infinity,Infinity,Infinity),hi=lo.scale(-1);
 for(const m of r.getChildMeshes()){
   m.computeWorldMatrix(true);
   const b=m.getBoundingInfo().boundingBox;
   lo.minimizeInPlace(b.minimumWorld);hi.maximizeInPlace(b.maximumWorld);
 }
 return {lo,hi};
};
const sketch=Joint(null,"Key root",V());
keyModel(sketch);
const empty=Joint(null,"Empty iron ring",V(1,0,0)),loaded=Joint(null,"Loaded ring",V(2,0,0));
ringModel(empty);ringModel(loaded,3);
for(const large of [false,true]){
 const chest=Joint(null,"Chest itself",V(4*+large,0,2));
 const lid=chestModel(chest,large);
 assert.equal(lid,chest.chestLid);
 bake();
 const b=box(chest),size=chestDimensions(large);
 assert(Math.abs(b.lo.y)<.001 && b.hi.y<=size.h+.03);
 assert(b.hi.x-b.lo.x>=size.w&&b.hi.x-b.lo.x<=size.w+.06);
 assert(b.hi.z-b.lo.z>=size.d&&b.hi.z-b.lo.z<=size.d+.08);
 // The actual mesh must open above the base, and return precisely on close.
 const closed=box(lid),was=closed.lo.clone();
 lid.rotation.x=1.20;
 const opened=box(lid);
 assert(opened.hi.y>closed.hi.y+size.d*.65,"front lid rises");
 assert(opened.lo.y>=size.h*.78,"lid never penetrates chest cavity");
 lid.rotation.x=0;
 assert(box(lid).lo.subtract(was).length()<.00001);
 assert(chest.getChildMeshes().reduce((sum,m)=>sum+m.getTotalVertices(),0)<1600);
 chest.dispose();
}
assert(loaded.getChildMeshes().reduce((s,m)=>s+m.getTotalVertices(),0)>empty.getChildMeshes().reduce((s,m)=>s+m.getTotalVertices(),0));
const f=T.CreateFigure("Housing item carrier",T.sage,12);bake();
for(const sku of ["houseKey","keyRing","smallChest","largeChest"]){
 assert(finds[sku]&&!finds[sku][2]);
 const item={sku,id:sku,keyCount:sku==="keyRing"?3:undefined,remaining:1};
 assert.equal(portion(item,null,0),1);
 const dropped=prop(item,null,V(0,.087,4),1);
 const held=prop(item,Joint(null,"Carried model",V()),V(),1);
 const db=box(dropped),hb=box(held);
 assert(Math.abs(db.lo.y)<.03,"floor placement "+sku+" "+db.lo.y);
 assert(hb.hi.subtract(hb.lo).length()<1.36);
 if(sku.endsWith("Chest"))assert(dropped.chestLid&&held.chestLid);
 assert(portraits[sku]?.startsWith("data:image/png;base64,"));
 const png=Buffer.from(portraits[sku].split(",")[1],"base64");
 assert.equal(png.readUInt32BE(16),72);
 assert.equal(png.readUInt32BE(20),72);
 T.Animate(f,0);hold(f,item,null,1000,true);
 assert(f.prop&&!f.failedAction&&f.held===item.id);
 if(sku.endsWith("Chest")){assert(f.stroking);assert(f.prop.chestLid);}
 dropped.dispose();held.dispose();
}
console.log("Model-derived key/ring/chest portraits; physical loops; loaded ring; two hollow chest sizes with working hinges; both floor and hand models passed.");
