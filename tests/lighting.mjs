import assert from "node:assert/strict";
import B from "babylonjs";
globalThis.BABYLON=B;
const {V,renderer,campLight,firelight}=await import("../render.js");
const scene=new B.Scene(new B.NullEngine());
new B.FreeCamera("Player",V(0,2,-4),scene);
const shade=renderer(scene);
const flame=firelight(null,V(0,.2,0));
assert.equal(flame.getTotalIndices(),66);
for(const brightness of [0,.9,0]){
  Object.assign(campLight,{x:1,y:.5,z:2,w:brightness});
  const material=shade(1,V());
  assert.equal(material._vectors4.campLight.w,brightness);
  scene.render();
}
scene.dispose();
console.log("Startup and camp light updates passed");
