import assert from "node:assert/strict";
import {R,T} from "../tools/scene.mjs";
import {populateAnimals,animals,updateAnimals,react} from "../animals.js";
populateAnimals();
assert.equal(animals.length,25);
for(const a of animals){
  const r=a.deer?.65:a.sheep?.63:a.dog?.43:.2;
  for(let i=0;i<=40;i++){
    const x=a.x+a.dx*i/40+(a.dog?.55:a.sheep?.24:0)*Math.sin(i/40*Math.PI*2+a.id),z=a.z+a.dz*i/40,y=T.floorHeight(x,z);
    if(!a.crow){
      assert(T.canExplore({x,z})&&!T.InRiver({x,z}));
      const hit=R.solids.find(b=>Math.abs(x-b.p.x)<b.h.x+r&&Math.abs(z-b.p.z)<b.h.z+r&&b.p.y+b.h.y>y+.12&&b.p.y-b.h.y<y+1.25);
      assert(!hit,a.kind+" "+a.id+" "+hit?.name);
    }
    updateAnimals(1800000000000+i*1000,.03,R.V(x+7,y,z),()=>{});
    assert(a.root.isEnabled()&&a.root.position.asArray().every(Number.isFinite));
    for(const {hip,knee} of a.legs)assert(Number.isFinite(hip.rotation.x+knee.rotation.x));
    assert(Number.isFinite(a.skull.rotation.x+a.head.rotation.y+a.body.position.y));
  }
}
const deer=animals.find(a=>a.deer);
let fled=false;
updateAnimals(1800000041000,.03,deer.root.position.clone(),()=>fled=true);
assert(fled);
console.log("Animal routes, animations and deer alert passed");

// Exercise the generated audio without requiring a sound device.
const {audio}=await import("../audio.js");
const ctx={
  state:"running",currentTime:1,
  createBuffer:(_,length)=>{const samples=new Float32Array(length);return {getChannelData:()=>samples};},
  createBufferSource:()=>({playbackRate:{},connect(){},start(){}}),
  createGain:()=>({gain:{},connect(){}})
};
const mix={context:ctx};
for(const name of ["cat","dog","sheep","crow","hen","deer","horse","snort","purr"]){
  audio.animal(name,1,0,false,mix);
  const data=mix.calls.get(name).getChannelData(0);
  assert(data.every(n=>Number.isFinite(n)&&Math.abs(n)<1));
  assert(data.some(n=>Math.abs(n)>.05));
  ctx.currentTime+=20;
}
console.log("Animal voices passed");
