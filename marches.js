import {V,Block,Pyramid,Surface,Random,building,Beam} from "./render.js";

const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
const rise=(z,a,b)=>ease((z-a)/(b-a));
export function trailX(z){
  const bend=rise(z,224,275)*(1-rise(z,498,555))+rise(z,647,690)*(1-rise(z,760,816));
  return 112+bend*(12*Math.sin(z*.044)+4*Math.cos(z*.091));
}
// One profile for collision, scenery and the road. Leave two level shelves.
export function marchHeight(x,z){
  const base=68*rise(z,234,554)+51*rise(z,648,818)+32*rise(z,873,989);
  const side=rise(Math.abs(x-112),24,56);
  const crag=42+19*Math.sin(.059*z+x*.07)+12*Math.cos(.12*z-.23*x);
  const folds=rise(Math.abs(x-trailX(z)),6,19)*(3*Math.sin(x*.19+z*.08)+2*Math.cos(z*.21))
    *(1-rise(z,520,550)+rise(z,648,685)-rise(z,778,815)+rise(z,872,901));
  return rise(x,64,86)*(1-rise(z,991,1056))*(base+rise(z,226,358)*(side*crag+folds));
}

export function buildMarches({sheet,earth,timber,stone,iron,amber,RegisterSeat}){
  const slate=Surface("Mountain slate",[57,63,73],0),
    scree=Surface("Scree",[114,111,104],2),
    snow=Surface("Old snow",[209,215,219],2),
    track=Surface("Pack road",[151,129,100],2),
    fir=Surface("Fir needles",[37,62,53],2);
  for(const m of [slate,scree,snow,track])m.WorldScale=.26;
  const H=marchHeight,rng=new Random(8377),rand=()=>rng.NextDouble();
  for(let start=224;start<1056;start+=64){
    const rows=[],road=[],origin=V(112,H(112,start),start+32);
    for(let z=start;z<=start+64;z+=2){
      const row=[];
      for(let x=64;x<=244;x+=2)row.push(V(x,H(x,z)-.08,z));
      rows.push(row);
      if(z<=940){
        const w=1.36+.12*Math.sin(z*.4);
        road.push([-w,0,w].map(d=>V(trailX(z)+d,H(trailX(z)+d,z)-.02,z)));
      }
    }
    sheet("March slopes",start>=864?scree:earth,rows,origin);
    if(road.length>1)sheet("Pack road",track,road,origin);
  }
  // Broken ridgelines, with the snowline cutting across the peaks.
  for(let z=319;z<1035;z+=19+rand()*23){
    const x=199+rand()*30,h=H(x,z)+65+rand()*94,w=48+rand()*39;
    const tip=Math.min(.36,Math.max(0,(h-176)/h));
    Pyramid("Crag",x,-1,z,w,h,scree);
    if(tip)Pyramid("Snowcap",x,h*(1-tip)-1,z,w*tip+.35,h*tip+.24,snow);
  }
  for(let i=0;i<1240;i++){
    const x=75+rand()*89,z=231+rand()*675,y=H(x,z);
    if(Math.abs(x-trailX(z))<3.6 || (z>547&&z<653||z>810&&z<878)&&Math.abs(x-112)<26)continue;
    if(y>90 || rand()<.1){
      const w=1+rand()*4;
      Pyramid("Outcrop",x,y-w*.57,z,w,w*(.62+rand()),y>157?snow:scree);
    }else{
      const h=4+rand()*7;
      Block("Forest trunk",V(x,y+h*.22-.5,z),V(.34,h*.56+1,.34),timber,true);
      Pyramid("Fir branches",x,y+h*.18,z,h*.45,h*.64,fir);
      Pyramid("Fir branches",x,y+h*.48,z,h*.32,h*.52,fir);
    }
  }
  function sign(z,waymark){
    const x=trailX(z)-1.85,y=H(x,z);
    Block("Post",V(x,y+.8,z),V(.13,1.7,.13),timber,true);
    Block("Wayboard",V(x,y+1.37,z),V(1.35,.39,.13),timber).action={waymark};
    for(const d of [-1,1])Beam("Carving",V(x,y+1.48,z-.075),V(x+d*.14,y+1.27,z-.075),.035,snow);
  }
  sign(225,"The High Marches · Hohenbrunn via the High Pines");
  sign(557,"Hohenbrunn · Inn to the west");
  sign(646,"Falkenstein Castle · Mountain pass");
  sign(870,"The High Pass");
  function bench(x,y,z){
    for(const s of [-1,1])Block("Leg",V(x+s*.73,y+.21,z),V(.15,.46,.38),timber);
    RegisterSeat(Block("Bench",V(x,y+.45,z),V(1.9,.1,.44),timber,true),V(x,y,z),180,.5);
  }
  function tower(x,z,w,h,church=false){
    const y=H(x,z);
    Block("Tower",V(x,y+h/2,z),V(w,h,w),stone,true);
    for(const d of [-1,1]){
      Block("Lancet",V(x+d*w*.21,y+h-1.6,z-w/2),V(.59,1.6,.09),iron);
      Block("Lancet",V(x+w/2,y+h-1.6,z+d*w*.21),V(.09,1.6,.59),iron);
    }
    Block("Cornice",V(x,y+h,z),V(w+.38,.36,w+.38),stone);
    Pyramid("Tower roof",x,y+h,z,w+.78,w*1.14,slate);
    if(church){
      Block("Cross",V(x,y+h+w*1.14+.52,z),V(.12,1.55,.12),iron);
      Block("Cross",V(x,y+h+w*1.14+.77,z),V(.91,.12,.12),iron);
    }
  }
  function hall(x,z,w,d,h,type){
    const y=H(x,z),finish=building([x,z,w/2,d/2]);
    const box=(name,a,b,c,u,v,l,m,solid=false)=>Block(name,V(x+a,y+b,z+c),V(u,v,l),m,solid);
    box("Floor",0,-.06,0,w,.12,d,timber);
    box("Back wall",0,h/2,d/2,w,h,.32,stone,true);
    for(const s of [-1,1]){
      box("Stone wall",s*w/2,h/2,0,.32,h,d,stone,true);
      box("Portal",s*(w+2)/4,h/2,-d/2,(w-2)/2,h,.32,stone,true);
      box("Window recess",s*w*.31,1.7,-d/2-.17,.72,1,.06,iron);
      box("Window mullion",s*w*.31,1.7,-d/2-.21,.08,1,.08,timber);
      box("Slate roof",s*w*.25,h+w*.105,0,w*.6+.7,.22,d+.94,slate).rotation.z=-s*.41;
    }
    box("Lintel",0,(h+2.45)/2,-d/2,2,h-2.45,.32,stone,true);
    box("Ceiling",0,h,0,w,.15,d,timber);
    box("Ridge",0,h+w*.21,0,.36,.32,d+1,slate);
    for(let i=0;i<8;i++)box("Gable",0,h+w*.21*(i+.5)/8,0,w*(1-i/8),w*.21/8,d,stone);
    const church=type==="church";
    box(church?"Altar":"Table",0,.82,d/2-1.6,w*.45,.15,1,church?stone:timber,true);
    for(const s of [-1,1]){
      box("Support",s*w*.17,.4,d/2-1.6,.25,.8,.74,stone,true);
      box("Candle",s*w*.17,1.06,d/2-1.6,.1,.33,.1,track);
      box("Flame",s*w*.17,1.28,d/2-1.6,.065,.14,.065,amber);
    }
    if(church){
      box("Cross",0,3,d/2-.24,.17,3,.14,timber);
      box("Cross",0,3.6,d/2-.24,1.65,.17,.14,timber);
      for(let j=-4;j<=4;j+=4)for(const s of [-1,1])box("Pier",s*(w/2-.56),h/2,j,.74,h,.74,stone,true);
    }else if(type==="house"){
      box("Cot",-w*.29,.26,-.25,1.24,.52,2.2,timber,true);
      box("Blanket",-w*.29,.56,-.49,1.25,.1,1.62,fir);
    }else bench(x,y,z+d/2-.65);
    finish();
  }
  hall(100,574,10,10,3.8,"inn");
  Block("Inn board",V(98,69.7,568.68),V(1.52,.49,.16),timber).action={waymark:"The High Pines Inn"};
  hall(123,571,6,7,3,"house");
  hall(101,595,7,8,3.25,"house");
  hall(124,591,8,6,3.5,"house");
  hall(121,610,6,8,3,"house");
  hall(101,624,8,16,6,"church");
  tower(106.5,618,3.5,14,true);
  hall(126,636,7,7,3.2,"house");
  for(const [x,z] of [[100,569],[123,567.5],[101,591],[124,588],[121,606],[101,616],[126,632.5],[104,836.5]]){
    const y=H(x,z)-.024;
    const xs=x<112?[x-1,112]:[112,x+1];
    sheet("Lane",track,[z-1.8,z].map(b=>xs.map(a=>V(a,y,b))),V(x,y,z));
  }
  for(const s of [-1,1]){
    tower(112+s*5,829,5,11);
    tower(112+s*14,852,5,16);
    Block("Curtain wall",V(112+s*14,122,840),V(1,6,23),stone,true);
    Block("Gate wall",V(112+s*10,122,829),V(8,6,1),stone,true);
    Block("Rear wall",V(112+s*8,122,852),V(12,6,1),stone,true);
    for(let i=0;i<12;i++)Block("Merlon",V(112+s*14,125.5,829+2*i),V(1,1,1),stone);
  }
  Block("Gatehouse",V(112,125,829),V(6,5,4),stone,true);
  hall(104,842,9,11,9,"keep");
  bench(117,119,846);
}
