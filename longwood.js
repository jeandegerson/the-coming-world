import {terrainTint,woodlandTrackTint} from "./landscape.js";
import {V,Block,Oval,Beam,Surface,custom,building,Joint,solids,bake,geometry,noise,forestCrown,woodlandStyle} from "./render.js";
import {H,woodHeight,water,width,brook,bridge,ground,grove,ways,houses,residents,clamps,pathDistance,clearing,survey,smooth} from "./woodmap.js";
const {sin,cos,abs,hypot}=Math;
const bark=Surface("Bark",[65,49,36],1),silver=Surface("Birch",[179,174,151],2),leaf=Surface("Earth",[70,61,39],2),
 heath=Surface("Earth",[102,99,63],2),mud=Surface("Loam",[108,85,61],2),moss=Surface("Moss",[58,74,46],2),
 waterMat=Surface("Brook",[51,85,83],-1),shale=Surface("Grit",[87,84,72],2);
waterMat.River=true;
for(const m of [leaf,heath,mud,moss,shale])m.WorldScale=.21;
const foliage=[[65,79,40],[95,87,43],[121,127,64],[85,92,47],[46,74,52],[77,100,69],[82,104,43],[92,101,46]].map(c=>Surface("Shaded leaves",c,2));
const shell=BABYLON.VertexData.CreateIcoSphere({radius:.5,subdivisions:1,flat:true});
const lump=(p,s,m,name="Juniper")=>geometry(shell,name,p,s,m);
let kit;
function tree(t,near){
 const {u,z,h,species:k,angle,rad,v,find}=t,x=-u,y=ground(u,z),m=foliage[k],wood=k===2?silver:bark;
 // Preserve the original species, location and resource data; give oak,
 // beech, birch, chestnut, alder, willow, hazel and apple distinct crowns.
 const kinds=["oak","beech","birch","chestnut","alder","willow","hazel","hazel"];
 const style=woodlandStyle(x,z,false),kind=kinds[k];
 const w=h*[.38,.29,.17,.34,.22,.45,.47,.46][k]*(.78+.45*style.width);
 const trunk=Block("Forest trunk",V(x,y+h*.255-.52,z),V(rad*2,h*.51+1.2,rad*2),wood);
 trunk.broadleaf=true;
 const base=k===5?.25:k===2?.42:.34;
 forestCrown("Forest crown",kind,V(x,y+h*base,z),w*.88,h*(1-base)*style.height,w*.91,m,angle);
 // Small asymmetric side crowns keep ancient oaks broad and willows low;
 // slimmer birches, hazels and beeches leave clear sightlines below them.
 if(k===0||k===3||k===5)for(let j=0;j<2;j++){
   const A=angle+j*2.39,X=cos(A)*w*.65,Z=sin(A)*w*.65;
   forestCrown("Forest crown",kind,V(x+X,y+h*(k===5?.28:.41),z+Z),
     w*(.42+v*.16),h*(k===5?.56:.37),w*.49,m,A);
 }
 if(!near)return;
 for(let j=0;j<(k===0?4:k===2?2:3);j++){
  const A=angle+j*2.39,X=cos(A)*w,Z=sin(A)*w,Y=h*(.49+.23*abs(sin(A)));
  Beam("Bough",V(x,y+h*(.22+.045*j),z),V(x+X*.64,y+Y,z+Z*.64),rad*.92,wood);
  if(k===0||h>17)Beam("Bough",V(x,y+rad*1.6,z),V(x+X*.38,ground(u-X*.38,z+Z*.38)-.08,z+Z*.38),rad*.63,wood);
 }
 if(find?.sku==="blackberry")for(let j=0;j<5;j++)lump(V(find.x+.41*cos(j*2),ground(-find.x,z)+.37,z+.37*sin(j*2)),V(.83,.89,.72),moss);
 if(v<.26&&!style.open){
  const p=V(x+1,ground(u-1,z+1),z+1);
  for(let j=0;j<6;j++)lump(p.add(V(.21*cos(j),.2,.21*sin(j))),V(.14,.66,.1),moss).rotation=V(.8*sin(j),0,-.8*cos(j));
 }else if(v<.38&&!style.open){
  lump(V(x+1,y-.1,z),V(1.8,.97,1.3),shale);
  lump(V(x+1,y+.17,z),V(1.52,.56,1.16),moss);
 }else if(v>.91)Beam("Deadwood",V(x,y+.09,z),V(x+1.8,ground(u-1.8,z+1)+.05,z+1),.25,bark);
 if(v>.63)for(let i=0;i<4;i++)lump(V(x+cos(i),ground(u-cos(i),z+sin(i)),z+sin(i)),V(.39,.085,.23),foliage[1]);
}
function tile(a,b,near){
 const rows=[],o=V(-a-24,0,b+24);
 for(let z=b;z<=b+48;z+=2){
  const row=[];
  for(let u=a;u<=a+48;u+=2)row.push(V(-u,woodHeight(u,z)-.08,z));
  rows.push(row);
 }
 kit.sheet("Longwood floor",kit.earth,rows,o,terrainTint,true,(x,y,z)=>{
   if(x!==-a&&x!==-a-48&&z!==b&&z!==b+48)return null;
   const at=(x,z)=>{
     const i=(-x-a)/2,j=(z-b)/2;
     if(Number.isInteger(i)&&Number.isInteger(j)&&rows[j]?.[i])return rows[j][i].y+.08;
     return kit.terrain(x,z);
   };
   const d=2;
   return V(at(x-d,z)-at(x+d,z),2*d,at(x,z-d)-at(x,z+d)).normalize();
 });
 for(const t of grove(a,b))tree(t,near);
 return bake(true);
}
const loaded=new Map();
let lastU=Infinity,lastZ=Infinity;
export function stream(pos,full=false){
 const u=-pos.x,z=pos.z,list=[];
 if(!full && hypot(lastU-u,lastZ-z)<2)return;
 lastU=u;lastZ=z;
 for(const [key,t] of loaded)if(hypot(t.a+24-u,t.b+24-z)>217){t.free();loaded.delete(key)}
 if(u< -32)return;
 for(let a=Math.max(180,180+48*Math.floor((u-245-180)/48));a<u+200;a+=48)
 for(let b=48*Math.floor((z-245)/48);b<z+200;b+=48){
   const d=hypot(a+24-u,b+24-z),key=a*10000+b,old=loaded.get(key);
   if(d>202)continue;
   const near=d<(old?.near?91:79);
   if(!old||old.near!==near)list.push({key,a,b,d,near,old});
 }
 list.sort((x,y)=>x.d-y.d);
 if(!full && list.length>2)lastU=Infinity;
 for(const t of list.slice(0,full?list.length:2)){
  t.old?.free();loaded.set(t.key,{a:t.a,b:t.b,near:t.near,free:tile(t.a,t.b,t.near)});
 }
}
function path(points,w,m,name,join=false){
 const smoothDir=(index)=>{
  const a=points[Math.max(0,index-1)],b=points[Math.min(points.length-1,index+1)];
  const dx=b[0]-a[0],dz=b[1]-a[1],l=hypot(dx,dz)||1;
  return [dx/l,dz/l];
 };
 const rows=[];
 for(let i=1;i<points.length;i++){
  const [u,z]=points[i-1],[a,b]=points[i],l=hypot(a-u,b-z),n=Math.ceil(l*1.5);
  if(l<.001)continue;
  const start=smoothDir(i-1),end=smoothDir(i);
  for(let k=i===1?0:1;k<=n;k++){
   const t=k/n,x=u+(a-u)*t,y=z+(b-z)*t;
   let nearStart=1-smooth(t*l/2.8),nearEnd=1-smooth((1-t)*l/2.8);
   if(nearStart+nearEnd>1){const sum=nearStart+nearEnd;nearStart/=sum;nearEnd/=sum}
   const dx=(a-u)/l*(1-nearStart-nearEnd)+start[0]*nearStart+end[0]*nearEnd;
   const dz=(b-z)/l*(1-nearStart-nearEnd)+start[1]*nearStart+end[1]*nearEnd;
   const norm=hypot(dx,dz)||1;
   const blend=join?smooth((x-176)/54):1,half=join?1.16+(w-1.16)*blend:w;
   rows.push([-1,0,1].map(s=>{
    const q=s*half*(1+.08*sin(y+x*.51))/norm,X=x+dz*q,Z=y-dx*q;
    return V(-X,(X<180?kit.terrain(-X,Z):ground(X,Z))-(join?.008+.013*blend:.021),Z);
   }));
  }
 }
 // Long ribbons are partitioned into short sections with a shared border.
 for(let i=0;i<rows.length-1;i+=80){
  const part=rows.slice(i,i+81);
  kit.sheet(name,m,part,part[Math.floor(part.length/2)][1],join?woodlandTrackTint:null,true);
 }
}
function streamBed(){
 for(let a=-36;a<180;a+=36){
  const rows=[];
  for(let u=Math.max(-32,a);u<=a+36;u++)rows.push([-1,0,1].map(s=>V(-u,Math.max(-1.724,water(u)),-288+s*3.2)));
  kit.sheet("Alder Brook",waterMat,rows,V(-a,0,-288)).data.uvs=rows.flatMap(()=>[0,0,.5,0,1,0]);
 }
 for(let a=180;a<1250;a+=36){
  const rows=[];
  for(let u=a;u<=a+36;u++){
   const z=brook(u),w=width(u)*smooth((1259-u)/10);
   rows.push([-1,0,1].map(s=>V(-u,water(u),z+s*w)));
   if(u%3===0){
    const v=z+(u%2?1:-1)*(w+.55),p=V(-u,ground(u,v),v);
    lump(p,V(1.2,.73,.89),u%4?shale:moss);
    for(let j=0;j<4;j++)Block("Reeds",p.add(V(j*.09,.31,.49)),V(.038,.89,.04),foliage[2]).rotation.z=sin(j)*.29;
   }
  }
  kit.sheet("Alder Brook",waterMat,rows,V(-a,0,brook(a))).data.uvs=rows.flatMap(()=>[0,0,.5,0,1,0]);
 }
 const z=brook(bridge);
 for(let j=-25;j<=25;j++){
  const q=z+j*.312;
  Block("Plank",V(-bridge,H(bridge,q)-.085,q),V(2.9+.1*cos(j),.17,.308),kit.timber);
 }
 for(const s of [-1,1]){
  for(let j=-6;j<=6;j+=3)Block("Pile",V(-bridge+s*1.43,water(bridge)+.22,z+j),V(.15,1.85,.16),bark,true);
  Block("Rail",V(-bridge+s*1.43,water(bridge)+1.1,z),V(.1,.12,12.3),bark);
 }
 for(const u of [465,852,1123])Beam("Windfall",V(-u,water(u)+.42,brook(u)-5),V(-u+2,water(u)+.26,brook(u)+5),.44,bark);
}
const thatch=Surface("Reed",[126,101,58],1),lime=Surface("Whitewash",[161,143,112],2),brick=Surface("Clay",[131,72,44],2),coal=Surface("Charcoal",[37,34,32],2);
function bench(x,y,z,w=1.7){
 for(const s of [-1,1])Block("Trestle",V(x+s*w*.34,y+.2,z),V(.14,.47,.38),bark);
 kit.RegisterSeat(Block("Split bench",V(x,y+.45,z),V(w,.1,.43),kit.timber,true),V(x,y,z),180,.5);
}
function shelter(x,y,z,w,d,s){
 const finish=building([x,z,w/2,d/2,null,y],{label:"Longwood shelter"});
 for(const i of [-1,1])for(const j of [-1,1])Block("Prop",V(x+i*w*.45,y+1.08,z+j*d*.44),V(.14,2.5+s*i*.52,.14),bark,true);
 Block("Shed roof",V(x,y+2.33,z),V(w+.48,.19,d+.6),thatch).rotation.z=s*.52/w;
 finish();
}
function pile(x,y,z,n){
 for(let j=0;j<n;j++)for(let i=0;i<n-j;i++){
  const p=V(x+(i+j*.5)*.17,y+.09+j*.145,z);
  Block("Billet",p,V(.16,.16,.83),bark);
  Block("Sapwood",p.add(V(0,0,-.42)),V(.12,.12,.022),thatch);
 }
}
function cottage(i){
 const {x,z,w,d,dx,dz,bx,bz,bedSide:s,id}=residents[i],y=ground(-x,z);
 const [,,,,,rise,type]=houses[i],h=2.48+(i%4)*.16;
 const store=i===0||i===8||i===4,side=i===8?-1:1;
 const rects=[[x,z,w/2,d/2,null,y]];if(store)rects.push([x+side*(w/2+1.24),z+.31,1.25,d*.37,null,y]);
 const finish=building(...rects,{label:"Longwood cottage"});
 const wall=[lime,kit.stone,bark][type],cover=[thatch,kit.roof,kit.roof,thatch,kit.roof,thatch,kit.roof,kit.roof,thatch,thatch,kit.roof,bark][i];
 const B=(name,a,b,c,l,m,n,mat,solid=false)=>Block(name,V(x+a,y+b,z+c),V(l,m,n),mat,solid);
 const span=w/2,back=d/2,o=dx-x;
 B("Footings",0,-.37,0,w+.11,.69,d+.13,kit.stone);
 B("Floorboards",0,-.05,0,w,.1,d,kit.timber,true);
 B("Back",0,h/2,back,w,h,.23,wall,true);
 for(const j of [-1,1]){
  const len=span-j*o-.8;
  B("Jamb",o+j*.813,1.16,-back,.14,2.39,.34,bark);
  B("Facade",j*(span-len/2),h/2,-back,len,h,.24,wall,true);
  B("Gable end",j*span,h/2,0,.23,h,d,wall,true);
  for(const k of [-1,1]){
   B("Quoin",j*span,h/2,k*back,.31,h+.12,.32,type===1?kit.paving:bark);
   if(!type)Beam("Brace",V(x+j*span+.14*j,y+.21,z),V(x+j*span+.14*j,y+h-.1,z+k*back),.16,bark);
  }
  if(type===2)for(let q=.18;q<h;q+=.33)B("Wattle",j*span,q,0,.28,.082,d+.3,kit.timber);
  B("Tie",0,h-.12,j*back,w+.35,.19,.34,bark);
  const lenRoof=hypot(back,rise);
  B("Roof",0,h+rise*.5,j*back/2,w+.91,cover===thatch?.32:.18,lenRoof+.85,cover).rotation.x=j*Math.atan2(rise,back);
  for(let q=0;q<9;q++)B("Gable",j*span,h+rise*(q+.5)/9,0,.21,rise/9+.01,d*(1-q/9),wall);
  for(let q=-span;q<=span;q+=1.64)Beam("Rafter",V(x+q,y+h-.21,z+j*back),V(x+q,y+h+rise-.14,z),.14,bark);
 }
 B("Lintel",o,(h+2.3)/2,-back,1.65,h-2.3,.28,bark,true);
 B("Ridge",0,h+rise,0,w+1,.27,.3,cover);
 kit.door(null,dx,y,dz,0,id);
 const win=s*(span-1.05);
 B("Cottage window",win,1.51,-back-.13,.89,1.01,.07,kit.iron);
 B("Light",win,1.51,-back-.18,.69,.82,.03,i%3===1?kit.iron:kit.amber);
 for(const j of [-1,0,1])B("Sash",win+j*.38,1.51,-back-.22,.062,.97,.08,bark);
 B("Sill",win,1,-back-.21,1.18,.13,.31,kit.timber);
 B("Shutter",win+s*.68,1.51,-back-.21,.39,.97,.1,i%2?kit.spruce:kit.timber);
 // The long orchard house and the hamlet house have enclosed lateral pantries.
 if(i===0||i===8||i===4){
   const left=i===8?-1:1;
   const ex=left*(span+1.24);
   B("Store footing",ex,-.2,.31,2.5,.54,d*.74,kit.stone);
   B("Store roof",ex,2.24,.31,3.15,.23,d*.85,cover).rotation.z=-left*.33;
   B("Store outer",left*(span+2.46),.87,.31,.17,1.7,d*.74,bark,true);
   B("Store back",ex,1,.31+d*.37,2.53,2,.15,wall,true);
   for(let j=0;j<3;j++){
    B("Store rack",ex,.45+.54*j,back*.52,2.28,.1,.57,bark);
    for(let k=0;k<6-j;k++)lump(V(x+ex-.86+.34*k,y+.62+.54*j,z+back*.52),V(.31,.27,.33),i===4?coal:j===0?brick:thatch);
   }
 }
 if(i===1||i===7||i===9){
   B("Hanging",s*(span-.19),1.53,.42,.085,1.33,1.31,i===7?kit.madder:kit.sage);
   B("Rod",s*(span-.19),2.23,.42,.11,.1,1.61,bark);
   for(const n of [-1,1])B("Border",s*(span-.14),1.53,.42+n*.53,.03,1.31,.055,kit.linen);
 }
 if(i===2||i===5||i===10){
   for(let j=0;j<5;j++)B("Cladding",s*(span-.44),h-.37-j*.42,-back-.15,.83,.067,.074,bark);
   for(let j=0;j<3;j++){
    B("Haft",s*(span-.33),1.4,j*.29,.065,1.39,.07,kit.timber);
    B("Socket",s*(span-.33),1.97,j*.29,.32,.17,.095,kit.iron);
   }
 }
 if(i===6||i===11||i===1){
   for(let j=0;j<8;j++){
    const q=-span+.48+.48*j;
    B("Cord",q,h-.25,.96,.018,.55,.018,thatch);
    lump(V(x+q,y+h-.55,z+.96),V(.23,.31,.18),[moss,thatch,leaf][j%3]);
   }
 }
 kit.fireplace(x,y,z+back-.39,0,h+1.5,true);
 B("Bedstead",bx-x,.32,bz-z,1.17,.61,2.13,bark,true);
 B("Tick",bx-x,.62,bz-z,1.08,.105,2,kit.linen);
 B("Pillow",bx-x,.72,bz-z+.73,.8,.18,.42,kit.linen);
 const a=-s*(span-.64),c=-back+1.37;
 B("Board",a,.75,c,.83,.13,1.52,kit.timber,true);
 for(const q of [-.54,.54])B("Table leg",a,.36,c+q,.43,.77,.16,bark);
 B("Shelf",a-s*.35,1.72,c,.38,.09,1.93,kit.timber);
 for(let j=0;j<4;j++){
  const v=.13+.06*((i+j)%3);
  lump(V(x+a-s*.35,y+1.76+v*.5,z+c-.61+j*.37),V(.22,v,.22),[brick,kit.sage,thatch][(j+i)%3]);
 }
 kit.Taper(x+a,y+.82,z+c+.5,.29);
 lump(V(x+a,y+.89,z+c-.29),V(.38,.18,.23),i%2?brick:kit.grain);
 pile(x+s*(span-.95),y,z-back+.73,3);
 if(i===0||i===4||i===8){
  B("Partition",s*(span-.68),1.06,.08,1.21,2.12,.09,bark,true);
  B("Hanging cloth",s*(span-.68),1.5,-.002,1.13,1.25,.03,kit.madder);
 }
 if(i===1||i===7||i===10||i===5){
  const ex=x+s*(span+1.43);
  shelter(ex,y,z,2.75,d*.83,-s);
  pile(ex-.73,y,z+.43,5);
 }else if(i===6||i===11){
  B("Porch roof",o,2.4,-back-.93,2.65,.15,2.1,thatch).rotation.x=-.17;
  for(const j of [-1,1])B("Porch post",o+j*1.32,1.1,-back-1.7,.12,2.31,.12,bark,true);
 }
 if(i===8||i===3)for(let j=0;j<4;j++)B("Patch",.67+j*.23,h+rise*.52+.18,-back*.5,.21,.095,1.7,bark).rotation.x=-Math.atan2(rise,back);
 finish();
 bench(x+win,y,dz-.83,1.37);
}
function sanctuary(){
 const x=-947,z=183,y=H(-x,z),finish=building([x,z,3.65,6.4],[x,z+6.4,2.9,2.9]);
 const block=(a,b,c,w,h,d,m,n="Chapel",solid=false)=>Block(n,V(x+a,y+b,z+c),V(w,h,d),m,solid);
 block(0,-.08,0,7.6,.16,13,kit.paving,"Floor",true);
 kit.door("woodchapel",x,y,z-6.5,0);
 for(const j of [-1,1]){
  block(j*3.8,2.35,0,.39,4.7,13,kit.stone,"Nave",true);
  block(j*2.4,2.35,-6.5,3.2,4.7,.41,kit.stone,"Porch",true);
  block(j*1.9,5.87,0,5.16,.22,14,kit.roof,"Nave roof").rotation.z=-j*.55;
  for(const a of [-4,0,4]){
   block(j*4,1.66,a,.98,3.36,.75,kit.stone,"Buttress",true);
   for(const k of [-1,1])block(j*(k===1?4.23:3.59),2.62,a+1.35,.09,1.84,.38,kit.iron,"Dark lancet");
   Beam("King post",V(x+j*3.65,y+4.43,z+a),V(x,y+6.93,z+a),.19,bark);
   block(0,4.42,a,7.7,.21,.18,bark);
  }
  block(j*3.34,2.3,6.5,1,4.65,.38,kit.stone,"Return",true);
 }
 block(0,3.51,-6.5,1.62,2.39,.46,kit.stone);
 for(let q=0;q<12;q++){
  const a=(q+.5)*Math.PI/12;
  block(2.87*cos(a),1.93,6.5+2.87*sin(a),.32,3.86,.85,kit.stone,"Apse",true).rotation.y=-a;
  block(.98*cos(a),2.35+.98*sin(a),-6.78,.28,.37,.33,kit.paving).rotation.z=a;
  block(0,4.8+q*.19,-6.5,7.6*(1-q/12),.2,.38,kit.stone);
 }
 block(0,5.61,6.51,7.7,3.66,.32,kit.stone);
 lump(V(x,y+3.94,z+6.4),V(6.52,2.38,6.5),kit.roof,"Apse roof");
 for(const j of [-1,1])block(j*.62,7.86,-6,.28,1.92,.49,kit.stone);
 block(0,8.86,-6,1.95,.27,1.31,kit.roof,"Bell roof");
 lump(V(x,y+7.91,z-6),V(.86,1.07,.84),kit.grain);
 block(0,7.51,-6,.92,.14,.84,kit.grain);
 block(0,.51,5.93,2.4,1,.94,kit.paving,"Altar",true);
 block(0,1.05,5.93,2.76,.14,1.15,kit.linen);
 block(0,2.28,8.92,.14,2.43,.14,bark);
 block(0,2.79,8.92,1.26,.13,.15,bark);
 for(const s of [-1,1])kit.Taper(x+s,y+1.12,z+6,.41);
 finish();
 for(let i=0;i<11;i++){
  const a=x+6+(i%3)*1.76+.32*sin(i),b=z-4+Math.floor(i/3)*2.32+.42*cos(i);
  Block("Marker",V(a,ground(-a,b)+.33,b),V(.55,.69+.3*sin(i),.2),shale).rotation.z=.18*sin(i*4);
 }
}
export const inChapel=(x,z)=>abs(x+947)<3.8 && z>176.5 && z<192.4;
function detail(){
 const at=(u,z,h=0)=>V(-u,H(u,z)+h,z);
 for(let i=0;i<clamps.length;i++){
  const [u,z]=clamps[i],p=at(u,z);
  if(i===1){
    const scene=BABYLON.EngineStore.LastCreatedScene;
    const haze=new BABYLON.StandardMaterial("Ash haze",scene);
    haze.disableLighting=true;haze.emissiveColor=new BABYLON.Color3(.51,.5,.49);haze.alpha=.068;
    const wisps=Array.from({length:11},()=>{const m=BABYLON.MeshBuilder.CreateIcoSphere("Smoke",{subdivisions:1},scene);m.material=haze;m.isPickable=false;return m});
    scene.onBeforeRenderObservable.add(()=>{
      const t=performance.now()*.000095;
      wisps.forEach((m,j)=>{
        const h=(t+j/11)%1,r=(.22+h*1.63)*smooth((1-h)*5);
        m.scaling.set(r,r*1.6,r);
        m.position.set(p.x+h*h*6+.24*sin(h*14),p.y+2+13*h,z+.49*sin(h*7));
      });
    });
    Block("Embers",p.add(V(.44,1.91,0)),V(.25,.14,.18),kit.amber);
  }
  lump(p,V(9,.21,8),coal);
  for(let j=0;j<26;j++){
   const a=j*.24166,D=V(cos(a),0,sin(a));
   Beam("Cordwood",p.add(D.scale(2.1)),p.add(D.scale(.49)).add(V(0,1.71,0)),.29,i===2?coal:bark);
  }
  if(i)Oval("Clamp",null,p,V(5.52,i===1?4.04:2.87,5.52),i===1?mud:coal);
  Block("Clamp base",p.add(V(0,.41,0)),V(3.63,.82,3.63),coal,true);
  pile(-u+3,p.y,z+2,i+3);
 }
 for(const [u,z] of [[557,-106],[669,-165],[682,-162],[455,-359],[471,-354]]){
   const p=at(u,z);
   Block("Chopping block",p.add(V(0,.31,0)),V(.64,.63,.56),bark);
   Block("Axe blade",p.add(V(0,.67,0)),V(.076,.2,.26),kit.iron);
   Beam("Axe haft",p.add(V(0,.72,0)),p.add(V(.15,1.15,.68)),.06,kit.timber);
   for(let n=0;n<14;n++)lump(at(u+.62*cos(n),z+.79*sin(n),.04),V(.15,.08,.068),thatch);
 }
 const camp=at(582,-104);
 kit.logFire(camp.x,camp.y+.09,camp.z,0,1.65);
 for(let j=0;j<11;j++)lump(camp.add(V(.92*cos(j*.571),.11,.92*sin(j*.571))),V(.5,.33,.36),shale);
 bench(-582,camp.y,-102.23,2.7);
 shelter(-574,camp.y,-104,5,3,1);
 Block("Common table",V(-574,camp.y+.71,-104),V(2.93,.14,1.2),kit.timber,true);
 for(const s of [-1,1]){
  Block("Trestle",V(-574+s,camp.y+.36,-104),V(.21,.74,.87),bark);
  for(const q of [-1,1])lump(V(-574+s*.78,camp.y+.86,-104+q*.35),V(.29,.16,.26),brick);
 }
 bench(-574,camp.y,-103,2.75);
 for(const [u,z] of [[568,-98],[599,-111]]){
  const p=at(u,z);
  Block("Cart",p.add(V(0,.53,0)),V(1.55,.16,1.03),bark,true);
  for(const s of [-1,1]){
   Block("Shaft",p.add(V(1.1,.49,s*.41)),V(3,.12,.13),kit.timber);
   for(let j=0;j<6;j++)Block("Spokes",p.add(V(0,.47,s*.61)),V(.93,.07,.08),bark).rotation.z=j*.524;
   Block("Side",p.add(V(0,.79,s*.47)),V(1.5,.35,.08),kit.timber);
  }
  Block("Pail",p.add(V(0,.84,0)),V(.34,.42,.36),thatch);
 }
 for(const [u,z] of [[1047,-318],[1055,-307],[1068,-301],[1086,-310]]){
  const p=at(u,z);
  for(let j=0;j<24;j++){
   const a=j%6-2.5,c=Math.floor(j/6);
   if(c===0&&abs(a)<1.1)continue;
   const x=c<2?u+a:u+(c===2?3:-3),b=c<2?z+(c?3:-3):z+a;
   const h=.33+.19*sin(j*4)+(u===1055&&c===1?2.1:0);
   Block("Rubble",at(x,b,h/2-.06),V(1.03,h,.91),kit.stone,true).rotation.y=.13*cos(j);
  }
  for(let i=0;i<4;i++)Beam("Collapsed rafter",at(u+i*.53,z-2,.08),at(u+i*.53-1,z+2,.37),.18,bark);
  lump(p.add(V(1,.14,0)),V(.41,.29,.42),brick);
 }
 const well=at(1066,-317);
 for(let i=0;i<14;i++)Block("Well",well.add(V(cos(i*.449),.37,sin(i*.449))),V(.34,.74,.5),kit.stone,true).rotation.y=-i*.449;
 for(let j=0;j<3;j++)for(let i=0;i<15;i++)Block("Terrace",at(1046+i,-342-3*j,.16),V(.97,.42,.48),shale);
 for(let i=0;i<17;i++){
  const u=211+i*1.3,z=3+.51*sin(i);
  Block("Paling",at(u,z,.52),V(.13,1.09,.12),bark).rotation.z=.1*sin(i);
  if(i)Beam("Rail",at(u,z,.65),at(u-1.3,3+.51*sin(i-1),.65),.095,bark);
  lump(at(u,z+1,.33),V(1.63,1.1,1.2),foliage[4]);
  for(let j=0;j<5;j++)lump(at(225+i*.48,11+j*.57,.13),V(.43,.36,.46),foliage[j%3]);
 }
 for(const [u,z] of [[215,18],[219,24],[229,20],[237,22],[1060,-312],[1083,-320],[1004,258]])
  tree({u,z,h:6+sin(u),angle:u,rad:.16,v:.52,species:7},true);
 for(let i=0;i<5;i++)lump(at(364+i,122,.49),V(.83,1.02,.86),thatch);
 for(const [u,z,h] of [[689,97,26],[706,143,30],[640,131,24],[765,75,29],[579,184,25]]){
  tree({u,z,h,angle:u,rad:1.47,v:.62,species:0},true);
  Block("Bole",at(u,z,3),V(2.94,7,2.94),bark,true);
  lump(at(u,z-1.48,1.18),V(1.26,2.71,.2),coal);
 }
 bench(-689,H(689,94),94,2.52);
 for(let i=0;i<32;i++){
  const u=388+i*2.1,z=-51-(u-390)*.106+4;
  if(i%6)Block("Old retaining course",at(u,z,.17),V(2.03,.43+.14*cos(i),.49),shale).rotation.y=-.12;
  if(i%4===0)Beam("Root",at(u,z-1,.08),at(u-1,z+3,.18),.14,bark);
 }
 for(const s of [-1,1])path(ways[0].slice(7,11).map(([u,z])=>[u,z+s*.73]),.123,leaf,"Rut");
 for(let i=0;i<16;i++)lump(at(1373+4*i,52+12*sin(i)),V(9,6+3*sin(i),7),shale);
 shelter(-1398,H(1398,142),142,4,3,-1);
 bench(-1398,H(1398,142),142.5);
}
export function buildWood(resources){
 kit=resources;
 survey();
 for(let a=180;a<1470;a+=48)for(let b=-432;b<510;b+=48)
 for(const t of grove(a,b)){
   solids.push({name:"Longwood bole",treeLabel:["Oak","Beech","Birch","Chestnut","Alder","Willow","Hazel","Apple tree"][t.species],size:t.h,tree:true,p:V(-t.u,ground(t.u,t.z)+2,t.z),h:V(t.rad,3,t.rad)});
 }
 for(const [i,route] of ways.entries())path(i<2?route:route.filter(([x])=>x>=180),i===0?1.64:i<8?.92:.53,i>10?leaf:mud,"Track",i<2);
 streamBed();
 houses.forEach((_,i)=>cottage(i));
 sanctuary();detail();
}
