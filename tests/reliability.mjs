import assert from "node:assert/strict";
import B from "babylonjs";
globalThis.BABYLON=B;
const {world,connect,publish,request,interpolate}=await import("../network.js");
const local="11111111-1111-1111-1111-111111111111", remote="22222222-2222-2222-2222-222222222222";
let heard=0,z=0,dialogues=[],services=[];
let time=10000, status, x=0, sent=0, reads=0, saves=0, lastX, chat=0;
const handlers={}, listeners={};
Date.now=()=>time;
globalThis.document={addEventListener(k,fn){listeners[k]=fn}};
globalThis.window=document;
globalThis.setInterval=()=>{};
const channel={
  on(type,{event},cb){handlers[event]=cb;return this},
  subscribe(fn){status=fn;fn("SUBSCRIBED");return this},
  send(){sent++;return Promise.resolve("ok")},track(){}
};
globalThis.supabase={createClient:()=>({
  auth:{getSession:()=>({data:{session:{}}})},realtime:{setAuth(){}},channel:()=>channel,
  rpc:(_,q)=>({abortSignal(){
    if(q.op==="read")reads++;
    if(q.op==="save"){lastX=q.px;saves++}
    return {data:{id:local,now:time}};
  }})
})};
await connect(()=>({x,z,yaw:0}),{lesson(){heard++},dialogue(e,p){dialogues.push([e,p])},npcService(e,p){services.push([e,p])},inventory(){},status(){},speech(){chat++},note:assert.fail});
const move=(x,t=time)=>handlers.move({payload:{id:remote,t,x,z:0,yaw:0}});
move(0);
time+=1500;
move(.24);
const peer=world.peers.get(remote);
assert.equal(interpolate(peer.samples,time).x,0);
assert.equal(interpolate(peer.samples,time+120).x,.12);
move(1,time-50);
assert.equal(peer.samples.at(-1).x,.24);
handlers.say({payload:{id:remote,text:"hello"}});
assert.equal(chat,1);
time+=3800;
move(25);
assert.equal(peer.samples.length,1);
assert(peer.rejoined);
assert.equal(interpolate(peer.samples,time).x,25);
const flush=()=>new Promise(resolve=>setImmediate(resolve));
await flush();
const initial=reads;
await Promise.all(Array.from({length:50},()=>request("read")));
assert.equal(reads,initial+1);
const writes=Array.from({length:25},()=>request("save"));
x=4;
await Promise.all(writes);
assert.equal(saves,1);assert.equal(lastX,4);
status("CHANNEL_ERROR");
publish(time);
assert.equal(sent,0);
status("SUBSCRIBED");
publish(time);
assert.equal(sent,1);
// Half an hour of simulated movement with a brief interruption every minute.
for(let i=0;i<54000;i++){
  time+=1000/30;
  x=4+Math.sin(i/90)*6;
  if(i%1800===1500)status("CHANNEL_ERROR");
  if(i%1800===1575)status("SUBSCRIBED");
  if(world.online && i%3===0)move(x);
  publish(time);
  if(i%30===0)await flush();
  assert(peer.samples.length<=32);
}
document.hidden=true;
listeners.visibilitychange();
await flush();
assert.equal(lastX,x);
assert(sent>15000&&sent<=18002);
console.log("Reconnect, bounded samples, proximity chat and checkpoints passed",sent,saves);
time+=2000;
handlers.move({payload:{id:remote,x:39,z:135,yaw:0,t:time,item:{sku:"sword"}}});
const tip={payload:{id:remote,key:"opening",x:40,z:136}};
handlers.lesson(tip);assert.equal(heard,0);
x=40;z=136;
handlers.lesson(tip);handlers.lesson(tip);assert.equal(heard,1);
console.log("Nearby lesson delivery, distance and repeat suppression passed");

time+=2000;
handlers.move({payload:{id:remote,x:40,z:136,yaw:0,t:time}});
const n={id:remote,npc:61,line:0,rare:false,at:time,x:41,y:15,z:137,tx:40,tz:136};
handlers["npc-talk"]({payload:n});
assert.equal(dialogues.length,1);
for(const bad of [{...n,line:100},{...n,tx:42.5},{...n,id:local},{...n,at:time-5000},{...n,tx:200}]){
  handlers["npc-talk"]({payload:bad});
}
assert.equal(dialogues.length,1);
console.log("NPC replies use the existing realtime channel; reject unknown phrases, stale, out-of-reach and self-echo events");

const svc={id:remote,npc:1,at:time,since:time,end:false,x:41,y:0,z:137,tx:40,tz:136};
handlers["npc-service"]({payload:svc});assert.equal(services.length,1);
for(const bad of [{...svc,tx:70},{...svc,at:time-6000},{...svc,id:local},{...svc,npc:999},{...svc,tx:38}]){
 handlers["npc-service"]({payload:bad});
}
assert.equal(services.length,1);
handlers["npc-service"]({payload:{id:remote,npc:1,at:time,end:true}});assert.equal(services.length,2);
console.log("Nearby service hold, stale/remote/unknown sender rejection and explicit release passed");
