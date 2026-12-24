export const landings=[-342,-140,290,789];
import {V,Block,Beam,Oval,Surface,Pyramid,ownBuildingPart} from "./render.js";
import {trailX,streamX,channel} from "./alp.js";
import {pathDistance} from "./woodmap.js";
const {sin,cos,hypot,abs}=Math;
export {channel};
const piece=(n,x,y,z,w,h,d,m,solid=false)=>Block(n,V(x,y,z),V(w,h,d),m,solid);
const fruit=(x,y,z,w,h,d,m)=>Oval("Produce",null,V(x,y,z),V(w,h,d),m);
const old=Surface("Silvered oak",[92,77,61],1),tile=Surface("Split shingles",[105,78,61],1),
 ash=Surface("Dressed stone",[139,125,102],2),blue=Surface("Woad",[49,67,77],2),
 clay=Surface("Fired clay",[137,73,46],2),moss=Surface("Lichen",[73,77,49],2),
 husk=Surface("Dry hay",[158,124,64],2),pink=Surface("Faded cinnabar",[128,70,54],2);
const facades={
 "-6.4/6":"scribe", "6.5/7":"wine", "-6.4/13":"scribe", "6.5/14":"inn",
 "6.5/21":"bread","-6.4/27":"fruit","-6.4/34":"cheese","-6.4/41":"cloth",
 "6.5/42":"sewing","-6.4/48":"horse","6.5/49":"mill","14/31":"bake",
 "-14/13":"parcel","-14/25":"weave","-24.5/14":"reed","-24.5/25":"wool",
 "-14.07/46.29":"vine","-20.41/46.44":"wood"
};
export function frontage(x,z,s,h,v,K){
 const {timber,stone,linen,iron,madder,sage,grain,leather}=K;
 const trade=facades[x+"/"+z],tone=[blue,sage,old,leather,pink][(v+(s>0?2:0))%5];
 const b=(name,u,y,t,w,a,d,m)=>piece(name,x+s*u,y,z+t,w,a,d,m);
 const line=(u,y,t,U,Y,T,d,m)=>Beam("Bracket",V(x+s*u,y,z+t),V(x+s*U,Y,z+T),d,m);
 const covered=["inn","scribe","bake","wine","weave"].includes(trade);
 const gallery=["sewing","horse","vine","wool"].includes(trade);
 b("Eaves channel",2.72,h-.07,0,.19,.14,6.18,old);
 const drain=v%2?2.53:-2.57;
 line(2.73,h-.11,drain,3.07,h-.28,drain,.114,old);
 b("Drain stone",2.69,.038,drain,.67,.077,.39,ash);
 b("Runoff",2.77,.078,drain,.52,.012,.14,leather);
 for(let j=0;j<6;j++){
  const u=.49+.41*(j%3),t=(v%2?-1:1)*(1.68+.39*(j>>1));
  b("Mended shingle",u,h+2.2*(1-u/2.7)+.135,t,.55,.039,.365,j%3?tile:old).rotation.z=-s*.684;
 }
 for(let j=0;j<5;j++){
  const t=1.48+.24*j;
  b("Moss joint",2.377,.05+.034*sin(j+x),t,.055,.097+.065*cos(j*2),.23,moss);
  b("Stone repair",2.381,.25+.28*j,2.52-.05*(j%2),.056,.238,.29+.14*(j%2),j%2?stone:ash);
 }
 b("Window sill",2.58,2.405,0,.42,.104,1.04,ash);
 for(const j of [-1,1]){
  const swing=trade==="wood"&&j<0?.81:.12;
  b("Board shutter",2.57+swing*.15,2.9,j*.63,.09,.9,.41,tone).rotation.y=j*s*swing;
  if(swing<.5)for(const y of [2.62,3.18])b("Strap",2.626,y,j*.63,.029,.047,.37,iron);
  if(gallery||covered)line(2.43,2.25,j*.79-.54,3.02,2.54,j*.79-.54,.093,timber);
 }
 if(covered)b("Porch roof",2.88,2.59,-.59,1.16,.11,2.03,tile).rotation.z=-s*.21;
 if(gallery){
  b("Gallery",2.79,2.53,-.54,.89,.14,1.96,old);
  for(let j=0;j<7;j++)b("Spindle",3.18,2.9,-1.43+.295*j,.061,.69,.056,timber);
  b("Rail",3.18,3.24,-.54,.09,.08,1.93,old);
  b("Drying linen",3.24,2.92,-.99,.035,.74,.63,linen);
  for(let i=0;i<2;i++)b("Selvedge",3.264,2.61+i*.06,-.99,.014,.031,.63,tone);
 }
 // The upper window seat and the dresser stay on opposite sides of the stair.
 b("Tufted cushion",1.88,2.723,.98,.48,.12,.58,tone);
 b("Cushion seam",1.63,2.72,.98,.024,.024,.55,linen);
 for(let j=0;j<3;j++)b("Ceiling beam",0,h-.23,-1.8+j*1.8,4.51,.22,.14,timber);
 const rack=(a)=>b("Shelf",-2.035,a,.54,.32,.082,1.95,old);
 rack(3.32);
 if(["scribe","parcel","mill"].includes(trade)){
  for(let j=0;j<8;j++){
   b("Folio",-2,3.51,.13*j,.23,.31,.106,j%2?leather:madder);
   b("Gilt fillet",-1.876,3.44,.13*j,.02,.022,.099,grain);
  }
 }else if(["sewing","cloth","weave","wool"].includes(trade)){
  for(let j=0;j<11;j++)b("Warp",-2.035,2.93,.06+j*.076,.036,.68,.044,j%3?linen:tone);
  for(const y of [2.6,2.85])b("Loom rod",-2,y,.47,.099,.076,1.19,timber);
 }else if(["wine","vine","inn"].includes(trade)){
  for(let j=0;j<5;j++){
   b("Flask",-2,3.52,j*.29,.16,.32,.17,j%2?clay:sage);
   b("Neck",-2,3.73,j*.29,.076,.12,.08,j%2?clay:sage);
  }
 }else{
  for(let j=0;j<4;j++)fruit(x-s*2,3.49,z+.32*j,.28,.24,.28,trade==="fruit"?madder:trade==="cheese"?grain:husk);
  for(let j=0;j<6;j++)b("Dry herbs",-2,3.09,.18*j,.08,.4+.09*sin(j),.105,j%2?sage:moss).rotation.x=.21;
 }
 if(trade==="bake"||trade==="inn"){
  for(let j=0;j<5;j++){
   b("Peg",.45+j*.27,1.86,2.46,.052,.044,.26,old);
   b("Utensil",.45+j*.27,1.72,2.33,.044,.28,.045,iron);
  }
 }
}

// The old seven burials remain where they were. Extend the consecrated
// ground from the church's eastern aisle, leaving the eastern wood's
// established trees, riverbank, bench and paths in place.
const oldGraves=Array.from({length:7},(_,i)=>[7.4+1.41*(i%3),86+1.74*Math.floor(i/3)+.31*cos(i)]);
const addedGraves=[
 [8.88,89.84,"earth"],[10.32,89.91,"cross"],[11.82,89.92,"stone"],
 [7.48,93.08,"stone"],[8.97,93.2,"earth"],[10.47,93.11,"cross"],[12,93.22,"slab"],
 [7.54,95.34,"cross"],[9.02,95.45,"stone"],[10.54,95.37,"slab"],[12.04,95.48,"earth"],
];
export const churchyardPaths=[
 [[13.20,80.25],[14.50,81.10],[14.50,83.05],[13.65,84.70],[13.65,97.80]],
 [[4.05,91.80],[13.65,91.80]]
];
// Used only for grass emission; ground, resource locations and tree
// generation are unchanged. The meadow's random stream is preserved.
export function churchyardClearing(x,z){
 if(x<3||x>16||z<79||z>99)return false;
 for(const [gx,gz] of [...oldGraves,...addedGraves])
  if(abs(x-gx)<.45&&abs(z-gz)<.79)return true;
 for(const route of churchyardPaths)for(let i=1;i<route.length;i++){
  const [a,b]=route[i-1],[c,d]=route[i];
  const dx=c-a,dz=d-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
  if(hypot(x-a-t*dx,z-b-t*dz)<.73)return true;
 }
 return false;
}

function churchyard(K){
 const {stone,timber,terrain:H,sage,spruce,sheet}=K;
 const b=piece;
 const weathered=Surface("Weathered grave stone",[104,100,83],2),turf=Surface("Settled earth",[89,87,62],2),
 gravel=Surface("Churchyard gravel",[139,124,96],2),dark=Surface("Incised stone",[72,67,54],-1);
 gravel.WorldScale=.24;
 // Ribbon conforms to the real terrain and includes broad, level gateways.
 for(let j=0;j<churchyardPaths.length;j++){
  const walk=churchyardPaths[j],rows=[];
  for(let i=0;i<walk.length;i++){
   const [x,z]=walk[i],[a,c]=walk[Math.max(0,i-1)],[u,v]=walk[Math.min(walk.length-1,i+1)];
   const l=hypot(u-a,v-c)||1;
   const width=.63+(i%2)*.045;
   rows.push([-1,0,1].map(k=>{
    const X=x+k*width*(v-c)/l,Z=z-k*width*(u-a)/l;
    return V(X,H(X,Z)+.015+(j===1?.003:0),Z);
   }));
  }
  sheet("Churchyard footpath",gravel,rows,rows[0][1]);
 }
 for(let i=0;i<oldGraves.length;i++){
  const [x,z]=oldGraves[i];
  b("Unmarked grave",x,.027,z,.78,.085,1.39,stone).rotation.y=.045*i;
  b("Headstone",x,.23,z+.56,.42,.51+.18*sin(i),.15,ash,true).rotation.z=.082*cos(i);
 }
 const cross=(x,y,z,h,t,material)=>{
  b("Grave cross upright",x,y+h/2,z,t,h,t,material,true);
  b("Grave cross arms",x,y+h*.72,z,h*.55,t,t,material);
 };
 for(let i=0;i<addedGraves.length;i++){
  const [x,z,kind]=addedGraves[i],y=H(x,z),head=z+.57;
  if(kind==="slab"){
   b("Medieval grave slab",x,y+.045,z,.75,.13,1.36,weathered);
   b("Slab incised cross long",x,y+.117,z,.035,.008,.64,dark);
   b("Slab incised cross arms",x,y+.119,z+.21,.28,.008,.035,dark);
  }else{
   Oval("Settled grave mound",null,V(x,y+.028,z),V(.78,.19,1.43),turf);
   if(kind==="cross"){
    b("Cross footing",x,y+.062,head,.32,.125,.24,weathered);
    cross(x,y+.117,head,.61+.045*sin(i),.082,i%2?timber:weathered);
   }else if(kind==="stone"){
    const h=.44+.12*(1+sin(i*.94));
    b("Worn grave marker",x,y+h*.46,head,.40,h*.92,.12,weathered,true);
    b("Weathered crown",x,y+h*.87,head,.30,.13,.13,ash).rotation.z=.11*cos(i);
    b("Marker incised vertical",x,y+h*.49,head-.064,.019,.20,.012,dark);
    b("Marker incised crossarm",x,y+h*.56,head-.065,.13,.019,.012,dark);
   }else{
    // Older earth burials need not all have durable memorials.
    b("Small grave footstone",x,y+.12,head,.24,.26,.18,ash,true);
   }
  }
  // Sparse grass/lichen at the edges, with no enclosing uniform floral beds.
  if(i%3===1)for(let k=0;k<3;k++)
   Oval("Grave lichen",null,V(x+(.29+.03*sin(k))*cos(k*2),y+.045,z-.42+k*.11),V(.17,.08,.14),k%2?moss:sage);
 }
 // Low masonry follows the terrain. The church's existing east wall is
 // the west boundary up to the chancel; three actual openings lead away.
 const walls=[
  [[5.02,84.70],[12.70,84.70]],[[14.60,84.70],[15.02,84.70]],
  [[15.02,84.70],[15.02,97.25]],
  [[5.02,97.25],[12.70,97.25]],[[14.60,97.25],[15.02,97.25]],
  [[5.02,90.22],[5.02,90.85]],[[5.02,92.75],[5.02,97.25]]
 ];
 for(let j=0;j<walls.length;j++){
  const [[x,z],[u,v]]=walls[j],dx=u-x,dz=v-z,len=hypot(dx,dz),station=t=>[x+dx*t,z+dz*t],across=abs(dx)>abs(dz);
  const n=Math.max(1,Math.ceil(len/.72)),d=len/n;
  for(let k=0;k<n;k++){
   const [X,Z]=station((k+.5)/n),y=H(X,Z),height=.57+.045*sin(j*3+k*1.83);
   b("Churchyard wall",X,y+height*.5,Z,across?d+.012:.43,height,across?.43:d+.012,stone,true);
   b("Wall coping",X,y+height+.045,Z,across?d+.012:.53,.115,across?.53:d+.012,k%3?ash:weathered).rotation.y=.035*sin(k+j);
   if(k%5===1&&len>2)b("Wall lichen",X+(across?0:.22),y+.31,Z+(across?.22:0),across?.15:.023,.096,across?.023:.18,moss);
  }
 }
 const posts=[[12.70,84.70],[14.60,84.70],[12.70,97.25],[14.60,97.25],[5.02,90.85],[5.02,92.75]];
 for(const [x,z] of posts){
  const y=H(x,z);
  b("Churchyard gate pier",x,y+.40,z,.43,.80,.43,stone,true);
  b("Gate pier cap",x,y+.83,z,.54,.13,.54,ash);
 }
 // A single unadorned communal cross, rather than modern monuments or
 // anachronistic inscriptions, stands at the far end of the old burial yard.
 b("Churchyard cross plinth",10.55,H(10.55,96.63)+.105,96.63,.66,.21,.56,weathered,true);
 cross(10.55,H(10.55,96.63)+.21,96.63,1.02,.135,ash);
}

export function commons(K){
 const {timber,stone,linen,iron,madder,sage,grain,leather,spruce,paving,roof,earth,sheet,terrain:H,RegisterSeat,RiverCenter,riverWidth,waterLevel}=K;
 const b=piece;
 const beam=(a,c,w,m)=>Beam("Joinery",V(...a),V(...c),w,m);
 const sit=(x,z,angle)=>{
  const y=H(x,z);
  for(const j of [-1,1])b("Stool feet",x+j*.62,y+.21,z,.18,.43,.39,old);
  RegisterSeat(b("Rest",x,y+.44,z,1.76,.1,.42,timber,true),V(x,y,z),angle,.49);
 };
 sit(14.45,38,0);sit(-111,32,180);sit(111,182,180);
 for(let i=0;i<61;i++){
  const z=1+i*.88,x=(i%2?1:-1)*(3.5-.17*sin(i));
  b("Curb patch",x,.008,z,.23+.085*sin(i*2),.024,.29+.11*cos(i),i%4?paving:moss).rotation.y=.21*sin(i);
 }
 // A winding drum, five turns of rope, and a stave bucket.
 b("Windlass",7,1.76,30,1.92,.2,.22,old);
 for(let j=0;j<5;j++)b("Hemp",6.86+j*.062,1.76,30,.046,.238,.25,husk);
 b("Line",7,1.43,29.89,.032,.65,.032,husk);
 for(let j=0;j<9;j++)b("Stave",7+.17*cos(j*.698),1.135,29.89+.17*sin(j*.698),.044,.36,.123,old).rotation.y=-j*.698;
 for(const z of [26.3,35.7]){
  beam([4.77,2.19,z],[8.43,2.19,z],.039,leather);
  for(let i=0;i<5;i++)b("Tied scales",5.02+i*.042,1.94,z,.026,.47,.026,husk).rotation.z=.14*(i-2);
  fruit(5.1,1.7,z,.45,.087,.38,iron);
 }
 for(let i=0;i<3;i++){
  const z=11.8+i*3.6;
  for(const j of [-1,1])beam([16.67,3.25,z+j*1.46],[16.67,2.78,z],.047,leather);
  ownBuildingPart(b("Tack rail",16.67,2.78,z,.13,.097,1.64,old),"Stable",true);
  ownBuildingPart(b("Saddlecloth",16.58,2.26,z,.066,1.09,1.19,[madder,blue,sage][i]),"Stable",true);
  ownBuildingPart(b("Hem",16.54,1.82,z,.03,.076,1.2,husk),"Stable",true);
 }
 for(let j=0;j<4;j++){
  const x=49+j*.43;
  beam([x,1.88,24.82],[x+.47,.11,24.82],.056,old);
  b("Oar blade",x+.41,.37,24.82,.185,.6,.052,timber).rotation.z=.26;
 }
 b("Oar rack",49.9,1.45,24.9,2.2,.113,.14,timber);
 for(const x of [48.82,50.95])b("Boat post",x,.79,24.9,.11,1.6,.14,old,true);
 // The altar wall has a painted arcade, leaving the central cross exposed.
 for(const j of [-1,1]){
  for(let i=0;i<3;i++){
   const x=j*(1.51+i*1.07),m=[pink,blue,sage][i];
   ownBuildingPart(b("Limewash",x,3.26,89.71,1.01,3.61,.045,ash),"Church",true);
   ownBuildingPart(b("Painted hem",x,1.64,89.663,.93,.18,.021,pink),"Church",true);
   ownBuildingPart(fruit(x,4.07,89.655,.72,.77,.041,husk),"Church",true);
   ownBuildingPart(fruit(x,4.03,89.611,.39,.49,.049,clay),"Church",true);
   for(let k=0;k<6;k++)ownBuildingPart(b("Mantle",x,2.15+k*.29,89.61,.81-k*.066,.31,.034,m),"Church",true);
   ownBuildingPart(b("Tablet",x+j*.13,3.14,89.572,.29,.46,.032,linen),"Church",true).rotation.z=j*.19;
  }
  for(let i=0;i<5;i++){
   const z=74.2+3.39*i;
   for(const y of [.33,4.61,5.07])ownBuildingPart(b("Pier moulding",j*3.24,y,z,.72,.11,.72,ash),"Church",true);
   if(i===4)continue;
   for(let k=0;k<7;k++){
    const v=Math.PI*(k+.5)/7;
    ownBuildingPart(b("Voussoir",j*3.24,4.99+1.69*sin(v),z+1.695+1.69*cos(v),.45,.33,.78,k%2?stone:ash),"Church",true).rotation.x=Math.PI/2-v;
   }
  }
  for(let k=0;k<5;k++){
   const x=-14.4+j*2.65,z=78.2+k*2.05;
   for(const u of [-1,1])b("Wicker edging",x+u*1.47,.172,z,.046,.153,1.88,old);
  }
  for(let k=0;k<7;k++)ownBuildingPart(b("Cloister ring",j===1?-9.18:-19.67,1.92,75+k*2.5,.51,.1,.51,ash),j===1?"East cloister":"West cloister",true);
  for(let k=0;k<4;k++){
   const x=-14.86+j*3+(k-1.5)*.59;
   ownBuildingPart(b("Quire",x,.765,95.63,.46,.079,.35,k%2?leather:blue),"Chapter house");
   ownBuildingPart(b("Leaf",x,.81,95.63,.39,.016,.316,linen),"Chapter house");
   ownBuildingPart(fruit(-25+j*.92,.93,76.1+k*.075,.26,.12,.19,clay),"West range");
  }
 }
 for(const z of [75,79,83,87,91]){
  ownBuildingPart(b("Prayer cross",-34.03,1.63,z+1.05,.046,.56,.07,old),"West range",true);
  ownBuildingPart(b("Crossbar",-34.03,1.73,z+1.05,.045,.07,.39,old),"West range",true);
 }
 for(let i=0;i<8;i++){
  const x=-26+i*.29;
  ownBuildingPart(b("Bundle",x,2.38,80.02,.13,.45+.12*cos(i),.142,i%2?sage:moss),"West range").rotation.z=.14*sin(i);
 }
 ownBuildingPart(b("Hanging rod",-25,2.69,80.02,2.6,.06,.07,timber),"West range");
 churchyard(K);
 // Terrace edges are short strips conforming to the ground, not level slabs.
 function strip(n,m,centres,r,dy=.045){
  const rows=centres.map(([x,z],i)=>{
   const [a,c]=centres[Math.max(0,i-1)],[u,v]=centres[Math.min(i+1,centres.length-1)];
   const l=hypot(v-c,u-a)||1;
   return [-1,0,1].map(k=>{
    const X=x+k*r*(v-c)/l,Z=z-k*r*(u-a)/l;
    return V(X,H(X,Z)+dy,Z);
   });
  });
  sheet(n,m,rows,rows[0][1]);
 }
 const run=(n,f)=>Array.from({length:n},(_,i)=>f(i));
 const hedge=(x,z,n,dx,dz,broken=false)=>{
  for(let j=0;j<n;j++){
   if(broken&&cos(j*2+x)>.51)continue;
   const u=x+j*dx,v=z+j*dz+.24*sin(.37*j),y=H(u,v);
   b("Fieldstone",u,y+.19,v,abs(dx)+.27,.43+.16*sin(j),abs(dz)+.29,stone).rotation.y=.14*sin(v);
   if(j%3!==1)fruit(u,y+.47,v,1.27,.54+.31*cos(j),1.08,j%2?sage:moss);
  }
 };
 const apple=(x,z,h)=>{
  const y=H(x,z);
  beam([x,y-.13,z],[x+.28,y+h*.68,z],.23,old);
  for(let i=0;i<3;i++){
   const u=x+cos(i*2.09+x),v=z+sin(i*2.09+x);
   beam([x+.17,y+h*.37,z],[u,y+h*.71,v],.14,timber);
   fruit(u,y+h*.81+.28*sin(i+x),v,h*.71,h*.55,h*.69,i===1?moss:sage);
   if(h<4.7)fruit(u,y+h*.59,v+.59,.165,.17,.16,clay);
  }
 };
 for(const [x,z,w,n,seed] of [[-79,25,13,10,0],[-96,22,9,6,1],[-128,14,12,8,2],[-149,-31,9,7,3],[-44,-68,12,10,4],[-69,-55,8,7,2],[86,252,7,7,1],[154,315,8,9,3],[156,349,6,6,2]]){
  for(let j=0;j<n;j++){
   const a=z+j*.93;
   const line=run(w*2,k=>[x+k+.23*j,a+.055*k+.26*cos(k*.31)]);
   strip("Furrow",j%2?leather:earth,line,.44,.018);
   if(seed===3&&j%3)continue;
   strip("Planted row",[sage,husk,moss,earth,grain][seed],line,.14+.05*cos(j),.076+.033*(j%3));
   if(seed===2||seed===0)for(let k=0;k<line.length;k+=3){
    const [u,v]=line[k]; fruit(u,H(u,v)+.12,v,.51,.35,.46,j%2?sage:spruce);
   }
  }
  hedge(x,z-1,w,1.7,.09,seed>1);
  if(seed===1||seed===4)for(let i=0;i<3;i++){
   b("Stook",x+i*1.45,H(x+i*1.45,z)+.48,z,.77,.99,.8,husk);
   Pyramid("Sheaf",x+i*1.45,H(x+i*1.45,z)+.96,z,1,.7,husk);
  }
 }
 hedge(-75,43,17,-1.27,.19,true);
 strip("Drovers path",paving,run(29,k=>[-73-k,45+.22*k+.6*cos(.26*k)]),.51,.027);
 for(let k=0;k<19;k++){
  const x=-95-k*5.53,z=-2+7*sin(k*.54);
  if(pathDistance(-x,z)>5)apple(x,z,3.26+.65*cos(k));
 }
 for(let i=0;i<22;i++){
  const x=-145-i*3.8,z=-13+19*cos(i*2.9);
  if(pathDistance(-x,z)>5&&hypot(x+225,z+18)>10)apple(x,z,4.1+i*.19);
 }
 for(const [x,z] of [[-116,32],[-119,35],[-127,33],[-69,-43]])apple(x,z,3.72);
 for(let i=0;i<3;i++)for(let j=0;j<5;j++)fruit(14.82+i*.57,.21,34.32+j*.27,.34,.37,.33,i%2?sage:moss);
 // Open-backed hay bays. The western one has lost part of its roof.
 for(const [x,z,w] of [[-132,32,3.3],[-56,-72,4.3],[143,378,3.8]]){
  const y=H(x,z);
  for(const j of [-1,1]){
   for(const k of [-1,1])b("Crook",x+j*w/2,y+1,z+k*1.32,.17,3.24,.17,timber,true);
   beam([x+j*w/2,y+2.48,z-1.42],[x+j*w/2,y+2.48,z+1.42],.16,old);
   if(j>0||x!==-132)b("Hay roof",x+j*w*.26,y+2.77,z,w*.73,.16,3.65,roof).rotation.z=-j*.37;
  }
  for(let j=0;j<5;j++)b("Slatted back",x,y+.27+j*.44,z+1.33,w,.37,.13,old,true);
  for(let j=0;j<3;j++)b("Bale",x-w*.29,y+.24+j*.42,z+.55,w*.34,.45,1.24,husk);
 }
 // Handcart resting by the abandoned threshing bay.
 const cartX=-129,cartZ=31,cy=H(cartX,cartZ);
 b("Cart bed",cartX,cy+.63,cartZ,1.19,.15,1.59,timber,true);
 for(const j of [-1,1]){
  const u=cartX+j*.7;
  for(let k=0;k<12;k++){
   const a=k*Math.PI/6;
   b("Wheel rim",u,cy+.51+.49*sin(a),cartZ+.49*cos(a),.093,.274,.079,old).rotation.x=-a;
   if(k%2===0)beam([u,cy+.51,cartZ],[u,cy+.51+.47*sin(a),cartZ+.47*cos(a)],.048,timber);
  }
  b("Cart board",cartX+j*.55,cy+.89,cartZ,.073,.43,1.55,old);
  beam([cartX+j*.49,cy+.53,cartZ],[cartX+j*.38,cy+.23,cartZ-2.33],.086,timber);
 }
 // Oak trough at the old fold, out of the grazing circuit.
 const tx=-35.4,tz=-41.5;
 b("Trough",tx,.24,tz,2.29,.48,.79,old,true);
 b("Waterline",tx,.482,tz,2.09,.016,.58,blue);
 for(const j of [-1,1])b("Iron band",tx+j*.74,.246,tz,.062,.492,.802,iron);
 for(const [x,z] of [[-46,37],[-54,58],[-62,37]]){
  for(let k=0;k<8;k++){
   const v=z+k*1.1;
   b("Vine support",x,H(x,v)+.52,v,.088,1.15,.08,old);
   if(k)beam([x,H(x,v-1.1)+.78,v-1.1],[x,H(x,v)+.78,v],.054,timber);
   fruit(x,H(x,v)+.84,v,.51,.44,.84,k%3?moss:sage);
  }
 }
 // Transition into the shadow of the pass. Avoid the horse trail.
 for(let k=0;k<121;k++){
  const z=180+k*1.93,x=trailX(z)+(k%2?1:-1)*(8+18*(1+sin(2.48*k)));
  if(abs(z-246)<3||z<221&&k%4||x>135&&z>247||k%5===0)continue;
  const h=3+(z-170)*.025+1.2*cos(k),y=H(x,z);
  b("Forest trunk",x,y+h*.28,z,.28,h*.64,.27,timber,true);
  for(let j=0;j<3;j++)Pyramid("Fir branches",x,y+h*(.2+.2*j),z,h*(.47-.088*j),h*.48,j===0?spruce:moss).rotation.y=k*.7;
 }
 // The headrace leaves a thin runnel on the bedrock, ending at the Tarn.
 const wet=Surface("Rill",[57,80,78],-1);wet.River=true;

 for(let a=163;a<224;a+=24){
  const bend=run(Math.min(25,225-a),j=>[channel(a+j),a+j]);
  strip("Shale",stone,bend,.86,.044);strip("Runlet",wet,bend,.47,.072);
  for(let j=0;j<bend.length;j+=5){
   const [u,v]=bend[j],x=u+.71*cos(j*.65);
   fruit(x,H(x,v)+.15,v,.68,.46,.58,j%2?ash:stone);
  }
 }
 // Leave the boat channel and historic bridge spans untouched.
 for(const z0 of [-840,-560,-350,-212,-148,-89,-57,-19,107,180,282,452,590,781,970,1220]){
  const sign=sin(z0)>0?1:-1;
  const bank=z=>RiverCenter(z)+sign*(riverWidth(z)+.63);
  const points=run(15,i=>[bank(z0+i),z0+i]);
  for(let j=0;j<14;j++){
   const [x,z]=points[j],y=waterLevel(z);
   fruit(x,y+.29,z,.95+.44*cos(j),.58,1.4,j%2?stone:paving);
   if(j%3===1)for(let k=-2;k<=2;k++)b("Rush",x-sign*.31,y+.58,z+k*.14,.059,.93+k*.12,.064,k%2?sage:husk).rotation.z=.19*k;
  }
  for(let k=0;k<3;k++)beam([bank(z0+5)+sign,waterLevel(z0+5)+.73,z0+5],[bank(z0+4+k)-sign*.43,waterLevel(z0+4+k)+.19,z0+4+k],.102,old);
  if(landings.includes(z0+8)){
   const z=z0+8,x=bank(z);
   for(let j=-4;j<=4;j++)b("Landing board",x+sign*.33,waterLevel(z)+.513,z+j*.24,2.92,.12,.226,old);
   for(const j of [-1,1])b("Landing pile",x-sign*.7,waterLevel(z)-.15,z+j,.15,1.89,.15,timber);
  }
 }
}
