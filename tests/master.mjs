import assert from "node:assert/strict";
import {R,T} from "../tools/scene.mjs";
import {instructor,bout,train,think,contact,advice,lessons,coach} from "../fencing.js";
import {bladeDuration} from "../actors.js";
const weapon={id:"s",sku:"sword"},m=instructor(),p=R.V(40.5,15,135.32);
R.bake();
function rng(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
function duel(seed,mode,practice=false){
 const messages=[];
 m.say=key=>{assert(practice);assert(lessons[key]);messages.push(key)};
 const b=m.b={...bout(0,rng(seed),practice),weapon:weapon.id};
 m.until=m.saluteAt=m.f.downAt=m.pace=0;
 m.fallen?.dispose();m.fallen=null;
 const q=m.f.root.position;q.set(40.5,15,136.8);m.f.root.rotation.y=Math.PI;
 const dt=T.Time.deltaTime=.04;
 let blade=null,next=1300,release,drop=false,answer=null;
 for(let t=0;t<120000&&m.b;t+=40){
  if(t>=next&&mode!=="guard"){
   blade={at:t,mode:"wind",side:mode==="rotate"?[-1,0,1,2][b.stats.cuts.length%4]:1};
   release=t+(mode==="heavy"?1050:80);
   next=Infinity;
  }
  if(mode==="guard"&&!blade)blade={at:t,mode:"guard",side:0,auto:true};
  if(blade?.mode==="wind"&&t>=release){
   const power=(t-blade.at)/1350;
   blade={mode:"cut",side:blade.side,at:t,power};next=t+bladeDuration(power);
  }
  if(blade?.mode==="stun"&&t>=next)blade=null;
  train(m,t,dt,p,Math.atan2(q.x-p.x,q.z-p.z),blade,weapon,(at,length)=>{
    blade={mode:"stun",at,length};
    next=Math.max(at+length,Number.isFinite(next)?next:0);
  },s=>answer=s,()=>drop=true,()=>true);
 }
 return {mine:b.mine,theirs:b.theirs,finished:!m.b,drop,answer,messages};
}
for(const mode of ["quick","heavy","rotate","guard"]){
 let wins=0,ended=0;
 for(let i=1;i<=6;i++){
   const result=duel(i*13067,mode);
   wins+=Number(result.drop);ended+=Number(result.finished);
 }
 console.log(mode,wins,ended);assert.equal(ended,6);assert(wins>=4);
}
const lesson=duel(128,"quick",true);
assert(lesson.finished&&!lesson.drop&&lesson.messages[0]==="opening"&&lesson.messages.at(-1)==="endLine"&&lesson.messages.length>=3);
const saved=new Map();
globalThis.localStorage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)};
const student=bout(0,()=>.5,true,"student");
student.weapon=weapon.id;m.b=student;
for(let j=0;j<15;j++){
 const cut={mode:"cut",side:j%2?1:-1,at:1800+1200*j,power:.88};
 think(student,cut.at,1.7,cut);
 think(student,cut.at+310,1.7,cut);
}
train(m,22000,.04,p,0,null,null,()=>{},()=>{},assert.fail,()=>true);
const later=bout(23000,()=>.5,false,"student");
assert.equal(later.memory.length,12);
assert.equal(bout(23000,()=>.5,false,"other").memory.length,0);
const wind={mode:"wind",side:-1,at:25000};
later.next=28000;
think(later,25000,1.6,wind);think(later,25140,1.6,wind);
assert.equal(later.seen,undefined);
think(later,25240,1.6,wind);
assert.equal(later.seen.side,-1);
const practice=bout(0,()=>.6,true);
practice.stats.parries=2;
think(practice,2000,1.6,null);
assert.equal(practice.lesson,"answer");
assert.match(advice(practice),/Answer/);
practice.stats.answers=2;
think(practice,2050,1.6,null);
assert.equal(practice.lesson,"change");
const pro=bout(0,()=>.2);
for(let i=1;i<5;i++){
 pro.move={mode:"cut",side:0,power:.5,at:2000*i};
 contact(pro,2000*i+380,{x:0,z:0,yaw:0},{x:0,z:1.4,yaw:Math.PI},null,()=>{});
}
assert.equal(pro.skill,0);
console.log("Private per-player memory, observation delay, lessons and full-strength duels passed");
const tips=[],teacher={say:key=>tips.push(key)};
const test=bout(0,()=>.5,true);
coach(teacher,test,0,1.7);
test.stats.parries=1;
coach(teacher,test,1000,1.7);
coach(teacher,test,9100,10);
assert.deepEqual(tips,["opening"]);
coach(teacher,test,9200,1.7);
coach(teacher,test,19200,1.7);
assert.equal(tips[1],"reply");
assert.equal(new Set(tips).size,tips.length);
coach(teacher,pro,30000,1.5);assert.equal(tips.length,3);
const strong=bout(0,()=>.3);
strong.move={mode:"guard",at:2300,side:-1};strong.lower=3100;
contact(strong,2470,{x:0,z:0,yaw:0},{x:0,z:1.5,yaw:Math.PI},{mode:"cut",side:1,at:2100,power:1},(at,length)=>assert(length>=1160));
think(strong,2580,1.5,null);
assert.equal(strong.move.mode,"wind");
assert(strong.release-2580>=450&&strong.release-2580<600);
console.log("Lesson pacing, silence and measured counterattacks passed");
