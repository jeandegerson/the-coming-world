import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import assert from "node:assert/strict";
const code=readFileSync("main.js","utf8");
const vars={},message={},lines={scrollHeight:350},canvas={},vv={};
let typing,across;
const document={activeElement:message,documentElement:{
  style:{setProperty:(key,value)=>vars[key]=value},
  classList:{toggle:(key,value)=>{if(key==="typing") typing=value;else if(key==="chat-across") across=value}}
}};
const fit=runInNewContext(code.slice(code.indexOf("function fitChat()"),code.indexOf('$("message").addEventListener("focus",fitChat)'))+";fitChat",
  {document,canvas,window:{visualViewport:vv},$:key=>({message,lines})[key]});
for(const [w,h,height,offsetTop] of [[844,390,57,333],[844,390,70,0],[844,390,113,277],[844,390,113,0],[390,844,505,220],[1024,768,405,120]]){
  Object.assign(canvas,{clientWidth:w,clientHeight:h});
  Object.assign(vv,{width:w,height,offsetTop,offsetLeft:0});
  document.activeElement=message;
  fit();
  assert.ok(typing);
  assert.equal(across,w>h);
  assert.equal(vars["--compose-width"],w+"px");
  assert.equal(vars["--compose-top"],offsetTop+"px");
  assert.equal(vars["--compose-left"],"0px");
  assert.equal(vars["--compose-height"],height+"px");
  assert.equal(canvas.clientHeight,h);
  assert.equal(canvas.clientWidth,w);
  assert.equal(lines.scrollTop,350);
  document.activeElement=null;fit();assert.ok(!typing && !across);
  document.activeElement=message;vv.height=h;fit();assert.ok(!typing);assert.equal(across,w>h && h<=500);
}
const css=readFileSync("style.css","utf8");
assert.match(css,/\.typing #view \{transform:translate\(var\(--compose-left\),var\(--compose-top\)\)\}/);
assert.ok(!css.includes("--scene-fit"));
console.log("Full-size viewport, Safari pan offsets, dismissal and hardware keyboard passed");
