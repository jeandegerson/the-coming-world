// Shared blueprint. Three communal kitchen gardens just west of the southern
// road, clear of the original wheat fields and existing wild gathering site.
import {V,Joint,Block,Oval,Form,Surface,custom,bake} from './render.js';
export const CROP_KINDS=Object.freeze({
 turnip:{name:'Turnip',seed:'turnipSeed',duration:720000},
 cabbage:{name:'Cabbage',seed:'cabbageSeed',duration:960000},
 leek:{name:'Leek',seed:'leekSeed',duration:1200000}
});
export const CROP_PLOTS=Object.freeze(Object.keys(CROP_KINDS).flatMap((kind,bed)=>
 Array.from({length:9},(_,i)=>Object.freeze({id:bed*9+i+1,kind,x:-7.7+(i%3)*1.7,z:-19.6-bed*5.6+Math.floor(i/3)*1.35}))));
export const cropStage=(row,now)=>!row||row.planted==null?0:now>=row.ready?3:now-row.planted>=(row.ready-row.planted)*.45?2:1;
export const cropLabel=kind=>CROP_KINDS[kind]?.name||'Vegetable';
const earth=Surface('Worked loam',[108,83,56],2),ridge=Surface('Loam ridge',[125,96,65],2),wood=Surface('Weathered oak',[101,77,50],1);
earth.WorldScale=.25;ridge.WorldScale=.25;
const leaf=Surface('Broad leaves',[83,117,64],2),young=Surface('Fresh leaves',[116,142,73],2),
 pale=Surface('Pale leaf',[153,168,90],2),dark=Surface('Leek leaves',[62,103,77],2),purple=Surface('Turnip shoulders',[147,100,122],2),ivory=Surface('Turnip flesh',[220,201,166],2);
const roots=new Map();let lastCheck=-Infinity;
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
export function buildCropFields(height){
 roots.clear();lastCheck=-Infinity;
 for(let bed=0;bed<3;bed++){
  const z=-18.25-bed*5.6,center=-6;
  // Low rounded furrows, slightly irregular edges, paths between the beds.
  const points=[],indices=[];
  for(let i=0;i<=12;i++){
   const zz=z-2.05+i*4.1/12;
   for(let j=0;j<=6;j++){
    const xx=center-2.6+j*5.2/6+.052*Math.sin(i*1.1+j*.63);
    const y=height(xx,zz)+.012;
    points.push(V(xx,y,zz));
    if(i&&j){const k=points.length-1;indices.push(k-8,k-7,k,k-8,k,k-1);}
   }
  }
  const ground=custom('Vegetable garden loam',points,indices,earth);ground.landscape=true;
  for(let i=0;i<ground.data.normals.length;i+=3){ground.data.normals[i]=0;ground.data.normals[i+1]=1;ground.data.normals[i+2]=0;}
  for(let i=0;i<3;i++){
   const x=-7.7+i*1.7;
   const vv=[],tt=[];
   for(let j=0;j<=12;j++){
    const zz=z-1.91+j*3.82/12,xx=x+.044*Math.sin(j*.81+bed+i),h=height(xx,zz);
    vv.push(V(xx-.52,h+.013,zz),V(xx,h+.065,zz),V(xx+.52,h+.013,zz));
    if(j){const k=j*3;tt.push(k-3,k,k+1,k-3,k+1,k-2,k-2,k+1,k+2,k-2,k+2,k-1);}
   }
   const row=custom('Raised vegetable furrow',vv,tt,ridge);row.landscape=true;
  }
  // A simple low split-oak marker at each end, no hard collision or text HUD.
  for(const dz of [-2.0,2.0])for(const dx of [-2.53,2.53])
   Block('Garden boundary stake',V(center+dx,height(center+dx,z+dz)+.22,z+dz),V(.10,.44,.11),wood);
 }
}
export function syncCrops(state,now,pos,height){
 if(now-lastCheck<350)return;lastCheck=now;
 const close=Math.hypot(pos.x+6,pos.z+23.85)<90,rows=new Map((state?.crops||[]).map(r=>[r.id,r]));
 let built=false;
 for(const plot of CROP_PLOTS){
  const row=rows.get(plot.id),stage=close?cropStage(row,now):0,old=roots.get(plot.id);
  if(old?.stage===stage)continue;
  if(old){old.root.dispose();roots.delete(plot.id);}
  if(!stage)continue;
  const root=Joint(null,'Growing '+plot.kind,V(plot.x,height(plot.x,plot.z)+.055,plot.z));
  root.renderRange=76;
  // Two deliberately irregular plants represent the two edible vegetables
  // delivered by this bed. Both share the same static plot mesh.
  for(let i=0;i<2;i++){const sign=i?1:-1;cropModel(root,plot.kind,stage,false,plot.id*7+i,V(sign*.19,0,sign*(.24+.035*Math.sin(plot.id))),.87+.09*Math.sin(plot.id*3+i));}
  roots.set(plot.id,{root,stage});built=true;
 }
 if(built)bake();
}
