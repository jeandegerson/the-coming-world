import B from "babylonjs";
import assert from "node:assert/strict";
globalThis.BABYLON=B;
const R=await import("../render.js");
const scene=new B.Scene(new B.NullEngine());
const shade=R.renderer(scene),v=R.V;
const camera=new B.FreeCamera("View",v(0,2,-4),scene);
const stone=R.Surface("Stone",[120,120,120],2);
R.Block("Near wall",v(0,1,-2),v(5,2,.25),stone,true);
R.Block("Behind player",v(0,1,2),v(5,2,.25),stone,true);
R.bake();
R.Block("Loft floor",v(0,2.22,0),v(6,.12,6),stone,true);
R.bake();
const wall=scene.getMeshByName("Near wall"),floor=scene.getMeshByName("Loft floor");
function amount(m){return m.getVerticesData("uv3")?.[0]||0;}
shade(0,v(),1,.016);
assert.equal(amount(wall),0);
for(let i=0;i<6;i++)shade(i,v(),1,.016);
const first=amount(wall);
assert(first>0&&first<1);
for(let i=0;i<44;i++)shade(i,v(),1,.016);
assert(amount(wall)>.97);
assert.equal(amount(floor),0);
assert.equal(R.solids.length,3);
camera.position.set(0,4,-2);
for(let i=0;i<60;i++)shade(i,v(),1,.016);
assert(amount(floor)>.97);
camera.position.set(0,2,4);
for(let i=0;i<60;i++)shade(i,v(),1,.016);
assert.equal(amount(wall),0);
assert(amount(scene.getMeshByName("Behind player"))>.97);
console.log("Wall and upper floor fades passed");

// A closed facade must never disappear on approach, even if the camera
// would otherwise sit inside the room. Only an obstructing wall fades from within.
const finish=R.building([14,31,2.25,2.74]);
R.Block("Bakery facade",v(11.75,1.1,31),v(.22,2.2,5.7),stone,true);
finish();
R.bake();
const facade=scene.getMeshByName("Bakery facade");
camera.position.set(10,1.5,31);
for(let i=0;i<28;i++)shade(i,v(13,0,31),1,.033);
assert(amount(facade)>.97);
camera.position.set(16.48,1.46,31);
for(let i=0;i<42;i++)shade(i,v(12,0,31),1,.033);
assert.equal(amount(facade),0);
camera.position.set(8.52,1.46,31);
for(let i=0;i<28;i++)shade(i,v(13,0,31),1,.033);
assert(amount(facade)>.97);
shade(30,v(11.36,0,31),1,.033);
assert.equal(amount(facade),0);
for(const eye of [v(11.36,1.7,35),v(15,1.7,31),v(7,1.7,31)]){
  camera.position.copyFrom(eye);
  for(let i=0;i<20;i++)shade(i,v(11.36,0,31),1,.033);
  assert.equal(amount(facade),0);
}
for(const p of [v(11.36,0,31),v(16.65,0,31),v(14,0,27.85),v(14,0,34.15)]){
  for(let i=0;i<360;i++){
    const dir=v(Math.cos(i*Math.PI/180),0,Math.sin(i*Math.PI/180));
    const eye=p.add(dir.scale(R.exteriorLimit(p,dir,5.85)));
    assert(Math.abs(eye.x-14)>2.48||Math.abs(eye.z-31)>2.97);
  }
}
for(let i=0;i<360;i++){
  const dir=v(Math.cos(i*Math.PI/180),0,Math.sin(i*Math.PI/180));
  const p=v(12.15,0,31);
  assert.equal(R.exteriorLimit(p,dir,4.48),4.48);
}
console.log("Exterior opacity, camera orbits and doorway exit passed");

R.Block("Market post",v(40,1,-2),v(.09,2,.09),stone,true);
R.bake();
camera.position.set(40,1.3,-4);
for(let i=0;i<60;i++)shade(i,v(40,0,0),1,.033);
assert.equal(amount(scene.getMeshByName("Market post")),0);
for(const x of [60,60.1]){
  R.Block("Forest trunk",v(x,2,-2),v(.2,4,.21),stone,true);
  R.Oval("Forest crown",null,v(x,2.1,-2),v(3,3,3),stone);
}
R.bake();
const trunk=scene.getMeshByName("Forest trunk");
camera.position.set(60,2.6,-4);
shade(0,v(60,0,0),1.55,.033);
assert.equal(amount(trunk),0);
for(let i=0;i<40;i++)shade(i,v(60,0,0),1.55,.033);
assert(amount(trunk)>.97);
camera.position.set(60,2.6,4);
for(let i=0;i<45;i++)shade(i,v(60,0,0),1.55,.033);
assert.equal(amount(trunk),0);
console.log("Partial market cover, mounted forest view and recovery passed");
