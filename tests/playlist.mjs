import assert from 'node:assert/strict';
import {audio,pieces,pianoBar} from '../audio.js';
let tick,unlock,ctx,events=[];
const targets=[], bowed=[];
const param=()=>({linearRampToValueAtTime(v,t){assert(Number.isFinite(v+t))},setValueCurveAtTime(a,t,d){assert(a.every(Number.isFinite)&&d>0)},setValueAtTime(){},exponentialRampToValueAtTime(v,t){assert(v>0&&Number.isFinite(t))},setTargetAtTime(v,t,d){targets.push([v,d])}});
const node=()=>({gain:param(),frequency:param(),delayTime:param(),detune:param(),Q:param(),connect(n){return n},setPeriodicWave(w){this.wave=w},start(t){if(t!==undefined) (this.wave?bowed:events).push([t,this.frequency.value])},stop(){}});
globalThis.window={AudioContext:class{constructor(){ctx=this;this.state='running';this.sampleRate=44100;this.currentTime=0;this.createDelay=this.createGain=this.createBiquadFilter=this.createBufferSource=this.createOscillator=node}createPeriodicWave(r,i){return i}createBuffer(){return {getChannelData:()=>new Float32Array(10)}}resume(){return Promise.resolve()}}};
globalThis.document={addEventListener(k,f){if(k==='pointerup') unlock=f}};
globalThis.setInterval=f=>{tick=f};
Math.random=()=>process.argv[2]==="2"?.2:.8;
audio.PrepareVillageAudio();unlock();
for(let j=0;j<31000;j++){ctx.currentTime=j*.11;tick()}
bowed.sort((a,b)=>a[0]-b[0]);
events.sort((a,b)=>a[0]-b[0]);
let starts=events.filter(([t],j)=>j===0||t-events[j-1][0]>7);
const repeats=Number(process.argv[2]);
const counts=pieces.map((piece,t)=>{
 if(!t)return 64;
 let count=0;
 piece.bars.forEach((_,i)=>pianoBar(t,i,()=>count++));
 return count;
});
assert(starts.length>=13);
const ids=starts.map(([,hz])=>[45,38,39,41,47,37].indexOf(Math.round(69+12*Math.log2(hz/440))));
for(let i=0;i<12;i++){
 const id=ids[i];
 assert.notEqual(id,ids[i+1]);
 const notes=events.filter(([t])=>t>=starts[i][0]&&t<starts[i+1][0]);
 assert.equal(notes.length,counts[id]*4*repeats);
 const strings=bowed.filter(([t])=>t>=starts[i][0]&&t<starts[i+1][0]);
 const expected=notes.slice(counts[id]*4).filter((_,j)=>j%4===0);
 assert.deepEqual(strings,expected.flatMap(n=>[n,n]));
}
const first=ids.slice(0,6), second=ids.slice(6,12);
assert.notDeepEqual(first,second);
for(const cycle of [first,second])assert.deepEqual(cycle.sort(),[0,1,2,3,4,5]);
console.log(repeats,"plays of each piece with silence between pieces passed");
for(const dry of [false,true,true,false]) audio.VillageSoundscape(0,0,dry);
assert.deepEqual(targets.filter(([,d])=>d===.55),[[.007,.55],[.007*.24,.55],[.007,.55]]);
// Exercise voice timing and the limit on simultaneous chat without speakers.
const stops=[];
const voiceNode=()=>{
  const n=node();
  for(const p of [n.gain,n.frequency])Object.assign(p,{
    linearRampToValueAtTime(v,t){assert(Number.isFinite(v+t));},
    cancelScheduledValues(){}
  });
  n.stop=t=>stops.push(t);
  return n;
};
const scene={master:{},context:{state:"running",currentTime:0,createGain:voiceNode,
  createBiquadFilter:voiceNode,createOscillator:voiceNode}};
audio.chat("a"," ",0,scene);
audio.chat("b","hi",9,scene);
assert.equal(stops.length,0);
for(const len of [2,20,60])audio.chat(len,"x".repeat(len),1,scene);
assert(stops[0]<.4 && stops[1]>1 && stops[1]<2 && stops[2]>3);
audio.chat(160,"x".repeat(160),0,scene);
assert.equal(scene.speakers.size,3);
assert(!scene.speakers.has(2) && stops.at(-1)>8 && stops.at(-1)<9);
audio.chat(160,"hi",0,scene);
assert.equal(scene.speakers.size,3);
assert(stops.at(-1)<.4);
console.log("Chat duration, range, replacement and overlap limits passed");
audio.VillageSoundscape(2,0,true);
const beforeChurch=events.length+bowed.length;
for(let i=0;i<180;i++){ctx.currentTime+=.1;tick()}
assert.equal(events.length+bowed.length,beforeChurch);
audio.VillageSoundscape(0,0,false);
for(let i=0;i<1200;i++){ctx.currentTime+=.1;tick()}
assert(events.length+bowed.length>beforeChurch);
console.log("Silent church and playlist return passed");
const origin={x:0,y:0,z:0};
const level=open=>audio.indoorRain(origin,[{...origin,open}],[]);
assert(level(0)>0&&level(0)<level(.5)&&level(.5)<level(1)&&level(1)<1);
assert(audio.indoorRain(origin,[],[{...origin,y:1.3}])>level(0));
const gains=()=>targets.filter(([,d])=>d===.65).at(-1)[0];
audio.VillageSoundscape(0,.65,false);
const bank=gains();
audio.VillageSoundscape(0,.65,true);
const sheltered=gains();
audio.VillageSoundscape(0,.65,true,.9);
assert(sheltered>0&&sheltered<gains()&&gains()<bank);
audio.VillageSoundscape(0,0,false);
assert.equal(gains(),0);

// Repeat the simulation with the actual asset paths and a mock Web Audio decoder.
const {readFileSync}=await import("node:fs");
const loads=[],performances=[];
globalThis.fetch=async path=>{
  const id=Number(path.match(/distant-(\d)\.mp3$/)[1]);
  const bytes=readFileSync(new URL("../"+path,import.meta.url));
  assert(bytes.length>400000);
  loads.push(id);
  return {ok:true,arrayBuffer:async()=>({id})};
};
const Base=window.AudioContext;
window.AudioContext=class extends Base{
 constructor(){
  super();
  this.createBufferSource=()=>({...node(),start(t,offset){
   if(t!==undefined)performances.push([this.buffer.id,t,offset]);
  }});
 }
 async decodeAudioData(data){return data}
};
const sampled=(await import("../audio.js?sampled")).audio;
events=[];bowed.length=0;
sampled.PrepareVillageAudio();unlock();
for(let i=0;i<16000;i++){ctx.currentTime=i*.11;tick();await Promise.resolve()}
assert.equal(events.length,0);
assert.equal(new Set(loads.slice(0,6)).size,6);
for(let i=0;i<6;i++){
 for(let j=0;j<repeats;j++){
  const k=i*repeats+j;
  const [id,t,offset]=performances[k];
  assert.equal(id,loads[i]);assert.equal(offset,0);
  const end=performances[k+1][1];
  const voices=bowed.filter(([at])=>at>=t&&at<end);
  assert.equal(voices.length,j?counts[id]*2:0);
  if(j)assert.equal(voices[0][0],t);
 }
}
console.log("Six sampled piano tracks, solo entrances and synced string repeats passed");

// Drive natural endings and a mid-piece exit through the real soundscape switch.
const innStarts=[];
globalThis.fetch=async path=>{
 const data=readFileSync(new URL("../"+path,import.meta.url));
 assert(data.length>400000);
 return {ok:true,arrayBuffer:async()=>({path,duration:data.length/14000})};
};
ctx.createBufferSource=()=>({...node(),start(t,offset){
 if(this.buffer.path)innStarts.push({node:this,t,offset,path:this.buffer.path});
}});
async function step(seconds){
 ctx.currentTime+=seconds;
 tick();
 await new Promise(resolve=>setImmediate(resolve));
}
audioSwitch(1);
function audioSwitch(mode){sampled.VillageSoundscape(mode,0,true)}
await step(.11);await step(.11);
assert.equal(innStarts.length,1);
await step(5);
audioSwitch(0);await step(.11);
innStarts[0].node.onended();
audioSwitch(1);await step(.11);await step(.11);
assert.equal(innStarts[1].path,innStarts[0].path);
assert(Math.abs(innStarts[1].offset-5)<.2);
for(let i=1;i<7;i++){
 const {node,t,offset}=innStarts[i];
 ctx.currentTime=t+node.buffer.duration-offset;
 node.onended();
 await step(.1);await step(.1);
 assert.equal(innStarts.length,i+1);
 await step(7);
 assert.notEqual(innStarts[i].path,innStarts[i+1].path);
}
for(const i of [1,4])assert.equal(new Set(innStarts.slice(i,i+3).map(s=>s.path)).size,3);
audioSwitch(2);await step(.11);
innStarts.at(-1).node.onended();
await step(10);
assert.equal(innStarts.length,8);
console.log("Inn playlist, re-entry, pauses and church exit passed");
