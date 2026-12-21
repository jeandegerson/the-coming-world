import * as T from "./town.js";
import {V,Surface,Block} from "./render.js";
import {recover,fallDuration,hold,prop,turn,clash,sweep,strikeDelay,bladeDuration,smooth} from "./actors.js";
import {audio} from "./audio.js";

const sword={id:"ward-blade",sku:"sword"}, sides=[-1,0,1,2];
const mirror=s=>Math.abs(s)===1?-s:s;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const points=p=>p<1/3?1:p<2/3?2:3;
// Inner faces of the curtain walls, gate threshold and great hall.
export const inWard=p=>Math.abs(p.x-39)<8.57&&p.z>131&&p.z<146.58&&
  (p.z<139.5||Math.abs(p.x-39)>5.55)&&Math.abs(p.y-15)<.6;
function route(q,p){
  // Follow the apron around either corner before entering a side passage.
  const side=v=>Math.sign(v.x-39);
  const deep=v=>v.z>138.65&&Math.abs(v.x-39)>5.55;
  if(deep(q)&&(!deep(p)||side(p)!==side(q)))
    return {x:39+side(q)*6.55,z:137.65};
  if(q.z<133.95&&Math.abs(q.x-p.x)>1&&(Math.abs(q.x-39)<1.5||side(q)!==side(p)))return {x:q.x,z:134.5};
  if(p.z<133.95&&Math.abs(q.x-p.x)>1&&(Math.abs(p.x-39)<1.5||Math.abs(q.x-39)<3.65||side(q)!==side(p)))return {x:p.x,z:134.35};
  if(deep(p)&&!deep(q)&&(side(q)!==side(p)||Math.abs(q.x-39)<6.1))
    return {x:39+side(p)*6.55,z:137.65};
  return p;
}

export function instructor(){
  const f=T.CreateFigure("Master of arms",Surface("Oxblood wool",[101,37,32],2),179);
  f.root.position.set(40.5,15,136.8);
  f.root.rotation.y=Math.PI;
  for(const s of [-1,1]){
    Block("Leather bracer",V(0,-.19,0),V(.117,.13,.119),T.leather,false,s<0?f.leftElbow:f.rightElbow);
    Block("Brass cuff",V(0,-.25,0),V(.12,.019,.122),T.grain,false,s<0?f.leftElbow:f.rightElbow);
  }
  T.people.push(f.root);
  return {f,until:0};
}

export function bout(now,random=Math.random){
  return {random,skill:0,goal:15+Math.floor(random()*6),mine:0,theirs:0,salute:now+760,ready:now+1250,
    next:now+1250,circle:random()<.5?-1:1,change:now+1550,history:[],watch:[],last:null};
}

const repeatSide=(b,side)=>b.history.filter(s=>s===side).length;

// Observe visible poses with a delay. Never consult the player's input or intended charge.
export function think(b,now,d,player){
  const r=b.random;
  if(b.last!==player){
    b.last=player;
    const delay=112+r()*87-38*b.skill;
    // Keep observations in order. A feint can draw a real commitment.
    b.watch.push({time:Math.max(now+delay,b.watch.at(-1)?.time||0),move:player});
  }
  while(b.watch.length&&b.watch[0].time<=now){
    const m=b.seen=b.watch.shift().move;
    if(m?.mode==="cut"){
      b.history.push(m.side);
      if(b.history.length>6)b.history.shift();
    }
  }
  const seen=b.seen,m=b.move;
  const threat=seen?.mode==="wind"||seen?.mode==="cut"&&now-seen.at<strikeDelay(seen);
  const repeat=repeatSide(b,seen?.side);
  if(b.bait&&threat){
    b.bait=false;
    if(seen.side===b.expect)b.lower=now;
  }
  const defend=()=>{
    b.read=seen;b.bait=false;
    b.move={mode:"guard",side:mirror(seen.side),at:now};
    b.lower=now+(seen.mode==="cut"?320:560+r()*310);
  };
  // Abandon a longer preparation if a visible cut will arrive first.
  if(m?.mode==="wind"&&seen?.mode==="cut"&&threat&&d<2.1&&b.release>now+65&&b.read!==seen){
    b.read=seen;
    if(r()<.72+.08*b.skill){defend();return}
  }
  if(m?.mode==="wind"){
    if(now>=b.release){
      const power=clamp((now-m.at-b.pause)/1350,0,1);
      b.move={mode:"cut",side:m.side,at:now,power,quick:!!m.quick,drive:b.advance||0};
      b.ready=now+bladeDuration(power);
      b.next=b.ready+85+r()*195-75*b.skill;
    }else if(b.feint&&now>b.release-290&&seen?.mode==="guard"&&seen.side===mirror(m.side)){
      b.feint=false;
      b.move={...m,side:mirror(m.side)===0?1:0,changed:now};
    }
    return;
  }
  if(now<b.ready){
    if(m?.mode==="cut"&&now>=m.at+370+270*m.power&&threat&&d<2.45&&b.read!==seen){
      b.read=seen;
      if(r()<.8+.1*b.skill)defend();
    }
    return;
  }
  if(m?.mode==="guard"&&now<b.lower)return;
  b.move=null;
  b.bait=false;
  // Anticipate a repeated quick cut once per observed swing, leaving other lines open.
  if(seen?.mode==="cut"&&b.predicted!==seen&&repeatSide(b,seen.side)>=3&&d<2.4&&now-seen.at>360){
    b.predicted=seen;
    if(r()<.65+.17*b.skill){
      b.move={mode:"guard",side:mirror(seen.side),at:now};
      b.lower=now+510;
      return;
    }
  }
  if(threat&&d<2.65&&b.read!==seen){
    b.read=seen;
    if(r()<Math.min(.97,.78+.065*Math.min(4,repeat)+.08*b.skill)){
      defend();
      return;
    }
    b.evade=now+290;
  }
  if(now<b.evade||now<b.next||d>2.32)return;
  const habit=b.history.at(-1);
  if(!threat&&habit!=null&&repeatSide(b,habit)>=3&&now>(b.baitAgain||0)&&
      now>=(b.counter||0)&&d<2&&r()<.32){
    b.expect=habit;b.bait=true;b.baitAgain=now+5200;
    b.move={mode:"guard",side:habit===0?1:0,at:now};
    b.lower=now+430;b.next=now+520;
    return;
  }
  const opening=now<b.counter||seen?.mode==="stun"||seen?.mode==="cut"&&now-seen.at>240;
  const options=sides.filter(s=>s!==b.previous && (b.skill<-.25||seen?.mode!=="guard"||seen.auto||mirror(s)!==seen.side));
  let side=options[Math.floor(r()*options.length)];
  const roll=r();
  const waiting=seen?.mode==="guard"&&seen.auto&&now-seen.at>380;
  const duration=opening?145+r()*125:waiting&&roll<.8?950+r()*170:
    roll<.36?190+r()*150:roll<.73?470+r()*255:915+r()*240;
  if(b.skill<-.25){
    // Repeat the line at teaching speed. Keep the original damage tier.
    side=b.previous??0;
    b.pause=220-400*b.skill;
  }else b.pause=0;
  b.feint=duration>600&&b.skill>=-.25&&r()<(seen?.mode==="guard"?.88:.58+.26*b.skill);
  b.release=now+duration+b.pause;
  b.move={mode:"wind",at:now,side,quick:now<b.perfectUntil,pace:duration/(duration+b.pause)};
  b.previous=side;
}

export function contact(b,now,me,foe,blade,stagger,separate=()=>{}){
  for(const incoming of [false,true]){
    const cut=incoming?b.move:blade,key=incoming?"sent":"received";
    const hit=sweep(cut,incoming?foe:me,incoming?me:foe,incoming?blade:b.move,now,b,key);
    if(!hit)continue;
    const {result,force}=hit;
    b[incoming?"teacherBind":"studentBind"]=hit;
    audio.swordImpact(hit.perfect?"perfect":result,force,undefined,true);
    if(result==="lock"){
      b.received=blade.at;b.sent=b.move.at;
      b.studentBind={...hit,at:blade.at};b.teacherBind={...hit,at:b.move.at};
      b.separate=now+490;
      return false;
    }
    if(hit.perfect&&!incoming)b.perfectUntil=now+460;
    if(incoming)b.skill=clamp(b.skill+({hit:-.21,partial:-.09,block:.13,parry:.24})[result],-1,1);
    else if(result==="hit")b.skill=clamp(b.skill+.07,-1,1);
    if(!incoming&&result==="parry"){
      b.lower=now+85;b.next=now+95;b.counter=now+620;
    }
    if(result!=="hit"){
      separate(now,incoming&&result==="partial",hit,incoming);
      b.separate=now+180+220*force;
      if(incoming||result!=="parry")b.next=Math.max(b.next,now+420);
    }
    if(result==="block")continue;
    if(result==="partial"){
      const damage=points(cut.power)-1;
      b[incoming?"theirs":"mine"]+=damage;
      if(!incoming)b.evade=now+400;
      return damage>0;
    }
    const length=result==="hit"?240+force*640:780+cut.power*380+(hit.perfect?130:0);
    if(incoming===(result==="hit"))stagger(now,length,result==="hit",force,cut.side);
    else{
      b.move={mode:"stun",at:now,length,hit:result==="hit",power:force,side:cut.side};
      b.ready=now+length;b.next=b.ready+90;
    }
    if(result==="hit"){
      b[incoming?"theirs":"mine"]+=points(cut.power);
      return true;
    }
    return false;
  }
}

export function train(master,now,dt,p,yaw,blade,weapon,stagger,note,drop,clear,separate,student){
  const {f,b}=master,q=f.root.position;
  const dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz);
  if(!b&&!master.fallen&&d>35){
    if(f.root.isEnabled()){f.root.setEnabled(false);q.set(40.5,15,136.8)}
    return;
  }
  if(!f.root.isEnabled())f.root.setEnabled(true);
  let vx=0,vz=0,look=d<5?Math.atan2(dx,dz):Math.PI;
  if(b){
    if(!weapon||weapon.id!==b.weapon||!inWard(p)){
      master.b=null;master.until=now+900;note("Practice ended");
    }else{
      const foe={x:q.x,z:q.z,yaw:f.root.rotation.y},me={x:p.x,z:p.z,yaw,jump:student?.jump,support:student?.support};
      // A gate leaf can separate fighters even within blade reach.
      const open=d<=1.85&&[.25,.5,.75].every(k=>clear(V(q.x+dx*k,15,q.z+dz*k)));
      if(open&&contact(b,now,me,foe,blade,stagger,separate)){
        if(Math.max(b.mine,b.theirs)>=b.goal){
          master.b=null;master.until=now+fallDuration+1040;
          master.saluteAt=b.mine<b.goal&&b.mine>=b.goal-3?now+3440:0;
          f.fallSide=blade?.side;
          if(student)student.fallSide=b.move?.side;
          if(b.mine>=b.goal){
            f.downAt=now;
            master.fallen=prop(sword,null,q.add(V(.36,1,.04)),1);
            note("Duel won · "+b.mine+" – "+b.theirs);
          }else{
            drop(weapon.id);note("Duel lost · "+b.mine+" – "+b.theirs+" · Sword dropped");
          }
        }else note("You "+b.mine+" · Master "+b.theirs+" · First to "+b.goal);
      }
      if(b.studentBind&&b.studentBind!==b.lastCheck){
        b.lastCheck=b.studentBind;
        if(b.studentBind.result!=="hit"&&b.studentBind.result!=="lock"){
          f.checkBlade=b.studentBind;
          clash(f,student,b.studentBind);
        }
      }
      if(b.teacherBind&&b.teacherBind!==f.bind&&b.teacherBind.result!=="hit")clash(f,student,b.teacherBind);
      if(b.teacherBind)f.bind=b.teacherBind;
      if(student&&b.studentBind)student.bind=b.studentBind;
      if(master.b){
        think(b,now,d,blade);
        look=Math.atan2(dx,dz);
        if(now>b.change){b.circle*=-1;b.change=now+900+b.random()*1500}
        const mode=b.move?.mode;
        const close=mode==="wind"||mode==="cut"&&now-b.move.at<strikeDelay(b.move)+40;
        const distance=mode==="stun"?2.12:now<b.counter?1.27:now<b.separate?2.32:now<b.evade?2.75:close?1.32:mode==="cut"?2.25:mode==="guard"?1.53:1.78;
        const advance=clamp((d-distance)*5,-2.18,2.25);
        const cross=(close?.33:d>2.6?.34:1.19)*b.circle;
        if(now>b.salute&&d>.01){
          vx=(dx*advance+dz*cross)/d;vz=(dz*advance-dx*cross)/d;
        }
      }
    }
  }else if(now>master.until&&d>2.5){
    const x=40.5-q.x,z=136.8-q.z;
    if(Math.hypot(x,z)>.1){vx=x;vz=z;look=Math.atan2(x,z)}
  }
  const goal=master.b?p:{x:40.5,z:136.8};
  const via=route(q,goal);
  if(via!==goal&&(vx||vz)){
    vx=via.x-q.x;vz=via.z-q.z;
    look=Math.atan2(vx,vz);
  }
  const step=dt*Math.min(1,(master.b?2.15:1.15)/Math.max(.01,Math.hypot(vx,vz)));
  const prev=q.clone();
  for(const axis of ["x","z"]){
    const t=q.clone();
    t[axis]+=step*(axis==="x"?vx:vz);
    if(t[axis]===q[axis])continue;
    if(inWard(t)&&Math.hypot(t.x-p.x,t.z-p.z)>Math.min(d,.76)&&clear(t))q.copyFrom(t);
    else if(master.b&&now>master.b.change-700){master.b.circle*=-1;master.b.change=now+1150}
  }
  if(master.b){
    const speed=((q.x-prev.x)*Math.sin(f.root.rotation.y)+(q.z-prev.z)*Math.cos(f.root.rotation.y))/dt;
    master.b.advance=clamp(speed/2.25,-1,1);
  }
  if(!f.downAt)f.root.rotation.y=turn(f.root.rotation.y,look,dt*(master.b?10:4));
  T.Animate(f,Math.min(1,Math.hypot(q.x-prev.x,q.z-prev.z)/dt/2.25),(q.x-prev.x)*dx+(q.z-prev.z)*dz<0&&!!master.b);
  if(master.fallen){
    const t=clamp((now-master.until+fallDuration+1040)/470,0,1);
    master.fallen.position.y=15.04+1-t*t;
    master.fallen.rotation.z=.46+1.11*t;
    if(t===1&&!master.landed){master.landed=true;audio.cue("bladeDrop",.55)}
    const bend=smooth((now-master.until+1000)/600)*(1-smooth((now-master.until+400)/400));
    T.bend(f,.82*bend,1.45*bend);
    if(now>master.until-400){master.fallen.dispose();master.fallen=null;master.landed=false}
  }
  // Salute the challenger. Practise cuts alone between visitors.
  f.engaged=!!master.b;f.wear=master.b?master.b.mine/master.b.goal:0;
  f.audible=!!master.b&&d<8;
  f.advance=master.b?.advance||0;
  f.lateral=dt>0?clamp(((q.x-prev.x)*Math.cos(look)-(q.z-prev.z)*Math.sin(look))/(dt*2.25),-1,1):0;
  f.blade=master.b?.move||null;
  if(!master.b&&master.saluteAt&&now>=master.saluteAt&&now<master.saluteAt+1490){
    const at=master.saluteAt;
    f.blade=now<at+1040?{mode:"guard",at,side:0}:{mode:"lower",at:at+1040,power:.77,side:0};
    f.body.rotation.x+=.21*Math.sin(Math.PI*(now-at)/1490);
  }
  if(master.b&&!f.blade&&now<master.b.salute){
    f.blade={mode:"guard",side:0,at:master.b.salute-760};
  }else if(!master.b&&now>master.until&&d>5&&Math.hypot(vx,vz)<.1){
    const beat=now%11500,side=sides[Math.floor(now/11500)%4];
    if(beat<900)f.blade={mode:"wind",side,at:now-beat};
    else if(beat<2010)f.blade={mode:"cut",side,at:now-beat+900,power:2/3};
  }
  hold(f,master.fallen?null:sword,null,now,false);
  recover(f,now);
}
