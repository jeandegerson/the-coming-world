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
  if(cook.onSite){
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
