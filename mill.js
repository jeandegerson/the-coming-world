// Shared blueprint and local presentation. Persistent quantities/ownership
// are always supplied by the existing world RPC; elapsed time is display only.
import {V,Block,Oval,Form,Joint,Beam,Surface,building,rot,custom} from "./render.js";
export const MILL=Object.freeze({x:34.9,z:92.6,left:32,right:37.8,south:89.66,north:95.7,ground:.50,upper:2.70,
  stairX:37.0,stairStart:90.35,stairEnd:94.35,hopper:[34.0,3.88,92.6],lever:[35.12,1.37,91.2],sack:[34.85,.96,94.25],
  doorX:34.75,doorZ:89.66,work:[35.55,91.85],oven:[15.03,1.13,30.38],dough:[14.72,.96,32.62]});
export const inBakery=(x,z)=>x>11.86&&x<16.14&&z>28.35&&z<33.55;
export const MILL_DEFAULT=Object.freeze({ratio:2,period:10000,capacity:20,abandon:300000,bakeMs:15000,loaves:1});
const clamp=t=>Math.max(0,Math.min(1,t));
export const BAKER=Object.freeze({capacity:20,period:40000,bed:[15.4,2.2,32.43],coffer:[12.55,2.2,32.84]});
export const bakeryCount=s=>s?.baker?.count??(s?.stock?s.stock.filter(k=>k.startsWith("bread-")&&Number(k.split("-")[1])<80).length:BAKER.capacity);
export function bakerPhase(state,now){
 const t=(now-(state?.started??now))/1000;
 if(!state?.started||state.count>=BAKER.capacity||t<0||t>=40)return {action:"Serving bread",at:0,carry:false,oven:0};
 // A complete physical round lasts 40s: prepare, bake, carry and stack.
 if(t<2)return {action:"Making rounds",at:t/2,carry:false,oven:0};
 if(t<12)return {action:"Kneading dough",at:1,carry:false,oven:0};
 if(t<15)return {action:"Making rounds",at:1+(t-12)/3,carry:false,oven:0};
 if(t<30)return {action:"Tending oven",at:2,carry:false,oven:t<23?1:2};
 if(t<34)return {action:"Making rounds",at:2*(1-(t-30)/4),carry:true,oven:0,back:true};
 return {action:"Stacking bread",at:0,carry:true,oven:0};
}
export const ovenSlot=i=>i?.hearth===-1||i?.hearth===-2;
export function ovenStage(i,now,bakeMs=MILL_DEFAULT.bakeMs){
 return now>=i.ready?2:now>=i.ready-bakeMs/2?1:0;
}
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
const TAU=Math.PI*2, WHEEL_RATE=.00045, STONE_RATE=.00090;
export const MILL_DRIVE=Object.freeze({axisX:31.03,axisY:1.22,pitX:33.55,pitRadius:.72,teeth:24,staves:12,pinionRadius:.36,shaftX:34.0,wheelRate:WHEEL_RATE,stoneRate:STONE_RATE});
export function millAngles(now,phase=0,elapsed=0){
 const wheel=(now*WHEEL_RATE)%TAU;
 return {wheel,pinion:wheel*MILL_DRIVE.teeth/MILL_DRIVE.staves,stone:(phase+elapsed*STONE_RATE)%TAU};
}
let machine=null,lastBeat={},lastFrame=null,leverAngle=.25;
export const millNodes=()=>machine;
export function buildMill(K){
 const m=MILL,{stone,paving,plaster,timber,roof,iron,linen,leather,grain,amber}=K;
 const clay=Surface("Millstone",[133,129,118],0),pale=Surface("Flour",[214,195,152],2),
  wheat=Surface("Wheat",[176,134,68],2),wood=Surface("Oak",[103,74,48],1),
  cog=Surface("Worn oak teeth",[151,110,66],1),cloth=Surface("Unbleached sack",[165,148,115],2),
  dark=Surface("Old oak",[66,46,31],1),mortar=Surface("Dressed stone",[127,123,113],0);
 const finish=building([m.x,m.z,2.9,3.1,m.upper,m.ground]);
 // Each wall and stair is one actual assembled obstruction. Individual
 // planks or window piers may cover too little of the character on their
 // own, while the combined finite rays can hide most of the silhouette.
 // Only intersecting pieces in the qualifying group are made transparent.
 const covers=Object.fromEntries(["west","east","south","north","stair"].map(k=>[k,{pieces:[]}]));
 const cover=(o,k)=>{if(o)o.coverGroup=covers[k];return o};
 const b=(name,x,y,z,w,h,d,mat,solid=false,parent=null)=>{
   const o=Block(name,V(x,y,z),V(w,h,d),mat,solid,parent);
   if(parent)return o;
   if(/^(Oak stair|Mill stair post|Mill loft (bottom rail|guardrail|baluster))$/.test(name))return cover(o,"stair");
   if(/^(Mill (stone (pier|sill|lintel)|dressed (lintel|jamb)|rear (stone pier|sill|lintel)|south pier|entrance lintel|oak (door jamb|mullion)|wall plate|upper (sill|lower plaster|lintel|gable wall)|plaster bay|upright|window (sill|mullion|lintel)|continuous timber plate|eaves timber|gable (bay|timber plate|tie beam|sill)|muntin|pitched gable)|Window reveal)$/.test(name)){
     const edges=[["west",Math.abs(x-m.left)],["east",Math.abs(x-m.right)],["south",Math.abs(z-m.south)],["north",Math.abs(z-m.north)]];
     edges.sort((a,b)=>a[1]-b[1]);
     if(edges[0][1]<.45)return cover(o,edges[0][0]);
   }
   return o;
 };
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
 // Stone lower storey: splayed openings admit daylight and let the
 // miller see the lane and river. Axle passes through a real bearing
 // opening rather than through an unbroken opaque wall.
 function sideStone(x,openings){
  const bottom=ground,top=upper,thick=.22;
  let z0=m.south;
  for(const o of openings){
   const lo=o.z-o.w/2,hi=o.z+o.w/2;
   b("Mill stone pier",x,wallY,(z0+lo)/2,thick,top-bottom,lo-z0,stone,true);
   b("Mill stone sill",x,(bottom+o.lo)/2,o.z,thick,o.lo-bottom,o.w,stone,true);
   b("Mill stone lintel",x,(o.hi+top)/2,o.z,thick,top-o.hi,o.w,stone,true);
   if(o.window){
    b("Window reveal",x,o.lo-.035,o.z,.39,.11,o.w+.16,mortar);
    b("Mill dressed lintel",x,o.hi+.035,o.z,.33,.16,o.w+.18,mortar);
    for(const s of [-1,1])b("Mill dressed jamb",x,(o.lo+o.hi)/2,o.z+s*(o.w/2+.015),.32,o.hi-o.lo,.10,mortar);
    b("Mill oak mullion",x,(o.lo+o.hi)/2,o.z,.14,o.hi-o.lo,.07,wood);
   }
   z0=hi;
  }
  b("Mill stone pier",x,wallY,(z0+m.north)/2,thick,top-bottom,m.north-z0,stone,true);
 }
 sideStone(m.left+.10,[{z:m.z,w:.43,lo:1.04,hi:1.43},{z:94.70,w:.68,lo:1.50,hi:2.13,window:true}]);
 sideStone(m.right-.10,[{z:91.35,w:.73,lo:1.50,hi:2.14,window:true},{z:94.10,w:.78,lo:1.50,hi:2.14,window:true}]);
 // North wall: wide stone piers framing a modest working-light window.
 const nz=m.north-.10,wx=34.72,ww=.82;
 for(const [l,r] of [[m.left,wx-ww/2],[wx+ww/2,m.right]])b("Mill rear stone pier",(l+r)/2,wallY,nz,r-l,2.20,.22,stone,true);
 b("Mill rear sill",wx,(ground+1.49)/2,nz,ww,1.49-ground,.22,stone,true);
 b("Mill rear lintel",wx,(2.13+upper)/2,nz,ww,upper-2.13,.22,stone,true);
 b("Window reveal",wx,1.48,nz,ww+.16,.13,.39,mortar);
 b("Mill dressed lintel",wx,2.18,nz,ww+.18,.15,.33,mortar);
 b("Mill oak mullion",wx,1.81,nz,.085,.64,.14,wood);
 // Oak wall plates and separate cross beams articulate the low ceiling.
 for(const x of [m.left+.20,m.right-.20])b("Mill wall plate",x,upper-.23,m.z,.22,.22,5.72,wood);
 b("Mill main ceiling beam",34.21,upper-.23,m.z,4.15,.25,.28,wood);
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
   cover(Beam("Mill stair stringer",V(x,ground-.05,m.stairStart),V(x,upper-.07,m.stairEnd),.13,timber),"stair");
   cover(Beam("Mill stair handrail",V(x,ground+.88,m.stairStart),V(x,upper+.88,m.stairEnd),.10,timber),"stair");
   for(let j=0;j<=4;j++){let t=j/4;b("Mill stair post",x,ground+(upper-ground)*t+.45,m.stairStart+4*t,.08,.9,.08,timber);}
 }
 // Open railing makes the staircase and the space below legible.
 b("Mill loft bottom rail",36.36,upper+.10,92.35,.11,.20,4.0,wood,true);
 b("Mill loft guardrail",36.36,upper+.86,92.35,.11,.17,4.0,wood,true);
 for(let j=0;j<=5;j++)b("Mill loft baluster",36.36,upper+.47,90.40+j*.78,.085,.77,.085,timber);
 // Millwork: wheel, continuous axle and pit wheel, wallower, clutch and
 // vertical spindle. Motion is transferred to the runner stone above.
 const {axisY:axY,axisX:wheelX,shaftX,pitX,pitRadius:gearRadius,pinionRadius}=MILL_DRIVE,z=m.z;
 const wheel=Joint(null,"Waterwheel",V(wheelX,axY,z)),R=1.82,N=18;
 function disk(parent,name,p,r,h,mat){
   const d=Form(parent,name,mat,[-h/2,r,r],[h/2,r*.98,r*.98]);d.position=p;return d;
 }
 function axleDisk(parent,name,p,r,h,mat){
   const d=disk(parent,name,p,r,h,mat);d.rotation.z=Math.PI/2;return d;
 }
 // Both oak rims hold the paddles. Diagonal braces, radial spokes and
 // a real mortised hub give the wheel a continuous load-bearing shape.
 for(let j=0;j<N;j++){
  const a=j*TAU/N,r=V(0,Math.cos(a),Math.sin(a));
  b("Waterwheel paddle",0,r.y*(R-.16),r.z*(R-.16),.82,.36,.09,timber,false,wheel).rotation.x=a;
  for(const side of [-1,1]){
   const q=(j+.5)*TAU/N;
   b("Waterwheel rim",side*.34,Math.cos(q)*(R-.09),Math.sin(q)*(R-.09),.12,.18,2*(R-.09)*Math.sin(Math.PI/N)+.035,wood,false,wheel).rotation.x=q;
   if(j%2===0)b("Waterwheel spoke",side*.29,r.y*.86,r.z*.86,.11,1.60,.12,timber,false,wheel).rotation.x=a;
  }
 }
 axleDisk(wheel,"Waterwheel hub",V(),.32,.82,wood);
 for(const side of [-1,1])axleDisk(wheel,"Hub collar",V(side*.43,0,0),.27,.09,iron);
 const shaft=Joint(null,"Mill axle and pit wheel",V(33.0,axY,z));
 const localPit=pitX-33.0;
 axleDisk(shaft,"Continuous mill axle",V(-.43,0,0),.16,3.60,wood);
 axleDisk(shaft,"Pit wheel hub",V(localPit,0,0),.25,.42,wood);
 // A wooden ring, with evenly spaced mortised cogs facing the wallower.
 // There is no floating ring of teeth: each cog overlaps the timber rim.
 for(let j=0;j<MILL_DRIVE.teeth;j++){
  const a=j*TAU/MILL_DRIVE.teeth,q=a+Math.PI/MILL_DRIVE.teeth;
  b("Pit wheel rim",localPit,Math.cos(q)*.61,Math.sin(q)*.61,.20,.22,.19,wood,false,shaft).rotation.x=q;
  b("Pit wheel face tooth",localPit+.13,Math.cos(a)*gearRadius,Math.sin(a)*gearRadius,.27,.16,.105,cog,false,shaft).rotation.x=a;
  if(j%3===0)b("Pit wheel spoke",localPit,Math.cos(a)*.34,Math.sin(a)*.34,.17,.63,.13,timber,false,shaft).rotation.x=a;
 }
 axleDisk(shaft,"Pit wheel axle collar",V(localPit+.24,0,0),.22,.09,iron);
 // The lantern pinion sits immediately above the axle. Its 12 cylindrical
 // staves mesh on the face of the 24-tooth pit wheel; the two gears share
 // the same pitch and the smaller gear turns twice per wheel revolution.
 const pinion=Joint(null,"Lantern wallower",V(shaftX,axY+gearRadius,z));
 for(const y of [-.20,.20])disk(pinion,"Lantern end plate",V(0,y,0),.41,.105,wood);
 for(let j=0;j<MILL_DRIVE.staves;j++){
  const a=j*TAU/MILL_DRIVE.staves;
  disk(pinion,"Lantern cog stave",V(Math.cos(a)*pinionRadius,0,Math.sin(a)*pinionRadius),.052,.40,cog);
 }
 disk(pinion,"Lantern hub",V(),.17,.55,wood);
 const spindle=Joint(null,"Mill spindle",V(shaftX,axY+gearRadius,z));
 disk(spindle,"Spindle",V(0,.70,0),.105,1.44,iron);
 // A shiftable oak/iron clutch collar on the spindle, with a fork linked
 // to the hand lever below. The spindle through the floor turns only when engaged.
 const clutch=Joint(null,"Sliding clutch",V(shaftX,2.26,z));
 disk(clutch,"Clutch collar",V(),.22,.20,wood);
 for(let j=0;j<4;j++)b("Clutch dog",Math.cos(j*Math.PI/2)*.13,-.12,Math.sin(j*Math.PI/2)*.13,.10,.12,.10,iron,false,clutch);
 b("Wheel bearing",32.23,axY-.36,z,.42,.66,.6,mortar,true);
 b("Mill bearing",33.04,ground+.26,z,.50,.52,.66,timber,true);
 b("End bearing pedestal",34.22,(ground+axY-.14)/2,z,.33,axY-.14-ground,.40,wood);
 for(const x of [32.23,33.04,34.22])b("Axle bearing cap",x,axY-.12,z,.34,.15,.36,wood);
 // Timber frame supports both the axle and the loft above the millstones.
 for(const q of [91.70,93.52]){
  b("Mill support",32.60,ground+.88,q,.23,1.76,.23,timber,true);
  b("Mill gear frame upright",34.20,ground+1.02,q,.18,2.04,.18,wood);
  Beam("Mill frame diagonal",V(32.70,ground+1.5,q),V(33.18,upper-.32,q),.12,timber);
 }
 for(const q of [-.84,.84])b("Mill frame crossbeam",33.4,upper-.22,z+q,1.95,.23,.22,wood);
 // Keep machinery behind the existing collision boundary, but use an
 // open oak guard instead of the broad solid-looking plank.
 b("Mill gear guard bottom rail",34.55,ground+.10,z,.12,.20,1.75,timber,true);
 b("Mill gear guard top rail",34.55,ground+.75,z,.12,.17,1.75,wood,true);
 for(const zz of [91.80,92.33,92.87,93.40])b("Mill gear guard post",34.55,ground+.43,zz,.12,.86,.12,timber);
 const lever=Joint(null,"Mill clutch lever",V(m.lever[0],ground+.42,m.lever[2]));
 b("Mill lever handle",0,.36,0,.10,.82,.10,wood,false,lever);
 b("Mill lever grip",0,.79,0,.28,.075,.075,cog,false,lever);
 b("Mill lever base",m.lever[0],m.lever[1]-.36,m.lever[2],.31,.27,.36,wood);
 const linkage=Joint(null,"Clutch linkage",V(34.70,1.65,91.56));
 b("Clutch linkage arm",-.28,0,.46,.10,.11,1.15,wood,false,linkage).rotation.y=-.43;
 b("Clutch fork",-.61,.11,.89,.43,.11,.23,iron,false,linkage);
 const leverTarget=b("Mill lever backrest",m.lever[0]-.16,ground+1.20,m.lever[2],.16,.10,.20,wood);
 leverTarget.action={mill:"lever"};
 b("Millstone timber frame",shaftX,upper+.15,z,1.6,.30,1.50,timber,true);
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
 const hopper=V(...m.hopper),hopperAction={mill:"hopper"},low=3.72,high=4.19,loR=.14,hiR=.46;
 // Four tapered boards meeting at their corners, with a continuous
 // rim and a small feed shoe directly above the runner's eye.
 for(let j=0;j<4;j++){
  const a=j*Math.PI/2,rad=V(Math.cos(a),0,Math.sin(a)),tangent=V(-rad.z,0,rad.x);
  const center=V(hopper.x,(low+high)/2,hopper.z).add(rad.scale((loR+hiR)/2));
  const corners=[V(hopper.x,low,hopper.z).add(rad.scale(loR)).subtract(tangent.scale(loR)),
    V(hopper.x,low,hopper.z).add(rad.scale(loR)).add(tangent.scale(loR)),
    V(hopper.x,high,hopper.z).add(rad.scale(hiR)).add(tangent.scale(hiR)),
    V(hopper.x,high,hopper.z).add(rad.scale(hiR)).subtract(tangent.scale(hiR))];
  const face=corners.map(p=>p.subtract(center)),inner=face.map(p=>p.subtract(rad.scale(.035)));
  const panel=custom("Hopper tapered oak board",[...face,...inner],[0,2,1,0,3,2,4,5,6,4,6,7],timber);
  panel.position=center;panel.data.uvs=[0,0,1,0,1,1,0,1,0,0,1,0,1,1,0,1];panel.action=hopperAction;
  const rim=b("Hopper rim",hopper.x+rad.x*hiR,high+.02,hopper.z+rad.z*hiR,.10,.10,.98,wood);
  rim.rotation.y=-a;rim.action=hopperAction;
 }
 b("Hopper throat",hopper.x,3.66,hopper.z,.28,.18,.28,timber).action=hopperAction;
 b("Grain feed shoe",hopper.x,3.54,hopper.z,.22,.12,.22,wood).action=hopperAction;
 for(const x of [hopper.x-.68,hopper.x+.68]){
  b("Hopper frame post",x,upper+.75,z,.12,1.5,.12,wood);
  for(const zz of [-.36,.36])Beam("Hopper frame brace",V(x,upper+.92,z),V(hopper.x,high-.14,z+zz),.075,timber);
 }
 const grainFill=Joint(null,"Grain in hopper",V(hopper.x,low+.025,hopper.z));
 disk(grainFill,"Wheat surface",V(),.40,.045,wheat);
 // Millstone housing guides flour to an enclosed descending chute, not
 // across the room as a disconnected beam. A wooden box surrounds the
 // lower end with a projecting mouth aimed directly into the sack.
 for(const q of [-1,1]){
  b("Millstone bed timber",shaftX,upper+.16,z+q*.69,1.65,.30,.14,wood);
  b("Millstone flour casing",shaftX+q*.70,upper+.53,z,.11,.22,1.37,wood);
 }
 b("Flour outlet",34.55,upper+.52,z+.34,.29,.17,.36,wood);
 const chuteTop=V(34.55,upper+.52,z+.36),chuteBottom=V(m.sack[0],1.43,m.sack[2]);
 Beam("Enclosed flour chute",chuteTop,chuteBottom,.31,wood);
 for(const dx of [-.15,.15])Beam("Flour chute side plank",chuteTop.add(V(dx,0,0)),chuteBottom.add(V(dx,0,0)),.07,timber);
 b("Chute mouth",m.sack[0],1.40,m.sack[2],.33,.22,.33,wood);
 for(const side of [-1,1]){
  b("Sack rack post",m.sack[0]+side*.39,ground+.39,m.sack[2],.085,.78,.085,wood);
  b("Sack rack foot",m.sack[0]+side*.39,ground+.07,m.sack[2],.16,.12,.58,timber);
 }
 b("Sack rack crossbar",m.sack[0],1.04,m.sack[2]+.31,.86,.085,.085,wood);
 // Mouth stays below the chute while the cloth belly expands. Flour rises
 // inside the sack instead of scaling a complete sack up from the floor.
 const sack=Joint(null,"Collection sack",V(m.sack[0],ground+.025,m.sack[2]));
 const sackBody=Joint(sack,"Flour sack belly",V());
 const bag=Form(sackBody,"Flour sack linen",cloth,[0,.24,.22],[.13,.33,.29],[.38,.31,.28],[.49,.23,.21]);bag.position=V();
 const sackAction={mill:"sack"};
 for(let j=0;j<12;j++){
  const a=j*TAU/12;
  const rim=b("Sack rolled lip",m.sack[0]+.23*Math.cos(a),ground+.54,m.sack[2]+.21*Math.sin(a),.06,.06,.14,linen);
  rim.rotation.y=-a;rim.action=sackAction;
 }
 const flourFill=Joint(sack,"Flour in sack",V(0,.08,0));
 disk(flourFill,"Flour surface",V(),.205,.035,pale);
 const trickle=Joint(null,"Flour trickling",V(m.sack[0],1.20,m.sack[2]));
 for(let i=0;i<4;i++)b("Flour stream",i*.027-.039,.1-i*.07,0,.021,.09,.023,pale,false,trickle);
 trickle.setEnabled(false);
 // Small workbench and two stored grain sacks sit away from navigation.
 b("Miller workbench",32.67,ground+.83,90.42,.90,.11,1.12,timber,true);
 for(const dz of [-.41,.41])b("Workbench leg",32.67,ground+.41,90.42+dz,.67,.82,.10,wood,true);
 const sieve=Joint(null,"Hand sieve",V(32.69,ground+.94,90.42));
 disk(sieve,"Sieve mesh",V(),.24,.035,linen);
 for(let j=0;j<12;j++){const a=j*TAU/12;b("Sieve rim",.245*Math.cos(a),.035,.245*Math.sin(a),.055,.07,.15,wood,false,sieve).rotation.y=-a;}
 b("Sieve handle",32.90,ground+.98,90.42,.30,.055,.065,wood);
 b("Miller scoop",32.60,ground+.98,90.72,.16,.08,.27,wood);
 b("Miller scoop handle",32.60,ground+.99,90.94,.055,.045,.20,wood);
 for(const zz of [93.8,94.65])b("Mill lower storage board",32.55,ground+.12,zz,.66,.14,.72,wood);

 for(const [x,z] of [[32.65,94.94],[33.27,94.94],[32.56,91.04]]){
   const y=z===91.04?upper:ground;
   const o=Form(null,"Stored grain sack",linen,[0,.30,.27],[.25,.33,.30],[.59,.23,.22],[.65,.11,.10]);o.position=V(x,y,z);
   b("Sack tie",x,y+.65,z,.16,.06,.14,leather);
 }
 // One small shaded work lamp, using the village's existing baked lighting
 // channel. The unlit loft continues to receive the cool window light.
 const lamp=V(33.01,1.43,90.8);
 b("Mill work lamp",lamp.x,lamp.y,lamp.z,.16,.22,.16,amber);
 for(const yy of [-.145,.145])b("Mill lantern iron cap",lamp.x,lamp.y+yy,lamp.z,.25,.06,.25,iron);
 for(const sx of [-1,1])for(const sz of [-1,1])b("Mill lantern iron frame",lamp.x+.10*sx,lamp.y,lamp.z+.10*sz,.022,.30,.022,iron);
 Beam("Mill lantern bracket",V(lamp.x,1.60,lamp.z),V(32.18,1.76,lamp.z),.045,iron);
 // Window slits have pale reveals, not glowing painted panes.
 finish();
 machine={wheel,shaft,pinion,spindle,clutch,linkage,runner,lever,grainFill,sack,sackBody,flourFill,trickle};
 lastBeat={};lastFrame=null;leverAngle=.25;
 return wheel;
}
export function millFrame(state,rules,now,viewer,npc,audio,listenerYaw=0){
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
 const run=m.running||demo,dt=lastFrame===null?.05:Math.min(.15,Math.max(0,(now-lastFrame)/1000));
 lastFrame=now;
 const phase=state?.angle||0,elapsed=state?.running?Math.min(Math.max(0,Math.floor(state.wheat/(rules.ratio||2))*(rules.period||10000)-(state.progress||0)),Math.max(0,Math.min(now,state.expires||now)-(state.tick||now))):0;
 const a=millAngles(now,phase,elapsed);
 // 24:12 gear teeth share their contact speed. The clutch and runner
 // follow the server's .00090 rad/ms phase and never reverse or reset
 // at normal production ticks.
 machine.wheel.rotation.x=machine.shaft.rotation.x=a.wheel;
 machine.pinion.rotation.y=a.pinion;
 const angle=demo?(now*STONE_RATE)%TAU:a.stone;
 machine.spindle.rotation.y=machine.runner.rotation.y=angle;
 leverAngle+=( (run?-.48:.25)-leverAngle)*(1-Math.exp(-dt*10));
 machine.lever.rotation.z=leverAngle;
 const engage=clamp((.25-leverAngle)/.73);
 machine.clutch.position.y=2.32-.15*engage;
 machine.clutch.rotation.y=angle;
 machine.linkage.rotation.x=-.12*engage;
 const fill=clamp(m.wheat/(rules.capacity||20));
 machine.grainFill.setEnabled(fill>0);
 machine.grainFill.position.y=3.74+.43*fill;
 machine.grainFill.scaling.set(.35+.73*fill,1,.35+.73*fill);
 const full=clamp(m.flour/10);
 machine.sackBody.scaling.set(.76+.32*full,1,.76+.32*full);
 machine.flourFill.setEnabled(m.flour>0);
 machine.flourFill.position.y=.09+.36*full;
 machine.flourFill.scaling.x=machine.flourFill.scaling.z=.68+.26*full;
 machine.trickle.setEnabled(m.running);
 const bottom=MILL.ground+.12+.36*full,top=1.29;
 machine.trickle.position.y=(top+bottom)/2-.018*Math.sin(now*.012);
 machine.trickle.scaling.y=Math.max(.18,(top-bottom)/.35);
 // Reuse the existing game cue material, spatially placed and attenuated.
 // Cog teeth, paddle dips and grinding no longer share one player-centred
 // cadence. No new synthesis profile or continuous per-frame audio.
 if(viewer&&audio){
   const indoor=inMill(viewer.x,viewer.z),loft=viewer.y>=MILL.upper-.12;
   function sound(key,beat,name,source,max,volume,through){
    if(lastBeat[key]===beat)return;
    lastBeat[key]=beat;
    const dx=source[0]-viewer.x,dy=source[1]-viewer.y,dz=source[2]-viewer.z,d=Math.hypot(dx,dy,dz);
    const level=volume*Math.pow(Math.max(0,1-d/max),1.6)*through;
    if(level<.012)return;
    const pan=Math.max(-.85,Math.min(.85,(dx*Math.cos(listenerYaw)-dz*Math.sin(listenerYaw))/Math.max(2,d)));
    audio.cue(name,level,undefined,pan);
   }
   // Actual paddle entry and gear engagement periods use the same drive.
   const wheelBeat=Math.floor(now*WHEEL_RATE*18/TAU),gearBeat=Math.floor(now*WHEEL_RATE*MILL_DRIVE.teeth/TAU);
   sound("paddle",wheelBeat,"oar",[MILL_DRIVE.axisX,-.35,MILL.z],14,.20,indoor?.28:1);
   sound("wood",Math.floor(gearBeat/3),"wood",[MILL_DRIVE.pitX,1.8,MILL.z],11,.29,indoor?(loft?.52:1):.24);
   sound("creak",Math.floor(gearBeat/7),"pulley",[33.5,1.7,MILL.z],13,.36,indoor?(loft?.62:1):.30);
   if(run){
    const beat=Math.floor(now/1030);
    sound("grind",beat,"bootSkid",[34,3.32,MILL.z],11,.29,indoor?(loft?1:.73):.24);
    sound("grain",beat,"hay",[34,3.32,MILL.z],11,.22,indoor?(loft?1:.67):.22);
   }
 }
}
