// Three kitchen gardens reuse the cultivated enclosure EAST of the southern
// lane. Existing plant ids and their biological timestamps are preserved.
import {V,Joint,Block,Oval,Form,Surface,custom,bake} from './render.js';
import {PRIVATE_GARDENS,PRIVATE_CROP_PLOTS,gardenAt} from './housing-spec.js';
export const CROP_KINDS=Object.freeze({
 turnip:{name:'Turnip',seed:'turnipSeed',duration:720000},
 cabbage:{name:'Cabbage',seed:'cabbageSeed',duration:960000},
 leek:{name:'Leek',seed:'leekSeed',duration:1200000}
});
export const CROP_FIELDS=Object.freeze([
 {kind:'turnip',x:11.1,z:-11.4},
 {kind:'cabbage',x:11.0,z:-17.6},
 {kind:'leek',x:9.8,z:-23.8}
].map(Object.freeze));
export const CROP_CENTER=Object.freeze({x:10.6,z:-17.6});
export const CROP_HALF_WIDTH=3.7,CROP_HALF_LENGTH=2.75;
export const PUBLIC_CROP_PLOTS=Object.freeze(CROP_FIELDS.flatMap(({kind,x,z},bed)=>
 Array.from({length:20},(_,i)=>Object.freeze({
  id:i<9?bed*9+i+1:28+bed*11+i-9,kind,
  x:x-2.8+(i%5)*1.4,z:z-2.025+Math.floor(i/5)*1.35
 }))));
export {PRIVATE_CROP_PLOTS};
export const CROP_PLOTS=Object.freeze([...PUBLIC_CROP_PLOTS,...PRIVATE_CROP_PLOTS]);
export const cropNear=(x,z,r)=>Math.hypot(x-CROP_CENTER.x,z-CROP_CENTER.z)<r||
 PRIVATE_GARDENS.some(g=>Math.hypot(x-g.cx,z-g.cz)<r);
export const cropAccessible=(plot,pos)=>!plot.garden||gardenAt(pos.x,pos.z)?.id===plot.garden;
export const cropStage=(row,now)=>!row||row.planted==null?0:now>=row.ready?3:now-row.planted>=(row.ready-row.planted)*.45?2:1;
export const cropLabel=kind=>CROP_KINDS[kind]?.name||'Vegetable';
const earth=Surface('Worked loam',[108,83,56],2),ridge=Surface('Loam ridge',[125,96,65],2),wood=Surface('Weathered oak',[101,77,50],1);
earth.WorldScale=.25;ridge.WorldScale=.25;
const seedbed=Surface("Freshly worked mound",[148,113,79],2);seedbed.WorldScale=.25;
const leaf=Surface('Broad leaves',[83,117,64],2),young=Surface('Fresh leaves',[116,142,73],2),
 pale=Surface('Pale leaf',[153,168,90],2),dark=Surface('Leek leaves',[62,103,77],2),purple=Surface('Turnip shoulders',[147,100,122],2),ivory=Surface('Turnip flesh',[220,201,166],2);
const roots=new Map(),moundsById=new Map();
// Return the living plant, or the individual soil mound for an empty plot.
export const cropTarget=id=>roots.get(id)?.root||moundsById.get(id);let lastCheck=-Infinity;
function leafMesh(root,x,z,h,w,a,mat,bend=1){
 const c=Math.cos(a),s=Math.sin(a),u=V(c,0,s),perp=V(-s,0,c),base=V(x,0,z);
 const p=base.add(u.scale(h*.32)).add(V(0,h*.48,0)),tip=base.add(u.scale(h*.8*bend)).add(V(0,h*.8,0));
 const mid=p.add(V(0,h*.04,0));
 const q=custom('Folded crop leaf',[base,p.add(perp.scale(w)),mid,p.add(perp.scale(-w)),tip],[0,1,2,0,2,3,1,4,2,2,4,3],mat);q.parent=root;
}
export function cropModel(root,kind,stage=3,held=false,seed=1,offset=V(),plantScale=1){
 if(stage===0)return;
 const size=(stage===1?.28:stage===2?.64:1)*plantScale;
 if(kind==='cabbage'){
  if(stage>=2||held)Oval('Cabbage heart',root,offset.add(V(0,.13*size,0)),V(.30*size,.24*size,.29*size),pale);
  for(let j=0;j<9;j++){
   const a=j*2.399+seed*.19;leafMesh(root,offset.x,offset.z,.39*size,.135*size,a,j%3===0?pale:leaf,1.05);
  }
 }else if(kind==='turnip'){
  if(held||stage>=2)Oval('Turnip root',root,offset.add(V(0,held?.02:.035*size,0)),V(.22*size,.20*size,.22*size),ivory);
  if(held||stage===3)Oval('Purple shoulder',root,offset.add(V(0,.09*size,0)),V(.23*size,.09*size,.23*size),purple);
  for(let j=0;j<6;j++)leafMesh(root,offset.x,offset.z,.28*size,.067*size,j*2.399+seed*.31,j%2?leaf:young,.85);
 }else{
  Form(root,'Leek stem',ivory,[0,.044*size,.04*size],[.21*size,.043*size,.04*size],[.26*size,.035*size,.034*size]).position=offset;
  for(let j=0;j<6;j++)leafMesh(root,offset.x,offset.z,.60*size,.047*size,j*2.399+seed*.17,j%2?dark:young,.42);
 }
}
function plantingMound(plot,height,radius,batch){
 const mounds=[],mt=[],y=height(plot.x,plot.z);
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,rr=radius*(1+.06*Math.sin(plot.id+i*2.2));
  mounds.push(V(plot.x+rr*Math.cos(a),y+.052,plot.z+rr*Math.sin(a)));
 }
 mounds.push(V(plot.x,y+.14,plot.z));
 for(let i=0;i<8;i++)mt.push(i,8,(i+1)%8);
 const mark=custom("Individual planting mounds",mounds,mt,seedbed);
 mark.landscape=true;mark.focusSlice=true;mark.focusBatch=batch;moundsById.set(plot.id,mark);
}
export function buildCropFields(height){
 roots.clear();moundsById.clear();lastCheck=-Infinity;
 for(let bed=0;bed<CROP_FIELDS.length;bed++){
  const {x:center,z}=CROP_FIELDS[bed];
  // Low rounded furrows, slightly irregular edges, paths between the beds.
  const points=[],indices=[];
  for(let i=0;i<=12;i++){
   const zz=z-CROP_HALF_LENGTH+i*2*CROP_HALF_LENGTH/12;
   for(let j=0;j<=6;j++){
    const xx=center-CROP_HALF_WIDTH+j*2*CROP_HALF_WIDTH/6+.052*Math.sin(i*1.1+j*.63);
    const y=height(xx,zz)+.012;
    points.push(V(xx,y,zz));
    if(i&&j){const k=points.length-1;indices.push(k-8,k-7,k,k-8,k,k-1);}
   }
  }
  const ground=custom('Vegetable garden loam',points,indices,earth);ground.landscape=true;
  for(let i=0;i<ground.data.normals.length;i+=3){ground.data.normals[i]=0;ground.data.normals[i+1]=1;ground.data.normals[i+2]=0;}
  for(let i=0;i<5;i++){
   const x=center-2.8+i*1.4;
   const vv=[],tt=[];
   for(let j=0;j<=12;j++){
    const zz=z-2.61+j*5.22/12,xx=x+.044*Math.sin(j*.81+bed+i),h=height(xx,zz);
    vv.push(V(xx-.40,h+.013,zz),V(xx,h+.065,zz),V(xx+.40,h+.013,zz));
    if(j){const k=j*3;tt.push(k-3,k,k+1,k-3,k+1,k-2,k-2,k+1,k+2,k-2,k+2,k-1);}
   }
   const row=custom('Raised vegetable furrow',vv,tt,ridge);row.landscape=true;
  }
  // Each individual sowing position is legible even when no plant is there:
  // a low hand-worked mound in its furrow, with a slightly flat centre.
  for(const plot of PUBLIC_CROP_PLOTS.filter(p=>p.kind===CROP_FIELDS[bed].kind)){
   plantingMound(plot,height,.44,'garden-mounds/far');
  }
  // A simple low split-oak marker at each end, no hard collision or text HUD.
  for(const dz of [-2.65,2.65])for(const dx of [-3.58,3.58])
   Block('Garden boundary stake',V(center+dx,height(center+dx,z+dz)+.22,z+dz),V(.10,.44,.11),wood);
 }
 // Small privately tended beds, otherwise the same physical crop system.
 for(const g of PRIVATE_GARDENS)for(const x of g.columns){
  const z0=g.rows[0]-.46,z1=g.rows.at(-1)+.46,verts=[],tris=[];
  for(let i=0;i<=10;i++){
    const z=z0+(z1-z0)*i/10,mid=x+.033*Math.sin(i*1.37+x),w=.48+.025*Math.sin(i*2.31);
    verts.push(V(mid-w,height(mid-w,z)+.015,z),V(mid,height(mid,z)+.075,z),V(mid+w,height(mid+w,z)+.015,z));
    if(i){const k=i*3;tris.push(k-3,k,k+1,k-3,k+1,k-2,k-2,k+1,k+2,k-2,k+2,k-1);}
  }
  const soil=custom("Kitchen garden worked bed",verts,tris,earth);soil.landscape=true;
 }
 for(const plot of PRIVATE_CROP_PLOTS)plantingMound(plot,height,.35,"garden-mounds/"+plot.garden+"/far");
}
export function syncCrops(state,now,pos,height){
 if(now-lastCheck<350)return;lastCheck=now;
 const close=cropNear(pos.x,pos.z,90),rows=new Map((state?.crops||[]).map(r=>[r.id,r]));
 let built=false;
 for(const plot of CROP_PLOTS){
  const row=rows.get(plot.id),stage=close&&Math.hypot(pos.x-plot.x,pos.z-plot.z)<94?cropStage(row,now):0,old=roots.get(plot.id);
  if(old?.stage===stage)continue;
  if(old){old.root.dispose();roots.delete(plot.id);}
  if(!stage)continue;
  const root=Joint(null,'Growing '+plot.kind,V(plot.x,height(plot.x,plot.z)+.14,plot.z));
  root.renderRange=76;
  // One plant corresponds to exactly one harvestable vegetable.
  cropModel(root,plot.kind,stage,false,plot.id*7,V(),.94+.09*Math.sin(plot.id*3));
  roots.set(plot.id,{root,stage});built=true;
 }
 if(built)bake();
}
