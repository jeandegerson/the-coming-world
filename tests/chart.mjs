import assert from "node:assert/strict";
import B from "babylonjs";
globalThis.BABYLON=B;
const T=await import("../town.js"), R=await import("../render.js"), A=await import("../actors.js");
const {survey,parchment}=await import("../chart.js");
const scene=new B.Scene(new B.NullEngine());
R.renderer(scene);
T.town();
R.bake();
const f=A.traveler("deaf0011");
T.Time.deltaTime=.02;
for(let i=0;i<125;i++){
  T.Animate(f,0);
  f.reading=i>=5&&i<70;
  A.hold(f,i<120?{id:"chart",sku:"map",remaining:1}:null,null,i*20,false);
  assert(!f.failedAction);
  if(i===60){
    assert.equal(f.prop.scaling.x,1);
    assert(f.head.rotation.x>.3);
    assert(f.leftElbow.rotationQuaternion);
  }
  if(i===110)assert(f.prop.scaling.x<.3);
}
assert(!f.leftArm.rotationQuaternion);
assert.equal(f.head.rotation.x,0);
for(const wide of [false,true]){
  const sheet=parchment(wide);
  assert(!/NaN|undefined/.test(sheet));
  assert(sheet.includes('id="locator"'));
  assert(survey(wide,-6,5).every(a=>a>54&&a<746));
}
console.log("Map sheets, unfolding and release passed");
const O=await import("../outdoors.js");
O.stable();
const horse=O.horses[0];
for(let i=0;i<220;i++){
  f.root.position.z+=i<150?.184:0;
  O.ride({mount:horse.name},new Map(),f,.02,i*20);
  if(i===130){
    assert(horse.fast>.98 && f.body.rotation.x>.25);
    assert(new Set(horse.legs.map(l=>l.thigh.rotation.x)).size===4);
  }
}
assert(horse.fast<.01);
console.log("Four separate footfalls, rider lean and halt passed");
