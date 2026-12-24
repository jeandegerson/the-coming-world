// Sound only when a human presses a note; no score, accompaniment or generated
// composition. The rank voice can be replaced with sampled single pipes later.
import {ORGAN,ORGAN_KEYS,pipeFrequency,hasNote,noteCount} from './organ-spec.js';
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
  this.dry=c.createGain();this.wet=c.createGain();this.dry.gain.value=.65;this.wet.gain.value=.32;
  this.bus.connect(this.pressure).connect(this.filter).connect(this.spatial);
  this.spatial.connect(this.dry).connect(scene.master);
  // Reuse the game's noise buffer as an excitation for a short church tail.
  // Several progressively quieter reflections, no recording or melody.
  this.taps=[];const taps=[.043,.079,.127,.191,.289,.433,.607,.829,1.13,1.49];
  for(const [i,t] of taps.entries()){
   const delay=c.createDelay(1.7),g=c.createGain();
   delay.delayTime.value=t;g.gain.value=.29*Math.exp(-t*1.9);
   this.spatial.connect(delay).connect(g).connect(this.wet);this.taps.push(delay,g);
  }
  this.wet.connect(scene.master);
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
  const nodes=[];
  for(let i=0;i<ranks.length;i++){
   const rank=ranks[i],osc=c.createOscillator(),g=c.createGain();
   const f=base*rank.ratio;
   // Identical nominal tuning, modest per-pipe voicing and attack differences.
   osc.setPeriodicWave(this.wave);osc.frequency.value=f;osc.detune.value=0;
   const strength=rank.amp*(.92+.10*Math.sin(id*2.13+i*4.19))*.095;
   const attack=.026+Math.min(.052,95/f)+.006*(i%3);
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(strength*.7,t+attack*.45);
   g.gain.linearRampToValueAtTime(strength,t+attack);
   osc.connect(g).connect(this.bus);osc.start(t);nodes.push([osc,g]);
  }
  this.voices.set(id,nodes);
 }
 off(id,quick=false){
  const nodes=this.voices.get(id);if(!nodes)return;
  this.voices.delete(id);const t=this.ctx.currentTime;
  for(const [osc,g] of nodes){
   if(g.gain.cancelAndHoldAtTime)g.gain.cancelAndHoldAtTime(t);
   else{const value=g.gain.value;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(value,t);}
   g.gain.setTargetAtTime(0,t,quick?.008:.031);
   osc.stop(t+(quick?.067:.18));osc.onended=()=>{g.disconnect();osc.disconnect();};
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
  this.filter.frequency.setTargetAtTime((inside?6200:1450)*(0.55+.45*wind),t,.12);
  this.dry.gain.setTargetAtTime(level*level*(inside?.9:.18),t,.15);
  this.wet.gain.setTargetAtTime(level*(inside?.6:.17),t,.17);
  this.spatial.pan?.setTargetAtTime(Math.max(-1,Math.min(1,pan)),t,.12);
  for(const k of ORGAN_KEYS){if(hasNote(mask,k.id)&&level>0)this.on(k.id);else this.off(k.id);}
  if(!mask)this.cleanupLater();
 }
 cleanupLater(){
  if(!this.bus||this.idle)return;this.idle=setTimeout(()=>{
   this.idle=null;if(this.mask||this.voices.size)return;
   try{this.noise.stop();}catch{}
   for(const node of [this.noise,this.breathFilter,this.breath,this.bus,this.pressure,this.filter,this.spatial,this.dry,this.wet,...this.taps])node.disconnect();
   this.bus=null;
  },2200);
 }
 silence(){this.mask=0;for(const k of this.voices.keys())this.off(k,true);if(this.breath)this.breath.gain.setTargetAtTime(0,this.ctx.currentTime,.04);this.cleanupLater();}

}
