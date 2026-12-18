import assert from 'node:assert/strict';
import {audio} from '../audio.js';
let tick,unlock,ctx,events=[];
const targets=[];
const param=()=>({setValueAtTime(){},exponentialRampToValueAtTime(v,t){assert(v>0&&Number.isFinite(t))},setTargetAtTime(v,t,d){targets.push([v,d])}});
const node=()=>({gain:param(),frequency:param(),delayTime:param(),detune:param(),Q:param(),connect(n){return n},start(t){if(t!==undefined) events.push([t,this.frequency.value])},stop(){}});
globalThis.window={AudioContext:class{constructor(){ctx=this;this.state='running';this.sampleRate=44100;this.currentTime=0;this.createDelay=this.createGain=this.createBiquadFilter=this.createBufferSource=this.createOscillator=node}createBuffer(){return {getChannelData:()=>new Float32Array(10)}}resume(){return Promise.resolve()}}};
globalThis.document={addEventListener(k,f){if(k==='pointerup') unlock=f}};
globalThis.setInterval=f=>{tick=f};
Math.random=()=>process.argv[2]==="2"?.2:.8;
audio.PrepareVillageAudio();unlock();
for(let j=0;j<5400;j++){ctx.currentTime=j*.11;tick()}
events.sort((a,b)=>a[0]-b[0]);
let starts=events.filter(([t],j)=>j===0||t-events[j-1][0]>7);
const repeats=Number(process.argv[2]);
const counts=[64,114,113];
assert(starts.length>=4);
for(let i=0;i<3;i++){
 const notes=events.filter(([t])=>t>=starts[i][0]&&t<starts[i+1][0]);
 assert.equal(notes.length,counts[i]*4*repeats);
}
assert.equal(starts[0][1],starts[3][1]);
console.log(repeats,"plays of each piece with silence between pieces passed");
for(const dry of [false,true,true,false]) audio.VillageSoundscape(0,0,dry);
assert.deepEqual(targets.filter(([,d])=>d===.035||d===.42),[[.007,.42],[0,.035],[.007,.42]]);
