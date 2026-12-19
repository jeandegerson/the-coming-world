import {Joint,V,Block,Oval,Surface,bake} from "./render.js";
import {floorHeight} from "./town.js";
import {audio} from "./audio.js";

export const animals=[];
const ink=Surface("Raven",[31,34,43],2), cream=Surface("Fleece",[218,208,179],2),
  russet=Surface("Russet",[160,86,45],2), tawny=Surface("Fawn",[164,119,77],2),
  dark=Surface("Umber",[79,56,44],2), silver=Surface("Smoke",[130,131,137],2),
  comb=Surface("Comb",[179,43,31],2), gold=Surface("Ochre",[215,148,54],2);
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
function add(kind,x,z,dx,dz,coat,size,walk,rest,y=0,dy=0){
  const id=animals.length,cat=kind==="cat",dog=kind==="dog",deer=kind==="deer",
    hen=kind==="hen",crow=kind==="crow",bird=hen||crow,sheep=kind==="sheep";
  const root=Joint(null,kind,V()),body=Joint(root,"Back",V()),legs=[],wings=[];
  root.scaling.setAll(size);
  const oval=(parent,p,s,m)=>Oval(kind,parent,V(...p),V(...s),m);
  const box=(parent,p,s,m)=>Block(kind,V(...p),V(...s),m,false,parent);
  const h=bird?.31:deer?.91:sheep?.63:.56, width=bird?.32:deer?.39:sheep?.61:.35;
  const length=bird?.51:deer?1.16:sheep?1.08:.91;
  const depth=bird?.35:deer?.54:sheep?.69:.44;
  oval(body,[0,0,0],[width,depth,length],coat);
  if(sheep)for(const i of [-1,1])oval(body,[0,.04,i*.26],[.62,.64,.61],coat);
  if(cat||dog||deer)oval(body,[0,-.025,.24],[.34,.42,.39],cream);
  const head=Joint(body,"Neck",V(0,.04,length*.33));
  const face=sheep?dark:coat,ny=deer?.54:bird?.17:sheep?.06:.22,nz=deer?.25:.18;
  oval(head,[0,ny*.51,nz*.46],[.24,ny+.17,.27],face).rotation.x=.38;
  oval(head,[0,ny,nz],bird?[.21,.22,.23]:[.34,.34,.35],face);
  const nose=bird?.14:cat?.155:.24;
  box(head,[0,ny-.045,nz+nose],bird?[.075,.065,.15]:[.192,.142,cat?.106:.25],bird?hen?gold:ink:sheep?dark:cream);
  if(!bird)oval(head,[0,ny-.004,nz+nose+(cat?.05:.12)],[.086,.066,.057],ink);
  if(hen)for(let i=-1;i<=1;i++)oval(head,[0,ny+.113,nz+i*.048],[.05,.098,.064],comb);
  for(const side of [-1,1]){
    oval(head,[side*(bird?.085:.119),ny+.026,nz+(bird?.054:.105)],[.047,.044,.047],cat||crow?gold:ink);
    if(!bird){
      const ear=oval(head,[side*.14,ny+(dog?.015:.14),nz-.034],[.108,deer?.27:.19,.108],dog?dark:face);
      ear.rotation.z=-side*(sheep?1.24:dog?.12:.48);
    }else{
      const wing=Joint(body,"Wing",V(side*.125,.062,0));
      oval(wing,[side*.21,0,-.052],[.48,.068,.32],crow?ink:dark);
      wings.push(wing);
    }
    const leg=h-depth*.24;
    for(const end of bird?[0]:[-1,1]){
      const joint=Joint(body,"Step",V(side*width*.26,leg-h,end*length*.292));
      box(joint,[0,-leg*.5,0],bird?[.033,leg,.035]:[.079,leg,.09],hen?gold:bird?ink:sheep?dark:coat);
      box(joint,[0,-leg+.035,.024],[bird?.046:.09,.07,.142],hen?gold:cat?cream:ink);
      legs.push([joint,side*(end||1)]);
    }
  }
  const tail=Joint(body,"Tail",V(0,.06,-length*.42));
  const l=cat?.59:dog?.49:bird?.31:.2;
  oval(tail,[0,0,-l/2],bird?[.25,.085,l]:[.085,.095,l],deer?cream:hen?dark:coat);
  animals.push({id,kind,x,z,dx,dz,walk,rest,y,dy,root,body,head,legs,wings,tail,h,cat,dog,deer,hen,crow,sheep,bird,until:0,flight:0});
}
export function populateAnimals(){
  add("cat",3,6,0,4,russet,.46,7,24);
  add("cat",5,28,0,6,silver,.44,9,16);
  add("cat",-21,77,0,9,ink,.48,12,32);
  add("dog",0,4,0,16,tawny,.85,14,11);
  add("dog",1,25,0,14,dark,.96,13,17);
  for(let i=0;i<6;i++)add("hen",-10+i%3*1.68,1.67+Math.floor(i/3)*.66,1.18,0,[cream,russet,dark][i%3],.76+i*.019,3+i*.2,4+i);
  for(let i=0;i<7;i++)add("sheep",-33+i*2,-42-i%3,1,-4,i===4?silver:cream,.84+(i*7%5)*.05,9+i*.6,18+i);
  add("deer",94,63,2,10,tawny,1,14,19);
  add("deer",-104,94,6,4,russet,.92,11,25);
  add("deer",119,188,0,10,tawny,1.05,15,18);
  for(const [x,z,v,w] of [[-6.4,6,0,1],[6.5,14,2,3],[-6.4,27,3,4],[6.5,42,6,7]])
    add("crow",x,z,0,7,ink,.82,2.7,24+v*3,6.65+v%3*.42,(w%3-v%3)*.42);
  bake();
  for(const a of animals)a.root.setEnabled(false);
}
export function react(id,event,now){
  const a=animals[id];
  if(!a)return;
  if(event==="flee"&&a.deer){
    if(now<a.until)return;
    a.until=now+12000;
    a.escape=a.u<.5?1:0;
  }else if(event==="pet"||event==="offer"){
    a.until=now+2600;
    a.event=event;
  }
}
let nextSound=0;
export function updateAnimals(now,dt,pos,alarm){
  for(const a of animals){
    const {root,x,z,dx,dz,walk,rest,id,body,head,tail,kind}=a;
    const far=Math.hypot(x+dx/2-pos.x,z+dz/2-pos.z);
    if(far>74){if(root.isEnabled())root.setEnabled(false);continue;}
    if(far>28&&now<a.next)continue;
    a.next=now+155;
    const t=now/1000+id*19.731,half=walk+rest,phase=t%(2*half),back=phase>=half;
    const time=phase%half,progress=clamp(time/walk),moving=time<walk;
    let u=back?1-progress:progress;
    const active=now<a.until;
    if(a.deer&&active){
      const left=(a.until-now)/1000;
      u+=(a.escape-u)*ease((12-left)/2.4)*ease(left/6);
    }
    const speed=a.u==null?0:Math.abs(u-a.u)*Math.hypot(dx,dz)/Math.max(.001,(now-a.last)/1000);
    a.u=u;a.last=now;
    const wander=(a.dog?.55:a.sheep?.24:0)*Math.sin(u*Math.PI*2+id);
    const px=x+dx*u+wander,pz=z+dz*u,air=a.crow?Math.sin(progress*Math.PI)*3:0;
    root.position.set(px,a.crow?a.y+a.dy*u+air:floorHeight(px,pz),pz);
    const dist=BABYLON.Vector3.Distance(pos,root.position);
    if(a.deer&&!active&&dist<5.5){react(id,"flee",now);alarm(id,"flee");}
    const turn=ease((time-half+1.1)/1.1);
    let angle=Math.atan2(dx,dz)+(back?Math.PI:0)+turn*Math.PI;
    if(a.deer&&active&&a.until-now>6000)angle=Math.atan2(dx,dz)+(a.escape?0:Math.PI);
    const delta=angle-root.rotation.y;
    root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(root.isEnabled()?Math.min(1,dt*11):1);
    root.setEnabled(true);
    const stride=clamp(speed*3),flap=a.crow&&moving;
    const nap=(a.cat||a.dog)&&!active?ease((time-walk-2)/1.2)*ease((half-time-2)/1.3):0;
    const step=u*Math.hypot(dx,dz)*(a.bird?22:a.cat?14:6);
    body.position.y=a.h-.325*nap+.009*Math.sin(t*2)+.032*stride*Math.abs(Math.sin(step));
    for(const [joint,sign] of a.legs)joint.rotation.x=nap*1.43+stride*sign*.56*Math.sin(step);
    a.wings.forEach((wing,i)=>wing.rotation.z=(i?1:-1)*(flap?Math.sin(t*22)*.95:-1.27));
    tail.rotation.x=a.cat?1.13-nap:a.dog?.44:a.hen?.83:a.crow?.1:-.85;
    tail.rotation.y=Math.sin(t*(active?10:2))*(a.dog&&active?.95:.21);
    const nibble=active&&a.event==="offer",graze=(a.deer||a.sheep)&&!moving&&!active;
    head.rotation.x=nibble?.93+.19*Math.sin(t*10):graze?1.72+.12*Math.sin(t*3):a.hen&&!moving?1.35*Math.max(0,Math.sin(t*6)):nap*.78-.12;
    head.position.y=.04-(graze?(a.sheep?.33:.48):a.hen&&!moving?.126:0);
    if(active&&a.event==="pet")head.rotation.x-=.45+.1*Math.sin(t*6);
    head.rotation.y=.34*Math.sin(t*1.37)+.18*Math.sin(t*.52);
    if(dist<17&&now>nextSound&&!a.deer&&!a.cat&&t%43<.38){
      audio.cue(kind,.53*(1-dist/17));nextSound=now+14000;
    }
  }
}
