import {R,T,L} from "../tools/scene.mjs";
import {trips} from "../routes.js";
import {populateAnimals} from "../animals.js";
import {pineStream} from "../marches.js";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
L.populate(trips);T.forge();R.bake();populateAnimals();
const scene=T.people[0].getScene(),m=scene.meshes;
const camera=new BABYLON.FreeCamera("test",R.V(2.7,2,6.6),scene);
camera.maxZ=170;
const clock=1800000000000;
L.routines(.017,clock);
R.partition(scene);
for(const [x,z] of [[2.7,6.6],[39,136],[-622,68],[110,620]]){
 camera.position.set(x,T.floorHeight(x,z)+2,z);
 for(let yaw=0;yaw<6.25;yaw+=Math.PI/4){
  camera.rotation.y=yaw;scene.updateTransformMatrix(true);
  const data=scene.getActiveMeshCandidates().data;
  const missing=m.filter(o=>o.isWorldMatrixFrozen&&o.getBoundingInfo().boundingBox.isInFrustum(scene.frustumPlanes)&&o.getLOD(camera)&&!data.includes(o));
  assert.equal(missing.length,0);
  assert(data.length<m.length*.65);
  if(!yaw)console.log(x,z,data.length,"of",m.length);
 }
}
scene.render();
assert(scene.getActiveMeshes().length>0);
let skips=0;
for(let i=0;i<120;i++){
 L.routines(.017,clock+17*i,camera.position);
 skips+=L.folk.filter(w=>w.skip).length;
}
assert(skips>120*L.folk.length*.5);
console.log("Distant poses skipped",skips,"of",120*L.folk.length);
scene.getEngine().getCaps().instancedArrays=true;
for(let i=0;i<30;i++)pineStream(R.V(315,0,514));
const stands=m.filter(o=>o.hasThinInstances);
assert(stands.length>0);
console.log(stands.length,"instanced stands",stands.reduce((n,o)=>n+o.thinInstanceCount,0),"distant trees");
pineStream(R.V(0,0,0));
assert(stands.every(o=>o.isDisposed()));
const source=readFileSync("main.js","utf8");
assert.match(source,/engine.maxFPS = 60/);
const ctx={engine:{getDeltaTime:()=>ctx.ms},performance:{now:()=>ctx.clock},meter:null,document:{hidden:false},resize(){},mobile:true,ceiling:1.35,resolution:1.35,clock:0};
runInNewContext(source.slice(source.indexOf("let frameTime="),source.indexOf("let failures")),ctx);
function frames(n,ms){ctx.ms=ms;while(n--){ctx.clock+=ms;ctx.tune()}}
frames(240,34);assert(ctx.resolution>=.93&&ctx.resolution<1.2);
const slow=ctx.resolution;
frames(360,16.7);assert.equal(ctx.resolution,slow);
frames(600,16.7);assert(ctx.resolution>slow);
console.log("Adaptive resolution and 60 FPS target passed");
