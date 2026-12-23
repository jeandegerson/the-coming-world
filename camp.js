import {fieldstone} from "./gather.js";
import * as T from "./town.js";
import {V,Block,Oval,Joint,Surface,bake,sheltered,campLights,firelight} from "./render.js";
import {pathDistance,brook,width} from "./woodmap.js";
import {roads,streamX,westTrack} from "./alp.js";
import {audio} from "./audio.js";

export const camps=new Map();
export const stoneCount=5;
export function phase(c,now){
  return c.lit==null?"wood":now<c.fade?"burning":now<c.fade+180000?"embers":"cold";
}
function onRoad(x,z){
  if(x< -165)return pathDistance(-x,z)<2.5;
  if(z<225)return z>98&&Math.abs(x-T.roadX(z))<3;
  if(z>350&&z<565&&Math.abs(x-westTrack(z))<3)return true;
  return roads.some(line=>line.some(([a,b],i)=>{
    if(!i)return false;
    const dx=line[i-1][0]-a,dz=line[i-1][1]-b;
    const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
    return Math.hypot(x-a-t*dx,z-b-t*dz)<3;
  }));
}
export function site(pos,yaw,free){
  const x=+(pos.x+1.55*Math.sin(yaw)).toFixed(2),z=+(pos.z+1.55*Math.cos(yaw)).toFixed(2);
  const y=T.floorHeight(x,z);
  if(x>=-32&&x<=26&&z>=-5&&z<=100||Math.abs(y-pos.y)>.48||T.OnRiverWalk(x,z)||onRoad(x,z))return;
  for(const h of [...T.fires,...camps.values()])if(Math.hypot(x-h.p.x,z-h.p.z)<10)return;
  for(let j=-1;j<8;j++){
    const a=x+(j<0?0:.6*Math.sin(j*Math.PI/4)),b=z+(j<0?0:.6*Math.cos(j*Math.PI/4)),p=V(a,T.floorHeight(a,b),b);
    if(!T.canExplore(p)||Math.abs(y-p.y)>.115||sheltered(a,y+.4,b)||T.InRiver(p)||T.tarnRadius(a,b)<1.04||
       a< -165&&Math.abs(b-brook(-a))<width(-a)+.6||b>230&&Math.abs(a-streamX(b))<2||
       a>=-165&&a<165&&b<=230&&Math.abs(a-T.RiverCenter(b))<T.riverWidth(b)+.5||!free(p,false,false))return;
  }
  return x+":"+z;
}
const coal=Surface("Charcoal",[42,34,30],2);
const red=Surface("Cinder",[218,54,12],-1);red.Glow=.83;
const fissure=Surface("Hot grain",[255,132,34],-1);fissure.Glow=.98;
const char=Surface("Burnt oak",[46,32,26],1);
function layFuel(wood,heat){
  // Two crossing pairs leave air between the billets. The narrow faces
  // along the split catch the light while the broken ends stay darker.
  for(let j=0;j<4;j++){
    const upper=j>1,side=j%2?1:-1;
    const a=.28+(upper?1.49:0)+side*.086;
    const length=.705+.078*Math.sin(j*7.5);
    function strip(parent,x,y,z,w,h,d,mat){
      z+=side*(upper?.138:.17);
      const at=V(x*Math.cos(a)+z*Math.sin(a),y+(upper?.107:0),z*Math.cos(a)-x*Math.sin(a));
      Block("Split oak",at,V(w,h,d),mat,false,parent).rotation.y=a;
    }
    strip(wood,0,0,0,length,.099,.123,T.timber);
    strip(wood,-.008,.046,.012,length*.91,.018,.073,T.leather);
    strip(wood,0,.006,-side*.061,length*.86,.075,.014,char);
    for(let k=0;k<7;k++){
      const x=(k-3)*.075;
      strip(heat,x,.006+.013*Math.sin(k*2+j),-side*.07,.069,.009,.006,k%3?red:fissure);
      strip(heat,x,.053,-side*.039,.061,.006,.011,k%2?char:red);
    }
  }
}
function make({x,z}){
  const y=T.floorHeight(x,z),root=Joint(null,"Campfire",V(x,y,z));
  root.renderRange=100;root.renderRadius=4;
  const part=(name,h)=>Joint(root,name,V(0,h,0));
  const wood=part("Kindling",.065),heat=part("Coals",.065),rack=part("Gridiron",.33),flame=firelight(root,V(0,.13,0),1.08);
  rack.setEnabled(false);
  layFuel(wood,heat);
  const ash=part("Ash bed",0);
  Oval("Ash",ash,V(0,.017,0),V(1.05,.065,1.05),coal);
  // Exactly the five fieldstones consumed by the recipe, with realistic
  // gaps for air and irregular shapes. Coals are separate, not extra stones.
  const allStonePoints=[],stoneNodes=[];
  for(let j=0;j<stoneCount;j++){
    const a=j*2*Math.PI/stoneCount+.07*Math.sin(j*4.7),r=.46+.014*Math.sin(j*7),dx=r*Math.sin(a),dz=r*Math.cos(a);
    const size=1.13+.09*Math.cos(j*3.1),ground=T.floorHeight(x+dx,z+dz);
    const p=V(dx,ground-y+.073*size,dz);
    const node=part("Fieldstone "+(j+1),0);
    fieldstone(node,p,j+2,size);
    stoneNodes.push(node);
    allStonePoints.push(V(x+dx,ground+.10*size,z+dz));
  }
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6,dx=.53*Math.sin(a),dz=.53*Math.cos(a);
    const rCoal=.27+.12*Math.sin(j*7);
    Oval("Coal",heat,V(dx*rCoal,-.006,dz*rCoal),V(.11+.043*Math.sin(j),.054,.083),j%4?red:fissure);
    Oval("Char",heat,V(dx*rCoal,.013,dz*rCoal+.007),V(.087,.03,.067),char);
    if(j<6){

      Block("Grate",V((j-2.5)*.105,0,0),V(.022,.024,.55),T.iron,false,rack);
    }
  }
  for(const s of [-1,1])Block("Rest",V(0,-.15,s*.23),V(.035,.31,.034),T.iron,false,rack);
  const motes=Array.from({length:4},(_,i)=>{
    const m=part("Drift",0),d=.008+i*.0015;
    Oval("Drift",m,V(),V(d,d*1.8,d),T.amber);
    return m;
  });
  bake();
  return {root,wood,heat,rack,flame,ash,motes,stoneNodes,allStonePoints,stonePoints:allStonePoints,p:V(x,y+.23,z),log:{rotation:{y:.22}}};
}
export function sync(rows){
  const ids=new Set(rows.map(c=>c.id));
  for(const [id,c] of camps)if(!ids.has(id)){c.root.dispose();camps.delete(id)}
  for(const row of rows){
    const c=camps.get(row.id)||make(row),count=row.stones??stoneCount;
    if(c.stones!==count){
      c.stoneNodes.forEach((node,j)=>node.setEnabled(j<count));
      c.stonePoints=c.allStonePoints.slice(0,count);
    }
    Object.assign(c,row,{stones:count});
    camps.set(row.id,c);
  }
}
let soundAt=0;
const visibleHeat=[];
export function tick(now,pos,strike){
  visibleHeat.length=0;
  for(const c of camps.values()){
    const d=Math.hypot(pos.x-c.x,pos.z-c.z),state=phase(c,now),burn=state==="burning",hot=burn||state==="embers";
    // The cold stone ring stays at full size; only the fire itself burns out.
    const shown=d<95;
    if(c.root.isEnabled()!==shown)c.root.setEnabled(shown);
    if(!shown)continue;
    // Cold rings are scenery. Do not keep animating dormant fire, smoke
    // and coals just because the stones are still in the world.
    if(state==="cold"){
      // Slowly thin the ash over the second elapsed day. Quantized hourly
      // so a cold ring needs no continuous geometry processing.
      const ashStage=Math.max(0,Math.min(24,Math.floor((now-c.fade-86400000)/3600000)));
      if(c.ashStage!==ashStage){
        c.ashStage=ashStage;
        c.ash.scaling.set(.35+.65*(1-ashStage/24),1-ashStage/24,.35+.65*(1-ashStage/24));
        c.ash.setEnabled(ashStage<24);
      }
      if(c.visualState!=="cold"){
        c.root.scaling.y=1;
        c.wood.setEnabled(false);c.heat.setEnabled(false);c.flame.setEnabled(false);
        for(const m of c.motes)m.setEnabled(false);
      }
      c.visualState=state;
      continue;
    }
    c.visualState=state;
    if(c.ashStage!==0||!c.ash.isEnabled()){c.ashStage=0;c.ash.scaling.setAll(1);c.ash.setEnabled(true);}
    const t=now*.001+c.id,intensity=burn?Math.min(1,.15+(now-c.lit)/10000,.14+(c.fade-now)/120000):0;
    const pulse=Math.sin(t*5.7+.93*Math.sin(t*2.3));
    const flicker=.92+.115*pulse+.062*Math.sin(t*16.41)+.041*Math.sin(t*27.37);
    const settling=state==="embers"?Math.min(1,(now-c.fade)/180000):0;
    c.wood.scaling.y=c.heat.scaling.y=burn?.55+.45*intensity:state==="embers"?.55-.49*settling:1;
    c.wood.setEnabled(hot||state==="wood");
    c.heat.setEnabled(hot);
    c.flame.setEnabled(burn);
    c.flame.scaling.y=intensity*(.94+.06*flicker);
    c.root.scaling.y=1;
    c.motes.forEach((m,i)=>{
      const life=t*(.47+i*.081)+i*.381,u=life%1;
      const drift=Math.sin(Math.floor(life)*27.51+i*3.89);
      m.setEnabled(d<32&&((burn&&drift>-.36)||strike===c.id));
      if(!m.isEnabled())return;
      m.position.set(.12*drift+u*(.14+.19*drift)+.044*Math.sin(11*u+i),.18+u*(.86+.37*drift)*intensity+.27*u,.155*Math.cos(i*4+t)+u*.18);
      m.scaling.setAll((1+.3*Math.sin(t*14+i))*(1-u)*(burn?intensity:1));
    });
    if(hot){
      c.distance=d;
      c.power=burn?intensity*flicker:.12*(1-settling);
      visibleHeat.push(c);
    }
  }
  // Light reaches the same distance as the visible fire. Only sound stops at 12 m.
  visibleHeat.sort((a,b)=>a.distance-b.distance);
  const edge=visibleHeat[campLights.length]?.distance??95;
  for(let i=0;i<campLights.length;i++){
    const c=visibleHeat[i],light=campLights[i];
    if(!c){light.w=0;continue}
    const fade=Math.min(1,(95-c.distance)/15,(edge-c.distance)/3);
    light.set(c.x,c.p.y+.19,c.z,c.power*fade*fade*(3-2*fade));
  }
  const closest=visibleHeat[0];
  if(closest?.distance<12&&now>soundAt){
    soundAt=now+350+Math.random()*640;
    audio.cue(Math.random()<.18?"hiss":"embers",(1-closest.distance/12)*closest.power);
  }
}
