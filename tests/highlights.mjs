import B from "babylonjs";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
globalThis.BABYLON=B;
const R=await import("../render.js"),v=R.V;
const scene=new B.Scene(new B.NullEngine()),shade=R.renderer(scene),camera=new B.FreeCamera("View",v(0,1.46,-4.48),scene);
const wood=R.Surface("Timber",[96,73,49],2),iron=R.Surface("Iron",[78,82,89],0);
const finish=R.building([0,0,2.3,2.7,2.2],{label:"Test house"});
const hinge=R.Joint(null,"Oak door",v(-.75,0,-2.7));
const leaf=R.Block("Plank door",v(.75,1.15,0),v(1.50,2.3,.09),wood,false,hinge);
leaf.action={door:"test"};
R.Block("Strap",v(.40,.33,.06),v(.65,.08,.024),iron,false,hinge);
R.Block("Strap",v(.40,1.97,.06),v(.65,.08,.024),iron,false,hinge);
R.Block("Front wall",v(1.6,1.15,-2.7),v(1.5,2.3,.2),wood,true);
finish();R.bake();
const source=hinge.getChildMeshes().find(m=>m.name==="Plank door"),baseline=Array.from(source.getVerticesData("color"),Math.fround);
for(let i=0;i<48;i++)shade(i,v(),1.04,.033);
const clones=hinge.getChildMeshes();
assert(clones.some(m=>m.name==="Foreground scenery"&&m.geometry===source.geometry),"cutaway generates an actual shared-geometry door clone");
function verifyNormal(msg){assert.deepEqual(Array.from(source.getVerticesData("color"),Math.fround),baseline,msg);}
function verifyHighlighted(){const c=source.getVerticesData("color");for(let i=0;i<c.length;i++)assert(Math.abs(c[i]-baseline[i]*(i%4===3?1:1.06))<.000002,"highlight not bounded");}
for(let i=0;i<260;i++){
 // Deliberately reproduce the previous call sequence: the opaque door
 // and its transparent cutaway clone both request the same highlight.
 const clear=clones.map(m=>R.brighten(m));
 verifyHighlighted();
 for(const unset of clear)unset?.();
 verifyNormal("door brightness accumulated on selection "+i);
}
console.log("260 repeated actual door/cutaway highlights restore the exact authored pigments");
// Disjoint and overlapping vertex ranges (e.g. tree tiles) must restore
// independently, in either order, and never double-brighten overlap.
const g=source.geometry,ghost=clones.find(m=>m.name==="Foreground scenery"&&m.geometry===g);
for(const reverse of [false,true]){
 const a=R.brighten(source,0,16),b=R.brighten(ghost,8,24);
 const values=source.getVerticesData("color");for(let i=0;i<24;i++)assert(Math.abs(values[i]-baseline[i]*(i%4===3?1:1.06))<.000002);
 (reverse?b:a)();
 const remaining=source.getVerticesData("color");
 for(let i=0;i<24;i++){const on=reverse?i<16:i>=8;assert(Math.abs(remaining[i]-baseline[i]*(on&&i%4!==3?1.06:1))<.000002);}
 (reverse?a:b)();verifyNormal("overlap restored");
 (reverse?a:b)();verifyNormal("release is idempotent");
}
// Now exercise the actual production selection code and verify that it
// only calls brighten once for each underlying shared geometry.
const main=readFileSync("main.js","utf8");
const calls=[],ctx={T:{doors:[{id:"test",hinge}]},targets:R.targets,
 brighten:m=>{calls.push(m.geometry);return R.brighten(m);}};
runInNewContext(main.slice(main.indexOf("let litTarget=null"),main.indexOf("let tapped=null")),ctx);
for(let i=0;i<75;i++){
 calls.length=0;ctx.highlightTarget({door:"test"});
 assert.equal(new Set(calls).size,calls.length);
 verifyHighlighted();
 ctx.highlightTarget(null);verifyNormal("actual selection restoration");
}
// Disposing a transient duplicate cannot strand its colour on the remaining
// physical door, even if the duplicate originally acquired the highlight.
const disposable=source.clone("temporary ghost",hinge,true);
const clear=R.brighten(disposable);disposable.dispose();clear();verifyNormal("shared buffer survives clone disposal");
camera.position.set(0,1.46,4.48);
for(let i=0;i<48;i++)shade(60+i,v(),1.04,.033);
assert.equal(Math.abs(source.getVerticesData("uv3")?.[0]||0),0);
verifyNormal("camera cutaway restores independently");
console.log("Overlapping highlights, arbitrary restoration order, idempotent release and cutaway independence passed");
