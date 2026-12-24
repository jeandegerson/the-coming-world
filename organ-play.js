import {ORGAN,ORGAN_KEYS,MANUAL,PEDALS,DEFAULT_KEYS,bit,hasNote,validOrganPacket,windStep,nearOrgan,atStation,midiKey,ORGAN_WOOD,keyGeometry} from './organ-spec.js';
import {PipeOrgan} from './organ-audio.js';
import {animateOrgan,organAnimation} from './organ-model.js';
import {audio} from './audio.js';
import {world,organLease,sendOrgan,request} from './network.js';
import {V,rot,noise} from './render.js';

export {organAnimation};
const sound=new PipeOrgan(audio.organRoute);
let role=null,leases={},epoch=0,edges=[],remoteEdges=[],localMask=0,wind=1,playing=null,pump=null,readAt=0,renewAt=0,sentAt=0,dirty=false,
    pending=false,refreshing=false,pendingPacket=null,lastPumpCue=0,eventRefresh=0,panel=null,handlers=null,midi=null,midiInputs=[],learn=null;
const sources=new Map(),counts=new Map(),buttons=new Map(),touchControls=new Map();
const nativeTouch='ontouchstart' in window;
let stationQueue=Promise.resolve(),renewing=false;
function changeStation(operation,r){
 const job=stationQueue.then(()=>organLease(operation,r));
 stationQueue=job.catch(()=>{});return job;
}
// Browser audio failures must not prevent releasing controls or leaving.
function safeSound(fn){try{fn();}catch(error){sound.reset?.();console.warn('Organ audio interrupted',error?.message);}}
let keymap={...DEFAULT_KEYS};
try{const x=JSON.parse(localStorage.getItem('tcw.organKeys')||'null');if(x&&typeof x==='object'&&Object.values(x).every(n=>Number.isInteger(n)&&n>=0&&n<30))keymap=x;}catch{}
const current=()=>world.now();
export const organActive=()=>!!role||pending;
export const organRole=()=>role;
export const organStatus=()=>role?role:(!world.online?'offline':'');
export const currentOrganMask=()=>role==='play'?localMask:(playing?.mask||0);
const owns=(r)=>leases[r]?.id===world.state?.id&&leases[r].expires>current();
function applyLeases(next){leases=next||{};}
async function refresh(){
 if(refreshing||pending||!world.online||world.preview)return;
 refreshing=true;const before=epoch;
 try{const next=await organLease('read');if(before===epoch)applyLeases(next);if(pendingPacket){const p=pendingPacket;pendingPacket=null;receiveOrgan(p,false);}}
 catch{}finally{refreshing=false;}
}
function payload(r=role){
 const lease=leases[r];if(!lease)return;
 return {id:world.state.id,role:r,generation:lease.generation,at:current(),mask:r==='play'?localMask:0,wind,pump:r==='pump',...(r==='play'?{edges:edges.slice(-24)}:{})};
}
function transmit(immediate=false){
 if(!role||!owns(role))return;
 const t=performance.now();
 if(!immediate&&t-sentAt<75)return;
 sentAt=t;dirty=false;const p=payload();
 if(p){edges=[];sendOrgan(p);}
}
function releaseSources(broadcast=true){
 sources.clear();counts.clear();touchControls.clear();localMask=0;dirty=true;edges.push([current(),0]);
 for(const b of buttons.values())b.classList.remove('pressed');
 safeSound(()=>sound.silence());if(broadcast)transmit(true);
}
function press(key,input){
 if(role!=='play'||!ORGAN_KEYS[key]||sources.has(input))return;
 sources.set(input,key);let n=(counts.get(key)||0)+1;counts.set(key,n);
 if(n===1){localMask+=bit(key);dirty=true;edges.push([current(),localMask]);buttons.get(key)?.classList.add('pressed');safeSound(()=>sound.on(key));transmit();}
}
function release(input){
 if(!sources.has(input))return;
 const key=sources.get(input);sources.delete(input);
 const n=(counts.get(key)||0)-1;
 if(n<=0){counts.delete(key);if(hasNote(localMask,key))localMask-=bit(key);dirty=true;edges.push([current(),localMask]);buttons.get(key)?.classList.remove('pressed');safeSound(()=>sound.off(key));transmit();}
 else counts.set(key,n);
}
export function receiveOrgan(p,allowRefresh=true){
 const t=current();if(!validOrganPacket(p,t)||p.id===world.state?.id)return;
 const l=leases[p.role];
 if(!l||l.id!==p.id||l.generation!==p.generation||l.expires<t){
  if(allowRefresh&&performance.now()>eventRefresh){pendingPacket=p;eventRefresh=performance.now()+900;readAt=performance.now()+ORGAN.refreshMs;refresh();}
  return;
 }
 if(p.role==='play'){
  if(playing&&playing.generation===p.generation&&p.at<playing.at)return;
  const previous=playing?.generation===p.generation?playing.mask:0;
  if(playing?.generation!==p.generation)remoteEdges=[];
  const list=p.edges?.length?p.edges:[[p.at,p.mask]];
  for(const e of list)if(!remoteEdges.length||e[0]>=remoteEdges.at(-1)[0])remoteEdges.push(e);
  remoteEdges=remoteEdges.slice(-64);playing={...p,mask:previous};wind=p.wind;
 } else pump=p;
}
function removeMidi(){
 for(const input of midiInputs)input.onmidimessage=null;
 midiInputs=[];if(midi)midi.onstatechange=null;
 for(const source of sources.keys())if(source.startsWith('midi:'))release(source);
 midi=null;
}
async function setupMIDI(){
 // Fixed channels; never surprise a player with a permission prompt.
 if(!navigator.requestMIDIAccess||!navigator.permissions)return;
 try{if((await navigator.permissions.query({name:'midi',sysex:false})).state!=='granted'||role!=='play')return;}catch{return;}
 navigator.requestMIDIAccess({sysex:false}).then(access=>{
  if(role!=='play')return;
  midi=access;
  const connect=()=>{
   for(const input of midiInputs)input.onmidimessage=null;
   midiInputs=[...access.inputs.values()];
   for(const input of midiInputs)input.onmidimessage=e=>{
    if(role!=='play')return;
    let [st,n,v]=e.data;let cmd=st&240,ch=st&15,key=midiKey(n,ch),source='midi:'+input.id+':'+ch+':'+n;
    if(cmd===144&&v&&key!==undefined)press(key,source);
    else if(cmd===128||cmd===144)release(source);
    else if(cmd===176&&[120,123].includes(n))for(const k of sources.keys())if(k.startsWith('midi:'+input.id+':'+ch+':'))release(k);
   };
  };
  midi.onstatechange=()=>{for(const k of sources.keys())if(k.startsWith('midi:'))release(k);connect();};connect();
 }).catch(()=>{});
}
function button(text,fn){let b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;return b;}
let woodGrain=null,lastTouchTap=null;
function organTexture(){
 if(woodGrain)return woodGrain;
 const c=document.createElement('canvas');c.width=96;c.height=128;
 const ctx=c.getContext('2d'),im=ctx.createImageData(c.width,c.height);
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
  const n=noise(x*.56,y*.045),patch=noise(2+x*.024,6+y*.024)-.5;
  const a=(.78+noise(7+x*.079,3+y*.085)*.32+patch*.36)*(.74+.4*n);
  const i=(y*c.width+x)*4;const value=a<1?0:255;
  im.data.set([value,value,value,Math.min(70,Math.abs(a-1)*135)],i);
 }
 ctx.putImageData(im,0,0);woodGrain=c.toDataURL();return woodGrain;
}
function decorateKey(b,k){
 const g=keyGeometry(k),pedal=k.row===2,spacing=pedal?.12:.068;
 b.className=pedal?'pedalKey':k.row?'upperKey':'lowerKey';
 b.style.setProperty('--column',k.column);b.style.setProperty('--key-width',g.width/spacing);
 b.style.setProperty('--key-wood', 'rgb('+ORGAN_WOOD[k.row===1?'dark':'pale'].join(',')+')');
 const lever=document.createElement('span');lever.className='woodLever';lever.setAttribute('aria-hidden','true');
 const head=document.createElement('span');head.className='woodKeyHead';
 if(pedal){
  const rose=document.createElementNS('http://www.w3.org/2000/svg','svg');rose.setAttribute('viewBox','0 0 48 48');rose.classList.add('pedalRosette');
  for(let j=0;j<5;j++){const petal=document.createElementNS(rose.namespaceURI,'ellipse');petal.setAttribute('cx','24');petal.setAttribute('cy','13');petal.setAttribute('rx','8');petal.setAttribute('ry','11');petal.setAttribute('transform','rotate('+j*72+' 24 24)');rose.append(petal);}
  const centre=document.createElementNS(rose.namespaceURI,'circle');centre.setAttribute('cx','24');centre.setAttribute('cy','24');centre.setAttribute('r','5');centre.classList.add('rosetteCentre');rose.append(centre);head.append(rose);
 }
 const label=document.createElement('span');label.className='woodNote';label.textContent=k.name;head.append(label);lever.append(head);b.replaceChildren(lever);
}
function setupPanel(){
 if(panel)return;
 panel=document.createElement('section');panel.id='organPanel';panel.hidden=true;panel.setAttribute('aria-label','Organ');panel.style.setProperty('--grain','url('+organTexture()+')');for(const [name,c] of Object.entries(ORGAN_WOOD))panel.style.setProperty('--'+name,'rgb('+c.join(',')+')');document.body.append(panel);
}
function showPanel(){
 setupPanel();panel.replaceChildren();panel.hidden=false;
 const head=document.createElement('div');head.className='organHead';
 if(role==='pump'){const title=document.createElement('strong');title.textContent='Bellows';head.append(title);}
 head.append(button('Leave',()=>leaveOrgan()));
 panel.append(head);buttons.clear();
 if(role==='pump'){
  const p=document.createElement('p');p.textContent='You are working the bellows. The organist can play while you supply the wind.';panel.append(p);return;
 }
 const manual=document.createElement('div');manual.className='organManual';
 for(const k of MANUAL){
  const b=button(k.name,()=>{});decorateKey(b,k);b.dataset.note=k.id;b.setAttribute('aria-label','Manual '+k.name);
  manual.append(b);buttons.set(k.id,b);
 }
 const pedal=document.createElement('div');pedal.className='organPedals';
 for(const k of PEDALS){const b=button(k.name,()=>{});decorateKey(b,k);b.dataset.note=k.id;b.setAttribute('aria-label','Pedal '+k.name);pedal.append(b);buttons.set(k.id,b);}
 const controls=document.createElement('div');controls.className='organControls';
 const status=document.createElement('small');status.className='organHint';status.textContent='Hold keys together · release independently';
 const custom=button('Key mapping',()=>{
  learn=learn===null?-1:null;status.textContent=learn!==null?'Tap a note, then press its computer key':'Hold keys together · release independently';
  panel.classList.toggle('remapping',learn!==null);
 });
 controls.append(custom,status);
 panel.append(manual,pedal,controls);
 for(const [id,b] of buttons){
  b.addEventListener('pointerdown',e=>{
   if(nativeTouch&&e.isTrusted&&e.pointerType==='touch')return;
   if(e.button!==0)return;
   e.preventDefault();e.stopPropagation();
   const input='pointer:'+e.pointerId;
   release(input);
   if(learn!==null){learnNote(id);return;}
   try{b.setPointerCapture?.(e.pointerId);}catch{}
   press(id,input);
  });
 }
}
function learnNote(id){
 learn=id;const hint=panel?.querySelector('.organHint');if(hint)hint.textContent='Press the computer key for '+ORGAN_KEYS[id].name;
}
const touchId=t=>'touch:'+t.identifier;
function controlAt(target){
 const b=target?.closest?.('button');
 return b&&panel?.contains(b)&&!b.disabled?b:null;
}
function reconcileTouchList(touches){
 const active=new Set(Array.from(touches||[],touchId));
 // The native touch list, not pointer capture, is authoritative on iOS.
 // Recover even if the browser omitted an individual touchend/cancel.
 for(const input of sources.keys())if(input.startsWith('touch:')&&!active.has(input))release(input);
 for(const input of touchControls.keys())if(!active.has(input))touchControls.delete(input);
}
function touchInput(e){
 if(!role)return;
 let handled=false;
 for(const t of e.changedTouches||[]){
  const id=touchId(t);
  if(e.type==='touchstart'){
   const b=controlAt(t.target);
   if(!b)continue;
   handled=true;release(id);touchControls.delete(id);
   if(b.dataset.note!==undefined){
    const n=Number(b.dataset.note);
    if(learn!==null)learnNote(n);else press(n,id);
   }else touchControls.set(id,{b,x:t.clientX,y:t.clientY});
  }else if(e.type==='touchmove'){
   const tap=touchControls.get(id);
   if(tap&&Math.hypot(t.clientX-tap.x,t.clientY-tap.y)>18)touchControls.delete(id);
   handled ||= !!tap||sources.has(id);
  }else{
   const tap=touchControls.get(id);
   handled ||= !!tap||sources.has(id)||!!controlAt(t.target);
   touchControls.delete(id);release(id);
   // Multi-touch Safari does not reliably synthesize click. Execute the
   // completed Leave/Key mapping tap directly, once, with click suppressed.
   if(tap&&e.type==='touchend'&&tap.b.isConnected&&tap.b.contains(document.elementFromPoint(t.clientX,t.clientY))){
    if(e.cancelable)e.preventDefault();
    lastTouchTap={b:tap.b,at:performance.now()};tap.b.click();
   }
  }
 }
 reconcileTouchList(e.touches);
 if(handled&&e.cancelable)e.preventDefault();
}

function installInput(){
 if(handlers)return;
 const down=e=>{
  if(!role)return;
  if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();leaveOrgan();return;}
  if(role!=='play'||e.target?.tagName==='SELECT')return;
  if(learn!==null){e.preventDefault();e.stopImmediatePropagation();if(learn>=0){for(const code in keymap)if(keymap[code]===learn)delete keymap[code];keymap[e.code]=learn;try{localStorage.setItem('tcw.organKeys',JSON.stringify(keymap));}catch{}learn=null;panel.classList.remove('remapping');panel.querySelector('.organHint').textContent='Key mapping saved';}return;}
  const id=keymap[e.code];if(id===undefined)return;
  e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)press(id,'key:'+e.code);
 };
 const up=e=>{if(role==='play'&&sources.has('key:'+e.code)){e.preventDefault();e.stopImmediatePropagation();release('key:'+e.code);}};
 const pointerEnd=e=>{
  const input='pointer:'+e.pointerId;
  if(!sources.has(input))return;
  release(input);if(e.cancelable)e.preventDefault();
 };
 const pointerMove=e=>{if(e.pointerType==='mouse'&&e.buttons===0&&sources.has('pointer:'+e.pointerId))pointerEnd(e);};
 const blur=()=>{if(role==='play')releaseSources();};
 const hide=()=>{if(document.hidden&&role)leaveOrgan();};
 handlers={down,up,blur,hide,pointerEnd,pointerMove};
 for(const kind of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(kind,pointerEnd,true);
 window.addEventListener('pointermove',pointerMove,true);
 for(const kind of ['touchstart','touchmove','touchend','touchcancel'])window.addEventListener(kind,touchInput,{capture:true,passive:false});
 window.addEventListener('contextmenu',e=>{if(role&&panel?.contains(e.target))e.preventDefault();},true);
 window.addEventListener('click',e=>{if(e.isTrusted&&lastTouchTap&&performance.now()-lastTouchTap.at<500&&lastTouchTap.b.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();}},true);
 window.addEventListener('keydown',down,true);window.addEventListener('keyup',up,true);
 window.addEventListener('blur',blur);window.addEventListener('orientationchange',blur);window.addEventListener('pagehide',()=>{if(role)leaveOrgan();});document.addEventListener('visibilitychange',hide);
}
let finish=null;
export async function startOrgan(r,p,enter,exit,notify){
 if(role||pending||!atStation(p,r)||!world.online||world.preview){notify('Move closer to the '+(r==='play'?'organ':'bellows'));return;}
 pending=true;
 try{
  await request('save');
  ++epoch;applyLeases(await changeStation('claim',r));
  if(!owns(r))throw Error('This station is occupied');
  role=r;wind=1;edges=[];dirty=true;sentAt=0;renewAt=performance.now()+ORGAN.refreshMs;finish=exit;
  enter(r);installInput();showPanel();if(r==='play')setupMIDI();transmit(true);
 }catch(e){notify(e?.message||'Could not use the organ');if(role)leaveOrgan();}
 finally{pending=false;}
}
export function leaveOrgan(){
 if(!role)return;
 const r=role,end=finish,lease=leases[r],id=world.state?.id;
 // Exit is entirely local and synchronous, irrespective of a stuck finger,
 // audio device interruption, or a delayed network acknowledgement.
 ++epoch;const exited=epoch;role=null;pending=false;finish=null;learn=null;
 if(panel){panel.hidden=true;panel.classList.remove('remapping');}
 document.body.classList.remove('organ-playing');
 try{
  releaseSources(false);
  if(id&&lease&&lease.id===id&&lease.expires>current()){
   const packet={id,role:r,generation:lease.generation,at:current(),mask:0,wind,pump:false,...(r==='play'?{edges:[[current(),0]]}:{})};
   sendOrgan(packet);
  }
 }finally{
  localMask=0;dirty=false;edges=[];
  try{removeMidi();}catch{}
  try{end?.();}finally{
   changeStation('release',r).then(next=>{if(epoch===exited)applyLeases(next);}).catch(()=>{});
  }
 }
}
function clearPose(f){
 if(!f?.organContacts)return;
 f.organContacts=null;f.head.rotation.y=0;
 for(const boot of f.boots)boot.rotation.set(0,0,0);
 f.leftElbow.rotation=rot(-16,0,0);f.rightElbow.rotation=rot(-16,0,0);
}
export function tickOrgan(dt,pos,yaw,f,peers,inside,now){
 const t=performance.now(),near=nearOrgan(pos),maybeNear=nearOrgan(pos,ORGAN.range+8);
 if(role&&(!world.online||document.hidden)){leaveOrgan();}
 if(maybeNear&&world.online&&t>=readAt){readAt=t+(role||playing||pump?ORGAN.refreshMs:12000);refresh();}
 if(role&&!renewing&&t>=renewAt){renewAt=t+ORGAN.refreshMs;const r=role,generation=epoch;renewing=true;
  changeStation('claim',r).then(next=>{if(role===r&&epoch===generation){applyLeases(next);if(!owns(r))leaveOrgan();}}).catch(()=>{if(role===r&&epoch===generation)leaveOrgan();}).finally(()=>{renewing=false;});
 }
 if(role&&!owns(role))leaveOrgan();
 const ok=(p,r)=>p&&p.generation===leases[r]?.generation&&p.id===leases[r]?.id&&leases[r]?.expires>now&&now-p.at<ORGAN.staleMs;
 if(!ok(playing,'play')){playing=null;remoteEdges=[];}
 else while(remoteEdges.length&&remoteEdges[0][0]<now-120){playing.mask=remoteEdges.shift()[1];}
 if(!ok(pump,'pump'))pump=null;
 const mask=role==='play'?localMask:playing?.mask||0;
 const pumping=role==='pump'||!!pump?.pump;
 if(role==='play')wind=windStep(wind,dt,localMask,pumping,!leases.pump||leases.pump.expires<=now);
 else if(playing)wind=playing.wind;
 else wind=Math.min(1,wind+.1*dt);
 if(role&&(dirty||t-sentAt>=ORGAN.heartbeatMs))transmit();
 const helper=!!mask&&!pumping&&(!leases.pump||leases.pump.expires<=now);
 if(near){
  const dx=ORGAN.x-pos.x,dz=ORGAN.z-pos.z,dist=Math.hypot(dx,dz);
  safeSound(()=>sound.update(mask,wind,dist,inside,(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(2,dist)));
  animateOrgan(mask,wind,pumping||helper,now,dt);
  if((pumping||helper)&&t-lastPumpCue>700){lastPumpCue=t;audio.cue('wood',.14*Math.max(0,1-dist/12));}
 }else safeSound(()=>sound.silence());
 if(role)organAnimation(f,role,mask,now,dt);else clearPose(f);
 for(const [r,packet] of [['play',playing],['pump',pump]])if(packet)organAnimation(peers.get(packet.id)?.f,r,mask,now,dt);
 for(const [id,peer] of peers)if(id!==playing?.id)clearPose(peer.f);
 return {playing:!!(role==='play'||playing),helper,pumping,mask,wind};
}
