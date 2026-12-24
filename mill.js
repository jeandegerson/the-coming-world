// Shared blueprint and local presentation. Persistent quantities/ownership
// are always supplied by the existing world RPC; elapsed time is display only.
import {V,Block,Oval,Form,Joint,Beam,Surface,building,rot} from "./render.js";
export const MILL=Object.freeze({x:34.9,z:92.6,left:32,right:37.8,south:89.66,north:95.7,ground:.50,upper:2.70,
  stairX:37.0,stairStart:90.35,stairEnd:94.35,hopper:[34.0,3.88,92.6],lever:[35.12,1.37,91.2],sack:[34.85,.96,94.25],
  doorX:34.75,doorZ:89.66,work:[35.55,91.85],oven:[15.25,.9,30.38]});
export const MILL_DEFAULT=Object.freeze({ratio:2,period:10000,capacity:20,abandon:300000,bakeMs:15000,loaves:2});
const clamp=t=>Math.max(0,Math.min(1,t));
export const inMill=(x,z)=>x>=MILL.left&&x<=MILL.right&&z>=MILL.south&&z<=MILL.north;
export const millUpper=(x,y,z)=>inMill(x,z)&&y>=MILL.upper-.12;
export function millHeight(x,z,previous=0){
 const m=MILL;
 if(x>33.65&&x<35.85&&z>=87.9&&z<m.south)return m.ground*clamp((z-87.9)/(m.south-87.9));
 if(!inMill(x,z))return null;
 if(x>36.39&&x<37.68&&z>=m.stairStart&&z<=m.stairEnd)
  return m.ground+(m.upper-m.ground)*clamp((z-m.stairStart)/(m.stairEnd-m.stairStart));
 return previous>=2.15?m.upper:m.ground;
}
// The mill has a compact indoor orbit rather than letting the camera sit
// outside the plaster and look through a window. Blend on the approach;
// as the player turns, the normal smoothed follow range hugs the room.
export function millOrbit(p,yaw,pitch){
 const inside=inMill(p.x,p.z);
 const approach=!inside&&p.x>33.6&&p.x<35.9&&p.z>=87.9&&p.z<MILL.south?
   clamp((p.z-87.9)/(MILL.south-87.9)):0;
 if(!inside&&!approach)return null;
 const t=inside?1:approach*approach*(3-2*approach);
 const tilt=pitch+(Math.max(-.30,Math.min(1.10,pitch))-pitch)*t;
 let range=2.36;
 if(inside){
   const dx=-Math.sin(yaw)*Math.cos(tilt),dz=-Math.cos(yaw)*Math.cos(tilt);
   if(dx>.001)range=Math.min(range,(MILL.right-.34-p.x)/dx);
   else if(dx<-.001)range=Math.min(range,(MILL.left+.34-p.x)/dx);
   const ceiling=p.y<1.05?MILL.upper-.25:4.83;
   if(tilt>.001)range=Math.min(range,(ceiling-p.y-1.46)/Math.sin(tilt));
   if(dz>.001)range=Math.min(range,(MILL.north-.34-p.z)/dz);
   else if(dz<-.001){
     const d=(MILL.south+.34-p.z)/dz;
     // The entrance is open at ground level.
     if(p.y>1.7||Math.abs(p.x+dx*d-MILL.doorX)>.62)range=Math.min(range,d);
   }
 }
 return {range:4.48+(Math.max(.48,range)-4.48)*t,tilt,blend:t};
}
export function millSnapshot(state,now,rules=MILL_DEFAULT){
 const m=state||{},ratio=rules.ratio||2,period=rules.period||10000;
 if(m.owner&&m.expires&&now>=m.expires)return {owner:null,wheat:0,flour:0,running:false,progress:0};
 let wheat=m.wheat||0,flour=m.flour||0,progress=m.progress||0;
 if(m.running){
  const elapsed=Math.max(0,Math.min(now,m.expires||now)-(m.tick||now));
  const n=Math.min(Math.floor(wheat/ratio),Math.floor((progress+elapsed)/period));
  wheat-=ratio*n;flour+=n;progress=wheat>=ratio?(progress+elapsed)%period:0;
 }
 return {owner:m.owner||null,wheat,flour,running:!!m.running&&wheat>=ratio,progress};
}
let machine=null,lastWheel=-1,lastGrind=-1;
export const millNodes=()=>machine;
export function buildMill(K){
 const m=MILL,{stone,paving,plaster,timber,roof,iron,linen,leather,grain,amber}=K;
 const clay=Surface("Millstone",[128,124,112],0),pale=Surface("Flour",[214,195,152],2),
  wheat=Surface("Wheat",[176,134,68],2),wood=Surface("Oak",[84,59,40],1);
 const finish=building([m.x,m.z,2.9,3.1,m.upper]);
 const b=(name,x,y,z,w,h,d,mat,solid=false,parent=null)=>Block(name,V(x,y,z),V(w,h,d),mat,solid,parent);
 const ground=m.ground,upper=m.upper;
 // A stepped stone plinth is set into the sloping east bank; the actual
 // playable slab is above the surrounding terrain, never a floating box.
 b("Mill foundation",m.x,.17,(m.south+m.north)/2,5.8,.65,m.north-m.south,stone);
 b("Mill floor",m.x,ground-.045,(m.south+m.north)/2,5.57,.09,m.north-m.south-.23,paving,true);
 for(let j=0;j<8;j++){
   const z=88.02+j*(m.south-87.9)/8;
   b("Mill approach",m.doorX,ground*(z-87.9)/(m.south-87.9)-.055,z,2.12,.12,.24,paving);
 }
 const wallY=(ground+upper)/2;
 b("Mill rear stone wall",m.x,wallY,m.north-.10,5.8,2.20,.22,stone,true);
 b("Mill east stone wall",m.right-.10,wallY,(m.south+m.north)/2,.22,2.20,m.north-m.south,stone,true);
 b("Mill west stone wall",m.left+.10,wallY,(m.south+m.north)/2,.22,2.20,m.north-m.south,stone,true);
 // Wide, always open public entrance; joinery, sill and recessed lintel.
 const lo=m.doorX-.76,hi=m.doorX+.76;
 b("Mill south pier",(m.left+lo)/2,wallY,m.south+.10,lo-m.left,2.2,.22,stone,true);
 b("Mill south pier",(hi+m.right)/2,wallY,m.south+.10,m.right-hi,2.2,.22,stone,true);
 b("Mill entrance lintel",m.doorX,upper-.10,m.south+.08,1.62,.20,.35,timber,true);
 for(const sign of [-1,1])b("Mill oak door jamb",m.doorX+sign*.79,ground+1.01,m.south+.05,.16,2.02,.30,timber);
 // Upper timber-and-plaster walls with inset river-facing and gable windows.
 const top=5.0,mid=(upper+top)/2;
 function sideWall(x){
  b("Mill upper sill",x,upper+.13,m.z,.19,.26,6.2,timber,true);
  b("Mill upper lower plaster",x,upper+.49,m.z,.16,.72,6.2,plaster,true);
  b("Mill upper lintel",x,upper+1.83,m.z,.18,.94,6.2,plaster,true);
  for(const z of [89.95,92.60,95.25]){
   b("Mill plaster bay",x,upper+1.10,z,.18,.54,1.35,plaster,true);
   b("Mill upright",x,mid,z,.27,2.3,.16,timber);
  }
  for(const z of [91.22,93.98]){
   b("Mill window sill",x,upper+.84,z,.31,.12,1.15,timber);
   b("Mill window mullion",x,upper+1.13,z,.15,.66,.085,timber);
   b("Mill window lintel",x,upper+1.43,z,.30,.10,1.15,timber);
  }
 }
 sideWall(m.left+.10);sideWall(m.right-.10);
 for(const x of [m.left-.012,m.right+.012]){
  b("Mill continuous timber plate",x,upper+.13,m.z,.16,.20,6.20,timber);
  b("Mill eaves timber",x,top-.08,m.z,.17,.18,6.20,timber);
  for(const z of [90.1,92.6,95.1]){
   Beam("Mill diagonal braces",V(x,upper+.28,z-.47),V(x,upper+.85,z),.12,timber);
   Beam("Mill diagonal braces",V(x,upper+.28,z+.47),V(x,upper+.85,z),.12,timber);
  }
 }
 for(const z of [m.south+.10,m.north-.10]){
  b("Mill upper gable wall",m.x,upper+.48,z,5.72,.96,.2,plaster,true);
  b("Mill upper gable wall",m.x,upper+1.85,z,5.72,.90,.2,plaster,true);
  for(const x of [32.6,34.9,37.2]){
   b("Mill gable bay",x,upper+1.19,z,1.38,.55,.2,plaster,true);
   b("Mill upright",x,mid,z,.17,2.25,.30,timber);
  }
  b("Mill gable timber plate",m.x,upper+.14,z,.18+5.6,.20,.30,timber);
  b("Mill gable tie beam",m.x,top-.15,z,5.78,.17,.30,timber);
  for(const x of [33.73,36.06]){
   b("Mill gable sill",x,upper+.97,z,1.22,.11,.30,timber);
   b("Mill muntin",x,upper+1.22,z,.085,.55,.20,timber);
  }
  for(let j=0;j<11;j++){
    const x=m.left+.26+j*.52,h=2.02*(1-Math.abs(x-m.x)/2.9);
    b("Mill pitched gable",x,top+h/2,z,.53,h,.20,plaster,true);
  }
 }
 for(const sign of [-1,1]){
   const slope=b("Mill shingles",m.x+sign*1.58,top+1.02,m.z,3.83,.20,6.78,roof);
   slope.rotation=rot(0,0,-sign*33);
   for(let j=0;j<5;j++){
     const t=(j+.5)/5;
     const sh=b("Mill roof batten",m.x+sign*t*3.16,top+2.04*(1-t)+.16,m.z,.055,.043,6.78,timber);
     sh.rotation=rot(0,0,-sign*33);
   }
 }
 b("Mill ridge",m.x,top+2.10,m.z,.18,.18,6.78,timber);
 // Floor is split around the staircase hole. Floorboards and rafters carry
 // the millstones, not the grain hopper. Use structural cutaway naming.
 b("Loft floor",34.24,upper-.09,m.z,4.27,.18,5.97,timber,true);
 b("Loft floor",37.02,upper-.09,94.93,1.19,.18,1.30,timber,true);
 b("Loft floor",37.02,upper-.09,89.94,1.19,.18,.68,timber,true);
 for(let j=0;j<15;j++)b("Loft plank",34.24,upper+.007,89.79+j*.39,4.24,.014,.38,j%3?timber:wood);
 for(let j=0;j<6;j++)b("Mill joist",34.22,upper-.22,89.98+j*1.02,4.30,.16,.15,timber);
 for(let j=0;j<16;j++){
  const z=m.stairStart+(j+.5)*(m.stairEnd-m.stairStart)/16;
  const h=ground+(upper-ground)*(j+1)/16;
  b("Oak stair",m.stairX,h-.08,z,1.20,.16,(m.stairEnd-m.stairStart)/16+.01,timber);
 }
 for(const x of [36.40,37.60]){
   Beam("Mill stair stringer",V(x,ground-.05,m.stairStart),V(x,upper-.07,m.stairEnd),.13,timber);
   Beam("Mill stair handrail",V(x,ground+.88,m.stairStart),V(x,upper+.88,m.stairEnd),.10,timber);
   for(let j=0;j<=4;j++){let t=j/4;b("Mill stair post",x,ground+(upper-ground)*t+.45,m.stairStart+4*t,.08,.9,.08,timber);}
 }
 b("Mill loft guardrail",36.36,upper+.48,92.35,.11,.96,4.0,timber,true);
 // Millwork: wheel, continuous axle and pit wheel, wallower, clutch and
 // vertical spindle. Motion is transferred to the runner stone above.
 const axY=1.22,z=m.z,wheelX=31.03,shaftX=34.0;
 const wheel=Joint(null,"Waterwheel",V(wheelX,axY,z)),R=1.82,N=18;
 for(let j=0;j<N;j++){
  const a=j*2*Math.PI/N,r=V(0,Math.cos(a),Math.sin(a));
  b("Waterwheel paddle",0,r.y*R,r.z*R,.76,.13,.42,timber,false,wheel).rotation.x=a;
  for(const side of [-1,1])b("Waterwheel rim",side*.34,r.y*(R-.12),r.z*(R-.12),.10,.18,2*Math.PI*R/N+.055,wood,false,wheel).rotation.x=a;
  if(j%2===0)b("Waterwheel spoke",0,r.y*.86,r.z*.86,.20,1.65,.11,timber,false,wheel).rotation.x=a;
 }
 const shaft=Joint(null,"Mill axle and pit wheel",V(33.0,axY,z));
 b("Axle",-.24,0,0,3.76,.24,.24,wood,false,shaft);
 const pitX=.24,gearRadius=.72;
 for(let j=0;j<24;j++){
   const a=j*Math.PI/12;
   b("Pit wheel teeth",pitX,Math.cos(a)*gearRadius,Math.sin(a)*gearRadius,.28,.17,.18,timber,false,shaft).rotation.x=a;
   if(j%3===0)b("Pit wheel spoke",pitX,Math.cos(a)*.34,Math.sin(a)*.34,.16,.67,.1,wood,false,shaft).rotation.x=a;
 }
 b("Wheel bearing",32.23,axY-.36,z,.42,.66,.6,stone,true);
 b("Mill bearing",33.24,ground+.25,z,.56,.50,.68,timber,true);
 const pinion=Joint(null,"Wallower",V(shaftX,axY+.65,z));
 for(let j=0;j<12;j++){
  const a=j*Math.PI/6;
  b("Wallower cog",Math.cos(a)*.28,0,Math.sin(a)*.28,.18,.24,.13,timber,false,pinion).rotation.y=-a;
 }
 b("Wallower hub",0,0,0,.50,.16,.50,wood,false,pinion);
 const spindle=Joint(null,"Mill spindle",V(shaftX,axY+.65,z));
 b("Vertical shaft",0,.74,0,.17,1.70,.17,wood,false,spindle);
 // Guard the power train on the west side without narrowing the entry aisle.
 for(const q of [91.70,93.52])b("Mill support",32.60,ground+.88,q,.23,1.76,.23,timber,true);
 b("Mill gear guard",34.55,ground+.42,92.6,.12,.84,1.75,timber,true);
 const lever=Joint(null,"Mill clutch lever",V(m.lever[0],ground+.42,m.lever[2]));
 b("Mill lever handle",0,.36,0,.065,.82,.065,timber,false,lever);
 b("Mill lever grip",0,.79,0,.23,.075,.075,wood,false,lever);
 b("Mill lever base",m.lever[0],m.lever[1]-.36,m.lever[2],.25,.24,.28,wood);
 const leverTarget=b("Mill lever backrest",m.lever[0]-.16,ground+1.20,m.lever[2],.16,.10,.20,wood);
 leverTarget.action={mill:"lever"};
 b("Millstone timber frame",shaftX,upper+.15,z,1.6,.30,1.50,timber,true);
 function disk(parent,name,p,r,h,mat){
   const d=Form(parent,name,mat,[-h/2,r,r],[h/2,r*.98,r*.98]);d.position=p;return d;
 }
 disk(null,"Bedstone",V(shaftX,upper+.41,z),.70,.24,clay);
 const runner=Joint(null,"Runner stone",V(shaftX,upper+.67,z));
 disk(runner,"Runner millstone",V(),.69,.26,clay);
 for(let j=0;j<8;j++){
  const a=j*Math.PI/4;
  b("Millstone furrow",Math.sin(a)*.36,.133,Math.cos(a)*.36,.035,.018,.41,leather,false,runner).rotation.y=a;
 }
 disk(runner,"Spindle collar",V(0,.18,0),.13,.16,iron);
 // Hopper walls taper down to the eye of the runner; the open grain
 // surface is its own joint and changes height with authoritative contents.
 const hopper=V(...m.hopper),hopperAction={mill:"hopper"};
 for(const s of [-1,1]){
   const h=b("Hopper board",hopper.x+s*.35,hopper.y-.12,hopper.z,.09,.70,.88,timber);
   h.rotation.z=-s*.35;h.action=hopperAction;
   const q=b("Hopper board",hopper.x,hopper.y-.12,hopper.z+s*.36,.88,.70,.09,timber);
   q.rotation.x=s*.35;q.action=hopperAction;
 }
 const lip=b("Hopper rim",hopper.x,hopper.y+.24,hopper.z+.43,.98,.12,.10,wood);lip.action=hopperAction;
 b("Hopper throat",hopper.x,upper+.98,hopper.z,.27,.35,.27,timber).action=hopperAction;
 for(const s of [-1,1])b("Hopper support",hopper.x+s*.65,upper+.81,z,.11,1.62,.11,timber,false);
 const grainFill=Joint(null,"Grain in hopper",V(hopper.x,hopper.y-.39,hopper.z));
 disk(grainFill,"Wheat surface",V(),.40,.055,wheat);
 // Flour chute goes from the rim of the stone straight through the floor.
 Beam("Flour chute",V(34.55,upper+.55,z+.32),V(m.sack[0],1.42,m.sack[2]),.26,wood);
 b("Chute mouth",m.sack[0],1.40,m.sack[2],.34,.22,.30,timber);
 const sack=Joint(null,"Collection sack",V(m.sack[0],ground+.03,m.sack[2]));
 const bag=Form(sack,"Flour sack",linen,[0,.31,.28],[.15,.36,.31],[.56,.30,.26],[.67,.21,.20]);bag.position=V();
 const flourFill=Joint(sack,"Flour in sack",V(0,.57,0));
 disk(flourFill,"Flour surface",V(),.205,.04,pale);
 const trickle=Joint(null,"Flour trickling",V(m.sack[0],1.13,m.sack[2]));
 for(let i=0;i<3;i++)b("Flour stream",i*.027-.027,.065-i*.09,0,.025,.10,.028,pale,false,trickle);
 trickle.setEnabled(false);
 const sackTarget=b("Sack rim",m.sack[0],.99,m.sack[2]+.29,.55,.09,.10,linen);
 sackTarget.action={mill:"sack"};
 // Small workbench and two stored grain sacks sit away from navigation.
 b("Miller workbench",32.67,ground+.83,90.42,.90,.11,1.12,timber,true);
 for(const dz of [-.41,.41])b("Workbench leg",32.67,ground+.41,90.42+dz,.67,.82,.10,wood,true);
 b("Hand sieve",32.67,ground+.91,90.42,.52,.07,.34,linen);
 for(const [x,z] of [[32.65,94.94],[33.27,94.94],[32.56,91.04]]){
   const y=z===91.04?upper:ground;
   const o=Form(null,"Stored grain sack",linen,[0,.30,.27],[.25,.33,.30],[.59,.23,.22],[.65,.11,.10]);o.position=V(x,y,z);
   b("Sack tie",x,y+.65,z,.16,.06,.14,leather);
 }
 // Window slits have pale reveals, not glowing painted panes.
 finish();
 machine={wheel,shaft,pinion,spindle,runner,lever,grainFill,sack,flourFill,trickle};
 lastWheel=lastGrind=-1;
 return wheel;
}
export function millFrame(state,rules,now,viewer,npc,audio){
 if(!machine)return;
 rules=rules||MILL_DEFAULT;
 const m=millSnapshot(state,now,rules);
 const q=npc?.f.root.position;
 const demo=!m.owner&&npc?.onSite&&!npc?.moving&&!npc?.asleep&&q&&!millUpper(q.x,q.y,q.z)&&
   Math.hypot(q.x-MILL.lever[0],q.z-MILL.lever[2])<1.5&&Math.floor(now/12000)%3===0;
 if(demo&&now%12000<1000){
   const w=Math.sin(Math.PI*(now%1000)/1000);
   npc.f.rightArm.rotation.x-=.86*w;npc.f.rightElbow.rotation.x-=.42*w;
 }
 const run=m.running||demo;
 // Shared elapsed clock; waterwheel and the pit wheel are never stopped.
 const wheel=(now%18000)*Math.PI*2/18000;
 machine.wheel.rotation.x=machine.shaft.rotation.x=wheel;
 machine.pinion.rotation.y=-wheel*2;
 const phase=state?.angle||0,elapsed=state?.running?Math.min(Math.max(0,Math.floor(state.wheat/(rules.ratio||2))*(rules.period||10000)-(state.progress||0)),Math.max(0,Math.min(now,state.expires||now)-(state.tick||now))):0;
 const angle=demo?now*.00090:phase+elapsed*.00090;
 machine.spindle.rotation.y=machine.runner.rotation.y=angle;
 machine.lever.rotation.z=run?-.48:.25;
 const fill=clamp(m.wheat/(rules.capacity||20));
 machine.grainFill.setEnabled(fill>0);
 machine.grainFill.position.y=MILL.hopper[1]-.36+.48*fill;
 machine.grainFill.scaling.set(.47+.53*fill,1,.47+.53*fill);
 const full=clamp(m.flour/10);
 machine.sack.scaling.set(.67+.33*full,.52+.48*full,.68+.32*full);
 machine.flourFill.setEnabled(m.flour>0);
 machine.trickle.setEnabled(m.running);
 machine.trickle.position.y=1.13-.04*Math.sin(now*.006);
 // Reuse the game's existing wheel/wood and stone/cloth cues at subtle
 // levels. No extra per-frame audio source or network subscription.
 if(viewer&&audio){
   const d=Math.hypot(viewer.x-MILL.x,viewer.z-MILL.z);
   const beat=Math.floor(now/1500),grind=Math.floor(now/850);
   if(d<15&&beat!==lastWheel){lastWheel=beat;audio.cue("pulley",.16*(1-d/15));}
   if(run&&d<10&&grind!==lastGrind){lastGrind=grind;audio.cue("hay",.12*(1-d/10));audio.cue("bootSkid",.075*(1-d/10));}
 }
}
