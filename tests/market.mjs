import {portraits} from "../portraits.js";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const el=()=>({children:[],append(c){this.children.push(c)},replaceChildren(){this.children=[]},
  setAttribute(k,v){this[k]=v},insertAdjacentHTML(_,svg){this.svg=svg}});
const elements={items:el(),lines:el()};
const s={stock:["cheese-0"],offers:[[4,"cheese",3,null,null],[60,"axe",10,5,2]],bag:[{sku:"gold",count:20,id:"gold"}]};
const calls=[];
const ctx={propertyByHome:()=>null,portraits,world:{state:s,now:Date.now},activity:{atShop:()=>true},boat:{},audio:{cue(){}},finds:{},
  document:{getElementById:k=>elements[k],createElement:el},portion:()=>1,setTimeout(){},
  request:async(op,id)=>{
    calls.push([op,id]);
    if(id==="60:axe"){s.bag.push({sku:"axe",id:"A",remaining:1});s.offers[1][4]--;s.bag[0].count-=10}
    if(id==="60:sellaxe:A"){s.bag.pop();s.offers[1][4]++;s.bag[0].count+=5}
    return id!=="4:cheese";
  }};
const source=readFileSync("ui.js","utf8").replace(/^import .*$/gm,"").replaceAll("export ","");
runInNewContext(source+"\ndraw=bag;trading=60;bag()",ctx);
const cards=n=>elements.items.children[1].children[n].children[1].children;
const confirm=()=>elements.items.children[2].children[1];
assert(confirm().hidden);cards(0)[0].onclick();assert.equal(calls.length,0);
const pending=confirm().onclick();await confirm().onclick();await pending;
assert.equal(calls.length,1);assert.equal(cards(0)[0].children[1].textContent,"×1");
assert.equal(elements.lines.children[0].textContent,"You bought one axe for 10 gold.");
cards(1)[0].onclick();assert.equal(confirm().textContent,"Sell");await confirm().onclick();
assert.equal(elements.lines.children[1].textContent,"You sold one axe for 5 gold.");
assert.equal(s.bag[0].count,15);
runInNewContext("trading=4;bag()",ctx);
cards(0)[0].onclick();await confirm().onclick();
assert.equal(elements.lines.children.length,2);
console.log("Selection, double taps, stock refresh, receipts and rejected transaction passed");
s.bag.push({id:"a",sku:"bread",remaining:10000},{id:"b",sku:"bread",remaining:40000});
s.hand="a";elements.bag=el();elements.actions=el();
runInNewContext("trading=null;bag()",ctx);
const panel=elements.items;
assert.equal(panel.children[1].children.length,2);
assert.equal(panel.children[1].children[0].children[1].textContent,"×2");
assert(panel.children[1].children[0].svg.includes("data:image/png"));
runInNewContext("transfer('drop',held())",ctx);
panel.children[1].children[2].onclick();
await panel.children[3].children[1].onclick();
assert.deepEqual(calls.at(-1),["drop","2|a"]);
s.floor=[0,0,3].map((x,j)=>({x,z:0,id:"f"+j,sku:"bread",remaining:40000}));
runInNewContext("transfer('pickup',world.state.floor[0])",ctx);
panel.children[3].children[0].onclick();
await panel.children[3].children[1].onclick();
assert.deepEqual(calls.at(-1),["pickup","2|f0"]);
await runInNewContext("transfer('drop',{id:'single',sku:'log'})",ctx);
assert.deepEqual(calls.at(-1),["drop","single"]);
console.log("Model portraits, mixed stacks, quantity picker and log handling passed");
