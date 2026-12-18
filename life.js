import * as T from "./town.js";
import { V, rot, Block, Joint, Oval, Surface, bake } from "./render.js";

export const homes=[], folk=[];
export const day=1200;
export function household() {
  for(const h of T.homes) homes.push({...h});
  for(const [x,z,w,d] of [[-14,-1,4.22,6.3],[-32,112,5,6],[58,18.7,5.2,6.6],[56,77,5.2,6.5]])
    homes.push({x,z,bx:x-w/2+.81,bz:z+d/2-1.38,cx:x+.42,cz:z+d/2-.65});
  for(const z of [75,79,83,87,91])
    homes.push({x:-32.74,z,bx:-32.74,bz:z-1.16,cx:-31.3,cz:z+1.29,cell:true});
  for(const [i,h] of homes.entries()){
    h.id="home"+i;
    h.y=T.floorHeight(h.x,h.z);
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
    const lid=Block("Coffer",V(h.cx,h.y+.29,h.cz),V(.92,.58,.58),T.timber,true);
    lid.action={chest:i};
    for(const d of [-.32,.32]) Block("Bands",V(h.cx+d,h.y+.32,h.cz),V(.06,.55,.605),T.iron);
    Block("Hasp",V(h.cx,h.y+.43,h.cz-.303),V(.11,.135,.024),T.grain);
    const cover=Block("Coffer lid",V(h.cx,h.y+.61,h.cz),V(.97,.089,.63),T.leather);
    cover.action=lid.action;
    // Use the actual bed surface as the pick target, including existing cells and cottages.
    const sheet=Block("Bed runner",V(h.bx+(h.cell?.28:0),h.y+.68,h.bz-(h.cell?0:.25)),h.cell?V(1.45,.022,.81):V(.98,.022,1.62),[T.sage,T.madder,T.spruce,T.grain][i%4]);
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
 [8,"Marcel","Miller","meal sack","hand sieve",[33,90],[10.6,32]],
 [10,"Ysabel","Weaver","shuttle","dyed wool",[-17,45.2],[-18.5,24]],
 [13,"Pierre","Vintner","pruning knife","wine jug",[-46,44],[-32,48]],
 [15,"Jeanne","Farmer","hoe","seed bag",[-23,-14],[-7,-19]],
 [16,"Hugues","Beekeeper","honeycomb","wax taper",[-36,107],[-34,104]],
 [18,"Alix","Forester","staff","basket of nuts",[51,69],[50,49]],
 [7,"Simon","Stable hand","rake","brush",[11.9,11.5],[11.9,18.8]],
 [19,"Matthieu","Cloister monk","psalter","rosary",[-20.7,74.35],[-8,90.55]],
 [20,"André","Gardener monk","hoe","herb seeds",[-14.2,78.2],[-14.5,87.4]],
 [21,"Rémi","Cellarer monk","ledger","cellar key",[-28.8,76],[-24,89]],
 [22,"Benoît","Cantor","gradual","quill",[-.65,84.8],[-23.7,89]],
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
  if(["hoe","rake","staff"].includes(kind)){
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
    shaft(0,0,0,.055,.27,.052,kind==="taper"?T.linen:T.timber);
    shaft(0,.084,0,.084,.092,.077,T.grain);
  }
  return hand;
}

function path(points) {
  let length=0;
  const segments=[];
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z;
    const size=Math.hypot(dx,dz);
    segments.push({x,z,dx,dz,at:length,size});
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
      f=T.CreateFigure(job,Surface(job,dyes[j-8],2),41+j);
      T.people.push(f.root);
    }
    h.owner={name,job,item,keepsake};
    const routes=trips[i].map(path);
    const worker={f,h,i,name,job,kit:implement(f,item),routes};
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
  w.f.root.position.set(x,T.floorHeight(x,z),z);
  return Math.atan2(s.dx,s.dz)+(reverse?Math.PI:0);
}
export function routines(dt,now) {
  const clock=now/1000;
  for (const w of folk) {
    const {i,f,h,routes:[room,commute,round]}=w;
    const t=(clock+i*29)%day, speed=1.17+(i%4)*.058;
    const root=f.root;
    w.asleep=t<210;
    w.carrying=t>=220 && t<1190;
    w.kit.setEnabled(w.carrying);
    if(w.asleep){
      w.action="Sleeping";
      lieDown(f,h,clock+i);
      continue;
    }
    f.head.rotation=V();
    let moving=false,angle=0;
    const left=Math.min(t-210,day-t);
    const returning=t>day/2+105;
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
      // Each worker makes several shorter rounds between their two workplaces.
      const today=Math.floor((clock+i*29)/day);
      const duration=round.length/speed, pause=62+i%5*13+13*Math.sin(today*5+i);
      const elapsed=t-220-commute.length/speed;
      const period=2*duration+pause+36;
      const part=elapsed%period;
      const full=Math.floor((970-2*commute.length/speed)/period)*period;
      if(elapsed>=full || part<pause){
        travel(w,commute,commute.length);
        angle=[Math.PI/2,Math.PI/2,Math.PI/2,0,Math.PI][i]??(i===17?-1.25:h.cell?0:i*2.4);
      } else if(part<pause+duration+36){
        angle=walk(round,part-pause,false);
      } else angle=walk(round,part-pause-duration-36,true);
      w.action=moving?"Making rounds":h.cell && i!==20 && i!==21?"At prayer":"At work";
    }
    const delta=angle-root.rotation.y;
    root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*9);
    T.Animate(f,moving?.87:0);
    const beat=Math.sin(clock*(1.2+i%4*.56)+i);
    if(!moving){
      f.head.rotation.y=.24*Math.sin(clock*.63+i);
      const tending=["Farmer","Stable hand","Gardener monk","Vintner"].includes(w.job);
      f.body.rotation.x=(tending?.25:.07)+(tending?.17:.05)*beat;
      f.rightArm.rotation=rot(tending?-24+19*beat:-38+9*beat,0,12);
      f.leftArm.rotation=rot(w.action==="At prayer"?-48:-15-7*beat,0,-11);
      if(w.action==="At prayer" || w.job==="Scribe"){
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
    w.kit.rotation.x=-f.rightArm.rotation.x-f.rightElbow.rotation.x-f.body.rotation.x;
  }
}
