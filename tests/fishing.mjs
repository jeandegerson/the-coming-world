import assert from "node:assert/strict";
import {R,T} from "../tools/scene.mjs";
import {traveler,hold} from "../actors.js";
import {boat,buildBoat,syncBoat,afloat} from "../skiff.js";
const V=R.V,z=55.6778,cx=T.RiverCenter(z),width=T.riverWidth(z);
const angle=(p,q)=>Math.atan2(q.x-p.x,q.z-p.z);
const diff=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
for(const side of [-1,1])for(const angleOffset of [-1,-.55,-.22,0,.22,.55,1]){
 const p=V(cx+side*(width+.5),0,z),heading=-side*Math.PI/2+angleOffset;
 const target=T.castTarget(p,heading);
 assert(target&&T.InRiver(target));
 assert(diff(angle(p,target),heading)<.001,"valid diagonal should not be redirected");
}
const shallow=V(cx+width-.35,T.waterLevel(z)-.3,z);
assert(T.castTarget(shallow,-Math.PI/4));
for(const b of T.crossings){
 const p=V(T.RiverCenter(b.z),b.rise,b.z);
 for(const heading of [0,Math.PI,Math.PI/2,-Math.PI/2]){
  const q=T.castTarget(p,heading);assert(q&&T.InRiver(q),"bridge "+b.z+" "+heading);
  assert(Math.abs(q.z-b.z)>b.half);
 }
 const end=V(T.RiverCenter(b.z)+11.7,T.floorHeight(T.RiverCenter(b.z)+11.7,b.z),b.z);
 assert(T.castTarget(end,-Math.PI/2),"bridge approach");
}
assert(!T.castTarget(V(0,0,15),0));
const f=traveler("test-fish");f.root.position=shallow;f.root.rotation.y=-Math.PI/4;f.fishHeading=-Math.PI/4;f.casting=true;
T.Time.deltaTime=.04;
const rod={id:"rod",sku:"rod",remaining:1};
for(let i=0;i<60;i++){T.Animate(f,0);hold(f,rod,null,i*40,false)}
const q=f.prop.float.getAbsolutePosition();
assert(f.prop.float.isEnabled());
assert(diff(angle(shallow,q),f.fishHeading)<.001);
assert(Math.abs(q.y-T.waterLevel(q.z))<.05);
assert.equal(f.root.rotation.y,-Math.PI/4);
buildBoat();const crew=[{id:"pilot",slot:0,sit:false},{id:"angler",slot:1,sit:true}];
syncBoat({id:"angler",boat:{x:cx,z,yaw:0,stamp:1,crew}});
const pilot=traveler("pilot");
f.fishHeading=Math.PI/2;f.casting=true;
for(let i=0;i<60;i++){T.Animate(f,0);afloat(.04,i*40,new Map([["pilot",{f:pilot}]]),f);hold(f,rod,null,i*40,false)}
assert(f.prop.float.isEnabled()&&diff(f.root.rotation.y,Math.PI/2)<.001);
const cork=f.prop.float.getAbsolutePosition();assert(T.InRiver(cork)&&Math.abs(cork.y-T.waterLevel(cork.z))<.05);
assert.equal(pilot.root.rotation.y,boat.yaw);
console.log("Oblique casts, wading, both bridges, float angle, and seated boat angler passed");
