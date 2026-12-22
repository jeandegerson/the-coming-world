import * as T from "./town.js";
import {V,Block,Oval,Joint,Surface,bake,sheltered,campLight} from "./render.js";
import {pathDistance,brook,width} from "./woodmap.js";
import {roads,streamX,westTrack} from "./alp.js";
import {audio} from "./audio.js";

export const camps=new Map();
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
const coal=Surface("Charcoal",[42,34,30],2),smoke=Surface("Smoke",[112,109,105],-1);
const red=Surface("Cinder",[241,74,20],-1);red.Glow=.86;
function make({x,z}){
  const y=T.floorHeight(x,z),root=Joint(null,"Campfire",V(x,y,z));
  const part=(name,h)=>Joint(root,name,V(0,h,0));
  const wood=part("Kindling",.065),heat=part("Coals",.075),rack=part("Gridiron",.33),flame=part("Flames",.105);
  rack.setEnabled(false);
  Oval("Ash",root,V(0,.017,0),V(1.05,.065,1.05),coal);
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6,r=.53+.016*Math.sin(7*j),dx=r*Math.sin(a),dz=r*Math.cos(a);
    Oval("Fieldstone",root,V(dx,T.floorHeight(x+dx,z+dz)-y+.062,dz),V(.28,.15+.045*Math.cos(j),.21),j%3?T.stone:T.paving).rotation.y=a;
    Oval("Coal",heat,V(dx*.51,.012,dz*.51),V(.12,.056,.11),red);
    if(j<6){
      Block("Split oak",V(0,.037*j,0),V(.79,.107,.104),j%2?T.timber:T.leather,false,wood).rotation.y=a*2.5;
      Oval("Tongue",flame,V(dx*.34,.2,dz*.34),V(.19,.35+.17*Math.sin(j),.19),j%2?red:T.amber).rotation.z=dx*.66;
      Block("Grate",V((j-2.5)*.105,0,0),V(.022,.024,.55),T.iron,false,rack);
    }
  }
  for(const s of [-1,1])Block("Rest",V(0,-.15,s*.23),V(.035,.31,.034),T.iron,false,rack);
  const motes=Array.from({length:7},(_,i)=>{
    const m=part("Drift",0),d=i<4?.021:.14;
    Oval("Drift",m,V(),V(d,d*.8,d),i<4?T.amber:smoke);
    return m;
  });
  bake();
  return {root,wood,heat,rack,flame,motes,p:V(x,y+.23,z),log:{rotation:{y:.22}}};
}
export function sync(rows){
  const ids=new Set(rows.map(c=>c.id));
  for(const [id,c] of camps)if(!ids.has(id)){c.root.dispose();camps.delete(id)}
  for(const c of rows)camps.set(c.id,Object.assign(camps.get(c.id)||make(c),c));
}
let soundAt=0;
export function tick(now,pos,strike){
  campLight.w=0;
  let nearest=12;
  for(const c of camps.values()){
    const d=Math.hypot(pos.x-c.x,pos.z-c.z),state=phase(c,now),burn=state==="burning",hot=burn||state==="embers";
    c.root.setEnabled(d<95&&(now<c.expires||c.rack.isEnabled(false)));
    if(!c.root.isEnabled())continue;
    const t=now*.001+c.id,intensity=burn?Math.min(1,.15+(now-c.lit)/10000,.14+(c.fade-now)/120000):0;
    const flicker=.92+.13*Math.sin(t*17)+.08*Math.sin(t*29);
    c.wood.setEnabled(burn||state==="wood");
    c.heat.setEnabled(hot);
    c.flame.setEnabled(burn);
    c.flame.scaling.y=intensity*flicker;
    c.flame.rotation.y=.25*Math.sin(t*6);
    c.root.scaling.y=c.rack.isEnabled(false)?1:Math.max(.05,Math.min(1,(c.expires-now)/90000));
    c.motes.forEach((m,i)=>{
      const spark=i<4,u=(t*(spark?1.45:.44)+i*.381)%1;
      m.setEnabled(d<32&&(burn||spark&&strike===c.id));
      if(!m.isEnabled())return;
      m.position.set(.14*Math.sin(i*7+t)+u*.23,.21+u*(spark?.61:1.36),.13*Math.cos(i*4+t));
      m.scaling.setAll((spark?1:u*1.7)*(1-u)*(burn?intensity:1));
    });
    if(hot&&d<nearest){
      nearest=d;
      Object.assign(campLight,{x:c.x,y:c.p.y+.19,z:c.z,w:burn?intensity*flicker:.1});
    }
  }
  if(nearest<12&&now>soundAt){
    soundAt=now+350+Math.random()*640;
    audio.cue(Math.random()<.18?"hiss":"embers",(1-nearest/12)*campLight.w);
  }
}
