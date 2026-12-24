import {Block,Oval,Joint,Surface,V,rot,geometry} from './render.js';
import {ORGAN,ORGAN_KEYS,hasNote} from './organ-spec.js';
const wood=()=>Surface('Norrlanda oak',[117,80,49],1);
let keys=[],bellows=[];
const local=(u,y,d=0)=>V(ORGAN.x-d,y,ORGAN.z-u);
export function buildOrgan(){
 const oak=wood(),dark=Surface('Organ dark oak',[67,44,29],1),red=Surface('Organ madder',[132,63,40],2),green=Surface('Organ mineral green',[76,105,77],2),gilt=Surface('Organ ochre',[175,133,69],2),pale=Surface('Organ scraped wood',[157,118,75],1),pipe=Surface('Tin-lead pipes',[146,142,126],-1),black=Surface('Pipe mouth',[39,36,31],-1),hide=Surface('Folded leather',[70,47,33],1);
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
  const u=pedal?(k.column-3.5)*.12:(k.column-6.5)*.068;
  const y=pedal?.18:k.row===1?1.18:1.105,d=pedal?.24:k.row===1?.32:.39;
  const root=Joint(null,'Norrlanda key '+k.id,local(u,y,d));
  const w=pedal?.102:k.row===1?.039:.062,len=pedal?.44:k.row===1?.16:.23;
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
