import {SHEAR_MS,sheepClock,occupied} from "./shearing.js";
import {attackPace} from "./nourishment.js";
import {finds,specimen} from "./gather.js";
import {homes,lieDown,routines} from "./life.js";
import { V, rot, Joint, Surface, bake, Block, Form, Oval } from "./render.js";
import * as T from "./town.js";
import { world, interpolate } from "./network.js";
import { audio } from "./audio.js";
const { Vector3: Vec, Quaternion: Q } = BABYLON;
export const clamp = (x) => Math.max(0, Math.min(x, 1)),
  smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
export function turn(a, b, k) {
  let d = b - a;
  return a + Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, k);
}
export function traveler(id,appearance=null) {
  let f = T.CreateFigure(
    "Traveler",
    Surface("Blue wool coat", [66, 78, 94], 2),
    parseInt(id.slice(0, 8), 16) || 1,appearance,
  );
  bake();
  return f;
}
// Keep camera aim unless a nearby swordsman is already in front.
export function retreatYaw(camera,pos,peers,now){
  let best=5,aim=camera;
  for(const peer of peers){
    const p=peer.samples.at(-1),q=peer.f?.root.position;
    if(!q||now-peer.last>2200||p?.item?.sku!=="sword"||p.seat||p.sleeping||p.aboard||Math.abs(q.y-pos.y)>.85)continue;
    const dx=q.x-pos.x,dz=q.z-pos.z,d=Math.hypot(dx,dz);
    const forward=(dx*Math.sin(camera)+dz*Math.cos(camera))/d;
    const score=d+3*(1-forward);
    if(d>.1&&forward>.65&&score<best){best=score;aim=Math.atan2(dx,dz)}
  }
  return aim;
}
export function backstep(from,to,yaw){
  return (to.x-from.x)*Math.sin(yaw)+(to.z-from.z)*Math.cos(yaw)<-.0001;
}
// Side 3 is a straight point attack. Side 0 remains the overhead cut.
export const bladeDuration=(power,side)=>side===3?570+930*power:630+720*power;
export const impactDelay=power=>275+90*power;
// Sword coordinates relative to the fighter, metres from the pelvis.
// Positive phases carry the edge beyond the midline on an unopposed cut.
export function edge(side,phase,drive=0){
  const across=Math.abs(side)===1;
  const angle=phase*(across?1.43:1.25);
  const s=Math.sin(angle),c=Math.cos(angle);
  return {
    x:.075-(across?side*.23*s:0), y:.42+(across?-.08*s:(side===2?1:-1)*.25*s),
    z:.53+.07*drive-.16*s*s,
    pitch:Math.PI/2+(across?.08:side===2?-angle:angle),
    roll:across?side*angle:0
  };
}
export const sweepSpan=power=>134+power*24;
export function contactForce(cut,along){
  const leverage=.32+.68*smooth((along-.15)/.59);
  return clamp((.15+.78*cut.power+.24*(cut.drive||0))*leverage)*attackPace(cut);
}
// Integrate the path between updates. Keep a separate cursor per target so
// slow frames and late movement packets never skip the middle of a swing.
export const strikeDelay=cut=>(impactDelay(cut.power)-(cut.side===3?54:0)-(cut.quick?60:0))/attackPace(cut);
function pointPath(phase,power){
  const extension=1-smooth(Math.abs(phase)/1.12);
  return {x:.025,y:.39,z:.34+(.36+.148*power)*extension,pitch:Math.PI/2,roll:0};
}
export function sweep(cut,attacker,defender,guard,now,tracker,key){
  if(cut?.mode!=="cut"||tracker[key]===cut.at)return;
  const thrust=cut.side===3,mid=cut.at+strikeDelay(cut),span=(thrust?98:sweepSpan(cut.power))/attackPace(cut);
  if(now<mid-span*.62||now>cut.at+620/attackPace(cut))return;
  const cursor=key+"Cursor",previous=tracker[cursor];
  const from=previous?.at===cut.at?previous.time:mid-span*.62;
  const end=Math.min(now,mid+span*.62);
  tracker[cursor]={at:cut.at,time:end};
  if(end>=mid+span*.62)tracker[key]=cut.at;
  const dx=defender.x-attacker.x,dz=defender.z-attacker.z;
  const sin=Math.sin(attacker.yaw),cos=Math.cos(attacker.yaw);
  const x=dx*cos-dz*sin,z=dx*sin+dz*cos;
  if(z<.38||z>(thrust?2.06:1.86))return;
  const n=Math.max(1,Math.ceil((end-from)/10));
  for(let j=0;j<=n;j++){
    const time=from+(end-from)*j/n,phase=(time-mid)/span;
    const e=thrust?pointPath(phase,cut.power):edge(cut.side,phase,cut.drive);
    const ux=-Math.sin(e.roll),uz=Math.cos(e.roll)*Math.sin(e.pitch);
    const along=Math.max(.13,Math.min(1.02,((x-e.x)*ux+(z-e.z)*uz)/(ux*ux+uz*uz)));
    const y=.86+e.y+along*Math.cos(e.roll)*Math.cos(e.pitch)
      +elevation(attacker,time)-elevation(defender,time);
    const gap=Math.hypot(x-e.x-along*ux,z-e.z-along*uz,Math.max(0,y-1.57,.53-y));
    if(gap>(thrust?.182:.245))continue;
    let result=bladeContact(attacker,defender,guard,time,cut.side,cut.power);
    // A matched pair meets before either edge can score a hit.
    if(result==="hit"&&guard?.mode==="cut"&&cut.power>=.72&&guard.power>=.72&&
       Math.abs(cut.power-guard.power)<.18&&Math.abs(mid-guard.at-strikeDelay(guard))<=65&&
       Math.abs(elevation(attacker,time)-elevation(defender,time))<.32&&
       bladeContact(defender,attacker,null,time))result="lock";
    if(!result)continue;
    tracker[key]=cut.at;
    const age=time-(guard?.changed??guard?.at);
    const perfect=result==="parry"&&age>=0&&age<=145;
    return {result,perfect,force:contactForce(cut,along),at:cut.at,phase,time,side:cut.side};
  }
}
export function bladeContact(attacker,defender,guard,impact,side=0,power=0){
  const x=defender.x-attacker.x,z=defender.z-attacker.z,d=Math.hypot(x,z);
  if(!d||d>(side===3?2.06:1.85)||(x*Math.sin(attacker.yaw)+z*Math.cos(attacker.yaw))<.69*d)return;
  const cover=side===3?0:Math.abs(side)===1?-side:side;
  const easing=guard?.mode==="lower"&&impact-guard.at<=135;
  const active=guard?.mode==="guard"||easing;
  if(active&&-(x*Math.sin(defender.yaw)+z*Math.cos(defender.yaw))>.17*d){
    const start=easing?guard.since:guard.at;
    const change=guard.changed??start;
    if(start<=impact+50&&change<=impact+50){
      if(guard.auto)return power>=2/3&&impact-start>600?"partial":"block";
      if((guard.side??0)!==cover)return "partial";
      return !easing&&impact-change<=395?"parry":"block";
    }
  }
  return "hit";
}
// Relative to the original standing position. Pitch, hip height, setback,
// left and right heel advances, arm sweep, arm spread, head pitch.
const fallKeys=[
 [0,0,.86,0,0,0,.07,.1,0],
 [145,-.24,.79,-.075,0,.08,-.55,.56,-.14],
 [370,-.05,.51,-.26,0,.24,-.83,.9,.23],
 [595,-.62,.19,-.41,.18,.29,.42,.67,.31],
 [805,-1.54,.166,-.43,.27,.29,.08,.77,.15],
 [945,-1.42,.173,-.43,.27,.29,-.07,.72,.22],
 [1160,-1.55,.164,-.43,.27,.29,-.04,.69,.04],
 [3140,-1.55,.164,-.43,.27,.29,-.04,.69,.04],
 [3520,-1.18,.17,-.43,.25,-.14,.08,.59,.35],
 [3910,-.12,.202,-.42,.2,-.15,.62,.37,.3],
 [4240,.57,.314,-.32,-.12,.09,.25,.28,.12],
 [4560,.66,.529,-.17,-.12,.09,-.91,.26,-.12],
 [4920,.16,.811,-.02,-.04,.04,-.3,.13,-.07],
 [5160,0,.86,0,0,0,.07,.1,0]
];
export const fallDuration=fallKeys.at(-1)[0];
export function recover(f,now){
  if(!f.downAt||f.inSaddle)return;
  const t=Math.max(0,now-f.downAt);
  if(t>=fallDuration){f.downAt=0;return}
  const i=fallKeys.findIndex(row=>row[0]>t),a=fallKeys[i-1],b=fallKeys[i];
  const u=smooth((t-a[0])/(b[0]-a[0]));
  let [,pitch,height,z,l,r,arm,spread,nod]=a.map((v,j)=>v+u*(b[j]-v));
  const stumble=smooth(t/320)*(1-smooth((t-340)/360));
  const flank=Math.abs(f.fallSide)===1?f.fallSide:0;
  if(flank){
    l+=flank*.095*stumble;r-=flank*.095*stumble;
    spread+=.18*stumble;
  }else if(f.fallSide===0){
    // Drop onto the flexed rear leg before rolling back.
    pitch+=.49*stumble;height-=.118*stumble;
    l-=.34*stumble;r-=.21*stumble;arm+=.37*stumble;
  }
  f.body.position.set(.13*flank*stumble,height,z);
  f.body.rotation.set(pitch,.43*flank*stumble,-.23*flank*stumble);
  f.head.rotation.x=nod;
  f.cape.rotation.set(0,0,0);
  f.release=0;f.stroking=true;
  // Solve each knee from the pelvis to its planted boot. The feet slide
  // forward on impact and tuck back separately for the push to standing.
  for(const [j,leg,knee,shoulder,elbow,heel] of [
    [0,f.leftLeg,f.leftKnee,f.leftArm,f.leftElbow,l],
    [1,f.rightLeg,f.rightKnee,f.rightArm,f.rightElbow,r]]){
    const dy=height-.06*Math.cos(pitch)-.072,dz=heel-z+.06*Math.sin(pitch);
    const half=Math.acos(clamp(Math.hypot(dy,dz)/.728));
    const thigh=-Math.atan2(dz,dy)-half;
    leg.rotation.set(thigh-pitch,0,0);
    knee.rotation.set(2*half,0,0);
    f.boots[j].rotation.x=Math.min(0,thigh+2*half)*.88-thigh-2*half;
    shoulder.rotationQuaternion=elbow.rotationQuaternion=null;
    shoulder.rotation.set(arm,0,(j?1:-1)*spread);
    elbow.rotation.set(-.28-.45*Math.max(0,-arm),0,0);
  }
}

// A leisurely breaststroke: reach and glide, outsweep, catch and pull,
// recover the hands while folding the heels, then kick and close the legs.
// Coordinates for the palms live in torso space so the arms actually reach
// in the direction of travel rather than simply rotating like paddles.
// [hand width, height, depth, thigh pitch, knee flex, thigh spread, ankle,
//  chest lift] at evenly spaced instants in a closed stroke cycle.
const breaststroke=[
  [.13,.94,.22, -.02,.08,.035,-.05,0],
  [.19,.93,.21, -.02,.08,.035,-.05,0],
  [.49,.81,.19, -.06,.12,.06,-.06,.24],
  [.64,.57,.22, -.14,.32,.12,-.12,.76],
  [.42,.39,.32, -.38,.92,.28,-.37,1],
  [.17,.48,.34, -.48,1.30,.39,-.55,.85],
  [.12,.76,.28, -.31,.84,.49,-.33,.42],
  [.13,.94,.22, -.05,.17,.42,-.08,.10],
  [.13,.94,.22,  .02,.08,.14,-.06,0],
  [.13,.94,.22, -.02,.08,.035,-.05,0],
];
function strokeSample(phase){
  const t=phase*breaststroke.length,i=Math.floor(t),u=t-i,n=breaststroke.length;
  const a=breaststroke[(i+n-1)%n],b=breaststroke[i%n],c=breaststroke[(i+1)%n],d=breaststroke[(i+2)%n];
  // Periodic cubic interpolation avoids a stop or jerk at phase boundaries.
  return b.map((v,j)=>v+.5*u*(c[j]-a[j]+u*(2*a[j]-5*v+4*c[j]-d[j]+u*(3*(v-c[j])+d[j]-a[j]))));
}
export function swimPose(f,water,dt,speed=f.groundSpeed||0){
  const target=water?.swim||0;
  const prev=f.swimWeight??target;
  f.swimWeight=prev+(target-prev)*(1-Math.exp(-dt*9));
  if(Math.abs(f.swimWeight-target)<.003)f.swimWeight=target;
  const weight=f.swimWeight;
  if(weight<.001){f.swimMotion=0;return}
  const moving=clamp(speed/1.15);
  f.swimMotion=(f.swimMotion||0)+(moving-(f.swimMotion||0))*(1-Math.exp(-dt*5));
  const motion=f.swimMotion;
  f.swimCycle=((f.swimCycle||0)+dt*(.47+.24*motion))%1;
  const phase=f.swimCycle,beat=phase*Math.PI*2;
  const [width,reach,depth,thigh,knee,splay,ankle,lift]=strokeSample(phase);
  const mix=(a,b,w)=>a+(b-a)*w,lerp=(a,b)=>mix(a,b,weight);
  const pitch=mix(.11,1.27-.24*lift,motion);
  f.body.position.y=lerp(f.body.position.y,mix(.535+.018*Math.sin(beat*2),.85+.075*lift,motion));
  f.body.position.z=lerp(f.body.position.z,.065*lift*motion);
  f.body.rotation.x=lerp(f.body.rotation.x,pitch);
  f.body.rotation.y=lerp(f.body.rotation.y,.025*Math.sin(beat)*(1-motion));
  f.body.rotation.z=lerp(f.body.rotation.z,.025*Math.cos(beat));
  f.head.rotation.x=lerp(f.head.rotation.x,-.91*pitch+.035*Math.sin(beat));
  f.cape.rotation.x=lerp(f.cape.rotation.x,-.12-.08*motion+.055*Math.sin(beat-.9));
  f.cape.rotation.z=lerp(f.cape.rotation.z,.025*Math.sin(beat-.7));
  for(const [i,leg,joint] of [[0,f.leftLeg,f.leftKnee],[1,f.rightLeg,f.rightKnee]]){
    const side=i?1:-1;
    // Idle swimmers scull with the hands and alternate small supporting kicks.
    const scull=beat+i*.46,kick=.5+.5*Math.sin(beat+i*Math.PI);
    const x=mix(.43+.12*Math.cos(scull),width,motion);
    const y=mix(.25+.07*Math.sin(scull),reach,motion);
    const z=mix(.24+.10*Math.sin(scull+.7),depth,motion);
    reachPalm(f,V(side*x,y,z),!i,weight,V(side*.92,-.65,-.32));
    leg.rotation.set(lerp(leg.rotation.x,mix(-.24+.13*kick,thigh,motion)),0,
      lerp(leg.rotation.z,side*mix(.16+.08*kick,splay,motion)));
    joint.rotation.set(lerp(joint.rotation.x,mix(.48+.37*kick,knee,motion)),0,0);
    f.boots[i].rotation.x=lerp(f.boots[i].rotation.x,mix(.13,ankle,motion));
  }
  f.swimArms=true;
  f.stroking=true;
}
export function millGesture(f,job,now){
 if(!job||!Number.isFinite(job.start)||!Number.isFinite(job.duration))return;
 const t=(now-job.start)/job.duration;if(t<0||t>1)return;
 const w=smooth(t/.22)*smooth((1-t)/.22);
 const pour=job.op==="mill_load";
 if(job.op==="mix_dough"){
   const knead=.5-.5*Math.cos(t*Math.PI*10),press=w*knead;
   reachPalm(f,V(.14,.17+.07*(1-knead),.44+.07*press),false,w);
   reachPalm(f,V(-.14,.17+.07*(1-knead),.44+.07*press),true,w);
   f.body.rotation.x+=.22*w+.10*press;f.head.rotation.x=.27*w;
 }else if(job.op==="bake_bread"){
   reachPalm(f,V(.12,.25,.36+.25*w),false,w);
   reachPalm(f,V(-.12,.25,.36+.25*w),true,w);
   f.body.rotation.x+=.20*w;f.head.rotation.x=.14*w;
 }else if(pour){
   // Raise the sheaf/sack with both hands, tilt forward after the lift,
   // hold it there for a beat, then bring the arms back down.
   const lifted=smooth(t/.30)*smooth((1-t)/.25),tip=smooth((t-.22)/.26)*smooth((.86-t)/.22);
   const shake=tip*.032*Math.sin(t*42);
   reachPalm(f,V(.17,.40+.23*lifted,.36+.13*tip),false,w);
   reachPalm(f,V(-.14,.42+.19*lifted,.39+.12*tip+shake),true,w);
   if(f.prop)f.prop.rotationQuaternion=Q.FromEulerVector(V(.58+1.24*tip,0,.16*w+shake));
   f.body.rotation.x+=.15*tip;f.head.rotation.x=.22*tip;
 }else if(job.op==="mill_start"||job.op==="mill_stop"){
   const pull=smooth((t-.23)/.44),direction=job.op==="mill_start"?1:-1;
   reachPalm(f,V(.23+direction*.08*pull,.39-direction*.16*pull,.49-.07*pull),false,w);
   f.body.rotation.x+=.10*w;f.head.rotation.x=.07*w;
 }else{
   const bend=smooth(t/.27)*smooth((1-t)/.20);
   reachPalm(f,V(.24,.18+.10*(1-bend),.43+.08*bend),false,w);
   reachPalm(f,V(-.17,.21,.38+.09*bend),true,w*.8);
   f.body.rotation.x+=.23*bend;f.head.rotation.x=.18*bend;
 }
 f.release=0;f.stroking=true;f.millArms=true;
}
export const chopBeat=1160;
export function actors(dt, now,viewer) {
  let t = now / 1000;
  T.Time.time = t;
  T.Time.deltaTime = dt;
  // The waterwheel and its linked gearing are updated together by millFrame.
  routines(dt,now,viewer,world.state?.baker);
  T.bakeryFrame(world.state,now);
  // Let the camera frustum and depth buffer determine visibility.
  for (let [id, peer] of world.peers) {
    if (performance.now() - peer.last > 6500) {
      peer.f?.root.dispose();
      world.peers.delete(id);
      continue;
    }
    let p = interpolate(peer.samples, now);
    const wet=!p.mount&&!p.aboard&&!p.leading&&!p.sleeping&&!p.seat?T.waterContact(p.x,p.z,p.water===true):null;
    const v=V(p.x,wet?wet.y:T.towerBase(p.x,p.z)?p.stairY:T.indoorHeight(p.x,p.z,p.loft?2.2:0),p.z);
    peer.master=p.master;
    if (!peer.f) {
      peer.f = traveler(id,peer.identity?.appearance);
      peer.f.root.position = v;
    }
    let f = peer.f,
      r = f.root;
    let prev = r.position;
    // Rejoin at the confirmed location after a long gap or a teleport.
    const reset=peer.rejoined || Vec.DistanceSquared(prev,v)>16;
    r.position = reset?v:Vec.Lerp(prev,v,1-Math.exp(-dt*19));
    peer.rejoined=false;
    r.rotation.y = turn(r.rotation.y, p.yaw, dt * 14);
    const pace=Number.isFinite(p.sprint)?clamp(p.sprint):0;
    f.sprint=p.mount||p.aboard?0:reset?pace:(f.sprint||0)+(pace-(f.sprint||0))*(1-Math.exp(-dt*18));
    T.Animate(f, reset||p.aboard ? 0 : clamp(Vec.Distance(prev,r.position)/dt/2.25),!reset&&!p.mount&&p.item?.sku==="sword"&&backstep(prev,r.position,p.yaw));
    if(p.seat)peer.seatHeight=p.seat;
    peer.sitting=reset?+!!p.seat:clamp((peer.sitting||0)+(p.seat?1:-1)*dt*2.2);
    if(peer.sitting&&!p.aboard&&!p.mount)T.PoseSeated(f,peer.seatHeight,smooth(peer.sitting));
    peer.afloat=p.aboard?p:null;
    const bed=p.sleeping && homes.find(h=>h.id===p.sleeping);
    if(bed) lieDown(f,bed,t);
    f.casting = !!p.cast;
    f.fishBite=p.fishBite;f.fishResult=p.fishResult;
    f.fishHeading=p.item?.sku==="rod"?(p.aboard&&Number.isFinite(p.fishYaw)?p.fishYaw:p.yaw):null;
    f.afloat=!!p.aboard;
    if(p.master){
      f.bind=p.master.student;
      f.checkBlade=p.master.bind?.result!=="hit"?p.master.bind:null;
    }
    const lease=p.item?.sku==="shears"?Object.values(world.state?.fleece||{}).find(s=>s.holder===id&&occupied(s,now)):null;
    f.shearing=lease?{start:lease.start,duration:world.state?.shearRules?.duration??SHEAR_MS}:null;
    f.blade=p.blade;f.reading=!!p.reading;f.chopping=p.chopping??null;f.chopPace=p.chopPace??1;
    f.inSaddle=!!p.mount;
    f.saddleItem=p.item;
    f.saddleStart=p.started;
    if(Number.isFinite(f.chopping)){
      const beat=Math.floor((now-f.chopping)*(f.chopPace||1)/chopBeat-.87);
      if(beat>=0 && f.lastStroke!==beat)audio.cue("axeBite",.62*(1-Vec.Distance(f.root.getScene().activeCamera?.position??v,v)/21));
      f.lastStroke=beat;
    }
    f.downAt=p.downAt;f.fallSide=p.fallSide;
    f.engaged=p.engaged;f.wear=p.wear;
    f.advance=dt>0?Math.max(-1,Math.min(1,((r.position.x-prev.x)*Math.sin(p.yaw)+(r.position.z-prev.z)*Math.cos(p.yaw))/(dt*2.25))):0;
    f.lateral=dt>0?Math.max(-1,Math.min(1,((r.position.x-prev.x)*Math.cos(p.yaw)-(r.position.z-prev.z)*Math.sin(p.yaw))/(dt*2.25))):0;
    f.audible=viewer&&Vec.DistanceSquared(viewer,r.position)<64;
    if(!p.mount&&!p.aboard){
      const swimming=(wet?.swim||0)>.28;
      hold(f, swimming?null:p.item, swimming?null:p.started, now, false);
      millGesture(f,p.millWork,now);
      if(!p.downAt&&!bed&&!p.aboard&&!p.seat&&(p.jump||p.support)){
        const state=p.jump&&jumpPhase(p.jump,now);
        if(state)jumpPose(f,p.jump,state);
        if(p.support)f.body.position.y+=Math.max(0,p.support-(state?.height||0));
      }
      recover(f,now);
      if(!p.aboard&&!p.sleeping&&!p.seat&&!p.downAt)swimPose(f,wet,dt,reset?0:Math.hypot(r.position.x-prev.x,r.position.z-prev.z)/Math.max(.001,dt));
      else f.swimMotion=f.swimWeight=0;
    }else f.swimMotion=f.swimWeight=0;
  }
}
export function portion(item, started, now) {
  return (finds[item.sku] && !finds[item.sku][2]) || ["flint","egg","mint","sage","meat","sword","axe","map","fish","rod","gold"].includes(item.sku)
    ? 1
    : clamp(
        (item.remaining - (started ? now - started : 0)) /
          ((item.sku === "ale" || item.sku==="liqueur") ? 180000 : 40000),
      );
}
export function prop(item, parent, p, fraction) {
  let root = Joint(parent, item.sku, p),
    sku = item.sku;
  if(sku==="map"){
    const leaf=Joint(root,"Folded vellum",V(-.22,0,0));
    Block("Parchment",V(),V(.44,.009,.31),T.linen,false,leaf);
    for(let j=-2;j<=2;j++){
      Block("Ink",V(.02+.023*Math.sin(j),.006,j*.05),V(.13,.003,.012),T.leather,false,leaf);
    }
    Block("Seal",V(.14,.007,-.09),V(.045,.004,.046),T.madder,false,leaf);
    if(!parent)leaf.position.x=0;
  } else if(sku==="flint"){
    Oval("Flint",root,V(-.04,0,0),V(.102,.06,.079),T.paving);
    Block("Striker",V(.035,0,0),V(.135,.021,.029),T.iron,false,root);
    for(const s of [-1,1])Block("Hook",V(.035+s*.058,.021,0),V(.018,.05,.025),T.iron,false,root);
  } else if(sku==="egg"){
    Oval("Shell",root,V(0,-.012,0),V(.122,.142,.122),T.linen);
    Oval("Egg crown",root,V(0,.021,0),V(.109,.129,.109),T.linen);
    root.scaling.x=.22+.78*fraction;
  } else if(sku==="mint"||sku==="sage"){
    const m=sku==="mint"?T.sage:T.spruce;
    Block("Herb stems",V(),V(.016,.24,.016),m,false,root);
    for(let i=0;i<4;i++)for(const side of [-1,1])
      Oval(sku,root,V(side*.035,.01+i*.035,0),V(.048,.095,.026),m).rotation.z=-side*.8;
    Block("Twine",V(0,-.036,0),V(.027,.017,.027),T.grain,false,root);
  } else if(sku==="stew"){
    Oval("Earthenware",root,V(),V(.21,.11,.21),T.leather);
    Oval("Broth",root,V(0,.04,0),V(.177,.032,.177),T.grain);
    for(let j=-1;j<=1;j++)Oval("Vegetables",root,V(j*.04,.055,j?.02:-.035),V(.035,.019,.03),j?T.sage:T.madder);
    root.scaling.x=.22+.78*fraction;
  } else if(sku==="liqueur"){
    Oval("Green flask",root,V(0,-.025,0),V(.125,.16,.125),T.spruce);
    Block("Neck",V(0,.06,0),V(.042,.085,.042),T.sage,false,root);
    Oval("Lip",root,V(0,.102,0),V(.058,.018,.058),T.grain);
    Oval("Wax seal",root,V(0,-.02,-.061),V(.047,.047,.011),T.madder);
    root.liquid=Joint(root,"Cordial",V(0,-.04+.1*fraction,0));
    Oval("Amber band",root.liquid,V(),V(.128,.009,.128),T.grain);
  } else if(sku==="pie"){
    Oval("Pie crust",root,V(),V(.19,.085,.17),T.leather);
    Oval("Pastry lid",root,V(0,.022,0),V(.195,.064,.176),T.grain);
    for(let j=-1;j<=1;j++)
      Block("Steam slit",V(j*.035,.053-Math.abs(j)*.005,0),V(.009,.005,.041),T.leather,false,root).rotation.y=.42;
    root.scaling.x=.22+.78*fraction;
  } else if(sku==="cookedMeat"){
    Oval("Roast",root,V(),V(.27,.105,.18),T.leather);
    Oval("Crust",root,V(0,.026,0),V(.26,.068,.17),T.timber);
    for(const x of [-.065,0,.065])
      Block("Char",V(x,.057-Math.abs(x)*.09,0),V(.012,.01,.10),T.iron,false,root).rotation.y=.32;
    root.scaling.x=.22+.78*fraction;
  } else if(sku==="meat"){
    Oval("Venison",root,V(),V(.27,.105,.18),T.madder);
    Oval("Fat",root,V(.012,-.025,0),V(.28,.061,.19),T.linen);
    Oval("Marrow",root,V(.044,.049,0),V(.052,.012,.043),T.linen);
  } else if(sku==="sword"){
    Form(root,"Double edged blade",T.paving,[.12,.035,.009],[.58,.028,.007],[.89,.019,.005],[1.02,.001,.001]);
    for(const side of [-1,1]){
      Block("Fuller",V(0,.405,.008*side),V(.014,.54,.003),T.iron,false,root);
      Block("Quillon",V(.077*side,.113,0),V(.165,.023,.028),T.iron,false,root).rotation.z=side*.09;
    }
    Block("Leather grip",V(0,-.012,0),V(.038,.22,.034),T.leather,false,root);
    for(let j=0;j<7;j++)Block("Grip binding",V(0,-.095+j*.03,0),V(.04,.005,.036),T.iron,false,root);
    Oval("Disc pommel",root,V(0,-.144,0),V(.087,.084,.048),T.iron);
    if(!parent)root.rotation.z=1.57;
  } else if(sku==="shears"){
    // One forged iron bow, two spring arms and opposed inward edges.
    root.jaws=[];
    for(let j=0;j<9;j++){
      const a=Math.PI+j*Math.PI/8,b=a+Math.PI/8;
      const mid=(a+b)/2;
      if(j===8)break;
      const segment=Block("Bow spring",V(.049*Math.cos(mid),-.065+.049*Math.sin(mid),0),V(.022,.031,.020),T.iron,false,root);
      segment.rotation.z=mid;
    }
    for(const sign of [-1,1]){
      const jaw=Joint(root,"Spring arm",V(sign*.048,-.065,0));
      root.jaws.push(jaw);
      Block("Forged arm",V(-sign*.005,.056,0),V(.024,.127,.019),T.iron,false,jaw).rotation.z=sign*.07;
      const edge=Form(jaw,"Triangular shear blade",T.paving,[.111,.028,.008],[.174,.023,.006,0],[.25,.012,.005],[.294,.001,.001]);
      edge.position.x=sign*.018;
      Block("Dark spine",V(sign*.028,.174,0),V(.013,.12,.017),T.iron,false,jaw).rotation.z=sign*.11;
      jaw.rotation.z=-sign*.22;
    }
    if(!parent)root.rotation.x=Math.PI/2;
  } else if(sku==="axe"){
    Block("Ash haft",V(0,.15,0),V(.046,.81,.045),T.timber,false,root);
    Block("Poll",V(0,.487,.02),V(.087,.115,.18),T.iron,false,root);
    for(let j=0;j<5;j++)Block("Forged edge",V(0,.49-j*.007,.104+.028*j),V(.067-.012*j,.119+.021*j,.033),j===4?T.paving:T.iron,false,root);
    for(let j=0;j<5;j++)Block("Grip",V(0,-.2+j*.04,0),V(.052,.035,.054),T.leather,false,root);
    if(!parent)root.rotation.z=1.57;
  } else if (sku==="log"){
    Block("Split oak",V(),V(1.14,.19,.19),T.timber,false,root);
    for(const sign of [-1,1])Block("Cut end",V(sign*.571,0,0),V(.006,.166,.166),T.grain,false,root);
  } else if(finds[sku]){
    specimen(root,sku,!!item.wild,item.id,item);
    if(!parent && !item.wild && ["branch","feather","chamomile","flower"].includes(sku))root.rotation.x=Math.PI/2;
    root.scaling.x*=.22+.78*fraction;
  } else if (sku === "rod") {
    if(!parent){
      Form(root,"Hazel",T.grain,[-.23,.018,.018],[.28,.016,.016],[2.45,.006,.006]);
      Form(root,"Grip",T.leather,[-.23,.023,.023],[.15,.023,.023]);
      for(const y of [.18,1.15,2.39])Form(root,"Binding",T.iron,[y,.018,.018],[y+.034,.018,.018]);
      root.rotation.x=Math.PI/2;
    }else{
      // Articulated taper: contiguous short sections bend progressively
      // toward the tip; the line stays attached to its real moving endpoint.
      Form(root,"Grip",T.leather,[-.23,.023,.023],[.15,.023,.023]);
      Form(root,"Hazel base",T.grain,[-.23,.018,.018],[.28,.016,.016]);
      root.rodJoints=[];
      const count=8,len=(2.45-.28)/count;
      let previous=root;
      for(let j=0;j<count;j++){
        const section=Joint(previous,"Flexible hazel",V(0,j?len:.28,0));
        const radius=.016-.010*j/count,next=.016-.010*(j+1)/count;
        Form(section,"Hazel section",T.grain,[-.003,radius,radius],[len+.003,next,next]);
        if(j===3||j===7)Form(section,"Binding",T.iron,[len-.04,next+.003,next+.003],[len-.009,next+.003,next+.003]);
        root.rodJoints.push(section);previous=section;
      }
      root.rodTip=Joint(previous,"Rod tip",V(0,len,0));
      root.line=Joint(root,"Fishing line",V(0,2.45,0));
      Block("Thread",V(0,.5,0),V(.007,1,.007),T.linen,false,root.line);
      root.float=Joint(root,"Float",V());
      Oval("Cork",root.float,V(),V(.084,.13,.084),T.madder);
      root.landed=prop({sku:"fish",id:"hooked-trout"},root,V(),1);
      root.line.setEnabled(false);root.float.setEnabled(false);root.landed.setEnabled(false);
    }
  } else if (sku === "fish" || sku==="cookedFish") {
    const roasted=sku==="cookedFish";
    if(roasted)root.scaling.z=.22+.78*fraction;
    Oval("Trout",root,V(),V(.094,.164,.38),roasted?T.timber:T.sage);
    Oval("Belly",root,V(0,-.034,.01),V(.088,.107,.31),roasted?T.grain:T.linen);
    for (const side of [-1,1]) {
      Oval("Tail",root,V(0,side*.04,-.205),V(.034,.072,.137),roasted?T.leather:T.madder).rotation.x=side*.52;
      Oval("Eye",root,V(.033*side,.019,.127),V(.019,.021,.021),T.iron);
    }
  } else if (sku === "ale") {
    Form(
      root,
      "Tankard",
      T.leather,
      [-0.076, 0.058, 0.058],
      [0.064, 0.077, 0.077],
      [0.07, 0.063, 0.063],
      [-0.05, 0.05, 0.05],
    );
    for (let y of [-0.059, 0.046])
      Form(root, "Hoop", T.iron, [y, 0.077, 0.077], [y + 0.012, 0.077, 0.077]);
    Block(
      "Handle",
      V(0.091, 0, 0),
      V(0.021, 0.09, 0.026),
      T.leather,
      false,
      root,
    );
    for (let y of [-0.04, 0.04])
      Block(
        "Handle",
        V(0.08, y, 0),
        V(0.044, 0.014, 0.025),
        T.leather,
        false,
        root,
      );
    root.liquid = Joint(root, "Ale", V(0, -0.04 + 0.1 * fraction, 0));
    Oval("Foam", root.liquid, V(), V(0.129, 0.011, 0.129), T.grain);
  } else if (sku === "gold")
    Oval("Coin", root, V(), V(0.119, 0.021, 0.119), T.grain);
  else {
    if (sku === "cheese")
      Block("Cheese", V(), V(0.135, 0.065, 0.095), T.grain, false, root);
    else
      Oval(
        "Serving",
        root,
        V(),
        sku === "bread" ? V(0.18, 0.115, 0.13) : V(0.099, 0.103, 0.095),
        sku === "bread" ? T.grain : T.madder,
      );
    root.scaling.x = 0.22 + 0.78 * fraction;
  }
  bake();
  return root;
}
// The elbow joint is 27.4 cm from the shoulder. The centre of the palm
// sits another 30.8 cm down the forearm, in the figure's local space.
function reachPalm(f, palm, left=false, weight=1, pole=null) {
  const shoulder=left?f.leftArm:f.rightArm, joint=left?f.leftElbow:f.rightElbow;
  const upper = 0.274,
    lower = 0.308;
  const reach = palm.subtract(shoulder.position);
  const distance = Math.max(
    0.05,
    Math.min(upper + lower - 0.002, reach.length()),
  );
  const axis = reach.normalize();
  const along = (upper ** 2 - lower ** 2 + distance ** 2) / (2 * distance);
  const bend = pole??V(left?-.78:.78, -1, -0.24);
  bend.subtractInPlace(axis.scale(Vec.Dot(axis, bend))).normalize();
  const elbow = axis
    .scale(along)
    .add(bend.scale(Math.sqrt(Math.max(0, upper ** 2 - along ** 2))));
  // Do not normalize the elbow position in place before solving the wrist.
  const wrist = axis.scale(distance).subtract(elbow);
  const aim = (v) =>
    Q.FromUnitVectorsToRef(Vec.Down(), v.normalizeToNew(), new Q());
  const arm = aim(elbow),
    fore = aim(wrist);
  const relative=Q.Inverse(arm).multiply(fore);
  shoulder.rotationQuaternion=weight<1?Q.Slerp(Q.FromEulerVector(shoulder.rotation),arm,weight):arm;
  joint.rotationQuaternion=weight<1?Q.Slerp(Q.FromEulerVector(joint.rotation),relative,weight):relative;
  return fore;
}
function rotate(v, q) {
  return v.rotateByQuaternionToRef(q, V());
}
// A broken item effect on one player must not stop anyone's render loop.
export function hold(f, item, start, now, local) {
  const action = item ? item.id + "/" + item.sku + "/" + start : "";
  if (f.failedAction && f.failedAction === action) return;
  f.failedAction = null;
  try {
    animateItem(f, item, start, now, local);
  } catch (error) {
    console.error("Item animation paused", error);
    f.failedAction = action;
    f.prop?.setEnabled(false);
    f.held = null;
    f.release = 0;
    f.lift = f.tip = 0;
    f.head.rotation.x = 0;
    if (local && typeof window !== "undefined")
      window.dispatchEvent(new Event("item-animation-error"));
  }
}
function animateItem(f, item, start, now, local) {
  const frac = item ? portion(item, start, now) : 0;
  if (!frac) item = null;
  const dt = Math.min(0.067, T.Time.deltaTime || 0.016);
  const changed = f.held !== item?.id || f.heldSku !== item?.sku || (item?.sku==="keyRing"&&f.heldKeyCount!==item.keyCount);
  if (changed || f.servingStart !== start) {
    if (local) audio.stopMouthSound();
    f.sound = null;
    f.servingStart = start;
  }
  if (changed) {
    f.swordPose=null;f.stance=0;
    f.unfold=0;
    f.prop?.dispose();
    f.held = item?.id;
    f.heldSku = item?.sku;
    f.heldKeyCount=item?.keyCount;
    f.prop = item ? prop(item, f.rightElbow, V(), frac) : null;
  }
  f.head.rotation.x = 0;
  if(!f.inSaddle || item)f.rightElbow.rotation = rot(-16-(item?0:53*(f.runWeight||0)), 0, 0);
  if (!item) {
    // Ease back into the current walking or sitting pose after releasing.
    f.lift = f.tip = 0;
    f.release = Math.max(0, (f.release || 0) - dt / 0.34);
    if (f.release && f.lastArm) {
      const weight = smooth(f.release);
      f.rightArm.rotationQuaternion = Q.Slerp(
        Q.FromEulerVector(f.rightArm.rotation),
        f.lastArm,
        weight,
      );
      f.rightElbow.rotationQuaternion = Q.Slerp(
        Q.FromEulerVector(f.rightElbow.rotation),
        f.lastElbow,
        weight,
      );
      f.head.rotation.x = f.lastNod * weight;
    }
    return;
  }
  if(item.sku==="map"){
    f.unfold=clamp((f.unfold||0)+dt*(f.reading?1.25:-1.8));
    const k=smooth(f.unfold), spread=smooth((k-.22)/.78);
    const hand=f.inSaddle
      ?V(.36-.025*k,.16+.255*k+.011*Math.sin(now*.006),.21+.19*k)
      :V(.29-.07*k,.06+.31*k+.008*k*Math.sin(now*.002),.19+.24*k);
    const fore=reachPalm(f,hand);
    const width=.115+.325*spread;
    if(!f.inSaddle)reachPalm(f,hand.subtract(V(width,0,0)),true,smooth(k*2));
    f.stroking=!f.inSaddle;
    f.prop.position=V(0,-.308,0);
    f.prop.scaling.x=width/.44;
    f.prop.rotationQuaternion=Q.Inverse(fore).multiply(Q.FromEulerVector(V(-1.2+.66*k,0,0)));
    f.head.rotation.x=k*(.39+.03*Math.sin(now*.002));
    f.release=0;
    return;
  }
  if(item.sku==="sword"){
    const m=f.blade, pace=m?.mode==="cut"||m?.mode==="wind"?attackPace(m):1, t=m?Math.max(0,now-m.at)*pace:0;
    const power=m?.power||0,cut=m?.mode==="cut";
    // Extend the preparation before contact, then accelerate through the cut.
    const point=m?.side===3&&(cut||m.mode==="wind");
    const delay=cut?strikeDelay(m)*pace:0;
    if(cut&&f.sounded!==m.at&&t>=delay-173&&t<delay+30&&(local||f.audible)){
      f.sounded=m.at;
      audio.cue(point?"pointRush":power<.45?"flick":"cleave",(local?.75:.51)*(.68+.32*power));
    }
    const stance=f.stance=(f.stance||0)+((f.engaged&&!f.inSaddle?1:0)-(f.stance||0))*(1-Math.exp(-dt*6));
    const tired=smooth(((f.wear||0)-.25)/.75)*stance;
    const breath=Math.sin(now*.0035+f.breath)+tired*.56*Math.sin(now*.007+f.breath);
    const rest=stance*(m?0:1);
    const swingTime=cut?Math.max(0,t-delay+195):0;
    const wind=m?.mode==="wind"?smooth(t/300):cut?
      (1-smooth((swingTime-55)/190))*smooth((power*1350+2*t)/300):0;
    // Reconstruct the same load from the replicated start time and carry it into release.
    const load=wind*(cut?power:clamp(t*(m?.pace??1)/1350));
    const miss=cut&&f.overreach?.at===m.at&&f.bind?.at!==m.at?f.overreach.extra*pace:0;
    const recovery=cut?smooth((swingTime-315)/(bladeDuration(power,m.side)+miss-delay-120)):0;
    const extend=point&&cut?smooth((t-delay+184)/171)*(1-smooth((t-delay-30)/(190+power*230))):0;
    const slash=point?extend:cut?smooth((swingTime-50)/225)*(1-recovery):0;
    const guard=m?.mode==="guard"?smooth(t/125):m?.mode==="lower"?(1-smooth(t/210))*smooth((power*1350+t)/125):0;
    const struck=m?.mode==="stun"&&m.hit;
    const force=struck?.25+.75*power:0;
    const phase=m?.mode==="stun"?clamp(t/m.length):0;
    const recoil=m?.mode==="stun"?(struck?smooth(phase/.19)*(1-smooth((phase-.23)/.77)):Math.sin(Math.PI*phase)):0;
    const shock=force*recoil,twist=m?.side===-1?-1:1;
    const buckle=struck?force*smooth(phase/.39)*(1-smooth((phase-.4)/.6)):0;
    const active=Math.min(1,wind+slash+guard+recoil);
    // Blend the previous pose into each new target. Keep the swing itself
    // fast, but carry the arms and knees through turns and interruptions.
    const prev=f.swordPose;
    const k=prev?1-Math.exp(-dt*(cut?32:18)):1;
    const blend=(old,value)=>old==null?value:old+(value-old)*k;
    const weight=blend(prev?.weight,Math.max(active,.7*stance));
    const lean=blend(prev?.lean,.19*slash-.12*recoil-.39*shock+.26*buckle+.06*guard-.16*load);
    const knees=blend(prev?.knees, .46*active+.32*slash+.29*load+.72*buckle);
    const planted=1-smooth(f.stride/.42);
    if(weight>.002&&planted&&!f.inSaddle){
      const hips=f.body.position.clone(),angles=[f.leftLeg,f.rightLeg,f.leftKnee,f.rightKnee].map(j=>j.rotation.x);
      T.bend(f,lean*planted,knees*planted);
      f.body.position=Vec.Lerp(hips,f.body.position,planted);
      [f.leftLeg,f.rightLeg,f.leftKnee,f.rightKnee].forEach((j,i)=>j.rotation.x=angles[i]+(j.rotation.x-angles[i])*planted);
    }
    const stepWeight=Math.max(stance,extend);
    if(stepWeight>.002&&!f.inSaddle){
      const reach=point?extend*(.7+.55*power):slash*Math.max(0,m?.drive||0);
      fencingStep(f,stepWeight,tired,breath,reach,active);
      if((local||f.audible)&&f.advance<-.56&&!f.retreating&&now>(f.scrapeAt||0)){
        audio.cue("bootSkid",local?.61:.38);f.scrapeAt=now+850;
      }
      f.retreating=f.advance<-.33;
    }
    if(struck){
      f.body.rotation.y+=twist*.39*shock;
      f.body.rotation.z+=twist*.15*shock;
      if(f.inSaddle)f.body.rotation.x-=.28*shock;
      else f.body.position.z-=.19*buckle;
    }
    const hand=f.inSaddle?V(.43+.05*wind-.08*guard,.26+.49*wind-.09*slash+.27*guard,.14+.27*slash+.18*guard):V(.31+.05*wind-.41*slash-.10*guard,.16+.56*wind+.15*slash+.36*guard+.1*recoil,
      .24-.12*wind+.20*slash+.17*guard-.13*recoil);
    hand.y+=rest*(.142+.014*breath-.093*tired);
    hand.z+=rest*.12;
    hand.x-=rest*.065;
    const side=m?.side??0;
    const lateral=Math.abs(side)===1;
    const low=side===2;
    // Keep the rein hand free. A lateral cut crosses the body, while
    // the high and rising cuts travel in a near-vertical plane.
    const raised=wind+guard;
    const follow=cut&&f.bind?.at===m.at&&f.bind.result!=="hit"?.26:1;
    const torque=blend(prev?.torque,(lateral?side:low?-.55:.55)*(.34*wind-(.21+.14*power)*slash*follow));
    f.body.rotation.y+=point?.18*wind-.38*extend:torque;
    if(point&&!f.inSaddle){
      f.body.position.z+=(.045+.068*power)*extend;
      f.body.rotation.x+=.10*extend;
    }
    f.body.rotation.x+=(low?.13:-.05)*wind;
    const sign=lateral?side:0;
    const targetX=f.inSaddle?.29:.09;
    hand.x+=(targetX+.27*sign-hand.x)*raised;
    hand.x+=(targetX-.24*sign-hand.x)*slash;
    hand.y+=((low?.04:lateral?.39:.73)-hand.y)*raised;
    hand.y+=((low?.55:lateral?.35:.15)-hand.y)*slash;
    hand.x+=(lateral?sign*.145:.075)*load;
    hand.y+=(low?-.105:lateral?.17:.13)*load;
    hand.z+=.08*guard-.23*load;
    hand.x+=.19*shock;
    hand.y+=.19*shock-.23*buckle;
    // A checked blade yields at the wrist before the torso settles.
    const check=f.checkBlade;
    if(check){
      const age=now-check.time;
      if(age>300)f.checkBlade=null;
      const jolt=Math.sin(Math.PI*clamp(age/300))*(.32+.68*check.force);
      hand.z-=.158*jolt;
      hand.y-=.078*jolt;
      f.body.rotation.x-=.105*jolt;
      f.body.rotation.y+=(check.side===-1?-1:1)*.14*jolt;
    }
    // Carry the finishing line through recovery without restarting the pose.
    const finish=cut&&(f.bind?.at!==m.at||f.bind.result==="hit")?Math.sin(Math.PI*recovery):0;
    hand.x-=.15*sign*finish;
    hand.y+=(low?.19:lateral?.045:-.11)*finish;
    if(f.rebound?.partial){
      const jolt=Math.sin(Math.PI*clamp((now-f.rebound.at)/270));
      f.body.rotation.x-=.18*jolt;
      hand.z-=.12*jolt;
    }
    // On a bind, reverse the blade along its own line and lift it clear.
    const bound=cut&&f.bind?.at===m.at&&f.bind.result!=="hit";
    const span=point?98:sweepSpan(power);
    // Compensate for the smoothing of the wrist as the blade crosses centre.
    const raw=(t-delay+16)/span;
    const locked=bound&&f.bind.result==="lock";
    const age=bound?now-f.bind.time:0;
    const press=locked?smooth(age/65)*(1-smooth((age-165)/135)):0;
    f.body.rotation.x+=press*.16;
    const bounce=bound?(.83+.43*f.bind.force)*smooth((age-(locked?185:35))/130):0;
    const phaseCut=bound?Math.max(-.86,(locked?0:f.bind.phase)-.48*bounce):Math.min(1,raw);
    const path=cut?edge(side,phaseCut,m.drive):null;
    const pathWeight=!point&&cut?smooth((raw+1.35)/.67)*(1-recovery):0;
    if(point){
      const prep=wind*(1-extend);
      hand.set(.30-.04*extend+.035*prep+.20*bounce,.18+.13*prep+.20*extend,
        .25-.13*prep-.09*load+.42*extend-.12*bounce);
      if(f.inSaddle)hand.x+=.16;
    }
    if(pathWeight){
      const inv=Q.Inverse(Q.FromEulerVector(f.body.rotation));
      const local=rotate(V(path.x+(f.inSaddle?.16:0),path.y+.12*bounce+.07*press,path.z+.06*press),inv);
      Vec.LerpToRef(hand,local,pathWeight,hand);
    }
    const handBlend=prev?Math.min(k,dt*(cut?6.8:4.3)/Math.max(.001,Vec.Distance(prev.grip,hand))):1;
    const grip=prev?Vec.Lerp(prev.grip,hand,handBlend):hand;
    const fore=reachPalm(f,grip);
    f.prop.position=V(0,-.308,0);
    const pitch=.65+rest*(.13+.037*breath+.24*tired)+((low?2.35:lateral?.36:-.55)-.65)*wind+
      ((low?.58:lateral?1.42:2.04)-.65)*slash+((low?2.67:lateral?.26:.19)-.65)*guard-.55*recoil+(low?.72:lateral?-.48:-.83)*load;
    const roll=.34*sign*finish-.38*(1-active)+(lateral?sign*(-1.28*wind+1.16*slash-.48*guard):1.32*guard)+
      (f.inSaddle?-.24:0);
    let desired=Q.FromEulerVector(V(pitch,lateral?sign*(.42*wind-.56*slash+.72*load):-.12,roll));
    if(point){
      const pointAim=Q.FromEulerVector(V(Math.PI/2-.07*(1-extend),0,.085*(1-extend)-.74*bounce));
      desired=Q.Slerp(Q.FromEulerVector(V(.65,-.12,-.38)),
        Q.Inverse(Q.FromEulerVector(f.body.rotation)).multiply(pointAim),
        cut?1-smooth((t-delay-70)/(bladeDuration(power,3)-delay-70)):wind);
    }
    if(pathWeight){
      const aim=Q.FromEulerVector(V(path.pitch-.23*bounce-.55*press,0,path.roll+.38*press));
      desired=Q.Slerp(desired,Q.Inverse(Q.FromEulerVector(f.body.rotation)).multiply(aim),pathWeight);
    }
    if(m?.mode==="stun"&&!m.hit&&m.side===3){
      const deflect=smooth(t/95)*(1-smooth((t-105)/235));
      desired=Q.Slerp(desired,Q.FromEulerVector(V(1.25,0,-1.02)),deflect);
    }
    const arc=prev?2*Math.acos(clamp(Math.abs(Q.Dot(prev.angle,desired)))):0;
    const angle=prev?Q.Slerp(prev.angle,desired,Math.min(k,dt*(cut?21:13)/Math.max(.001,arc))):desired;
    const offHand=V(-.26-.12*slash,.26+.1*guard+.12*wind,.27-.17*slash+.13*load);
    if(point)offHand.z-=.14*extend;
    const support=prev?Vec.Lerp(prev.support,offHand,k):offHand;
    const nod=blend(prev?.nod,rest*(.105*tired+.017*breath)-.09*slash+.14*recoil-.39*shock+.24*buckle);
    f.swordPose={weight,lean,knees,grip,angle,support,nod,torque};
    f.prop.rotationQuaternion=Q.Inverse(fore).multiply(angle);
    f.lastArm=f.rightArm.rotationQuaternion;f.lastElbow=f.rightElbow.rotationQuaternion;
    f.release=1;f.lastNod=nod;
    if(weight>.002&&!f.inSaddle){
      f.stroking=true;
      reachPalm(f,support,true,weight);
      f.head.rotation.x=nod;
    }
    return;
  }
  if(item.sku==="shears"){
    const job=f.shearing,age=job?now-job.start:-1,active=age>=0&&age<job.duration+350;
    const weight=active?smooth(age/450)*smooth(Math.max(.2,(job.duration-age)/350)):0;
    const beat=age/720,stroke=.5-.5*Math.cos(beat*2*Math.PI);
    const snip=active?smooth((stroke-.25)/.48):0;
    if(active){
      T.bend(f,.87*weight,1.53*weight);
      f.head.rotation.x=.24*weight;f.stroking=true;
    }
    const grip=active?V(.15+.10*Math.sin(beat*.72),-.115+.035*stroke,.39+.095*stroke):V(.34,.105,.31);
    const fore=reachPalm(f,grip);
    if(active)reachPalm(f,V(-.17,-.07,.44),true,weight);
    f.prop.position=V(0,-.308,0);
    f.prop.rotationQuaternion=Q.Inverse(fore).multiply(Q.FromEulerVector(V(active?1.22+.23*stroke:.55,active?.18*Math.sin(beat*.72):0,0)));
    for(const [i,jaw] of f.prop.jaws.entries())jaw.rotation.z=(i===0?1:-1)*(.22-.48*snip);
    if(active&&age>400&&Math.floor(beat)!==f.shearBeat&&stroke>.5){
      f.shearBeat=Math.floor(beat);
      if(local||f.audible)audio.cue("shearSnip",local?.58:.32);
    }
    if(!active)f.shearBeat=null;
    return;
  }
  if(item.sku==="log"||item.sku==="axe"){
    const log=item.sku==="log",swing=!log&&f.chopping!=null;
    const phase=swing?Math.max(0,(now-f.chopping)*(f.chopPace||1)/chopBeat)%1:0;
    const lift=smooth((phase-.07)/.51),drive=smooth((phase-.58)/.29);
    const high=lift-drive, recoil=.055*Math.sin(Math.PI*clamp((phase-.87)/.13));
    const angle=log?0:swing?1.31-1.94*high-recoil:.54;
    const grip=log?V(.25,.17,.33):swing?V(.035+.21*high,.21+.55*high+recoil,.465-.31*high):V(.36,.14,.31);
    const fore=reachPalm(f,grip);
    if(log||swing)f.stroking=true;
    const spacing=.12+.085*high;
    if(log||swing)reachPalm(f,log?V(-.25,.17,.33):grip.add(V(-.047,-spacing*Math.cos(angle),-spacing*Math.sin(angle))),true);
    if(swing){
      // Counter-rotate the hips and ankles to preserve sole contact.
      T.bend(f,.31-.36*high-recoil,.80-.46*high);
      f.head.rotation.x=-.16+.25*high;
    }
    f.prop.position=V(0,-.308,0);
    f.prop.rotationQuaternion=Q.Inverse(fore).multiply(Q.FromEulerVector(V(angle,0,0)));
    if(log)f.prop.position.addInPlace(rotate(V(-.25,0,0),Q.Inverse(fore)));
    return;
  }
  if(item.sku==="smallChest"||item.sku==="largeChest"){
    const large=item.sku==="largeChest",w=large?.94:.58;
    const palm=V(Math.min(.39,w*.39),-.008,.34),fore=reachPalm(f,palm);
    if(!f.inSaddle){f.stroking=true;reachPalm(f,V(-palm.x,palm.y,palm.z),true);}
    f.prop.position=V(0,-.308,0).add(rotate(V(-palm.x,-.018,.09),Q.Inverse(fore)));
    f.prop.rotationQuaternion=Q.Inverse(fore).multiply(Q.FromEulerVector(V(0,0,0)));
    f.release=0;
    return;
  }
  if (item.sku==="flint" || item.sku==="egg" || item.sku==="mint" || item.sku==="sage" || item.sku==="meat" || item.sku==="rod" || item.sku==="fish" || (finds[item.sku] && !finds[item.sku][2])) {
    const rod=item.sku==="rod", cast=rod && f.casting;
    const prop=f.prop;
    const age=rod&&f.fishResult?(now-f.fishResult.at)/1000:-1;
    const result=age>=0&&age<2.1?f.fishResult:null;
    const bite=!!(cast&&f.fishBite&&now>=f.fishBite&&now-f.fishBite<=10000);
    const fight=bite?smooth((now-f.fishBite)/230)*(.80+.16*Math.sin(now*.011)+.08*Math.sin(now*.023)):0;
    const pull=result?smooth(age/.32)*(1-smooth((age-1.24)/.86)):0;
    const snap=result&&!result.caught?.30*Math.sin(age*17)*Math.exp(-age*3.5):0;
    f.castWeight=clamp((f.castWeight||0)+dt*(cast||result&&age<1.25?1.7:-2.4));
    const k=smooth(f.castWeight);
    const tension=Math.max(0,fight*(1-pull)+pull*(result?.caught?.68:.35)+snap);
    const stress=Math.min(1,Math.max(fight,pull));
    const angle=rod?.33+.9*k+.025*Math.sin(now*.003)-.54*stress+.12*snap:0;
    const palm=f.inSaddle?V(.39,.21,.22):V(.28-.07*stress,.16+.12*k+.23*pull,.27+.11*k-.13*stress);
    if(rod&&stress>.002){
      // Hips and knees brace against the tug. Boat anglers keep their
      // deck/seated contact rather than assuming a standing land pose.
      if(!f.afloat)T.bend(f,-.13*stress,.46*stress);
      else f.body.rotation.x-=.13*stress;
      f.head.rotation.x=.13*stress-.15*pull;
      f.stroking=true;
      reachPalm(f,V(palm.x-.10,palm.y+.16,palm.z+.12),true,stress);
    }
    const inverse=Q.Inverse(reachPalm(f,palm));
    prop.position=V(0,-.308,0);
    prop.rotationQuaternion=inverse.multiply(Q.FromEulerVector(V(angle,0,0)));
    if(rod){
      for(let j=0;j<prop.rodJoints.length;j++)
        prop.rodJoints[j].rotation.x=tension*(.035+.019*j);
      const target=(cast&&k>.86||result&&age<1.75)&&T.cachedCastTarget(f,f.root.position,f.fishHeading??f.root.rotation.y,!!f.afloat)?.clone();
      prop.line.setEnabled(!!target);
      prop.float.setEnabled(!!target&&!(result?.caught&&age>.22));
      prop.landed.setEnabled(!!target&&!!result?.caught&&age>.22);
      if(target){
        target.y+=.018+.019*Math.sin(now*.004)-fight*(.08+.08*Math.sin(now*.017));
        if(result){
          const lift=smooth(age/(result.caught?1.15:.58));
          const origin=f.root.position,heading=f.root.rotation.y;
          const side=result.caught?.54:.18;
          const close=V(origin.x+Math.sin(heading)*.70+Math.cos(heading)*side,
            origin.y+1.12,origin.z+Math.cos(heading)*.70-Math.sin(heading)*side);
          target.copyFrom(Vec.Lerp(target,close,lift));
          target.y+=.37*Math.sin(lift*Math.PI)+(result.caught?.07*Math.sin(age*29):0);
        }
        const matrix=BABYLON.Matrix.Invert(prop.computeWorldMatrix(true));
        const cork=Vec.TransformCoordinates(target,matrix);
        prop.rodTip.computeWorldMatrix(true);
        prop.line.position=Vec.TransformCoordinates(prop.rodTip.getAbsolutePosition(),matrix);
        prop.float.position=cork;
        if(result?.caught){
          prop.landed.position=cork.add(V(0,-.12,0));
          prop.landed.rotation.set(.68*Math.sin(age*27),age*8,.85*Math.sin(age*25));
        }
        const line=cork.subtract(prop.line.position);
        prop.line.scaling.y=Math.max(.001,line.length());
        prop.line.rotationQuaternion=Q.FromUnitVectorsToRef(Vec.Up(),line.normalize(),new Q());
      }
    }
    f.release=0;
    return;
  }
  const drink = (item.sku === "ale" || item.sku==="liqueur");
  const elapsed = start ? Math.max(0, (now - start) / 1000) : 0;
  const interval = drink ? 20 : 8,
    phase = elapsed % interval;
  const up = drink ? 1.26 : 0.94,
    lower = drink ? 3.66 : 1.57;
  const pulse = (a, b, c, d) =>
    smooth((phase - a) / (b - a)) * (1 - smooth((phase - c) / (d - c)));
  const liftTarget = start ? pulse(0, up, lower, lower + 1.04) : 0;
  const tipTarget = start && drink ? pulse(1.08, 1.91, 3.16, 3.81) : 0;
  const follow = (old, target) =>
    old == null ? target : old + (target - old) * (1 - Math.exp(-dt * 14));
  const lift = (f.lift = follow(f.lift, liftTarget)),
    tip = (f.tip = follow(f.tip, tipTarget));
  const chew =
    start && !drink ? pulse(1.28, 1.58, 3.76, 4.56) * Math.sin(phase * 13) : 0;
  const nod = drink ? 2 * lift - 10 * tip : 7 * lift + 1.1 * chew;
  f.head.rotation.x = rot(nod, 0, 0).x;
  f.body.rotation.x += rot(drink ? -3 * tip : 2 * lift, 0, 0).x;
  const mouth = f.head.position.add(
    rotate(
      V(0, -0.029 * f.head.scaling.y, 0.111),
      Q.FromEulerVector(f.head.rotation),
    ),
  );
  // Lead with the rim, then tip around it. Keep food in front of the lips.
  const orientation = Q.FromEulerVector(
    rot(drink ? -(33 + 17 * (1 - frac)) * tip : 8 * lift, 0, 0),
  );
  const contact = drink
    ? item.sku==="liqueur"?V(0,.105,0):V(0, 0.07, -0.07)
    : V(0, 0.012, item.sku === "bread" ? -0.061 : -0.044);
  const grip = drink
    ? item.sku==="liqueur"?V(.048,-.012,0):V(0.091, 0, 0)
    : V(0.036 * frac, -(item.sku === "cheese" ? 0.052 : 0.068), 0.014);
  const offset = rotate(grip, orientation);
  const target = mouth.subtract(rotate(contact, orientation)).add(offset);
  const palm = Vec.Lerp(f.inSaddle?V(.36,.21,.26):V(0.286, 0.154, 0.265), target, lift);
  palm.x += 0.044 * Math.sin(lift * Math.PI);
  palm.z += 0.094 * Math.sin(lift * Math.PI);
  const fore = reachPalm(f, palm);
  const inverse = Q.Inverse(fore);
  f.prop.position = V(0, -0.308, 0).subtract(rotate(offset, inverse));
  f.prop.rotationQuaternion = inverse.multiply(orientation);
  if (drink) f.prop.liquid.position.y = -0.04 + 0.1 * frac;
  else if(item.sku==="cookedFish")f.prop.scaling.z=.22+.78*frac;
  else if (item.sku !== "gold") f.prop.scaling.x = 0.22 + 0.78 * frac;
  f.lastArm = f.rightArm.rotationQuaternion;
  f.lastElbow = f.rightElbow.rotationQuaternion;
  f.lastNod = f.head.rotation.x;
  f.release = 1;
  const cycle = Math.floor(elapsed / interval);
  const cue = drink ? 1.85 : 1.08;
  if (
    local &&
    start &&
    phase >= cue &&
    phase < cue + 0.42 &&
    f.sound !== cycle
  ) {
    f.sound = cycle;
    audio.VillageMouthSound(drink ? 0 : item.sku === "apples" ? 1 : 2);
  }
}

// Follow the animated spine, lifting the palm slightly on the return stroke.
export function strokeBack(f,a,t){
  const weight=smooth(t/.28)*smooth((1-t)/.25);
  const cycle=4*Math.PI*clamp((t-.26)/.52);
  const lift=Math.max(0,-Math.sin(cycle));
  T.bend(f,(a.cat?1.19:.89)*weight,(a.cat?1.96:1.29)*weight);
  f.head.rotation.x=-.19*weight;
  f.cape.rotation.x-=f.body.rotation.x*.7;
  f.stroking=true;
  const back=Vec.TransformCoordinates(V(0,(a.cat?.185:.235)+lift*.055,.055+.135*Math.cos(cycle)),a.body.computeWorldMatrix(true));
  reachPalm(f,Vec.TransformCoordinates(back,f.body.computeWorldMatrix(true).clone().invert()),true,weight);
}

// Walk the short arc between the anvil, hearth and quenching tub.
export function workForge(f,now,listener,talk=null,clock=now){
 const t=(clock%29000)/1000;
 const pulse=(a,b,c,d)=>smooth((t-a)/(b-a))-smooth((t-c)/(d-c));
 const heat=pulse(0,1.7,6,7.7),cool=pulse(17,18.55,20.5,22);
 const walk=pulse(0,.3,1.45,1.7)+pulse(6,6.3,7.45,7.7)+pulse(17,17.3,18.25,18.55)+pulse(20.5,20.8,21.7,22);
 const p=f.root.position;
 if(talk&&Number.isFinite(talk.x+talk.y+talk.z))p.set(talk.x,talk.y,talk.z);
 else p.set(13.78-.39*heat+.29*cool,0,42.06+.69*heat-.43*cool);
 const dist=Vec.Distance(listener,p),gain=clamp(1-dist/30)**2;
 const rest=pulse(22,22.9,27.8,28.98),attend=rest*clamp((4.5-dist)/2);
 const yaw=Math.PI-1.8*heat-.86*cool;
 f.root.rotation.y=talk?turn(f.root.rotation.y,Math.atan2(talk.tx-p.x,talk.tz-p.z),T.Time.deltaTime*7):turn(f.root.rotation.y,Math.atan2(listener.x-p.x,listener.z-p.z),attend);
 T.Animate(f,talk?0:.58*walk);
 const blows=[8.49,9.32,10.08,10.99,12.69,13.55,14.33,15.28,16.13];
 let lift=0,impact=9;
 for(const b of blows){
  const u=t-b;
  lift+=smooth((u+.64)/.44)*(1-smooth((u+.20)/.2));
  if(u>=0)impact=Math.min(impact,u);
 }
 if(!talk&&t>=f.forgeTime&&t-f.forgeTime<.3){
  if(blows.some(b=>b>f.forgeTime&&b<=t))audio.cue("anvil",gain*.78);
  if([2.1,3.73,5.12].some(b=>b>f.forgeTime&&b<=t))audio.cue("bellows",gain);
  if(f.forgeTime<18.82&&t>=18.82)audio.cue("hiss",gain);
 }
 f.forgeTime=t;
 if(talk)lift=0;
 const dip=talk?0:pulse(18.55,18.9,19.9,20.4);
 f.body.rotation.x+=.09-.16*lift+.17*dip-.11*rest;
 f.head.rotation.x=.29-.24*rest-.12*lift;
 f.head.rotation.y=talk?0:.13*Math.sin(t*2.3)*(1-attend);
 const grip=(tool,left,point,angle)=>{
   const fore=reachPalm(f,point,left);
   tool.position.set(0,-.308,0);
   tool.rotationQuaternion=Q.Inverse(fore).multiply(Q.FromEulerVector(V(angle,0,0)));
 };
 const idle=talk?1:Math.max(heat,cool,rest,walk);
 grip(f.hammer,false,V(.14+.19*idle,.301+.409*lift-.18*idle,.267-.10*lift-.14*idle),-1.21*lift+.84*idle);
 grip(f.tongs,true,V(-.052-.128*idle,.18+.037*Math.sin(4*t)*heat-.055*dip,.118+.152*heat+.062*cool),.30*dip-.19*rest);
 for(const [i,s] of f.sparks.entries()){
  const active=!talk&&impact<.22+.018*i&&dist<23;
  s.setEnabled(active);
  if(active){
   const r=impact*(.63+i*.137);
   s.position.set(13.58+r*Math.cos(i*2.4),.94+impact*(1.11+.19*i-5*impact),41.42+r*Math.sin(i*2.4));
   s.rotation.z=i+impact*10;
  }
 }
}

// Reuse one brief spray of metal flecks. No render callback between clashes.
const flecks=new WeakMap();
export function clash(a,b,hit){
  if(!a||!b||(!hit.perfect&&(hit.force<.55||Math.random()>.32)))return;
  const scene=a.root.getScene();
  let pool=flecks.get(scene);
  if(!pool){
    const mat=new BABYLON.StandardMaterial("Hot steel",scene);
    mat.disableLighting=true;
    mat.emissiveColor=new BABYLON.Color3(1,.75,.34);
    const sparks=Array.from({length:4},()=>{
      const s=BABYLON.MeshBuilder.CreateBox("Steel fleck",{width:.009,height:.044,depth:.009},scene);
      s.material=mat;s.isPickable=false;return s;
    });
    pool={sparks};flecks.set(scene,pool);
  }
  const origin=Vec.Center(a.root.position,b.root.position);
  origin.y+=a.inSaddle||b.inSaddle?2.05:1.23;
  pool.age=0;
  for(const s of pool.sparks){
    s.setEnabled(true);s.position.copyFrom(origin);
    s.rotation.z=Math.random()*3-1.5;
    s.velocity=V(-Math.sin(s.rotation.z)*1.7,Math.cos(s.rotation.z)*1.35,Math.random()*2-1);
  }
  if(pool.tick)return;
  pool.tick=scene.onBeforeRenderObservable.add(()=>{
    const dt=Math.min(.05,scene.getEngine().getDeltaTime()/1000);
    pool.age+=dt;
    for(const s of pool.sparks){
      s.velocity.y-=dt*12;
      s.position.addInPlace(s.velocity.scale(dt));
      s.scaling.setAll(Math.max(0,1-pool.age*5));
      if(pool.age>=.2)s.setEnabled(false);
    }
    if(pool.age>=.2){scene.onBeforeRenderObservable.remove(pool.tick);pool.tick=null}
  });
}

// Keep the ground anchor for navigation and persistence. Reconstruct the
// vertical motion from the same release timestamp on every client.
function elevation(actor,time){
  const j=actor.jump;
  return Math.max(actor.support||0,j?.release!=null&&time>=j.release?jumpPhase(j,time).height:0);
}
export function jumpPhase(j,now){
  const held=j.release??now;
  const charge=clamp((held-j.start-80)/720);
  const load=smooth((held-j.start)/150);
  const depth=.32+.68*charge;
  if(j.release==null)return {height:0,bend:load*depth,charge,air:0};
  const t=now-j.release, push=95-40*load;
  const peak=j.peak;
  const duration=1000*Math.sqrt(8*peak/9.81);
  const u=clamp((t-push)/duration);
  const land=t-push-duration;
  const recovery=175+180*charge;
  const compress=t<push?depth*(load+(1-load)*smooth(t/(push*.42)))*(1-smooth((t/push-.42)/.58)):
    depth*smooth(land/72)*(1-smooth((land-72)/(recovery-72)));
  return {height:4*peak*u*(1-u),bend:compress,charge,air:u===1?0:Math.sin(Math.PI*u),
    flight:u,land,pushOff:clamp(t/push),
    landed:land>=0,done:land>=recovery};
}
export function jumpPose(f,j,state){
  const {air,bend,height,charge}=state;
  const lead=j.lead===-1?-1:1;
  // While charging, preserve the moving legs. Pick the support foot only
  // on release, so a long hold never freezes the stride or swaps knees.
  const pace=clamp(j.release==null?(f.sprint||0)*f.stride:j.run||0);
  const running=smooth(pace*2);
  const tuck=air*(.64+.36*charge);
  const weight=Math.min(1,air*2+bend);
  const still=1-running;
  const baseY=f.body.position.y,basePitch=f.body.rotation.x;
  f.body.position.y+=height+still*((.86-baseY)*weight-.165*bend);
  f.body.rotation.x+=still*(.27*bend+.105*tuck);
  if(!f.blade){
    f.leftArm.rotation.x+=still*(.54*bend-(lead===1?1.04:.36)*tuck);
    if(!f.held)f.rightArm.rotation.x+=still*(.54*bend-(lead===-1?1.04:.36)*tuck);
  }
  const flight=state.flight||0,after=Math.max(0,state.land||0);
  const push=state.pushOff||0;
  const reach=smooth((flight-.42)/.58);
  const settle=smooth(after/145);
  const mix=running*smooth(push+flight*3)*(1-settle);
  const drive=(.72+.28*pace)*(.82+.18*charge);
  const lean=.14+.1*pace+.08*air+.11*bend;
  const hips=.807+.036*air-.095*bend;
  if(running){
    f.body.position.y+=running*((hips-baseY)*mix-.045*bend*(1-mix));
    f.body.rotation.x+=running*(lean-basePitch)*(mix+.38*bend*(1-mix));
    f.body.rotation.y+=lead*.16*air*mix;
    f.cape.rotation.x+=.24*air*mix;
    if(running>.5&&state.landed&&f.landedStride!==j.release){
      // The leading boot has just touched down ahead of the hips.
      f.phase=(lead===-1?0:Math.PI)-.63+after*.001*(9.5+3.6*pace);
      f.landedStride=j.release;
    }
  }
  for(const side of [-1,1]){
    const front=side===lead;
    const leg=side<0?f.leftLeg:f.rightLeg,knee=side<0?f.leftKnee:f.rightKnee;
    const boot=f.boots[side<0?0:1];
    leg.rotation.x+=still*(-leg.rotation.x*weight-.94*bend-(front?1.24:.28)*tuck);
    knee.rotation.x+=still*(-knee.rotation.x*weight+1.32*bend+(front?1.16:1.41)*tuck);
    boot.rotation.x+=still*(-boot.rotation.x*weight-.66*bend+(front?.13:-.39)*tuck);
    if(!running)continue;
    // The free knee drives through as the pushing leg lengthens behind.
    // Reach down before contact, then sweep the planted foot under the hip.
    const forward=front?.16+.16*air*drive+.04*reach-Math.min(.48,after*.001*(2.25+2.35*pace)):
      -.22-.24*air*drive+.10*reach;
    const lift=front?(.17*(1-reach)+.205*air)*drive:(.30*air+.19*reach)*drive;
    const drop=hips-.06*Math.cos(lean)-.072-lift;
    const half=Math.acos(clamp(Math.hypot(drop,forward)/.728));
    const hip=-Math.atan2(forward,drop)-half;
    leg.rotation.x+=mix*(hip-lean-leg.rotation.x);
    knee.rotation.x+=mix*(2*half-knee.rotation.x);
    boot.rotation.x+=mix*((front?-.14*air:.85*air+.35*reach)-hip-2*half-boot.rotation.x);
    // Keep the planted sole at floor level while compressing into the stride.
    if(height<.1){
      const upper=f.body.rotation.x+leg.rotation.x,lower=upper+knee.rotation.x;
      const floor=.06*Math.cos(f.body.rotation.x)+.364*(Math.cos(upper)+Math.cos(lower))+
        .072*Math.cos(lower+boot.rotation.x);
      f.body.position.y=Math.max(f.body.position.y,floor);
    }
    const arm=side<0?f.leftArm:f.rightArm;
    if(!f.blade&&!arm.rotationQuaternion&&!(side>0&&f.held)){
      const pump=(front?1:-1)*(.56+.53*air)*drive;
      arm.rotation.x+=mix*(pump-.21-arm.rotation.x);
    }
  }
}
// Solve each boot against the ground, blending back into the running gait.
function fencingStep(f,stance,tired,breath,lunge,active){
  const weight=stance*(1-smooth((f.sprint||0)*1.65));
  if(weight<.001)return;
  const pulse=Math.sin(f.breath+T.Time.time*2.1);
  const shift=.022*pulse+.072*lunge;
  const pitch=f.body.rotation.x+weight*(.075+.075*tired+.12*lunge);
  const height=.801-.039*lunge-.025*tired+(.005+.006*tired)*breath-.016*active;
  f.body.position.y+=(height-f.body.position.y)*weight;
  f.body.position.z+=shift*weight;
  f.body.position.x+=weight*(.022*pulse+.026*tired*Math.sin(T.Time.time*3));
  f.body.rotation.x=pitch;
  f.body.rotation.y-=.14*weight*(1-active);
  const stride=f.stride,sideways=f.lateral||0;
  for(let i=0;i<2;i++){
    const sign=i?1:-1,leg=i?f.rightLeg:f.leftLeg,knee=i?f.rightKnee:f.leftKnee;
    const phase=f.phase+i*Math.PI;
    const lift=Math.max(0,-Math.cos(phase))*stride;
    const forward=sign*(.137-.058*stride)+(i?.16*lunge:0)-.225*(1-.74*Math.abs(sideways))*stride*Math.sin(phase)-shift;
    const drop=height-.06*Math.cos(pitch)-.072-.091*lift;
    const half=Math.acos(clamp(Math.hypot(drop,forward)/.728));
    const hip=-Math.atan2(forward,drop)-half;
    leg.rotation.x+=(hip-pitch-leg.rotation.x)*weight;
    leg.rotation.y+=(sign*.14+.16*lift+.22*sideways*lift-leg.rotation.y)*weight;
    leg.rotation.z+=weight*(sign*.052-.24*sideways*stride*Math.sin(phase));
    knee.rotation.x+=(2*half-knee.rotation.x)*weight;
    f.boots[i].rotation.x+=(.21*lift-hip-2*half-f.boots[i].rotation.x)*weight;
  }
}
