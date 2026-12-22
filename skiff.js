import { V, Joint, Block, Surface, bake } from "./render.js";
import * as T from "./town.js";

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const boat={x:33,z:19,yaw:0,drive:0,spin:0,slip:0,crew:[],stamp:-1};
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
  box("Painted bow",0,.61,1.96,.52,.072,.29,T.madder);
  box("Bow cap",0,.664,2.14,.4,.052,.13,T.grain);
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
    boat.drive=boat.spin=boat.slip=0;
  }
  boat.stamp=b.stamp;
}

// Heading belongs to the helmsman. The river limits hull clearance only.
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const follow = (value,target,rate,dt) =>
  value + (target-value) * -Math.expm1(-rate*dt);
const axis = n => Math.sign(n)*clamp((Math.abs(n)-.105)/.895,0,1);

function clearance(z,s,c) {
  const center=T.RiverCenter(z);
  const margin=T.riverWidth(z)-1.53;
  let west=center-margin, east=center+margin;
  // Sample the beam, shoulders and stems against the changing banks.
  for(const d of [-2.19,-1.3,0,1.3,2.19]){
    const at=z+c*d;
    const bank=T.riverWidth(at)-(.81-.62*(d/2.19)**2)-.32;
    const mid=T.RiverCenter(at)-s*d;
    west=Math.max(west,mid-bank);
    east=Math.min(east,mid+bank);
  }
  // Leave room for the stone vault, timber piers, mill and jetty piles.
  for(const bridge of T.crossings){
    const outer=Math.max(0,Math.abs(z-bridge.z)-bridge.half-3.15);
    const gap=1.04+.84*outer;
    west=Math.max(west,center-gap);
    east=Math.min(east,center+gap);
  }
  const gap=2.22-1.36*Math.abs(s)+Math.max(0,Math.abs(z+110)-4)*.8;
  west=Math.max(west,36.25-gap);east=Math.min(east,36.25+gap);
  const dock=33.42-Math.max(0,2.28*Math.abs(s)-1.39)
    +Math.max(0,Math.abs(z-19)-3.58)*1.16;
  const wheel=center+margin-1.55*clamp((6-Math.abs(z-93.15))*.5,0,1);
  return [west,Math.min(east,dock,wheel)];
}

export function row(x,z,dt){
  const b=boat;
  const helm=axis(x), power=axis(z);
  const steering=helm*(.6+.4*Math.abs(helm));
  // Opposing strokes allow a pivot even at rest. Backing water brakes
  // faster than coasting. Small substeps keep turns consistent on mobile.
  const steps=Math.ceil(dt*90);
  for(let i=0;i<steps;i++){
    const h=dt/steps;
    const rate=1.68-.032*b.drive*b.drive;
    b.spin=follow(b.spin,steering*rate,helm?6.4:10,h);
    if(Math.abs(b.spin)<.001)b.spin=0;
    const delta=b.spin*h;
    b.yaw=wrap(b.yaw+delta);
    const s=Math.sin(b.yaw), c=Math.cos(b.yaw);
    const target=power*(power<0?2.15:4.2)*(1-.26*Math.abs(steering));
    const drag=!power?1.47:power*b.drive<0?3.9:2.1;
    // Retain momentum across a turn, with more drag across the keel.
    const forward=b.drive*Math.cos(delta)+b.slip*Math.sin(delta);
    b.slip=(b.slip*Math.cos(delta)-b.drive*Math.sin(delta))*Math.exp(-5.1*h);
    b.drive=follow(forward,target,drag,h);
    if(Math.abs(b.drive)<.008 && !power)b.drive=0;
    if(Math.abs(b.slip)<.004)b.slip=0;
    const vx=s*b.drive+c*b.slip, vz=c*b.drive-s*b.slip;
    let next=clamp(b.z+vz*h,-1554,1518);
    if(T.punt?.crossing && Math.abs(next+110)<4.5 && Math.abs(next+110)<Math.abs(b.z+110))next=b.z;
    const [west,east]=clearance(next,s,c);
    const nx=clamp(b.x+vx*h,west,east);
    // Absorb the blocked component, leaving the boat free to turn or back off.
    if(Math.abs(nx-b.x-vx*h)>1e-7 || Math.abs(next-b.z-vz*h)>1e-7){
      const dx=vx>0?clamp((nx-b.x)/h,0,vx):clamp((nx-b.x)/h,vx,0);
      const dz=(next-b.z)/h;
      b.drive=dx*s+dz*c;
      b.slip=dx*c-dz*s;
    }
    b.x=nx;
    b.z=next;
  }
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
      b.yaw=wrap(b.yaw+wrap(goal.yaw-b.yaw)*k);
      b.spin=goal.spin||0;
      b.drive=goal.drive||0;
    }
  }
  const t=now*.001, wave=.024*Math.sin(t*1.78);
  const y=T.waterLevel(b.z)+wave;
  b.root.position.set(b.x,y,b.z);
  b.root.rotation.set(.014*Math.cos(t*1.64),b.yaw,.017*Math.sin(t*1.39));
  const weight=Math.min(1,Math.abs(b.drive)/3+Math.abs(b.spin)*.6);
  const stroke=side=>clamp(b.drive/3-side*b.spin*.69,-1,1);
  for(const side of [-1,1]){
    const oar=b[side];
    oar.rotation.y=side*(1.36*(1-weight)+stroke(side)*Math.sin(t*3.7)*.62);
    oar.rotation.z=-side*weight*(.25+.154*Math.cos(t*3.7));
  }
  for(const a of b.crew){
    const f=a===b.mine?local:peers.get(a.id)?.f;
    if(!f)continue;
    const d=[0,-1.06,1.06][a.slot]+(a.sit?0:.32);
    f.root.position=V(b.x+Math.sin(b.yaw)*d,y+.126,b.z+Math.cos(b.yaw)*d);
    const fishing=Number.isFinite(f.fishHeading);
    f.afloat=true;
    f.root.rotation.y=fishing?f.fishHeading:b.yaw;
    if(a.sit)T.PoseSeated(f,.392);
    if(a===b.crew[0]&&!fishing){
      f.leftArm.rotation.x=-.9+stroke(-1)*.32*Math.sin(t*3.7);
      f.rightArm.rotation.x=-.9+stroke(1)*.32*Math.sin(t*3.7);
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
