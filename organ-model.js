import {Block,Oval,Joint,Surface,V,rot,geometry} from './render.js';
import {ORGAN,ORGAN_KEYS,hasNote,ORGAN_WOOD,keyGeometry,keyContact,limbNotes} from './organ-spec.js';
const wood=()=>Surface('Norrlanda oak',ORGAN_WOOD.oak,1);
let keys=[],bellows=[];
const local=(u,y,d=0)=>V(ORGAN.x-d,y,ORGAN.z-u);
export function buildOrgan(){
 const oak=wood(),dark=Surface('Organ dark oak',ORGAN_WOOD.dark,1),red=Surface('Organ madder',[132,63,40],2),green=Surface('Organ mineral green',[76,105,77],2),gilt=Surface('Organ ochre',ORGAN_WOOD.gilt,2),pale=Surface('Organ scraped wood',ORGAN_WOOD.pale,1),pipe=Surface('Tin-lead pipes',[146,142,126],-1),black=Surface('Pipe mouth',[39,36,31],-1),hide=Surface('Folded leather',[70,47,33],1);
 const b=(name,u,y,d,w,h,depth,m=oak,solid=false)=>Block(name,local(u,y,d),V(depth,h,w),m,solid);
 // Small beeswax lamps in front of the case, using the church's baked
 // acoustic/lighting system rather than an expensive extra dynamic light.
 const candle=Surface('Organ beeswax',[166,145,111],2),flame=Surface('Organ flame',[255,163,70],-1);flame.Glow=.9;
 for(const s of [-1,1]){
  b('Candle bracket',s*.88,1.40,.36,.16,.065,.27,dark);
  b('Organ beeswax',s*.88,1.54,.48,.046,.22,.046,candle);
  Oval('Organ candle flame',null,local(s*.88,1.70,.48),V(.044,.11,.044),flame);
 }

 // Tall cabinet: open lower sides, narrow keyboard board, painted upper case.
 b('Organ plinth',0,.10,0,1.72,.2,.74,dark,true);
 for(const s of [-1,1]){
  b('Organ upright',s*.78,1.69,0,.11,3.38,.66,oak,true);
  b('Organ console side',s*.45,.68,.07,.07,1.1,.41,dark);
  b('Organ lower painted panel',s*.255,.56,.24,.49,.86,.07,oak);
  b('Gothic painted panel',s*.56,2.45,-.24,.31,1.61,.08,red);
  for(let j=0;j<4;j++){
   const y=1.91+j*.31;
   b('Panel lozenge',s*.56,y,-.187,.135,.135,.027,gilt).rotation.x=Math.PI/4;
   b('Panel leaf',s*.56,y+.12,-.181,.11,.055,.018,green);
  }
 }
 b('Organ lower console board',0,1.04,.2,1.05,.38,.11,oak,true);
 b('Organ upper backboard',0,2.41,-.29,1.55,1.64,.1,oak,true);
 b('Organ windchest',0,1.57,.02,1.64,.24,.63,dark,true);
 b('Organ cornice',0,3.35,0,1.91,.16,.83,oak);
 b('Organ frieze',0,3.19,.37,1.73,.18,.09,red);
 for(let j=0;j<9;j++){
  b('Frieze lozenge',-.77+j*.193,3.19,.43,.10,.10,.025,gilt).rotation.x=Math.PI/4;
  const crown=b('Crenellated Gothic crest',-.78+j*.195,3.46,0,.13,.16,.11,gilt);
  crown.rotation.x=Math.PI/4;
 }
 // The reconstructed flat pipe fields, with descending symmetric pipe lengths.
 const cyl=BABYLON.VertexData.CreateCylinder({height:1,diameter:1,tessellation:9});
 // Kjersgaard's drawing shows two higher side fields, a descending
 // central field, and a lower rank. No claim about surviving pipe pitches.
 const speaking=(u,foot,h,w)=>{
  geometry(cyl,'Tin pipe',local(u,foot+h/2,.12),V(w,h,w),pipe,false,null);
  b('Pipe mouth',u,foot+.115,.12+w/2,.65*w,.032,.012,black);
  b('Pipe foot',u,foot-.035,.12,.028,.07,.028,pipe);
 };
 for(let i=0;i<23;i++)speaking((i-11)*.062,1.72,.38+Math.abs(i-11)*.047,.052);
 for(const s of [-1,1])for(let i=0;i<5;i++)speaking(s*(.44+i*.062),2.30,.44+(i%3)*.11,.05);
 for(let i=0;i<10;i++)speaking(-.34+i*.068,2.12,.73-i*.053,.046);
 b('Pipe rack lower',0,2.12,.16,.74,.045,.06,gilt);
 for(const s of [-1,1])b('Pipe rack side',s*.57,2.29,.16,.31,.045,.06,gilt);
 for(const s of [-1,1]){
  b('Pipe field muntin',s*.43,2.39,.36,.055,1.40,.055,gilt);
  b('Gothic side wing',s*.87,2.49,.03,.10,1.44,.42,oak);
  for(let j=0;j<4;j++){
   b('Painted foliate stem',s*.87,1.97+j*.28,.256,.025,.18,.017,green);
   b('Painted ochre leaf',s*.87,2.04+j*.28,.27,.055,.04,.012,gilt).rotation.x=s*Math.PI/4;
  }
 }
 // Six pointed tracery openings suggested by the modern façade, not an exact copy.
 for(let i=0;i<6;i++)for(const s of [-1,1]){
  let u=-.60+i*.24+s*.047;
  b('Pointed arch fillet',u,3.02,.35,.035,.18,.035,gilt).rotation.x=s*.57;
 }
 b('Organ keyboard apron',0,1.06,.32,1.03,.08,.48,dark);
 b('Wind release lever',.04,1.29,.42,.035,.05,.10,dark);
 b('Manual key label strip',0,1.25,.34,1.02,.065,.028,pale);
 // Individually articulated key paddles; wood in both rows, low broad keyheads rather than piano keys.
 keys=ORGAN_KEYS.map(k=>{
  const pedal=k.row===2;
  const g=keyGeometry(k),{u,y,d}=g;
  const root=Joint(null,'Norrlanda key '+k.id,local(u,y,d));
  const w=g.width,len=g.length;
  // Pivots at the back of the key, so fronts drop on depression.
  Block('Carved key lever',V(-len*.5,0,0),V(len,.049,w),k.row===1?dark:pale,false,root);
  Block('Rounded key head',V(-len+.025,0,0),V(.056,.055,w*1.06),oak,false,root);
  if(pedal){for(let j=0;j<5;j++){const a=j*Math.PI*2/5;Oval('Carved pedal petal',root,V(-len+.055+.025*Math.cos(a),.028,.025*Math.sin(a)),V(.046,.016,.046),oak);}Oval('Pedal rosette centre',root,V(-len+.055,.039,0),V(.032,.02,.032),gilt);}
  return root;
 });
 // Side-by-side external wedge bellows, weights and levers; plausible addition, original bellows lost.
 bellows=[];
 for(let i=0;i<2;i++){
  const z=ORGAN.pumpZ+(i-.5)*.56,x=ORGAN.pumpX;
  Block('Bellows trestle',V(x,.36,z),V(.65,.72,.48),oak,true);
  Block('Bellows lower board',V(x,.74,z),V(.78,.06,.49),dark);
  const top=Joint(null,'Wedge bellows '+i,V(x+.36,.79,z));
  Block('Bellows upper board',V(-.38,0,0),V(.78,.06,.5),oak,false,top);
  Block('Bellows pump handle',V(-.78,.025,0),V(.47,.058,.072),pale,false,top);
  for(let f=0;f<4;f++)Block('Bellows leather fold',V(x-.025,.79+f*.046,z),V(.72,.048,.48),hide);
  bellows.push(top);
 }
 Block('Organ wind trunk',V(ORGAN.x+.26,.53,(ORGAN.z+ORGAN.pumpZ)/2),V(.18,.17,Math.abs(ORGAN.z-ORGAN.pumpZ)-.42),oak);
 for(const [role,x,z,y] of [['play',ORGAN.frontX,ORGAN.z,1.13],['pump',ORGAN.pumpX-.35,ORGAN.pumpZ,1.05]]){
  // Action mesh at visible console or lever, not part of collision.
  const o=Block('Organ '+role+' target',V(x,y,z),V(.055,.085,.12),dark);o.action={organ:role};
 }
}
export const organHighlight=role=>role==='play'?keys:bellows;
export const organContact=k=>keyContact(k,keys[k.id]?.rotation.z||0);
export function animateOrgan(mask,wind,pumping,time,dt){
 const ease=Math.min(1,dt*21);
 for(let i=0;i<keys.length;i++){
  const goal=hasNote(mask,i)?.13:0, r=keys[i].rotation;
  if(Math.abs(goal-r.z)>.001)r.z+=(goal-r.z)*ease;
 }
 for(let i=0;i<bellows.length;i++){
  const goal=-.07-wind*.18-(pumping?.16*Math.sin(time*.004+i*Math.PI):0);
  const r=bellows[i].rotation;r.z+=(goal-r.z)*Math.min(1,dt*9);
 }
}

// Two-link inverse kinematics in torso coordinates. Angles are written
// as Euler rotations so normal player motion immediately resumes on exit.
function reachLimb(joint,hinge,goal,upper,lower,pole){
 const {Vector3:Vec,Quaternion:Q}=BABYLON;
 const delta=goal.subtract(joint.position),distance=Math.max(.05,Math.min(upper+lower-.002,delta.length()));
 const axis=delta.normalize(),along=(upper*upper-lower*lower+distance*distance)/(2*distance);
 pole.subtractInPlace(axis.scale(Vec.Dot(axis,pole))).normalize();
 if(pole.lengthSquared()<.01)pole=V(1,0,0);
 const elbow=axis.scale(along).add(pole.scale(Math.sqrt(Math.max(0,upper*upper-along*along))));
 const fore=axis.scale(distance).subtract(elbow);
 const q=Q.FromUnitVectorsToRef(Vec.Down(),elbow.normalizeToNew(),new Q()),r=Q.FromUnitVectorsToRef(Vec.Down(),fore.normalizeToNew(),new Q());
 joint.rotationQuaternion=hinge.rotationQuaternion=null;
 joint.rotation=q.toEulerAngles();hinge.rotation=Q.Inverse(q).multiply(r).toEulerAngles();
 return r;
}
function smoothContact(f,index,goal,dt){
 f.organContacts??=Array(4).fill(null);
 const prev=f.organContacts[index];
 const next=prev?BABYLON.Vector3.Lerp(prev,goal,1-Math.exp(-Math.max(.001,dt)*26)):goal;
 f.organContacts[index]=next;return next;
}
export function organAnimation(f,r,mask,t,dt=1/60){
 if(!f)return;
 if(r==='play'){
  const {Vector3:Vec,Quaternion:Q}=BABYLON;
  // A small lean into the keyboard brings the upper rank within reach.
  // The pelvis lowers so the active foot can lift without sliding the other.
  f.body.position.set(0,.836,.02);
  f.body.rotation.set(.12,0,0);
  f.root.computeWorldMatrix(true);f.body.computeWorldMatrix(true);
  const inverse=f.body.getWorldMatrix().clone().invert();
  const toBody=world=>Vec.TransformCoordinates(world,inverse);
  const hands=limbNotes(mask,0),feet=limbNotes(mask,2);
  for(let i=0;i<2;i++){
   const side=i?1:-1;
   const k=hands[i];
   const p=k?organContact(k):{x:ORGAN.x-.39-.23+.025-.045,y:1.19,z:ORGAN.z-side*.21};
   const palm=smoothContact(f,i,toBody(V(p.x-.018,p.y+(k?.045:.058),p.z)),dt);
   reachLimb(i?f.rightArm:f.leftArm,i?f.rightElbow:f.leftElbow,palm,.274,.308,V(side*.7,-1,-.35));
   const pedal=feet[i],contact=pedal?organContact(pedal):null;
   // Boot toes project .17 m ahead of the ankle and the sole is .072 m below it.
   const ankle=contact?V(contact.x-.17,contact.y+.072,contact.z):V(ORGAN.playerX-.035,.075,ORGAN.playerZ-side*.105);
   const goal=smoothContact(f,2+i,toBody(ankle),dt);
   const lower=reachLimb(i?f.rightLeg:f.leftLeg,i?f.rightKnee:f.leftKnee,goal,.364,.364,V(side*.15,0,1));
   const flat=Q.Inverse(Q.FromEulerVector(f.body.rotation));
   // counter the thigh/shin inclination to keep the sole planted on the pedal.
   f.boots[i].rotationQuaternion=null;f.boots[i].rotation=Q.Inverse(lower).multiply(flat).toEulerAngles();
  }
  f.head.rotation.x=.25;f.head.rotation.y=(((hands[0]?.column??hands[1]?.column??6.5)+(hands[1]?.column??hands[0]?.column??6.5))*.5-6.5)*.025;
 }else if(r==='pump'){
  f.organContacts=null;
  const w=Math.sin(t*.004);
  f.leftArm.rotation=rot(-72+w*17,0,6);f.rightArm.rotation=rot(-72+w*17,0,-6);
  f.leftElbow.rotation.x=f.rightElbow.rotation.x=-.35;f.body.rotation.x=.07+w*.035;
 }
}
