import assert from "node:assert/strict";
import {lines,rareLines,regionalName} from "../dialogue-lines.js";
import B from "babylonjs";
globalThis.BABYLON=B;
const {roster}=await import("../life.js");
import * as a from "../dialogue.js?one";
import * as b from "../dialogue.js?two";
const ids=[...roster.map(r=>r[0]),60,61];
assert.deepEqual(Object.keys(lines).map(Number).sort((x,y)=>x-y),ids.sort((x,y)=>x-y));
assert.equal(new Set(roster.map(r=>r[1])).size,roster.length);
for(const pool of Object.values(lines)){
  assert(pool.length>=3&&pool.every(t=>typeof t==="string"&&t.length<=160));
  assert.equal(new Set(pool).size,pool.length);
}
assert.equal(Object.values(rareLines).flat().length,10);
const time=2000000, e=(npc,id,at,line=0,rare=false)=>({npc,id,at,line,rare,x:0,y:0,z:0,tx:2,tz:0});
assert.equal(a.textFor(e(0,"a",time)),"Come in. You must be soaked.");
assert(!a.validExchange({...e(0,"a",time),tx:5},time));
assert(!a.validExchange(e(0,"a",time,99),time));
assert(!a.validExchange(e(5,"a",time),time));
assert(!a.validExchange(e(0,"a",time-2000),time));
const delivered=[[],[]],first=e(0,"a",time),second=e(0,"b",time+5,1);
a.enqueue(second,time+10);a.enqueue(first,time+15);
b.enqueue(first,time+15);b.enqueue(second,time+17);
a.flush(time+300,()=>assert.fail("too early"));
for(const [i,c] of [a,b].entries()){
  c.flush(time+700,(item,text)=>delivered[i].push([item.id,text]));
  c.enqueue(first,time+750);
  c.flush(time+800,()=>assert.fail("duplicated"));
  assert(!c.eligible(0,"b",time+4000));
  assert(!c.eligible(2,"a",time+4000));
  assert(c.eligible(2,"b",time+4000));
  assert(c.conversation(0,time+1000));
  assert.equal(c.routineTime(0,time+1800),time);
  assert(c.conversation(0,time+6400));
  assert.equal(c.conversation(0,time+6601),null);
  const recovering=c.routineTime(0,time+6800);assert(recovering<time+6800&&recovering>time);
  assert.equal(c.routineTime(0,time+23000),time+23000);
}
assert.deepEqual(delivered[0],delivered[1]);assert.equal(delivered[0].length,1);
assert.equal(delivered[0][0][0],"a");
const repeat=a.chooseLine(0,"a",time+5000,()=>0);
assert(!repeat.rare&&repeat.line!==first.line);
assert(a.enqueue({...repeat,...e(0,"a",time+5000,repeat.line)},time+5000));
a.flush(time+5700,()=>{});
assert(!a.chooseLine(0,"a",time+10000,()=>0).rare,"spam must not roll rare");
const rare=a.chooseLine(0,"a",time+100000,()=>0);
assert(rare.rare);a.enqueue({...e(0,"a",time+100000,rare.line,true)},time+100000);
a.flush(time+100700,()=>{});
assert(!a.chooseLine(0,"a",time+200000,()=>0).rare,"rare encounter cooldown");
let count=0;
for(let i=0;i<1000;i++)if(b.chooseLine(19,"z",time+i,()=>i/1000).rare)count++;
assert.equal(count,50);
console.log("Every existing NPC has individual dialogue; opposite-order multiplayer arbitration, proximity payload, deduplication, 5s cooldown, 5% rare eligibility and pause recovery passed");

// Two visitors holding the same NPC: no position transfer on refresh,
// release one without releasing the other; loss expires automatically.
const service=(id,at,since=at,end=false)=>({npc:1,id,at,since,end,x:0,y:0,z:0,tx:1,tz:0});
const t=time+300000;
for(const d of [a,b]){
 assert(d.acceptInteraction(service("one",t),t));
 assert(d.acceptInteraction(service("two",t+100),t+100));
 for(let x=1500;x<=60000;x+=1500){
   assert(d.acceptInteraction(service("one",t+x,t),t+x));
   assert(d.acceptInteraction(service("two",t+x,t+100),t+x));
   assert.equal(d.routineTime(1,t+x),t);
   assert.equal(d.conversation(1,t+x).x,0);
 }
 assert(!d.acceptInteraction({...service("one",t+60100,t),x:2},t+60100),"cannot shift held NPC");
 assert(d.acceptInteraction(service("one",t+60200,t,true),t+60200));
 assert(d.conversation(1,t+60201));
 assert(d.acceptInteraction(service("two",t+60300,t+100,true),t+60300));
 assert.equal(d.conversation(1,t+60301),null);
 const first=d.routineTime(1,t+60301),next=d.routineTime(1,t+60401);
 assert(next-first<=145.001&&next>first,"bounded recovery after long visit");
 const u=t+300000;
 assert(d.acceptInteraction(service("one",u),u));
 assert(d.conversation(1,u+5000));assert(!d.conversation(1,u+5300));
 assert(!d.acceptInteraction({...service("remote",u),tx:100},u));
 assert(!d.acceptInteraction(service("remote",u-5000),u));
}
console.log("Two concurrent visitors, sixty-second hold, heartbeat anchor integrity, release and lost-connection expiry passed");
