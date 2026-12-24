import assert from "node:assert/strict";
import B from "babylonjs";
globalThis.BABYLON=B;
const R=await import("../render.js"),T=await import("../town.js");
const {churchyardPaths,churchyardClearing}=await import("../village.js");
R.renderer(new B.Scene(new B.NullEngine()));
T.town(); R.bake();
const free=(x,z)=>{
 const y=T.floorHeight(x,z);
 return T.canExplore({x,z})&&!R.solids.some(({p,h})=>Math.abs(p.x-x)<h.x+.257&&Math.abs(p.z-z)<h.z+.257&&p.y+h.y>y+.24&&p.y-h.y<y+1.68);
};
function walk(route){
 for(let i=1;i<route.length;i++){
  const [a,b]=route[i-1],[c,d]=route[i],n=Math.ceil(Math.hypot(c-a,d-b)/.10);
  for(let j=0;j<=n;j++){
   const x=a+(c-a)*j/n,z=b+(d-b)*j/n;
   assert(free(x,z),`Blocked churchyard access: ${x},${z}`);
  }
 }
}
for(const p of churchyardPaths)walk(p);
walk([[0,67],[5,67],[8,69],[9,76],[13.2,80.25]]);
// Approach every northern burial row from the cross aisle through clear
// spaces between their modest markers, without requiring a jump.
for(const x of [6.6,8.22,9.72,11.23,12.82])walk([[x,91.8],[x,95.98]]);
const originals=R.solids.filter(o=>o.name==="Headstone"&&o.p.x>=7.39&&o.p.x<10.23&&o.p.z>=86&&o.p.z<91);
assert.equal(originals.length,7);
const boundary=R.solids.filter(o=>o.name==="Churchyard wall");
assert(boundary.length>=40);
assert(!free(15.02,90.2),"Churchyard wall collision active");
for(const [x,z] of [[13.65,84.7],[13.65,97.25],[5.02,91.8]])assert(free(x,z),"Open gateway");
assert(churchyardClearing(13.65,88));
assert(churchyardClearing(8.97,93.2));
assert(!churchyardClearing(-8,82));
console.log("Seven existing grave markers, all three open gateways, church approach, northern grave rows, path clearing and walls verified.");
