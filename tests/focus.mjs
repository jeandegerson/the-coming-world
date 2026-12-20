import assert from "node:assert/strict";
import B from "babylonjs";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const src=readFileSync("main.js","utf8");
const V=(...v)=>new B.Vector3(...v);
const ctx={V,B,T:{indoorHeight:()=>0,fires:[],doors:[]},pos:V(),yaw:0,world:{state:{},preview:true},
  innerWidth:844,innerHeight:390,reading:false,document:{},$:()=>({hidden:true}),
  passage:false,stair:null,cutting:null,mounted:false,sleeping:false,boat:{root:{position:V()}},
  activity:{canTrade:()=>true,atShop:()=>true},animals:[],homes:[],drops:new Map(),targets:[],
  nearby(){},held(){},obstructed:()=>false,smith:{root:{isEnabled:()=>true,action:{person:60},position:V(0,0,2)}},
  focusAction:a=>ctx.selected=a,project:p=>({x:422+100*p.x,y:195+60*(ctx.height-p.y),z:.9}),height:1.2};
runInNewContext(src.slice(src.indexOf("function stackLogs"),src.indexOf("let lastPatch"))+
 src.slice(src.indexOf("let nextFocus"),src.indexOf("function obstructed")),ctx);
let time=0;
function aim(){ctx.updateFocus(time+=70);return ctx.selected}
assert.equal(aim().person,60);
ctx.yaw=Math.PI;assert.equal(aim(),null);
ctx.yaw=0;ctx.smith.root.position.x=1;assert.equal(aim(),null);
ctx.smith.root.position=V(0,0,5);assert.equal(aim(),null);
ctx.smith.root.position=V(0,0,2);ctx.obstructed=()=>true;assert.equal(aim(),null);
ctx.obstructed=()=>false;ctx.height=.1;
const log=(x,id,y=0)=>({x,y,z:2,id,angle:0,root:{position:V(),rotation:V(),metadata:{sku:"log",id,x,z:2,floor:true},isEnabled:()=>true}});
const wood=Array.from({length:6},(_,i)=>log((i-2.5)*.36,String(i)));
ctx.stackLogs([...wood].reverse().concat(log(5,"far"),log(0,"loft",2.2)));
assert(wood.every(o=>o.root.metadata.pile===6));
assert.equal(new Set(wood.map(o=>o.root.position.toString())).size,6);
for(const o of wood)ctx.drops.set(o.id,o.root);
assert.equal(aim().id,"5");
ctx.drops.clear();
const pair=[log(0,"a"),log(.4,"b")];
ctx.stackLogs(pair);
assert(pair[1].root.position.y>pair[0].root.position.y);
ctx.stackLogs(pair.slice(0,1));assert.equal(pair[0].root.metadata.pile,1);
assert.equal(aim(),null);
console.log("Camera focus, reach, obstruction, log piles and pickup passed");
