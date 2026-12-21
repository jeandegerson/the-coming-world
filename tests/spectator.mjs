import assert from "node:assert/strict";
import {R,T} from "../tools/scene.mjs";
import {actors,fallDuration} from "../actors.js";
import {instructor,bout,train,masterPose,spectate} from "../fencing.js";
import {connect,publish,world} from "../network.js";
const local="11111111-1111-1111-1111-111111111111",remote="22222222-2222-2222-2222-222222222222";
const source=instructor(),copy=instructor(),player=R.V(39,15,135),observer=R.V(42,15,135);
const item={sku:"sword",id:"test"};
R.bake();
let now=10000,last;
const handlers={};
const channel={
 on(type,{event},fn){handlers[event]=fn;return this},
 subscribe(fn){fn("SUBSCRIBED");return this},track(){},
 send(msg){if(msg.event==="move")last=JSON.parse(JSON.stringify(msg.payload));return Promise.resolve("ok")}
};
globalThis.document=globalThis.window={addEventListener(){}};
globalThis.setInterval=()=>{};
Date.now=()=>now;
globalThis.supabase={createClient:()=>({
 auth:{getSession:()=>({data:{session:{}}})},realtime:{setAuth(){}},channel:()=>channel,
 rpc:()=>({abortSignal:()=>({data:{id:local,now}})})
})};
await connect(()=>({x:player.x,z:player.z,yaw:0,item,master:masterPose(source,now)}),
 {inventory(){},status(){},note:assert.fail});
source.b=bout(now,()=>.4);
source.b.weapon=item.id;
const seen=new Set();
let steps=0;
for(let i=0;i<128;i++){
 now+=40;T.Time.deltaTime=.04;
 train(source,now,.04,player,0,null,item,()=>{},()=>{},assert.fail,()=>true);
 publish(now);
 if(last&&i>=12){handlers.move({payload:{...last,id:remote}});last=null;steps++}
 if(!steps)continue;
 actors(.04,now,observer);
 assert(spectate(copy,world.peers,observer,now,.04));
 assert(!masterPose(copy,now));
 assert(!copy.f.failedAction);
 seen.add(copy.f.blade?.mode);
}
assert(steps>30&&seen.has("cut")&&seen.has("wind")&&seen.has("guard"));
assert(BABYLON.Vector3.Distance(copy.f.root.position,source.f.root.position)<.95);
const peer=world.peers.get(remote);
peer.last-=2000;
assert(!spectate(copy,world.peers,observer,now,.04));
assert(!copy.watching);
peer.last=performance.now();
source.b=null;source.f.downAt=now;source.fallen=true;source.until=now+fallDuration+1040;
for(let i=0;i<15;i++){
 now+=100;publish(now);handlers.move({payload:{...last,id:remote}});
 actors(.04,now,observer);spectate(copy,world.peers,observer,now,.04);
}
assert(copy.watchBlade&&copy.f.body.position.y<.3);
now+=7000;publish(now);assert.equal(last.master,null);
handlers.move({payload:{...last,id:remote}});actors(.04,now,observer);
assert(!spectate(copy,world.peers,observer,now,.04)&&!copy.watchBlade);
now+=150;
handlers.move({payload:{...last,t:now,id:remote,master:{x:0,z:0,yaw:0,active:true}}});
assert.equal(peer.samples.at(-1).master,null);
console.log("Stationary challenger, late join, shared movement, attacks, fall, disconnect and cleanup passed");
source.fallen=null;source.f.downAt=0;source.until=0;
source.b=bout(now,()=>.4,true);source.b.weapon=item.id;
for(let i=0;i<10;i++){
 now+=100;
 train(source,now,.04,player,0,null,item,()=>{},()=>{},assert.fail,()=>true);
 publish(now);handlers.move({payload:{...last,id:remote}});
 actors(.04,now,observer);
 const visible=spectate(copy,world.peers,observer,now,.04);if(i>=2)assert(visible);
}
assert.equal(copy.f.engaged,true);
source.b=null;
for(let i=0;i<4;i++){
 now+=100;publish(now);handlers.move({payload:{...last,id:remote}});actors(.04,now,observer);
 spectate(copy,world.peers,observer,now,.04);
}
assert(!copy.watching);
console.log("Practice and normal departure passed");
now+=100;
const point={mode:"cut",side:3,power:.8,at:now};
handlers.move({payload:{...last,id:remote,t:now,blade:point,master:{x:40,z:136,yaw:0,blade:point,active:true}}});
assert.equal(peer.samples.at(-1).blade.side,3);
assert.equal(peer.samples.at(-1).master.blade.side,3);
console.log("Player and master thrusts survive multiplayer transport");
