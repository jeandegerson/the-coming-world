import assert from "node:assert/strict";
import {R,T} from "../tools/scene.mjs";
import {stream} from "../longwood.js";
import {marchRenderedHeight} from "../marches.js";
import {terrainTint,woodlandTrackTint,alpineTrackTint} from "../landscape.js";
const scene=T.people[0].getScene();
stream(R.V(-180,T.floorHeight(-180,-18),-18),true);
function samples(x,z){
 const out=[];
 for(const mesh of scene.meshes){
  const positions=mesh.getVerticesData("position"),uv2=mesh.getVerticesData("uv2"),colors=mesh.getVerticesData("color"),normals=mesh.getVerticesData("normal");
  if(!positions||!uv2||!colors||!normals||mesh.parent)continue;
  for(let i=0;i<positions.length/3;i++){
   if(uv2[2*i]>=0||Math.abs(positions[3*i]-x)>.0001||Math.abs(positions[3*i+2]-z)>.0001)continue;
   // Skip tracks and other raised details: the visible surface itself
   // must meet at one consistent elevation and colour.
   const y=positions[3*i+1];
   if(Math.abs(y-(T.floorHeight(x,z)-.08))>.025)continue;
   out.push({name:mesh.name,y,c:colors.slice(i*4,i*4+3),n:normals.slice(i*3,i*3+3)});
  }
 }
 return out;
}
function sameAt(x,z){
 const s=samples(x,z);
 assert(s.length>=2,JSON.stringify({x,z,s}));
 const first=s[0];
 for(const a of s){
   assert(Math.abs(a.y-first.y)<.003,`ground gap at ${x},${z}: ${JSON.stringify(s)}`);
   assert(a.c.every((v,i)=>Math.abs(v-first.c[i])<.002),`colour seam at ${x},${z}`);
   assert(a.n[1]>=0,`downward ground normal at ${x},${z}`);
   assert(a.n.reduce((d,v,i)=>d+v*first.n[i],0)>.995,"normal seam");
 }
 console.log("Shared terrain sample",x,z,s.map(o=>o.name),first.y.toFixed(3));
}
sameAt(-180,-18);
sameAt(-180,-40);
sameAt(64,224);
sameAt(128,260);
for(const [x,y,z] of [[-180,3,20],[-300,17,-30],[-1210,25,45],[1088,215,860],[1100,235,864],[64,19,480]]){
 const c=terrainTint(x,y,z),d=terrainTint(x+.01,y+.01,z+.01);
 assert(c.every((v,i)=>Math.abs(v-d[i])<.003),"abrupt palette change");
}
assert(terrainTint(1140,301,865).every(v=>v>.7),"high snow palette");
const track=[108/255,85/255,61/255];
assert(woodlandTrackTint(-179,0,-18,track).every((v,i)=>Math.abs(v-woodlandTrackTint(-180,0,-18,track)[i])<.01));
console.log("Continuous biome palette and woodland track transition passed");

// Atlas alpha wraps exactly on both axes; other graphic channels unchanged.
const raw=Uint8Array.from({length:32*32*4},(_,i)=>(i*73+(i>>>4)*11)&255);
const original=raw.slice();R.seamlessGroundGrain(raw,32,5);
for(let i=0;i<32;i++){
 assert.equal(raw[4*i+3],raw[4*(31*32+i)+3]);
 assert.equal(raw[4*(i*32)+3],raw[4*(i*32+31)+3]);
}
for(let i=0;i<raw.length;i++)if(i%4!==3)assert.equal(raw[i],original[i]);
console.log("Procedural ground texture has seamless wrapping");

// The mountain roads are laid against the actual coarse slope triangles,
 // not an independently sampled function which would bury stretches of road.
let roadVertices=0;
for(const m of scene.meshes){
 const p=m.getVerticesData("position"),uv=m.getVerticesData("uv2");
 if(m.parent||!p||!uv)continue;
 for(let i=0;i<p.length/3;i++){
  if(Math.abs(uv[2*i]+.26)>.0001)continue;
  const x=p[3*i],y=p[3*i+1],z=p[3*i+2];
  if(x<192||x>1408||z<224||z>1056)continue;
  assert(Math.abs(y-(marchRenderedHeight(x,z)-.003))<.003,"road elevation mismatch");
  roadVertices++;
 }
}
assert(roadVertices>1000);
console.log("Mountain road vertices conform to the rendered slope",roadVertices);
