import {MILL,millHeight,BAKER,bakerPhase} from "./mill.js";
import {PROPERTIES,INN_ROOMS} from "./housing-spec.js";
import {conversation,routineTime} from "./dialogue.js";
import {regionalName} from "./dialogue-lines.js";
import {stations} from "./stations.js";
import {visits} from "./visits.js";
import {homes as alpine,errands} from "./alp.js";
import {residents} from "./woodmap.js";
import * as T from "./town.js";
import { V, rot, Block, Joint, Oval, Surface, bake } from "./render.js";

export const homes=[], folk=[];
import {rhythm,draw} from "./rhythm.js";
export function household() {
  for(const h of T.homes) homes.push({...h});
  for(const [x,z,w,d] of [[-14,-1,4.22,6.3],[-32,112,5,6],[58,18.7,5.2,6.6],[56,77,5.2,6.5]])
    homes.push({x,z,bx:x-w/2+.81,bz:z+d/2-1.38,cx:x+.42,cz:z+d/2-.65});
  for(const z of [75,79,83,87,91])
    homes.push({x:-32.74,z,bx:-32.74,bz:z-1.16,cx:-31.3,cz:z+1.29,cell:true});
  homes.push(...[...residents,...alpine].map(h=>({...h})));
homes.push({x:94,z:572.5,bx:94,bz:574.23,cx:94,cz:576.3});
  // Martin moved his household into the bakehouse loft. His former
  // cottage remains available, retaining its own bed, sign and coffer.
  const former=homes[2];
  homes[2]={x:14,z:31,bx:BAKER.bed[0],bz:BAKER.bed[2],cx:BAKER.coffer[0],cz:BAKER.coffer[2],loft:true};
  homes.push(former);
  const oldDoor=T.doors.find(d=>d.home===2);if(oldDoor)oldDoor.home=homes.length-1;
  // The unoccupied country houses come after every existing household,
  // keeping all NPC, dwelling and coffer keys stable.
  for(const p of PROPERTIES.filter(p=>p.style)){
    const [bx,bz]=p.bed;
    homes.push({x:p.cx,z:p.cz,bx,bz,noCoffer:true,property:p.id});
  }
  for(const r of INN_ROOMS)homes.push({x:r.cx,z:r.cz,bx:r.bed[0],bz:r.bed[1],noCoffer:true,loft:true,guestRoom:r.id});
  for(const p of PROPERTIES.filter(p=>p.existing))homes.push({x:p.cx,z:p.cz,bx:p.bed[0],bz:p.bed[1],noCoffer:true,property:p.id});
  for(const [i,h] of homes.entries()){
    h.id="home"+i;
    h.y=h.loft?2.2:T.floorHeight(h.x,h.z);
    const owner=roster.find(r=>r[0]===i);
    // An ivory hanging board marks unoccupied houses. Tap any board to inspect it.
    if(h.side) {
      const x=h.x+h.side*2.52,z=h.z-1.98;
      Block("Sign bracket",V(x,1.81,z),V(.36,.065,.58),T.timber);
      const board=Block("House sign",V(x,1.44,z),V(.13,.61,.49),owner?T.timber:T.linen);
      board.action={house:i};
      for(const a of [-1,1])
        Block("Carved border",V(x+h.side*.071,1.44+a*.24,z),V(.036,.04,.48),owner?T.grain:T.iron);
      const emblem=Block("House mark",V(x+h.side*.08,1.44,z),V(.035,.208,.208),
        owner?[T.sage,T.grain,T.madder][i%3]:T.spruce);
      emblem.rotation.x=Math.PI/4;
    }
    h.bed=V(h.bx,h.y,h.bz);
    if(!h.noCoffer){
    const lid=Block("Coffer",V(h.cx,h.y+.29,h.cz),V(.92,.58,.58),T.timber,true);
    lid.action={chest:i};
    for(const d of [-.32,.32]) Block("Bands",V(h.cx+d,h.y+.32,h.cz),V(.06,.55,.605),T.iron);
    Block("Hasp",V(h.cx,h.y+.43,h.cz-.303),V(.11,.135,.024),T.grain);
    const cover=Block("Coffer lid",V(h.cx,h.y+.61,h.cz),V(.97,.089,.63),T.leather);
    cover.action=lid.action;
    }
    // Use the actual bed surface as the pick target, including existing cells and cottages.
    const sheet=Block("Bed runner",V(h.bx+(h.cell?.28:0),h.y+.68,h.bz-(h.cell?0:.25)),h.cell?V(1.45,.022,.81):h.guestRoom?V(.96,.022,1.46):V(.98,.022,1.62),[T.sage,T.madder,T.spruce,T.grain][i%4]);
    sheet.action={bed:i};
  }
}

// Home, name, trade, daily implement, keepsake, workplace, second round.
// Original residents retain their clothes and roles. Additional workers have individual portraits.
export const roster=[
 [0,"Agnès","Innkeeper","tankard","cellar key",[4.9,15.28],[6.8,13.29]],
 [2,"Martin","Baker","loaf","flour sack",[12.45,32.28],[13.8,30.35]],
 [3,"Rose","Fruit seller","apple","pear basket",[6.6,25.2],[4.7,28]],
 [4,"Gilles","Cheesemonger","cheese","salt pot",[6.6,36.8],[4.8,33]],
 [17,"Robin","Fisherman","net needle","spare line",[46.4,18.5],[45.7,19.1]],
 [1,"Luc","Scribe","ledger","ink pot",[-6.35,5.36],[4.8,29.3]],
 [6,"Anne","Seamstress","spool","linen",[5.5,30.25],[-2,40]],
 [9,"Colin","Porter","parcel","leather belt",[-1,6],[5,27]],
 [8,"Marcel","Miller","meal sack","hand sieve",MILL.work,[10.6,32]],
 [10,"Ysabel","Weaver","shuttle","dyed wool",[-17,45.2],[-18.5,24]],
 [13,"Pierre","Vintner","pruning knife","wine jug",[-46,44],[-32,48]],
 [15,"Jeanne","Farmer","hoe","seed bag",[-23,-14],[-7,-19]],
 [16,"Hugues","Beekeeper","honeycomb","wax taper",[-36,107],[-34,104]],
 [18,"Alix","Forester","staff","basket of nuts",[51,69],[50,49]],
 [7,"Simon","Stable hand","rake","brush",[11.9,11.5],[11.9,18.8]],
 [19,"Matthieu","Cloister monk","psalter","rosary",[-20.7,74.35],[-8,90.55]],
 [20,"André","Gardener monk","hoe","herb seeds",[-14.2,78.2],[-14.5,87.4]],
 [21,"Rémi","Cook monk","ladle","cellar key",[-25,81.5],[-25,83.5]],
 [22,"Benoît","Cantor","gradual","quill",[-.65,84.8],[-23.7,89]],
 ...[...residents,...alpine].map(h=>[h.id,regionalName(h.id)||"Resident "+h.id,h.job,h.item,h.keep,...h.paths[2]]),
 [23,"Paul","Sacristan","taper","altar linen",[1.2,86.05],[1,75]]
];

export function lieDown(f,h,time){
  f.root.position=h.bed.clone();
  f.root.rotation.y=h.cell?Math.PI/2:Math.PI;
  f.body.position=V(0,.884+.006*Math.sin(time*1.7),0);
  f.body.rotation=rot(-90,0,0);
  f.head.rotation=rot(5,9,0);
  f.leftLeg.rotation=rot(0,0,-4);
  f.rightLeg.rotation=rot(-6,0,4);
  f.leftKnee.rotation=V();
  f.rightKnee.rotation=rot(10,0,0);
  f.leftArm.rotation=rot(-6,0,-11);
  f.rightArm.rotation=rot(-6,0,11);
  f.cape.rotation=V();
}

function implement(f,kind){
  const hand=Joint(f.rightElbow,kind,V(0,-.31,0));
  const shaft=(x,y,z,w,d,l,m)=>Block(kind,V(x,y,z),V(w,d,l),m,false,hand);
  if(kind==="ladle"){
    shaft(0,0,.22,.032,.032,.55,T.timber);
    Oval("Ladle bowl",hand,V(0,-.02,.49),V(.15,.074,.15),T.leather);
    Oval("Broth",hand,V(0,.009,.49),V(.12,.015,.12),T.grain);
  }else if(kind==="axe"){
    shaft(0,.08,0,.045,.88,.045,T.timber);
    shaft(0,-.31,.06,.082,.17,.28,T.iron);
  }else if(kind==="billet")shaft(0,0,.03,.14,.16,.65,T.timber);
  else if(kind==="basket")Oval(kind,hand,V(0,-.15,.07),V(.32,.24,.38),T.grain);
  else if(["hoe","rake","staff"].includes(kind)){
    shaft(0,.03,0,.042,1.57,.042,T.timber);
    if(kind!=="staff") shaft(0,-.74,0,.31,.046,.12,T.iron);
    if(kind==="rake") for(let i=-2;i<=2;i++)shaft(.068*i,-.8,0,.018,.12,.025,T.timber);
  } else if(["ledger","gradual","psalter"].includes(kind)){
    shaft(0,0,.04,.19,.064,.24,T.linen);
    for(const y of [-.04,.04])shaft(0,y,.04,.208,.017,.255,T.leather);
  } else if(["loaf","apple","cheese","meal sack","parcel","honeycomb"].includes(kind)){
    const size=kind==="apple"?.11:kind==="meal sack"?.31:.21;
    Oval(kind,hand,V(),V(size,size*.84,size),kind==="apple"?T.madder:T.grain);
  } else {
    hand.empty=true;
  }
  return hand;
}

function path(points) {
  let length=0;
  const segments=[];
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z;
    const size=Math.hypot(dx,dz);
    segments.push({x,z,dx,dz,at:length,size,y:points[i-1][2],endY:points[i][2]});
    length+=size;
  }
  return {segments,length};
}
export function populate(trips) {
  const original=[...T.merchants,...T.residents.map(r=>r.figure)];
  const monks=[...T.monks.map(r=>r.figure),...T.prayingFigures];
  const dyes=[[118,92,62],[104,61,68],[66,86,65],[111,80,41],[130,107,73],[57,79,71],[89,72,60]];
  for(const [j,[i,name,job,item,keepsake]] of roster.entries()) {
    const h=homes[i];
    let f=h.cell?monks[i-19]:original[j];
    if(!f) {
      f=T.CreateFigure(job,Surface(job,dyes[(j-8)%dyes.length],2),41+j);
      T.people.push(f.root);
    }
    f.root.renderRange=104;
    h.owner={name,job,item,keepsake};
    let routes=(h.paths||trips[i]).map(path);
    if(i===2)routes=[
      path([[15.4,30.70,2.2],[15.62,30.30,2.2]]),
      path([[15.62,30.30,2.2],[15.62,29,2.2],[15.30,29,2.2],[12.68,29,0],[12.36,29,0],[12.36,30.60,0],[12.5,32.25,0]]),
      path([[12.5,32.25],[13.7,32.25],[14.15,32.62],[14.15,31.25],[14.45,30.38]])];
    if(i===8){
      const stairs=[MILL.work,[37,90.35,MILL.ground],[37,94.35,MILL.upper],[37,94.90,MILL.upper],[35.5,94.90,MILL.upper],[35.45,92.7,MILL.upper]];
      stairs[0]=[...MILL.work,MILL.ground];
      routes=[path(trips[i][0]),path(trips[i][1]),path(stairs)];
    }
    const worker={f,h,i,name,job,kit:implement(f,item),routes};
    if(h.cell){
      worker.bread=Joint(f.rightElbow,"Refectory bread",V(0,-.31,.01));
      Oval("Morsel",worker.bread,V(),V(.095,.061,.07),T.grain);
      worker.bread.setEnabled(false);
    }
    if(h.cell)worker.stations=Object.fromEntries(Object.entries(stations[i]).map(([k,v])=>[k,path(v)]));
    if(i===15||i===24){
      const road=[[-23,-14],[-12,-30],[-7,-37],[-12,-51],[-39,-50],[-73,-43],[-97,-24],[-104,1],[-130,-9],[-155,-6],[-180,-18],[-206,-26],[-231,-5]];
      worker.exchange=path(i===15?road:road.reverse());
    }
    if(h.alternate)worker.alternate=path(h.alternate);
    if(visits[i])worker.exchange=path(visits[i]);
    if(i===8)worker.exchange=path(trips[i][2]);
    if(errands[i])worker.exchange=path(errands[i]);
    folk.push(worker);
    h.worker=worker;
    f.root.action={person:i,...(job==="Fisherman"?{fisher:true}:{})};
    // Vary the household work surfaces, from writing desks to cloth and produce.
    if(h.side) {
      const px=h.x-h.side*.19;
      if(["Scribe","Weaver","Seamstress"].includes(job)){
        for(let k=0;k<3;k++) Block("Folio",V(px-.28,h.y+.78+k*.047,h.z+1.97),
          V(.28,.044,.34),k%2?T.linen:T.leather);
      } else {
        for(let k=0;k<2;k++) Oval("Kitchen shelf",null,V(px+.29,h.y+.83,h.z+1.64+k*.21),
          V(.16,.15,.17),job==="Fruit seller"?T.madder:T.grain);
      }
    }
  }
  bake();
  for(const w of folk) for(const m of w.f.root.getChildMeshes()){
    m.isPickable=true;
    m.metadata=w.f.root.action;
  }
}
function travel(w,path,distance,reverse=false){
  const d=reverse ? path.length-distance : distance;
  const s=path.segments.find(v=>v.at+v.size>=d) || path.segments.at(-1);
  const t=Math.max(0,Math.min(1,(d-s.at)/s.size));
  const x=s.x+t*s.dx,z=s.z+t*s.dz;
  const height=Number.isFinite(s.y)&&Number.isFinite(s.endY)?s.y+(s.endY-s.y)*t:
    w.i===8?(millHeight(x,z,0)??T.floorHeight(x,z)):T.floorHeight(x,z);
  w.f.root.position.set(x,height,z);
  return Math.atan2(s.dx,s.dz)+(reverse?Math.PI:0);
}
// Compose a visit once. A person can linger, double back, or leave work unfinished.
function visit(w,n,budget,speed,round){
  const {i,h}=w;
  const stages=[];
  let k=2,used=0;
  const pick=max=>draw(i,n,k++)%max;
  const add=(seconds,action,distance,dir=0)=>{
    stages.push({route:round,from:used,to:used+=seconds,action,distance,dir});
  };
  if(i===21){
    const walk=round.length/speed;
    while(used<budget){
      add(29+pick(14),"Preparing stew",0);
      add(walk,"Making rounds",0,1);
      add(13+pick(9),"Serving meals",round.length);
      add(5,"In silence",round.length);
      add(walk,"Making rounds",round.length,-1);
      add(10+pick(6),"Infusing herbs",0);
    }
    // End at the hearth so the return to the cell starts in the same place.
    const last=stages.findIndex(s=>s.to>budget && (s.distance || s.dir));
    if(last>=0){
      let j=last;
      while(j>0 && stages[j].distance)j--;
      stages.splice(j);
      used=stages.at(-1).to;
      add(budget-used,"Preparing stew",0);
    }
    return {n,stages};
  }
  const prayer=h.cell && i!==20 && i!==21;
  const quiet=()=>h.cell?"In silence":i===17?"Watching the water":"Taking a pause";
  if(w.alternate){
    let next=pick(2);
    while(used<budget){
      round=next?w.alternate:w.routes[2];
      next=1-next;
      add(Math.min(budget-used,24+pick(48)),"At work",0);
      const walk=round.length/speed,stay=14+pick(32);
      if(budget-used<2*walk+stay){
        if(used<budget)add(budget-used,quiet(),0);
        break;
      }
      add(walk,"Making rounds",0,1);
      add(stay,quiet(),round.length);
      add(walk,"Making rounds",round.length,-1);
    }
    return {n,stages};
  }
  const limit=w.exchange===round?1:pick(5)===0?0:1+pick(4);
  let trips=0;
  while(used<budget){
    const wait=Math.min(budget-used,34+pick(h.cell?145:97));
    add(wait,prayer?"At prayer":"At work",0);
    if(used>=budget) break;
    const distance=round.length*(round!==w.exchange && pick(4)===0?.35+.01*pick(46):1);
    const walk=distance/speed,stay=18+pick(92);
    if(trips<limit && budget-used>2*walk+stay+8){
      trips++;
      add(walk,"Making rounds",0,1);
      add(stay,distance<round.length || pick(3)!==0?quiet():prayer?"At prayer":"At work",distance);
      add(walk,"Making rounds",distance,-1);
    }else add(Math.min(budget-used,16+pick(80)),quiet(),0);
  }
  return {n,stages};
}
// Relative to the first toll. A late arrival samples the same procession.
const stairSeconds=19, tollInterval=4;
function monasteryVisit(w,n,budget,speed,round,origin){
  const {i}=w, j=i-19,stages=[];
  const {choir,meal,tower}=w.stations;
  let at=0,segment=0;
  const ordinaryUntil=end=>{
    const work=visit(w,3*n+segment++,end-at,speed,round);
    for(const s of work.stages)stages.push({...s,from:s.from+at,to:Math.min(end,s.to+at)});
    at=end;
  };
  function add(seconds,action,route,dir=0,face=0){
    if(seconds<=0)return;
    stages.push({from:at,to:at+=seconds,action,route,dir,face,common:true});
  }
  const walk=(route,dir)=>add(route.length/speed,"Procession",route,dir);
  const dinner=900-origin, bell=2700-origin;
  const mealFace=j===2||j===3?Math.PI:0;
  ordinaryUntil(dinner-39+[8,5,11,3,0][j]);
  walk(meal,1);
  add(dinner-at,"At table",meal,0,mealFace);
  add(120,"Meal",meal,0,mealFace);
  add([0,1.6,3.2,2,6.4][j],"At table",meal,0,mealFace);
  walk(meal,-1);
  if(tower){
    ordinaryUntil(bell-1-stairSeconds-tower.length/speed);
    walk(tower,1);
    add(stairSeconds,"Climbing",null,1);
    add(11,"Ringing",null);
    add(stairSeconds,"Descending",null,-1);
    walk(tower,-1);
  }else ordinaryUntil(bell+10+[4,7,0,9][j]);
  walk(choir,1);
  const face=j<3?Math.PI/2:-Math.PI/2;
  add(bell+48-at,"Gathering",choir,0,face);
  add(180,"Vespers",choir,0,face);
  add([0,2,4,6,8][j],"Gathering",choir,0,face);
  walk(choir,-1);
  ordinaryUntil(budget);
  return {n,stages};
}
function gathering(w,s,elapsed){
  const t=Math.max(0,elapsed-s.from),span=s.to-s.from,root=w.f.root;
  w.common=true;w.action=s.action;w.phase=t;w.moving=!!s.dir;
  if(!s.route){
    // Follow the same spiral as the player, then step up to the pull rope.
    const q=s.dir===1?t:s.dir===-1?span-t:span+stairSeconds;
    const step=T.stairPoint(1,T.stairEnd*Math.min(1,q/(stairSeconds-1)));
    const landing=Math.max(0,Math.min(1,q-stairSeconds+1));
    root.position.copyFrom(step.p);
    root.position.x+=.15*landing;root.position.z+=.68*landing;
    w.angle=landing?-.44:step.yaw;
    if(s.dir<0)w.angle+=Math.PI;
    return;
  }
  const pos=s.route.length*(s.dir===1?t/span:s.dir===-1?1-t/span:1);
  const yaw=travel(w,s.route,pos);
  w.angle=s.dir?yaw+(s.dir<0?Math.PI:0):s.face;
  if(s.route===w.stations.meal){
    const blend=s.dir===1?Math.min(1,span-t):s.dir===-1?Math.min(1,t):1;
    w.sit=s.dir?1-blend:1;
    root.position.z+=(s.face?77.03:75.17)*w.sit-root.position.z*w.sit;
  }
}
function communalPose(w,clock){
  const {f,phase:t,i,action}=w;
  if(w.sit){
    T.PoseSeated(f,.46,w.sit);
    if(action==="Meal"){
      const bite=Math.max(0,Math.sin(t*.86+i))**3;
      f.rightArm.rotation=rot(-51-9*bite,0,8);
      f.rightElbow.rotation.x=-.44-1.42*bite;
      f.head.rotation.x=.19+.12*bite;
    }
  }else if(action==="Ringing"){
    const beat=(t-1+tollInterval)%tollInterval;
    const pull=beat<.54?Math.sin(Math.PI*beat/.54):0;
    f.leftArm.rotation=rot(-121+36*pull,0,-13);
    f.rightArm.rotation=rot(-108+34*pull,0,12);
    T.bend(f,.18*pull,.22*pull);
    f.head.rotation.x=-.28+.25*pull;
  }else if(!w.moving){
    const service=action==="Vespers";
    const bow=service?Math.max(0,1-Math.abs(t-4)/3,1-Math.abs(t-176)/3):0;
    const verse=service && Math.floor(t/12)%2===(i<22?0:1);
    f.leftArm.rotation=rot(-50,0,18);f.rightArm.rotation=rot(-50,0,-18);
    f.head.rotation.x=(verse?.05:.24)+bow*.23+.025*Math.sin(clock*1.8+i);
    T.bend(f,.06+.32*bow+.018*Math.sin(clock*1.2+i),.42*bow);
  }
}

export function routines(dt,now,viewer,bakerState) {
  const clock=now/1000;
  for (const w of folk) {
    // Route position comes from the shared clock, so skipping distant
    // poses never changes where a villager is when approached.
    const q=w.f.root.position;
    const d2=viewer?(q.x-viewer.x)**2+(q.z-viewer.z)**2:0;
    w.skip=!!(w.updated&&now>=w.updated&&now-w.updated<(d2>10404?450:d2>2025?100:d2>625?50:0));
    if(w.skip)continue;
    w.elapsed=w.updated&&now>w.updated?Math.min(.45,(now-w.updated)/1000):dt;
    w.updated=now;
    const {i,f,h,routes:[room,commute,local]}=w;
    const timing=rhythm(i,now),talk=conversation(i,now),adjusted=routineTime(i,now);
    // The actual physical pose is held independently of scheduled sleep,
    // communal events and baker stock changes. Receive only near, validated
    // events; the same position is shared with every observing client.
    if(talk){
      const root=f.root;
      if(Number.isFinite(talk.x+talk.y+talk.z))root.position.set(talk.x,talk.y,talk.z);
      if(i===2&&w.onSite&&Number.isFinite(w.localDistance))w.resumeBaker=w.localDistance;
      w.resumeBed=true;w.asleep=false;w.common=false;w.moving=false;w.quiet=false;w.greeting=talk;w.talk=talk;
      w.angle=Math.atan2(talk.tx-root.position.x,talk.tz-root.position.z);
      w.action="Talking";
      if(!w.restElbow)w.restElbow=f.rightElbow.rotation.clone();
      continue;
    }
    w.talk=null;w.greeting=null;
    const {t,n,length,rest,asleep,carrying}=adjusted===now?timing:rhythm(i,adjusted), speed=1.17+(i%4)*.058;
    const round=w.exchange && draw(i,n,8)%3===0?w.exchange:local;
    const root=f.root;
    if(!w.restElbow)w.restElbow=f.rightElbow.rotation.clone();
    f.rightElbow.rotation.copyFrom(w.restElbow);
    for(const ankle of f.boots)ankle.rotation.x=0;
    w.common=false;w.asleep=asleep;
    w.onSite=false;w.sit=0;
    w.quiet=false;
    w.carrying=i!==2 && carrying && !w.kit.empty;
    if(w.asleep){
      w.kit.setEnabled(false);
      w.bread?.setEnabled(false);
      // An interaction can span the instant the resident's schedule says
      // to lie down. Finish the last short walk to the bed after the visitor
      // leaves rather than jumping from the room threshold to the mattress.
      const delta=h.bed.subtract(root.position),dist=delta.length(),step=speed*w.elapsed;
      if(w.resumeBed&&dist>step+.04&&dist<3&&Math.abs(delta.y)<.20){
        root.position.addInPlace(delta.scale(step/dist));
        w.asleep=false;w.moving=true;w.angle=Math.atan2(delta.x,delta.z);w.action="Going to bed";
        continue;
      }
      w.resumeBed=false;w.action="Sleeping";
      lieDown(f,h,clock+i);
      continue;
    }
    f.head.rotation=V();
    let moving=false,angle=0;
    const left=Math.min(t-rest,length-t);
    const returning=t-rest>length-t;
    const walk=(p,elapsed,back)=>{
      moving=elapsed*speed<p.length;
      return travel(w,p,elapsed*speed,back);
    };
    if(left<10){
      angle=walk(room,left,false);
      if(returning)angle+=Math.PI;
      if(!moving) angle=Math.atan2(h.cx-root.position.x,h.cz-root.position.z);
      w.action=moving?"At home":returning?"Putting things away":"Getting ready";
    } else if((left-10)*speed<commute.length){
      angle=walk(commute,left-10,false)+(returning?Math.PI:0);
      w.action=returning?"Walking home":"Going to work";
    } else {
      w.onSite=true;
      if(i===2){
        const stage=bakerPhase(bakerState,adjusted),mix=local.segments[1].at+local.segments[1].size;
        const target=stage.at<=1?stage.at*mix:mix+(stage.at-1)*(local.length-mix);
        let distance=target,back=stage.back;
        // Selling bread can alter the baker's server-driven work phase
        // during a trade. Rejoin the actual indoor route, never teleport
        // to a newly selected station when the visitor closes the ledger.
        if(w.resumeBaker!=null){
          const delta=target-w.resumeBaker,step=speed*w.elapsed;
          if(Math.abs(delta)>step){distance=w.resumeBaker+Math.sign(delta)*step;back=delta<0;w.resumeBaker=distance;}
          else w.resumeBaker=null;
        }
        w.localDistance=distance;
        angle=travel(w,local,distance)+(back?Math.PI:0);
        moving=w.resumeBaker!=null||stage.action==="Making rounds";
        if(!moving)angle=stage.at===0?0:Math.PI/2;
        w.action=moving&&w.resumeBaker!=null?"Returning to work":stage.action;w.carrying=stage.carry;w.quiet=!moving&&stage.action==="Serving bread";
      }else{
      const approach=10+commute.length/speed;
      if(w.visit?.n!==n){
        const budget=length-rest-2*approach;
        w.visit=h.cell?monasteryVisit(w,n,budget,speed,round,(i-19)*64+rest+approach):visit(w,n,budget,speed,round);
      }
      const elapsed=t-rest-approach;
      const stage=w.visit.stages.find(s=>elapsed+1e-7<s.to)??w.visit.stages.at(-1);
      if(stage.common){
        w.carrying=false;
        if(w.kit.isEnabled())w.kit.setEnabled(false);
        if(w.bread.isEnabled()!==(stage.action==="Meal"))w.bread.setEnabled(stage.action==="Meal");
        gathering(w,stage,elapsed);
        continue;
      }
      const {distance,dir,action,from}=stage;
      moving=dir!==0;
      angle=travel(w,stage.route,distance+dir*(elapsed-from)*speed)+(dir<0?Math.PI:0);
      if(!moving && !distance)
        angle=[Math.PI/2,Math.PI/2,Math.PI/2,0,Math.PI][i]??(w.alternate?[0,1.57,1.57,3.14,3.14,0,0,0,0,0,0,1.57,0,0,-1.57,0][i-36]:i===17?-1.25:h.cell?0:i*2.4);
      if(i===3 && round===w.exchange && !moving && distance===round.length){
        const u=Math.min(1,(elapsed-from)*1.6,(stage.to-elapsed)*1.6);
        w.sit=Math.max(0,u*u*(3-2*u));
        root.position.z-=.75*w.sit;
        angle=0;
      }
      if(i===21&&!moving)angle=distance?0:Math.PI;
      if(i===8&&!moving&&w.onSite)angle=-Math.PI/2;
      w.action=action;
      w.quiet=!moving && (i===21?action==="In silence":action!=="At work" && action!=="At prayer");
      }
    }
    if(w.kit.isEnabled()!==w.carrying)w.kit.setEnabled(w.carrying);
    if(w.bread?.isEnabled())w.bread.setEnabled(false);
    w.greeting=talk||null;
    w.talk=talk&&!(h.cell&&moving)?talk:null;
    w.angle=w.talk?Math.atan2(talk.tx-root.position.x,talk.tz-root.position.z):angle;
    w.moving=w.talk?false:moving;
  }
  // Resolve glances only after everyone has arrived at their shared position.
  for(const w of folk){
    if(w.asleep||w.skip) continue;
    const {f,i,moving}=w,root=f.root;
    let angle=w.angle;
    if(w.quiet&&!w.talk){
      let best=3.25;
      for(const other of folk){
        if(other===w || !other.onSite || other.moving || other.action==="At prayer") continue;
        const p=other.f.root.position,q=root.position;
        const d=Math.hypot(p.x-q.x,p.z-q.z);
        if(d<.5 || d>=best || Math.abs(p.y-q.y)>.5) continue;
        best=d;
        angle=Math.atan2(p.x-q.x,p.z-q.z);
        w.action=(other.quiet?"Keeping company":"Watching");
      }
    }
    const delta=angle-root.rotation.y;
    root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,w.elapsed*9);
    T.Animate(f,moving?.87:0,false,w.elapsed);
    if(w.common){communalPose(w,clock);continue}
    if(w.talk){
      f.head.rotation.x=.05+.045*Math.sin(clock*3+i);
      f.head.rotation.y=0;
      f.rightElbow.rotation.copyFrom(w.restElbow);
      w.kit.rotation.x=-f.rightArm.rotation.x-f.rightElbow.rotation.x-f.body.rotation.x;
      if(w.sit)T.PoseSeated(f,.49,w.sit);
      continue;
    }
    const beat=Math.sin(clock*(1.2+i%4*.56)+i);
    if(w.quiet || (!moving && !w.onSite)){
      f.head.rotation.y=.32*Math.sin(clock*.23+i);
      f.head.rotation.x=.08+.08*Math.sin(clock*.41+i);
      f.head.rotation.z=.035*Math.sin(clock*.37+i);
      f.rightArm.rotation=rot(-12,0,9);
    } else if(!moving){
      f.head.rotation.y=.24*Math.sin(clock*.63+i);
      const tending=["Farmer","Stable hand","Gardener monk","Vintner","Gardener","Gatherer","Burner","Coppicer","Woodcutter"].includes(w.job);
      f.body.rotation.x=(tending?.25:.07)+(tending?.17:.05)*beat;
      f.rightArm.rotation=rot(tending?-24+19*beat:-38+9*beat,0,12);
      f.leftArm.rotation=rot(w.action==="At prayer"?-48:-15-7*beat,0,-11);
      if(i===2&&w.onSite&&["Kneading dough","Tending oven","Stacking bread"].includes(w.action)){
        const press=.5-.5*Math.cos(clock*(w.action==="Kneading dough"?4.2:1.9));
        f.body.rotation.x=.22+.14*press;f.head.rotation.x=.31;
        f.rightArm.rotation=rot(-38-16*press,0,8);
        f.leftArm.rotation=rot(-38-16*press,0,-8);
        f.rightElbow.rotation.x=-.48+.24*press;
        f.leftElbow.rotation.x=-.48+.24*press;
      }else if(w.job==="Smith"||w.job==="Coppicer"||w.job==="Woodcutter"){
        f.rightArm.rotation=rot(-76+48*beat,0,11);
        f.leftArm.rotation=rot(-38+18*beat,0,-13);
      }else if(w.action==="At prayer" || w.job==="Scribe"){
        f.head.rotation.x=.25+.07*beat;
        f.rightArm.rotation=rot(-49,0,-16);
        f.leftArm.rotation=rot(-49,0,16);
        f.body.rotation.x=.15+.12*Math.sin(clock*.52+i);
      } else if(w.job==="Seamstress" || w.job==="Weaver"){
        f.head.rotation.x=.23;
        f.rightArm.rotation=rot(-44+beat*7,0,-12+beat*11);
        f.leftArm.rotation=rot(-36,0,14);
      } else if(w.job==="Porter" || w.job==="Miller"){
        f.leftArm.rotation=rot(-44,0,18);
        f.rightArm.rotation=rot(-44,0,-18);
      } else if(w.action==="At work" && i<5){
        f.head.rotation.y=.35*Math.sin(clock*.71);
        f.leftArm.rotation=rot(-19-37*Math.max(0,beat),0,-21);
      }
    }
    const digging=!moving&&w.action==="At work"&&w.carrying&&["Farmer","Gardener monk","Stable hand"].includes(w.job);
    let tilt=0;
    if(!moving && f.stride<.01){
      if(digging){
        // Reach out, draw the blade along the soil, then lift it on the return.
        const phase=clock*(2.04+.09*(i%3))+i;
        const pull=.5-.5*Math.cos(phase), lift=Math.max(0,-Math.sin(phase));
        const pitch=.32-.16*pull;
        T.bend(f,pitch,.56-.28*pull);
        f.head.rotation.x=.39-pitch*.55;
        f.head.rotation.y=.08*Math.sin(phase);
        f.rightArm.rotation=rot(-34+27*pull-10*lift,0,5);
        f.rightElbow.rotation.x=-.31-.32*pull;
        f.leftArm.rotation=rot(-24+12*pull,0,-8);
        const hand=f.body.position.y+.46*Math.cos(pitch)-.274*Math.cos(pitch+f.rightArm.rotation.x)-.31*Math.cos(pitch+f.rightArm.rotation.x+f.rightElbow.rotation.x);
        tilt=-Math.acos(Math.min(1,(hand-.13*lift)/(w.kit.name==="rake"?.86:.763)));
      }else T.bend(f,f.body.rotation.x,Math.abs(f.body.rotation.x)*.85);
    }
    if(w.sit)T.PoseSeated(f,.49,w.sit);
    if(w.greeting&&moving){
      const d=Math.atan2(w.greeting.tx-root.position.x,w.greeting.tz-root.position.z)-root.rotation.y;
      f.head.rotation.y=Math.max(-.88,Math.min(.88,Math.atan2(Math.sin(d),Math.cos(d))));
    }
    if(i===21 && !moving && w.onSite && !w.quiet){
      const serve=w.action==="Serving meals";
      const phase=clock*(serve?1.65:w.action==="Infusing herbs"?1.1:2.6);
      const reach=.5-.5*Math.cos(phase);
      f.rightArm.rotation=rot(serve?-42-31*reach:-65+9*Math.cos(phase),0,8);
      f.rightElbow.rotation.x=-.35;
      f.head.rotation.x=.28;
      f.leftArm.rotation=rot(-34,0,-9);
      w.kit.rotation.y=serve?.12:.34*Math.sin(phase);
      w.kit.rotation.z=serve?1.35*reach:0;
      tilt=serve?.54*reach:-.44+.1*Math.cos(phase);
    }else if(i===21){
      w.kit.rotation.y=w.kit.rotation.z=0;
      tilt=1.1;
    }
    w.kit.rotation.x=tilt-f.rightArm.rotation.x-f.rightElbow.rotation.x-f.body.rotation.x;
  }
}
