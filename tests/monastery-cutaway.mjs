import B from 'babylonjs';
import assert from 'node:assert/strict';
globalThis.BABYLON=B;
const R=await import('../render.js'),T=await import('../town.js'),O=await import('../outdoors.js');
const scene=new B.Scene(new B.NullEngine()),v=R.V,shade=R.renderer(scene),camera=new B.FreeCamera('View',v(0,2,0),scene);
T.town();O.stable();R.bake();
let tick=0;
function inspect(x,z,dx,dz,label,y=0){
 const pos=v(x,y,z),eye=v(x+dx,y+1.46,z+dz);
 camera.position.copyFrom(eye);
 for(let i=0;i<35;i++)shade(++tick,pos,1.04,.033);
 assert(camera.position.equals(eye),'cutaway moved the camera');
 const d=R.cutawayDiagnostics(pos);assert.equal(d.active?.label??null,label);
 const g=d.active&&d.buildings.find(b=>b.rects.includes(d.active.rect)||b.rooms?.includes(d.active.rect));
 return g?.parts||[];
}
function check(parts,fn,goal,desc){
 const found=parts.filter(fn);assert(found.length,desc+' has no geometry');
 assert(found.every(p=>Math.abs(p.fade-goal)<.01),desc+' '+JSON.stringify(found.filter(p=>Math.abs(p.fade-goal)>=.01).slice(0,3)));
}
const at=(axis,x)=>p=>Math.abs(p[axis]-x)<.05&&p.name==='West range'&&(axis==='x'?p.w<p.d:p.d<p.w);
let p=inspect(-14.43,95.2,0,4.48,'Chapter house');
check(p,p=>p.name==='Chapter house wall'||p.name==='Chapter house window',1,'chapter rear and windows');
check(p,p=>p.name==='Chapter room front',0,'chapter far facade');
check(p,p=>p.name==='Chapter floor'||p.name==='Open chapter book',0,'chapter floor and book');
p=inspect(-14.43,94.62,0,-4.48,'Chapter house');
check(p,p=>p.name==='Chapter room front'||p.name==='Chapter room lintel',1,'chapter entry');
check(p,p=>p.name==='Chapter house wall',0,'chapter rear restores');
for(const [x,z,dx,dz,front,back] of [
 [-25,77.8,0,4.48,79.7,73],[-24,82.8,0,4.48,85.1,79.7],[-25.5,87.8,0,-4.48,85.1,92.8],
 [-32.2,75,4.48,0,-30,-34.4],[-32.2,78,0,4.48,81,77],[-32.2,82,0,-4.48,81,85],
 [-32.2,86,0,4.48,89,85],[-32.2,90,0,-4.48,89,92.8]
]){
 const axis=dx?'x':'z';
 p=inspect(x,z,dx,dz,'West range');
 check(p,p=>at(axis,front)(p)&&(axis!=='x'||Math.abs(p.z-z)<2.05+p.d),1,'near room partition '+x+','+z);
 check(p,at(axis,back),0,'far room wall '+x+','+z);
 check(p,p=>/Oak ceiling|Range slate|Range crossbeam|Stepped gable/.test(p.name),1,'west range overhead');
 check(p,p=>/Range flagstones|Pallet|Straw tick|Coverlet|Book press|Shelf|Codex/.test(p.name),0,'west range floor and furniture');
}
for(const [x,z,dx,dz,label,axis,line] of [
 [-7.85,82.4,-4.48,0,'East cloister','x',-9.18],
 [-21,82.4,4.48,0,'West cloister','x',-19.67],
 [-14.42,73.95,0,4.48,'South cloister','z',75],
 [-14.42,90.765,0,-4.48,'North cloister','z',90]
]){
 p=inspect(x,z,dx,dz,label);
 check(p,p=>p.name==='Slate walk roof',1,label+' roof');
 check(p,p=>p.name==='Cloister pavement',0,label+' pavement');
 check(p,p=>Math.abs(p[axis]-line)<.05&&/Cloister pillar|Cloister arch stone|Carved capital|Arcade cornice/.test(p.name),1,label+' garden arcade');
 if(axis==='x')check(p,p=>p.name==='Cloister ring',1,label+' later decorative rings follow arcade');
}
p=inspect(-6.1,82.4,0,-4.48,'Church passage');
check(p,p=>p.name==='Church passage wall'&&p.z<82.4,1,'covered passage foreground wall');
check(p,p=>p.name==='Church passage wall'&&p.z>82.4,0,'covered passage far wall');
check(p,p=>p.name==='Church passage floor',0,'passage floor');
p=inspect(14.1,15.4,-4.48,0,'Stable');
check(p,p=>p.name==='Stable roof',1,'stable roof');
check(p,p=>p.name==='Rear wall'||p.name==='Bedding'||p.name==='Hay rack',0,'stable rear and bedding');
// Actual village shops and multi-storey workspaces share the same rules.
for(const [x,z,dx,dz] of [[6.5,14,4.48,0],[14,31,-4.48,0],[35.45,93.10,4.48,0]]){
 // v1.102 registered the inn as a named multi-storey cutaway group.
 p=inspect(x,z,dx,dz,x===6.5?'Inn':null,x>30?.50:0);
 check(p,p=>/roof|rafter|gable infill/i.test(p.name),1,'shop/mill overhead '+x);
 check(p,p=>/^(Oak stair|Mill stair stringer|Mill stair handrail|Loft step)$/i.test(p.name),0,'shop/mill stairs '+x);
 if(x===14)check(p,p=>/^(Lit glass|Mullion|Lead came|Transom)$/.test(p.name)&&p.x<14,1,'bakery camera-side glazing and trim stay with wall');
}
for(const label of ['Open country shelter','Longwood shelter','Longwood cottage']){
 const groups=R.cutawayDiagnostics(v()).buildings.filter(g=>g.label===label);
 assert(groups.length,label+' registered');
 const [x,z,w,d,upper,y]=groups[0].rects[0];
 p=inspect(x,z,Math.min(4.48,w+1),0,label,y);
 check(p,p=>/roof/i.test(p.name),1,label+' overhead');
}
inspect(-14.42,82.5,0,4.48,null);
const d=R.cutawayDiagnostics(v(-14.42,0,82.5));
for(const label of ['East cloister','West cloister','South cloister','North cloister','West range','Chapter house','Church passage']){
 const g=d.buildings.find(b=>b.label===label);
 check(g.parts,p=>/roof|slate|ceiling/i.test(p.name)||p.name==='Church passage lintel',0,label+' restored from courtyard');
}
for(const label of ['East cloister','West cloister'])check(d.buildings.find(g=>g.label===label).parts,p=>p.name==='Cloister ring',0,label+' rings restore in courtyard');
console.log('Actual monastery: chapter rear, eight room/cell views, four cloister arcades, passage, stable and courtyard restoration passed');
