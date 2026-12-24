import { V, rot, Surface, Block, Joint, Oval, Form, bake, building } from "./render.js";
import * as T from "./town.js";

export const horses = [], activity = { near: false };
export const biteWindow=10000, fishResultDuration=2100;
export function fishingPhase(bite,now){
  return !bite?"idle":now<bite?"waiting":now<=bite+biteWindow?"bite":"expired";
}

let fisherman;
function selectable(root, action) {
  root.action = action;
  for (const mesh of root.getChildMeshes()) {
    mesh.isPickable = true;
    mesh.metadata = action;
  }
}

export function stable() {
  const finish=building([14.1,15.4,2.8,5.4,null,0],{label:"Stable"});
  const straw = Surface("Oat straw", [163,129,73], 2);
  Block("Bedding", V(14,.013,15.4), V(5.6,.026,10.8), straw);
  Block("Rear wall", V(16.9,1.65,15.4), V(.19,3.3,11), T.timber,true);
  for (let i=0;i<4;i++) {
    const z = 10 + 3.6*i;
    for (const x of [11.3,16.8]) {
      Block("Post", V(x,1.73,z),V(.22,3.46,.22),T.timber,true);
      Block("Footing", V(x,.22,z),V(.34,.44,.34),T.stone,true);
    }
    for (const y of [.47,1,3.33])
      Block("Rail",V(14,y,z),V(5.6,.16,.14),T.timber,true);
    if (i===3) break;
    Block("Hay rack",V(16.45,.48,z+1.8),V(.64,.96,2.2),T.timber,true);
    Oval("Hay",null,V(16.45,.98,z+1.8),V(.62,.42,2.1),straw);
    Block("Lintel",V(11.3,3.29,z+1.8),V(.21,.29,3.6),T.timber,true);
  }
  for (const side of [-1,1]) {
    Block("Stable roof",V(14+side*1.61,4,15.4),V(3.6,.17,11.8),T.roof).rotation.z=-side*.394;
    Block("Eaves",V(14+side*3.2,3.28,15.4),V(.18,.22,11.8),T.timber);
  }
  Block("Ridge",V(14,4.67,15.4),V(.24,.18,11.8),T.timber);
  finish();
  const ink=Surface("Mane",[37,27,25],-1);
  for (const [name,color,cloth,z] of [
    ["Sorrel",[147,77,44],T.sage,11.8],
    ["Ash",[174,164,146],T.madder,15.4],
    ["Bay",[90,51,35],T.spruce,19],
  ]) horses.push(horse(name, Surface(name,color,-1), ink, cloth,z));

  fisherman=T.CreateFigure("Fisherman",Surface("Indigo",[48,77,89],2),9);
  fisherman.root.position=V(46.4,0,18.5);
  fisherman.root.rotation.y=-1.25;
  T.people.push(fisherman.root);
  T.merchants.push(fisherman);
  for(let i=0;i<3;i++)
    Block("Cane poles",V(47.15+i*.12,1.18,18.5),V(.036,2.37,.036),T.grain).rotation.z=(i-1)*.07;
  Block("Rod stand",V(47.27,.27,18.5),V(.56,.54,.46),T.timber,true).action={fisher:true};
  bake();
  selectable(fisherman.root,{fisher:true});
  for (const h of horses) selectable(h.root,{horse:h.name});
}

function horse(name,coat,ink,cloth,z) {
  const root=Joint(null,name,V(14,0,z)), body=Joint(root,"Barrel",V());
  root.renderRadius=8;
  root.rotation.y=-Math.PI/2;
  Oval("Rib cage",body,V(0,1.13,0),V(.69,.74,1.65),coat);
  Oval("Chest",body,V(0,1.17,.48),V(.61,.77,.67),coat);
  Oval("Croup",body,V(0,1.19,-.52),V(.69,.72,.72),coat);
  const neck=Joint(body,"Neck",V(0,1.22,.48));
  Form(neck,"Crest",coat,[0,.25,.32],[.48,.17,.235,.18],[.79,.115,.135,.32]);
  Form(neck,"Mane",ink,[.18,.07,.11,-.19],[.56,.077,.105,.03],[.84,.05,.09,.24]);
  const head=Joint(neck,"Poll",V(0,.76,.35));
  head.rotation.x=-.68;
  Form(head,"Face",coat,[-.46,.104,.11],[-.22,.119,.13],[.01,.153,.19],[.14,.095,.11]);
  Oval("Muzzle",head,V(0,-.44,.012),V(.227,.185,.233),ink);
  Oval("Blaze",head,V(0,-.125,.145),V(name==="Bay"?.029:.068,.43,.052),T.linen).rotation.x=.22;
  Oval("Noseband",head,V(0,-.34,0),V(.24,.056,.265),T.leather);
  const tail=Joint(body,"Dock",V(0,1.4,-.8));
  Form(tail,"Tail",ink,[-1,.035,.041,-.25],[-.69,.091,.085,-.21],[-.22,.079,.095,-.13],[0,.057,.061]);
  Oval("Saddle cloth",body,V(0,1.36,-.06),V(.75,.33,.81),cloth);
  Oval("Saddle",body,V(0,1.49,-.02),V(.55,.16,.58),T.leather);
  const reins=Joint(body,"Reins",V());
  const legs=[],straps=[];
  for(const side of [-1,1]) {
    const strap=Joint(reins,"Rein",V());
    Block("Leather strap",V(),V(.018,1,.018),T.leather,false,strap);
    straps.push({side,strap});
    Oval("Ear",head,V(side*.093,.18,-.046),V(.068,.24,.09),coat).rotation.z=-side*.2;
    Oval("Eye",head,V(side*.134,-.027,.079),V(.05,.051,.045),ink);
    Block("Bridle",V(side*.126,-.13,0),V(.026,.46,.031),T.leather,false,head);
    Block("Blanket",V(side*.306,1.25,-.06),V(.047,.39,.7),cloth,false,body);
    Block("Trim",V(side*.306,1.06,-.06),V(.05,.033,.7),T.grain,false,body);
    for(const end of [-1,1]) {
      const thigh=Joint(body,"Upper leg",V(.19*side,1.11,end*.51));
      const shin=Joint(thigh,"Lower leg",V(0,-.51,0));
      Form(thigh,"Muscle",coat,[-.54,.068,.072],[-.35,.092,.107],[-.1,.125,end<0?.204:.156],[.18,.096,.14]);
      Form(shin,"Cannon",ink,[-.46,.055,.062],[-.32,.044,.046],[-.05,.066,.071],[.045,.058,.059]);
      if(side*end>0) Form(shin,"Sock",T.linen,[-.46,.057,.064],[-.28,.05,.052]);
      Form(shin,"Hoof",ink,[-.59,.083,.104,.036],[-.46,.061,.064]);
      legs.push({thigh,shin,end,side});
    }
  }
  const line=Joint(root,"Lead",V());
  Block("Leather lead",V(),V(.019,1,.019),T.leather,false,line);
  line.setEnabled(false);
  return {straps,line,root,name,body,head,reins,tail,neck,legs,phase:0,pace:0,fast:0};
}
export function nearby(test) {
  for (const root of [fisherman.root,...horses.map(h=>h.root)])
    test(root.position.add(V(0,1.15,0)),root.action);
}
export function ride(state,peers,local,dt,now) {
  for(const h of horses) {
    const m=state.horses?.find(v=>v.name===h.name);
    const peer=peers.get(m?.rider);
    const leader=state.leading===h.name?local:m?.led?peer?.f:null;
    const rider=m?.led?null:state.mount===h.name ? local : peer?.f;
    const r=h.root, t=now/1000+h.legs[0].end+(m?.z||0)*.02;
    h.line.setEnabled(!!leader);
    if(leader){
      const p=leader.root.position,q=r.position,old=q.clone();
      const dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz);
      const sample=peer?.samples?.at(-1)?.leadPos;
      if(leader!==local){
        const [x,z,yaw]=Array.isArray(sample)&&sample.length===3&&sample.every(Number.isFinite)&&Math.hypot(sample[0]-p.x,sample[1]-p.z)<5?sample:[m.x,m.z,m.yaw];
        q.copyFrom(BABYLON.Vector3.Lerp(q,V(x,T.floorHeight(x,z),z),Math.min(1,dt*13)));
        r.rotation.y=yaw;
      }else{
        const k=Math.min(Math.max(0,d-1.84),dt*3.3)/Math.max(.001,d);
        if(k>0) for(const [x,z] of [[dx,dz],[dx,0],[0,dz]]){
          if(!x&&!z) continue;
          const a=q.x+x*k,b=q.z+z*k,v=V(a,T.floorHeight(a,b),b);
          if(activity.clearTrail(v,q.y)){q.copyFrom(v);break;}
        }
        const delta=Math.atan2(dx,dz)-r.rotation.y;
        r.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*6);
      }
      const step=BABYLON.Vector3.Distance(old,q);
      h.phase+=step*2.8;
      h.pace+=(Math.min(1,step/dt/3)-h.pace)*Math.min(1,dt*12);
      leader.rightArm.rotation=rot(-28,0,14);
      const a=V(0,1.65,1.03);
      r.computeWorldMatrix(true);
      const hand=p.add(V(.31*Math.cos(leader.root.rotation.y),.96,-.31*Math.sin(leader.root.rotation.y)));
      const end=BABYLON.Vector3.TransformCoordinates(hand,BABYLON.Matrix.Invert(r.getWorldMatrix()));
      const v=end.subtract(a);
      h.line.position=a.add(end).scale(.5);
      h.line.scaling.y=v.length();
      h.line.rotationQuaternion=BABYLON.Quaternion.FromUnitVectorsToRef(V(0,1,0),v.normalize(),new BABYLON.Quaternion());
    }else if (rider) {
      const p=rider.root.position;
      const speed=Math.hypot(p.x-r.position.x,p.z-r.position.z)/dt;
      h.pace+=(Math.min(speed/3,1)-h.pace)*Math.min(1,dt*12);
      h.walk=(h.walk??1)+(Math.min(1,Math.max(0,(5.15-speed)/2.3))-(h.walk??1))*Math.min(1,dt*9);
      const fast=Math.min(1,Math.max(0,(speed-5.35)/2.75));
      h.fast+=(fast-h.fast)*Math.min(1,dt*7);
      h.phase+=Math.min(1,speed*dt*(2.68-1.32*h.fast));
      r.position=p.clone();
      r.rotation.y=rider.root.rotation.y;
    } else {
      h.pace=0;
      if(m) {
        r.position.set(m.x,T.floorHeight(m.x,m.z),m.z);
        r.rotation.y=m.yaw;
      }
    }
    if(!rider)h.fast=0;
    const walk=rider?(h.walk??1):1;
    const g=h.fast*h.pace, cycle=h.phase/(2*Math.PI)%1;
    // Hind pair, fore pair, then suspension. Phase zero is first hind contact.
    const lift=Math.cos(h.phase-5.55);
    const bob=-(.043-.022*walk)*Math.sin(h.phase)**2*h.pace*(1-g)+g*(.071*lift-.065);
    h.body.rotation.x=.061*g*Math.sin(h.phase-1.42);
    h.body.position.z=-1.12*h.body.rotation.x;
    h.body.position.y=bob;
    h.neck.rotation.x=.07*Math.sin(t*1.47)+.06*Math.sin(h.phase*2)*h.pace;
    h.tail.rotation.z=.14*Math.sin(t*2.1)+.08*Math.sin(t*4);
    h.neck.rotation.x+=g*(.19-.105*Math.sin(h.phase));
    h.head.rotation.x=-.68-g*.09*Math.cos(h.phase);
    h.tail.rotation.x=.3*h.pace+g*(.31+.09*Math.sin(h.phase));
    for(const {thigh,shin,end,side} of h.legs) {
      // Diagonal pairs trot together. Fold the carpus and hock in opposite directions.
      // Offset the front feet a quarter cycle for a four-beat walk.
      const phase=h.phase+(side===end?0:Math.PI)+(end>0?walk*Math.PI/2:0);
      const flex=end*(.89-.28*walk)*Math.max(0,Math.cos(phase))*h.pace;
      thigh.rotation.x=-.49*Math.sin(phase)*h.pace-flex*.5;
      shin.rotation.x=flex;
      if(g>0){
        const foot=(cycle+1-(end<0?0:.395)-(side>0?.145:0))%1;
        const stance=.245;
        // Sweep back at ground speed and fold on the return stroke.
        const u=Math.max(0,(foot-stance)/(1-stance));
        const swing=foot<stance?1-2*foot/stance:-Math.cos(Math.PI*u);
        const fold=end*(end>0?1.46:1.21)*Math.sin(Math.PI*u)**2;
        const reach=-.535*swing-.5*fold-h.body.rotation.x;
        thigh.rotation.x+=(reach-thigh.rotation.x)*g;
        shin.rotation.x+=(fold-flex)*g;
      }
    }
    h.reins.setEnabled(!!rider);
    if(!rider) continue;
    T.PoseSeated(rider,1.52+bob);
    rider.leftLeg.rotation=rot(-37,0,-57);
    rider.rightLeg.rotation=rot(-37,0,57);
    rider.leftKnee.rotation=rot(51,0,53);
    rider.rightKnee.rotation=rot(51,0,-53);
    rider.leftArm.rotation=rot(-40,0,-8);
    rider.rightArm.rotation=rot(-40,0,8);
    rider.body.rotation.z+=.036*walk*h.pace*Math.sin(h.phase);
    rider.body.rotation.x+=g*(.39+.06*Math.sin(h.phase));
    rider.body.position.y+=g*(.074-.038*lift);
    rider.body.position.z-=.08*g;
    rider.leftArm.rotation.x-=.44*g;
    rider.rightArm.rotation.x-=.44*g;
    const oneHand=rider.inSaddle && (rider===local?state.hand:peer?.samples?.at(-1)?.item);
    if(oneHand){
      rider.leftArm.rotation=rot(-39+2*Math.sin(h.phase*2)*h.pace,0,4);
      rider.leftElbow.rotation=rot(-48,0,0);
    }
    else rider.leftElbow.rotation=rot(-44,0,0);
    rider.riding=true;
    rider.rightElbow.rotation=rot(-44,0,0);
    // Both straps end in the left palm when the right hand carries an object.
    const inv=BABYLON.Matrix.Invert(h.reins.computeWorldMatrix(true));
    const point=(node,v)=>BABYLON.Vector3.TransformCoordinates(v,node.computeWorldMatrix(true).multiply(inv));
    for(const {side,strap} of h.straps){
      const bit=point(h.head,V(side*.126,-.31,.04));
      const palm=point(oneHand||side<0?rider.leftElbow:rider.rightElbow,V(0,-.308,0));
      const span=palm.subtract(bit);
      strap.position=bit.add(palm).scale(.5);
      strap.scaling.y=span.length();
      strap.rotationQuaternion=BABYLON.Quaternion.FromUnitVectorsToRef(V(0,1,0),span.normalize(),new BABYLON.Quaternion());
    }
  }
}
