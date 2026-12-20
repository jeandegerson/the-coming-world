const {sin,cos,abs,hypot,min,max}=Math;
export const ramp=t=>min(1,max(0,t));
const ease=t=>ramp(t)**2*(3-2*ramp(t));
const rise=(z,a,b)=>ease((z-a)/(b-a));
export function trailX(z){
 const bend=rise(z,224,275)*(1-rise(z,498,555))+rise(z,647,690)*(1-rise(z,760,816));
 return 112+bend*(12*sin(z*.044)+4*cos(z*.091))+rise(z,553,574)*(1-rise(z,623,646))*2.5*sin(z*.16);
}
export const streamX=z=>137+3*sin(z*.091)+1.8*cos(z*.18);
export const levels=z=>68*rise(z,234,554)+3*ramp((z-580)/8)+3*ramp((z-601)/8)+4*ramp((z-628)/11)+41*rise(z,648,818)+32*rise(z,873,989);
export const huts=[
 [90,564,7,7,1,"Farmer","hoe"],[83,565,7,6,-1,"Weaver","shuttle"],
 [121,564,6,7,-.6,"Baker","loaf"],[130,571,7,8,1.1,"Cheesemaker","cheese"],
 [147,573,6,6,-.8,"Smith","axe"],[157,571,9,7,1,"Stable hand","rake"],
 [91,594,8,7,-1,"Innkeeper","parcel"],[84,594,6,6,.5,"Cook","basket"],
 [100,595,7,8,1.1,"Scribe","ledger"],[128,595,6,6,-.7,"Gatherer","basket"],
 [151,597,8,7,1,"Coppicer","axe"],[158,596,6,6,-1,"Woodcutter","axe"],
 [87,619,6,8,-.8,"Keeper","psalter"],[124,618,8,7,1.2,"Gardener","hoe"],
 [150,617,7,6,-1,"Shepherd","staff"],[94,645,8,6,.5,"Beekeeper","honeycomb"],
 [148,845,7,7,-1,"Steward","ledger"],[159,845,7,6,.8,"Cook","basket"],
 [164,828,6,8,-1,"Stable hand","rake"],[207,417,9,7,1,"Farmer","hoe"],
 [443,713,6,6,-.7,"Woodcutter","axe"],[734,537,7,6,.7,"Shepherd","staff"],
 [972,784,8,7,-1,"Keeper","staff"]
];
export const homes=huts.map(([x,z,w,d,o,job,item],i)=>{
 const dx=x+o,dz=z-d/2,bx=x-w/2+1,bz=z+d/2-1.55;
 const lane=dz-2,dir=dx<112?1:-1;
 const end=[[90,556],[82,556],[121,558],[130,563],[146,565],[160,563],[92,589],[84,589],[102,589],[126,590],[149,590],[161,591],[88,612],[122,612],[153,612],[96,640],[145,838],[160,839],[163,821],[203,409],[447,705],[740,530],[967,776]][i];
 return {x,z,w,d,dx,dz,bx,bz,cx:x+w/2-1,cz:z+d/2-.67,job,item,keep:["wool","salt","wax","linen"][i%4],id:36+i,
 paths:[[[bx+1,bz],[x,z],[dx,z-.65]],[[dx,z-.65],[dx,lane],end],[end,[end[0]+dir*4,end[1]-.5]]]};
});
export const roads=[[[112,560],[143,556],[162,560],[166,589],[202,594],[254,576],[334,609],[412,587],[487,625],[580,541],[666,580],[734,530],[749,527],[829,671],[920,672],[967,776],[1070,747],[1155,852],[1285,904]],
[[334,609],[365,679],[447,705],[511,679],[487,625]],[[trailX(388),388],[160,414],[203,409],[217,409],[267,483],[254,576]],
[[82,556],[104,558],[113,560]],[[81,588],[101,589],[111,587],[128,590],[148,590],[166,589]],[[82,612],[99,613],[104,612]],[[110,612],[147,611],[163,613],[166,589]],
[[75,556],[77,579],[78,588],[78,610],[86,638],[111,640]],[[106,558],[108,586],[110,600],[111,613]],[[113,828],[133,828],[134,836],[143,837],[161,837]],[[113,832],[104,835]],[[114,170],[121,192],[115.15,217.8],[112,224]]];
export const animals=[["sheep",198,402],["cow",205,400],["dog",151,560],["goat",746,533],["goat",756,542],["sheep",728,529],["deer",428,699],["marmot",978,771],["crow",125,602],["cow",713,531],["marmot",1066,753]];
export function raw(x,z){
 const l=levels(z),r=rise(x,168,310),v=rise(z,224,270);
 const gap=abs(x-trailX(z));
 const near=rise(gap,5,23)*(1-rise(z,515,551)+rise(z,650,687)-rise(z,784,814)+rise(z,866,906));
 const creek=abs(x-streamX(z));
 const channel=rise(z,485,505)*(1-rise(z,751,780));
 let h=l+v*(near*(2.2*sin(x*.157+z*.08)+1.8*cos(z*.21))+rise(x,165,244)*(11*sin(z*.035)+13));
 h+=v*r*(rise(x,198,1190)*146+8*sin(x*.014+z*.011)+6*cos(z*.021-x*.008)+1.7*sin(x*.032+z*.041)+rise(z,792,940)*74);
 h+=v*rise(79-x,2,15)*16*(1-rise(z,535,554)+rise(z,650,678));
 h-=channel*(1-rise(creek,1.4,3.6))*.71;
 h-=rise(x,118,123)*(1-rise(x,125,129))*rise(z,808,822)*(1-rise(z,831,838))*13;
 return h;
}
export function marchHeight(x,z){
 let h=raw(x,z);
 for(const [a,b] of huts.slice(19)){
  if(abs(a-x)>60||abs(z-b)>60)continue;
  h+=(raw(a,b)-h)*(1-rise(hypot(a-x,b-z),11,59));
 }
 return h;
}
export const stairs=[[94,563,8,3,577],[107,603,14,13,619],[101,818,18,13,844],[116,837,12,6,851]];
export function walkHeight(x,z){
 for(const [a,b,y] of undercrofts)if(abs(x-a)<2&&z>=b&&z<b+8)return y-2.6*ramp((z-b)/4);
 for(const [a,b,n,h,e] of stairs)if(abs(x-a)<=1.04&&z>=b&&z<=e)return levels(b)+h*ramp((z-b)/n);
 if(x>=97&&x<=106&&z>=837&&z<=846)return 132;
 
 if(x>=115&&x<=159&&z>=849&&z<=851)return 125;
 if(x>=118&&x<=129&&abs(z-828)<2)return 119;
 if(abs(x-streamX(z))<4)for(const b of [561,590,611])if(abs(z-b)<1.55)return levels(z);
 return null;
}
// The steward descends the same switchbacks as a traveller, visiting the market.
export const errands={
 52:[[145,838],[143,837],[134,836],[133,828],[112,828],...Array.from({length:233},(_,j)=>[trailX(827-j),827-j]),[116,594],[117,594]],
 55:[[203,409],[160,414],[trailX(388),388],...Array.from({length:172},(_,j)=>[trailX(389+j),389+j]),[104,558],[94,557]],
 57:[[740,530],[734,530],[666,580],[580,541],[487,625],[412,587],[334,609],[254,576],[202,594],[166,589],[148,590],[128,590],[120,591]]
};

// Each cut spans full two-metre terrain quads. The stairs lead down from the south.
export const undercrofts=[[90,572,68],[138,840,119]];
