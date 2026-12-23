// Offline catalogue of alternate habitat sites: no terrain checks on phones.
// Use the same world, river and collision geometry used by forage.mjs.
import {T,R} from "./scene.mjs";
import {brook,width,pathDistance} from "../woodmap.js";
import {streamX,roads,westTrack} from "../alp.js";
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
const rows=new Map();
for(const file of ["gathering","woodland","longwood","alpine"]){
  for(const [,id,sku,x,z,height] of readFileSync("db/"+file+".sql","utf8").matchAll(/\('(wild:[^']+)','(\w+)',(-?[\d.]+),(-?[\d.]+),([\d.]+)\)/g))
    rows.set(id,{id,sku,x:+x,z:+z,height:+height});
}
for(const [id,r] of rows)if(r.sku==="branch"||id.startsWith("wild:camp"))rows.delete(id);
const packed=Buffer.from(readFileSync("db/woodfall.sql","utf8").match(/decode\('([^']+)'/)[1],"base64");
for(let j=0;j<packed.length;j+=4){const a=packed.readUInt16BE(j);const id="wild:scatter"+j;rows.set(id,{id,sku:a>=32768?"branch":"stone",x:(a%32768)*.25-1600,z:packed.readUInt16BE(j+2)*.25-1600,height:a>=32768?.038:.066});}
const key=(x,z)=>Math.floor(x/50)+":"+Math.floor(z/50);
const box=(x,z)=>Math.floor(x/8)*4096+Math.floor(z/8),solids=new Map(),placed=new Map();
for(const b of R.solids){
 if(b.h.x>20||b.h.z>20)continue;
 for(let x=Math.floor((b.p.x-b.h.x-1)/8);x<=Math.floor((b.p.x+b.h.x+1)/8);x++)
 for(let z=Math.floor((b.p.z-b.h.z-1)/8);z<=Math.floor((b.p.z+b.h.z+1)/8);z++){
   const k=x*4096+z;if(!solids.has(k))solids.set(k,[]);solids.get(k).push(b);
 }
}
for(const r of rows.values()){const k=box(r.x,r.z);if(!placed.has(k))placed.set(k,[]);placed.get(k).push(r);}
function nearby(x,z){let result=[];for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)result.push(...(placed.get(box(x+i*8,z+j*8))||[]));return result;}
function habitat(x,z){
 const w=T.waterContact(x,z);
 if(w||Math.abs(x-T.RiverCenter(z))-T.riverWidth(z)<6 && Math.abs(x-T.RiverCenter(z))-T.riverWidth(z)>=0 ||
    x< -170&&Math.abs(z-brook(-x))<width(-x)+6||z>230&&Math.abs(x-streamX(z))<7) return "bank";
 return "land";
}
function road(x,z){
 if(x<-165)return pathDistance(-x,z)<2.5;
 if(z<225)return z>98&&Math.abs(x-T.roadX(z))<3;
 if(z>350&&z<565&&Math.abs(x-westTrack(z))<3)return true;
 return roads.some(line=>line.some(([a,b],i)=>{if(!i)return false;const dx=line[i-1][0]-a,dz=line[i-1][1]-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a-t*dx,z-b-t*dz)<3;}));
}
function ok(x,z,branch){
 if(!T.canExplore({x,z})||T.InRiver({x,z})||T.waterContact(x,z)||T.OnRiverWalk(x,z)||road(x,z)||
    x>-34&&x<27&&z>-12&&z<97||T.tarnRadius(x,z)<1.05||
    x<-170&&Math.abs(z-brook(-x))<width(-x)+1||z>230&&Math.abs(x-streamX(z))<2)return false;
 if(branch){
   let host=false;
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if((solids.get(box(x+i*8,z+j*8))||[]).some(b=>b.tree&&Math.hypot(b.p.x-x,b.p.z-z)<6.8))host=true;
   if(!host)return false;
 }
 const y=T.floorHeight(x,z);
 if(!Number.isFinite(y)||R.sheltered(x,y+.4,z)||(solids.get(box(x,z))||[]).some(b=>Math.abs(b.p.x-x)<b.h.x+.48&&Math.abs(b.p.z-z)<b.h.z+.48&&b.p.y+b.h.y>y+.05&&b.p.y-b.h.y<y+1.2))return false;
 for(const [dx,dz] of [[.4,0],[-.4,0],[0,.4],[0,-.4]])if(Math.abs(T.floorHeight(x+dx,z+dz)-y)>(branch?.095:.17))return false;
 return true;
}
let seed=79213;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const movable=new Set(["stone","branch","chamomile","flower","mushroom"]);
const grouped=new Map();
for(const r of rows.values())if(movable.has(r.sku)){
 r.habitat=r.sku==="stone"?habitat(r.x,r.z):"land";
 const k=key(r.x,r.z)+":"+r.sku+":"+r.habitat;
 if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(r);
}
// Validate all legacy candidate locations before reusing them; only IDs from
// this finite catalogue can ever be activated by the renewal worker.
const eligible=[],alternates=[];
for(const group of grouped.values()){
 const kind=group[0].sku;
 const good=group.filter(r=>ok(r.x,r.z,kind==="branch"));
 eligible.push(...good);
 // For sparse cells and herbs, introduce several alternate locations near
 // the original habitat. Existing dense stone/branch pools already suffice.
 if(group.length>4&&(kind==="stone"||kind==="branch")&&good.length>=4)continue;
 for(const r of group){
   for(let j=0,got=0;j<48&&got<2;j++){
     const a=rand()*Math.PI*2,d=kind==="branch"?1.4+rand()*4.5:2+rand()*7;
     const x=Math.round((r.x+d*Math.sin(a))*100)/100,z=Math.round((r.z+d*Math.cos(a))*100)/100;
     if(key(x,z)!==key(r.x,r.z)||kind==="stone"&&habitat(x,z)!==r.habitat||!ok(x,z,kind==="branch")||nearby(x,z).some(p=>Math.hypot(p.x-x,p.z-z)<1.1))continue;
     const p={id:"wild:renew"+alternates.length,sku:kind,x,z,height:r.height,habitat:r.habitat};
     alternates.push(p);const k=box(x,z);if(!placed.has(k))placed.set(k,[]);placed.get(k).push(p);got++;
   }
 }
}
// A few steep or obstructed herb cells have no old safe positions. Search
// the whole same 50m cell, preserving its species and overall capacity.
for(const group of grouped.values()){
 const r=group[0],kind=r.sku;
 if(kind==="stone"||kind==="branch")continue;
 const cell=key(r.x,r.z),[cx,cz]=cell.split(":").map(Number);
 const available=()=>eligible.filter(p=>p.sku===kind&&key(p.x,p.z)===cell).length+
   alternates.filter(p=>p.sku===kind&&key(p.x,p.z)===cell).length;
 let missing=Math.max(0,group.length+1-available());
 for(let j=0;j<160&&missing>0;j++){
   const x=Math.round((cx*50+1+rand()*48)*100)/100,z=Math.round((cz*50+1+rand()*48)*100)/100;
   if(!ok(x,z,false)||nearby(x,z).some(p=>Math.hypot(p.x-x,p.z-z)<1.1))continue;
   const p={id:"wild:renew"+alternates.length,sku:kind,x,z,height:r.height,habitat:r.habitat};
   alternates.push(p);const k=box(x,z);if(!placed.has(k))placed.set(k,[]);placed.get(k).push(p);missing--;
 }
}
// Packed JSON is compact enough for a single migration and reproducible.
// Habitat and eligibility for every usable existing point is stored by ID.
const goodIds=new Set(eligible.map(r=>r.id));
const data={invalid:[...rows.values()].filter(r=>movable.has(r.sku)&&!goodIds.has(r.id)).map(r=>r.id),banks:[...rows.values()].filter(r=>r.habitat==="bank").map(r=>r.id),alternates:alternates.map(r=>[r.id,r.sku,r.x,r.z,r.height,r.habitat])};
writeFileSync("/tmp/renewal-catalog.json",JSON.stringify(data));
console.log({rows:rows.size,eligible:eligible.length,alternates:alternates.length,cells:grouped.size,sha:createHash("sha256").update(JSON.stringify(data)).digest("hex")});
