import {R,T,L} from "../tools/scene.mjs";
import {trips} from "../routes.js";
import {traveler,hold,portion} from "../actors.js";
import assert from "node:assert/strict";
L.populate(trips);
const cook=L.homes[21].worker;
const actions=new Set();
let kitchen=0;
T.Time.deltaTime=.04;
for(let n=0;n<3600;n++){
  L.routines(.04,n*1000);
  actions.add(cook.action);
  for(let id=19;id<=23;id++){
    const w=L.homes[id].worker,p=w.f.root.position;
    if(n>=900&&n<1020){
      assert.equal(w.action,"Meal");assert.equal(w.sit,1);
      assert(Math.abs(Math.abs(p.z-76.1)-.93)<.01);
    }
    if(n>=2748&&n<2928){
      assert.equal(w.action,"Vespers");
      assert.equal(p.x,id<22?-1.25:1.25);
      assert(w.angle*p.x<0 && p.z<87);
    }
    if(id===23&&[2700,2704,2708].includes(n)){
      assert.equal(w.action,"Ringing");assert.equal(p.y,T.bellHeight);
      assert(T.onLanding(p.x,p.z));
    }
    if(n===2975)assert(!w.common);
  }
  if(cook.onSite&&!cook.common){
    const {x,z}=cook.f.root.position;
    assert(Math.abs(x+25)<.01 && z>=81.49 && z<=83.51);
    kitchen++;
  }
}
for(const a of ["Preparing stew","Serving meals","Infusing herbs","Sleeping"])assert(actions.has(a),a);
assert(kitchen>2400);
const f=traveler("ccbb0012");
for(const [sku,remaining] of [["mint",1],["sage",1],["liqueur",180000],["stew",40000]]){
 const i={id:sku,sku,remaining};
 assert.equal(portion(i,null,1),1);
 for(let t=10;t<5000;t+=40){
   T.Animate(f,0);hold(f,i,remaining>1?1:null,t,false);
   assert(!f.failedAction && f.prop);
   assert(f.prop.computeWorldMatrix(true).asArray().every(Number.isFinite));
 }
}
console.log("Kitchen seconds",kitchen,"of 3600, serving, infusion, herbs, eating and drinking passed");
