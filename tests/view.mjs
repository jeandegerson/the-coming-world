import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import assert from "node:assert/strict";
import B from "babylonjs";const {Vector3}=B;
import {smooth,brook,clearing} from "../woodmap.js";
const source=readFileSync("main.js","utf8");
const view=source.slice(source.indexOf("let followHeight"),source.indexOf('window.addEventListener("item-animation-error"'));
for(const [x,z,expected] of [[0,0,1],[-622,brook(622),0],[-947,183,0],[-300,18,.485]]){
 let sound;
 runInNewContext(view+"\nboom=4.48;view(.033); const before=camera.position.clone(); const startSeat=pos.clone(); seat={}; blend=1;pos.x+=.85;view(.5);if(!camera.position.equalsWithEpsilon(before,.00001))throw Error('Camera moved');",{
  boat:{},activity:{},pos:new Vector3(x,0,z),camera:{},degree:Math.PI/180,pitch:.5,
  sleeping:null,mounted:null,seat:null,rising:null,blend:0,smooth,ease:smooth,
  yaw:0,boom:4,V:(...args)=>new Vector3(...args),f:{root:{setEnabled(){}}},
  T:{RiverCenter:()=>30,riverWidth:()=>8,floorHeight:()=>0,inChurch:()=>false},inChapel:()=>x===-947,
  sheltered:()=>false,brook,clearing,acousticSources:null,world:{now:()=>1},
  audio:{surroundings(){},VillageSoundscape(...args){sound=args}},bubbles:[]
 });
 assert(Math.abs(sound[4]-expected)<.01);
 assert(sound[1]>=0&&sound[1]<=1&&sound[3]>0);
}
console.log("First camera and sound updates passed");
