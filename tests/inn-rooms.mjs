import assert from "node:assert/strict";
import {R,T,L} from "../tools/scene.mjs";
import {INN_ROOMS} from "../housing-spec.js";
const V=R.V, doors=T.doors.filter(d=>INN_ROOMS.some(r=>r.id===d.id));
assert.equal(doors.length,2);
const peers=new Map(), state={doors:{inn:true,...Object.fromEntries(INN_ROOMS.map(r=>[r.id,true]))}};
const update=()=>{for(let i=0;i<20;i++)T.updateDoors(.1,state,L.homes,null,peers)};
update();
const solids=R.solids.filter(({p,h})=>Math.abs(p.x-6.5)<h.x+4&&Math.abs(p.z-14)<h.z+4);
const collides=(x,z,y)=>solids.some(({p,h})=>Math.abs(p.x-x)<h.x+.257&&Math.abs(p.z-z)<h.z+.257&&p.y+h.y>y+.24&&p.y-h.y<y+1.68);
const coffers=INN_ROOMS.map(r=>({x:r.coffer[0],z:r.coffer[1]}));
const free=(x,z)=>!collides(x,z,2.2)&&!T.doorBlocks(V(x,2.2,z),.257)&&!coffers.some(c=>Math.abs(c.x-x)<.32+.257&&Math.abs(c.z-z)<.22+.257);
function reachable(){
 const step=.05, start=[7.92,13.08],q=[start],seen=new Set();
 assert(free(...start),"upper landing blocked");
 const k=(x,z)=>Math.round(x/step)+":"+Math.round(z/step);
 for(let i=0;i<q.length;i++)for(const [dx,dz] of [[0,step],[0,-step],[step,0],[-step,0]]){
   const x=q[i][0]+dx,z=q[i][1]+dz,id=k(x,z);
   if(seen.has(id)||x<4.25||x>8.75||z<12.85||z>16.74||!free(x,z))continue;
   seen.add(id);q.push([x,z]);
 }return q;
}
const points=reachable();
for(const r of INN_ROOMS){
 assert.equal(L.homes[r.home].guestRoom,r.id);
 assert.equal(L.homes[r.home].y,2.2);
 assert(points.some(([x,z])=>Math.abs(r.cx-x)<r.hx-.25&&z>14.3&&Math.hypot(x-r.bed[0],z-r.bed[1])<1.1),"cannot reach "+r.name+" bed");
 assert(points.some(([x,z])=>Math.abs(r.cx-x)<r.hx-.25&&z>14.3&&Math.hypot(x-r.coffer[0],z-r.coffer[1])<1.15),"cannot reach "+r.name+" coffer");
 state.doors[r.id]=false;update();
 assert(T.doorBlocks(V(r.x,2.2,r.z),.257));
 assert(!T.doorBlocks(V(r.x,0,r.z),.257),"loft lock obstructs ground floor");
 assert(!reachable().some(([x,z])=>Math.abs(r.cx-x)<r.hx-.25&&z>14.3),"locked chamber can be reached");
 state.doors[r.id]=true;update();
}
// Floor-aware cutaway actually uses the two room rectangles.
for(const r of INN_ROOMS){
 const p=V(r.cx,2.2,r.cz);
 assert.deepEqual(R.cutawayDiagnostics(p).active.rect,[r.cx,r.cz,r.hx,r.hz,null,2.2]);
}
console.log("Two upstairs guest rooms: shared landing, beds and fixed coffers reachable, locked room collision and floor-aware cutaway passed",points.length);
