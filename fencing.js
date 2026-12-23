import {attackPace} from "./nourishment.js";
import * as T from "./town.js";
import {V,Surface,Block} from "./render.js";
import {recover,fallDuration,hold,prop,turn,clash,sweep,strikeDelay,bladeDuration,smooth} from "./actors.js";
import {audio} from "./audio.js";

const sword={id:"ward-blade",sku:"sword"}, sides=[-1,0,1,2];
const mirror=s=>s===3?0:Math.abs(s)===1?-s:s;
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

export function bout(now,random=Math.random,practice=false,id=null){
  const key=id?"tcw.fencing.1."+id:null;
  let memory=[];
  if(key)try{
    const saved=JSON.parse(localStorage.getItem(key));
    if(Array.isArray(saved))memory=saved.filter(a=>(a?.side===3||sides.includes(a?.side))).slice(-12);
  }catch{}
  return {random,practice,key,memory,skill:practice?-.35:0,goal:15+Math.floor(random()*6),mine:0,theirs:0,
    salute:now+760,ready:now+1250,next:now+1250,circle:random()<.5?-1:1,change:now+1550,
    history:memory.slice(-5).map(a=>a.side),watch:[],last:null,
    stats:{cuts:[],parries:0,answers:0,misses:0,jumps:0,guard:0,retreat:0,hits:0,blocks:0},
    style:practice?"lesson":"patient",switchAt:now+2050,planAt:0};
}
const repeatSide=(b,side)=>b.history.filter(s=>s===side).length;
const styles=["patient","pressure","elusive","trap","counter"];
// Entry, first intention and exit are chosen separately. A real threat
// always takes precedence over the rest of the phrase.
function strategy(b,now,d){
  const r=b.random,seen=b.seen;
  if(b.practice){
    const s=b.stats;
    // Give the student a readable line, then room to answer and finally
    // a defended opening that calls for a change of line.
    b.lesson=s.hits>=3||s.answers>=2?"change":s.parries+s.blocks>=2?"answer":"cover";
    b.entry=b.lesson==="change"?"switch":"probe";
    b.exit=b.lesson==="answer"?"press":"angle";
    b.style="lesson";return;
  }
  if(now>=b.switchAt){
    const last=b.style;
    const preferred=b.retreat>.32?"pressure":b.rush>.38?"elusive":
      b.guarding>550?"trap":b.frequent?"counter":null;
    const pool=styles.filter(s=>s!==last);
    b.style=preferred&&preferred!==last&&r()<.73?preferred:pool[Math.floor(r()*pool.length)];
    b.switchAt=now+2100+r()*3000;
    b.planAt=0;
  }
  if(now<b.planAt||d>2.8||b.move&&now<b.ready)return;
  const lines={
    patient:["probe","draw","wait"], pressure:["double","drive","probe"],
    elusive:["slip","draw","probe"], trap:["invite","switch","draw"],
    counter:["wait","invite","slip"], lesson:["probe"]
  }[b.style];
  b.entry=lines[Math.floor(r()*lines.length)];
  b.exit=r()<.34?"angle":r()<.5?"withdraw":"press";
  b.planAt=now+1250+r()*1350;
  b.approach=now+(["wait","draw","invite"].includes(b.entry)?310+r()*440:0);
  if(b.entry==="slip"||b.exit==="angle")b.circle*=-1;
  if(seen?.mode==="stun")b.approach=now;
}
function observe(b,now,d,player){
  const r=b.random,s=b.stats;
  if(b.last!==player){
    b.last=player;
    const delay=150+r()*85+(b.practice?45:0);
    b.watch.push({time:Math.max(now+delay,b.watch.at(-1)?.time||0),move:player?{...player}:null});
  }
  while(b.watch.length&&b.watch[0].time<=now){
    const m=b.seen=b.watch.shift().move;
    if(m?.mode!=="cut"||m.at===b.lastCut)continue;
    b.frequent=m.at-b.lastCut<1050;
    b.lastCut=m.at;
    const riposte=m.at-b.parriedAt<850;
    if(riposte)s.answers++;
    b.history.push(m.side);
    if(b.history.length>6)b.history.shift();
    b.memory.push({side:m.side,heavy:m.power>=2/3,riposte});
    if(b.memory.length>12)b.memory.shift();
    s.cuts.push(m.side);
    if(m.power>=2/3)s.heavy=(s.heavy||0)+1;
    // Look for repeated transitions, including alternating left/right cuts.
    const following=[];
    for(let i=1;i<b.memory.length;i++)
      if(b.memory[i-1].side===m.side)following.push(b.memory[i].side);
    b.expected=following.length>=2&&following.at(-2)===following.at(-1)?following.at(-1):null;
    b.heavy=b.memory.slice(-6).filter(a=>a.heavy).length>=3;
    b.reply=b.memory.filter(a=>a.riposte).slice(-3);
  }
  const seen=b.seen;
  if(seen?.mode==="cut"&&now-seen.at>470&&b.miss!==seen.at&&b.received!==seen.at){
    b.miss=seen.at;s.misses++;
  }
  b.guarding=seen?.mode==="guard"?now-seen.at:0;
  strategy(b,now,d);
}
// Only these lesson keys travel over the nearby channel.
export const lessons=Object.freeze({
  point:"Centre the stick as you release Attack to thrust. Aim straight at me.",
  pointGuard:"Step across my thrust, or push forward as you parry.",
  opening:"Watch my sword hand. Meet my first cut with your guard.",
  answer:"Once you turn my blade aside, answer with a short cut.",
  change:"Draw my guard to one side. Cut on the other.",
  close:"Come half a step closer before you swing.",
  retreat:"Try stepping past my shoulder instead of straight back.",
  rush:"Let me come to you. Cut as I step within reach.",
  light:"Shorten your wind-up. Give me less time to see the blow.",
  feint:"Begin a cut, touch Defend, then strike from the other side.",
  time:"Wait until my blade starts to fall. Then turn it aside.",
  jump:"Keep your feet down this time. Sidestep my cut.",
  pressure:"Give me room to miss, then step in before I recover.",
  hit:"Good. Now try to land a second cut from another direction.",
  cover:"Hold Defend with the stick centred. Watch where my blade goes.",
  line:"You favour one side. Show me the same cut, then change it.",
  guard:"You can lower your guard. Try tempting me to strike first.",
  reply:"Good parry. Next time, answer while my sword is still wide.",
  distance:"Stay just beyond my reach until I commit to the stroke.",
  endLine:"I knew your next cut. Show me that line, then strike elsewhere.",
  endParry:"You turned my blade aside. Answer before I recover.",
  endRange:"Several cuts missed. Set your distance before you commit.",
  endHeavy:"I saw you gathering strength. Try a shorter cut.",
  endJump:"Each landing gave me a moment. Keep your feet under you.",
  endRetreat:"You yielded ground. Step past my shoulder instead.",
  endGuard:"You spent much of the lesson guarding. Draw my stroke and answer it.",
  endHit:"You found the opening. Can you make me offer it again?",
  endBlock:"You met my blade. Now turn it aside at the last moment.",
  endAnswer:"You followed your parries with quick cuts. Vary the line of your return.",
  endTry:"Next time, try one cut just inside my reach, then step away.",
  endWatch:"Next time, watch my sword hand. Meet the cut as it falls."
});
function feedback(b){
  const s=b.stats,n=s.cuts.length;
  if(sides.some(side=>s.cuts.filter(x=>x===side).length>=Math.max(3,n*.6)))return "endLine";
  if(s.parries>=2&&!s.answers)return "endParry";
  if(s.misses>=3&&s.misses>=n*.4)return "endRange";
  if(s.heavy>=3&&s.heavy>=n*.6)return "endHeavy";
  if(s.jumps>=3)return "endJump";
  if(s.retreat>2600)return "endRetreat";
  if(s.guard>3000&&n<4)return "endGuard";
  if(s.answers>=2)return "endAnswer";
  if(s.hits>=3)return "endHit";
  if(s.blocks>=2)return "endBlock";
  return n?"endTry":"endWatch";
}
export const advice=b=>lessons[feedback(b)];
export function coach(master,b,now,d){
  if(!b.practice||d>9||now<b.nextTip)return;
  const s=b.stats, recent=s.cuts.slice(-4);
  const topics=[
    !b.taught&&"opening",
    s.parries>s.answers&&"reply",
    b.lesson==="answer"&&"answer",
    b.lesson==="change"&&"change",
    recent.filter(x=>x===3).length>=2&&"pointGuard",
    !s.cuts.includes(3)&&s.cuts.length>=2&&"point",
    recent.length>=3&&recent.every(x=>x===recent[0])&&"line",
    s.misses>=2&&"close",s.heavy>=2&&"light",s.jumps>=2&&"jump",
    b.guarding>1300&&"guard",b.retreat>.4&&"retreat",b.rush>.55&&"rush",
    s.hits>0&&"hit",s.blocks>0&&"time",s.cuts.length>2&&"feint",
    !s.blocks&&!s.parries&&"cover","pressure","distance"
  ];
  const key=topics.find(k=>k&&!b.taught?.has(k));
  b.nextTip=now+(key?8700:2000);
  if(!key)return;
  (b.taught??=new Set()).add(key);
  master.say?.(key);
}
function remember(b){
  if(b.key&&b.stats.cuts.length)try{localStorage.setItem(b.key,JSON.stringify(b.memory))}catch{}
}

export function think(b,now,d,player){
  const r=b.random;
  observe(b,now,d,player);
  const seen=b.seen,m=b.move;
  // A missed running swing carries the same extra recovery as the player's.
  if(m?.mode==="cut"&&b.extra&&b.sent===m.at){
    b.ready-=b.extra;b.next-=b.extra;b.extra=0;
  }
  const threat=seen?.mode==="wind"||seen?.mode==="cut"&&now-seen.at<strikeDelay(seen);
  const repeat=repeatSide(b,seen?.side);
  const expert=!b.practice;
  const pressing=b.style==="pressure"||b.entry==="double";
  const invite=expert&&now<b.approach&&now>= (b.counter||0);
  if(b.bait&&threat){
    b.bait=false;
    if(seen.side===b.expect)b.lower=now;
  }
  const defend=()=>{
    b.read=seen;b.bait=false;
    b.move={mode:"guard",side:mirror(seen.side),at:now};
    b.lower=now+(seen.mode==="cut"?245+r()*90:390+r()*320);
    b.follow=null;
  };
  // Abandon a longer preparation if a visible cut will arrive first.
  if(m?.mode==="wind"&&seen?.mode==="cut"&&threat&&d<2.1&&b.release>now+65&&b.read!==seen){
    b.read=seen;
    if(r()<(expert?.84:.72+.08*b.skill)){defend();return}
  }
  if(m?.mode==="wind"){
    // Draw a premature parry, pause until its strongest moment has passed,
    // then take the exposed line. The extra hold counts toward real power.
    if(expert&&b.stats.parries>=2&&seen?.mode==="guard"&&!m.delayed&&
       now-seen.at<245&&b.release-now<160&&b.release>now&&d<2.05&&r()<.68){
      b.release=Math.max(b.release,seen.at+425);
      b.move={...m,delayed:true,side:sides.find(s=>s!==m.side&&mirror(s)!==seen.side)};
      b.feint=false;return;
    }
    if(expert&&b.feint&&seen?.mode==="guard"&&now-m.at>240&&now<b.release-130&&d<2.05){
      // Break off into a visible guard, then cut around it on a fresh charge.
      b.feint=false;b.redirect={side:m.side,until:now+420};
      b.move={mode:"guard",side:mirror(m.side),at:now};
      b.lower=now+95+r()*55;b.next=b.lower;
      return;
    }
    if(now>=b.release){
      const power=clamp((now-m.at-b.pause)/1350,0,1);
      b.move={mode:"cut",side:m.side,at:now,power,quick:now<m.quickUntil,drive:b.advance||0};
      b.extra=Math.round(230*(b.sprint||0)*Math.max(0,b.advance||0)*power);
      b.ready=now+bladeDuration(power,m.side)+b.extra;
      b.next=b.ready+(expert?(pressing?15:45)+r()*110:160+r()*215-75*b.skill);
      b.follow=expert&&pressing&&!m.followUp?{side:m.side,until:b.ready+370}:null;
    }else if(b.feint&&now>b.release-290&&seen?.mode==="guard"&&seen.side===mirror(m.side)){
      b.feint=false;
      b.move={...m,side:mirror(m.side)===0?1:0,changed:now};
    }
    return;
  }
  if(now<b.ready){
    if(m?.mode==="cut"&&now>=m.at+370+270*m.power+(m.side===3?150*m.power-40:0)+(b.extra||0)&&threat&&d<2.45&&b.read!==seen){
      b.read=seen;
      if(r()<.8+.1*b.skill)defend();
    }
    return;
  }
  if(m?.mode==="guard"&&now<b.lower){
    if(expert&&seen?.mode==="cut"&&threat&&d<2.25&&b.read!==seen){
      b.read=seen;
      if(m.side!==mirror(seen.side)&&now-m.at>145&&r()<.57+.08*repeat)defend();
    }
    return;
  }
  b.move=null;
  b.bait=false;
  // Anticipate a repeated quick cut once per observed swing, leaving other lines open.
  if(expert&&seen?.mode==="cut"&&b.predicted!==seen&&now>=(b.counter||0)&&
     (b.expected!=null||repeatSide(b,seen.side)>=3)&&d<2.4&&now-seen.at>360){
    b.predicted=seen;
    if(r()<(b.expected!=null?.83:.65)){
      b.move={mode:"guard",side:mirror(b.expected??seen.side),at:now};
      b.lower=now+510;
      return;
    }
  }
  const interrupt=expert&&seen?.mode==="wind"&&d<1.86&&now>=b.next&&
    (b.heavy||now-seen.at>475)&&b.interrupt!==seen.at;
  if(interrupt){
    b.interrupt=seen.at;
    if(r()<.79){b.counter=now+385;b.read=seen}
  }
  if(threat&&d<2.65&&b.read!==seen){
    b.read=seen;
    if(expert&&d>1.62&&seen.mode==="wind"&&(b.entry==="slip"||b.entry==="draw")&&!b.corner){
      b.evade=now+310;b.punish=now+955;return;
    }
    const readChance=expert&&b.frequent?.86:.78;
    if(r()<Math.min(.97,readChance+.065*Math.min(4,repeat)+.08*b.skill)){
      defend();
      return;
    }
    b.evade=now+290;
  }
  if(now<b.evade||now<b.next||d>2.32)return;
  if(expert&&b.reply?.length>=2&&b.reply.every(x=>x.side===b.reply[0].side)&&
     now-b.parriedAt<800&&b.replyRead!==b.parriedAt){
    b.replyRead=b.parriedAt;b.move={mode:"guard",at:now,side:mirror(b.reply[0].side)};
    b.lower=now+375;return;
  }

  const habit=b.history.at(-1);
  if(expert&&!threat&&habit!=null&&repeatSide(b,habit)>=3&&now>(b.baitAgain||0)&&
      now>=(b.counter||0)&&d<2&&r()<.32){
    b.expect=habit;b.bait=true;b.baitAgain=now+5200;
    b.move={mode:"guard",side:habit===0?1:0,at:now};
    b.lower=now+430;b.next=now+520;
    return;
  }
  const redirect=now<b.redirect?.until;
  const follow=now<b.follow?.until;
  const opening=now<b.counter||redirect||follow||now<b.punish||(b.stats.jumps>=2&&now<b.landing+160)||
    seen?.mode==="stun"||seen?.mode==="cut"&&now-seen.at>300;
  if(invite&&!opening&&b.guarding<380)return;
  if(expert&&now<b.landing-385&&b.stats.jumps>=2)return;
  const options=sides.filter(s=>s!==b.previous && (b.skill<-.25||seen?.mode!=="guard"||mirror(s)!==seen.side));
  let side=options[Math.floor(r()*options.length)];
  if(redirect||follow){
    const avoid=redirect?b.redirect.side:b.follow.side;
    side=options.find(s=>s!==avoid&&s===-avoid)??options.find(s=>s!==avoid)??side;
  }
  if(d>=1.68&&d<=2.06&&!redirect&&b.previous!==3&&
     (!b.practice||b.lesson==="change")&&seen?.mode!=="guard"&&r()<.36)side=3;
  const quickUntil=Math.max(b.perfectUntil||0,redirect?b.redirect.until:0);
  b.redirect=null;b.follow=null;
  const roll=r();
  const waiting=seen?.mode==="guard"&&now-seen.at>380;
  // A short parry earns a fast answer. A long stagger leaves room for
  // a two-point cut if the opponent is still within striking distance.
  const punish=expert&&b.openUntil-now>875&&d<1.74&&!redirect;
  const duration=punish?465+r()*58:opening?145+r()*125:waiting&&roll<(b.stats.blocks>=2?.92:.8)?950+r()*170:
    roll<.36?190+r()*150:roll<.73?470+r()*255:915+r()*240;
  if(b.practice&&b.skill<-.25){
    // Repeat the line at teaching speed. Keep the original damage tier.
    side=b.lesson==="cover"?(b.previous??0):side;
    b.pause=220-400*b.skill;
  }else b.pause=0;
  b.feint=(!b.practice||b.lesson==="change")&&!(waiting&&duration>=900&&(b.stats.blocks>=2||r()<.62))&&!opening&&duration>480&&b.skill>=-.25&&(b.entry==="switch"||r()<(seen?.mode==="guard"?.88:.58+.26*b.skill));
  b.release=now+duration+b.pause;
  b.move={mode:"wind",at:now,side,quickUntil,followUp:follow,pace:duration/(duration+b.pause)};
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
    if(incoming&&result==="parry"){
      b.stats.parries++;b.parriedAt=now;
      if(b.practice)b.offer=now+1180;
    }
    if(incoming&&result==="block")b.stats.blocks++;
    if(!incoming&&result==="hit")b.stats.hits++;
    if(b.practice&&incoming)b.skill=clamp(b.skill+({hit:-.21,partial:-.09,block:.13,parry:.24})[result],-1,1);
    else if(b.practice&&result==="hit")b.skill=clamp(b.skill+.07,-1,1);
    if(!incoming&&result==="parry"){
      b.lower=now+85;b.next=now+95;b.counter=now+620;
      b.openUntil=now+780+cut.power*380+(hit.perfect?130:0);
    }
    if(result!=="hit"){
      separate(now,incoming&&result==="partial",hit,incoming);
      b.separate=now+180+220*force;
      if(incoming||result!=="parry")b.next=Math.max(b.next,now+420);
    }
    if(result==="block"){
      if(!incoming)b.ready=Math.max(b.ready,now+100+cut.power*160);
      continue;
    }
    if(result==="partial"){
      const damage=(points(cut.power)-1)*attackPace(cut);
      b[incoming?"theirs":"mine"]+=damage;
      if(!incoming)b.evade=now+400;
      return damage>0;
    }
    const length=result==="hit"?240+force*640:780+cut.power*380+(hit.perfect?130:0);
    if(incoming===(result==="hit"))stagger(now,length,result==="hit",force,cut.side);
    else{
      b.move={mode:"stun",at:now,length,hit:result==="hit",power:force,side:cut.side};
      b.ready=Math.max(b.ready,now+length);b.next=b.ready+90;b.follow=b.redirect=null;
    }
    if(result==="hit"){
      b[incoming?"theirs":"mine"]+=points(cut.power)*attackPace(cut);
      return true;
    }
    return false;
  }
}

// Estimate the student's approach from spaced observations of the model.
function footwork(b,p,q,now,d,dt,jump,clear){
  if(!b.sample||now-b.sample.at>=160){
    const old=b.sample;
    if(old&&d>.1){
      const radial=((p.x-old.x)*(p.x-q.x)+(p.z-old.z)*(p.z-q.z))/d;
      b.retreat=clamp(radial*1000/(now-old.at)/2.25,0,1);
      b.rush=clamp(-radial*1000/(now-old.at)/2.25,0,1);
      if(b.retreat>.38)b.stats.retreat+=now-old.at;
    }
    b.sample={x:p.x,z:p.z,at:now};
    if(d>.1&&d<3){
      const x=(p.x-q.x)/d,z=(p.z-q.z)/d;
      const room=(forward,side)=>{
        const dest=q.add(V(forward*x+side*z,0,forward*z-side*x));
        return inWard(dest)&&clear(dest);
      };
      b.corner=!room(-.9,0);
      if(!room(0,b.circle*.85)&&room(0,-b.circle*.85)){
        b.circle*=-1;b.change=now+900;
      }
    }
  }
  if(b.guarding>0)b.stats.guard+=1000*dt;
  if(jump?.release!=null&&jump.release!==b.observedJump&&now-jump.release>=205){
    b.observedJump=jump.release;b.stats.jumps++;
    b.landing=jump.release+65+1000*Math.sqrt(8*jump.peak/9.81);
  }
}
function measure(b,now,close,mode){
  if(b.practice&&now<b.offer)return 1.49;
  if(mode==="stun")return 2.12;
  if(now<b.counter||now<b.openUntil)return 1.27;
  if(now<b.evade&&!b.corner)return 2.75;
  if(close)return mode==="wind"&&b.release-now>460?1.76:1.31;
  if(now<b.separate)return 2.24;
  if(!b.practice&&b.follow&&now>b.ready-230)return 1.43;
  if(mode==="cut")return b.exit==="press"?1.48:b.exit==="angle"?1.95:2.36;
  if(b.practice)return mode==="guard"?1.53:1.74;
  if(b.corner)return 1.45;
  if(now<b.punish||b.retreat>.35||b.style==="pressure")return 1.32;
  if(now<b.approach||b.rush>.5&&mode==="guard")return 1.98;
  if(mode==="guard")return b.style==="counter"?1.44:1.69;
  return b.style==="elusive"?2.04:1.77;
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
      remember(b);
      master.b=null;master.until=now+900;
      if(b.practice&&d<=9)master.say?.(feedback(b));
      note(b.practice?"Practice ended":"Duel ended");
    }else{
      const foe={x:q.x,z:q.z,yaw:f.root.rotation.y},me={x:p.x,z:p.z,yaw,jump:student?.jump,support:student?.support};
      // A gate leaf can separate fighters even within blade reach.
      const open=d<=2.06&&[.25,.5,.75].every(k=>clear(V(q.x+dx*k,15,q.z+dz*k)));
      if(open&&contact(b,now,me,foe,blade,stagger,separate)){
        if(Math.max(b.mine,b.theirs)>=b.goal){
          remember(b);
          master.b=null;
          if(b.practice){
            // Stop at the final touch. Both swords stay in hand for another lesson.
            master.until=now+1900;master.saluteAt=now;
            note("Practice · You "+Math.round(b.mine)+" – Master "+Math.round(b.theirs));
            master.say?.(feedback(b));
          }else{
            master.until=now+fallDuration+1040;
            master.saluteAt=b.mine<b.goal&&b.mine>=b.goal-3?now+3440:0;
            f.fallSide=blade?.side;
            if(student)student.fallSide=b.move?.side;
            if(b.mine>=b.goal){
              f.downAt=now;
              master.fallen=prop(sword,null,q.add(V(.36,1,.04)),1);
              note("Duel won · "+Math.round(b.mine)+" – "+Math.round(b.theirs));
            }else{
              drop(weapon.id);note("Duel lost · "+Math.round(b.mine)+" – "+Math.round(b.theirs)+" · Sword dropped");
            }
          }
        }else note("You "+Math.min(b.goal-1,Math.round(b.mine))+" · Master "+Math.min(b.goal-1,Math.round(b.theirs))+" · First to "+b.goal);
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
        footwork(b,p,q,now,d,dt,student?.jump,clear);
        b.sprint=f.sprint;
        think(b,now,d,blade);
        if(b.practice)coach(master,b,now,d);
        look=Math.atan2(dx,dz);
        if(now>b.change){b.circle*=-1;b.change=now+900+b.random()*1500}
        const mode=b.move?.mode;
        const close=mode==="wind"||mode==="cut"&&now-b.move.at<strikeDelay(b.move)+40;
        const distance=measure(b,now,close,mode);
        const advance=clamp((d-distance)*5,-2.18,d>2.5?4.6:2.25);
        const cross=(close?.33:d>2.6?.34:b.corner?1.92:
          b.exit==="angle"&&mode==="cut"?1.81:b.style==="patient"?.64:b.style==="elusive"?1.62:1.13)*b.circle;
        if(now>b.salute&&d>.01){
          vx=(dx*advance+dz*cross)/d;vz=(dz*advance-dx*cross)/d;
        }
      }
    }
  }else if(now>master.until&&d>2.5){
    const x=40.5-q.x,z=136.8-q.z;
    if(Math.hypot(x,z)>.1){vx=x;vz=z;look=Math.atan2(x,z)}
  }
  if(!master.b&&master.talk&&!master.fallen&&now>=master.until){
    vx=vz=0;look=Math.atan2(master.talk.tx-q.x,master.talk.tz-q.z);
  }
  const goal=master.b?p:{x:40.5,z:136.8};
  const via=route(q,goal);
  if(via!==goal&&(vx||vz)){
    vx=via.x-q.x;vz=via.z-q.z;
    look=Math.atan2(vx,vz);
  }
  const chase=master.b&&!master.b.practice&&d>2.5&&(d>4||master.b.retreat>.32);
  master.pace=clamp((master.pace||0)+dt*(chase?2.1:-3.2),0,1);
  f.sprint=master.b?master.pace:0;
  const speedLimit=master.b?2.25+2.35*f.sprint:1.15;
  const step=dt*Math.min(1,speedLimit/Math.max(.01,Math.hypot(vx,vz)));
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
  }else if(!master.b&&!master.talk&&now>master.until&&d>5&&Math.hypot(vx,vz)<.1){
    const beat=now%11500,side=sides[Math.floor(now/11500)%4];
    if(beat<900)f.blade={mode:"wind",side,at:now-beat};
    else if(beat<2010)f.blade={mode:"cut",side,at:now-beat+900,power:2/3};
  }
  hold(f,master.fallen?null:sword,null,now,false);
  recover(f,now);
}

// Only the challenger runs the AI. Spectators never publish their copy.
export function masterPose(master,now){
  if(!master||master.watching||(!master.b&&now>=master.until))return null;
  const f=master.f,q=f.root.position;
  return {x:q.x,z:q.z,yaw:f.root.rotation.y,active:!!master.b,
    blade:f.blade,wear:f.wear,sprint:f.sprint,downAt:f.downAt,fallSide:f.fallSide,
    dropped:master.fallen?master.until-fallDuration-1040:0,
    bind:f.bind?.time>=now-1500?f.bind:null,
    student:master.b?.studentBind?.time>=now-1500?master.b.studentBind:null};
}
export function spectate(master,peers,viewer,now,dt){
  if(master.b||master.fallen||now<master.until)return false;
  const {f}=master,root=f.root,q=root.position;
  let selected=null;
  if(Math.hypot(viewer.x-39,viewer.z-137)<45){
    const clock=performance.now();
    for(const peer of peers.values()){
      if(!peer.master||clock-peer.last>1800)continue;
      if(peer===master.watching){selected=peer;break}
      if(!selected||peer.master.active&&!selected.master.active)selected=peer;
    }
  }
  if(!selected){
    if(master.watching){
      master.watching=null;master.watchBlade?.dispose();master.watchBlade=null;
      f.downAt=0;f.blade=f.bind=f.checkBlade=null;f.swordPose=null;f.engaged=false;
      master.lastClash=0;
    }
    return false;
  }
  const m=selected.master,reset=master.watching!==selected||Math.hypot(m.x-q.x,m.z-q.z)>4;
  master.watching=selected;
  if(!root.isEnabled())root.setEnabled(true);
  const dx=m.x-q.x,dz=m.z-q.z,k=reset?1:1-Math.exp(-dt*19);
  q.set(q.x+k*dx,15,q.z+k*dz);
  root.rotation.y=reset?m.yaw:turn(root.rotation.y,m.yaw,dt*14);
  const speed=reset?0:k/dt,cos=Math.cos(m.yaw),sin=Math.sin(m.yaw);
  f.advance=clamp((dx*sin+dz*cos)*speed/2.25,-1,1);
  f.lateral=clamp((dx*cos-dz*sin)*speed/2.25,-1,1);
  f.sprint=m.sprint;f.wear=m.wear;f.engaged=m.active;
  f.downAt=m.downAt;f.fallSide=m.fallSide;f.blade=m.blade;
  f.bind=m.bind;f.checkBlade=m.student?.result!=="hit"?m.student:null;
  T.Animate(f,Math.min(1,Math.hypot(dx,dz)*speed/2.25),f.advance<-.03);
  const distance=Math.hypot(viewer.x-q.x,viewer.y-q.y,viewer.z-q.z);
  f.audible=distance<8;
  const hit=(m.bind?.time??0)>(m.student?.time??0)?m.bind:m.student;
  if(hit&&hit.time>(master.lastClash||0)){
    master.lastClash=hit.time;
    if(now-hit.time<600){
      if(f.audible)audio.swordImpact(hit.perfect?"perfect":hit.result,hit.force,undefined,true);
      if(distance<16&&hit.result!=="hit")clash(f,selected.f,hit);
    }
  }
  if(m.dropped){
    if(!master.watchBlade)master.watchBlade=prop(sword,null,q.add(V(.36,1,.04)),1);
    const t=clamp((now-m.dropped)/470,0,1);
    master.watchBlade.position.y=15.04+1-t*t;
    master.watchBlade.rotation.z=.46+1.11*t;
    const elapsed=now-m.dropped-fallDuration;
    const bend=smooth((elapsed-40)/600)*(1-smooth((elapsed-640)/400));
    if(bend)T.bend(f,.82*bend,1.45*bend);
  }else if(master.watchBlade){
    master.watchBlade.dispose();master.watchBlade=null;
  }
  hold(f,m.dropped?null:sword,null,now,false);
  recover(f,now);
  return true;
}
