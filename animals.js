import {sheepClock,woolGrowth,occupied,REGROW_MS} from "./shearing.js";
import {animals as alpine} from "./alp.js";
import {fauna} from "./woodmap.js";
import {sheltered,Joint,V,Form,Oval,Surface,bake} from "./render.js";
import {people,floorHeight,lofts,InRiver} from "./town.js";
import {audio} from "./audio.js";

export const animals=[];
const ink=Surface("Raven",[31,34,43],2), cream=Surface("Fleece",[193,181,153],2),
  russet=Surface("Russet",[143,86,54],2), tawny=Surface("Fawn",[164,119,77],2),
  dark=Surface("Umber",[79,56,44],2), silver=Surface("Smoke",[130,131,137],2),
  comb=Surface("Comb",[145,47,37],2), gold=Surface("Ochre",[178,129,67],2);
const linen=Surface("Buff",[183,163,130],2),slate=Surface("Flight feathers",[49,51,59],2),umber=Surface("Tabby",[114,65,42],2);
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
function add(kind,x,z,dx,dz,coat,size,walk,rest,y=0,dy=0){
  const id=animals.length,cat=["cat","hare","squirrel","marmot"].includes(kind),dog=["dog","fox","boar"].includes(kind),deer=kind==="deer",
    hen=kind==="hen",crow=kind==="crow"||kind==="owl",bird=hen||crow,sheep=["sheep","goat","cow"].includes(kind);
  const root=Joint(null,kind,V()),body=Joint(root,"Back",V()),legs=[],wings=[],legFleece=[];
  root.scaling.setAll(size);
  const oval=(parent,p,s,m)=>Oval(kind,parent,V(...p),V(...s),m);
  // Longitudinal sections are measured from the hips towards the chest.
  const section=(parent,m,...rings)=>{
    const shape=Form(parent,kind,m,...rings);
    shape.rotation.x=Math.PI/2;
    return shape;
  };
  const h=deer?.94:sheep?.605:cat?.47:dog?.55:hen?.283:.224;
  const w=deer?.198:sheep?.283:cat?.127:dog?.153:hen?.149:.102;
  const l=deer?.605:sheep?.527:cat?.45:dog?.49:hen?.239:.224;
  const d=deer?.256:sheep?.302:cat?.149:dog?.195:hen?.168:.113;
  const face=sheep?dark:coat;
  const hide=deer||dog?dark:cat?coat:ink;
  const fleece=kind==="sheep"?Joint(body,"Fleece shape",V()):null;
  const tufts=kind==="sheep"?Joint(body,"Wool lobes",V()):null;
  section(fleece||body,coat,[-l,w*.32,d*.43,-d*.2],[-l*.76,w*.92,d*.93,-d*.08],
    [-l*.39,w,d*.98],[0,w*(dog?.82:1),d*(dog?.83:1),dog?-.017:0],
    [l*.44,w,d*1.05,d*.08],[l*.76,w*.83,d*.96],[l,w*.38,d*.56]);
  if(sheep){
    // Uneven shoulders, haunches and a short fringe of wool.
    for(const i of [-1,1]){
      oval(tufts||body,[0,.042,i*.287],[.556,.581,.51],coat);
      for(let j=0;j<4;j++)
        oval(tufts||body,[i*.18,-.108,j*.177-.26],[.186,.282,.248],coat);
    }
  }else if(!bird){
    oval(body,[0,-d*.37,l*.57],[w*1.38,d*1.49,l*.84],cat&&coat===ink?silver:linen);
    if(deer)oval(body,[0,.04,-.515],[.25,.289,.199],linen);
    if(cat&&coat!==ink)for(let i=0;i<4;i++)
      oval(body,[0,.078,-.26+.096*i],[.227,.142,.035],coat===silver?slate:umber);
  }
  const head=Joint(body,"Neck",V(0,.046,l*.65));
  const up=deer?.52:sheep?.153:dog?.238:cat?.153:hen?.188:.088;
  const reach=deer?.25:sheep?.255:dog?.207:cat?.149:hen?.098:.103;
  const r=deer?.113:sheep?.122:dog?.116:cat?.117:hen?.067:.069;
  Form(head,kind,sheep?coat:face,[-.09,w*.73,d*.75],[0,w*.81,d*.87],
    [up*.58,r*1.05,r*1.27,reach*.58],[up,r*.78,r*.93,reach]);
  const skull=Joint(head,"Poll",V(0,up,reach));
  const muzzle=bird?crow?.206:.131:cat?.137:dog?.294:sheep?.247:.293;
  section(skull,face,[-r*1.22,r*.46,r*.65],[-r*.52,r,r],[r*.24,r*.96,r*.95],
    [r*.86,r*.7,r*.64,r*.18],[bird?r:muzzle*.91,r*.52,r*.43,r*.42]);
  if(bird){
    section(skull,hen?gold:slate,[.047,.044,.037],[.091,.031,.023,.006],[muzzle,.005,.006,.022]);
    if(hen){
      for(let i=0;i<4;i++)oval(skull,[0,.063+.014*Math.sin(i),-.063+i*.032],[.026,.06,.046],comb);
      oval(skull,[0,-.064,.058],[.034,.076,.038],comb);
    }
  }else{
    oval(skull,[0,-r*.48,muzzle*.74],[r*1.1,r*.87,muzzle*.5],cat?linen:face);
    oval(skull,[0,-r*.28,muzzle*.94],[r*(cat?.36:.88),r*.53,r*.56],ink);
    if(sheep)oval(skull,[0,.083,-.042],[.242,.145,.198],coat);
  }
  for(const side of [-1,1]){
    oval(skull,[side*r*.83,r*.14,r*.49],[r*.24,r*.22,r*.27],ink);
    if(!bird){
      const height=kind==="hare"?.38:deer?.185:cat?.093:.136;
      const ear=Form(skull,"Ear",dog?hide:face,[0,.042,.039],[height*.48,.05,.026,.005],[height,.009,.012,.014]);
      ear.position=V(side*r*.62,r*.59,-r*.46);
      ear.rotation.z=-side*(kind==="fox"?.36:dog?2.51:sheep?1.72:deer?.89:.32);
      ear.rotation.x=deer?-.3:-.09;
    }else{
      const wing=Joint(body,"Wing",V(side*w*.81,.057,.038));
      const span=crow?.444:.2;
      oval(wing,[side*span*.33,0,-.065],[span*.89,.071,.305],crow?slate:coat);
      for(let j=0;j<5;j++){
        const feather=oval(wing,[side*span*(.58+.071*j),0,-.192+j*.044],[span*.59,.03,.078],crow?ink:dark);
        feather.rotation.y=side*(.44-.06*j);
      }
      wings.push(wing);
    }
    for(const end of bird?[0]:[-1,1]){
      const hip=Joint(body,"Haunch",V(side*w*.56,-d*.24,end*l*.64));
      const leg=h-d*.24-.045,bone=leg*.515;
      const knee=Joint(hip,"Hock",V(0,-bone,0));
      const b=bird?.012:deer?.026:sheep?.035:cat?.031:.034;
      const fur=bird?hen?gold:ink:sheep?dark:coat;
      const sleeve=kind==="sheep"?Joint(hip,"Upper leg fleece",V()):hip;
      if(kind==="sheep")legFleece.push(sleeve);
      Form(sleeve,kind,coat,[-bone-.016,b*1.19,b*1.22],[-bone*.59,b*1.65,b*2.12],
        [-.048,w*.46,d*(end<0?.79:.58)],[.085,w*.3,d*.39]);
      Form(knee,kind,fur,[-bone,b*.85,b*.92],[-bone*.37,b*.79,b*.82],[.016,b*1.14,b*1.23]);
      if(bird){
        for(let j=-1;j<=1;j++)oval(knee,[j*.018,-bone-.014,.03],[.012,.018,.096],fur).rotation.y=j*.44;
      }else if(cat||dog){
        oval(knee,[0,-bone+.004,.026],[b*2.38,b*1.83,b*3.64],id%2?hide:linen);
      }else{
        Form(knee,kind,ink,[-bone-.032,b*1.31,b*1.94,.024],
          [-bone+.009,b*1.25,b*1.64,.019],[-bone+.051,b*.89,b*.94]);
      }
      legs.push({hip,knee,bone,side,end});
    }
  }
  const tail=Joint(body,"Tail",V(0,d*.43,-l*.84));
  const tl=cat?.58:dog?.47:bird?.292:.205;
  if(bird){
    for(let j=-2;j<=2;j++)oval(tail,[.029*j,0,-tl*.45],[.066,.034,tl],crow?ink:dark).rotation.y=-j*.071;
  }else{
    const b=cat?.034:dog?.052:.065;
    section(tail,deer?linen:coat,[-tl,.012,.014,-.07],[-tl*.72,b*.88,b*.84,-.016],[-tl*.35,b,b],[0,b,b]);
  }
  if(kind==="goat"||kind==="cow")for(const side of [-1,1])oval(skull,[side*.103,.172,0],[.058,.28,.067],linen).rotation.z=-side*.44;
  if(kind==="fox"||kind==="squirrel")oval(tail,[0,0,-.34],[.18,.19,.76],coat);
  if(kind==="hare")tail.scaling.z=.13;
  if(kind==="owl")for(const s of [-1,1])oval(skull,[.035*s,.02,.057],[.045,.054,.022],gold);
  if(kind==="boar"){
    oval(body,[0,.05,.12],[.55,.48,.79],dark);
    oval(skull,[0,-.04,.28],[.16,.12,.08],ink);
  }
  animals.push({id,kind,x,z,dx,dz,walk,rest,y,dy,root,body,head,skull,legs,wings,tail,h,cat,dog,deer,hen,crow,sheep,bird,fleece,tufts,legFleece,until:0,flight:0});
}
export function populateAnimals(){
  add("cat",3,6,0,4,russet,.46,7,24);
  add("cat",5,28,0,6,silver,.44,9,16);
  add("cat",-21,77,0,9,ink,.48,12,32);
  add("dog",0,4,0,16,tawny,.85,14,11);
  add("dog",1,25,0,14,dark,.96,13,17);
  // Same six shared foraging paths as tcw.hen_runs (feeding and laying).
  const runs=[[-10.7,2,6,0],[-10.2,2.2,-1.1,5.6],[-15.8,3.6,5.4,1.5],
    [-16,8.3,5,-1.6],[-10.6,-2.5,5.8,-1.2],[-11,-4.9,3.8,-3.2]];
  runs.forEach(([x,z,dx,dz],i)=>add("hen",x,z,dx,dz,[cream,russet,dark][i%3],.76+i*.019,11+i,7+i));
  for(let i=0;i<7;i++)add("sheep",-33+i*2,-42-i%3,1,-4,i===4?silver:cream,.84+(i*7%5)*.05,9+i*.6,18+i);
  add("deer",94,63,2,10,tawny,1,14,19);
  add("deer",-104,94,6,4,russet,.92,11,25);
  add("deer",119,188,0,10,tawny,1.05,15,18);
  for(const [x,z,v,w] of [[-6.4,6,0,1],[6.5,14,2,3],[-6.4,27,3,4],[6.5,42,6,7]])
    add("crow",x,z,0,7,ink,.82,2.7,24+v*3,6.65+v%3*.42,(w%3-v%3)*.42);
  for(const [kind,u,z] of [...fauna,...alpine]){
    const coat={cow:tawny,goat:silver,marmot:umber,sheep:cream,fox:russet,boar:dark,dog:tawny,deer:russet,crow:ink,owl:umber,squirrel:russet,hare:umber}[kind];
    add(kind,animals.length>=41?u:-u,z,5,2,coat,({cow:1.57,marmot:.38,goat:.83,hare:.44,squirrel:.29,fox:.75,boar:1.14,owl:1.34})[kind]||.9,kind==="sheep"?11:6,24,floorHeight(animals.length>=41?u:-u,z)+6);
  }
  // Append so the existing animal identifiers stay stable.
  add("deer",-157,49,4,6,tawny,.95,11,26);
  add("deer",92,284,4,3,russet,1.06,13,22);
  add("crow",-56,-52,6,4,ink,.82,4,21,2.72,.13);
  add("crow",44,19,-8,1,ink,.76,3,29,1.28,-.85);
  routes();
  bake();
  for(const a of animals){a.root.renderRange=95;a.root.renderRadius=6;a.root.setEnabled(false)}
}
export function react(id,event,now){
  const a=animals[id];
  if(!a)return;
  if(event==="flee"&&(a.deer||a.id>=36)){
    if(now<a.until)return;
    a.until=now+12000;
    a.escape=a.u<.5?1:0;
  }else if(event==="pet"||event==="offer"){
    if(event==="pet"&&(a.cat||a.dog)){
      a.pauseAt=now-(a.delay||0);
      a.resume=now+2600;
    }
    a.until=now+2600;
    a.event=event;
  }
}

// Perch on actual roof surfaces. Rural birds return to the terrain.
function routes(){
  const houses=lofts.filter(h=>h.ridge&&Math.abs(h.x)<9).sort((a,b)=>a.z-b.z);
  const ridge=houses.map(h=>V(h.x,h.ridge-.044,h.z+.64));
  const nave=9.54+2.67*Math.tan(30.5*Math.PI/180)+.145/Math.cos(30.5*Math.PI/180)-.043;
  ridge.push(V(0,nave,76),V(0,nave,85));
  let n=0;
  for(const a of animals)if(a.crow){
    const ground=(x,z)=>V(x,floorHeight(x,z)-.018,z);
    if(Math.abs(a.x)<10){
      a.stops=ridge;
      a.stop=n++*3%ridge.length;
    }else{
      a.stops=[ground(a.x,a.z),ground(a.x+a.dx,a.z+a.dz)];
      if(a.x===44)a.stops=[ground(44,19),...ridge.filter(p=>p.x>0&&p.z<30)];
      a.stop=0;
    }
    a.root.position.copyFrom(a.stops[a.stop]);
  }
}
function depart(a,to,now){
  const from=a.root.position.clone(),d=BABYLON.Vector3.Distance(from,to);
  a.trip={from,to,at:now,duration:1350+115*d,peak:Math.max(from.y,to.y)+Math.min(7,2+d*.14)};
  a.direction=Math.atan2(to.x-from.x,to.z-from.z);
}
function frightened(m,pos,peers){
  const near=p=>p&&Math.abs(p.y-m.y)<2&&Math.hypot(p.x-m.x,p.z-m.z)<3;
  if(near(pos))return true;
  for(const r of people)if(r.isEnabled()&&near(r.position))return true;
  if(peers)for(const peer of peers.values())if(near(peer.f?.root.position))return true;
  return false;
}
function forage(now,floor,pos,peers){
  const flock=animals.filter(a=>a.kind==="crow");
  for(const item of floor){
    if(!item.dropped||item.loft||!["bread","meat","fish"].includes(item.sku)||
       Math.hypot(pos.x-item.x,pos.z-item.z)>48||InRiver(item)||flock.some(a=>a.meal?.id===item.id))continue;
    const y=floorHeight(item.x,item.z);
    const meal={...item,y,next:now};
    if(sheltered(item.x,y+.2,item.z)||frightened(meal,pos,peers))continue;
    const distance=a=>Math.hypot(item.x-a.x,item.z-a.z);
    const group=flock.filter(a=>distance(a)<55&&!a.meal&&!a.trip&&!(a.retry>now))
      .sort((a,b)=>distance(a)-distance(b)).slice(0,1+item.dropped%3);
    group.forEach((a,i)=>{
      const angle=2*Math.PI*i/group.length+item.dropped%6;
      const x=item.x-.34*Math.sin(angle),z=item.z-.34*Math.cos(angle);
      if(InRiver({x,z})||sheltered(x,y+.2,z)||Math.abs(floorHeight(x,z)-y)>.22)return;
      a.meal=meal;a.mealAngle=angle;
      depart(a,V(x,floorHeight(x,z)-.018,z),now);
    });
  }
}
function fly(a,now,floor,pos,request,peers){
  if(a.meal){
    const m=a.meal;
    const current=floor.find(i=>i.id===m.id&&i.dropped===m.dropped);
    if(!current||frightened(m,pos,peers)||Math.hypot(pos.x-m.x,pos.z-m.z)>52){
      a.meal=null;a.retry=now+4500;
      depart(a,a.stops[a.stop],now);
    }else if(!a.trip&&request&&now-a.landed>1700&&now-m.dropped>4100&&now>=m.next){
      m.next=now+2800;
      request("scavenge",m.id+"@"+m.dropped+"@"+(current.pecks||0));
    }
  }
  if(!a.untilFlight)a.untilFlight=now+1700+(a.id*3187)%11300;
  if(!a.trip&&!a.meal&&now>=a.untilFlight){
    a.stop=(a.stop+1)%a.stops.length;
    depart(a,a.stops[a.stop],now);
  }
  const trip=a.trip;
  if(trip){
    const u=clamp((now-trip.at)/trip.duration),{from,to,peak}=trip;
    BABYLON.Vector3.LerpToRef(from,to,ease(u),a.root.position);
    // Climb clear of the eaves before crossing, then settle feet first.
    a.root.position.y=u<.5?from.y+(peak-from.y)*Math.sin(u*Math.PI):
      to.y+(peak-to.y)*Math.sin((1-u)*Math.PI);
    if(u<1)return Math.min(1,Math.sin(Math.PI*u)*8);
    a.root.position.copyFrom(to);
    a.trip=null;
    a.untilFlight=now+9000+(a.id*1721+a.stop*1357)%17000;
    if(a.meal){a.direction=a.mealAngle;a.landed=now}
  }
  return 0;
}
let nextForage=0;
export function applyFleece(a,row,now,regrow=REGROW_MS){
 if(!a.fleece)return;
 const g=Math.floor(woolGrowth(row,now,regrow)*100)/100;
 if(a.growth===g)return;
 a.growth=g;
 a.fleece.scaling.set(.69+.31*g,.72+.28*g,.91+.09*g);
 a.tufts.scaling.set(.52+.48*g,.47+.53*g,.83+.17*g);
 a.tufts.setEnabled(g>.12);
 for(const sleeve of a.legFleece)sleeve.scaling.set(.73+.27*g,1,.76+.24*g);
}
export function updateAnimals(now,dt,pos,alarm,yaw=0,horses=[],floor=[],request,peers,fleece={},regrow=REGROW_MS){
  if(now>=nextForage){nextForage=now+600;if(floor.length)forage(now,floor,pos,peers)}
  const pan=(p,d)=>((p.x-pos.x)*Math.cos(yaw)-(p.z-pos.z)*Math.sin(yaw))/Math.max(1,d);
  for(const h of horses){
    const p=h.root.position,d=BABYLON.Vector3.Distance(pos,p);
    if(d<29&&now>=(h.callAt??0)){
      if(h.callAt)audio.animal(d<8?"snort":"horse",d,pan(p,d));
      h.callAt=now+7000+Math.random()*41000;
    }
  }
  for(const a of animals){
    const {root,x,z,dx,dz,walk,rest,id,body,head,tail,kind}=a;
    const wingbeat=a.crow?fly(a,now,floor,pos,request,peers):0;
    const far=a.crow?Math.hypot(root.position.x-pos.x,root.position.z-pos.z):Math.hypot(x+dx/2-pos.x,z+dz/2-pos.z);
    if(far>74){if(root.isEnabled())root.setEnabled(false);continue;}
    if(far>19&&now<a.next&&root.isEnabled())continue;
    a.next=now+(far>45?180:far>28?105:58);
    // Pause for contact, then gradually rejoin the shared route.
    a.delay=a.resume ? (now<=a.resume?now-a.pauseAt:(a.resume-a.pauseAt)*(1-ease((now-a.resume)/14000))):0;
    const wool=a.kind==="sheep"?fleece[id]:null,shornContact=occupied(wool,now);
    if(a.fleece)applyFleece(a,wool,now,regrow);
    const t=(a.fleece?sheepClock(wool,now):now-a.delay)/1000+id*19.731,half=walk+rest,phase=t%(2*half),back=phase>=half;
    const time=phase%half,progress=clamp(time/walk),moving=time<walk;
    let u=back?1-progress:progress;
    const active=shornContact||now<a.until;
    if((a.deer||id>=36&&id<=40||kind==="marmot")&&active){
      const left=(a.until-now)/1000;
      u+=(a.escape-u)*ease((12-left)/2.4)*ease(left/6);
    }
    const speed=a.crow||a.u==null||now-a.last>500?0:Math.abs(u-a.u)*Math.hypot(dx,dz)/Math.max(.001,(now-a.last)/1000);
    a.u=u;a.last=now;
    const wander=(a.dog?.55:a.sheep?.24:0)*Math.sin(u*Math.PI*2+id);
    const px=x+dx*u+wander,pz=z+dz*u;
    if(!a.crow)root.position.set(px,floorHeight(px,pz),pz);
    const dist=BABYLON.Vector3.Distance(pos,root.position);
    if((a.deer||id>=36&&id<=40||kind==="marmot")&&!active&&(dist<5.5||horses.some(h=>BABYLON.Vector3.Distance(h.root.position,root.position)<4))){react(id,"flee",now);alarm(id,"flee");audio.animal(kind,dist,pan(root.position,dist),true);}
    const turn=ease((time-half+1.1)/1.1);
    let angle=Math.atan2(dx+(a.dog?.55:a.sheep?.24:0)*Math.PI*2*Math.cos(u*Math.PI*2+id),dz)+(back?Math.PI:0)+turn*Math.PI;
    if((a.deer||id>=36&&id<=40||kind==="marmot")&&active)angle=Math.atan2(dx,dz)+((a.escape===1)===(a.until-now>6000)?0:Math.PI);
    if(a.crow)angle=a.direction??0;
    const delta=angle-root.rotation.y;
    root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(root.isEnabled()?Math.min(1,dt*11):1);
    if(!root.isEnabled())root.setEnabled(true);
    const elapsed=Math.min(.24,Math.max(.001,(now-(a.tick??now-16))/1000));
    a.tick=now;
    const blend=1-Math.exp(-elapsed*9);
    const flap=wingbeat;
    const idle=ease((time-walk)/.86)*ease((half-time)/1.52);
    const nap=(a.cat||a.dog)&&!active?ease((time-walk-2)/1.6)*ease((half-time-2)/1.5):0;
    a.resting=(a.resting||0)+(nap-(a.resting||0))*blend;
    const down=a.resting;
    const running=a.deer&&speed>1.75;
    const strideLength=(a.bird?.29:a.cat?.67:a.sheep?.76:running?1.98:a.deer?1.37:.96)*root.scaling.x;
    const stride=clamp(speed/(a.bird?.26:.37))*(1-flap);
    a.pace=(a.pace||0)+(stride-(a.pace||0))*blend;
    a.cycle=((a.cycle||0)+speed*elapsed/strideLength)%1;
    const step=a.cycle*Math.PI*2;
    const heave=.004*Math.sin(t*2.27)+a.pace*(running?.065:.012)*Math.sin(step*2);
    body.position.y=a.h+heave-down*(a.cat?.319:.365);
    body.rotation.z=a.pace*.025*Math.sin(step);
    body.rotation.x=(running?.08*Math.sin(step):0)+flap*.14*Math.cos(progress*Math.PI);
    // Four-beat walk. The planted foot travels backwards at the body's speed.
    for(const {hip,knee,bone,side,end} of a.legs){
      const cycle=(a.cycle+(side<0?.5:0)+(end===1?(running?.49:.23):0))%1;
      const stance=running?.43:.6;
      const lift=clamp((cycle-stance)/(1-stance));
      const arc=Math.sin(lift*Math.PI);
      const sweep=(cycle<stance?cycle/stance:ease(1-lift))-.5;
      const reach=sweep*stance*strideLength/root.scaling.x*a.pace;
      const height=bone*1.94+heave-arc*bone*.34*a.pace;
      const bend=Math.acos(clamp(Math.hypot(height,reach)/(2*bone)))*(end===1?-1:1);
      const fold=Math.max(down,flap);
      hip.rotation.x=(Math.atan2(reach,height)-bend)*(1-fold)+(end===1?1.36:-1.29)*fold;
      knee.rotation.x=2*bend*(1-fold)+(end===1?-2.79:2.85)*fold;
    }
    for(let i=0;i<a.wings.length;i++){
      const wing=a.wings[i],side=i?1:-1;
      wing.scaling.x=a.crow?.31+.69*flap:.79;
      wing.rotation.z=side*(-1.34*(1-flap)+flap*(.16+.86*Math.sin(t*24)));
      wing.rotation.x=-.19*(1-flap);
    }
    const response=active?ease((a.until-now)/480)*ease((2600-a.until+now)/480):0;
    tail.rotation.x=a.cat?.83-down*.87:a.dog?-.46+.51*response:a.hen?.71:a.crow?.03:-1.04;
    tail.rotation.y=(a.cat?down*1.33:0)+Math.sin(t*(a.dog?6:1.68))*(a.dog?.16+.55*response:a.cat?.19:.047);
    const graze=(a.deer||a.sheep)&&!active?idle*ease((Math.sin(.77*t)+.76)*2):0;
    const peck=a.meal&&!a.trip?.42+.58*Math.sin(t*6)**2:a.hen?idle*Math.pow(Math.max(0,Math.sin(t*5.1)),3):0;
    const nibble=a.event==="offer"?response:0;
    const pet=a.event==="pet"?response:0;
    const lower=Math.max(graze,peck,nibble);
    a.lower=(a.lower||0)+(lower-(a.lower||0))*(a.hen?1-Math.exp(-elapsed*25):blend);
    const dip=a.lower;
    head.rotation.x=dip*(a.deer?1.97:a.sheep?1.48:a.hen?1.96:1.24)+down*.89-.23*pet+.033*Math.sin(t*1.9)+.044*a.pace*Math.sin(step);
    head.position.y=.046-dip*(a.deer?.207:a.sheep?.173:a.hen?.054:.124);
    a.skull.rotation.x=.11-head.rotation.x*.59+dip*.27+.056*Math.sin(t*4.7)*dip;
    head.rotation.y=.19*Math.sin((shornContact?now/1000:t)*.86)+.12*Math.sin(t*1.7)+down*.92;
    a.skull.rotation.y=(dist<4&&!active&&!moving?.32*Math.sin(t*1.3):0)+.23*Math.tanh(3*Math.sin(t*(a.bird?2.8:.51)))*(1-down)*(1-dip);
    if(!a.deer&&dist<32&&now>=(a.callAt??0)){
      if(a.callAt&&down<.5)audio.animal(kind,dist,pan(root.position,dist));
      a.callAt=now+(a.callAt?22000:2700)+Math.random()*(a.callAt?48000:16000);
    }
  }
}
