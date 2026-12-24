import assert from 'node:assert/strict';
import B from 'babylonjs';
globalThis.BABYLON=B;
const R=await import('../render.js'),T=await import('../town.js'),L=await import('../life.js'),O=await import('../outdoors.js');
const {PROPERTIES,STEWARD,propertyInside,PRIVATE_GARDENS,gardenAt}=await import('../housing-spec.js');
const scene=new B.Scene(new B.NullEngine()),v=R.V,shade=R.renderer(scene),camera=new B.FreeCamera('View',v(0,2,0),scene);
T.town();O.stable();L.household();R.bake();
const peers=new Map(),state={doors:Object.fromEntries(PROPERTIES.map(p=>[p.id,true]))};
const advance=(p=undefined)=>{for(let i=0;i<12;i++)T.updateDoors(.1,state,L.homes,p,peers)};
let nearbySolids=R.solids;
const blocked=(x,z,y,r=.257)=>nearbySolids.find(({p,h})=>Math.abs(x-p.x)<h.x+r && Math.abs(z-p.z)<h.z+r&&p.y+h.y>y+.24&&p.y-h.y<y+1.68);
const walkable=(x,z,previous,yGate=.18)=>{let y=T.indoorHeight(x,z,previous);return T.canExplore({x,z})&&Math.abs(y-previous)<yGate&&!blocked(x,z,y)&&!T.doorBlocks(v(x,y,z),.257)?y:null};
const diagnostics=(p,dx,dz)=> {
 const pos=v(p.cx,p.y,p.cz),eye=v(p.cx+dx,p.y+1.46,p.cz+dz);camera.position.copyFrom(eye);
 for(let i=0;i<36;i++)shade(++tick,pos,1.04,.033);
 assert(camera.position.equals(eye),'camera moved for '+p.id);
 const d=R.cutawayDiagnostics(pos);assert.equal(d.active?.label,p.name);
 return d.buildings.find(b=>b.label===p.name).parts;
};
let tick=0;
assert.equal(PROPERTIES.length,9);assert.equal(new Set(PROPERTIES.map(p=>p.id)).size,9);
assert.equal(STEWARD.id,1);
assert.equal(L.roster.find(r=>r[0]===1)[1],STEWARD.name);
assert.equal(L.homes[60].x,6.5);assert.equal(L.homes.length,67);
advance();
for(const p of PROPERTIES){
 nearbySolids=R.solids.filter(({p:q,h})=>Math.abs(q.x-p.cx)<h.x+20&&Math.abs(q.z-p.cz)<h.z+20);
 let door=T.doors.find(d=>d.id===p.id);
 assert(door,'missing door '+p.id);
 assert(Math.abs(p.x-door.x)<.05&&Math.abs(p.z-door.z)<.05);
 assert.equal(L.homes[p.home].worker,undefined);
 assert(!L.roster.some(r=>r[0]===p.home),'NPC displaced');
 assert(door.open>.99);
 // Walk the actual door centerline from outside into the ground floor.
 const dx=p.side||0,dz=p.side?0:-1, outside=v(p.x+dx*1.1,p.y,p.z+dz*1.1),inside=v(p.x-dx*1.02,p.y,p.z-dz*1.02);
 for(let j=0,y=p.y;j<=24;j++){
  const t=j/24,x=outside.x+(inside.x-outside.x)*t,z=outside.z+(inside.z-outside.z)*t;
  let next=walkable(x,z,y);
  assert(next!=null,p.id+' obstructed entry at '+x+','+z+': '+(blocked(x,z,y)?.name||'door or terrain'));y=next;
 }
 assert(propertyInside(p,inside));
 assert(!propertyInside(p,outside));
 state.doors[p.id]=false;advance();
 assert(door.open<.01);assert(T.doorBlocks(v(p.x,p.y,p.z),.257));
 // Simulate a passer-by precisely at the lock, which must not open it.
 let fake={position:v(p.x,p.y,p.z)};T.people.push(fake);
 advance();assert(door.open<.01,'NPC opened locked '+p.id);T.people.pop();
 state.doors[p.id]=true;advance();assert(door.open>.99);
 // A fixed roof cutaway is scoped to the actual occupied building.
 for(const [dx,dz] of [[-4.48,0],[4.48,0],[0,-4.48],[0,4.48]]){
  let parts=diagnostics(p,dx,dz);
  assert(parts.some(q=>/roof/i.test(q.name)),p.id+' missing roof');
  assert(parts.filter(q=>/roof slope|pitched roof|cottage roof|thatch roof course|shingle course|gable roof brace/i.test(q.name)).every(q=>q.fade>.99),p.id+' roof did not clear');
  assert(parts.filter(q=>/bedstead|headboard|oak stair/i.test(q.name)).every(q=>q.fade<.01),p.id+' furniture or stairs faded');
 }
 // Coarse exploration inside both stories while enforcing collision, reach
 // and previous-height stair rules; must find the bed's adjacent walk area.
 const visited=new Map(),queue=[[inside.x,inside.z,T.indoorHeight(inside.x,inside.z,p.y)]],step=.16;
 const key=(x,z,y)=>[Math.round(x/step),Math.round(z/step),Math.round(y/.15)].join(',');
 let upper=false,ground=false,bed=false;
 const h=L.homes[p.home];
 for(let i=0;i<queue.length;i++){
  const [x,z,y]=queue[i],k=key(x,z,y);
  if(visited.has(k))continue;
  visited.set(k,true);
  if(Math.abs(y-p.y)<.05)ground=true;
  if(y>2.1)upper=true;
  if(Math.hypot(x-h.bx,z-h.bz)<1.5&&y<.2)bed=true;
  for(const [dx,dz] of [[step,0],[-step,0],[0,step],[0,-step]]){
    const xx=x+dx,zz=z+dz;
    if(Math.abs(xx-p.cx)>p.hx-.18||Math.abs(zz-p.cz)>p.hz-.18)continue;
    const yy=walkable(xx,zz,y);
    if(yy==null||visited.has(key(xx,zz,yy)))continue;queue.push([xx,zz,yy]);
  }
 }
 assert(ground&&bed,p.id+' bed or room inaccessible');
 if(p.loft)assert(upper,p.id+' loft inaccessible');
 console.log(p.id,'accessible surfaces',visited.size,'upper',upper);
}
// Survey the actual geometry, including the garden doors, fence junctions,
 // surviving Eastwood tree, ordinary paths and each of the 12 plots.
const {PRIVATE_CROP_PLOTS,cropAccessible}=await import('../crops.js');
const {walks,outerPaths}=await import('../countryside.js'),{trips}=await import('../routes.js');
const roads=[...Object.values(walks),...Object.values(outerPaths)],routes=Object.values(trips).flat();
function distance(x,z,route){return Math.min(...route.slice(1).map(([b,d],i)=>{const [a,c]=route[i],u=b-a,v=d-c,t=Math.max(0,Math.min(1,((x-a)*u+(z-c)*v)/(u*u+v*v||1)));return Math.hypot(x-a-t*u,z-c-t*v); }));}
for(const g of PRIVATE_GARDENS){
 const p=PROPERTIES.find(p=>p.id===g.property),door=T.doors.find(d=>d.id===g.id);assert(door);
 nearbySolids=R.solids.filter(({p:q,h})=>Math.abs(q.x-g.cx)<h.x+12&&Math.abs(q.z-g.cz)<h.z+12);
 state.doors[g.id]=true;advance();
 for(let i=0,y=0;i<=20;i++){const d=-1.15+i*.115,x=g.x+(g.side?d:0),z=g.z+(g.side?0:d);
  const next=walkable(x,z,y);assert(next!==null,g.id+' doorway blocked '+x+','+z+' '+(blocked(x,z,y)?.name||'door'));y=next;
 }
 const start=v(g.x+(g.side?.70:0),0,g.z+(g.side?0:.70));assert(gardenAt(start.x,start.z)?.id===g.id);
 for(const plot of PRIVATE_CROP_PLOTS.filter(q=>q.garden===g.id)){
  assert(cropAccessible(plot,start));assert(!cropAccessible(plot,v(g.cx+g.hx+.3,0,g.cz)));
  assert(walkable(plot.x,plot.z,0)!=null,g.id+' plot blocked '+plot.id);
 }
 const l=g.cx-g.hx,r=g.cx+g.hx,b=g.cz-g.hz,t=g.cz+g.hz;
 for(let x=l+.2;x<r;x+=.2){
  assert(blocked(x,t,0)?.name&&blocked(x,t,.70),g.id+' north fence gap');
  if(g.side)assert(blocked(x,b,0)?.name&&blocked(x,b,.70),g.id+' southern fence gap');
 }
 for(let z=b;z<t;z+=.20){assert(blocked(r,z,0)&&blocked(r,z,.70));if(!g.side)assert(blocked(l,z,0)&&blocked(l,z,.70));}
 for(let x=l;x<=r;x+=.4)for(let z=b;z<=t;z+=.4){
  assert(T.canExplore({x,z}));assert(roads.every(q=>distance(x,z,q)>2.25),'garden touches road');
  assert(routes.every(q=>distance(x,z,q)>1.1),'garden touches NPC route');
 }
 state.doors[g.id]=false;advance();assert(T.doorBlocks(v(g.x,0,g.z),.257));
 assert(T.doors.find(d=>d.id===p.id).open>.99,'rear latch changed front');
 const fake={position:v(g.x,0,g.z)};T.people.push(fake);advance();T.people.pop();assert(door.open<.01);
 // Still able to reach the whole garden from its only entrance when open.
 state.doors[g.id]=true;advance();
 const step=.14,queue=[[start.x,start.z]],seen=new Set();
 for(let i=0;i<queue.length;i++){const [x,z]=queue[i],k=Math.round(x/step)+','+Math.round(z/step);if(seen.has(k))continue;seen.add(k);
  for(const [dx,dz] of [[step,0],[-step,0],[0,step],[0,-step]]){const xx=x+dx,zz=z+dz;if(gardenAt(xx,zz)?.id!==g.id||walkable(xx,zz,0)==null)continue;const kk=Math.round(xx/step)+','+Math.round(zz/step);if(!seen.has(kk))queue.push([xx,zz]);}
 }
 for(const plot of PRIVATE_CROP_PLOTS.filter(q=>q.garden===g.id))assert(queue.some(([x,z])=>Math.hypot(x-plot.x,z-plot.z)<.35),'plant inaccessible '+plot.id);
 console.log(g.id,'private garden, accessible plots and secure collision',seen.size);
}
assert(R.solids.some(b=>b.tree&&Math.hypot(b.p.x-77.2,b.p.z-11.9)<.2),'existing Eastwood tree preserved');
console.log('Nine properties: existing resident identities, door coordinates, walkable doors, locked collision, NPC safety, beds, lofts, and all four camera directions passed.');
