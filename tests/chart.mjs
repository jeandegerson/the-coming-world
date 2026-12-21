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
const sheet=parchment();
assert(!/NaN|undefined|Surroundings/.test(sheet));
assert(sheet.includes('id="locator"'));
for(const [x,z] of [[-1465,-420],[1310,996],[0,1610],[32,-1560],[0,-2.3]])assert(survey(x,z).every(a=>a>54&&a<746));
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
f.inSaddle=true;
for(const sku of ["map","bread","ale","rod"]){
 for(let i=0;i<85;i++){
  T.Animate(f,0);
  f.root.position.z+=.103;
  f.reading=sku==="map";
  O.ride({mount:horse.name,hand:sku},new Map(),f,.02,i*20);
  const arm=f.leftArm.rotation.clone();
  A.hold(f,{sku,id:sku,remaining:sku==="ale"?180000:40000},sku==="map"||sku==="rod"?null:1,i*20,false);
  assert(!f.failedAction && f.rightArm.rotationQuaternion);
  assert(!f.leftArm.rotationQuaternion && f.leftArm.rotation.equals(arm));
  if(i===70&&sku==="map")assert(f.head.rotation.x>.3);
 }
}
console.log("Mounted reading, eating, drinking and carrying passed");
for(const speed of [2.85,5.15,8.3]){
 for(let i=0;i<110;i++){
  f.root.position.z+=speed*.02;
  O.ride({mount:horse.name},new Map(),f,.02,i*20);
 }
 assert(Math.abs(horse.walk-(speed===2.85?1:0))<.001);
 assert(Math.abs(horse.fast-(speed===8.3?1:0))<.001);
 const angles=horse.legs.map(l=>(l.thigh.rotation.x+.5*l.shin.rotation.x).toFixed(3));
 assert.equal(new Set(angles).size,speed===5.15?2:4);
}
console.log("Four-beat walk, paired trot and extended gallop passed");
