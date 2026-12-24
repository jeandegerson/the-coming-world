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
assert.equal(amount(chair),1,"upper-floor furniture is hidden while viewing the occupied lower floor");
for(let i=0;i<45;i++)shade(i,v(14,2.2,31),1,.033);
assert.equal(amount(boards),0);
assert.equal(amount(chair),0);
console.log("Passage occlusion, actual upper floor occlusion and restoration passed");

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

// Broad crowns can have corners in the sightline's bounding box without
// crossing the sampled body. A tree in front of the player (beyond the
// silhouette), a small bush and narrow stems must stay opaque even while a
// different object hides the character. Test both walking and turning.
const player=v(100,0,0);
R.Block("Occluding wall",v(100,1,-3),v(4,2.6,.2),stone,true);
R.bake();
R.Block("Forest trunk",v(100,2,1),v(.3,4,.3),stone);
R.Oval("Forest crown",null,v(100,3.2,1),v(4.6,3.7,4.6),stone);
R.bake();
const forwardTree=scene.meshes.filter(m=>m.name==="Forest trunk").at(-1);
R.Block("Forest trunk",v(100,1,-1),v(.12,2,.12),stone);
R.Oval("Forest crown",null,v(100,3.2,-1),v(2,1.3,2),stone);
R.bake();
const sparse=scene.meshes.filter(m=>m.name==="Forest trunk").at(-1);
R.Oval("Low bush",null,v(100,.28,-.8),v(.75,.56,.75),stone);
R.bake();
camera.position.set(100,1.46,-4.48);
for(let i=0;i<60;i++)shade(i,player,1.04,.033);
assert(amount(scene.getMeshByName("Occluding wall"))>.99);
assert.equal(amount(forwardTree),0);
assert.equal(amount(sparse),0);
assert.equal(amount(scene.getMeshByName("Low bush")),0);

// Turning around a real occluder must restore it on the first update, not
// leave a transparent tree on the far side of the visible character.
const walker=v(120,0,0);
R.Block("Forest trunk",v(120,1,-1.6),v(.8,2,.8),stone);
R.Oval("Forest crown",null,v(120,1.85,-1.6),v(2.8,2.6,2.8),stone);
R.bake();
const realTree=scene.meshes.filter(m=>m.name==="Forest trunk").at(-1);
camera.position.set(120,1.46,-4.48);
for(let i=0;i<60;i++)shade(i,walker,1.04,.033);
assert(amount(realTree)>.99);
camera.position.set(120,1.46,4.48);
shade(61,walker,1.04,.033);
assert.equal(amount(realTree),0);
console.log("Foreground majority-only fades, background trees, sparse foliage and immediate recovery passed");

// Layered floorboards count as one physical floor, without removing an
// upstairs chair or a plank that does not cross any player sightline.
const finishLoft=R.building([150,0,3,3,2.2]);
R.Block("Loft floor",v(150,2.14,0),v(6,.12,6),stone,true);
finishLoft();
R.bake();
R.Block("Loft plank",v(150,2.207,-1.2),v(6,.014,.8),stone);
finishLoft();
R.bake();
const crossing=scene.meshes.filter(m=>m.name==="Loft plank").at(-1);
R.Block("Loft plank",v(150,2.207,2.5),v(6,.014,.5),stone);
finishLoft();
R.bake();
const farPlank=scene.meshes.filter(m=>m.name==="Loft plank").at(-1);
camera.position.set(150,4,-4);
for(let i=0;i<60;i++)shade(i,v(150,0,0),1.04,.033);
assert(amount(crossing)>.99);
assert.equal(amount(farPlank),1,"the entire ceiling disappears while the lower floor is occupied");
for(let i=0;i<60;i++)shade(i,v(150,2.2,0),1.04,.033);
assert.equal(amount(crossing),0);assert.equal(amount(farPlank),0);
console.log("Complete overhead floor cutaway and restoration on upper storey passed");

// An oblique beam has a large AABB covering the silhouette, but only its
// narrow solid diagonal hides the player. Bounding boxes alone would fade it.
const beam=R.Block("Diagonal branch",v(170,1.04,-2),v(.08,3,.08),stone);
beam.rotation.z=Math.PI/4;
R.bake();
camera.position.set(170,1.46,-4.48);
for(let i=0;i<60;i++)shade(i,v(170,0,0),1.04,.033);
assert.equal(amount(scene.getMeshByName("Diagonal branch")),0);
console.log("Rotated geometry uses real triangle intersections, not its oversized bounds");

// Split masonry or wooden step assemblies are still physical obstructions.
// Each part here hides less than 60% by itself, but the entire wall hides
// the character. Grouping must reveal ONLY those pieces crossing finite rays.
const assembled={pieces:[]},build=R.building([200,0,3,3,2.2]);
for(const [name,x,z] of [["Wall left half",199.5,-2],["Wall right half",200.5,-2],["Wall beyond",200,2]]){
 const o=R.Block(name,v(x,1,z),v(name==="Wall beyond"?2:1,2.4,.2),stone,true);
 o.coverGroup=assembled;build();R.bake();
}
camera.position.set(200,1.46,-4.48);
for(let i=0;i<60;i++)shade(i,v(200,0,0),1.04,.033);
assert(amount(scene.getMeshByName("Wall left half"))>.99);
assert(amount(scene.getMeshByName("Wall right half"))>.99);
assert.equal(amount(scene.getMeshByName("Wall beyond")),0);
camera.position.set(200,1.46,4.48);
shade(61,v(200,0,0),1.04,.033);
assert.equal(amount(scene.getMeshByName("Wall left half")),0);
assert.equal(amount(scene.getMeshByName("Wall right half")),0);

// Use the actual mill, not a mock wall. At the normal walking range an
// east facade and stair pieces can intervene; the far western wall cannot.
const {buildMill}=await import("../mill.js");
const existing=new Set(scene.meshes);
buildMill({stone,paving:stone,plaster:stone,timber:stone,roof:stone,iron:stone,linen:stone,leather:stone,grain:stone,amber:stone});
R.bake();
const millMeshes=scene.meshes.filter(m=>!existing.has(m));
function maximumFadeWhere(predicate){
 let f=0;
 for(const m of millMeshes){
  if(m.parent)continue;
  const pos=m.getVerticesData("position"),mask=m.getVerticesData("uv3");
  if(!pos||!mask)continue;
  for(let i=0;i<pos.length/3;i++)if(predicate(pos[i*3],pos[i*3+1],pos[i*3+2]))f=Math.max(f,Math.abs(mask[i*2]||0));
 }
 return f;
}
const millPlayer=v(35.45,.50,93.10);
camera.position.set(millPlayer.x+4.48,1.96,millPlayer.z);
for(let i=0;i<60;i++)shade(i,millPlayer,1.04,.033);
assert(maximumFadeWhere((x,y,z)=>x>37.55&&x<37.95&&y<2.1&&z>89.7&&z<95.7)>.97,"actual east mill facade not revealed");
const stairFade=()=>maximumFadeWhere((x,y,z)=>Math.abs(x-36.40)<.012&&y>1.0&&y<2.40&&z>90.4&&z<94.3);
assert.equal(stairFade(),0,"stairs must remain solid on the occupied floor");
camera.position.set(millPlayer.x+4.48,3.4,millPlayer.z);
for(let i=0;i<60;i++)shade(i,millPlayer,1.04,.033);
assert.equal(stairFade(),0,"an occupied stair is not part of the wall cutaway");
camera.position.set(millPlayer.x+4.48,1.96,millPlayer.z);
for(let i=0;i<60;i++)shade(i,millPlayer,1.04,.033);
assert.equal(stairFade(),0,"stairs retain their appearance");
assert.equal(maximumFadeWhere((x,y,z)=>x>31.9&&x<32.3&&y<2.1&&z>89.7&&z<95.7),0,"far mill facade faded");
camera.position.set(millPlayer.x-4.48,1.96,millPlayer.z);
for(let i=0;i<60;i++)shade(i,millPlayer,1.04,.033);
assert.equal(maximumFadeWhere((x,y,z)=>x>37.55&&x<37.95&&y<2.1&&z>89.7&&z<95.7),0,"east wall did not restore");
assert.equal(stairFade(),0,"stairs behind player did not restore");
console.log("Complete mill facade cutaway preserves the occupied building staircase");

// The indoor view removes the entire near facade and overhead storey,
// not just the small area covered by the player's silhouette. The room's
// furniture and rear wall remain; outside we immediately restore the shell.
const cut=R.building([225,0,3,3,2.2]);
function roomPiece(name,x,y,z,w,h,d){
 const o=R.Block(name,v(x,y,z),v(w,h,d),stone,true);cut();R.bake();return scene.getMeshByName(name);
}
const farFront=roomPiece("Room front far wing",227.45,1.05,-3,.9,2.1,.16);
const front=roomPiece("Room front centre",225,1.05,-3,3,2.1,.16);
const back=roomPiece("Room rear wall",225,1.05,3,6,2.1,.16);
const roof=roomPiece("Room roof",225,4.47,0,6.4,.2,6.4);
const upstairs=roomPiece("Upstairs wardrobe",227,2.95,.5,.7,1.5,.85);
const chimney=roomPiece("Chimney",227.8,3.4,.5,.55,3.6,.65);
const furnishing=roomPiece("Room bench",227,.40,.5,.7,.8,1.2);
const stair=roomPiece("Oak stair",226,.95,0,.35,1.7,1.2);
assert(stair.getVerticesData("uv2")[1]>=8,"stairs must bypass upper-floor pixel clipping");
const ground=roomPiece("Room ground floor",225,-.04,0,6,.08,6);
const loft=roomPiece("Loft floor cutaway sample",225,2.14,0,6,.12,6);
const sibling=R.building([234,0,2.5,2.5]);R.Block("Neighbour roof",v(234,3.1,0),v(5,.2,5),stone);sibling();R.bake();
const neighbor=scene.getMeshByName("Neighbour roof");
camera.position.set(225,1.46,-4.48);
for(let i=0;i<60;i++)shade(i,v(225,0,0),1.04,.033);
for(const m of [farFront,front,roof,upstairs,loft,chimney])assert.equal(amount(m),1,m.name+" not revealed");
for(const m of [back,furnishing,ground,neighbor,stair])assert.equal(amount(m),0,m.name+" inappropriately revealed");
camera.position.set(225,3.66,-4.48);
for(let i=0;i<60;i++)shade(i,v(225,2.2,0),1.04,.033);
assert.equal(amount(roof),1);assert.equal(amount(loft),0);assert.equal(amount(upstairs),0);
camera.position.set(225,1.46,-8.8);
for(let i=0;i<60;i++)shade(i,v(225,0,-4.3),1.04,.033);
for(const m of [farFront,front,roof,upstairs,loft,chimney])assert.equal(amount(m),0,m.name+" did not restore outdoors");
console.log("Complete occupied storey, remote facade wing, roof, furniture, neighboring building and outdoor restoration passed");
// RuneScape-like group visibility for a player OUTSIDE the building while
// the camera is INSIDE it. A narrow character-only ray would not reveal
// the staircase, upper floor, furniture and far facade together.
const outside=v(221.65,0,0);
camera.position.set(226.13,1.46,0);
for(let i=0;i<60;i++)shade(i,outside,1.04,.033);
for(const m of [farFront,front,back,roof,upstairs,loft,chimney,furnishing,stair])
  assert.equal(amount(m),1,m.name+" in intervening building remains visible");
assert.equal(amount(ground),0,"do not remove the building's ground surface");
assert.equal(amount(neighbor),0,"unrelated building must remain visible");
camera.position.set(217.17,1.46,0);
shade(61,outside,1.04,.033);
for(const m of [farFront,front,back,roof,upstairs,loft,chimney,furnishing,stair])
  assert.equal(amount(m),0,m.name+" behind the character must restore");
// Camera high above the unrelated building must not hide it.
camera.position.set(226.13,8.46,0);
for(let i=0;i<30;i++)shade(i,v(221.65,7,0),1.04,.033);
assert.equal(amount(roof),0);
console.log("Complete intervening-building reveal, walkable ground, preserved neighboring buildings and immediate restoration passed");
