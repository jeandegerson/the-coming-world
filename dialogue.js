import {lines,rareLines} from "./dialogue-lines.js";
export const TALK_REACH=4.1, HEARING=9, TALK_COOLDOWN=5000, RARE_GAP=90000;
const ARBITRATION=600, MAX_AGE=1800, PAUSE=1800, RECOVER=4400;
export const exchange=new Map(); // last accepted exchange per NPC; bounded by the roster
const pending=new Map(),speakers=new Map();
export function textFor(e){
  if(!Number.isInteger(e?.npc)||!Number.isInteger(e.line)||typeof e.rare!=="boolean")return null;
  return (e.rare?rareLines:lines)[e.npc]?.[e.line]??null;
}
export function eligible(npc,who,now){
  return !!lines[npc] && !pending.has(npc) && ![...pending.values()].some(e=>e.id===who) &&
    now-(exchange.get(npc)?.at??-Infinity)>=TALK_COOLDOWN && now-(speakers.get(who)??-Infinity)>=TALK_COOLDOWN;
}
export function chooseLine(npc,who,now,random=Math.random){
  if(!eligible(npc,who,now))return null;
  const prev=exchange.get(npc);
  // Only a new encounter after a quiet interval can reveal a rare thought;
  // repeatedly tapping Talk will never improve the odds.
  const rare=!!rareLines[npc]&&now-(prev?.at??-Infinity)>=RARE_GAP&&
    now-(prev?.rareAt??-Infinity)>=600000&&random()<.05;
  const pool=(rare?rareLines:lines)[npc];
  const choices=pool.map((_,i)=>i).filter(i=>!(prev?.rare===rare&&prev.line===i));
  if(!choices.length)return chooseCommon(npc,prev,random);
  return {npc,rare,line:choices[Math.min(choices.length-1,Math.floor(random()*choices.length))]};
}
function chooseCommon(npc,prev,random){
  const choices=lines[npc].map((_,i)=>i).filter(i=>prev?.rare||prev?.line!==i);
  return {npc,rare:false,line:choices[Math.min(choices.length-1,Math.floor(random()*choices.length))]};
}
export function validExchange(e,now){
  return !!textFor(e)&&typeof e.id==="string"&&[e.at,e.x,e.y,e.z,e.tx,e.tz].every(Number.isFinite)&&
    e.at<=now+200&&now-e.at<=MAX_AGE&&Math.hypot(e.x-e.tx,e.z-e.tz)<=TALK_REACH+.15;
}
const earlier=(a,b)=>a.at-b.at||a.id.localeCompare(b.id)||a.npc-b.npc;
export function enqueue(e,now){
  if(!validExchange(e,now)||now-(exchange.get(e.npc)?.at??-Infinity)<TALK_COOLDOWN||
     now-(speakers.get(e.id)??-Infinity)<TALK_COOLDOWN)return false;
  const prev=pending.get(e.npc);
  if(prev&&earlier(prev,e)<=0)return false;
  pending.set(e.npc,{...e});
  return true;
}
export function flush(now,emit){
  if(!pending.size)return;
  // All clients order near-simultaneous requests identically before rendering.
  for(const e of [...pending.values()].sort(earlier)){
    if(now<e.at+ARBITRATION)continue;
    pending.delete(e.npc);
    const prev=exchange.get(e.npc);
    if(now-e.at>MAX_AGE||e.at-(prev?.at??-Infinity)<TALK_COOLDOWN||
       e.at-(speakers.get(e.id)??-Infinity)<TALK_COOLDOWN)continue;
    // Resolve against the last accepted exchange, never arbitrary text.
    if(prev?.rare===e.rare&&prev.line===e.line)continue;
    if(e.rare&&(e.at-(prev?.at??-Infinity)<RARE_GAP||e.at-(prev?.rareAt??-Infinity)<600000))continue;
    e.rareAt=e.rare?e.at:prev?.rareAt;
    exchange.set(e.npc,e);speakers.set(e.id,e.at);
    emit(e,textFor(e));
  }
  for(const [id,at] of speakers)if(now-at>600000)speakers.delete(id);
}
export function conversation(npc,now){
  const e=exchange.get(npc),age=now-(e?.at??-Infinity)-ARBITRATION;
  return age>=0&&age<PAUSE?e:null;
}
export function routineTime(npc,now){
  const e=exchange.get(npc),age=now-(e?.at??-Infinity)-ARBITRATION;
  if(age<=0||age>=PAUSE+RECOVER)return now;
  return now-(age<PAUSE?age:PAUSE*(1-(age-PAUSE)/RECOVER));
}
