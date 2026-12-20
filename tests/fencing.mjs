import assert from "node:assert/strict";
import {R,T} from "../tools/scene.mjs";
import {instructor,train,think,bout,inWard,contact} from "../fencing.js";
const m=instructor(),p=R.V(40.5,15,135.3),weapon={sku:"sword",id:"mine"};
R.bake();
const notes=[],drops=[],stuns=[];
T.Time.deltaTime=.025;
const run=(now,blade=null,item=weapon)=>train(m,now,.025,p,0,blade,item,(...a)=>stuns.push(a),s=>notes.push(s),id=>drops.push(id),()=>true);
const start=now=>m.b={...bout(now,()=>.4),weapon:weapon.id};
run(0);
assert.equal(m.f.held,"ward-blade");
assert.equal(T.indoorHeight(40.5,136.8,15),15);
assert(!inWard(R.V(39,15,131)));
const wind={mode:"wind",at:0,side:1};
for(const n of [0,4]){
 const b=bout(0,()=>.8);b.next=3000;b.history=Array(n).fill(1);
 think(b,2000,1.6,wind);think(b,2200,1.6,wind);assert(!b.move);
 think(b,2250,1.6,wind);
 assert.equal(b.move?.mode==="guard",n===4);
 if(n)assert.equal(b.move.side,-1);
}
let b=start(1000);
b.mine=b.goal-3;
run(1200,{mode:"cut",at:1000,power:1,side:0});
assert(!m.b&&m.fallen&&!drops.length);
for(let t=1225;t<=6500;t+=25)run(t);
assert(!m.fallen&&m.f.held==="ward-blade");
b=start(6600);
for(let t=6600;t<95000&&m.b;t+=25){
 run(t);
 assert(inWard(m.f.root.position)&&!m.f.failedAction);
}
assert(!m.b&&stuns.length>0);
assert.deepEqual(drops,["mine"]);
start(99000);run(99100,null,null);assert(!m.b);
start(99500);p.z=131;run(99600);assert(!m.b);
const me={x:0,z:0,yaw:0},foe={x:0,z:1.5,yaw:Math.PI};
b=bout(0);b.move={mode:"cut",at:0,power:.7,side:1};
contact(b,200,me,foe,{mode:"guard",at:50,side:-1},assert.fail);
assert.equal(b.move.mode,"stun");assert.equal(b.theirs,0);
console.log("Master of arms passed",notes);
