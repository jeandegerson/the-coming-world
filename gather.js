import {V,Joint,Block,custom,Oval,Form,Surface,groundFindBatch} from "./render.js";
import {cropModel,CROP_KINDS} from "./crops.js";
import {keyModel,ringModel,chestModel} from "./housing-models.js";
export const finds={
  houseKey:["Iron key",""],keyRing:["Key ring",""],smallChest:["Small oak chest",""],largeChest:["Large oak chest",""],
  turnip:["Turnip","",true],cabbage:["Cabbage","",true],leek:["Leek","",true],
  turnipSeed:["Turnip seed",""],cabbageSeed:["Cabbage seed",""],leekSeed:["Leek seed",""],
  acorn:["Acorn","🌰"],hazelnut:["Hazelnut","🌰"],
  apples:["Apple","🍎",true],pear:["Pear","🍐",true],blackberry:["Blackberries","🫐",true],
  strawberry:["Wild strawberries","🍓",true],grapes:["Grapes","🍇",true],
  chestnut:["Chestnut","🌰",true],mushroom:["Mushroom","🍄"],chamomile:["Chamomile","🌼"],
  flower:["Wildflowers","💐"],branch:["Fallen branch","🌿"],log:["Log","🪵"],
  shears:["Shears",""],wool:["Wool",""],wheat:["Wheat",""],flour:["Flour",""],dough:["Dough",""],
  stone:["Stone","🪨"],feather:["Feather","🪶"]
};
const dye=(...rgb)=>Surface("Gathered",rgb,2);
const leaf=dye(96,132,61),cream=dye(245,226,180),red=dye(207,44,37),purple=dye(131,81,155),
  gold=dye(235,178,55),nut=dye(144,68,32),wood=dye(114,75,44);
const bark=dye(79,52,34),sap=dye(215,167,101),ridge=dye(150,105,65);
const rockColors=[[142,137,126],[167,157,136],[132,137,139],[170,161,153]];
// Flat faces with a chipped shoulder, uneven crown and darker earth-stained base.
export function fieldstone(root,at,seed,size=1){
  const tint=rockColors[seed%4],mix=f=>Surface("Fieldstone",tint.map(c=>c*f),0);
  const mats=[mix(.67),mix(.92),mix(1.08),mix(1.2)],n=7;
  const ring=(h,r,offset)=>Array.from({length:n},(_,i)=>{
    const a=i*2*Math.PI/n+offset+seed*.79,q=size*r*(1+.145*Math.sin(i*13.5+seed));
    return at.add(V(.173*q*Math.cos(a),size*(h+.012*Math.sin(4*i+seed)),.134*q*Math.sin(a)));
  });
  const foot=ring(-.078,.76,0),belt=ring(-.006,1,.08),top=ring(.056,.68,.34);
  const crown=at.add(V(.035*size,.091*size,-.019*size));
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    const face=(m,...v)=>{custom("Fieldstone",v,v.length===3?[0,1,2]:[0,1,2,0,2,3],m).parent=root};
    face(mats[0],foot[i],foot[j],belt[j],belt[i]);
    face(mats[1+((seed+i)%2)],belt[i],belt[j],top[j],top[i]);
    face(mats[2+((seed+i)%3===0?1:0)],top[i],top[j],crown);
    face(mats[0],foot[j],foot[i],at.add(V(0,-.08*size,0)));
  }
}
function branch(root,seed){
  const s=seed%2?1:-1,bend=.012*(seed%4);
  // Tapered sections overlap slightly at each knot.
  function limb(x,y,u,v,w,r,mat,layer=0){
    const len=Math.hypot(u-x,v-y);
    const piece=Form(root,"Bark",mat,[0,w,w],[len,r,r]);
    piece.position=V(x,y,layer);
    piece.rotation.z=Math.atan2(x-u,v-y);
  }
  limb(-bend,-.41,0,-.16,.039,.035,wood);
  limb(0,-.17,-.027*s,.065,.036,.03,bark);
  limb(-.027*s,.055,.019*s,.25,.031,.023,wood);
  limb(.019*s,.24,0,.42,.023,.013,ridge);
  limb(-.023*s,.035,.127*s,.174,.023,.016,wood);
  limb(.122*s,.168,.19*s,.31-bend,.016,.008,bark);
  limb(-.002*s,-.15,-.11*s,-.07,.019,.009,ridge);
  limb(-.11*s,-.07,-.118*s,-.061,.009,.005,sap);
  limb(-bend,-.432,-bend,-.407,.026,.037,sap);
  limb(0,.419,.004,.44,.013,.004,sap);
  limb(-bend,-.397,0,-.19,.007,.004,ridge,-.033);
  limb(0,-.14,-.024*s,.046,.006,.004,wood,-.031);
  if(seed%3)limb(.14*s,.21,.22*s,.229,.009,.004,ridge);
}
// Angular wheat built from a narrow stem, folded lanceolate leaves and
// a tapered, lobed ear rather than spheres or broad grass triangles.
// Each material is batched once, with no animated individual plant meshes.
const wheatDyes=[
  dye(149,125,66),dye(170,145,76), // stems and dry leaf
  dye(174,140,77),dye(195,162,87),dye(207,178,105),dye(189,155,82)
];
export const wheatBatch=()=>wheatDyes.map(()=>({v:[],t:[]}));
function wheatFace(batch,i,points,indices){
  const b=batch[i],at=b.v.length;b.v.push(...points);
  b.t.push(...indices.map(j=>at+j));
}
// p is the stem foot; h includes the ear. Two perpendicular narrow cards
// keep the ear legible from any direction at low polygon cost.
export function wheatStem(batch,p,h,a,bend,width,tone,leaves=true){
  const dx=Math.cos(a),dz=Math.sin(a),ux=-dz,uz=dx;
  const x=(y,u=0,v=0)=>p.add(V(dx*(bend*(y/h)**1.65+v)+ux*u,y,dz*(bend*(y/h)**1.65+v)+uz*u));
  const stem=h*.79,sw=width*.14,ear=width*.53,head=tone<.25?2:tone<.5?3:tone<.75?4:5;
  wheatFace(batch,0,[x(0,-sw),x(0,sw),x(stem,sw*.64),x(stem,-sw*.64)],[0,1,2,0,2,3]);
  wheatFace(batch,0,[x(0,0,-sw),x(0,0,sw),x(stem,0,sw*.64),x(stem,0,-sw*.64)],[0,1,2,0,2,3]);
  // A stepped ear, widening near the lower grains and tapering at its tip.
  for(let j=0;j<2;j++){
    const q=(y,w)=>j?x(y,0,w):x(y,w,0);
    const base=h*.77,mid=h*.85,top=h*.93;
    wheatFace(batch,head,[q(base,0),q(mid,-ear),q(top,-ear*.65),q(h,0),q(top,ear*.65),q(mid,ear),q(mid,0)],
      [0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]);
  }
  if(leaves){
    for(const [y,s] of [[.28,1],[.49,-1]]){
      const yy=h*y,l=h*(y+.20);
      wheatFace(batch,1,[x(yy),x(yy+h*.07,s*h*.105),x(l,s*h*.20),x(yy+h*.115,s*h*.075)],
        [0,1,2,0,2,3]);
    }
  }
}
// The background version keeps the silhouette (slender stem, pointed
// ear and occasional leaf), sharing one simple geometry budget per stalk.
export function fieldWheat(batch,p,h,a,bend,width,tone,leaf){
  const dx=Math.cos(a),dz=Math.sin(a),ux=-dz,uz=dx;
  const x=(y,u=0,v=0)=>p.add(V(dx*(bend*(y/h)**1.65+v)+ux*u,y,dz*(bend*(y/h)**1.65+v)+uz*u));
  const sw=.009,ear=width*.5,head=tone<.25?2:tone<.5?3:tone<.75?4:5;
  wheatFace(batch,0,[x(0,-sw),x(0,sw),x(h*.82,sw*.65),x(h*.82,-sw*.65)],[0,1,2,0,2,3]);
  for(let j=0;j<2;j++){
    const q=(y,w)=>j?x(y,0,w):x(y,w,0);
    if(j)wheatFace(batch,head,[q(h*.73,0),q(h*.84,-ear*.72),q(h,0),q(h*.84,ear*.72)],[0,1,2,0,2,3]);
    else wheatFace(batch,head,[q(h*.73,0),q(h*.80,-ear),q(h*.92,-ear*.67),q(h,0),q(h*.92,ear*.67),q(h*.80,ear)],[0,1,2,0,2,3,0,3,4,0,4,5]);
  }
  if(leaf)wheatFace(batch,1,[x(h*.34),x(h*.43,h*.045),x(h*.54,h*.19)],[0,1,2]);
}
export function finishWheat(batch,parent,name,origin=V()){
  return batch.flatMap(({v,t},i)=>{
    if(!t.length)return [];
    const o=custom(name,v,t,wheatDyes[i]);
    o.parent=parent;o.position=origin.clone();
    if(!parent)o.landscape=true;
    // Vertical ears catch sky light as the existing plants do. Slightly
    // directional normals retain a little faceting instead of flat gold.
    for(let k=0;k<o.data.normals.length;k+=3){
      o.data.normals[k]*=.55;o.data.normals[k+1]=.83;o.data.normals[k+2]*=.55;
    }
    return [o];
  });
}
export function specimen(root,k,wild,id="",item={}){
  let seed=7;
  for(const c of String(id))seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0;
  seed%=997;
  if(!root.parent&&(k==="branch"||k==="stone"))root.rotation.y=seed*.713;

  const oval=(x,y,z,w,h,d,m)=>Oval(k,root,V(x,y,z),V(w,h,d),m);
  const stick=(x,y,z,w,h,m)=>Block(k,V(x,y,z),V(w,h,w),m,false,root);
  if(k==="houseKey"||k==="keyRing"){
    const model=root.parent?root:Joint(root,"Iron fitting at rest",V(0,-.073,0));
    if(!root.parent)model.rotation.x=Math.PI/2;
    if(k==="houseKey")keyModel(model);
    else ringModel(model,Number(item.keyCount??0)||0);
  }else if(k==="smallChest"||k==="largeChest"){
    const base=root.parent?root:Joint(root,"Oak chest on floor",V(0,-.087,0));
    root.chestLid=chestModel(base,k==="largeChest");
  }else if(CROP_KINDS[k]){
    cropModel(root,k,3,true,seed);root.scaling.setAll(.72);
    if(k==="turnip")root.position.y+=.035;
  }else if(k.endsWith("Seed")&&CROP_KINDS[k.slice(0,-4)]){
    const cloth=dye(179,157,118),stitch=dye(98,70,43);
    Form(root,"Linen seed pouch",cloth,[-.10,.085,.056],[-.04,.115,.078],[.09,.06,.049],[.12,.045,.037]);
    Block("Seed pouch tie",V(0,.117,0),V(.105,.025,.085),stitch,false,root);
    Oval("Seed label",root,V(0,-.018,.068),V(.077,.069,.015),k==="turnipSeed"?purple:k==="cabbageSeed"?leaf:gold);
  }else if(k==="wheat"){
    // Rooted sheaves use the exact same sculpted silhouettes as the field.
    // Their taller ripe heads and fuller bundle distinguish gatherable grain.
    const batch=wheatBatch();
    for(let j=0;j<(wild?12:8);j++){
      const a=j*2.399+seed*.27,rad=(wild?.255:.068)*Math.sqrt((j+.5)/(wild?12:8));
      const h=(wild?1.01:.40)*(1+.13*Math.sin(j*4.17+seed));
      wheatStem(batch,V(rad*Math.cos(a),wild?-.31:-.21,rad*Math.sin(a)),h,a,
        wild?.055:.030,wild?.036:.018,((j+seed)%4)/4,wild);
    }
    finishWheat(batch,root,wild?"Ripe wheat":"Harvested wheat");
    if(!wild){
      Block("Twine binding",V(0,-.065,0),V(.148,.029,.14),wood,false,root);
    }
  }else if(k==="flour"){
    const sack=dye(206,188,150),meal=dye(238,218,181);
    Form(root,"Flour pouch",sack,[-.11,.105,.08],[-.015,.135,.11],[.12,.094,.08],[.15,.053,.05]);
    Oval("Flour",root,V(0,.14,0),V(.103,.04,.095),meal);
    Block("Pouch tie",V(0,.156,0),V(.115,.024,.105),wood,false,root);
  }else if(k==="dough"){
    const fresh=dye(218,190,149),dust=dye(235,218,186);
    oval(0,-.025,0,.29,.18,.23,fresh);
    oval(.044,.035,.017,.15,.085,.15,dust);
  }else if(k==="wool"){
    const fleece=dye(194,181,151),shade=dye(166,153,129);
    Oval("Raw fleece",root,V(),V(.30,.15,.25),fleece);
    for(let j=0;j<7;j++){const a=j*2.399;Oval("Fold of wool",root,V(.091*Math.cos(a),.037+.022*Math.sin(j),.071*Math.sin(a)),V(.119,.10,.108),j%3?fleece:shade)}
    if(wild)root.rotation.y=seed*.19;
  }else if(k==="branch"){
    branch(root,seed);
    if(!root.parent)root.rotation.x=Math.PI/2;
    root.scaling.setAll(root.parent?.75:.92+(seed%9)*.026);
  }else if(k==="feather"){
    stick(0,0,0,.009,.29,cream);
    for(let s of [-1,1])oval(s*.019,.025,0,.039,.21,.014,s>0?cream:gold).rotation.z=-s*.12;
    if(wild)root.rotation.x=1.53;
  }else if(k==="stone")fieldstone(root,V(),seed,root.parent?.68:.86+(seed%8)*.04);
  else if(k==="mushroom"){
    Form(root,"Stem",cream,[-.11,.042,.042],[.02,.027,.027]);
    Form(root,"Cap",nut,[.005,.1,.1],[.066,.078,.078],[.088,.026,.026]);
  }else if(k==="chamomile"||k==="flower"){
    for(let i=-1;i<=1;i++){
      const y=.13-.045*Math.abs(i);
      stick(i*.036,-.036,0,.012,.34,leaf).rotation.z=-i*.24;
      for(let j=0;j<5;j++)oval(i*.078+.031*Math.cos(j*1.257),y+.031*Math.sin(j*1.257),0,.047,.05,.044,k==="flower"?purple:cream);
      oval(i*.078,y,.015,.05,.05,.05,gold);
    }
  }else if(k==="grapes"||k==="blackberry"||k==="strawberry"){
    const r=wild?.077:k==="grapes"?.057:.043;
    for(let i=0;i<10;i++){
      const a=i*2.4,d=(10-i)*(wild?.009:.005);
      oval(Math.sin(a)*d,.074-i*.016,Math.cos(a)*d,r,r,r,k==="grapes"?purple:k==="strawberry"?red:berry);
    }
    oval(.026,.1,0,.122,.027,.069,leaf);
  }else if(["chestnut","acorn","hazelnut"].includes(k)){
    oval(0,0,0,.133,.128,.125,nut);
    oval(0,-.04,0,.113,.059,.114,gold);
  }else{
    const pear=k==="pear";
    oval(0,-.012,0,.15,.153,.148,pear?gold:red);
    if(pear)oval(0,.036,0,.105,.151,.105,gold);
    stick(0,.10,0,.013,.082,wood);
    oval(.034,.119,0,.085,.02,.047,leaf);
  }
}
// Only natural branches and stones use the extended view. Nearby ones are
// ordinary pickable props; the exact same models are merged farther away.
export const distantResource=i=>i.sku==="branch"||i.sku==="stone";
export function resourceDistance(i,pos,near=false){
  const d2=(i.x-pos.x)**2+(i.z-pos.z)**2;
  return d2<(near?12:9)**2;
}
export function makeResourceBatches(ground){
  const tiles=new Map();
  function sync(rows){
    const groups=new Map();
    for(const i of rows){
      const key=Math.floor(i.x/48)+":"+Math.floor(i.z/48);
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(i);
    }
    for(const [key,tile] of tiles)if(!groups.has(key)){tile.free();tiles.delete(key)}
    let rebuilt=0;
    for(const [key,items] of groups){
      items.sort((a,b)=>a.id.localeCompare(b.id));
      const signature=items.map(i=>i.id+":"+i.x+":"+i.z).join("|");
      const old=tiles.get(key);
      if(old?.signature===signature)continue;
      old?.free();
      const rows=items.map(i=>({...i,position:V(i.x,ground(i.x,i.z)+(i.sku==="branch"?.038:.066),i.z)}));
      const free=groundFindBatch(rows,(root,row)=>specimen(root,row.sku,true,row.id));
      tiles.set(key,{signature,free});
      rebuilt++;
    }
    return {tiles:tiles.size,rebuilt};
  }
  return {sync,tiles};
}
const berry=dye(106,71,132);
// These plants stay rooted after their fruit is picked.
export function berryPlants(ground){
  const shade=dye(49,82,45),fern=dye(74,109,48);
  for(const [x,z,tall] of hosts){
    const y=ground(x,z);
    if(tall){
      for(const side of [-1,1]){
        Block("Bramble",V(x+.14*side,y+.32,z+.12),V(.04,.73,.04),wood).rotation.z=-side*.43;
        Oval("Juniper",null,V(x+.27*side,y+.48,z+.12),V(.82,.78,.69),side===1?shade:fern);
      }
      Oval("Juniper",null,V(x,y+.66,z+.17),V(.68,.56,.52),leaf);
    }else{
      for(let i=0;i<5;i++){
        const a=i*1.257;
        Oval("Juniper",null,V(x+.11*Math.sin(a),y+.062,z+.11*Math.cos(a)),V(.14,.106,.27),i%2?leaf:fern).rotation.y=a;
      }
    }
  }
}
// Generated hosts from tools/woodland.mjs
const hosts=[[158.564,30.804,1],[141.796,-136.12,1],[121.454,-69,0],[-151.571,-81.776,1],[-149.722,-121.627,0],[114.519,-97.504,1],[142.667,-65.242,0],[-135.468,7.204,0],[117.676,171.067,0],[-150.768,67.708,0],[113.611,188.909,0],[160.376,-68.424,1],[129.765,-53.24,1],[-154.352,-95.178,0],[115.228,13.766,1],[-11.602,-137.952,0],[-92.762,-35.659,1],[-145.152,61.987,0],[6.328,-90.808,0],[-141.744,27.384,0],[151.911,-65,1],[145.203,20.256,1],[-64.455,118.73,0],[156.439,22.044,1],[-58.36,204.434,0],[-160.151,136.683,1],[-34.863,-114.489,0],[-85.325,-80.689,1],[139.52,165.222,1],[-69.21,-61.52,1],[50.182,223.017,1],[95.867,67.171,0],[-8.434,148.059,0],[141.615,182.48,1],[-140.364,-107.788,0],[157.411,108.099,1],[-127.835,93.536,0],[103.883,-11.317,1],[-130.069,-68.045,1],[-97.791,-125.655,0],[139.19,-122.837,0],[-94.195,40.113,0],[118.144,-26.947,0],[-71.867,83.935,0],[136.916,3.705,0],[60.814,99.493,0],[-126.077,-118.401,0],[130.429,-95.339,0],[-164.551,-41.141,0],[-151.308,-133.508,1],[-153.35,-14.305,1],[-2.624,-91.618,0],[-131.257,-82.314,0],[130.146,106.549,0],[-108.35,-7.748,0],[126.53,171.417,1],[-85.783,-39.771,1],[79.871,-30.994,0],[-137.002,142.127,0],[-138.431,-67.304,1],[26.344,158.476,1],[-7.877,-99.825,1],[-29.463,185.225,0],[-137.696,106.956,1],[79.296,139.581,1],[-53.598,176.729,1],[-110.246,44.776,1],[-9.385,59.078,1],[-104.762,-132.277,0],[71.958,219.035,1],[-107.97,-60.6,1],[59.449,190.496,1],[-159.23,-115.292,1],[-13.627,-92.021,0],[149.838,108.299,0],[-94.543,142.514,0],[-95.208,-46.972,0],[-121.929,-99.323,0],[-136.247,-18.093,0],[130.668,202.664,1],[5.922,-114.611,1],[-58.214,113.143,0],[159.647,181.268,1],[45.07,66.691,0],[-63.123,188.701,0],[43.316,48.041,1],[48.364,180.731,0],[-37.549,165.385,1],[11.631,86.205,1],[-65.988,-69.77,1],[115.151,22.404,0],[4.313,106.436,0],[-110.446,100.99,0],[161.955,-26.464,1],[-37.132,208.864,1],[155.336,-17.105,0],[-82.536,86.688,0],[-0.856,-110.716,1],[-89.365,32.703,0],[143.186,-73.106,1],[-56.05,90.173,0],[38.539,98.916,0],[104.342,-52.086,0],[57.45,224.63,0],[131.416,16.105,0],[58.149,203.695,1],[-158.754,105.352,0],[57.402,153.585,0],[51.057,-34.39,0],[-40.156,216.842,1],[162.494,-123.498,1],[41.213,-8.636,0],[-54.545,184.092,1],[93.682,79.954,0],[101.341,113.691,1],[64.009,136.28,0],[139.23,197.643,0],[119.67,64.644,0],[150.872,-137.954,0],[21.255,122.075,1],[116.674,-105.404,0],[148.053,9.656,1],[-60.104,-61.919,1],[47.361,159.866,0],[91.266,-62.385,1],[-134.26,-102.774,1],[139.75,-95.636,1],[-66.045,-49.966,0],[137.019,-60.769,0],[130.116,8.783,0],[-23.484,58.866,0],[-47.036,102.396,1],[-21.701,-97.921,1],[-110.017,-84.768,0],[49.572,102.032,0],[112.607,-8.797,0],[-30.648,170.995,1],[-60.683,223.489,0],[-114.974,63.523,1],[-90.973,-91.298,0],[-163.762,-132.587,0],[82.395,156.545,0],[-90.901,-128.331,1],[-53.848,105.96,1],[162.387,-133.233,1],[-94.925,-136.305,1],[51.634,171.463,0],[-139.956,69.53,0],[-69.506,75.376,1],[83.354,84.044,0],[-155.215,-42.825,0],[-146.371,-28.26,1],[-162.063,-124.812,0],[149.039,185.215,1],[66.528,-1.906,1],[-45.919,201.993,0],[-29.066,224.94,1],[133.879,-103.011,1],[86.808,101.094,0],[-78.6,137.459,0],[64.501,23.555,0],[-56.228,136.99,0],[-45.458,136.782,1],[-99.264,74.798,0],[-82.388,-90.244,1],[-14.608,-118.283,1],[144.93,-114.872,1],[-31.153,148.441,0],[155.807,-127.174,1],[-159.084,-33.445,0],[58.129,181.995,1],[-162.32,-23.111,0],[-158.874,-65.816,1],[-66.538,-90.839,1],[-75.967,44.284,0],[75.735,22.473,0],[-57.395,-125.029,0],[-39.855,-96.347,1],[-106.673,63.702,1],[65.233,-36.023,0],[-107.735,77.321,0],[136.95,-34.445,0],[-60.082,-77.184,0],[6.905,-137.728,0],[-5.621,-132.575,0],[-110.038,-94.688,0],[42.667,114.048,0],[-80.939,-105.901,1],[-21.204,67.55,0],[109.592,-38.083,0],[134.104,-132.718,1],[-64.351,87.105,0],[70.313,155.141,1],[-51.727,130.052,1],[142.893,156.241,0],[94.732,191,1],[-57.422,97.778,0],[-40.401,-137.674,1],[-73.337,22.047,1],[-163.138,145.066,1],[63.299,-26.684,0],[43.892,84.716,1],[-155.489,-5.03,1],[121.49,17.982,0],[-102.848,40.062,1],[99.279,-61.028,0],[-120.73,108.069,0],[-119.644,89.47,1],[95.465,132.076,1],[-56.37,-136.298,0],[-72.76,106.957,0],[-65.771,-121.951,0],[-113.707,-102.727,1],[-113.878,-31.107,0],[105.658,182.155,0],[-59.704,215.029,0],[113.47,-113.752,1],[-41.604,-110.879,0],[57.925,-8.466,1],[113.977,76.613,0],[13.652,57.558,0],[-124.808,47.184,1],[87.14,128.693,1]];
