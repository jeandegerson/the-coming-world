import assert from "node:assert/strict";
import B from "babylonjs";globalThis.BABYLON=B;
const {world,connect,request,physical,nourishment,spendEffort}=await import("../network.js");
let n=100,ack=0,x=0,drop=false,status,writes=0,now=Date.now(),lines=0;
const storage=new Map(),calls=[];
globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
globalThis.document={hidden:false,addEventListener(){}};
globalThis.window={addEventListener(){}};
globalThis.setInterval=()=>{};
const channel={on(){return this},subscribe(fn){status=fn;fn("SUBSCRIBED");return this},send(){return Promise.resolve("ok")},track(){}};
globalThis.supabase={createClient:()=>({
 auth:{getSession:()=>({data:{session:{}}})},realtime:{setAuth(){}},channel:()=>channel,
 rpc:(_,q)=>({abortSignal(){
  calls.push(q);
  if(q.target.startsWith("!n:")){
   const t=Number(q.target.split(":")[1]);
   if(t>ack){n=Math.max(0,n-(t-ack)/1000);ack=t;writes++;}
  }
  if(drop){drop=false;return {error:{message:"simulated lost acknowledgment"}}}
  return {data:{id:"player",now,nourishment:n,maxLoss:.1,effortMilli:ack,nourished:0}};
 }})
})};
await connect(()=>({x,z:0,yaw:0}),{note(){},status(){},inventory(){},nourished(){lines++}});
await request("read");
assert.equal(nourishment(),100);assert.equal(physical(),1);
spendEffort(25);assert.equal(nourishment(),75);assert.equal(physical(),.975);
await request("save");assert.equal(nourishment(),75);assert.equal(ack,25000);
spendEffort(25);drop=true;await request("save");assert.equal(nourishment(),50);assert.equal(ack,50000);assert.equal(writes,2);
assert.equal(lines,0);assert.equal(calls.filter(q=>q.target.startsWith("!n:50000:")).length,2);
status("CHANNEL_ERROR");spendEffort(10);assert.equal(nourishment(),50);
status("SUBSCRIBED");await request("read");assert.equal(nourishment(),50);
document.hidden=true;spendEffort(10);assert.equal(nourishment(),50);
document.hidden=false;
spendEffort(25);const swing=request("swing","123:3");spendEffort(.24);await swing;
assert.equal(calls.find(q=>q.op==="swing").target,"!n:75000:123:3"); // attack snapshot before its own cost
assert(Math.abs(nourishment()-24.76)<.001);
await request("save");assert.equal(ack,75240);assert.equal(writes,4);
console.log("Client effort batching, loss/retry idempotency, offline and background protection, swing strength snapshot and reconnect passed");
