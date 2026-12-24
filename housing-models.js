// Forged and joined medieval household fittings. Geometry is built from the
// same faceted timber/iron surfaces as the village rather than detached icons.
import {V,Joint,Block,Form,custom,Surface} from "./render.js";

const iron=Surface("Hammered household iron",[87,87,83],0),
      edge=Surface("Worn iron edges",[123,118,104],0),
      dark=Surface("Iron recess",[47,44,40],0),
      oak=Surface("Oak chest boards",[121,84,48],1),
      pale=Surface("Oak chest board edges",[144,103,61],1),
      end=Surface("Oak chest end grain",[101,69,40],1),
      inside=Surface("Old unpolished oak",[91,65,40],1),
      aged=Surface("Dark seasoned oak",[95,63,39],1),
      agedPale=Surface("Dark oak board edges",[120,83,51],1);

const block=(root,name,x,y,z,w,h,d,mat)=>Block(name,V(x,y,z),V(w,h,d),mat,false,root);
// A solid irregular bent bar, not a disc with a painted hole. Four edge rings
// give a slight forged bevel to the loop. Extruded in XY, opening through Z.
function bow(root,name,rx,ry,cy,thick,depth,turn=0,open=0){
  const n=12,verts=[],idx=[];
  const rings=[[1,-depth*.5],[1.06,0],[1,depth*.5],[0,depth*.5],[0,0],[0,-depth*.5]];
  for(const [size,z] of rings)for(let i=0;i<=n;i++){
    const a=turn+open/2+i/n*(2*Math.PI-open);
    const wav=1+.025*Math.sin(i/n*2*Math.PI*3+turn);
    const x=(size?(rx+(size-1)*thick):(rx-thick))*Math.cos(a)*wav;
    const y=(size?(ry+(size-1)*thick):(ry-thick))*Math.sin(a)*wav;
    verts.push(V(x,cy+y,z));
  }
  for(let j=0;j<rings.length;j++){
    const r=j*(n+1),s=((j+1)%rings.length)*(n+1);
    for(let i=0;i<n;i++)idx.push(r+i,s+i,r+i+1,r+i+1,s+i,s+i+1);
  }
  if(open){for(let j=1;j<rings.length-1;j++){idx.push(0,j*(n+1),(j+1)*(n+1),n,(j+1)*(n+1)+n,j*(n+1)+n)}}
  custom(name,verts,idx,iron).parent=root;
}
// 16–19 cm warded key with an open forged bow, straight shank, collar and
// projecting stepped bit. A slight wear band highlights the forged shape.
export function keyModel(root){
  bow(root,"Forged key bow",.035,.034,-.031,.008,.010);
  Form(root,"Key shank",iron,[-.004,.006,.006],[.018,.008,.008],[.097,.006,.006],[.130,.006,.006]);
  Form(root,"Worn shank collar",edge,[.008,.010,.010],[.013,.010,.010],[.016,.007,.007]);
  Form(root,"Second collar",edge,[.081,.008,.008],[.087,.008,.008]);
  block(root,"Key bit",.020,.111,0,.036,.030,.010,iron);
  block(root,"Lower bit step",.032,.100,0,.016,.010,.010,edge);
  block(root,"Upper bit step",.034,.124,0,.021,.010,.010,iron);
  block(root,"Key bit edge",.043,.123,0,.003,.008,.010,edge);
  return root;
}
// A small open-sided iron hoop with an overlapping bent end. Up to three
// attached keys are represented visually; the inventory lists them all.
export function ringModel(root,count=0){
  bow(root,"Key ring hoop",.039,.041,0,.006,.008,Math.PI/4,.18);
  const clasp=Joint(root,"Bent ring catch",V(.023,.028,.005));
  block(clasp,"Overlap",0,0,0,.022,.007,.007,edge).rotation.z=-.68;
  for(let i=0;i<Math.min(3,count);i++){
    const k=Joint(root,"Attached iron key",V(.018*(i-1),-.041,.009*(i-1)));
    k.rotation.z=Math.PI+.40*(i-1);
    k.scaling.setAll(.72);
    keyModel(k);
  }
  return root;
}
export const chestDimensions=large=>large?{w:.94,h:.63,d:.54}:{w:.58,h:.41,d:.39};
// A boarded, six-plank oak chest with feet, iron straps, bolt heads and a
// genuine hollow cavity beneath a hinged lid. Root origin is on the floor.
// Return the physical lid joint; animate X from 0 (shut) to +1.20 rad (open).
export function chestModel(root,large=false){
  const {w,h,d}=chestDimensions(large),foot=h*.12,body=h*.74,
        t=.035*(large?1.25:1),lidH=h*.14,top=foot+body;
  // The four structural walls meet above the floor board, leaving a visible
  // interior for open containers. Each solid carries no dynamic collision.
  block(root,"Chest bottom",0,foot+t*.5,0,w,t,d,inside);
  const boardH=(body-t)/3,wood=large?aged:oak,grain=large?agedPale:pale;
  for(let row=0;row<3;row++){
    const y=foot+t+boardH*(row+.5),height=boardH-.002;
    for(const s of [-1,1]){
      block(root,"Oak face board",0,y,s*(d/2-t/2),w,height,t,row===1?grain:wood);
      block(root,"Oak side board",s*(w/2-t/2),y,0,t,height,d-2*t,row===1?wood:end);
    }
  }
  for(const x of [-1,1])for(const z of [-1,1]){
    block(root,"Splayed chest foot",x*(w/2-t),foot/2,z*(d/2-t),t*2,foot,t*2,end);
    block(root,"Reinforced oak corner",x*(w/2-t/2),foot+body/2,z*(d/2-t/2),t*1.12,body,t*1.12,end);
  }
  const strap=large?.046:.034,rivet=large?.013:.010;
  const lid=Joint(root,"Chest lid hinge",V(0,top,d/2));
  // Front is -Z. Three slightly different boards are visible on the lid.
  for(let j=0;j<3;j++){
    block(lid,"Lid oak plank",0,lidH/2,-d*(j+.5)/3,w+.022,lidH,d/3-.002,j===1?grain:wood);
  }
  // The modest front rim makes the total lid recognisable even in silhouette.
  block(lid,"Oak lid rim",0,lidH*.25,-d,w+.028,lidH*.50,.021,end);
  for(const x of [-.34*w,.34*w]){
    for(const s of [-1,1]){
      block(root,"Riveted iron chest strap",x,foot+body/2,s*(d/2+.005),strap,body,.011,iron);
      for(const y of [foot+.06,top-.055])
        block(root,"Hammered chest nail",x,y,s*(d/2+.012),rivet,rivet,.009,edge);
    }
    block(lid,"Chest lid iron strap",x,lidH+.005,-d/2,strap,.013,d+.025,iron);
    block(lid,"Front iron lid fold",x,lidH/2,-d-.011,strap,lidH,.011,iron);
    for(const z of [-.17*d,-.82*d])block(lid,"Chest lid nail",x,lidH+.013,z,rivet,.006,rivet,edge);
    const hinge=Form(root,"Iron hinge knuckle",iron,[-.025,.012,.012],[.025,.012,.012]);
    hinge.rotation.z=Math.PI/2;hinge.position=V(x,top,d/2+.009);
  }
  // A larger hutch has a hand-forged carrying handle at each end, an extra
  // reinforcing bar and a darker, visibly aged set of oak boards.
  if(large)for(const s of [-1,1]){
    const handle=Joint(root,"Forged carrying handle",V(s*(w/2+.021),foot+body*.53,0));
    handle.rotation.y=Math.PI/2;
    const ring=Joint(handle,"Drop ring",V(0,-.018,0));
    bow(ring,"Chest ring handle",.047,.043,0,.007,.010);
    block(handle,"Ring plate",0,.032,.004,.052,.049,.012,edge);
    block(root,"Side strengthening iron",s*(w/2+.007),foot+body*.20,0,.014,.033,d*.72,iron);
  }
  // Wrought lock plate above the clasp with a dark, recessed keyhole.
  const lockW=large?.092:.070,lockH=large?.100:.070,z=-d/2;
  block(root,"Iron lock plate",0,top-lockH*.67,z-.008,lockW,lockH,.014,iron);
  block(root,"Warded keyhole",0,top-lockH*.65,z-.017,lockW*.16,lockH*.30,.004,dark);
  block(root,"Keyhole slit",0,top-lockH*.76,z-.019,lockW*.10,lockH*.35,.004,dark);
  block(lid,"Clasp plate",0,lidH*.23,-d-.014,lockW*.37,lidH*.43,.013,iron);
  for(const x of [-.32*lockW,.32*lockW])
    block(root,"Lock plate nail",x,top-lockH*.48,z-.017,rivet*.7,rivet*.7,.006,edge);
  root.chestLid=lid;
  return lid;
}
