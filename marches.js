import {terrainTint,alpineTrackTint} from "./landscape.js";
import {V,Block,Pyramid,Surface,Random,building,Beam,Oval,Joint,solids,bake,distantPines,forestCrown,woodlandStyle,crownBand} from "./render.js";
import {marchHeight as H,westTrack,descent,trailX,levels,streamX,channel,streamWidth,streamSurface,roads,huts,homes,stairs,animals,ramp,undercrofts} from "./alp.js";
export {marchHeight,trailX} from "./alp.js";
const {sin,cos,hypot,abs,min,max}=Math;
const slate=Surface("Gneiss",[67,71,78],0),scree=Surface("Scree",[125,115,99],2),snow=Surface("Snow",[192,201,213],2),track=Surface("Pack road",[145,120,92],2),pine=Surface("Fir needles",[39,62,55],2),blue=Surface("Fir needles",[46,65,67],2),larch=Surface("Fir needles",[89,90,52],2),water=Surface("Torrent",[61,93,106],-1);
water.River=true;
for(const m of [slate,scree,snow,track])m.WorldScale=.26;
const B=(name,x,y,z,w,h,d,m,solid=false)=>Block(name,V(x,y,z),V(w,h,d),m,solid);
const ball=(x,y,z,w,h,d,m)=>Oval("Detail",null,V(x,y,z),V(w,h,d),m);
const groups=new Map(),active=new Map();
let wood;
let lastX=Infinity,lastZ=Infinity;
export function pineStream(p){
 if((lastX-p.x)**2+(lastZ-p.z)**2<4)return;
 lastX=p.x;lastZ=p.z;
 for(const [key,t] of active){
   const {x,z}=groups.get(key);
   if((x-p.x)**2+(z-p.z)**2>225**2){t.free();active.delete(key)}
 }
 if(p.z<15||p.x< -145)return;
 const nearby=[];
 // The 64 metre source grid begins at (64,224).
 for(let a=max(64,64*Math.floor((p.x-238)/64));a<=p.x+174;a+=64)
 for(let b=max(224,224+64*Math.floor((p.z-238-224)/64));b<=p.z+174;b+=64){
   const key=a*10000+b,g=groups.get(key);
   if(!g)continue;
   const old=active.get(key),d=(g.x-p.x)**2+(g.z-p.z)**2;
   if(d>206**2)continue;
   const near=d<(old?.near?146:132)**2;
   if(!old||old.near!==near)nearby.push({key,d,near,old,trees:g.trees});
 }
 nearby.sort((a,b)=>a.d-b.d);
 if(nearby.length>2)lastX=Infinity;
 for(const {key,trees,near,old} of nearby.slice(0,2)){
 old?.free();
 const far=!near&&distantPines(trees,wood,pine);
 if(far){active.set(key,{free:far,near});continue}
 for(const [a,y,b,h,k] of trees){
 B("Forest trunk",a,y+h*.23-.4,b,.38,h*.53+1,.38,wood);
 const style=woodlandStyle(a,b,true),kind=k===2?"pine":style.kind;
 const [base,high]=crownBand(kind),span=kind==="pine"?.26:.22;
 forestCrown("Fir branches",kind,V(a,y+h*base,b),h*span*style.width,h*high*style.height,h*span*.95*style.width,k===2?larch:style.material,style.angle);
 if(k===2)ball(a+.6,y+.08,b,.94,.5,.81,pine);
 }
 active.set(key,{free:bake(true),near});
 }
}
function roadDist(x,z){
 let best=abs(x-trailX(z));
 for(const line of roads)for(let j=1;j<line.length;j++){
 const [a,b]=line[j-1],dx=line[j][0]-a,dz=line[j][1]-b,t=ramp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
 best=min(best,hypot(x-a-dx*t,z-b-dz*t));
 }
 return best;
}
// Roads sit on the same triangles the terrain displays, not on the
// unsampled height function (which may be above or below a coarse slope).
function marchColumns(x,z){
 const result=[],step=x<192?2:4;
 for(let a=x;a<=x+64;a+=z<768&&a>=124&&a<146?.5:step)result.push(a);
 return result;
}
function marchVertex(x,z){
 return x===192&&z%4 ? (H(x,z-2)+H(x,z+2))/2 : H(x,z);
}
export function marchRenderedHeight(x,z){
 if(x<64||x>1408||z<224||z>1056)return H(x,z);
 const a=Math.min(1344,Math.floor(x/64)*64),b=Math.min(992,224+Math.floor((z-224)/64)*64);
 const step=a<192?2:4,columns=marchColumns(a,b);
 let k=1;
 while(k<columns.length-1&&columns[k]<x)k++;
 const left=columns[k-1],right=columns[k],back=Math.min(b+64-step,b+Math.floor((z-b)/step)*step);
 let u=(x-left)/(right-left),v=(z-back)/step;
 if(u+v<=1){
  const h=marchVertex(left,back);
  return h+u*(marchVertex(right,back)-h)+v*(marchVertex(left,back+step)-h);
 }
 const h=marchVertex(right,back+step);
 return h+(1-u)*(marchVertex(left,back+step)-h)+(1-v)*(marchVertex(right,back)-h);
}
export function buildMarches(K){
 const {sheet,earth,timber,stone,iron,amber,RegisterSeat,grain,linen,madder,plaster,paving,leather}=K;
 wood=timber;
 const rng=new Random(8377),rand=()=>rng.NextDouble();
 const slopeNormal=(x,y,z)=>{
   if(x%64!==0&&(z-224)%64!==0)return null;
   const d=2,at=(x,z)=>x>=64&&z>=224&&z<=1056?H(x,z):K.terrain(x,z);
   return V(at(x-d,z)-at(x+d,z),2*d,at(x,z-d)-at(x,z+d)).normalize();
 };
 for(let z=224;z<1056;z+=64)for(let x=64;x<1408;x+=64){
 const rows=[],step=x<192?2:4;
 for(let b=z;b<=z+64;b+=step){
 const row=[];for(let a=x;a<=x+64;a+=z<768 && a>=124 && a<146?.5:step){
   const y=a===192&&b%4?(H(a,b-2)+H(a,b+2))/2:H(a,b);
   row.push(V(a,y-.08,b));
  }rows.push(row);
 }
 const cut=undercrofts.find(([a,b])=>a>x&&a<x+64&&b>=z&&b<z+64);
 if(cut){
 const [a,b]=cut,i=(a-x-2)/step,j=(b-z)/step;
 for(const strip of [rows.slice(0,j+1),rows.slice(j+4),rows.slice(j,j+5).map(r=>r.slice(0,i+1)),rows.slice(j,j+5).map(r=>r.slice(i+2))])
 sheet("March slopes",earth,strip,V(a,H(a,b),b),terrainTint,true,slopeNormal);
 }else sheet("March slopes",earth,rows,V(x+32,H(x,z),z+32),terrainTint,true,slopeNormal);
 const trees=[];
 for(let j=0;j<110;j++){
 const a=x+rand()*64,b=z+rand()*64,y=H(a,b);
 if(y>173||a<75||a<185&&((b>537&&b<660)||(b>804&&b<875))||roadDist(a,b)<3.7||abs(a-channel(b))<5||
 huts.some(([u,v])=>hypot(a-u,b-v)<17)||animals.some(([,u,v])=>hypot(a-u,b-v)<10))continue;
 const density=b>645&&a<645?.79:a<610?.32:.047;
 if(rand()>density+.13*sin(a*.07)*cos(b*.06))continue;
 const tree=[a,y,b,6+rand()*11,Math.floor(rand()*2.36)];
 if(a<108 && abs(b-246)<3)continue;
 trees.push(tree);
 solids.push({name:"Mountain pine",size:tree[3],tree:true,p:V(a,y+2,b),h:V(.2,3,.2)});
 }
 if(trees.length)groups.set(x*10000+z,{x:x+32,z:z+32,trees});
 }
 // Carry the border samples into distant spurs beyond the playable passes.
 for(const [x,z,dx,dz,count] of [[64,1056,1,0,21],[1408,224,0,1,13],[192,224,1,0,21]]){
  for(let i=0;i<count;i++){
   const a=x+64*i*dx,b=z+64*i*dz,rows=[];
   for(let j=0;j<=64;j+=a<192?2:4){
    const u=a+j*dx,v=b+j*dz,y=H(u,v)-.08;
    rows.push(Array.from({length:14},(_,k)=>{
     const t=k/13,offset=k*27;
     return V(u+dz*offset,y*(1-t)+t*(85+23*sin(u*.03+v*.047))+sin(Math.PI*t)*(85+42*cos((u+v)*.033+k*.41)),v+dx*offset*(z===224?-1:1));
    }));
   }
   sheet("Distant spurs",earth,rows,V(a,H(a,b),b),terrainTint,true);
  }
 }
 // A windbreak follows the irregular brow above the valley.
 for(let j=0;j<122;j++){
  const z=279+5.75*j+2.4*cos(j*2.1),x=50+15*sin(j*3.8);
  if(sin(j*.31)>.48 || (z<560&&abs(x-westTrack(z))<4))continue;
  const y=H(x,z),h=7+3*sin(j*1.37);
  B("Forest trunk",x,y+h*.22-.7,z,.39,h*.56+2,.39,timber);
  const style=woodlandStyle(x,z,true);
  const [base,high]=crownBand(style.kind);
  forestCrown("Fir branches",style.kind,V(x,y+h*base,z),h*.24*style.width,h*high*style.height,h*.22*style.width,style.material,style.angle);
  solids.push({name:"Mountain pine",size:h,tree:true,p:V(x,y+2,z),h:V(.2,3,.2)});
 }
 // Break the rim of the old tarn, keeping the jetty and fishing spots clear.
 for(let i=0;i<43;i++){
 const a=i*.12+.06,x=113+23.1*cos(a),z=149+16.8*sin(a);
 if(z<138&&x<119)continue;
 ball(x,.08,z,1.4+.74*cos(i),.83+.42*sin(i),1.24,i%3?paving:slate);
 if(i%4===1)for(let j=-2;j<=2;j++)B("Sedge",x+j*.15,.34,z-.4,.05,.85+.25*cos(j),.06,larch).rotation.z=j*.16;
 }
 const pass=[];for(let z=224;z<=1016;z+=2)pass.push([trailX(z),z]);
 for(const line of [pass,descent,...roads,[[15,246],[trailX(246),246]]])for(let i=1;i<line.length;i++){
 const [x,z]=line[i-1],[a,b]=line[i],l=hypot(a-x,b-z),n=Math.ceil(l*2),rows=[];
 for(let j=0;j<=n;j++)rows.push([-1,-.5,0,.5,1].map(k=>{
 const u=x+(a-x)*j/n+(b-z)*k*1.23/l,v=z+(b-z)*j/n-(a-x)*k*1.23/l;
 return V(u,(v<224||u<64?K.terrain(u,v):marchRenderedHeight(u,v))-.003,v);
 }));
 sheet("Pack road",track,rows,V(x,H(x,z),z),alpineTrackTint,true);
 }
 for(let z=224;z<762;z+=32){
 const rows=[],banks=[[],[]];
 for(let b=z;b<=Math.min(z+32,762);b++){
  const x=channel(b),w=streamWidth(b),y=streamSurface(b);
  rows.push([-1,0,1].map(j=>V(x+j*w,y,b)));
  for(const j of [-1,1]){
   const lip=x+j*w,outer=lip+j*.82;
   banks[(j+1)/2].push([V(lip-j*.17,y-.16,b),V(lip,y+.016,b),
     V(lip+j*.23,Math.max(y+.04,H(lip+j*.23,b)-.04),b),V(outer,H(outer,b)-.16,b)]);
  }
  if(b%5===2 && b!==z && ![561,590,611].some(c=>abs(c-b)<3)){
   const u=x+Math.sign(sin(b))*(w+.32);
   ball(u,H(u,b)-.08,b,.84,.53,.74,scree);
  }
 }
 const origin=V(channel(z),levels(z),z);
 sheet("Mill race",water,rows,origin).data.uvs=rows.flatMap(()=>[0,0,.5,0,1,0]);
 for(const edge of banks)sheet("Shale bank",scree,edge,origin);
 }
 for(const b of [561,590,611,828]){
 const x=b===828?123.5:streamX(b),y=levels(b),w=b===828?13:10;
 for(let i=0;i<w*4;i++)B("Plank",x-w/2+i*.25,y-.12,b,.247,.24,3.2,b===590?stone:wood);
 for(const s of [-1,1]){
 B("Bridge rail",x,y+.88,b+s*1.53,w,.14,.14,wood,true);
 for(let i=0;i<=w;i+=2)B("Peg",x-w/2+i,y+.26,b+s*1.53,.15,1.42,.18,wood);
 }}
 function bench(x,y,z){
 for(const s of [-1,1])B("Leg",x+s*.69,y+.21,z,.14,.44,.38,timber);
 RegisterSeat(B("Bench",x,y+.45,z,1.89,.1,.43,timber,true),V(x,y,z),180,.5);
 }
 function table(x,y,z){
 B("Table",x,y+.74,z,2.08,.12,.88,timber,true);
 for(const s of [-1,1])B("Trestle",x+s*.75,y+.36,z,.17,.76,.71,wood);
 ball(x+.55,y+.89,z,.37,.18,.34,grain);K.Taper(x-.67,y+.82,z,.34);
 }
 function house(x,z,w,d,h,type,i=-1){
 const y=H(x,z),s=w/2,t=d/2,o=i<0?0:homes[i].dx-x;
 const end=building([x,z,s,t]);
 const box=(n,a,b,c,u,v,l,m,r=false)=>B(n,x+a,y+b,z+c,u,v,l,m,r);
 const roof=i%3===1?leather:slate,wall=i%4===1?plaster:i%3===2?wood:stone;
 const sacred=type==="parish"||type==="oratory";
 const rise=w*(sacred?.54:i%3===0?.42:.32);
 box("Foundation",0,-.53,0,w+.19,1,d+.18,stone);
 box("Floorboards",0,-.06,0,w,.12,d,timber);
 box("Back",0,h/2,t,w,h,.26,wall,true);
 for(const j of [-1,1]){
 const len=s-o*j-.79;
 box("Jamb",j*(s-len/2),h/2,-t,len,h,.27,wall,true);
 box("Side",j*s,h/2,0,.26,h,d,wall,true);
 box("Slate roof",j*w*.25,h+rise/2,0,hypot(w*.5,rise)+1.25,.25,d+1.76,roof).rotation.z=-j*Math.atan2(rise,s);
 for(let k=0;k<10;k++)box("Gable",0,h+rise*(k+.5)/10,j*t,w*(1-k/10),rise/10+.012,.28,sacred?stone:wood);
 for(const k of [-1,1])box("Quoin",j*s,h/2,k*t,.33,h+.09,.35,stone);
 for(let k=-t;k<=t;k+=2.3)Beam("Truss",V(x+j*s,y+h-.21,z+k),V(x,y+h+rise-.17,z+k),.17,wood);
 if(!sacred&&len>1.47){
 const a=o+j*(.8+len*.5);
 box("Recess",a,1.61,-t-.15,.94,1.08,.12,iron);
 box("Glazing",a,1.61,-t-.22,.77,.91,.05,(i+j)%3?amber:slate);
 for(const k of [-1,1])box("Shutter",a+k*.59,1.61,-t-.21,.29,1.08,.07,timber);
 box("Mullion",a,1.61,-t-.27,.059,1,.08,wood);
 box("Sill",a,1.04,-t-.28,1.22,.12,.31,paving);
 }}
 box("Lintel",o,(h+2.32)/2,-t,1.62,h-2.32,.32,stone,true);
 if(i>=0)K.door(null,x+o,y,z-t,0,36+i);
 else if(type!=="barn")K.door(type,x,y,z-t,0);
 if(sacred){
 // A recessed west portal, paired lights, and stepped buttresses along the nave.
 for(const j of [-1,1]){
  box("Portal",j*.98,1.16,-t-.19,.34,2.32,.51,paving);
  Beam("Archivolt",V(x+j*1.02,y+2.3,z-t-.2),V(x,y+3.13,z-t-.2),.34,paving);
  box("Chancel light",j*.32,h-.18,-t-.17,.5,1.5,.09,iron);
  box("Chancel glass",j*.32,h-.18,-t-.23,.29,1.26,.05,amber);
  box("String course",j*s,h-.29,0,.48,.24,d+.3,paving);
  for(let k=-t;k<=t;k+=d/4){
   box("Buttress",j*(s+.26),h*.36,k,.62,h*.74,.64,stone);
   box("Weathering",j*(s+.26),h*.74,k,.75,.18,.76,paving).rotation.z=-j*.36;
   if(k<t){
    box("Lancet recess",j*(s+.14),h*.59,k+d/8,.075,2.02,.78,iron);
    box("Lancet glass",j*(s+.2),h*.59,k+d/8,.055,1.73,.51,amber);
    box("Mullion",j*(s+.24),h*.59,k+d/8,.065,1.78,.07,stone);
   }
  }
 }
 box("Ridge cross",0,h+rise+.44,-t,.13,1.43,.14,iron);
 box("Ridge cross",0,h+rise+.67,-t,.83,.13,.14,iron);
 box("Altar",0,.54,t-2,2.62,1.08,1.12,paving,true);
 box("Cloth",0,1.11,t-2,2.77,.07,1.17,linen);
 for(const j of [-1,1]){
 K.Taper(x+j,y+1.15,z+t-2,.39);
 for(let k=-t+2;k<t;k+=3.2){
 box("Pier",j*(s-.33),h*.46,k,.47,h*.92,.52,stone,true);
 box("Lancet",j*(s-.15),3.1,k+1,.055,1.8,.44,amber);
 box("Fresco",j*(s-.16),1.81,k+1.45,.06,1.85,1.52,plaster);
 ball(x+j*(s-.21),y+2.25,z+k+1.45,.08,.51,.52,grain);
 ball(x+j*(s-.24),y+1.63,z+k+1.45,.09,1.06,.61,j>0?madder:blue);
 }}
 box("Cross",0,2.81,t-.23,.16,2.68,.16,wood);box("Cross",0,3.38,t-.23,1.6,.16,.14,wood);
 end();return;
 }
 if(type==="barn"){
 for(const j of [-1,1])for(let k=0;k<3;k++)box("Manger",j*(s-.81),.42,k*1.6-1.6,1.3,.84,1.12,grain,true);
 end();return;
 }
 K.fireplace(x,y,z+t-.46,0,h+rise+1,true);
 if(i>=0){
 const a=homes[i];
 box("Bed",1-s,.32,t-1.55,1.22,.62,2.14,timber,true);
 box("Tick",1-s,.65,t-1.55,1.16,.11,2.1,linen);
 box("Pillow",1-s,.75,t-.79,.93,.18,.36,linen);
 const sign=o>0?-1:1;
 box("Workboard",sign*(s-.64),.76,1.23-t,.86,.14,1.42,wood,true);
 for(let k=0;k<4;k++)ball(x+sign*(s-.6),y+.93,z+.8-t+k*.27,.25,.2,.23,[grain,slate,madder,linen][(k+i)%4]);
 const cloth=[madder,linen,larch,blue,leather][i%5];
 for(let k=0;k<3;k++)box("Woven bands",1-s,.729,t-2.27+k*.14,1.2,.024,.055,cloth);
 if(i%2===0){
 box("Bed canopy",1-s,2.19,t-1.48,1.42,.15,2.5,wood);
 for(const j of [-1,1])box("Bedpost",1-s+j*.63,1.1,t-2.61,.079,2.21,.079,timber);
 box("Bed curtain",1.61-s,1.4,t-.62,.06,1.46,.72,cloth);
 }
 for(const k of [-1,1])box("Board leg",sign*(s-.64),.36,1.23-t+k*.49,.5,.72,.12,timber);
 if(["ledger","psalter"].includes(a.item)){
 for(let j=0;j<8;j++)box("Binding",s-.32,1.28,-.5+j*.13,.36,.49+.08*cos(j),.117,[madder,leather,blue][j%3]);
 box("Book rest",s-.33,1,0,.47,.13,1.54,wood);
 }else if(["axe","hoe","rake","staff"].includes(a.item)){
 for(let j=0;j<3;j++){
 box("Haft",s-.24,.83,-1.81+j*.37,.072,1.66,.075,wood);
 if(a.item!=="staff")box("Iron",s-.31,1.47,-1.81+j*.37,.28,.22,.11,iron);
 }
 }else{
 for(let j=0;j<6;j++)box("Drying rack",s-.28,2.28,-.87+j*.31,.13,.55+.19*sin(j),.18,j%2?larch:pine).rotation.x=.22;
 }
 box("Rack",s-.33,1.72,0,.47,.13,2,wood);
 for(let k=0;k<5;k++)ball(x+s-.34,y+1.91,z-.7+.33*k,.28,.31,.26,i%3?grain:linen);
 K.Taper(x+sign*(s-.54),y+.84,z+1.66-t,.36);
 for(let k=0;k<6;k++)box("Billet",s-.31,.14+.19*(k>>1),-t-.39-(k%2)*.23,.78,.17,.19,timber);
 if(i%3!==1){
 box("Hay gallery",0,h-.32,-t-.69,w+.25,.19,1.48,timber);
 for(let q=-s;q<=s;q+=.43)box("Baluster",q,h+.08,-t-1.36,.085,.94,.09,timber);
 box("Rail",0,h+.55,-t-1.36,w+.26,.1,.11,timber);
 box("Wool",o,h+.08,-t-1.43,1.2,.93,.05,i%2?madder:linen);
 }
 }else{
 table(x-s+1.65,y,z+.69);bench(x-s+1.65,y,z+1.66);
 if(type==="hall"){
 for(const j of [-1,1]){
 box("Banner",j*(s-.23),3,0,.07,3.42,1.81,madder);
 box("Saltire",j*(s-.31),3,0,.07,1.09,1.09,grain).rotation.x=.785;
 box("Hammerbeam",j*(s-.4),4.3,1,.23,2.22,.25,wood).rotation.z=j*.72;
 }
 for(let k=-3;k<=3;k+=2)box("Truss",0,4.77,k,w,.24,.24,timber);
 }
 if(type==="kitchen"||type==="pines"||type==="bakehouse"){
 for(let k=0;k<6;k++){
 const u=z+1.68-k*.56;
 B("Hook",x+s-.49,y+2.43,u,.04,.75,.04,iron);
 ball(x+s-.49,y+2.03,u,.32,.55,.29,k%2?leather:larch);
 }
 }
 if(w>=9){table(x+s-1.78,y,z-1.26);bench(x+s-1.78,y,z-.25)}
 }
 end();
 }
 huts.forEach(([x,z,w,d],i)=>house(x,z,w,d,3.1+.31*(i%4),"home",i));
 house(100,574,9,10,3.45,"pines");
 house(101,622,7.4,12,5.45,"parish");
 house(121,576,7,7,3.4,"bakehouse");
 house(149,585,7,6,3.31,"smithy");
 house(171,569,7,9,4,"barn");
 house(91,629,5,5,3,"vest");
 house(143,822,11,9,5,"hall");
 house(154,822,7,7,3.6,"kitchen");
 house(131,843,6,8,4,"oratory");
 house(174,841,7,8,4,"barn");
 house(957,778,9,8,3.8,"refuge");
 house(226,400,8,8,4,"barn");
 // Open arcade and inn terrace
 for(let i=0;i<3;i++){
 const x=97+i*2.95;
 B("Canopy",x,70.93,566,3,.19,3.8,leather).rotation.x=-.19;
 B("Post",x-1.26,69.35,564.5,.17,2.7,.17,wood,true);
 }
 table(97,68,566);bench(97,68,565);
 const stall=(x,y,z,sku,cost,idx)=>{
 B("Counter",x,y+.74,z,2.46,.16,.92,timber,true);
 for(const j of [-1,1])B("Support",x+j*.89,y+.35,z,.15,.72,.74,wood);
 for(let j=0;j<5;j++){
 const item=ball(x-.78+j*.39,y+.95,z,.35,.25,.31,sku==="cheese"?grain:sku==="ale"?leather:track);
 K.SaleObject(item,sku,sku,cost,idx+j);
 }};
 stall(103,68,576,"ale",3,80);stall(123,68,576,"bread",2,80);
 stall(119,71,594,"cheese",3,80);
 for(const j of [-1,1]){
 B("Market post",119+j*1.3,72.22,594,.1,2.44,.1,wood,true);
 B("Market roof",119+j*.78,73.39,594,1.79,.12,2.66,j===1?madder:linen).rotation.z=-j*.22;
 }
 for(let j=0;j<14;j++){
 const a=j*Math.PI/7;
 B("Fountain",117+1.41*cos(a),71.4,599+1.41*sin(a),.34,.78,.66,paving,true).rotation.y=-a;
 }
 ball(117,71.57,599,2.66,.16,2.66,water);B("Spout",117,72,599,.52,2,.52,stone,true);
 for(const [x,z] of [[145,582],[126,576]]){
 const y=H(x,z);ball(x,y+.81,z,2.4,2.31,2.34,stone);
 B("Oven",x,y+.46,z-.93,1.15,.84,.55,iron,true);
 B("Coals",x,y+.27,z-1.23,.88,.18,.12,amber);
 }
 B("Anvil",150.8,71.78,584,1.04,.21,.52,iron,true);
 B("Stump",150.8,71.35,584,.69,.7,.56,wood);
 for(const [x,z] of [[87,581],[118,605],[155,581],[93,604]])for(let i=0;i<12;i++){
 const a=x+i*.74;
 B("Retaining stone",a,H(a,z)+.3,z,.73,.7,.44,paving,true);
 for(let j=0;j<3;j++)ball(a,H(a,z+j*.6+1)+.12,z+j*.6+1,.56,.36,.52,j%2?pine:larch);
 }
 for(let k=0;k<4;k++){
 const x=116.7+Math.cos(k*Math.PI/2)*1.15,z=567+Math.sin(k*Math.PI/2)*1.15;
 B("Fountain rim",x,68.34,z,k%2?2.6:.31,.66,k%2?.31:2.6,paving,true);
 }
 B("Basin",116.7,68.51,567,2.05,.09,2.05,water);
 B("Spout",116.7,68.93,567,.47,1.87,.47,stone,true);
 for(let k=0;k<8;k++){
 B("Lane tread",89,68+3*(k+.5)/8-.055,580.5+k,2.34,.11,1.02,paving);
 B("Lane tread",142,71+3*(k+.5)/8-.055,601.5+k,1.92,.11,1.02,paving);
 }
 for(const [a,b,y] of undercrofts){
 const close=building([a,b+4,2,4]);
 for(const sign of [-1,1]){
 B("Vault side",a+sign*1.93,y-1.07,b+4,.29,3.33,8.2,stone,true);
 B("Vault spring",a+sign*1.6,y-.55,b+6,.52,.56,4,paving).rotation.z=sign*.64;
 B("Stair curb",a+sign*1.47,y-.94,b+2,.82,3.04,4,stone,true);
 for(let j=0;j<3;j++){
 const u=a+sign*1.19,v=b+4.78+j*1.08;
 B("Cask",u,y-2.12,v,.77,.96,.78,wood,true);
 for(const h of [-2.4,-1.8])B("Hoop",u,h+y,v,.8,.074,.8,iron);
 }}
 B("Vault back",a,y-1.08,b+7.94,4,3.24,.26,stone,true);
 B("Cellar ceiling",a,y+.04,b+6,4.1,.28,4,stone,true);
 B("Cellar floor",a,y-2.69,b+6,4,.18,4,paving);
 for(let j=0;j<16;j++)B("Stone step",a,y-.1625*(j+1),b+.125+.25*j,2.24,.17,.251,paving);
 K.Taper(a-1.19,y-1.64,b+5.86,.35);
 close();
 }
 // Steps and galleries are sampled by the same height function as feet.
 for(const [x,z,n,h,e] of stairs){
 const y=levels(z),steps=Math.ceil(h/.17);
 for(let j=0;j<steps;j++)B("Oak stair",x,y+h*(j+.5)/steps-.09,z+n*(j+.5)/steps,2.1,.18,n/steps+.012,x===107?paving:wood);
 B("Landing",x,y+h-.09,(z+n+e)/2,2.1,.18,e-z-n,wood);
 for(const s of [-1,1]){
 Beam("Handrail",V(x+s,y+.86,z),V(x+s,y+h+.86,z+n),.094,wood);
 for(let j=1;j<n;j+=2)B("Stair brace",x+s,y+h*j/n/2+.36,z+j,.13,h*j/n+.96,.14,timber,true);
 }}
 // Side sleeping gallery over the vaulted inn store.
 B("Gallery roof",94,73.5,574,2.64,.22,6.6,slate);
 for(const s of [-1,1])B("Sleeping alcove",94+s,72.25,574,.15,2.5,6,wood,true);
 B("Guest bed",94,71.32,574.23,1.26,.64,1.83,wood,true);B("Quilt",94,71.66,574.23,1.27,.13,1.8,madder);
 // Tie the stair tower into the nave and seat the bell frame on the landing.
 B("Vestry return",105.19,76.5,618,1.42,5.24,4.15,stone,true);
 B("Vestry slate",105.19,79.24,618,1.75,.21,4.68,slate);
 B("Tower plinth",107,73.86,618,3.47,.74,4.56,paving);
 for(const y of [79.5,84.38,87.84]){
  for(const j of [-1,1])B("Bell course",107+j*1.36,y,618,.63,.23,4.57,paving);
  B("Bell course",107,y,620.1,3.28,.23,.41,paving);
 }
 B("Bell floor",107,84.63,619.4,2.4,.24,1.21,timber);
 for(const j of [-1,1]){
  B("Bell frame",107+j*.96,86.22,618,.18,3.02,.23,timber);
  Beam("Knee brace",V(107+j*.96,86.87,618),V(107+j*.4,87.63,618),.14,timber);
 }
 B("Headstock",107,87.68,618,2.43,.19,.24,wood);
 // Bell chamber and stair opening
 for(const s of [-1,1]){
 B("Belfry",107+s*1.33,80,618,.47,12,4.25,stone,true);
 B("Belfry post",107+s*1.33,87,616.28,.47,3.2,.41,stone);
 B("Belfry post",107+s*1.33,87,619.8,.47,3.2,.41,stone);
 }
 B("Belfry back",107,81,620,2.86,14,.33,stone,true);
 B("Belfry breast",107,79,616,2.8,9,.21,stone);
 B("Lintel",107,88,618,3.5,.55,4.57,stone);
 Pyramid("Spire",107,88,618,4.61,8.7,slate);
 const frame=Joint(null,"Bell axle",V(107,87.62,618)),rope=Joint(null,"Bell pull",V(107.67,85.51,618));
 for(let j=0;j<9;j++)Oval("Bell",frame,V(0,-.39-j*.12,0),V(.66+j*j*.016,.39,.66+j*j*.016),grain);
 Block("Bell rope",V(),V(.052,2.45,.052),wood,false,rope);K.bells.set(2,{frame,rope});
 for(let j=0;j<9;j++){
 const a=j*Math.PI/8;
 B("Apse",101+3.4*cos(a),76.21,628+3.4*sin(a),.38,4.64,1.49,stone).rotation.y=-a;
 }
 sheet("Apse slate",slate,Array.from({length:13},(_,i)=>{
   const a=i*Math.PI/12;
   return [V(101+3.91*cos(a),78.42,628+3.91*sin(a)),V(101+.06*cos(a),81.42,628+.06*sin(a))];
 }),V(101,78,628));
 for(let j=0;j<11;j++)B("Grave",116+(j%4)*1.55,74.38,617+2.24*Math.floor(j/4),.51,.83,.23,paving).rotation.z=.13*sin(j);
 B("Cross",107,97,618,.12,1.62,.14,iron);B("Cross",107,97.27,618,.84,.12,.13,iron);
 // Falkenstein: split gate and a tall square donjon across the cleft.
 const wall=(a,b,c,d,h)=>{
 const n=Math.ceil(hypot(c-a,d-b)/.8);
 for(let i=0;i<n;i++){
 const x=a+(c-a)*i/n,z=b+(d-b)*i/n;
 const bottom=min(118.55,H(x-.55,z),H(x+.55,z),H(x,z))-.6;
 B("Curtain",x,(119+h+bottom)/2,z,1,119+h-bottom,1,stone,true);
 if(i%2===0)B("Merlon",x,119+h+.48,z,.88,1,.94,paving,true);
 }};
 for(const v of [[128,816,154,811,5],[154,811,170,817,4],[170,817,180,837,5],[180,837,165,852,6],[165,852,115,852,6],[128,816,128,825,7],[128,831,129,835,7]])wall(...v);
 for(const j of [-1,1]){
  B("Porter lodge",130,120,828+j*3.25,4,10,2.31,stone,true);
  B("Porter slit",127.96,123.31,828+j*3.25,.1,1.1,.25,iron);
  B("Gate voussoir",127.87,121.99,828+j*1.76,.63,1.39,.62,paving).rotation.x=j*.79;
  B("Ravine pier",123.5+j*4.14,112.2,828,1.35,13.14,3.61,stone);
  B("Stringer",123.5,118.53,828+j*1.27,13.54,.53,.32,timber);
  for(const k of [-1,1])Beam("Bridge strut",V(123.5+j*4.14,114.2,828+k*1.2),V(123.5,118.54,828+k*1.2),.35,wood);
 }
 for(const [x,z] of [[154,811],[180,837],[165,852],[108.5,852]]){
  const base=min(H(x,z),119)-2;
  B("Guard tower",x,(base+127)/2,z,4.2,127-base,4.2,stone,true);
  B("Tower course",x,126.78,z,4.62,.47,4.62,paving);
  for(const j of [-1,1]){
   B("Arrow slit",x+j*2.11,125.28,z,.08,1.24,.26,iron);
   B("Arrow slit",x,125.28,z+j*2.11,.26,1.24,.08,iron);
  }
  Pyramid("Watch roof",x,127,z,5.22,4.05,slate);
 }
 B("Gatehouse",130,124,828,4.41,3.6,5.65,paving,true);
 Pyramid("Gate roof",130,125.8,828,7,3.25,leather);
 B("Wall walk",137,124.91,850,44,.18,2,wood);
 for(let x=115;x<160;x+=3)B("Corbel",x,122,850.85,.42,6,.45,timber,true);
 for(const j of [-1,1]){
  B("Walk roof",134,128.06,850+j*.76,28,.21,1.83,slate).rotation.x=j*.45;
  B("Wall plate",134,127.6,850+j*1.23,27.4,.22,.23,timber);
  for(let x=121;x<=148;x+=3){
   B("Arcade post",x,126.26,850+j*1.23,.18,2.64,.18,wood);
   Beam("Brace",V(x,126.86,850+j*1.23),V(x+.71,127.62,850+j*1.23),.13,wood);
  }
 }
 for(let i=0;i<4;i++){
 const a=i*Math.PI/2;
 B("Cistern",139+cos(a),119.51,831+sin(a),i%2?2:.32,1,i%2?.32:2,paving,true);
 }
 for(const j of [-1,1]){
 B("Donjon",101+j*4.53,126.65,841,.79,15.3,10.2,stone,true);
 B("Tower corner",101+j*4.21,127.8,836,.97,17.6,.94,paving,true);
 B("Donjon jamb",101+j*2.8,126.31,836,3.1,14.6,.68,stone,true);
 for(let i=0;i<4;i++)B("Slit",101+j*2.6,121+i*3.45,835.62,.31,1.36,.09,iron);
 }
 B("Spine",101,126.7,846,9.9,15.4,.81,stone,true);
 B("Lookout",101,131.88,841.5,9,.24,9,timber);
 for(const j of [-1,1]){
  B("Parapet",101+j*4.53,134.89,841,.83,1.27,10.32,stone);
  B("Keep course",101,135.42,841+j*5,10.34,.35,.94,paving);
  B("Keep course",101+j*4.69,135.42,841,.94,.35,10.25,paving);
  B("Front merlon",101+j*2.84,134.42,836,3.29,1.81,.72,stone);
  B("Watch opening",101+j*.97,134.45,836,.25,1.77,.69,paving);
 }
 B("Keep lintel",101,135.11,836,2.84,.43,.8,stone);
 wall(105,845,108.5,852,5);
 B("Pass arch",112.63,123.83,852,5.5,2.27,1.36,stone,true);
 for(const j of [-1,1])B("Arch spring",112+j*1.82,122.71,852,.96,1.35,1.42,paving).rotation.z=j*.8;
 Pyramid("Keep roof",101,135.5,841,11,7.9,slate);
 for(let x=97;x<106;x+=1.38)B("Battlement",x,134.74,846,.94,1.45,.68,paving);
 bench(104,132,843);
 for(const [x,z] of [[89,609],[151,564],[93,137],[120,133],[497,626],[976,780],[738,534],[208,410]])bench(x,x<165&&z<224?0:H(x,z),z);
 for(let j=0;j<23;j++){
 const x=181+j*1.8,z=399+sin(j*.53);
 B("Fence",x,H(x,z)+.46,z,.1,.94,.14,wood);
 if(j%2===0){B("Orchard trunk",x,H(x,z)+1,z,.28,2.7,.32,wood);ball(x,H(x,z)+2.72,z,3,3,3,larch)}
 }
 for(const [x,z] of [[956,756],[795,601],[119,895],[82,462]]){
 const y=H(x,z);B("Wayside shrine",x,y+1.1,z,1.48,2.34,.82,stone,true);
 Pyramid("Roof",x,y+2.23,z,2,1.16,wood);B("Cross",x,y+1.31,z-.43,.09,.94,.07,iron);B("Cross",x,y+1.47,z-.43,.58,.08,.07,iron);
 }
}
