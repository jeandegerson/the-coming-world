import {audio} from "../audio.js";
import assert from "node:assert/strict";
const voices=[],filters=[];
const param=()=>({setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}});
const node=()=>({connect(n){return n}});
const context={state:"running",currentTime:1,
 createBuffer(_,n){const data=new Float32Array(n);return {getChannelData:()=>data}},
 createBiquadFilter(){const f={...node(),frequency:param(),Q:{}};f.frequency.setValueAtTime=v=>filters.push(v);return f},
 createGain:()=>({...node(),gain:param()}),
 createBufferSource:()=>({...node(),playbackRate:{},start(){if(this.buffer)voices.push(this.buffer.getChannelData())}})};
const scene={context};
audio.swordImpact("block",1,scene);assert(!voices.length&&Math.max(...filters)>4000);
filters.length=0;context.currentTime++;
audio.swordImpact("hit",1,scene);assert(Math.max(...filters)<1900);
assert.equal(voices.length,0);
console.log("Blade ring and body thud without voice passed");
for(const name of ["flick","cleave","bootSkid","slideSteel","yardReturn","bladePress"]){
 filters.length=0;context.currentTime++;
 audio.cue(name,.5,scene);
 assert(filters.length>=2&&filters.every(Number.isFinite));
}
context.currentTime++;
audio.swordImpact("lock",1,scene,true);
assert.equal(scene.lastCue.get("yardReturn"),context.currentTime);
assert.equal(scene.lastCue.get("bladePress"),context.currentTime);
