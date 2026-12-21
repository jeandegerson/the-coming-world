import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import B from "babylonjs";
const source=readFileSync("main.js","utf8");
const node=()=>({
  style:{}, firstChild:{style:{}}, hidden:true,
  addEventListener(k,f){this[k]=f},
  classList:{contains:()=>true},
  setPointerCapture(){throw Error("no capture")}
});
const canvas=node(),window=node(),document=node(),controls=new Map();
function $(id){
  if(!controls.has(id))controls.set(id,node());
  return controls.get(id);
}
class Observer {observe(){}}
let picks=0;
const state={
  $,canvas,window,document,innerWidth:844,reading:false,landing:false,boat:{},stair:false,
  V:(...args)=>new B.Vector3(...args),degree:Math.PI/180,pitch:0,yaw:0,
  ResizeObserver:Observer,MutationObserver:Observer,setTimeout:()=>{},
  choose:()=>{$("items").hidden=true},pick:()=>picks++
};
runInNewContext(source.slice(source.indexOf("let fingers ="),source.indexOf("function project(")),state);
const touch=(id,x,target=canvas)=>({pointerType:"touch",pointerId:id,isPrimary:id===1,clientX:x,clientY:183,target});
canvas.onpointerdown(touch(1,80));
window.pointermove(touch(1,130));
assert(!$("stick").hidden);
canvas.onpointerdown(touch(2,512));
window.resize?.();
window.pointermove(touch(2,517));
assert.equal(state.yaw,.02);
window.pointercancel(touch(2,517));
assert(!$("stick").hidden);
const button=node();
$("actions").pointerdown(touch(3,700,button));
window.pointermove(touch(3,740,button));
window.pointerup(touch(3,740,button));
let blocked=false;
const click={target:button,preventDefault(){blocked=true},stopImmediatePropagation(){}};
$("actions").click(click);
assert(blocked && state.yaw>.17);
blocked=false;
$("actions").pointerdown(touch(4,700,button));
window.pointerup(touch(4,700,button));
$("actions").click(click);
assert(!blocked);
window.pointerup(touch(1,130));
assert($("stick").hidden);
$("message").blur=()=>document.activeElement=null;
for(const id of ["message","items"]){
  if(id==="message")document.activeElement=$(id);
  else $(id).hidden=false;
  const yaw=state.yaw;
  canvas.onpointerdown(touch(1,600));
  window.pointermove(touch(1,612));
  window.pointerup(touch(1,612));
  assert(state.yaw>yaw);
}
assert.equal(picks,0);
console.log("Two-thumb orbit, control drags, taps and first swipe after chat and inventory passed");
window.ontouchstart=null;
$("actions").contains=()=>false;
const ios={...state,yaw:0};
runInNewContext(source.slice(source.indexOf("let fingers ="),source.indexOf("function project(")),ios);
const left={identifier:41,clientX:80,clientY:100,target:canvas};
window.touchstart({changedTouches:[left],touches:[left]});
left.clientX+=40;
window.touchmove({touches:[left]});
for(let i=0;i<50;i++){
 const right={...left,identifier:100+i,clientX:650};
 window.touchstart({changedTouches:[right],touches:[left,right]});
 window.pointercancel(touch(i+2,650));
 window.lostpointercapture(touch(i+2,650));
 right.clientX+=20;
 window.touchmove({touches:[right,left]});
 window.touchend({touches:[left],changedTouches:[right]});
 assert(!$("stick").hidden);
}
assert(Math.abs(ios.yaw-4)<.0001);
for(const [distance,expected] of [[46,0],[53,.25],[60,.5],[64,.5],[68,.5],[75,.75],[90,1],[64,.5],[46,0]]){
 left.clientX=80+distance;window.touchmove({touches:[left]});
 assert.equal(runInNewContext("stick.sprint",ios),expected);
}
window.touchend({touches:[],changedTouches:[left]});
assert($("stick").hidden);
console.log("50 repeated camera drags during one continuous walk passed");
