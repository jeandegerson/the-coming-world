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
function amount(m){return Math.abs(m.getVerticesData("uv3")?.[0]||0);}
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
const finish=R.building([14,31,2.25,2.74,2.2]);
R.Block("Bakery facade",v(11.75,1.1,31),v(.22,2.2,5.7),stone,true);
R.bake();
R.Block("Upper boards",v(14,2.14,31),v(4.5,.12,5.4),stone,true);
R.bake();
R.Block("Distant upstairs chair",v(15.4,2.6,32.5),v(.4,.8,.4),stone);
finish();
R.bake();
const facade=scene.getMeshByName("Bakery facade");
camera.position.set(10,1.5,31);
for(let i=0;i<28;i++)shade(i,v(13,0,31),1,.033);
assert(amount(facade)>.97);
camera.position.set(16.48,1.46,31);
for(let i=0;i<42;i++)shade(i,v(12,0,31),1,.033);
assert.equal(amount(facade),0);
// Walking beside a wall leaves it opaque. Looking through it to the
// character in the alley clears it without changing the eye position.
const lane=v(11.36,0,31);
camera.position.set(11.36,1.7,35);
for(let i=0;i<42;i++)shade(i,lane,1,.033);
assert.equal(amount(facade),0);
camera.position.set(15.84,1.7,31);
for(let i=0;i<36;i++)shade(i,lane,1,.033);
assert(amount(facade)>.99);
camera.position.set(14,3.9,26.9);
for(let i=0;i<40;i++)shade(i,v(14,0,31),1,.033);
const boards=scene.getMeshByName("Upper boards"),chair=scene.getMeshByName("Distant upstairs chair");
assert.equal(amount(boards),1);
assert.equal(amount(chair),1);
for(let i=0;i<45;i++)shade(i,v(14,2.2,31),1,.033);
assert.equal(amount(boards),0);
assert.equal(amount(chair),0);
console.log("Passage occlusion, upper floor cutaway and restoration passed");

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

// A wall behind the table blocks every ray. It must not take the inn
// furniture with it when it fades. Use the bench and board dimensions.
const innPart=()=>R.building([81,0,2.25,2.74,2.2]);
let endInn=innPart();
R.Block("Inn wall",v(81,1.1,-2.65),v(4.5,2.2,.18),stone,true);
endInn();
R.bake();
endInn=innPart();
R.Block("Inn board",v(81,.735,-.78),v(2.16,.11,.81),stone,true);
endInn();
R.bake();
endInn=innPart();
R.Block("Inn trestle",v(81.986,.395,-.469),v(.105,.79,.105),stone);
endInn();
R.bake();
for(const x of [81,82,83]){
  camera.position.set(x,2.42,-4);
  for(let i=0;i<50;i++)shade(i,v(81,0,0),.8,.033);
  assert(amount(scene.getMeshByName("Inn wall"))>.97);
  assert.equal(amount(scene.getMeshByName("Inn board")),0);
  assert.equal(amount(scene.getMeshByName("Inn trestle")),0);
}
console.log("Seated inn furniture stays solid behind a fading wall");
