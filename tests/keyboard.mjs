import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import assert from "node:assert/strict";
const code=readFileSync("main.js","utf8");
const vars={},message={},lines={scrollHeight:350},canvas={},vv={};
let typing;
const document={activeElement:message,documentElement:{
  style:{setProperty:(key,value)=>vars[key]=value},
  classList:{toggle:(key,value)=>typing=value}
}};
const fit=runInNewContext(code.slice(code.indexOf("function fitChat()"),code.indexOf('$("message").addEventListener("focus",fitChat)'))+";fitChat",
  {document,canvas,window:{visualViewport:vv},$:key=>({message,lines})[key]});
for(const [w,h,height,offsetTop] of [[844,390,113,277],[844,390,113,0],[390,844,505,220],[1024,768,405,120]]){
  Object.assign(canvas,{clientWidth:w,clientHeight:h});
  Object.assign(vv,{width:w,height,offsetTop,offsetLeft:0});
  document.activeElement=message;
  fit();
  assert.ok(typing);
  const [x,y,s]=vars["--scene-fit"].match(/-?[0-9.]+(?:e-?[0-9]+)?/g).map(Number);
  const val=name=>parseFloat(vars["--compose-"+name]);
  assert.ok(x>=-.01 && y>=offsetTop-.01 && x+w*s<=w+.01 && y+h*s<=offsetTop+height+.01);
  assert.ok(x>=val("width") || y+h*s<=val("top")+.01);
  assert.ok(val("height")>=96 && val("top")+val("height")<=offsetTop+height+.01);
  assert.equal(lines.scrollTop,350);
  document.activeElement=null;fit();assert.ok(!typing);
  document.activeElement=message;vv.height=h;fit();assert.ok(!typing);
}
console.log("Keyboard pan, camera fit, chat bounds, dismissal and hardware keyboard passed");
