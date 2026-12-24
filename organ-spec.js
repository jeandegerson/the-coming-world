// Norrlanda: B-flat is a lower key, not an accidental in either keyboard.
// MIDI is an external convention, not the instrument's historical pitch.
export const ORGAN = Object.freeze({
  x:4.18,z:82.675,frontX:3.76,playerX:3.12,playerZ:82.675,
  pumpX:4.05,pumpZ:79.285,pumperX:3.05,pumperZ:79.285,
  pitchC:256,manualMidi:60,pedalMidi:48,range:42,
  ranks:[{ratio:1,amp:.60},{ratio:2,amp:.34},{ratio:3,amp:.21},{ratio:4,amp:.15}],
  pedalRanks:[{ratio:1,amp:.7},{ratio:2,amp:.34}],
  leaseMs:16000,refreshMs:4000,heartbeatMs:650,staleMs:2200,
});
const lower=[0,2,4,5,7,9,10,11,12,14,16,17,19,21];
const names=['C','C♯','D','E♭','E','F','F♯','G','G♯','A','B♭','B♮'];
const name=n=>n>=12?names[n%12].toLowerCase():names[n%12];
export const MANUAL=Object.freeze(Array.from({length:22},(_,n)=>({
  id:n,note:n,name:name(n),row:lower.includes(n)?0:1,
  column:lower.includes(n)?lower.indexOf(n):lower.filter(x=>x<n).length-.5
})));
export const PEDALS=Object.freeze(lower.slice(0,8).map((n,i)=>({id:22+i,note:n-12,name:names[n],row:2,column:i})));
export const ORGAN_KEYS=Object.freeze([...MANUAL,...PEDALS]);
const ratios=[1,2187/2048,9/8,32/27,81/64,4/3,729/512,3/2,6561/4096,27/16,16/9,243/128];
export function pipeFrequency(note,pitch=ORGAN.pitchC){return pitch*2**Math.floor(note/12)*ratios[((note%12)+12)%12];}
export const bit=id=>2**id;
export const hasNote=(mask,id)=>Math.floor(mask/bit(id))%2===1;
export const validMask=mask=>Number.isInteger(mask)&&mask>=0&&mask<2**30;
export const noteCount=mask=>ORGAN_KEYS.reduce((n,k)=>n+(hasNote(mask,k.id)?1:0),0);
export const windStep=(pressure,dt,mask,pumping,helper)=>{
  const consumption=ORGAN_KEYS.reduce((n,k)=>n+(hasNote(mask,k.id)?(k.row===2?1.7:1):0),0);
  return Math.max(0,Math.min(1,pressure+dt*((pumping?.49:helper?.31:0)-(.018+consumption*.026))));
};
export const nearOrgan=(p,r=ORGAN.range)=>Math.hypot(p.x-ORGAN.x,p.z-ORGAN.z)<r;
export const atStation=(p,role)=>Math.hypot(p.x-(role==='play'?ORGAN.playerX:ORGAN.pumperX),p.z-(role==='play'?ORGAN.playerZ:ORGAN.pumperZ))<=1.7;
export function midiKey(note,channel,manual=0,pedal=1){
  if(channel===manual)return MANUAL.find(k=>k.note===note-ORGAN.manualMidi)?.id;
  if(channel===pedal)return PEDALS.find(k=>k.note+12===note-ORGAN.pedalMidi)?.id;
}
export const DEFAULT_KEYS=Object.freeze(Object.fromEntries([
 ...lower.map((n,i)=>[['KeyA','KeyS','KeyD','KeyF','KeyG','KeyH','KeyJ','KeyK','KeyL','Semicolon','Quote','BracketLeft','BracketRight','Backslash'][i],n]),
 ...MANUAL.filter(k=>k.row===1).map((k,i)=>[['KeyQ','KeyW','KeyE','KeyR','KeyT','KeyY','KeyU','KeyI'][i],k.id]),
 ...PEDALS.map((k,i)=>[['KeyZ','KeyX','KeyC','KeyV','KeyB','KeyN','KeyM','Comma'][i],k.id])
]));
export function validOrganPacket(p,now){
 return p&&['play','pump'].includes(p.role)&&typeof p.id==='string'&&typeof p.generation==='string'&&
   Number.isFinite(p.at)&&Math.abs(now-p.at)<5000&&validMask(p.mask)&&
   (p.role==='play'?Number.isFinite(p.wind)&&p.wind>=0&&p.wind<=1&&(!p.edges||Array.isArray(p.edges)&&p.edges.length<=24&&p.edges.every(e=>Array.isArray(e)&&e.length===2&&Number.isFinite(e[0])&&e[0]<=p.at+100&&e[0]>=p.at-1500&&validMask(e[1]))):p.mask===0&&typeof p.pump==='boolean');
}
