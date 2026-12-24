import {lines,rareLines} from "./dialogue-lines.js";
export const TALK_REACH=4.1, HEARING=9, TALK_COOLDOWN=5000, RARE_GAP=90000;
const ARBITRATION=600, MAX_AGE=1800;
// Stay with the visitor for the entire speech bubble (5.8s after its
// arbitration), rather than walking away or going to bed after 1.8 seconds.
export const TALK_PAUSE=6600, SERVICE_TTL=5200, SERVICE_HEARTBEAT=1500;
const RECOVER=4400;
const stays=new Map(),clocks=new Map();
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
  extendPause(e.npc,e.at,e.at+TALK_PAUSE);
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
    const c=clocks.get(e.npc);if(c)c.until=Math.max(now,...activeEvents(e.npc,now).map(v=>v.until));
    emit(e,textFor(e));
  }
  for(const [id,at] of speakers)if(now-at>600000)speakers.delete(id);
}
// An elapsed-time clock delay is carried over renewals and overlapping
// visitors. Catch up at no more than 1.45x normal speed, even after a long
// visit. This avoids a jump when the NPC was due to go home or to prayer.
function logicalTime(c,now){
  if(!c||now<c.since)return now;
  if(now<=c.until)return c.freeze;
  const delay=c.until-c.freeze,recover=Math.max(RECOVER,delay/.45);
  return now-Math.max(0,delay*(1-(now-c.until)/recover));
}
function extendPause(npc,start,until){
  const c=clocks.get(npc);
  if(c&&start<=c.until){
    if(start<c.since){c.freeze-=c.since-start;c.since=start;}
    c.until=Math.max(c.until,until);return;
  }
  clocks.set(npc,{since:start,freeze:logicalTime(c,start),until});
}
const leaseEnd=e=>e.at+SERVICE_TTL;
function activeEvents(npc,now){
  const out=[];
  for(const e of [exchange.get(npc),pending.get(npc)])if(e&&e.at<=now+200&&now<e.at+TALK_PAUSE)
    out.push({...e,since:e.at,until:e.at+TALK_PAUSE});
  const visitors=stays.get(npc);
  if(visitors){
    for(const [id,e] of visitors){
      if(now>=leaseEnd(e)){visitors.delete(id);continue;}
      if(e.at<=now+200)out.push({...e,until:leaseEnd(e)});
    }
    if(!visitors.size)stays.delete(npc);
  }
  return out;
}
export function validInteraction(e,now){
  if(!Number.isInteger(e?.npc)||!lines[e.npc]||typeof e.id!=="string"||
     !Number.isFinite(e.at)||e.at>now+200||now-e.at>MAX_AGE||
     typeof e.end!=="boolean")return false;
  if(e.end)return true;
  return [e.since,e.x,e.y,e.z,e.tx,e.tz].every(Number.isFinite)&&
    e.since<=e.at&&e.at-e.since<24*3600000&&Math.hypot(e.x-e.tx,e.z-e.tz)<=TALK_REACH+.15;
}
// Signed heartbeats are only a bounded local pause, never a database
// mutation. Each visitor may reserve one NPC; a lost connection expires.
export function acceptInteraction(e,now){
  if(!validInteraction(e,now))return false;
  if(e.end){
    const map=stays.get(e.npc),old=map?.get(e.id);
    if(!old||e.at<old.at)return false;
    map.delete(e.id);
    const c=clocks.get(e.npc);
    if(c)c.until=Math.min(c.until,Math.max(now,...activeEvents(e.npc,now).map(v=>v.until)));
    return true;
  }
  let map=stays.get(e.npc);
  if(!map)stays.set(e.npc,map=new Map());
  const old=map.get(e.id);
  if(old&&leaseEnd(old)>now&&(e.at<old.at||e.since!==old.since||Math.hypot(e.x-old.x,e.y-old.y,e.z-old.z)>.35))return false;
  if(!old&&map.size>=32)return false;
  // A visitor cannot hold several inhabitants at once.
  for(const [id,others] of stays)if(id!==e.npc&&others.has(e.id)){
    const prior=others.get(e.id);
    if(prior.at>e.at)return false;
    others.delete(e.id);
    const c=clocks.get(id);
    if(c)c.until=Math.min(c.until,Math.max(now,...activeEvents(id,now).map(v=>v.until)));
  }
  const anchor=old&&leaseEnd(old)>now?{x:old.x,y:old.y,z:old.z}:null;
  map.set(e.id,{...e,...anchor});
  extendPause(e.npc,e.at,leaseEnd(e));
  return true;
}
export function conversation(npc,now){
  const active=activeEvents(npc,now).sort((a,b)=>a.since-b.since||a.id.localeCompare(b.id));
  if(!active.length)return null;
  // A later visitor may receive a reply, but must not shift the first
  // visitor's physical anchor. Face the most recent speaker when possible.
  const anchor=active[0],speaker=active.filter(e=>e.line!=null).sort((a,b)=>b.at-a.at)[0]||anchor;
  return {...speaker,x:anchor.x,y:anchor.y,z:anchor.z};
}
export function routineTime(npc,now){
  const c=clocks.get(npc),time=logicalTime(c,now);
  if(c&&now>c.until&&time===now)clocks.delete(npc);
  return time;
}
