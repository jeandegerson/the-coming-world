// Westings increase away from the old valley. Convert at the scene boundary.
const {sin,cos,abs,hypot,min,max}=Math;
export const smooth=t=>{t=min(1,max(0,t));return t*t*(3-2*t)};
export const brook=u=>-288+(.17*(u-180)+28*sin(u/81)+12*cos(u/39))*smooth((u-180)/90);
export const water=u=>u<180?-1.724+.334*(u+15)/195:-1.39+.029*(u-180);
export const width=u=>2.3+.54*sin(u/22)+2.4*Math.exp(-(((u-1220)/18)**2))+1.3*cos(u/57)**8;
export const bridge=622;
export const chapel=[947,183];
export const clamps=[[562,-103],[586,-121],[603,-97]];
// Westing, northing, span, depth, door offset, roof rise, wall type, occupation, implement, keepsake, workplace, second stop.
export const houses=[
[241,9,8,6,1.15,2,0,"Farmer","hoe","bean seed",231,-5,220,-12],
[355,131,5.4,7,-.65,2.4,1,"Beekeeper","honeycomb","wax",361,118,377,110],
[543,-89,6.4,5,.82,1.7,2,"Burner","billet","charcoal",558,-108,576,-111],
[577,-131,5.4,6.6,-.6,2.4,1,"Burner","rake","ash",567,-127,571,-112],
[612,-84,7.7,5.2,-1,1.65,0,"Burner","billet","oak chips",606,-103,591,-108],
[661,-153,5,6,.38,1.45,2,"Woodcutter","axe","whetstone",669,-164,681,-162],
[749,305,5.6,5,-.33,2.35,2,"Gatherer","basket","hazelnuts",738,295,716,301],
[925,156,6,7,.9,1.68,1,"Keeper","psalter","taper",941,163,947,174],
[1076,-318,7,5,-1.25,1.9,1,"Gardener","hoe","onions",1062,-328,1051,-337],
[1328,94,5.2,5.6,.63,1.35,1,"Shepherd","staff","wool",1319,81,1290,77],
[446,-344,6.8,5.2,-1,2.15,0,"Coppicer","axe","willow",457,-358,472,-353],
[1182,-36,4.8,6,-.4,2.05,2,"Gatherer","basket","chestnuts",1193,-48,1209,-53]
];
export const cart=[[104,1],[130,-9],[155,-6],[180,-18],[206,-26],[238,-12],[290,-29],[324,-22],[390,-51],[437,-56],[493,-87],[541,-108],[574,-111],[622,-120],[664,-99],[739,-63],[820,-76],[873,-42],[936,-49],[1025,-11],[1100,-24],[1189,8],[1230,51],[1320,69],[1367,93],[1402,128],[1500,102]];
const cross=[bridge,brook(bridge)];
export const ways=[cart,
[[148,188],[180,204],[242,203],[317,148],[342,119],[365,119],[392,63],[390,-51]],
[[238,-12],[239,4]],[[541,-108],[542,-93]],[[574,-111],[568,-119],[568,-139],[577,-139]],[[622,-120],[604,-106],[613,-88]],
[[622,-120],[622,cross[1]+15],cross,[622,cross[1]-15],[591,-274],[524,-319],[448,-353],[428,-356],[381,-328],[330,-263],[298,-195],[305,-88],[290,-29]],
[[622,-120],[648,-146],[657,-160],[675,-164],[731,-143],[809,-137],[863,-110],[936,-49]],
[[591,-274],[705,-311],[767,-304],[897,-354],[997,-345],[1078,-326],[1155,-270],[1180,-187],[1160,-121],[1155,-38],[1189,8]],
[[365,119],[445,172],[533,243],[676,273],[748,299],[817,270],[857,209],[926,146],[955,112],[912,21],[873,-42]],
[[926,146],[933,162],[946,170],[947,178]],[[1320,69],[1327,90]],
[[1189,8],[1171,-18],[1172,-42],[1182,-43],[1204,-57],[1220,brook(1220)]],
[[817,270],[951,335],[1060,321],[1191,235],[1280,124],[1320,69]],
[[448,-349],[416,-377],[347,-366],[309,-390]],
[[1100,-24],[1053,-78],[973,-104],[920,-103],[862,-132],[777,-152]]
];
const plots=[...houses.map(([u,z])=>[u,z,9]),[947,183,22],[577,-108,52],[1065,-321,33],[234,-6,28],[1320,82,22]];
const nearPlots=new Map();
const key=(u,z)=>Math.floor(u/64)*100+Math.floor(z/64);
function index(map,u,z,value){
 const k=key(u,z);
 if(!map.has(k))map.set(k,[]);
 map.get(k).push(value);
}
for(const p of plots)for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)index(nearPlots,p[0]+64*i,p[1]+64*j,p);
const roads=new Map();
for(const [id,path] of ways.entries())for(let j=1;j<path.length;j++){
 const [a,b]=path[j-1],[c,d]=path[j],dx=c-a,dz=d-b;
 const v=[a,b,dx,dz,dx*dx+dz*dz,id];
 for(let u=min(a,c)-20;u<=max(a,c)+84;u+=64)for(let z=min(b,d)-20;z<=max(b,d)+84;z+=64)index(roads,u,z,v);
}
export function pathDistance(u,z,main=false){
 let best=999;
 for(const [a,b,x,y,s,id] of roads.get(key(u,z))||[]){
  if(main && id)continue;
  const t=min(1,max(0,((u-a)*x+(z-b)*y)/s));
  best=min(best,(u-a-x*t)**2+(z-b-y*t)**2);
 }
 return Math.sqrt(best);
}
export function clearing(u,z){
 let d=999;
 for(const [a,b,r] of nearPlots.get(key(u,z))||[])d=min(d,hypot(u-a,z-b)-r);
 return d;
}
function base(u,z){
 const d=abs(z-brook(u));
 const high=smooth((u-1000)/440);
 const ridges=12+6*sin(u*.025+z*.009)+4*cos(z*.044-u*.011)+3*sin(u*.043+z*.026);
 return water(u)+.38+smooth(d/100)*ridges+high*(56+8*sin(z*.031)+5*cos(u*.049))*smooth(d/283);
}
export function woodHeight(u,z){
 const d=abs(z-brook(u)),wet=smooth((1260-u)/45);
 let y=base(u,z);
 for(const [a,b,r] of nearPlots.get(key(u,z))||[]){
   const v=smooth((r+54-hypot(u-a,z-b))/54);
   if(v)y+=v*(base(a,b)-y);
 }
 if(abs(u-bridge)<13 && abs(z-brook(bridge))<39)
    y+=(water(bridge)+.36-y)*smooth((13-abs(u-bridge))/8)*smooth((39-abs(z-brook(bridge)))/30);
 const cut=smooth((u-306)/56)*smooth((521-u)/55);
 if(cut)y-=cut*3.3*smooth((10-pathDistance(u,z,true))/7.7);
 if(hypot(u-925,z-156)<21)y+=(base(947,183)-y)*smooth((21-hypot(u-925,z-156))/10);
 if(hypot(u-661,z+153)<18)y+=(base(661,-153)-y)*smooth((18-hypot(u-661,z+153))/11);
 const bank=smooth((width(u)+3-d)/3)*wet;
 y+=bank*(water(u)-.19+.06*sin(u*.14)-y);
 const old=2.52*smoothLinear((z-22)/11)*smoothLinear((74-z)/10)+(2.1*smoothLinear((z-99)/9)+4.1*smoothLinear((z-126)/12))*smoothLinear((163-z)/16)+24*smooth((z-68)/94)+min(0,z+140)*.008;
 return old+(y-old)*smooth((u-180)/49)+bank*(water(u)-.23-old)*(1-smooth((u-180)/49));
}
const smoothLinear=t=>min(1,max(0,t));
export function ground(u,z){
 const a=Math.floor(u/2)*2,b=Math.floor(z/2)*2;
 let i=(u-a)/2,j=(z-b)/2;
 const f=i+j>1, x=f?a+2:a,y=f?b+2:b,k=f?-2:2;
 if(f){i=1-i;j=1-j}
 const h=woodHeight(x,y);
 return h+i*(woodHeight(x+k,y)-h)+j*(woodHeight(x,y+k)-h);
}
export function deck(u,z){
 const d=abs(z-brook(bridge));
 if(abs(u-bridge)>=1.44||d>=8)return null;
 const blend=smooth((8-d)/3.8);
 return blend*(water(bridge)+.43)+(1-blend)*ground(u,z);
}
export const H=(u,z)=>deck(u,z)??ground(u,z);
export const fauna=[["sheep",225,-18],["sheep",222,-15],["dog",245,-3],["deer",512,74],["deer",769,192],["deer",970,-223],["deer",1102,213],["sheep",1302,91],["sheep",1308,94],["crow",942,166],["crow",589,-126],["fox",402,96],["hare",890,99],["boar",804,-248],["squirrel",688,136],["owl",1260,51]];
export const residents=houses.map(([u,z,w,d,off,r,type,job,item,keep,a,b,c,e],i)=>{
 const x=-u,dx=x+off,dz=z-d/2;
 const bedSide=off>0?-1:1,bx=x+bedSide*(w/2-.96),bz=z+d/2-1.56;
 const cx=x-bedSide*(w/2-1),cz=z+d/2-.62;
 const exit=[[dx,dz-2.5]];
 if(i===3)exit.push([-568,-137]);
 if(i===7)exit.push([-935,149]);
 return {x,z,w,d,dx,dz,bx,bz,cx,cz,bedSide,job,item,keep,id:24+i,
  paths:[[[bx-bedSide*.93,bz],[x,z+.28],[dx,z-.54]],[[dx,z-.54],...exit,[-a,b]],[[-a,b],[-c,e]]]};
});
const kinds=["chestnut","acorn","hazelnut","blackberry","apples","mushroom","chamomile","branch","log","feather","stone"];
export const tiles=new Map(),harvest=[];
export function grove(a,b){
 const key=a*10000+b;
 if(tiles.has(key))return tiles.get(key);
 const trees=[];
 let seed=(a*54321+b*173+819279)>>>0;
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<64;i++){
  const u=a+1+(i%8)*6+r()*4,z=b+1+(i>>3)*6+r()*4;
  const wet=abs(z-brook(u)),gap=clearing(u,z),patch=sin(u*.05)+cos(z*.06)+sin((z+u)*.034);
  const density=.84+.14*patch-.52*smooth((u-1170)/170)-.62*smooth((315-u)/110);
  if(wet<width(u)+1 || gap<1 || pathDistance(u,z)<3.3||r()>density||
    fauna.some(([,x,y])=>abs(x-u)<10&&abs(y-z)<6)||
    residents.some(({x,z:y})=>hypot(u+x,z-y)<36))continue;
  // oak, beech, birch, chestnut, alder, willow, hazel, apple
  const species=wet<13?(r()<.68?4:5):u<300||hypot(u-1065,z+321)<64?(r()<.67?7:6):
   r()<.13?6:patch<-.6?2:r()<.22?3:u>480&&u<905&&z>0?0:r()<.45?1:0;
  const h=[16,18,13,14,11,9,5,6][species]*(.67+r()*.62);
  const t={u,z,h,species,angle:r()*6.28,rad:h*(species===0?.036:.021),v:r()};
  trees.push(t);
  if(u<197||u>1460||z< -416||z>496||r()>.084)continue;
  const sku=kinds[wet<11?10:species===7?4:species===6?r()<.5?2:3:species===3?0:species===0&&r()<.35?1:5+Math.floor(r()*5)];
  const x=-(u+1.43),height=sku==="blackberry"?.72:sku==="chamomile"?.19:sku==="mushroom"?.115:.084;
  t.find={sku,x,z,height};
 }
 tiles.set(key,trees);return trees;
}
export function survey(){
 if(harvest.length)return harvest;
 for(let a=180;a<1470;a+=48)for(let b=-432;b<510;b+=48)
  for(const t of grove(a,b))if(t.find)harvest.push(t.find);
 return harvest;
}
