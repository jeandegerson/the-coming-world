import { V, Joint, Block, Surface, bake } from "./render.js";
import * as T from "./town.js";

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const boat={x:33,z:19,yaw:0,drive:0,crew:[],stamp:-1};
export function buildBoat(){
  const root=boat.root=Joint(null,"River skiff",V(33,T.waterLevel(19),19));
  const oak=Surface("Oiled oak",[125,77,47],1);
  const trim=Surface("Painted gunwale",[48,72,69],2);
  const box=(name,x,y,z,w,h,l,m,parent=root)=>Block(name,V(x,y,z),V(w,h,l),m,false,parent);
  // Taper each plank toward the stems and raise the sheer at both ends.
  const width=u=>.81-.62*u*u;
  for(let i=0;i<16;i++){
    const u=i/8-1,v=u+.125,a=(u+v)/2,z=a*2.17;
    box("Sole",0,.056,z,width(a)*1.62,.14,.274,oak);
    for(const side of [-1,1]){
      const angle=Math.atan2(side*(width(v)-width(u)),.27125);
      for(let j=0;j<5;j++){
        const board=box(j===4?"Gunwale":"Strake",side*(width(a)-.12+.03*j),
          -.054+.123*j+.15*a*a,z,.092,.14,.29/Math.cos(angle),j===4?trim:j%2?oak:T.timber);
        board.rotation.y=angle;
        board.rotation.x=-.14*a;
      }
      if(i%3===1) box("Rib",side*(width(a)-.155),.23,z,.075,.39,.08,T.leather);
    }
  }
  for(const s of [-1,1]){
    box("Stem",0,.245,s*2.142,.395,.79,.1,trim);
    const oar=Joint(root,"Sweep",V(s*.8,.487,0));
    boat[s]=oar;
    box("Shaft",s*.42,0,0,2.03,.061,.061,T.grain,oar);
    box("Blade",s*1.54,0,0,.51,.079,.19,oak,oar);
    box("Rowlock",s*.8,.47,0,.11,.18,.11,T.iron);
  }
  for(let k=-1;k<=1;k++)box("Thwart",0,.467,k*1.06,k?1.29:1.52,.096,.28,T.timber);
  bake();
  for(const mesh of root.getChildMeshes()){
    mesh.isPickable=true;
    mesh.metadata={board:true};
  }
}

export function syncBoat(state){
  const b=state.boat;
  if(!b)return;
  const hadHelm=boat.helm;
  boat.crew=b.crew;
  boat.mine=b.crew.find(a=>a.id===state.id);
  boat.helm=b.crew[0]?.id===state.id;
  if(!boat.helm || !hadHelm){
    if(!b.crew.length || boat.stamp<0 || b.crew[0].id!==boat.pilot){
      boat.x=b.x;boat.z=b.z;boat.yaw=b.yaw;
    }
    boat.pilot=b.crew[0]?.id;
    boat.goal=b;
    boat.drive=0;
  }
  boat.stamp=b.stamp;
}

// Follow the river with forward/reverse thrust. The cross-axis trims the
// lateral offset. Gradually align with the open span of either bridge.
export function row(x,z,dt){
  const b=boat;
  const thrust=Math.abs(z)>.09 ? clamp(z,-1,1)*4.2:0;
  b.drive+=(thrust-b.drive)*(1-Math.exp(-dt*5));
  if(Math.abs(b.drive)<.015)b.drive=0;
  const offset=b.x-T.RiverCenter(b.z);
  const next=clamp(b.z+b.drive*dt,-1554,1518);
  const cx=T.RiverCenter(next);
  let limit=T.riverWidth(next)-2.02;
  for(const bridge of T.crossings)
    limit=Math.min(limit,.69+Math.max(0,Math.abs(next-bridge.z)-bridge.half-3.4)*.67);
  let east=limit;
  if(Math.abs(next-93.15)<5)east-=1.3;
  // Ease away from the jetty before its piles enter the bow's reach.
  const dock=33.12+Math.max(0,Math.abs(next-19)-3.8)*.81;
  east=Math.min(east,dock-cx);
  const side=Math.abs(x)>.12 ? x*dt*2.65:0;
  b.x=cx+clamp(offset+side,-limit,east);
  b.z=next;
  const heading=Math.atan2(T.RiverCenter(next+1)-T.RiverCenter(next-1),2);
  b.yaw+=(heading-b.yaw)*Math.min(1,dt*5);
}
export function afloat(dt,now,peers,local){
  const b=boat;
  if(!b.helm && b.crew.length){
    const pilot=peers.get(b.crew[0].id);
    const goal=pilot?.afloat || b.goal;
    if(goal){
      const k=1-Math.exp(-dt*15);
      b.x+=(goal.x-b.x)*k;
      b.z+=(goal.z-b.z)*k;
      b.yaw+=(goal.yaw-b.yaw)*k;
      b.drive=goal.drive||0;
    }
  }
  const t=now*.001, wave=.024*Math.sin(t*1.78);
  const y=T.waterLevel(b.z)+wave;
  b.root.position.set(b.x,y,b.z);
  b.root.rotation.set(.014*Math.cos(t*1.64),b.yaw,.017*Math.sin(t*1.39));
  const weight=Math.min(1,Math.abs(b.drive)/3);
  for(const side of [-1,1]){
    const oar=b[side];
    oar.rotation.y=side*(1.36*(1-weight)+weight*Math.sin(t*3.7)*.62*Math.sign(b.drive));
    oar.rotation.z=-side*weight*(.25+.154*Math.cos(t*3.7));
  }
  for(const a of b.crew){
    const f=a===b.mine?local:peers.get(a.id)?.f;
    if(!f)continue;
    const d=[0,-1.06,1.06][a.slot]+(a.sit?0:.32);
    f.root.position=V(b.x+Math.sin(b.yaw)*d,y+.126,b.z+Math.cos(b.yaw)*d);
    f.root.rotation.y=b.yaw;
    if(a.sit)T.PoseSeated(f,.392);
    if(a===b.crew[0]){
      f.leftArm.rotation.x=f.rightArm.rotation.x=-.9+weight*.32*Math.sin(t*3.7);
      f.body.rotation.x=.08+weight*.12*Math.sin(t*3.7);
    }
  }
}

export function land(free) {
  let best=null,distance=4.32;
  const test=(x,z)=>{
    const d=Math.hypot(x-boat.x,z-boat.z);
    if(d>=distance)return;
    const p=V(x,0,z);
    if(free(p) && Math.abs(p.y-T.waterLevel(z))<1.34){
      best=[x,z]; distance=d;
    }
  };
  if(Math.abs(boat.z-19)<5)for(let x=35.52;x<39;x+=.36)test(x,19);
  for(let k=-9;k<=9;k++){
    const z=boat.z+k*.33;
    for(const s of [-1,1])for(const extra of [.84,1.35,1.92])
      test(T.RiverCenter(z)+s*(T.riverWidth(z)+extra),z);
  }
  return best;
}
