import assert from "node:assert/strict";
import {R,T} from "../tools/scene.mjs";
import {traveler,swimPose,actors} from "../actors.js";
import {world} from "../network.js";
const scene=T.people[0].getScene(),B=BABYLON;
const center=T.RiverCenter(45),w=T.riverWidth(45);
const deep=T.waterContact(center,45);
assert(deep.depth>2&&deep.swim===1&&Math.abs(deep.y-(deep.level-.96))<.001);
const shallow=T.waterContact(center+w*.975,45);
assert(shallow.depth>0&&shallow.depth<.5&&shallow.swim===0);
let previous=null;
for(let x=center-w-1;x<center+w+1;x+=.08){
 const water=T.waterContact(x,45),y=water?.y??T.floorHeight(x,45);
 if(previous!==null)assert(Math.abs(y-previous)<.23,"abrupt water entrance/exit "+x);
 previous=y;
}
assert(!T.waterContact(T.RiverCenter(36.6),36.6));
assert(T.waterContact(T.RiverCenter(36.6),36.6,true).swim===1);
assert(!T.waterContact(113,135),"jetty remains dry");
const tarn=T.waterContact(113,149);
assert(tarn.swim===1&&tarn.depth>2);
assert(T.floorHeight(113,149)<-2);
for(let z=162;z>149;z-=.08){
 const water=T.waterContact(117,z);assert(water);
}
const f=traveler("test-swim");f.root.position=R.V(center,deep.y,45);
for(let i=0;i<90;i++){
 T.Animate(f,1,false,1/30);swimPose(f,deep,1/30,i<50?1.15:0);
 const head=f.head.computeWorldMatrix(true).getTranslation();
 assert(Number.isFinite(head.y));assert(head.y>deep.level-.02,"head submerged "+head.y);
}
assert(f.body.rotation.x<.4,"treading water when idle");
const waterMeshes=scene.meshes.filter(m=>m.material?.name==="Translucent water");
assert(waterMeshes.length>5);
for(const m of waterMeshes){
 assert(m.material.needAlphaBlending()&&m.material.disableDepthWrite);
 const uv=m.getVerticesData("uv2");assert(uv.every((v,i)=>i%2===0||v===-1),"water mixed into opaque ground");
}
const clock=Date.now(),p={id:"peer-swimmer",x:center,z:45,yaw:0,water:true,t:clock,sprint:0};
world.peers.set(p.id,{samples:[p],last:performance.now()});
actors(1/30,clock,R.V(center+2,deep.y,45));
const peer=world.peers.get(p.id).f;
assert(Math.abs(peer.root.position.y-deep.y)<.01);
assert(peer.body.rotation.x>0);
world.peers.clear();
console.log("River and tarn wading/swimming, bridges, floating pose, remote swimmer and separate transparent water pass");

// A moving swimmer has distinct reach, catch, pull and kick/glide phases;
// both arms and both legs must return continuously to the start of a cycle.
const swimmer=traveler("stroke-test");
swimmer.root.position=R.V(center,deep.y,45);
let handRange=[Infinity,-Infinity],kickRange=[Infinity,-Infinity],maxStep=0,previousHand=null;
for(let i=0;i<240;i++){
 T.Animate(swimmer,1,false,1/60);
 swimPose(swimmer,deep,1/60,1.19);
 const shoulder=swimmer.leftArm.computeWorldMatrix(true).getTranslation();
 const elbow=swimmer.leftElbow.computeWorldMatrix(true).getTranslation();
 const palm=B.Vector3.TransformCoordinates(R.V(0,-.308,0),swimmer.leftElbow.computeWorldMatrix(true));
 const hip=swimmer.leftLeg.computeWorldMatrix(true).getTranslation();
 const knee=swimmer.leftKnee.computeWorldMatrix(true).getTranslation();
 const head=swimmer.head.computeWorldMatrix(true).getTranslation();
 assert(Math.abs(B.Vector3.Distance(shoulder,elbow)-.274)<.002);
 assert(Math.abs(B.Vector3.Distance(hip,knee)-.364)<.002);
 assert(head.y>deep.level-.02);
 if(i>60){
   handRange=[Math.min(handRange[0],Math.abs(palm.x-center)),Math.max(handRange[1],Math.abs(palm.x-center))];
   kickRange=[Math.min(kickRange[0],swimmer.leftKnee.rotation.x),Math.max(kickRange[1],swimmer.leftKnee.rotation.x)];
   if(previousHand)maxStep=Math.max(maxStep,B.Vector3.Distance(previousHand,palm));
   previousHand=palm;
 }
}
assert(handRange[1]-handRange[0]>.32,"distinct reach and pull");
assert(kickRange[1]-kickRange[0]>.8,"separate kick and glide");
assert(maxStep<.10,"continuous stroke");
for(let i=0;i<60;i++){T.Animate(swimmer,0,false,1/60);swimPose(swimmer,deep,1/60,0);}
assert(swimmer.body.rotation.x<.25,"gentle treading instead of forward strokes");
// Exit the water without leaving either arm attached to an IK pose.
for(let i=0;i<75;i++){T.Animate(swimmer,1,false,1/60);swimPose(swimmer,null,1/60,2.25);}
assert.equal(swimmer.swimWeight,0);
assert.equal(swimmer.leftArm.rotationQuaternion,null);
assert.equal(swimmer.rightArm.rotationQuaternion,null);
console.log("Breaststroke reach, catch, pull, delayed kick, head clearance, smooth idle and walking reset passed",handRange,kickRange,maxStep);
