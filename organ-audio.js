// Sound only when a human presses a note; no score, accompaniment or generated
// composition. The rank voice can be replaced with sampled single pipes later.
import {ORGAN,ORGAN_KEYS,pipeFrequency,hasNote,noteCount} from './organ-spec.js';
// Stone nave approximation (10 × 18 × 8 m). This is a room impulse
// response/filter, not a sound recording. A dense, frequency-dependent
// decay avoids distinct digital echoes and leaves fast ornaments intelligible.
export const CHURCH_ROOM=Object.freeze({length:18,width:10,height:8,rt60:3.1,tail:3.65});
export function churchResponse(rate){
 const n=Math.ceil(CHURCH_ROOM.tail*rate),channels=[new Float32Array(n),new Float32Array(n)];
 for(let c=0;c<2;c++){
  let seed=8173+c*7027,low=0,mid=0;const out=channels[c];
  const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296*2-1;};
  // Slightly asymmetric early reflections from stone sidewalls, vault and far wall.
  for(const [ms,amp] of [[13,.21],[24,.17],[38,.14],[49,.11],[65,.10],[83,.085],[108,.065],[132,.04]]){
   const start=Math.round(rate*(ms+(c?2.4:-1.3))/1000);
   for(let j=0;j<Math.min(Math.ceil(rate*.006),n-start);j++)out[start+j]+=rand()*amp*Math.exp(-j/(rate*.0018));
  }
  for(let i=Math.floor(rate*.055);i<n;i++){
   const t=i/rate-.055,white=rand();low+=Math.min(1,3000/rate)*(white-low);mid+=Math.min(1,13000/rate)*(white-mid);
   const entry=Math.min(1,t/.065),bass=Math.exp(-6.908*t/CHURCH_ROOM.rt60),treble=Math.exp(-6.908*t/1.55);
   out[i]+=entry*(.64*low*bass+.36*(mid-low)*treble);
  }
  const energy=Math.sqrt(out.reduce((sum,v)=>sum+v*v,0));
  for(let i=0;i<n;i++)out[i]*=.96/Math.max(.001,energy);
 }
 return channels;
}
const roomCache=new WeakMap();
function roomImpulse(c){
 let buffer=roomCache.get(c);if(buffer)return buffer;
 // ConvolverNode requires an impulse at the exact audio context rate.
 const rate=c.sampleRate||44100,data=churchResponse(rate);
 buffer=c.createBuffer(2,data[0].length,rate);
 for(let i=0;i<2;i++)buffer.getChannelData(i).set(data[i]);
 roomCache.set(c,buffer);return buffer;
}
export function acousticMix(dist,inside){
 const level=Math.max(0,1-dist/ORGAN.range);
 return {dry:inside?(.22/(1+dist*.17))*level:.035*level*level,
  wet:inside?.92*level**.65:.19*level*level,
  cutoff:inside?5450:1200,panScale:inside?.72:.8};
}
export class PipeOrgan {
 constructor(route){this.route=route;this.voices=new Map();this.mask=0;this.bus=null;}
 ensure(){
  if(this.bus)return true;
  const scene=this.route(); if(!scene||scene.context.state!=='running')return false;
  this.ctx=scene.context;const c=this.ctx;
  this.bus=c.createGain();this.bus.gain.value=.46;
  this.pressure=c.createGain(); this.pressure.gain.value=1;
  this.filter=c.createBiquadFilter();this.filter.type='lowpass';this.filter.frequency.value=5500;
  this.spatial=c.createStereoPanner?.()||c.createGain();
  this.dry=c.createGain();this.wet=c.createGain();this.dry.gain.value=.16;this.wet.gain.value=.85;
  this.bus.connect(this.pressure).connect(this.filter);
  this.filter.connect(this.spatial).connect(this.dry).connect(scene.master);
  // The diffuse church field is stereo and independent of direct sound pan.
  this.room=c.createConvolver();this.room.normalize=false;this.room.buffer=roomImpulse(c);
  this.filter.connect(this.room).connect(this.wet).connect(scene.master);
  this.noise=c.createBufferSource();this.noise.buffer=scene.noise;this.noise.loop=true;
  this.breathFilter=c.createBiquadFilter();this.breathFilter.type='bandpass';this.breathFilter.frequency.value=1250;this.breathFilter.Q.value=.65;
  this.breath=c.createGain();this.breath.gain.value=0;
  this.noise.connect(this.breathFilter).connect(this.breath).connect(this.bus);this.noise.start();

  const harmonic=new Float32Array([0,1,.19,.22,.085,.047,.015,.022]);
  this.wave=c.createPeriodicWave(new Float32Array(harmonic.length),harmonic,{disableNormalization:false});
  return true;
 }
 on(id){
  if(this.voices.has(id)||!this.ensure())return;
  clearTimeout(this.idle);this.idle=null;
  const k=ORGAN_KEYS[id];if(!k)return;
  const c=this.ctx,t=c.currentTime,base=pipeFrequency(k.note),ranks=k.row===2?ORGAN.pedalRanks:ORGAN.ranks;
  const nodes=[];this.voices.set(id,nodes);
  for(let i=0;i<ranks.length;i++){
   const rank=ranks[i],osc=c.createOscillator(),g=c.createGain();
   const f=base*rank.ratio;
   // Identical nominal tuning, modest per-pipe voicing and attack differences.
   osc.setPeriodicWave(this.wave);osc.frequency.value=f;osc.detune.value=0;
   const strength=rank.amp*(.92+.10*Math.sin(id*2.13+i*4.19))*.095;
   const attack=.026+Math.min(.052,95/f)+.006*(i%3);
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(strength*.7,t+attack*.45);
   g.gain.linearRampToValueAtTime(strength,t+attack);
   nodes.push([osc,g]);osc.connect(g).connect(this.bus);osc.start(t);
  }
 }
 off(id,quick=false){
  const nodes=this.voices.get(id);if(!nodes)return;
  this.voices.delete(id);const t=this.ctx.currentTime;
  for(const [osc,g] of nodes){
   try{
    let held=false;try{if(g.gain.cancelAndHoldAtTime){g.gain.cancelAndHoldAtTime(t);held=true;}}catch{}
    if(!held){const value=g.gain.value;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(value,t);}
    g.gain.setTargetAtTime(0,t,quick?.008:.031);
   }catch{try{g.gain.value=0;}catch{}}
   const disconnect=()=>{try{g.disconnect();}catch{}try{osc.disconnect();}catch{}};
   try{osc.onended=disconnect;osc.stop(t+(quick?.067:.18));}catch{disconnect();}
  }
 }
 update(mask,wind,dist,inside,pan){
  this.mask=mask;
  if(!mask&&!this.bus)return;
  if(!this.ensure())return;
  const c=this.ctx,t=c.currentTime,level=Math.max(0,1-dist/ORGAN.range);
  this.bus.gain.setTargetAtTime(.68/Math.sqrt(Math.max(1,noteCount(mask)*.65)),t,.035);
  this.breath.gain.setTargetAtTime(mask?.005*Math.sqrt(noteCount(mask)):0,t,.06);
  this.pressure.gain.setTargetAtTime(Math.pow(Math.max(0,wind),.65),t,.12);
  const mix=acousticMix(dist,inside);
  this.filter.frequency.setTargetAtTime(mix.cutoff*(0.55+.45*wind),t,.12);
  this.dry.gain.setTargetAtTime(mix.dry,t,.15);
  this.wet.gain.setTargetAtTime(mix.wet,t,.17);
  this.spatial.pan?.setTargetAtTime(Math.max(-1,Math.min(1,pan))*mix.panScale,t,.12);
  for(const k of ORGAN_KEYS){if(hasNote(mask,k.id)&&level>0)this.on(k.id);else this.off(k.id);}
  if(!mask)this.cleanupLater();
 }
 cleanupLater(){
  if(!this.bus||this.idle)return;this.idle=setTimeout(()=>{
   this.idle=null;if(this.mask||this.voices.size)return;
   try{this.noise.stop();}catch{}
   this.reset();
  },(CHURCH_ROOM.tail+.35)*1000);
 }
 reset(){
  clearTimeout(this.idle);this.idle=null;this.mask=0;
  for(const nodes of this.voices.values())for(const [osc,g] of nodes){try{osc.stop();}catch{}try{osc.disconnect();g.disconnect();}catch{}}
  this.voices.clear();try{this.noise?.stop();}catch{}
  for(const node of [this.noise,this.breathFilter,this.breath,this.bus,this.pressure,this.filter,this.spatial,this.dry,this.wet,this.room])try{node?.disconnect();}catch{}
  this.bus=this.noise=this.breath=this.wave=null;
 }
 silence(){this.mask=0;for(const k of this.voices.keys())this.off(k,true);if(this.breath)try{this.breath.gain.setTargetAtTime(0,this.ctx.currentTime,.04);}catch{}this.cleanupLater();}

}
