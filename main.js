import {PROPERTIES,STEWARD,propertyByDoor,propertyInside,INNKEEPER,INN_ROOMS} from "./housing-spec.js";
import {CROP_PLOTS,CROP_KINDS,CROP_CENTER,cropStage,buildCropFields,syncCrops,cropTarget,cropNear,cropAccessible} from "./crops.js";
import {ORGAN,atStation} from "./organ-spec.js";
import {buildOrgan,organHighlight} from "./organ-model.js";
import {startOrgan,leaveOrgan,organActive,organRole,receiveOrgan,tickOrgan,organAnimation} from "./organ-play.js";
import {MILL,millUpper,inMill,inBakery,millFrame,millNodes,ovenSlot,ovenStage} from "./mill.js";
import {canShear,occupied,SHEAR_MS,REGROW_MS,REACH} from "./shearing.js";
import {EFFORT,footSpeed,waterSpeed,movementEffort,swingEffort} from "./nourishment.js";
import {chooseLine,enqueue,flush,conversation,routineTime,acceptInteraction,SERVICE_HEARTBEAT,SERVICE_TTL,TALK_REACH,HEARING} from "./dialogue.js";
import {specialName} from "./dialogue-lines.js";
import {instructor,train,bout,inWard,lessons,masterPose,spectate} from "./fencing.js";
import {channel} from "./village.js";

import {brook,clearing,pathDistance,smooth as ease} from "./woodmap.js";
import {pineStream} from "./marches.js";
import {stream,inChapel} from "./longwood.js";
import {animals,populateAnimals,updateAnimals,react} from "./animals.js";
import {sendAnimal,sendLesson} from "./network.js";
import {berryPlants,distantResource,resourceDistance,makeResourceBatches} from "./gather.js";
import {household,folk,homes,populate,lieDown} from "./life.js";
import {trips} from "./routes.js";
import * as Camp from "./camp.js";
import {boat,buildBoat,syncBoat,row,afloat,land} from "./skiff.js";
import { stable, horses, ride, nearby, activity, fishingPhase, fishResultDuration } from "./outdoors.js";
import * as T from "./town.js";
import { partition,treeKey,lightTree,brighten,syncForest,fallTrees,V, solids, bake, rainWindows, acousticSources, sheltered, renderer, degree, targets } from "./render.js";
import { world, connect, publish, request, sendLog, sendBell, sendDialogue, sendNpcService, physical, spendEffort,logout } from "./network.js";
import {
  actors, recover, fallDuration, retreatYaw, backstep, strokeBack, jumpPhase, jumpPose, clash, sweep, bladeDuration, chopBeat, workForge,
  traveler,
  turn,
  hold,
  prop,
  portion,
  smooth,swimPose,millGesture,
} from "./actors.js";
import { audio } from "./audio.js";
import { $, speech, bubbles, held, ui, choose, focusAction, selectedTarget, activeNpcInteraction, draw, note, personalMessage } from "./ui.js";
if (!window.BABYLON?.Engine.isSupported()) {
  audio.PaintTownMenu();
  $("warning").textContent =
    "This browser could not start WebGL. Open the game in Safari or another browser with hardware acceleration.";
  $("enter").hidden = true;
  throw new Error("WebGL unavailable");
}
activity.organActive=organActive;activity.organRole=organRole;
const touchDisplay = matchMedia("(pointer: coarse)").matches;
const iphone = /iPhone|iPod/.test(navigator.userAgent);
const mobile = touchDisplay || iphone;
let smoothGraphics = !mobile;
try{if(mobile)smoothGraphics=localStorage.getItem("tcw.graphics")==="smooth"}catch{}
let idleGraphics=false,lastGraphicsMotion=performance.now(),graphicsPose=null;
const frameTarget=()=>smoothGraphics?60:idleGraphics?20:30;
function wakeGraphics(){
  lastGraphicsMotion=performance.now();
  if(idleGraphics){idleGraphics=false;if(mobile)engine.maxFPS=frameTarget()+1;frameTime=actualTime=count=stableSamples=0;}
}
for(const event of ["pointerdown","keydown","wheel"])window.addEventListener(event,wakeGraphics,{passive:true});
window.addEventListener("pointermove",e=>{if(e.buttons||e.pointerType==="touch")wakeGraphics()},{passive:true});
const B = BABYLON,
  canvas = $("view"),
  engine = new B.Engine(canvas, !mobile, {
    stencil: false,
    preserveDrawingBuffer: false,
  }),
  scene = new B.Scene(engine);
// All game input is handled below. Avoid Babylon doing another scene pick
// on each touch and competing for pointer capture or keyboard focus.
scene.detachControl();
scene.skipPointerMovePicking = true;
scene.clearColor = new B.Color4(66 / 255, 71 / 255, 91 / 255, 1);
const camera = new B.FreeCamera("Walk", V(), scene),
  shade = renderer(scene);
camera.minZ = 0.065;
camera.maxZ = 170;
camera.inputs.clear();
partition(scene);
// One FPS of tolerance prevents 60 Hz vsync rounding from skipping an extra refresh.
if (mobile) engine.maxFPS = frameTarget()+1;
const graphicsButton = $("graphicsMode");
graphicsButton.hidden = !mobile;
function syncGraphics(){
  graphicsButton.textContent=smoothGraphics?"Frame rate: Smooth (60 FPS)":"Frame rate: Balanced (30 FPS)";
  graphicsButton.setAttribute("aria-pressed",String(smoothGraphics));
  if(mobile)engine.maxFPS=frameTarget()+1;
}
graphicsButton.onclick=()=>{
  wakeGraphics();
  smoothGraphics=!smoothGraphics;
  try{localStorage.setItem("tcw.graphics",smoothGraphics?"smooth":"balanced")}catch{}
  syncGraphics();
  resolution=pixelLimit();
  resize();
};
syncGraphics();
const pixelLimit = () => Math.min(
  devicePixelRatio,
  mobile ? (smoothGraphics?1.35:1.05) : 1.55,
  Math.sqrt((mobile ? 1000000 : 1800000) / Math.max(1,innerWidth * innerHeight)),
);
let ceiling=pixelLimit(),resolution=ceiling;
function resize() {
  ceiling=pixelLimit();
  resolution=Math.min(resolution,ceiling);
  if(Math.abs(engine.getHardwareScalingLevel()-1/resolution)>.0001)
    engine.setHardwareScalingLevel(1 / resolution);
  engine.resize();
}
resize();
new ResizeObserver(resize).observe(canvas);
const page = document.documentElement;
const modeButton = $("screenMode");
const installed = matchMedia("(display-mode: standalone)");
function syncMode() {
  const active = document.fullscreenElement || document.webkitFullscreenElement;
  modeButton.hidden = !!(
    navigator.standalone ||
    installed.matches ||
    (!iphone &&
      !document.fullscreenEnabled &&
      !document.webkitFullscreenEnabled)
  );
  modeButton.textContent = active ? "Exit full screen" : "Full screen";
  requestAnimationFrame(resize);
}
modeButton.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (document.webkitFullscreenElement) document.webkitExitFullscreen();
    else if (document.fullscreenEnabled) await page.requestFullscreen();
    else if (document.webkitFullscreenEnabled) page.webkitRequestFullscreen();
    else $("screenHelp").showModal();
  } catch {
    if (iphone) $("screenHelp").showModal();
    else modeButton.textContent = "Retry full screen";
  }
};
document.addEventListener("fullscreenchange", syncMode);
document.addEventListener("webkitfullscreenchange", syncMode);
document.addEventListener("webkitfullscreenerror", () => {
  if (iphone) $("screenHelp").showModal();
});
installed.addEventListener("change", syncMode);
syncMode();
// Keyboard animation should not reallocate the WebGL drawing buffer.
function fitChat() {
  const vv=window.visualViewport, root=document.documentElement;
  const focused=document.activeElement===$("message");
  const w=canvas.clientWidth, h=canvas.clientHeight;
  const compact=!!(focused && vv && w && h && h-vv.height>75);
  root.classList.toggle("typing",compact);
  // Move the focused field before the keyboard opens so Safari needn't
  // pan to a field at the bottom of the page. Keep the log on the left.
  const across=!!(focused && vv && w>h && vv.width>=480 && (compact || h<=500));
  root.classList.toggle("chat-across",across);
  if(compact || across){
    root.style.setProperty("--compose-width",vv.width+"px");
    // Cancel Safari's automatic pan without resizing the scene or changing projection.
    root.style.setProperty("--compose-left",vv.offsetLeft+"px");
    root.style.setProperty("--compose-top",vv.offsetTop+"px");
    root.style.setProperty("--compose-height",vv.height+"px");
  }
  if(focused) $("lines").scrollTop=$("lines").scrollHeight;
}
$("message").addEventListener("focus",fitChat);
$("message").addEventListener("blur",()=>requestAnimationFrame(fitChat));
window.addEventListener("resize", fitChat);
window.addEventListener("orientationchange",()=>setTimeout(fitChat,350));
window.addEventListener("pageshow",fitChat);
window.visualViewport?.addEventListener("resize", fitChat);
window.visualViewport?.addEventListener("scroll", fitChat);
fitChat();
audio.PaintTownMenu();
audio.PrepareVillageAudio();
const nameTags=new Map();
let f,
  pos = V(0, 0, -2.3),
  lookUntil = 0,
  yaw = 0,
  pitch = 4 * degree,
  facing = 0,
  boom = 4.48,
  seat = null,
  blend = 0,
  startSeat, rising,
  dist = 0;
let passage=null;
import {openChart} from "./chart.js";
let reading=false;
activity.look=()=>{
  if(reading || activity.swimming || held()?.sku!=="map")return;
  releaseInput();
  activity.pet=null;
  reading=true;
  openChart(()=>pos,()=>held()?.sku==="map" && !sleeping,()=>{reading=false;releaseInput()});
};
const pose = () => ({
  master:masterPose(activity.tutor,world.now()),millWork:activity.millWorking||null,
  support:f?.support||0,engaged:!!f?.engaged,wear:f?.wear||0,fallSide:f?.fallSide,jump:f?.jump??null,sprint:f?.sprint||0,downAt:f?.downAt||0,reading,blade:f?.blade??null,chopping:f?.chopping??null,chopPace:f?.chopPace??1,
  x: passage ? passage.x : boat.mine ? boat.x : pos.x,
  z: passage ? -110 : boat.mine ? boat.z : pos.z,
  stair: stair ? {...stair,y:pos.y} : null,
  yaw: boat.mine ? boat.yaw : facing,
  sleeping: world.state?.sleeping,
  aboard: !!boat.mine, helm: boat.helm, drive: boat.drive, spin: boat.spin,
  item: activity.swimming?null:held(),
  water:!!(activity.water&&activity.water.depth>.06),
  mount: world.state?.mount,
  loft: millUpper(pos.x,pos.y,pos.z)||pos.y>=2 && T.lofts.some(h=>Math.abs(pos.x-h.x)<2.35 && Math.abs(pos.z-h.z)<2.75),
  leading:world.state?.leading,leadPos:activity.leadPos?.(),
  cast: !!f?.casting, fishBite:f?.fishBite||null, fishResult:f?.fishResult||null, fishYaw:boat.mine&&held()?.sku==="rod"?f?.fishHeading:null,
  started: activity.swimming?null:world.state?.started,
  seat: seat?.height || 0,
});
const drops = new Map();
const housingSingleton=sku=>["houseKey","keyRing","smallChest","largeChest"].includes(sku);
const lockableChest=sku=>sku==="smallChest"||sku==="largeChest";
const chestHalf=sku=>sku==="largeChest"?[.50,.30]:[.32,.22];

let acceleration=0;
let mounted=null, landing=null, reeling=false;
let sleeping=null;
let listenAfter=0;
function voiceDistance(point,distance){
  if(!point||!pos||distance>=9)return distance;
  const blocked=obstructed(pos.add(V(0,1.35,0)),point.add(V(0,1.35,0)),{});
  return blocked?9-(9-distance)*.55:distance;
}
const masterVoice="sword-master";
function masterSpeech(key,x,z){
  const t=activity.tutor;
  if(!Object.hasOwn(lessons,key)||!t||!world.state)return;
  const remote=x!==undefined,point=remote?V(x,15,z):t.f.root.position;
  if(remote&&(t.b||world.now()<t.until||!inWard(point)||performance.now()<(t.heardUntil||0)))return;
  const distance=B.Vector3.Distance(point,pos);
  if(distance>9)return;
  speech(masterVoice,lessons[key],voiceDistance(point,distance));
  t.heardUntil=performance.now()+5700;
  if(!remote)sendLesson(key,point);
}
function nearbyVoice(w){
  const p=w.f.root.position;
  return voiceDistance(p,B.Vector3.Distance(p,pos));
}
function voices(sale=false){
  const now=performance.now();
  if(!sale && now<listenAfter) return;
  listenAfter=now+1300;
  const nearby=folk.filter(w=>!w.asleep && !w.talk && Math.abs(w.f.root.position.y-pos.y)<1.8 &&
    B.Vector3.DistanceSquared(w.f.root.position,pos)<(sale?25:81));
  if(sale){
    const w=nearby.find(w=>w.onSite && [0,2,3,4,17].includes(w.i));
    if(w) audio.murmur(w.i,nearbyVoice(w));
    return;
  }
  for(const w of nearby){
    if(!w.quiet || Math.random()>.19) continue;
    const other=nearby.find(v=>v!==w && v.onSite && !v.moving && v.action!=="At prayer" &&
      B.Vector3.DistanceSquared(v.f.root.position,w.f.root.position)<10.56);
    if(!other) continue;
    audio.murmur(w.i,nearbyVoice(w));
    audio.murmur(other.i,nearbyVoice(other),1.28+Math.random()*.5);
    listenAfter=now+12000+Math.random()*18000;
    break;
  }
}
activity.sale=()=>voices(true);
activity.shore=()=>land(p=>free(p));
let duelUpdate=0,duelWear=0;
let housingSounds=new Map();
function syncHousingSounds(s){
  const next=new Map();
  for(const [id,lock] of Object.entries(s.housing?.locks||{})){
    next.set(id,lock.state);
    const old=housingSounds.get(id);if(!old||old===lock.state)continue;
    const place=lock.kind==="door"?propertyByDoor(id):s.housing.chests?.[id];
    if(!place||place.x==null||place.z==null)continue;
    const d=Math.hypot(pos.x-place.x,pos.z-place.z);
    if(d<10)audio.cue(lock.state==="open"?"open":old==="open"?"close":"slideSteel",.65*(1-d/10));
  }
  housingSounds=next;
}

function inventory(s) {
  const d=s.duel;
  if(d&&d.at>duelUpdate){
    duelUpdate=d.at;duelWear=d.done?0:d.theirs/d.goal;
    note(d.done?(d.mine>=d.goal?"Duel won · Opponent disarmed":"Duel lost · Sword dropped"):
      "Duel · You "+Math.min(d.goal-1,Math.round(d.mine))+" – "+Math.min(d.goal-1,Math.round(d.theirs))+" opponent · First to "+d.goal);
    if(d.done&&d.theirs>=d.goal){
      if(f&&world.now()-d.at<fallDuration){
        if(s.mount)request("dismount").then(()=>{if(!mounted)defeat(world.now())});
        else defeat(d.at);
      }
    }
  }

  const wasAboard=boat.mine, wasSleeping=sleeping;
  syncBoat(s);
  if(s.ferry?.passenger===s.id && s.ferry.departed+9000>world.now() && !passage){
    passage={x:s.x};rising=null;seat=null;blend=0;releaseInput();choose(null);
  }
  sleeping=homes.find(h=>h.id===s.sleeping);
  if((wasAboard && !boat.mine) || (wasSleeping && !sleeping)){
    pos=V(s.x,T.indoorHeight(s.x,s.z,s.loft?2.2:0),s.z);
    yaw=facing=s.yaw;
    pitch=4*degree;
    releaseInput();
    choose(null);
  }
  if(boat.mine || sleeping){
    seat=null;blend=0;
    if(!wasAboard && boat.mine) {lookUntil=0;yaw=boat.yaw;pitch=.23;releaseInput();}
    if(!wasSleeping && sleeping) {yaw=Math.atan2(sleeping.bx-sleeping.x,sleeping.bz-sleeping.z);pitch=.54;releaseInput();}
  }
  if (s.mount && mounted!==s.mount) {
    pos=V(s.x,T.floorHeight(s.x,s.z),s.z);
    yaw=facing=s.yaw;
    seat=null;
    blend=0;
  }
  if(s.leading && world.state && activity.leading!==s.leading){
    const h=horses.find(h=>h.name===s.leading),m=s.horses.find(h=>h.name===s.leading);
    h.root.position.set(m.x,T.floorHeight(m.x,m.z),m.z);
    h.root.rotation.y=m.yaw;
  }
  const lostMount=mounted && !s.mount && !landing;
  activity.leading=s.leading;
  if(!s.mount)acceleration=0;
  mounted=s.mount;
  if(lostMount && f && !boat.mine && !sleeping)restoreHorseSpace(s);
  syncForest(s.cuts||{},T.floorHeight,(id,start)=>{
    const [x,z]=id.split(":").map(Number);
    if(world.now()-start<1300)audio.cue("timberFall",1-Math.hypot(pos.x-x/100,pos.z-z/100)/38);
  });
  for (let o of T.stock){
    o.mesh.isPickable=false;
    o.mesh.setEnabled(s.stock.includes(o.action.id));
  }
  Camp.sync(s.camps||[]);
  syncHousingSounds(s);
  refreshDrops(s);
  draw();
}
// Rebuild from shared floor coordinates in stable order. Each piece keeps
// its database identity even as the pile shrinks or another player adds wood.
function stackLogs(logs){
  const piles=[];
  logs.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  for(const item of logs){
    let pile=piles.find(g=>g.every(o=>Math.abs(o.y-item.y)<.42 &&
      Math.hypot(o.x-item.x,o.z-item.z)<=1.85) &&
      g.some(o=>Math.hypot(o.x-item.x,o.z-item.z)<=1.05));
    if(!pile)piles.push(pile=[]);
    pile.push(item);
  }
  for(const group of piles){
    const n=group.length, x=group.reduce((t,o)=>t+o.x,0)/n,
      z=group.reduce((t,o)=>t+o.z,0)/n, angle=group[0].angle;
    const wet=group[0].loft?null:T.waterContact(x,z);
    const base=(wet?Math.max(wet.bed,wet.level):T.indoorHeight(x,z,group[0].loft?2.2:0))+.096;
    const width=Math.max(1,Math.ceil(Math.sqrt(n/2))),members=group.map(item=>item.root);
    for(let i=0;i<n;i++){
      const o=group[i].root, row=Math.floor(i/width);
      const side=.201*(i%width-(Math.min(width,n-row*width)-1)/2);
      o.position.set(x+side*Math.sin(angle),base+row*.191,z+side*Math.cos(angle));
      o.rotation.y=angle;
      o.metadata.pile=n;
      o.topLog=group[n-1].root.metadata;
      o.focusPile=members;
    }
  }
}
function floorPiles(rows){
  const groups=new Map(),visible=[],layouts=new Map();
  for(const row of rows){
    if(row.hearth!=null||row.sku==="log"||housingSingleton(row.sku)){visible.push(row);continue}
    const key=[row.sku,row.x,row.z,!!row.loft].join("/");
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(row);
  }
  for(const pile of groups.values()){
    pile.sort((a,b)=>a.id.localeCompare(b.id));
    const n=Math.min(12,pile.length);
    const ids=pile.slice(0,n).map(row=>row.id);
    for(let i=0;i<n;i++){
      const row=pile[i];visible.push(row);
      layouts.set(row.id,{i,n,total:pile.length,ids});
    }
  }
  return {visible,layouts};
}
function placeFloorPile(root,row,base,layout){
  const {i,n,total}=layout;
  // Keep the persistent anchor unchanged. Only the visible objects form a
  // compact, low stack, with bounded geometry even for large gold piles.
  root.metadata.pile=total;root.focusPileIds=layout.ids;
  if(n===1){root.position.set(row.x,base,row.z);return;}
  const gold=row.sku==="gold",stone=row.sku==="stone";
  const long=["rod","branch","sword","axe"].includes(row.sku);
  const columns=gold?Math.min(4,Math.ceil(Math.sqrt(n/2))):long?Math.min(4,n):Math.min(5,n);
  const layer=Math.floor(i/columns),col=i%columns;
  const slots=Math.min(columns,n-layer*columns);
  const a=col*2*Math.PI/columns;
  const r=slots===1?0:gold?.076:stone?.18:long?.115:.13;
  const dx=long?(col-(slots-1)/2)*.12:Math.cos(a)*r;
  const dz=long?0:Math.sin(a)*r;
  root.position.set(row.x+dx,base+layer*(gold?.023:stone?.155:long?.07:.09),row.z+dz);
}
let lastPatch,nextRoast=Infinity;
const resourceBatches=makeResourceBatches((x,z)=>T.indoorHeight(x,z,0));
const pans=new Map();
function panAction(o){
  const i=o.metadata;
  if(lockableChest(i.sku)&&world.state?.housing?.locks?.[i.id])return {...i,housingChest:i.id};
  if(ovenSlot(i))return {...i,ovenBread:true};
  return i.hearth==null?i:{fire:i.hearth,id:i.id,food:i.sku,seconds:Math.max(0,Math.ceil((i.ready-world.now())/1000))};
}
function refreshDrops(s){
  if(litTarget?.metadata?.floor)highlightTarget(null);
  lastPatch=pos.clone();
  nextRoast=Infinity;
  for(const id of pans.keys())(id>=1000?Camp.camps.get(id):T.fires[id])?.rack.setEnabled(false);
  pans.clear();
  const farFinds=[];
  const wild=(s.wild||[]).filter(i=>{
    if(!distantResource(i))return Math.hypot(i.x-pos.x,i.z-pos.z)<18;
    if(T.InRiver(i))return false;
    if(resourceDistance(i,pos,drops.has(i.id)))return true;
    // The server keeps an 82m buffer; even objects near the edge of this
    // window are real geometry, not placeholder symbols or late discoveries.
    farFinds.push(i);return false;
  });
  const piles=floorPiles(s.floor);
  const visible=piles.visible.concat(wild.map(i=>({...i,wild:true,remaining:40000})));
  const ids=new Set(visible.map(i=>i.id));
  for (let [id, root] of drops)
    if (!ids.has(id)) {
      root.dispose();
      drops.delete(id);
    }
  const logs=[];
  for(const source of visible){
    const i=source.sku==="keyRing"?{...source,keyCount:s.housing?.rings?.[source.id]?.length||0}:source;
    if(i.wild&&T.InRiver(i))continue;
    let o=drops.get(i.id);
    // A persisted drop is never a wild spawn. InRiver includes dry gravel
    // at the waterline, so hiding these rows made perfectly valid drops vanish.
    const wet=!i.wild&&!i.loft&&i.hearth==null?T.waterContact(i.x,i.z):null;
    // Keep a wet object at the surface where a swimmer can retrieve it;
    // the exposed bank slopes up from the water rather than using valleyY.
    const y=wet?Math.max(wet.bed,wet.level):T.indoorHeight(i.x,i.z,i.loft?2.2:0);
    const hearth=i.hearth==null?null:i.hearth>=1000?Camp.camps.get(i.hearth):T.fires[i.hearth];
    const oven=ovenSlot(i),now=world.now(),stage=oven?ovenStage(i,now,s.millRules?.bakeMs):null;
    const cooking=(!!hearth||oven)&&i.ready>now;
    if(oven&&stage===0)nextRoast=Math.min(nextRoast,i.ready-(s.millRules?.bakeMs||15000)/2);
    if(cooking)nextRoast=Math.min(nextRoast,i.ready);
    if(o&&(o.metadata.x!==i.x||o.metadata.z!==i.z||!!o.metadata.loft!==!!i.loft||o.metadata.hearth!==i.hearth||o.cooking!==cooking||o.ovenStage!==stage||o.metadata.ready!==i.ready||o.metadata.keyCount!==i.keyCount)){
      o.dispose();drops.delete(i.id);o=null;
    }
    if(!o){
      const appearance=oven&&cooking?{sku:"dough",remaining:1}:cooking?{sku:i.sku==="cookedFish"?"fish":"meat",remaining:1}:i;
      const where=oven?V(i.x,stage===2?.942:stage===1?.955:.925,i.z):hearth?hearth.p.add(V(0,.15,0)):V(i.x,y+(i.sku==="branch"?.038:i.sku==="stone"?.066:i.height??(i.sku==="gold"?.025:.087)),i.z);
      o=prop(appearance,null,where,portion(appearance,null,world.now()));
      o.cooking=cooking;o.ovenStage=stage;
      if(oven){
        o.rotation.y=Math.PI/2;
        o.scaling.setAll(stage===0?.65:stage===1?.83:1.6);
      }
      if(hearth){
        o.rotation.y=hearth.log.rotation.y-.22;
        if(i.sku==="cookedFish"){o.rotation.y+=Math.PI/2;o.rotation.z=Math.PI/2}
      }
      o.metadata={...i,floor:true,waterDrop:!!(wet&&wet.depth>.02)};
      if(lockableChest(i.sku)&&o.chestLid){
        o.chestOpen=s.housing?.locks?.[i.id]?.state==="open"?1:0;
        o.chestLid.rotation.x=1.20*o.chestOpen;
      }
      if(i.sku==="sword"&&world.now()-i.dropped<950){
        o.fall={start:performance.now(),ground:o.position.y};
        o.position.y+=1.08;
      }
      drops.set(i.id,o);
    }
    if(hearth){pans.set(i.hearth,o);hearth.rack.setEnabled(true)}
    if(i.pecks){
      o.scaling.setAll(Math.pow(1-i.pecks/5,.55));
      o.position.y=y+.087*o.scaling.y;
    }
    const pile=piles.layouts.get(i.id);
    if(pile){
      const base=y+(i.sku==="branch"?.038:i.sku==="stone"?.066:i.height??(i.sku==="gold"?.025:.087));
      if(!o.fall)placeFloorPile(o,i,base,pile);
      else o.metadata.pile=pile.total;
    }
    if(i.sku!=="log"&&!i.id.startsWith("limb/"))continue;
    const cut=(i.id.startsWith("wood/")||i.id.startsWith("limb/"))&&s.cuts?.[i.id.split("/")[1]];
    if(cut&&world.now()<cut[0]+1450){
      o.appear=cut[0]+1450;o.setEnabled(false);continue;
    }
    o.appear=null;o.setEnabled(true);
    if(i.sku!=="log")continue;
    logs.push({...i,y,root:o,angle:cut?cut[1]+Math.PI/2:0});
  }
  stackLogs(logs);
  resourceBatches.sync(farFinds);
}
const grid = new Map(),
  key = (x, z) => Math.floor(x / 5) + 4096 * Math.floor(z / 5);
function index() {
  for (let b of solids)
    for (let x = b.p.x - b.h.x - 1; x <= b.p.x + b.h.x + 6; x += 5)
      for (let z = b.p.z - b.h.z - 1; z <= b.p.z + b.h.z + 6; z += 5) {
        let k = key(x, z);
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(b);
      }
}
const bounds = T.canExplore;
function hits(p, b, r) {
  if(b.tree && world.state?.cuts?.[treeKey(b.p)])return false;
  return Math.abs(p.x - b.p.x) < b.h.x + r && Math.abs(p.z - b.p.z) < b.h.z + r;
}
// Restore authoritative horse positions before testing spawn collisions.
function restoreHorseSpace(s){
  for(const h of horses){
    const m=s.horses?.find(v=>v.name===h.name);
    if(!m)continue;
    h.root.position.set(m.x,T.floorHeight(m.x,m.z),m.z);
    h.root.rotation.y=m.yaw;
  }
  if(mounted || activity.leading || stair || sleeping || boat.mine)return;
  const horse=horses.find(h=>Math.hypot(pos.x-h.root.position.x,pos.z-h.root.position.z)<.75);
  if(!horse)return;
  const q=horse.root.position;
  if(Math.abs(T.indoorHeight(pos.x,pos.z,pos.y)-q.y)>.75)return;
  for(const radius of [1.22,1.65,2.1])for(let i=0;i<16;i++){
    const a=horse.root.rotation.y+Math.PI/2+(i%2)*Math.PI+Math.floor(i/2)*Math.PI/8;
    const p=q.add(V(Math.sin(a)*radius,0,Math.cos(a)*radius));
    if(free(p) && Math.abs(p.y-q.y)<.55 &&
       free(B.Vector3.Lerp(q,p,.8))){pos=p;return;}
  }
}
// If a passer-by overlaps us, permit only steps that increase separation.
function blockedByPerson(p,walking){
  const blocks=q=>{
    const d=B.Vector3.DistanceSquared(p,q);
    return d<.27 && (!walking || d<=B.Vector3.DistanceSquared(pos,q));
  };
  for(const r of T.people)if(blocks(r.position))return true;
  for(const peer of world.peers.values())if(peer.f && blocks(peer.f.root.position))return true;
  return false;
}
function chestCollision(p,walking,radius){
  for(const o of drops.values()){
    const a=o.metadata;if(!lockableChest(a?.sku)||!o.isEnabled()||Math.abs(p.y-o.position.y)>.7)continue;
    const [hx,hz]=chestHalf(a.sku),dx=Math.abs(p.x-a.x),dz=Math.abs(p.z-a.z);
    if(dx>=hx+radius||dz>=hz+radius)continue;
    // When an object is placed nearby, walking away is always possible.
    if(walking&&Math.hypot(p.x-a.x,p.z-a.z)>Math.hypot(pos.x-a.x,pos.z-a.z)+.001)continue;
    return true;
  }
  return false;
}
activity.canPlaceChest=i=>{
  if(!lockableChest(i?.sku)||seat||mounted||boat.mine||sleeping||activity.swimming||stair)return false;
  const x=pos.x+.95*Math.sin(facing),z=pos.z+.95*Math.cos(facing),y=T.indoorHeight(x,z,pos.y),p=V(x,y,z);
  const [hx,hz]=chestHalf(i.sku);
  if(!bounds(p)||T.waterContact(x,z)||Math.abs(pos.y-y)>.24||T.doors.some(d=>Math.abs(d.y-y)<1.5&&Math.hypot(x-d.x,z-d.z)<1.20))return false;
  if([...drops.values()].some(o=>lockableChest(o.metadata?.sku)&&Math.abs(o.position.y-y)<.75&&Math.hypot(o.metadata.x-x,o.metadata.z-z)<1.5))return false;
  for(const [dx,dz] of [[0,0],[-hx,-hz],[-hx,hz],[hx,-hz],[hx,hz]]){
    const q=V(x+dx,y,z+dz);
    if(!bounds(q)||T.waterContact(q.x,q.z)||Math.abs(T.indoorHeight(q.x,q.z,y)-y)>.24||T.doorBlocks(q,.08))return false;
    if((grid.get(key(q.x,q.z))||[]).some(b=>b.p.y+b.h.y>y+.08&&b.p.y-b.h.y<y+.70&&hits(q,b,.06)))return false;
    if(chestCollision(q,false,.06))return false;
  }
  return true;
};
function free(p, walking = false, riding = mounted, restoreWater=false) {
  if((riding||activity.leading)&&inMill(p.x,p.z))return false;
  const water=(walking||restoreWater)&&!riding&&!activity.leading&&!T.towerBase(p.x,p.z)
    ?T.waterContact(p.x,p.z,!!(activity.water?.depth>.05||walking&&pos.y<T.waterLevel(p.z)+.3)):null;
  if(water)p.y=water.y;
  else if(T.towerBase(p.x,p.z)){
    if(!walking || riding || activity.leading)return false;
    const y=T.towerFloor(p.x,p.z,pos.y);
    if(y===null)return false;
    p.y=y;
  }else p.y = T.indoorHeight(p.x,p.z,walking?pos.y:p.y);
  if(walking && activity.leading){
    const q=horses.find(h=>h.name===activity.leading).root.position;
    if((B.Vector3.DistanceSquared(q,p)<.85 && B.Vector3.DistanceSquared(q,p)<B.Vector3.DistanceSquared(q,pos)) || B.Vector3.DistanceSquared(q,p)>13.5 || T.lofts.some(h=>Math.abs(p.x-h.x)<2.35 && Math.abs(p.z-h.z)<2.75)) return false;
  }
  const wetStep=water||activity.water;
  if (walking && Math.abs(p.y - pos.y) > (wetStep?Math.max(.24,Math.hypot(p.x-pos.x,p.z-pos.z)*1.7):((p.x< -180||p.x>=15&&p.z>224)?Math.max(.18,Math.hypot(p.x-pos.x,p.z-pos.z)*.98):.18))) return false;
  return (
    (bounds(p)||!!water) && !T.doorBlocks(p,riding?.5:.257) &&
    !chestCollision(p,walking,riding?.5:.257) &&
    !(grid.get(key(p.x, p.z)) || []).some(
      (b) =>
        b.p.y + b.h.y > p.y + (walking&&!riding?Math.max(.24,f.jumpState?.height||0,f.support||0):.24) &&
        b.p.y - b.h.y < p.y + (riding ? 2.72 : 1.68+(walking?Math.max(f?.jump?.peak||0,f?.support||0):0)) &&
        hits(p,b,riding ? .5 : .257),
    ) &&
    !horses.some(h=>h.name!==mounted && h.name!==activity.leading &&
      B.Vector3.DistanceSquared(p,h.root.position)<(riding ? 1.25 : .49) &&
      (!walking || B.Vector3.DistanceSquared(p,h.root.position)<=B.Vector3.DistanceSquared(pos,h.root.position))) &&
    !blockedByPerson(p,walking)
  );
}
activity.leadPos=()=>{
  if(!activity.leading) return;
  const r=horses.find(h=>h.name===activity.leading).root;
  return [r.position.x,r.position.z,Math.atan2(Math.sin(r.rotation.y),Math.cos(r.rotation.y))];
};
activity.clearTrail=(p,y)=>bounds(p) && Math.abs(p.y-y)<.2 &&
  !(grid.get(key(p.x,p.z))||[]).some(b=>b.p.y+b.h.y>p.y+.24 && b.p.y-b.h.y<p.y+2.5 && hits(p,b,.42)) &&
  !horses.some(h=>h.name!==activity.leading && B.Vector3.DistanceSquared(p,h.root.position)<1.15);
activity.landing=()=>{
  for(let i=0;i<16;i++) {
    const a=facing+Math.PI/2+(i%2)*Math.PI+Math.floor(i/2)*Math.PI/8;
    const p=pos.add(V(Math.sin(a),0,Math.cos(a)).scale(1.02));
    if(free(p,false,false) && Math.abs(p.y-pos.y)<.48 &&
        free(B.Vector3.Lerp(pos,p,.5),false,false)) {
      landing=p;
      return true;
    }
  }
  return false;
};
activity.stepDown=(ok)=>{
  if(!ok) { landing=null; return; }
  pos=landing;
  landing=null;
  request("save");
};
function stand() {
  if (!seat) return;
  const from=pos.clone();
  if (startSeat && free(startSeat)) pos = startSeat;
  else
    for (let i = 0; i < 32; i++) {
      let a = facing + i * 2.4,
        p = pos.add(V(Math.sin(a), 0, Math.cos(a)).scale(0.6 + i * 0.04));
      if (free(p)) {
        pos = p;
        break;
      }
    }
  rising={from,height:seat.height,weight:smooth(blend),time:0};
  seat = null;
  blend = 0;
  draw();
}
ui({
  currentSeat: () => seat,
  stand,
  sit: (a) => {
    if (B.Vector3.Distance(a.position, pos) > 1.05 ||
        obstructed(pos.add(V(0,1.15,0)),a.position.add(V(0,1.15,0)),a))
      return note("Move closer");
    if (
      [...world.peers.values()].some(
        (q) =>
          q.f &&
          B.Vector3.DistanceSquared(a.position, q.f.root.position) < 0.25,
      )
    )
      return note("Seat occupied");
    stand();
    rising=null;
    startSeat = pos.clone();
    seat = a;
    blend = 0;
  },
});
let fingers = new Map(),
  keys = {},
  stick = V();
onkeydown = (e) => {
  if(reading||(typeof activity!=="undefined"&&activity.organActive?.()))return;
  if (e.target.tagName !== "INPUT") {
    keys[e.code] = 1;
    if (e.code === "Escape") {tapped=null;choose(null);}
  }
};
onkeyup = (e) => delete keys[e.code];
function releaseInput() {
  if(typeof endJump==="function")endJump(jumpPointer,false);
  if(typeof activity!=="undefined"&&activity.endBlade)activity.endBlade(swordInput?.id,false);
  keys = {};
  fingers.clear();
  resetStick();
}
function resetStick() {
  stick = V();
  $("stick").firstChild.style.transform = "";
  $("stick").style.borderColor="";
  $("stick").hidden = true;
}
for (const event of [
  "blur",
  "pagehide",
  "pageshow",
  "orientationchange",
])
  window.addEventListener(event, releaseInput);
$("bag").addEventListener("pointerdown", releaseInput);
$("screenMode").addEventListener("pointerdown", releaseInput);
document.addEventListener("visibilitychange", releaseInput);
$("message").addEventListener("focus", releaseInput);
// A keyboard or Safari toolbar resize can happen in the middle of an orbit.
// Keep active pointers until their own end/cancel or a real focus change.
const actions=$("actions");
const blockedClicks=new WeakSet();
const fitActions=()=>actions.classList.toggle("orbit",actions.scrollHeight<=actions.clientHeight+1);
new ResizeObserver(fitActions).observe(actions);
new MutationObserver(fitActions).observe(actions,{childList:true});
actions.addEventListener("click",e=>{
  if(blockedClicks.has(e.target)){
    e.preventDefault();
    e.stopImmediatePropagation();
  }
},true);
const nativeTouch="ontouchstart" in window;
const useTouchList=e=>nativeTouch && e.pointerType==="touch" && e.isTrusted;
actions.addEventListener("pointerdown",e=>{
  if(useTouchList(e))return;
  blockedClicks.delete(e.target);
  if(e.pointerType==="touch" && e.clientX>=innerWidth*.46 && actions.classList.contains("orbit"))
    startPointer(e,e.target);
});
canvas.onpointerdown=e=>{if(!useTouchList(e))startPointer(e,null)};
function startPointer(e,control){
  if(reading || (typeof activity!=="undefined"&&activity.organActive?.()) || (landing && mounted))return;

  const dismiss=document.activeElement===$("message")||!$("items").hidden;
  if(document.activeElement===$("message"))$("message").blur();
  if(!$("items").hidden)choose(null);

  finishPointer(e.pointerId);
  try {
    if(!e.native)(control||canvas).setPointerCapture(e.pointerId);
  } catch {
    // Window listeners also cover browsers without capture.
  }
  let x = e.clientX,
    y = e.clientY;
  fingers.set(e.pointerId, {
    type: e.pointerType, control,dismiss,
    x,
    y,
    u: x,
    v: y,
    walk:
      e.pointerType !== "mouse" &&
      x < innerWidth * 0.46 &&
      ![...fingers.values()].some((f) => f.walk),
    moved: false,
  });
}
window.addEventListener("pointermove",movePointer,true);
function movePointer(e){
  let a = fingers.get(e.pointerId);
  if (!a) return;
  let dx = e.clientX - a.x,
    dy = e.clientY - a.y;
  if (Math.hypot(dx, dy) > (a.control || a.walk ? 10 : a.type==="touch" ? 3 : 6)) a.moved = true;
  if (!a.moved) return;
  if(a.control)blockedClicks.add(a.control);
  if (a.walk) {
    const radius=Math.hypot(dx,dy);
    // A steady jogging band with eased transitions on both sides.
    const u=Math.max(0,Math.min(1,(radius-(radius<64?46:68))/14));
    stick=V(dx,0,-dy).scale(1/Math.max(46,radius));
    stick.sprint=(radius<64?0:.5)+.5*u*u*(3-2*u);
    let ring = $("stick");
    ring.hidden = false;
    ring.style.left = a.x + "px";
    ring.style.top = a.y + "px";
    ring.firstChild.style.transform =
      "translate(" + stick.x * 35 + "px," + -stick.z * 35 + "px)";
  } else {
    if(boat.mine) lookUntil=performance.now()+1450;
    yaw += (e.clientX - a.u) * 0.004;
    pitch = Math.max(
      (boat.mine?-9:stair?-65:-22) * degree,
      Math.min((stair?66:boat.mine?42:72) * degree, pitch + (e.clientY - a.v) * 0.004),
    );
  }
  a.u = e.clientX;
  a.v = e.clientY;
}
function finishPointer(id, tap = false) {
  const a = fingers.get(id);
  if (!a) return;
  fingers.delete(id);
  if (a.walk) resetStick();
  if(tap&&!a.moved&&!a.control&&!a.dismiss)pick(a.x,a.y);
  if(a.control && a.moved)setTimeout(()=>blockedClicks.delete(a.control),450);

}
function clearTouches() {
  for (const [id, a] of fingers) if (a.type === "touch") finishPointer(id);
}
for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
  window.addEventListener(
    event,
    (e) => finishPointer(e.pointerId, event === "pointerup"),
    true,
  );
// On Safari use one input stream for both thumbs. A pointercancel or
// lost capture cannot retire a finger that is still in the touch list.
const touchId=t=>"touch:"+t.identifier;
const sample=t=>({pointerType:"touch",native:true,pointerId:touchId(t),
  clientX:t.clientX,clientY:t.clientY});
if(nativeTouch){
  window.addEventListener("touchstart",e=>{
    const active=new Set(Array.from(e.touches,touchId));
    for(const id of fingers.keys())if(typeof id==="string"&&!active.has(id))finishPointer(id);
    for(const t of e.changedTouches){
      const control=actions.contains(t.target)?t.target:null;
      if(control){
        if(control.dataset?.blade){
          activity.blade(control.dataset.blade,touchId(t),control);
          continue;
        }
        blockedClicks.delete(control);
        if(t.clientX<innerWidth*.46 || !actions.classList.contains("orbit"))continue;
      }else if(t.target!==canvas)continue;
      startPointer(sample(t),control);
    }
  },{capture:true,passive:true});
  window.addEventListener("touchmove",e=>{
    let handled=false;
    for(const t of e.touches){
      const id=touchId(t);
      if(t.target?.dataset?.blade==="Attack"&&(swordInput?.id===id||pendingBlade?.id===id)){
        const guard=document.elementFromPoint(t.clientX,t.clientY);
        if(guard?.dataset?.blade==="Defend")activity.blade("Defend",id,guard);
      }
      if(!fingers.has(id))continue;
      movePointer(sample(t));
      handled ||= fingers.get(id).moved;
    }
    if(handled && e.cancelable && (e.target===canvas || actions.contains(e.target)))e.preventDefault();
  },{capture:true,passive:false});
}
for(const event of ["touchend","touchcancel"])
  window.addEventListener(event,e=>{
    for(const t of e.changedTouches||[]){
      if(event==="touchend")movePointer(sample(t));
      if(t.target?.dataset?.blade)activity.endBlade(touchId(t),event==="touchend");
      finishPointer(touchId(t),event==="touchend");
    }
    if(!e.touches.length)clearTouches();
  },{capture:true,passive:true});
function project(p) {
  return B.Vector3.Project(
    p,
    B.Matrix.IdentityReadOnly,
    scene.getTransformMatrix(),
    new B.Viewport(0, 0, innerWidth, innerHeight),
  );
}
activity.touchAnimal=async(id,event)=>{
  const a=animals[id],p=a.root.position;
  if(B.Vector3.Distance(pos,p)>2.35||obstructed(pos.add(V(0,1,0)),p.add(V(0,.38,0)),{}))
    return note("Move closer");
  if(event==="offer"&&!(await request("offer",String(id))))return;
  if(event==="pet"){
    if(mounted||sleeping||seat||boat.mine||passage||f.casting||world.state.started)return;
    if(B.Vector3.Distance(pos,p)>1.55)return note("Move closer");
    activity.pet={a,start:performance.now()};
  }else{
    facing=Math.atan2(p.x-pos.x,p.z-pos.z);
    activity.offered=performance.now();
    activity.lowOffer=!a.sheep;
  }
  react(id,event,world.now());
  sendAnimal(id,event);
  audio.animal(a.cat&&event==="pet"?"purr":a.kind,B.Vector3.Distance(pos,p),0,true);
};
// Only brighten the current target. Never recolor shared materials.
let litTarget=null,clearLight=null;
function highlightTarget(a){
  let root=null;
  if(a){
    if(a.tree)root=a.tree;
    else if(a.crop!=null)root=cropTarget(a.crop);
    else if(a.floor||a.food||a.housingChest)root=drops.get(a.id??a.housingChest);
    else if(a.camp!=null)root=Camp.camps.get(a.camp)?.root;
    else if(a.build)return highlightTarget(null);
    else if(a.fire!=null)root=(a.fire>=1000?Camp.camps.get(a.fire):T.fires[a.fire])?.rack;
    else if(a.person!=null)root=a.person===60?smith.root:homes[a.person]?.worker?.f.root;
    else if(a.practice)root=activity.tutor?.f.root;
    else if(a.animal!=null)root=animals[a.animal]?.root;
    else if(a.horse)root=horses.find(h=>h.name===a.horse)?.root;
    else if(a.board)root=boat.root;
    else if(a.door)root=T.doors.find(d=>d.id===a.door)?.hinge;
    else if(a.ring)root=T.bells.get(activity.bell)?.rope;
    else root=a;
  }
  if(root===litTarget)return;
  clearLight?.();clearLight=null;litTarget=root;
  if(!root)return;
  if(a.tree){clearLight=lightTree(a.tree);return}
  if(root.highlightRange){const {mesh,start,end}=root.highlightRange;clearLight=brighten(mesh,start,end);return;}
  const rack=a.fire!=null&&!a.food?(a.fire>=1000?Camp.camps.get(a.fire):T.fires[a.fire])?.rack:null;
  if(rack)rack.setEnabled(true);
  let meshes;
  if(root===a){
    // Several visible parts can share a semantic station, even if the
    // author supplied separate action records (oven, ferry, etc.).
    const field=["mill","organ","ferry","bed","chest","coffer","house"].find(k=>a[k]!=null);
    meshes=targets.filter(o=>o.action===a||(field&&o.action[field]===a[field])).map(o=>o.mesh);
    if(a.organ)meshes.push(...organHighlight(a.organ).flatMap(node=>node.getChildMeshes()));
    if(a.mill==="lever"||a.mill==="sack"||a.mill==="hopper"){
      const m=millNodes(),node=a.mill==="lever"?m?.lever:a.mill==="sack"?m?.sack:m?.grainFill;
      if(node)meshes.push(...node.getChildMeshes());
    }
  }else{
    const pile=root.focusPile||root.focusPileIds?.map(id=>drops.get(id)).filter(Boolean)||[root];
    meshes=pile.flatMap(node=>node.getChildMeshes());
  }
  // A faded door can have both an opaque mesh and a transparent clone
  // under the same hinge. The clone uses the very same colour buffer.
  const seen=new Set(),restore=[];
  for(const m of meshes){
    const geometry=m.geometry||m;
    if(m.isDisposed()||seen.has(geometry))continue;
    seen.add(geometry);
    restore.push(brighten(m));
  }
  clearLight=()=>{
    if(rack&&!pans.has(a.fire))rack.setEnabled(false);
    for(const reset of restore)reset?.();
  };
}

let tapped=null;
// The ring is a persistent object rather than five loose world drops.
// Let a tap on any of the actual visible stones target the whole ring.
function campAction(c){
  const d=B.Vector3.Distance(pos,c.p);
  if(!c.root.isEnabled()||d>2.65||activity.swimming||pans.has(c.id))return null;
  return {camp:c.id,phase:Camp.phase(c,world.now()),stones:c.stones??5,sit:d>.95};
}
// Shared physical aim points for taps and gaze: long tools and logs are
// selectable along their length; upright crops and rods along their height.
function itemAimPoints(o,a){
  const samples=lockableChest(a.sku)?[.1,.28,.48]:a.sku==="rod"?[0,.4,.8,1.2,1.6,2,2.4]:a.sku==="log"?[-.5,-.25,0,.25,.5]:a.wild&&a.sku==="wheat"?[0,.23,.55,.68]:[0];
  return samples.map(t=>o.position.add(lockableChest(a.sku)?V(0,t,0):a.sku==="rod"?V(t*Math.sin(o.rotation.y),0,t*Math.cos(o.rotation.y)):a.wild&&a.sku==="wheat"?V(0,t,0):V(t*Math.cos(o.rotation.y),0,-t*Math.sin(o.rotation.y))));
}
function lookDrops(best=Infinity){
  // Floor objects and natural finds use the same camera focus as NPCs.
  // Prefer visible aim points rather than picking a hidden object's anchor.
  // Keep the existing tap, reach, water, oven and obstruction rules.
  const x=innerWidth/2,y=innerHeight/2,forwardX=Math.sin(yaw),forwardZ=Math.cos(yaw);
  let action=null;
  for(const o of drops.values()){
    if(!o.isEnabled())continue;
    const a=o.topLog||o.metadata;
    if(!a||(activity.swimming&&!a.waterDrop)||(a.hearth!=null&&!ovenSlot(a))||lockableChest(a.sku)||(ovenSlot(a)&&(!inBakery(pos.x,pos.z)||pos.y>1.8||Math.hypot(pos.x-MILL.oven[0],pos.z-MILL.oven[2])>2.35)))continue;
    if(Math.hypot(a.x-pos.x,a.z-pos.z)>(a.wild?3.2:3.59)||Math.abs(o.position.y-pos.y)>1.95)continue;
    const dx=a.x-pos.x,dz=a.z-pos.z,d=Math.hypot(dx,dz);
    if(d<.05||dx*forwardX+dz*forwardZ<d*.45)continue;
    for(const p of itemAimPoints(o,a)){
      const scr=project(p),r=Math.hypot(scr.x-x,scr.y-y)+d*innerHeight*.004;
      if(scr.z<=0||scr.z>=1||r>innerHeight*.085||r>=best||obstructed(pos.add(V(0,1.25,0)),p,a))continue;
      best=r;
      action=panAction(a.sku==="log"&&o.topLog?drops.get(o.topLog.id)||o:o);
    }
  }
  return {action,best};
}
function pick(x,y){
  if(stair||sleeping||passage||mounted||boat.mine||cutting||shearJob)return;
  let best=34;
  tapped=null;
  for(const o of drops.values()){
    if(!o.isEnabled())continue;
    const a=o.topLog||o.metadata;
    if(activity.swimming&&!a.waterDrop)continue;
    if(ovenSlot(a)&&(!inBakery(pos.x,pos.z)||pos.y>1.8||Math.hypot(pos.x-MILL.oven[0],pos.z-MILL.oven[2])>2.35))continue;
    if(Math.hypot(a.x-pos.x,a.z-pos.z)>(a.wild?3.2:3.59)||Math.abs(o.position.y-pos.y)>1.95)continue;
    for(const p of itemAimPoints(o,a)){
      const pt=project(p),d=Math.hypot(pt.x-x,pt.y-y);
      if(pt.z<=0||pt.z>=1||d>=best||obstructed(pos.add(V(0,1.25,0)),p,a))continue;
      best=d;tapped={id:a.id,yaw,pitch};
    }
  }
  for(const c of activity.camps?.values()||[]){
    const a=campAction(c);
    if(!a)continue;
    for(const point of c.stonePoints){
      const pt=project(point),d=Math.hypot(pt.x-x,pt.y-y);
      if(pt.z<=0||pt.z>=1||d>=best||obstructed(pos.add(V(0,1.25,0)),point,a))continue;
      best=d;tapped={camp:c.id,point,yaw,pitch};
    }
  }
  focusAction(tapped?.camp!=null?campAction(activity.camps.get(tapped.camp)):tapped?panAction(drops.get(tapped.id)):null);
}
let nextFocus=0;
function updateFocus(time){
  if(activity.down||time<nextFocus || !world.state)return;
  nextFocus=time+65;
  if(activity.organActive?.())return focusAction(null);
  if(reading || !$("items").hidden || document.activeElement===$("message"))return;
  if(passage || (stair&&!activity.bell) || cutting || shearJob || mounted || sleeping || boat.mine || world.state.leading)
    return focusAction(null);
  if(f.blade)return;
  if(tapped){
    if(tapped.camp!=null){
      const c=activity.camps?.get(tapped.camp),a=c&&campAction(c);
      if(a&&Math.hypot(yaw-tapped.yaw,pitch-tapped.pitch)<.14&&
          !obstructed(pos.add(V(0,1.25,0)),tapped.point,a))return focusAction(a);
    }
    const o=drops.get(tapped.id);
    if(o?.isEnabled()&&(!ovenSlot(o.metadata)||(inBakery(pos.x,pos.z)&&pos.y<=1.8&&Math.hypot(pos.x-MILL.oven[0],pos.z-MILL.oven[2])<=2.35))&&(!activity.swimming||o.metadata.waterDrop)&&Math.hypot(yaw-tapped.yaw,pitch-tapped.pitch)<.14&&
       Math.hypot(o.metadata.x-pos.x,o.metadata.z-pos.z)<=(o.metadata.wild?3.2:3.59)&&
       Math.abs(o.position.y-pos.y)<1.95&&!obstructed(pos.add(V(0,1.25,0)),o.position,o.metadata))
      return focusAction(panAction(o));
    tapped=null;
  }
  if(activity.swimming)return focusAction(lookDrops().action);
  const x=innerWidth/2,y=innerHeight/2,forwardX=Math.sin(yaw),forwardZ=Math.cos(yaw);
  let best=Infinity,action=null;
  const reachBoat = !world.preview && (
    Math.hypot(boat.x-pos.x,boat.z-pos.z)<=4.3 ||
    (!boat.crew.length && Math.abs(pos.z-boat.z)<=5 &&
      Math.hypot(boat.x-pos.x,boat.z-pos.z)<=11 &&
      (T.tarnRadius(pos.x,pos.z)<=1.16 || Math.abs(pos.x-T.RiverCenter(pos.z))<=T.riverWidth(pos.z)+2.8) &&
      !T.crossings.some(b=>Math.abs(pos.z-b.z)<=b.half))
  );
  function test(p, a) {
    if(!a || a.fisher && a.person==null)return;
    if(a.bed!=null&&homes[a.bed]?.guestRoom&&pos.y<1.8)return;
    if(a.organ){
      if(!T.inChurch(pos.x,pos.z)||pos.y>.4||!atStation(pos,a.organ)||seat||swordInput)return;
      const dx=p.x-pos.x,dz=p.z-pos.z,d=Math.hypot(dx,dz);
      if(d<.05||dx*forwardX+dz*forwardZ<d*.25)return;
      const screen=project(p),r=Math.hypot(screen.x-x,(screen.y-y)*.45);
      if(screen.z<=0||screen.z>=1||r>innerHeight*.19||r>=best||obstructed(pos.add(V(0,1.24,0)),p,a))return;
      best=r;action=a;return;
    }
    if(a.housingChest){
      const dx=p.x-pos.x,dz=p.z-pos.z,d=Math.hypot(dx,dz);
      if(d<.05||d>2.35||Math.abs(p.y-pos.y)>.95||dx*forwardX+dz*forwardZ<d*.30)return;
      const screen=project(p);
      if(screen.z<=0||screen.z>=1||screen.y<0||screen.y>innerHeight*.96||Math.abs(screen.x-x)>Math.min(innerWidth*.43,innerHeight*.28))return;
      const r=Math.hypot(screen.x-x,(screen.y-y)*.60)+d*innerHeight*.018;
      if(r<best&&!obstructed(pos.add(V(0,1.25,0)),p,a)){best=r;action=a;}
      return;
    }
    if(a.mill){
      // Match the actual station centre and the server's floor/reach gates.
      // Focus the whole workstation, not a tiny rim at one viewing angle.
      const q=MILL[a.mill],upper=millUpper(pos.x,pos.y,pos.z);
      if(!q||(a.mill==="hopper")!==upper)return;
      if(["oven","dough"].includes(a.mill)){if(pos.y>1.8||!inBakery(pos.x,pos.z))return;}
      else if(!inMill(pos.x,pos.z)||pos.x<32.12||pos.x>37.68||pos.z<89.6||pos.z>95.6)return;
      const dx=q[0]-pos.x,dz=q[2]-pos.z,d=Math.hypot(dx,dz);
      if(d>2.35||d<.05||dx*forwardX+dz*forwardZ<d*.30||
         Math.abs(p.y-pos.y)>1.95)return;
      const screen=project(p);
      if(screen.z<=0||screen.z>=1||screen.y<0||screen.y>innerHeight*.96||
         Math.abs(screen.x-x)>Math.min(innerWidth*.48,innerHeight*.34))return;
      const score=Math.hypot(screen.x-x,(screen.y-y)*.65)+d*innerHeight*.012;
      if(score>=best||obstructed(pos.add(V(0,1.25,0)),p,a))return;
      best=score;action=a;return;
    }
    if(a.fire!=null){
      if(B.Vector3.Distance(pos,p)>2.6)return;
      const pan=pans.get(a.fire);
      if(pan)a=panAction(pan);
      else if(seat||!["log","fish","meat"].includes(held()?.sku))return;
    }
    const dx=p.x-pos.x,dz=p.z-pos.z,d=Math.hypot(dx,dz);
    if(dx*forwardX+dz*forwardZ<d*.55 || d<.05)return;
    if(a.position && (seat===a||B.Vector3.Distance(a.position,pos)>1.05))return;
    if(a.animal!=null && d>2.35 || a.floor && Math.hypot(a.x-pos.x,a.z-pos.z)>3.59)return;
    if (a.board ? !reachBoat : d > 4.1 || (a.door && pos.x> -165 && pos.z<224 && pos.y>1.8 && !INN_ROOMS.some(r=>r.id===a.door)) || Math.abs(p.y-pos.y)>1.95) return;
    let screen = project(p),
      r = Math.hypot(screen.x - x, screen.y - y);
    if (screen.z <= 0 || screen.z >= 1 || r > innerHeight*(a.sku?.057:.084))return;
    r+=d*innerHeight*.004;
    if (r >= best)
      return;
    if (obstructed(pos.add(V(0,1.25,0)), p, a)) return;
    best = r;
    action = a;
  }
  if(activity.bell){
    const bell=T.bells.get(activity.bell);
    if(bell){
      for(const offset of [-.8,0,.6])test(bell.rope.position.add(V(0,offset,0)),{ring:true});
      test(bell.frame.position.add(V(0,-1,0)),{ring:true});
    }
    if(stair)return focusAction(action);
  }
  if(held()?.sku==="axe"&&!mounted&&!seat){
    for(const b of grid.get(key(pos.x,pos.z))||[]){
      if(!b.tree||Math.hypot(b.p.x-pos.x,b.p.z-pos.z)>2.8)continue;
      const tree=treeKey(b.p);
      if(world.state.cuts?.[tree])continue;
      const y=T.floorHeight(b.p.x,b.p.z);
      const treeLabel=b.treeLabel||({"Ash trunk":"Ash","Pear trunk":"Pear tree","Orchard trunk":"Orchard tree","Pine trunk":"Pine","Fir trunk":"Fir","Spruce bole":"Spruce","Scots pine":"Scots pine","Mountain pine":"Mountain pine"})[b.name]||(b.broadleaf?"Broadleaf tree":"Tree");
      for(const h of [.38,.84,1.3,1.76])test(V(b.p.x,y+h,b.p.z),{tree,treeLabel,x:b.p.x,z:b.p.z,blows:5+Math.max(1,Math.min(6,Math.round((b.size||b.h.y*3.6)/3)))});
    }
  }
  function person(root){
    if(!root.isEnabled()||!root.action||!activity.canTalk(root.action.person))return;
    for(const h of [.72,1.18,1.58])test(root.position.add(V(0,h,0)),root.action);
  }
  person(smith.root);
  const tutor=activity.tutor;
  if(tutor&&!tutor.b&&!tutor.watching&&world.now()>=tutor.until&&inWard(pos))
    for(const h of [.72,1.18,1.58])test(tutor.f.root.position.add(V(0,h,0)),{practice:true});
  for(const [fire,h] of T.fires.entries())test(h.p,{fire});
  for(const c of activity.camps?.values()||[]){
    const d=B.Vector3.Distance(pos,c.p);
    if(d<=2.6){
      if(pans.has(c.id))test(c.p,{fire:c.id});
      else {
        const a=campAction(c);
        if(a){test(c.p,a);for(const point of c.stonePoints)test(point,a);}
      }
    }
  }
  nearby(test);
  for(const a of animals)if((a.id<36||a.kind==="sheep")&&!a.deer&&!a.crow&&a.root.isEnabled()){
    const wool=world.state.fleece?.[a.id];
    test(a.root.position.add(V(0,a.h*a.root.scaling.y,0)),{animal:a.id,kind:a.kind,
      ...(a.kind==="sheep"?{shear:!!world.state.shearRules&&world.online&&held()?.sku==="shears"&&canShear(a,wool,world.now(),world.state.shearRules.regrow)}:{})});
  }
  for(const h of homes) if(h.worker){
    const r=h.worker.f.root;
    if(!h.worker.asleep&&!h.worker.common)person(r);
  }
  test(boat.root.position.add(V(0,.34,0)),{board:true});
  const stations=new Set();
  for (let o of targets) if (!o.action.door && !o.action.sku && Math.abs(o.position.x-pos.x)<=4.1 && Math.abs(o.position.z-pos.z)<=4.1 && o.mesh.isEnabled()) {
    test(o.position,o.action);
    if(o.action.mill&&!stations.has(o.action.mill)){
      stations.add(o.action.mill);
      const q=MILL[o.action.mill];
      if(q){
        // The visible front and body remain targetable, even with the
        // camera close to the character in the cramped room.
        const dx=pos.x-q[0],dz=pos.z-q[2],d=Math.hypot(dx,dz)||1;
        const front=o.action.mill==="hopper"?.38:.18;
        for(const h of [-.24,0,.22])test(V(q[0]+front*dx/d,q[1]+h,q[2]+front*dz/d),o.action);
      }
    }
  }
  for(const d of T.doors)if(d.id){
    const property=propertyByDoor(d.id);
    // Private doors must never be targeted at a different floor or through a wall.
    if(property&&(Math.abs(pos.y-d.y)>.85||Math.hypot(d.x-pos.x,d.z-pos.z)>2.35||property.property&&!propertyInside(property,pos,0)&&!propertyInside(PROPERTIES.find(p=>p.id===property.property),pos,0)))continue;
    test(V(d.x,d.y+1,d.z),{door:d.id});
  }
  for(const o of drops.values())if(lockableChest(o.metadata?.sku)&&o.isEnabled()&&Math.hypot(pos.x-o.metadata.x,pos.z-o.metadata.z)<=2.35){
    test(o.position.add(V(0,.26,0)),panAction(o));
  }

  if(!seat){const found=lookDrops(best);if(found.action){best=found.best;action=found.action;}}
  // Ripe wheat stands within a decorative field. Unlike floor items, a
  // standing crop should expose its contextual action when approached and
  // looked towards. Prefer ordinary precise targets; otherwise choose the
  // nearest visible ripe sheaf, including below the centre of the screen.
  if(!action&&!seat){
    for(const o of drops.values()){
      const a=o.metadata;
      if(!o.isEnabled()||a?.sku!=="wheat"||!a.wild)continue;
      const dx=a.x-pos.x,dz=a.z-pos.z,d=Math.hypot(dx,dz);
      if(d<.05||d>3.2||dx*forwardX+dz*forwardZ<d*.55||
         Math.abs(o.position.y-pos.y)>1.5)continue;
      const tip=o.position.add(V(0,.60,0)),screen=project(tip);
      if(screen.z<=0||screen.z>=1||screen.y<0||screen.y>innerHeight*.94||
         Math.abs(screen.x-x)>Math.min(innerWidth*.42,innerHeight*.24))continue;
      const score=Math.abs(screen.x-x)+Math.abs(screen.y-y)*.2+d*innerHeight*.05;
      if(score>=best||obstructed(pos.add(V(0,1.25,0)),tip,a))continue;
      best=score;action=a;
    }
  }
  // Beds expose their own physical actions even when empty. Select the
  // closest visible plot toward the player, not a tiny individual leaf.
  if(!action&&!seat&&world.online&&world.state.crops?.length&&cropNear(pos.x,pos.z,22)){
    for(const plot of CROP_PLOTS){
      const row=world.state.crops.find(c=>c.id===plot.id);if(!row||!cropAccessible(plot,pos))continue;
      const dx=plot.x-pos.x,dz=plot.z-pos.z,d=Math.hypot(dx,dz);
      if(d>2.34||d<.08||dx*forwardX+dz*forwardZ<d*.40)continue;
      const y0=T.floorHeight(plot.x,plot.z),stage=cropStage(row,world.now());
      const p=V(plot.x,y0+(stage===3?.31:.10),plot.z),screen=project(p);
      if(screen.z<=0||screen.z>=1||screen.y>innerHeight*.97||screen.y<0||Math.abs(screen.x-x)>Math.min(innerWidth*.44,innerHeight*.27))continue;
      const score=Math.abs(screen.x-x)+Math.abs(screen.y-y)*.2+d*innerHeight*.06;
      if(score>=best||obstructed(pos.add(V(0,1.25,0)),p,{}))continue;
      best=score;action={crop:plot.id,kind:plot.kind,stage};
    }
  }
  if(!action&&!seat&&pitch>.14&&held()?.sku==="log"&&Camp.site(pos,yaw,free))action={build:true};
  focusAction(action);
}
function obstructed(from, to, a) {
  let dir = to.subtract(from),
    d = dir.length();
  for (let i = 0.1; i < d - 0.16; i += 0.1) {
    let p = from.add(dir.scale(i / d));
    if ((!a.door && T.doorBlocks(p,0)) ||
      grid
        .get(key(p.x, p.z))
        ?.some(
          (b) =>
            !(b.tree && (a.tree===treeKey(b.p)||world.state?.cuts?.[treeKey(b.p)])) &&
            b.seat !== a &&
            (b.h.y > 0.72 || b.name==="Loft floor" || b.name==="Upper landing") &&
            Math.abs(p.y - b.p.y) < b.h.y &&
            hits(p, b, 0),
        )
    )
      return true;
  }
  return false;
}
let stair=null;
function updateTower(){
  if(pos.z>224){activity.bell=Math.abs(pos.x-107)<1.03&&Math.abs(pos.z-618)<=1&&pos.y>83?2:0;return;}
  const inside=T.towerBase(pos.x,pos.z);
  const landing=inside && pos.y===T.bellHeight && T.onLanding(pos.x,pos.z);
  const side=Math.sign(pos.x);
  if(inside===!!stair && landing===!!stair?.landing)return;
  stair=inside?{side,landing}:null;
  if(!inside)pitch=Math.max(-22*degree,Math.min(42*degree,pitch));
  activity.inTower=inside;
  activity.bell=landing?side:0;
  choose(null);
}
function restoreTower(s){
  if(!T.towerBase(s.x,s.z) || sleeping || boat.mine)return;
  let saved;
  try{saved=JSON.parse(localStorage.getItem("tcw.stair."+s.id));}catch{}
  if(!mounted && !s.leading && Number.isFinite(saved?.y) && Math.hypot(saved.x-s.x,saved.z-s.z)<.002){
    const y=T.towerFloor(s.x,s.z,saved.y);
    if(y!==null && Math.abs(y-saved.y)<.01){
      pos=V(s.x,y,s.z);
      updateTower();
      return;
    }
  }
  pos=V(Math.sign(s.x)*3.2,0,72.86);
}
function strike(side){
  const bell=T.bells.get(side),now=performance.now();
  if(!bell || (bell.start!=null && now-bell.start<2600))return false;
  bell.start=now;
  audio.bell(side,B.Vector3.Distance(pos,bell.frame.position));
  return true;
}
function addLog(id,from){
  const fire=T.fires[id];
  if(!fire || Math.hypot(from.x-fire.p.x,from.z-fire.p.z)>2.6)return false;
  if(!T.feedLog(id,performance.now()))return false;
  const d=B.Vector3.Distance(pos,fire.p);
  if(d<6)audio.cue("wood",.68*(1-d/6));
  return true;
}
let swordInput=null,readyAt=0;
activity.practice=(practice=false)=>{
  const t=activity.tutor,q=t.f.root.position,now=world.now();
  if(t.b||t.watching||now<t.until||!inWard(pos)||B.Vector3.Distance(pos,q)>4.1||
     obstructed(pos.add(V(0,1,0)),q.add(V(0,1,0)),{}))return;
  if(!armed()||mounted)return note("Draw a sword and approach on foot");
  if(f.blade||now<readyAt)return;
  if(!practice){
    audio.silenceSpeaker(masterVoice);
    bubbles.get(masterVoice)?.remove();
    bubbles.delete(masterVoice);
  }
  t.b=bout(now,Math.random,practice,world.state.id);
  t.b.weapon=held().id;
  choose(null);
  note(practice?"Practise · First to "+t.b.goal+" · Keep your sword":"Duel · First to "+t.b.goal+" · Defeat costs your sword");
};
function clearWard(p){
  return !(grid.get(key(p.x,p.z))||[]).some(b=>b.p.y+b.h.y>15.24&&b.p.y-b.h.y<16.68&&hits(p,b,.28))
    &&!horses.some(h=>B.Vector3.DistanceSquared(h.root.position,p)<.64);
}
function defeat(at){
  if(sleeping||boat.mine||passage||seat)return;
  releaseInput();
  f.blade=null;f.downAt=at;
  readyAt=at+fallDuration;
  activity.down=true;
  choose(null);
}
function losePractice(id){
  defeat(world.now());
  request("drop",id).then(()=>{if(held()?.id===id)note("Duel lost · Could not drop sword")});
}
// Camera-relative stick. A neutral stick keeps the high guard.
function bladeSide(){
  const x=stick.x+(keys.KeyD||keys.ArrowRight||0)-(keys.KeyA||keys.ArrowLeft||0),
    z=stick.z+(keys.KeyW||keys.ArrowUp||0)-(keys.KeyS||keys.ArrowDown||0);
  if(Math.hypot(x,z)<.2)return null;
  return Math.abs(x)>Math.abs(z)?Math.sign(x):z<0?2:0;
}
function aimBlade(now){
  const input=bladeSide(),m=f.blade,auto=input==null&&m.mode==="guard";
  let side=input??(auto?0:3);
  if(auto){
    let nearest=2.8;
    const watch=(q,move)=>{
      if(!q||!["wind","cut"].includes(move?.mode))return;
      const dx=q.x-pos.x,dz=q.z-pos.z,d=Math.hypot(dx,dz);
      if(d>=nearest||Math.abs(q.y-pos.y)>.9||dx*Math.sin(facing)+dz*Math.cos(facing)<.17*d)return;
      nearest=d;side=move.side===3?0:Math.abs(move.side)===1?-move.side:move.side;
    };
    const tutor=activity.tutor;
    if(tutor?.b)watch(tutor.f.root.position,tutor.b.move);
    for(const peer of world.peers.values())if(!peer.master?.active)watch(peer.f?.root.position,peer.samples.at(-1)?.blade);
  }
  if(side!==m.side||!!m.auto!==auto)f.blade={...m,side,auto,changed:now};
  const shown=auto?"auto":side;
  if(swordInput.shown===shown)return;
  swordInput.shown=shown;
  swordInput.button.textContent=side===3?"Thrust":auto?"Defend · Auto":swordInput.label+" "+({[-1]:"←",0:"↑",1:"→",2:"↓"})[side];
}
function armed(){
  return !activity.swimming&&!activity.down&&held()?.sku==="sword"&&!seat&&!rising&&!sleeping&&!passage&&!boat.mine&&!world.state.leading&&$("items").hidden;
}
// One pending intent, never a chain of attacks. A guard can interrupt a
// wind-up, or take over after the damaging portion of a committed cut.
let pendingBlade=null,guardAt=0,feint=null,riposteUntil=0;
function clearPending(){
  if(pendingBlade)pendingBlade.button.style.opacity="";
  pendingBlade=null;
}
function beginBlade(mode,id,button,now){
  swordInput={id,button,label:mode};
  f.blade={mode:mode==="Attack"?"wind":"guard",at:now,side:bladeSide()??0,physical:mode==="Attack"?physical():1};
  aimBlade(now);
}
activity.blade=(mode,id,button)=>{
  const now=world.now();
  if(!armed())return;
  if(swordInput?.label===mode||pendingBlade?.mode===mode&&!pendingBlade.released&&now<pendingBlade.start)return;
  clearPending();
  if(mode==="Defend"&&swordInput?.label==="Attack"&&now-f.blade.at>=100){
    feint={side:f.blade.side,until:now+420};
  }
  if(swordInput)activity.endBlade(swordInput.id,false);
  const start=mode==="Defend"?guardAt:readyAt;
  if(now<start){
    pendingBlade={mode,id,button,start};
    button.style.opacity=".68";
    return;
  }
  beginBlade(mode,id,button,now);
};
activity.endBlade=(id,commit,releasedSide)=>{
  if(pendingBlade?.released&&id!=null&&!commit)return; // capture loss after pointerup
  if(pendingBlade&&(id===pendingBlade.id||id==null)){
    if(!commit)clearPending();
    else {pendingBlade.released=world.now();pendingBlade.side=bladeSide()??3;}
    return;
  }
  if(!swordInput||id!==swordInput.id)return;
  const side=releasedSide??bladeSide()??3;
  swordInput.button.textContent=swordInput.label;
  swordInput.button.style.backgroundImage="";
  swordInput=null;
  if(!commit||!armed()){f.blade=null;return}
  const now=world.now(),power=Math.min(1,Math.max(0,(now-f.blade.at)/1350));
  if(f.blade.mode==="guard"){
    f.blade={...f.blade,mode:"lower",since:f.blade.at,at:now,power};
  }else{
    const at=Math.round(now);
    const drive=f.advance||0;
    const quick=now<riposteUntil||!!(feint&&now<feint.until&&side!==feint.side);
    feint=null;riposteUntil=0;
    const pace=physical();
    f.blade={mode:"cut",power,side,at,drive,quick,physical:pace};
    readyAt=now+bladeDuration(power,side)/pace;
    guardAt=now+(370+power*270+(side===3?150*power-40:0))/pace;
    // Reserve extra recovery for a committed running miss. Contact refunds it.
    const extra=Math.round(230*(f.sprint||0)*Math.max(0,drive)*power/pace);
    f.overreach=extra?{at,extra}:null;
    readyAt+=extra;guardAt+=extra;
    if(world.online&&world.peers.size)request("swing",at+":"+(power<1/3?1:power<2/3?2:3));
    spendEffort(swingEffort(power));
    audio.cue("cloth",.65+power*.35);
  }
};
function resumeBlade(now){
  const q=pendingBlade;
  if(!q||now<q.start)return;
  clearPending();
  if(q.released&&now-q.released>460)return;
  beginBlade(q.mode,q.id,q.button,now);
  if(q.released)activity.endBlade(q.id,true,q.side);
}
for(const kind of ["pointerup","pointercancel","lostpointercapture"])
  window.addEventListener(kind,e=>activity.endBlade(e.pointerId,kind==="pointerup"),true);
function stagger(now,length,hit=false,power=0,side=0){
  if(swordInput)activity.endBlade(swordInput.id,false);
  clearPending();
  f.overreach=feint=null;riposteUntil=0;
  guardAt=now+length;
  readyAt=Math.max(readyAt,guardAt);
  f.blade={mode:"stun",at:now,length,hit,power,side};
}
function separate(now,partial=false,contact,defending=false){
  if(defending&&contact){
    f.checkBlade=contact;
    if(contact.perfect)riposteUntil=now+460;
  }
  if(!mounted&&!seat&&!stair&&!activity.down)f.rebound={at:now,x:-Math.sin(facing),z:-Math.cos(facing),partial,distance:defending?.065+.215*(contact?.force||0):.11};
}
function swordFrame(now){
  const lesson=activity.tutor?.b;
  f.engaged=!!lesson;
  f.wear=lesson?lesson.theirs/lesson.goal:now-duelUpdate<45000?duelWear:0;
  if(!armed()){
    f.overreach=feint=null;riposteUntil=0;
    clearPending();
    if(swordInput)activity.endBlade(swordInput.id,false);
    f.blade=null;
    return;
  }
  if(f.overreach&&f.bind?.at===f.overreach.at){
    readyAt-=f.overreach.extra;guardAt-=f.overreach.extra;
    if(pendingBlade)pendingBlade.start-=f.overreach.extra;
    f.overreach=null;
  }
  resumeBlade(now);
  if(swordInput)aimBlade(now);
  const m=f.blade;
  if(swordInput){
    const percent=Math.min(100,(now-m.at)/13.5);
    swordInput.button.style.backgroundImage=m.mode==="wind"?
      "linear-gradient(to right,#ad732d99 "+percent+"%,transparent "+percent+"%)":
      "linear-gradient(#59738c99,#59738c99)";
  }else if(m?.mode==="lower"?now-m.at>=145:now>=readyAt)f.blade=null;
  // Resolve only local reactions. No remote message can change inventory or position.
  const me={x:pos.x,z:pos.z,yaw:facing,jump:f.jump,support:f.support};
  for(const peer of world.peers.values()){
    const other=peer.samples.at(-1),root=peer.f?.root;
    if(activity.tutor?.b||other?.master?.active||!root||other?.item?.sku!=="sword"||other.seat||other.aboard||other.sleeping||
       Math.abs(root.position.y-pos.y)>.85||performance.now()-peer.last>2200)continue;
    if(B.Vector3.DistanceSquared(pos,root.position)<20.25)f.engaged=true;
    const incoming=other.blade;
    for(const incomingHit of [true,false]){
      const cut=incomingHit?incoming:m,flag=incomingHit?"receivedCut":"sentCut";
      const contact=incomingHit?sweep(cut,other,me,m,now,peer,flag):sweep(cut,me,other,incoming,now,peer,flag);
      if(!contact||obstructed(pos.add(V(0,1,0)),root.position.add(V(0,1,0)),{}))continue;
      const {result,force}=contact;
      (incomingHit?peer.f:f).bind=contact;
      audio.swordImpact(contact.perfect?"perfect":result,force,undefined,inWard(pos));
      if(result==="lock"){
        peer.receivedCut=incoming.at;peer.sentCut=m.at;
        f.bind={...contact,at:m.at};peer.f.bind={...contact,at:incoming.at};
        clash(f,peer.f,contact);
        break;
      }
      if(incomingHit&&(result==="hit"||result==="partial"))f.fallSide=cut.side;
      if(result!=="hit")clash(f,peer.f,contact);
      if((result==="hit"||result==="partial")&&incomingHit&&world.online){
        const target=[cut.at,other.id,held().id,pose().loft?1:0,result==="partial"?"partial":"full"].join(":");
        request("contact",target);
      }
      if(result!=="hit")separate(now,result==="partial"&&incomingHit,contact,incomingHit);
      if(result==="parry"&&!incomingHit)stagger(now,780+cut.power*380+(contact.perfect?130:0),false,force,cut.side);
      if(result==="hit"&&incomingHit)stagger(now,240+force*640,true,force,cut.side);
      if(result==="block"&&incomingHit)readyAt=Math.max(readyAt,now+100+cut.power*160);
    }
  }
}

let smith,cutting;
function npc(id){
  return id===60?smith:id===61?activity.tutor?.f:homes[id]?.worker?.f;
}
function npcName(id){return homes[id]?.worker?.name||specialName(id)||"Person";}
function npcReady(id){
  const w=homes[id]?.worker,t=activity.tutor;
  if(id===61)return !!t&&!t.b&&!t.watching&&!t.fallen&&world.now()>=t.until;
  return id===60||!!w&&!w.asleep&&!w.common;
}
activity.canTalk=id=>{
  const root=npc(id)?.root;
  return root?.isEnabled()&&npcReady(id)&&B.Vector3.Distance(pos,root.position)<=TALK_REACH;
};
function receiveDialogue(e,sender){
  const root=npc(e.npc)?.root;
  if(!root||!npcReady(e.npc))return false;
  const q=root.position;
  // All listeners resolve the same scheduled NPC. Allow a short network
  // transit tolerance for a villager walking between two nearby waypoints.
  if(Math.hypot(q.x-e.x,q.y-e.y,q.z-e.z)>2.4||
     Math.hypot(pos.x-e.x,pos.y-e.y,pos.z-e.z)>HEARING+5)return false;
  const height=sender?.stair?.y??(e.npc===61&&inWard(V(e.tx,15,e.tz))?15:sender?.loft?T.floorHeight(sender.x,sender.z)+2.2:T.floorHeight(e.tx,e.tz));
  if(Math.abs(height-e.y)>1.95)return false;
  return enqueue(e,world.now());
}
let activeService=null;
function endNpcService(now){
  if(!activeService)return;
  const stop={npc:activeService.npc,id:activeService.id,at:now,end:true};
  acceptInteraction(stop,now);
  if(world.online)sendNpcService(stop);
  activeService=null;
}
function receiveNpcService(e,sender){
  if(e.end)return acceptInteraction(e,world.now());
  const n=npc(e.npc),q=n?.root.position;
  if(!q||!npcReady(e.npc)||Math.hypot(pos.x-e.x,pos.y-e.y,pos.z-e.z)>HEARING+5)return false;
  if(Math.hypot(q.x-e.x,q.y-e.y,q.z-e.z)>2.4)return false;
  const sy=sender?.stair?.y??(sender?.loft?T.floorHeight(sender.x,sender.z)+2.2:T.floorHeight(e.tx,e.tz));
  if(Math.abs(sy-e.y)>1.95)return false;
  return acceptInteraction(e,world.now());
}
activity.beginNpcInteraction=id=>{
  const now=world.now(),q=npc(id)?.root.position;
  if(!q||!activity.canTalk(id)||Math.hypot(pos.x-q.x,pos.y-q.y,pos.z-q.z)>TALK_REACH)return false;
  if(activeService?.npc===id&&now-activeService.at<SERVICE_TTL)return true;
  endNpcService(now);
  activeService={npc:id,id:world.state.id,since:now,at:now,end:false,x:q.x,y:q.y,z:q.z,tx:pos.x,tz:pos.z};
  if(!acceptInteraction(activeService,now)){activeService=null;return false;}
  if(world.online)sendNpcService(activeService);
  return true;
};
function tickNpcService(now){
  const id=activeNpcInteraction();
  const q=id==null?null:npc(id)?.root.position;
  if(!q||(!world.online&&!world.preview)||mounted||sleeping||boat.mine||activity.swimming||activity.down||stair||
     Math.hypot(q.x-pos.x,q.y-pos.y,q.z-pos.z)>TALK_REACH+.15){
    endNpcService(now);
    if(id!=null)choose(null);
    return;
  }
  if(activeService?.npc!==id||now-activeService.at>=SERVICE_TTL){
    activity.beginNpcInteraction(id);return;
  }
  if(now-activeService.at<SERVICE_HEARTBEAT)return;
  activeService={...activeService,at:now,tx:pos.x,tz:pos.z};
  if(!acceptInteraction(activeService,now)){endNpcService(now);return;}
  if(world.online)sendNpcService(activeService);
}
activity.talk=id=>{
  if(!activity.canTalk(id)||activity.swimming||mounted||boat.mine||sleeping||cutting||activity.down||
     (id===61&&!inWard(pos))||stair||reading||passage||world.state.leading)return note("Move closer");
  const root=npc(id).root,q=root.position;
  if(obstructed(pos.add(V(0,1.25,0)),q.add(V(0,1.25,0)),{}))return note("Move closer");
  const now=world.now(),who=world.state.id;
  if(!world.online&&!world.preview)return note("Conversation unavailable while reconnecting");
  const line=chooseLine(id,who,now);
  if(!line)return note("Give them a moment");
  const e={...line,id:who,at:now,x:q.x,y:q.y,z:q.z,tx:pos.x,tz:pos.z};
  if(!enqueue(e,now))return;
  if(world.online)sendDialogue(e).then(ok=>{if(!ok)note("Connection interrupted; others may not have heard")});
};
function speakDialogue(e,text){
  const root=npc(e.npc)?.root;
  if(!root)return;
  const distance=Math.hypot(e.x-pos.x,e.y-pos.y,e.z-pos.z);
  if(distance<=HEARING)speech("npc:"+e.npc,text,voiceDistance(root.position,distance),npcName(e.npc));
}
// Orient toward the real workshop station; do not touch the camera.
activity.millAction=async(op,count)=>{
 const point=op==="mill_load"||op==="mill_return"?MILL.hopper:op==="mill_collect"?MILL.sack:op==="bake_bread"?MILL.oven:op==="mix_dough"?MILL.dough:MILL.lever;
 if(boat.mine||mounted||seat||sleeping||activity.swimming||activity.down||activity.millWorking)return false;
 if(Math.hypot(point[0]-pos.x,point[2]-pos.z)>2.35)return note("Move closer to the "+(op==="mill_load"?"hopper":"workshop"));
 const origin=pos.clone(),start=world.now(),duration=op==="mill_load"?1150:op==="bake_bread"?1550:op==="mix_dough"?2800:650;
 activity.millWorking={op,start,duration};
 facing=Math.atan2(point[0]-pos.x,point[2]-pos.z);
 try{
   await new Promise(resolve=>setTimeout(resolve,duration));
   if(Math.hypot(origin.x-pos.x,origin.z-pos.z)>.32||activity.down||mounted||boat.mine||sleeping)return false;
   if(!await request("save"))return false;
   return await request(op,String(count??1));
 }finally{activity.millWorking=null;}
};
activity.cropAction=async(op,id)=>{
 const plot=CROP_PLOTS.find(p=>p.id===Number(id));
 if(!plot||mounted||seat||sleeping||boat.mine||activity.swimming||activity.down||activity.cropWorking)return false;
 if(!cropAccessible(plot,pos)||Math.hypot(plot.x-pos.x,plot.z-pos.z)>2.35)return note("Move beside the bed");
 const start=pos.clone();activity.cropWorking=true;
 facing=Math.atan2(plot.x-pos.x,plot.z-pos.z);activity.gathered=performance.now();
 try{
  await new Promise(resolve=>setTimeout(resolve,720));
  if(Math.hypot(pos.x-start.x,pos.z-start.z)>.32||mounted||seat||sleeping||boat.mine||activity.down)return false;
  return await request(op,String(id));
 }finally{activity.cropWorking=false;}
};
activity.atShop=id=>{
 const worker=homes[id]?.worker;
 const merchant=id===60?smith:worker?.f;
 return merchant&&!worker?.common&&!worker?.asleep&&B.Vector3.Distance(pos,merchant.root.position)<4.1;
};
activity.insideProperty=id=>{
  const p=propertyByDoor(id);
  return !!p&&propertyInside(p,pos)&&Math.abs(pos.y-p.y)<.75;
};
activity.housingService=(type,person)=>{
  if(mounted||seat||sleeping||boat.mine||activity.swimming||activity.down||pos.y>1.8)return false;
  if(type==="inn")return person===INNKEEPER.id&&activity.atShop(person)&&Math.hypot(pos.x-INNKEEPER.x,pos.z-INNKEEPER.z)<=3;
  if(type==="steward")return person===STEWARD.id&&activity.atShop(person)&&Math.hypot(pos.x-STEWARD.x,pos.z-STEWARD.z)<=3;
  return person===60&&activity.atShop(person)&&Math.hypot(pos.x-13,pos.z-42)<=5;
};
activity.housingNear=id=>{
  const o=drops.get(id);
  return !!o&&o.isEnabled()&&Math.hypot(o.metadata.x-pos.x,o.metadata.z-pos.z)<=2.35&&
    Math.abs(o.position.y-pos.y)<.75&&!obstructed(pos.add(V(0,1.25,0)),o.position.add(V(0,.26,0)),{housingChest:id});
};
activity.housingAction=async(op,id)=>{
  if(mounted||seat||sleeping||boat.mine||activity.swimming||activity.down||stair||passage)return false;
  if(op.startsWith("ring_"))return request(op,id);
  if(op.startsWith("lock_")&&op!=="lock_replace"){
    const door=propertyByDoor(id),o=drops.get(id);
    if(door){
      if(Math.hypot(pos.x-door.x,pos.z-door.z)>2.35||Math.abs(pos.y-door.y)>1.8)return note("Stand beside the door");
      facing=Math.atan2(door.x-pos.x,door.z-pos.z);
      activity.offered=performance.now();activity.lowOffer=false;
    }else{
      if(!o||!activity.housingNear(id))return note("Stand beside the chest");
      facing=Math.atan2(o.metadata.x-pos.x,o.metadata.z-pos.z);activity.gathered=performance.now();
    }
  }else if(op.startsWith("chest_")){
    let chest;try{chest=JSON.parse(id)[0]}catch{return false;}
    if(!activity.housingNear(chest))return note("Stand beside the chest");
    activity.gathered=performance.now();
  }
  // Save the actual ground/loft checkpoint before a manual lock or service
  // operation. The server independently validates the position and inventory.
  if(!await request("save"))return false;
  return request(op,id);
};
activity.chop=a=>{
 if(cutting||mounted||seat||sleeping||boat.mine||held()?.sku!=="axe")return;
 const d=Math.hypot(a.x-pos.x,a.z-pos.z);
 if(d>2.8)return note("Move closer to the trunk");
 cutting={...a,hits:0};
};
function chopFrame(now){
 if(!cutting)return;
 if(f.chopping==null){
   const dx=cutting.x-pos.x,dz=cutting.z-pos.z,d=Math.hypot(dx,dz);
   if(d>2.85||held()?.sku!=="axe"||mounted||seat||sleeping||boat.mine){cutting=null;return}
   facing=Math.atan2(dx,dz);
   if(d>1.15){
     const next=pos.add(V(dx,0,dz).scale(Math.min(.1,1.7*T.Time.deltaTime)/d));
     if(free(next,true)){pos=next;return}
     if(d>1.65){cutting=null;return note("Move closer to the trunk")}
   }
   f.chopping=now;f.chopPace=physical();
 }
 const t=(now-f.chopping)*(f.chopPace||1);
 if(held()?.sku!=="axe"||mounted||seat||sleeping||boat.mine||world.state.cuts?.[cutting.tree]||Math.hypot(pos.x-cutting.x,pos.z-cutting.z)>1.75){
  cutting=null;f.chopping=null;return;
 }
 if(t>=chopBeat*(.87+cutting.hits)){
  audio.cue("axeBite",.82+.04*(cutting.hits%3));cutting.hits++;spendEffort(EFFORT.chopBlow);
  if(cutting.hits===cutting.blows){
    const id=cutting.tree;cutting=null;f.chopping=null;
    request("chop",id);
  }
 }
}
activity.camps=Camp.camps;
activity.campSeat=id=>{
  const p=Camp.camps.get(id).p;
  return {position:pos.clone(),height:.12,heading:Math.atan2(p.x-pos.x,p.z-pos.z)/degree};
};
let shearJob=null;
function stopShear(job=shearJob,send=true){
 if(!job||shearJob!==job)return;
 shearJob=null;activity.shearTask=false;
 if(f)f.shearing=null;
 if(send&&job.start&&world.online)request("shear_cancel",job.id+":"+job.start);
 draw();
}
activity.cancelShear=()=>stopShear();
activity.shear=async id=>{
 const a=animals[id],w=world.state.fleece?.[id],now=world.now(),q=a?.root.position;
 if(!a||!q||shearJob||task||cutting||mounted||seat||sleeping||boat.mine||passage||reading||activity.swimming||
    activity.down||stair||held()?.sku!=="shears"||!world.online||!world.state.shearRules||
    !canShear(a,w,now,world.state.shearRules.regrow))return;
 if(B.Vector3.Distance(pos,q)>REACH||obstructed(pos.add(V(0,1,0)),q.add(V(0,.38,0)),{}))return note("Move closer");
 const job=shearJob={id,hand:held().id,origin:pos.clone(),start:0,pending:true};
 activity.pet=null;activity.shearTask=true;draw();
 const ok=await request("shear_begin",String(id));
 const row=world.state?.fleece?.[id];
 if(!ok||row?.holder!==world.state.id||!row.start){
   if(shearJob===job)stopShear(job,false);
   return;
 }
 job.start=row.start;job.pending=false;job.duration=world.state.shearRules.duration;
 // A cancellation while the reservation RPC was in flight still releases it.
 if(shearJob!==job){request("shear_cancel",id+":"+job.start);return}
};
function shearFrame(now,dt){
 const job=shearJob;if(!job)return;
 const a=animals[job.id],row=world.state.fleece?.[job.id],q=a.root.position;
 if(held()?.id!==job.hand||mounted||seat||sleeping||boat.mine||passage||reading||
    activity.swimming||activity.down||f.jumpState||!world.online||!$("items").hidden||
    Math.hypot(stick.x,stick.z)>.09||keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD||
    keys.ArrowUp||keys.ArrowDown||keys.ArrowLeft||keys.ArrowRight)return stopShear(job);
 if(job.pending||!job.start)return;
 if(row?.holder!==world.state.id||row.start!==job.start||now>row.end||
    B.Vector3.Distance(pos,q)>REACH+.15)return stopShear(job);
 const dx=q.x-pos.x,dz=q.z-pos.z,d=Math.hypot(dx,dz),angle=Math.atan2(dx,dz);
 facing=turn(facing,angle,dt*10);
 if(d>1.06){
   const step=Math.min(d-1.06,dt*1.45);
   const next=pos.add(V(dx*step/d,0,dz*step/d));
   if(free(next,true))pos=next;
   else if(d>1.5)return stopShear(job);
 }
 f.root.position=pos;f.root.rotation.y=facing;
 if(d>1.4&&now-job.start>1800)return stopShear(job);
 f.shearing=d<=1.4?{start:job.start,duration:job.duration}:null;
 if(now>=job.start+job.duration&&d<=1.4){
   job.pending=true;f.shearing=null;
   request("shear_finish",job.id+":"+job.start).then(ok=>{
     if(ok){const r=world.state.shearReward;
       if(r?.bag>0)personalMessage("You gathered "+r.bag+" bundle"+(r.bag===1?"":"s")+" of wool.");
       if(r?.floor>0)personalMessage(r.floor+" bundle"+(r.floor===1?"":"s")+" of wool left beside the sheep.");
     }
   }).finally(()=>stopShear(job,false));
 }
}
let task=null;
activity.cancelCamp=()=>{task=null;activity.campTask=null;choose(null)};
activity.startCamp=async(op,id)=>{
  if(task||mounted||seat||f.jumpState)return;
  const build=op==="build",target=build?Camp.site(pos,yaw,free):String(id);
  if(!target)return note("Find clear, level ground");
  const job=task={op,id,target,hand:world.state.hand,origin:pos.clone(),angle:build?yaw:activity.campSeat(id).heading*degree,
    duration:build?10000:op==="ignite"?2400:7000};
  activity.campTask=build?"Building":op==="ignite"?"Lighting":"Warming hands";
  choose(null);
  if(build&&!await request("plan",target)){if(task===job)activity.cancelCamp();return}
  job.start=performance.now();
};
function campFrame(dt,now){
  Camp.tick(now,pos,task?.op==="ignite"?task.id:null);
  if(!task||task.pending)return;
  const {op,target,origin,angle,hand,start,duration,id}=task;
  if(keys.moving||f.jumpState||mounted||seat||sleeping||activity.down||hand!==world.state.hand||
      B.Vector3.Distance(pos,origin)>.19||id!=null&&!Camp.camps.has(id))return activity.cancelCamp();
  if(!start)return;
  const ms=performance.now()-start;
  if(ms>=duration){
    task.pending=true;
    if(op==="warm")return activity.cancelCamp();
    request(op,target).then(ok=>{if(ok)audio.cue(op==="ignite"?"embers":"wood")}).finally(activity.cancelCamp);
    return;
  }
  facing=turn(facing,angle,dt*9);
  f.root.rotation.y=facing;
  const warm=op==="warm",strike=op==="ignite",beat=ms/(strike?670:1070),wave=Math.sin(beat*Math.PI*2);
  const w=smooth(Math.min(1,ms/370,(duration-ms)/360));
  T.bend(f,w*(warm?.38:.76+.105*wave),w*(warm?1.77:2.19));
  for(const [arm,elbow,s] of [[f.leftArm,f.leftElbow,-1],[f.rightArm,f.rightElbow,1]]){
    arm.rotationQuaternion=elbow.rotationQuaternion=null;
    arm.rotation.set(w*(warm?-1.27:-.58+.29*s*wave),0,-s*w*.23);
    elbow.rotation.x=-w*(warm?.49:strike?.55+.38*wave:.23);
  }
  if(!warm&&Math.floor(beat)!==task.last){task.last=Math.floor(beat);audio.cue(strike?"slideSteel":"wood",.44)}
}
let feeding=false;
activity.feed=async id=>{
  const fire=T.fires[id],log=held();
  if(feeding || log?.sku!=="log" || !fire)return;
  if(B.Vector3.Distance(pos,fire.p)>2.6 || obstructed(pos.add(V(0,1.2,0)),fire.p,{}))return note("Move closer to the fire");
  if(fire.start!=null)return note("The log is still burning");
  feeding=true;
  try{
    if(await request("feed",String(id))){
      addLog(id,pos);
      sendLog(id,log);
    }
  }finally{feeding=false;}
};
activity.ring=()=>{
  if(activity.bell===2){if(strike(2))sendBell(2);return;}
  if(!stair?.landing || !T.onLanding(pos.x,pos.z))return;
  if(strike(stair.side))sendBell(stair.side);
};
const jumpButton=$("jump");
let jumpPointer=null;
function canJump(){
  return f&&!activity.swimming&&!(activity.water?.depth>.18)&&!mounted&&!boat.mine&&!seat&&!rising&&!sleeping&&!passage&&!activity.down&&
    !activity.leading&&!cutting&&!f.casting&&!reading&&!activity.pet&&$("items").hidden;
}
function startJump(id){
  if(!canJump()||f.jump||f.support)return;
  jumpPointer=id;
  f.jump={start:world.now(),lead:Math.sin(f.phase)>0?-1:1};
  jumpButton.classList.add("loading");
}
function endJump(id,commit){
  if(jumpPointer===null||id!==jumpPointer)return;
  jumpPointer=null;
  jumpButton.classList.remove("loading");
  if(!f.jump||!commit||!canJump()){f.jump=null;return}
  const release=world.now();
  let peak=.18+.56*jumpPhase(f.jump,release).charge;
  for(const b of grid.get(key(pos.x,pos.z))||[]){
    const room=b.p.y-b.h.y-pos.y-1.73;
    if(room>=-.05&&hits(pos,b,.257))peak=Math.min(peak,room);
  }
  const run=Math.min(f.sprint||0,Math.max(0,((f.groundSpeed||0)-2.25)/2.35));
  const lead=run>0?(Math.cos(f.phase)>=0?1:-1):f.jump.lead;
  f.jump=peak<.08?null:{...f.jump,release,peak,run,lead};
}
jumpButton.onpointerdown=e=>{
  if(e.button!==0)return;
  e.preventDefault();
  try{jumpButton.setPointerCapture(e.pointerId)}catch{}
  startJump(e.pointerId);
};
for(const type of ["pointerup","pointercancel","lostpointercapture"])
  window.addEventListener(type,e=>endJump(e.pointerId,type==="pointerup"),true);
window.addEventListener("keydown",e=>{
  if(e.code==="Space"&&!e.repeat&&e.target.tagName!=="INPUT"&&!$("hud").hidden){
    e.preventDefault();startJump("space");
  }
});
window.addEventListener("keyup",e=>{if(e.code==="Space")endJump("space",true)});
// A landing on a low solid keeps the feet on its surface until the
// player walks off. Do not change the saved floor or tower level.
function jumpSupport(dt){
  if(!f.support&&!f.jumpState?.air)return;
  if(seat||mounted||sleeping||boat.mine||passage){f.support=0;return}
  const clearance=Math.max(f.support||0,f.jumpState?.height||0);
  let top=0;
  for(const b of grid.get(key(pos.x,pos.z))||[]){
    const h=b.p.y+b.h.y-pos.y;
    if(h>.24&&h<=clearance+.001&&hits(pos,b,.257))top=Math.max(top,h);
  }
  f.support=top||Math.max(0,(f.support||0)-dt*3.6);
}
function updateJump(now){
  const enabled=!!canJump();
  if(jumpButton.hidden===enabled)jumpButton.hidden=!enabled;
  if(!enabled){endJump(jumpPointer,false);f.jump=null}
  const state=f.jump&&jumpPhase(f.jump,now);
  if(state?.landed&&!f.landedJump){
    if(f.jump.run>0)dist=0;
    audio.VillageFootstep(pos.y>0?2:1);
  }
  f.landedJump=!!state?.landed;
  if(state?.done)f.jump=null;
  f.jumpState=f.jump&&state;
  if(jumpPointer!==null)jumpButton.style.setProperty("--charge",100*state.charge+"%");
}
let stowingWater=null,waterSplash=0,stowRetryAt=0;
function updateWater(){
  const water=!mounted&&!activity.leading&&!boat.mine&&!sleeping&&!seat&&!passage?T.waterContact(pos.x,pos.z,!!(activity.water?.depth>.05)):null;
  const swim=(water?.swim||0)>.28;
  if(swim!==!!activity.swimming){
    activity.swimming=swim;
    if(swim){
      f.blade=null;f.chopping=null;cutting=null;f.jump=null;f.support=0;
      if(task)activity.cancelCamp();
      activity.pet=null;
    }
    choose(null);
  }
  activity.water=water;
  if(swim&&held()&&!stowingWater&&!world.preview&&world.now()>=stowRetryAt){
    const id=held().id;
    stowingWater=id;stowRetryAt=world.now()+1500;
    request("stow",id).finally(()=>{stowingWater=null});
  }
  return water;
}
// The camera sets the cast direction once. Looking around afterwards
// does not pull the float or make the character swivel toward the bank.
activity.beginCast=()=>{
  if(!f||activity.swimming||mounted||sleeping||seat||!T.cachedCastTarget(f,pos,yaw,!!boat.mine))return false;
  activity.castHeading=yaw;f.fishHeading=yaw;
  return true;
};
function updateFishing(len,dt){
  const state=world.state,rod=held()?.sku==="rod";
  const ready=rod&&!activity.swimming&&!mounted&&!sleeping&&!seat&&!passage&&!activity.down;
  const result=rod&&activity.fishResult&&world.now()-activity.fishResult.at<fishResultDuration&&len<=.09?activity.fishResult:null;
  const aim=(state.bite||result)&&Number.isFinite(activity.castHeading)?activity.castHeading:yaw;
  const target=ready&&T.cachedCastTarget(f,pos,aim,!!boat.mine);
  const near=!!target;
  if(activity.near!==near){activity.near=near;draw()}
  f.casting=!!state.bite&&near&&(boat.mine||len<=.09)&&!reeling;
  if(state.bite&&!f.casting&&!reeling&&world.online){
    reeling=true;request("uncast").finally(()=>setTimeout(()=>reeling=false,800));
  }
  f.fishBite=f.casting&&fishingPhase(state.bite,world.now())==="bite"?state.bite:null;
  f.fishResult=result;
  f.fishHeading=rod?aim:null;
  if((f.casting||result)&&!boat.mine)facing=turn(facing,aim,dt*12);
}
function walk(dt) {
  if(activity.organActive?.()){T.Animate(f,0);f.root.position=pos;f.root.rotation.y=facing;return;}
  let x =
      stick.x +
      (keys.KeyD || keys.ArrowRight || 0) -
      (keys.KeyA || keys.ArrowLeft || 0),
    z =
      stick.z +
      (keys.KeyW || keys.ArrowUp || 0) -
      (keys.KeyS || keys.ArrowDown || 0);
  if(cutting && (Math.hypot(x,z)>.1 || !$("items").hidden)){cutting=null;f.chopping=null}
  const wet=activity.water;
  const retreat=!activity.swimming&&!mounted&&z<-.04&&Math.hypot(x,z)>.09&&armed();
  const rival=activity.tutor?.b&&activity.tutor.f.root.position;
  if(rival)facing=turn(facing,Math.atan2(rival.x-pos.x,rival.z-pos.z),dt*14);
  else if(retreat)facing=turn(facing,retreatYaw(yaw,pos,world.peers.values(),performance.now()),dt*16);
  else if(!mounted&&(f.blade?.mode==="wind"||f.blade?.mode==="guard"))facing=turn(facing,yaw,dt*16);
  if (activity.down || reading || !$("items").hidden || (landing && mounted)) {
    x = z = 0;
  }
  const backing=retreat||!mounted&&(rival||f.blade)&&
    x*Math.sin(facing-yaw)+z*Math.cos(facing-yaw)<-.08;
  const run=!(wet?.depth>.08)&&!backing&&stick.sprint&&!mounted&&!boat.mine&&!sleeping&&!seat&&!rising&&!passage&&
    !world.state.leading&&!f.casting&&!cutting&&Math.hypot(x,z)>.9;
  const targetPace=run?Number(stick.sprint):0,pace=f.sprint||0;
  f.sprint=(wet?.depth>.08)||backing||mounted||boat.mine||sleeping||seat||activity.down?0:
    pace+Math.max(-dt*3.2,Math.min(dt*2.1,targetPace-pace));
  const gaitTarget=mounted&&Math.hypot(x,z)>.9?Math.min(held()?.5:1,Number(stick.sprint)||0):0;
  const indicator=mounted?gaitTarget:targetPace;
  if(stick.sprint!==undefined)$("stick").style.borderColor=indicator>.75?"#ffce77":indicator>=.25?"#dfbd86":"";
  if(boat.mine || sleeping || mounted || passage){rising=null;if(activity.water||activity.swimming)updateWater();}
  if(boat.mine || sleeping) {
    if(boat.helm){
      if(held()?.sku==="rod")boat.drive=boat.spin=boat.slip=0;
      else row(x,z,dt);
    }
    T.Animate(f,0);
    updateFishing(0,dt);
    return;
  }
  if(mounted&&held())acceleration=Math.min(.5,acceleration);
  acceleration+=Math.max(-dt*2.7,Math.min(dt*1.55,gaitTarget-acceleration));
  let len = Math.hypot(x, z),
    step = ((mounted ? 2.85+4.6*acceleration+1.7*Math.max(0,acceleration-.5) : wet?.depth>.03?waterSpeed(wet,physical(),activity.swimming):footSpeed(f.sprint,physical())) * dt) / Math.max(1, len),
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  if(len>.09||seat||mounted||world.state.started||f.casting)activity.pet=null;
  if (len > 0.09 && seat) stand();
  if (seat) {
    if(f.stroking)T.Animate(f,0);
    blend = Math.min(1, blend + dt * 1.9);
    pos = B.Vector3.Lerp(startSeat, seat.position, smooth(blend));
    facing = turn(facing, seat.heading * degree, dt * 10);
    T.PoseSeated(f, seat.height, smooth(blend));
  } else {
    let before = pos;
    if(f.rebound){
      const r=f.rebound,t=(world.now()-r.at)/270;
      const amount=(r.partial?.31:r.distance)*(smooth(t)-smooth(Math.max(0,t-dt/.27)));
      const q=pos.add(V(r.x*amount,0,r.z*amount));
      if(!mounted&&!activity.down&&!stair&&free(q,true))pos=q;
      if(t>=1)f.rebound=null;
    }
    if(activity.pet){
      const {a,start}=activity.pet,p=a.root.position;
      const dx=p.x-pos.x,dz=p.z-pos.z,d=Math.hypot(dx,dz);
      const gap=d-(a.cat?.61:.72);
      facing=turn(facing,Math.atan2(dx,dz)+.22,dt*11);
      if(Math.abs(gap)>.012 && d>.001 && performance.now()-start<640){
        const step=Math.sign(gap)*Math.min(Math.abs(gap),dt*1.86);
        const next=pos.add(V(dx*step/d,0,dz*step/d));
        if(free(next,true))pos=next;
        else if(Math.abs(gap)>.16)activity.pet=null;
      }
    }
    if (len > 0.09) {
      if (!keys.moving&&!f.blade) choose(null);
      keys.moving = true;
      const dx=(x*c+z*s)*step, dz=(z*c-x*s)*step;
      // Same camera-relative walking and axis sliding everywhere.
      const steps=mounted||f.sprint?Math.max(1,Math.ceil(Math.hypot(dx,dz)/.16)):1;
      for(let i=0;i<steps;i++){
        let p=pos.add(V(dx/steps,0,0));
        if(free(p,true))pos=p;
        p=pos.add(V(0,0,dz/steps));
        if(free(p,true))pos=p;
      }
      if(!rival&&!retreat&&(!f.blade||mounted))facing=turn(facing,Math.atan2(dx,dz),dt*13);
      updateTower();
    }
    if (len <= 0.09) keys.moving = false;
    const forward=((pos.x-before.x)*Math.sin(facing)+(pos.z-before.z)*Math.cos(facing))/dt;
    f.groundSpeed=Math.hypot(pos.x-before.x,pos.z-before.z)/dt;
    if(!mounted&&!boat.mine&&!sleeping&&!activity.down&&!reading&&!passage&&!seat&&len>.09)
      spendEffort(movementEffort(dt,f.sprint,activity.swimming,f.groundSpeed*dt));
    const lateral=((pos.x-before.x)*Math.cos(facing)-(pos.z-before.z)*Math.sin(facing))/dt;
    f.lateral=(f.lateral||0)+(Math.max(-1,Math.min(1,lateral/2.25))-(f.lateral||0))*(1-Math.exp(-dt*15));
    f.advance=(f.advance||0)+(Math.max(-1,Math.min(1,forward/2.25))-(f.advance||0))*(1-Math.exp(-dt*15));
    let delta = B.Vector3.Distance(pos, before);
    const nowWet=updateWater();
    if(nowWet?.depth>.06){
      dist=0;
      const t=world.now();
      if(f.groundSpeed>.12&&t>waterSplash){
        waterSplash=t+(activity.swimming?650:410);
        audio.cue("oar",activity.swimming?.31:.22);
      }
    }else if(!f.jumpState?.air)dist += delta;
    const stepLength=mounted?.60+acceleration*.36+.36*Math.max(0,acceleration-.5):Math.PI*(2.25+2.35*f.sprint)/(9.5+3.6*f.sprint);
    if (dist > stepLength) {
      dist -= stepLength;
      let ground = (grid.get(key(pos.x, pos.z)) || []).findLast(
        (b) => Math.abs(b.p.y+b.h.y-pos.y)<.22 && hits(pos, b, 0),
      );
      if(mounted)audio.cue("hoof");
      else audio.VillageFootstep(
        (pos.y > 0 && pos.x < -20 && pos.x > -22.3 && pos.z < 25) ||
          /Floorboard|Loft floor|Upper landing|Oak stair|Plank|Jetty|Timber deck/i.test(ground?.name)
          ? 2
          : pos.x>64&&pos.z>224&&pos.y>205?4:pos.x>185&&pos.z>224?5: !ground || ground.name === "Ground"
            ? (pos.x< -200 && pathDistance(-pos.x,pos.z)>2 ? 3:1)
            : 0,
      );
    }
    T.Animate(f, Math.min(1, delta / dt / 2.25), !mounted&&held()?.sku==="sword"&&backstep(before,pos,facing));
  }
  updateFishing(len,dt);
  facing = Math.atan2(Math.sin(facing), Math.cos(facing));
  f.root.position = pos;
  if(rising){
    rising.time+=dt;
    const t=rising.time/.46;
    if(t>=1)rising=null;
    else {
      f.root.position=B.Vector3.Lerp(rising.from,pos,smooth(t));
      T.PoseSeated(f,rising.height,rising.weight*(1-smooth(t)));
    }
  }
  f.root.rotation.y = facing;
}
let followHeight,followRange,boomProbe,followPivotY,wetFollow=false,lastPivotX,lastPivotZ;
let organView=0,organCam=null,organAim=null,organExit=null,previousOrganLook=null,organAttendant=null;
activity.organ=async r=>{
 if(!T.inChurch(pos.x,pos.z)||pos.y>.4||held()||seat||mounted||sleeping||boat.mine||activity.down||task||reading||cutting||shearJob)return note("Free your hands and approach the instrument");
 const target=V(r==="play"?ORGAN.playerX:ORGAN.pumperX,0,r==="play"?ORGAN.playerZ:ORGAN.pumperZ);
 if(!free(target))return note("The organ station is obstructed");
 await startOrgan(r,pos,()=>{
   releaseInput();choose(null);previousOrganLook={yaw,pitch};organCam=camera.position.clone();organAim=camera.getTarget().clone();organView=0;organExit=null;
   pos=target;facing=Math.PI/2;f.root.position=pos;f.root.rotation.y=facing;
   document.body.classList.add("organ-playing");request("save");
 },()=>{
   releaseInput();document.body.classList.remove("organ-playing");if(previousOrganLook){yaw=previousOrganLook.yaw;pitch=previousOrganLook.pitch;}previousOrganLook=null;organExit={p:camera.position.clone(),aim:camera.getTarget().clone(),blend:0};organCam=null;organAim=null;organView=0;draw();
 },note);
};
function view(dt) {
  if(boat.mine && held()?.sku!=="rod" && performance.now()>lookUntil &&
      !Array.from(fingers.values()).some(a=>!a.walk && a.moved) &&
      (Math.abs(boat.spin)>.01 || Math.abs(boat.drive)>.08 ||
       Math.abs(Math.sin((boat.yaw-yaw)/2))<.21)) {
    yaw=turn(yaw,boat.yaw,1-Math.exp(-dt*6));
  }
  const {x,z}=pos;
  // Keep the sailing orbit fixed through both bridges. Scenery fades
  // independently. The -9 degree input limit clears even the rising river.
  camera.fov=62*degree;
  const tilt=pitch;
  const range=sleeping?2.35:boat.mine?6.2:mounted?5.85:4.48;
  const height=sleeping?.89:mounted?2.17:1.46+.40*(activity.water?.swim||0);
  const cameraBlend=1-Math.exp(-9*dt);
  followRange=(followRange??range)*(1-cameraBlend)+range*cameraBlend;
  followHeight=(followHeight??height)*(1-cameraBlend)+height*cameraBlend;
  if(Math.abs(followRange-range)<.0001)followRange=range;
  if(Math.abs(followHeight-height)<.0001)followHeight=height;
  const pivot=(seat&&startSeat?startSeat:pos).add(V(0,followHeight,0));
  // Keep the orbit responsive horizontally, but damp the change in shoreline
  // elevation until the character is back on dry land. Never lag a teleport.
  const close=followPivotY!==undefined&&Math.hypot(pivot.x-lastPivotX,pivot.z-lastPivotZ)<2;
  if(close&&!mounted&&!sleeping&&!boat.mine&&!seat&&(activity.water||wetFollow)){
    followPivotY+=(pivot.y-followPivotY)*(1-Math.exp(-dt*9));
    wetFollow=!!activity.water||Math.abs(followPivotY-pivot.y)>.002;
    if(wetFollow)pivot.y=followPivotY;
    else followPivotY=pivot.y;
  }else {followPivotY=pivot.y;wetFollow=!!activity.water;}
  lastPivotX=pivot.x;lastPivotZ=pivot.z;
  const back=V(-Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),-Math.cos(yaw)*Math.cos(tilt));
  let desired=followRange,terrainLift=0;
  if(!boat.mine){
    // At a low viewing angle, raise the orbit gently over a rising bank
    // before shortening it. Otherwise the first contact with dry ground
    // can collapse the boom by a metre in a single frame, even after
    // the swimmer has already returned to walking. Tall obstacles still
    // shorten the boom, and the normal collision limit is retained.
    const liftLimit=mounted||sleeping||seat?0:2.6*ease(-tilt/.20);
    const probe=[pivot.x,pivot.y,pivot.z,back.x,back.y,back.z,followRange,liftLimit];
    if(boomProbe && probe.every((v,i)=>v===boomProbe[i])){
      desired=boomProbe[8];terrainLift=boomProbe[9];
    }else {
      for (let d = 0.06; d <= desired; d += 0.08) {
        const px=pivot.x+back.x*d,pz=pivot.z+back.z*d;
        // floorHeight is the old dry-travel plane inside the village.
        // Over water use the actual riverbed, regardless of swim state.
        const ground=T.cameraGround(px,pz,pivot.y);
        const gap=ground+.15-(pivot.y+back.y*d);
        if(gap<=0)continue;
        const lift=gap*followRange/d;
        terrainLift=Math.max(terrainLift,Math.min(liftLimit,lift));
        if(lift>liftLimit){
          desired=Math.max(0,d-.12);
          break;
        }
      }
      boomProbe=[...probe,desired,terrainLift];
    }
  } else boomProbe=null;
  boom = Math.min(desired, boom + dt * 6);
  // Only terrain limits the boom. Buildings resolve visibility in the renderer.
  camera.maxZ=170+Math.min(165,Math.max(0,pos.y-46)*1.7);
  camera.position=pivot.add(back.scale(boom));
  camera.position.y+=terrainLift*boom/Math.max(.001,followRange);
  // Water is not a solid obstacle for the boom. Keep the eye above the
  // surface continuously, even when the player is merely wading or on shore.
  // The shallow margin eases the correction to zero rather than toggling it
  // at the swimming threshold. Preserve aim at the same pivot if lifted.
  let cameraLift=0;
  if(!boat.mine){
    const w=T.waterContact(camera.position.x,camera.position.z,true);
    if(w)cameraLift=Math.max(0,w.level+.26-camera.position.y)*ease(w.depth/.38);
    camera.position.y+=cameraLift;
  }
  const aimTilt=terrainLift+cameraLift>0?Math.atan2(camera.position.y-pivot.y,Math.max(.001,Math.cos(tilt)*boom)):tilt;
  camera.rotation=V(aimTilt-1.6*degree,yaw,0);
  const impact=f.bind?.time>=(f.checkBlade?.time??0)?f.bind:f.checkBlade;
  if(impact&&impact.result!=="hit"&&impact.force>.62){
    const t=(world.now()-impact.time)/156;
    if(t>=0&&t<1)camera.rotation.x+=.007*impact.force*Math.sin(t*14)*(1-t)**2;
  }
  if(activity.organRole?.()==="play"&&organCam){
    organView=Math.min(1,organView+dt*2.5);
    const p=V(ORGAN.playerX-.64,1.9,ORGAN.z+.91),target=V(ORGAN.frontX,.80,ORGAN.z);
    camera.position=B.Vector3.Lerp(organCam,p,smooth(organView));
    camera.setTarget(B.Vector3.Lerp(organAim,target,smooth(organView)));
  }else if(organExit){
    organExit.blend=Math.min(1,organExit.blend+dt*3);
    const k=smooth(organExit.blend),aim=camera.getTarget().clone();
    camera.position=B.Vector3.Lerp(organExit.p,camera.position,k);
    camera.setTarget(B.Vector3.Lerp(organExit.aim,aim,k));
    if(organExit.blend===1)organExit=null;
  }
  f.root.setEnabled(true);
  const dry=sheltered(x,pos.y+.5,z);
  const flow=Math.max(x>85&&z>163&&z<766?(.23+.41*ease((z-443)/54))*ease((14-Math.abs(x-channel(z)))/12)*ease((z-163)/9)*ease((766-z)/17):0,x< -180&&x> -1259?.62*ease((13-Math.abs(z-brook(-x)))/10):0,1-Math.max(0,Math.abs(x-T.RiverCenter(z))-T.riverWidth(z)+1)/7);
  audio.surroundings(pos,dry,flow,acousticSources,
    boat.mine ? Math.abs(boat.drive)/3+Math.abs(boat.spin)*.6 : 0,Math.sin(world.now()*.0037));
  audio.VillageSoundscape(
    Math.abs(x - 6.5) < 2.25 && Math.abs(z - 14) < 2.52
      ? 1
      : inChapel(x,z)||T.inChurch(x,z)
        ? 2
        : 0,
    flow,dry,dry?audio.indoorRain(pos,T.doors,rainWindows):x< -175 && x> -1300?1-.33*ease((-x-175)/67)*ease((x+1300)/55)*ease(clearing(-x,z)/11):1,ease((x+420)/245)*(1-ease((z-226)/190)*ease((x-60)/30)),
  );
  for (let [id, b] of bubbles) {
    let root = id.startsWith("npc:") ? npc(Number(id.slice(4)))?.root : id===masterVoice ? activity.tutor.f.root : id === world.state.id ? f.root : world.peers.get(id)?.f?.root;
    b.hidden = true;
    if (!root) continue;
    let p = project(root.position.add(V(0, (id===world.state.id ? mounted : world.peers.get(id)?.f?.riding) ? 2.76 : 1.87, 0)));
    if (p.z > 0 && p.z < 1) {
      b.hidden = false;
      b.style.top = p.y + "px";
      b.style.left = p.x + "px";
    }
  }
}
function showPlayerNames(){
  // Only nearby named inhabitants get a discreet label, never an account address.
  const seenNames=new Set();
  if(window.tcwSession)for(const [id,peer] of world.peers){
    const q=peer.f?.root.position,name=peer.identity?.name;
    if(!q||!name||Math.abs(q.y-pos.y)>1.8||Math.hypot(q.x-pos.x,q.z-pos.z)>7)continue;
    const p=project(q.add(V(0,1.93,0)));if(p.z<=0||p.z>=1||p.x<0||p.x>innerWidth||p.y<0||p.y>innerHeight)continue;
    seenNames.add(id);let tag=nameTags.get(id);
    if(!tag){tag=document.createElement("div");tag.className="player-name";tag.textContent=name;$("hud").append(tag);nameTags.set(id,tag);}
    tag.style.left=p.x+"px";tag.style.top=p.y+"px";
  }
  for(const [id,tag] of nameTags)if(!seenNames.has(id)){tag.remove();nameTags.delete(id);}
}
window.addEventListener("item-animation-error", () =>
  note("Item animation paused. Stow the item to reset it."),
);
// Lower only the 3D buffer under sustained load. Keep the interface sharp.
// Measure delivered frames against the current frame budget.
const meter=new URLSearchParams(location.search).get("fps")==="1"?document.createElement("output"):null;
if(meter){
  meter.style.cssText="position:fixed;top:calc(85px + env(safe-area-inset-top));left:12px;max-width:calc(100vw - 24px);background:#16120ddd;color:#ffe7bd;padding:4px 7px;font:12px monospace;pointer-events:none;z-index:10";
  document.body.append(meter);
}
let frameTime=0,actualTime=0,count=0,stableSamples=0,lastResize=0;
function tune(){
  if(!mobile&&!meter)return;
  const ms=engine.getDeltaTime();
  if(document.hidden||ms<=0){frameTime=actualTime=count=stableSamples=0;return}
  // Long stalls must count as load, not be discarded as if they were healthy frames.
  frameTime+=Math.min(ms,250);
  actualTime+=ms;
  count++;
  if(frameTime<1000)return;
  const average=frameTime/count,delivered=1000*count/actualTime,now=performance.now();
  frameTime=actualTime=count=0;
  if(meter)meter.textContent=Math.round(delivered)+" FPS · "+engine.getRenderWidth()+"×"+engine.getRenderHeight()+" · "+scene.getActiveMeshes().length+" meshes"+(mobile?" · "+frameTarget()+" target":"");
  if(!mobile)return;
  const budget=1000/frameTarget();
  stableSamples=average<budget*1.09?stableSamples+1:0;
  // Step down sooner under load. Require sustained headroom before raising
  // resolution, so a brief quiet view does not undo a thermal saving.
  const floor=Math.min(ceiling,.88);
  const next=average>budget*1.28&&now-lastResize>1800
    ?Math.max(floor,resolution-(average>budget*1.8?.15:.08))
    :stableSamples>=10&&now-lastResize>12000?Math.min(ceiling,resolution+.055):resolution;
  if(Math.abs(next-resolution)>.01){
    resolution=next;lastResize=now;stableSamples=0;resize();
  }
}
document.addEventListener("visibilitychange",()=>{frameTime=actualTime=count=stableSamples=0;if(!document.hidden)wakeGraphics()});
let failures = 0,
  contextLost = false;
canvas.addEventListener("webglcontextlost", (event) => {
  event.preventDefault();
  contextLost = true;
  window.gameIssue("Graphics paused. Waiting for the browser to restore them.");
});
engine.onContextRestoredObservable.add(() => {
  contextLost = false;
  $("recovery").hidden = true;
});
function playFrame() {
  if (document.hidden || contextLost || failures >= 3) return;
  try {
    frame();
    tune();
    failures = 0;
  } catch (error) {
    console.error("Frame interrupted", error);
    if (++failures === 3)
      window.gameIssue("Rendering stopped. Reload to return to the village.");
  }
}
function frame() {
  let dt = Math.max(0.001, Math.min(0.067, engine.getDeltaTime() / 1000)),
    now = world.now();
  flush(now,speakDialogue);
  tickNpcService(now);
  actors(dt, now,pos);
  workForge(smith,now,pos,conversation(60,now),routineTime(60,now));
  activity.tutor.talk=conversation(61,now);
  swordFrame(now);
  if(!spectate(activity.tutor,world.peers,pos,now,dt)){
    train(activity.tutor,now,dt,pos,facing,f.blade,mounted?null:held(),stagger,note,losePractice,clearWard,separate,f);
  }
  chopFrame(now);fallTrees(now);
  updateJump(now);
  for(const o of drops.values())if(o.fall){
    const t=Math.min(1,(performance.now()-o.fall.start)/470);
    o.position.y=o.fall.ground+1.08*(1-t*t);
    o.rotation.z=.46+1.11*t;
    if(t===1){
      audio.cue("bladeDrop",.58*Math.max(0,1-B.Vector3.Distance(pos,o.position)/16));
      o.fall=null;
    }
  }
  syncCrops(world.state,now,pos,T.floorHeight);
  for(const o of drops.values())if(o.appear&&now>=o.appear){refreshDrops(world.state);break}
  T.burnLogs(performance.now());
  const sacristan=homes[23]?.worker;
  if(sacristan?.action==="Ringing" && sacristan.phase>=1){
    const toll=Math.floor((sacristan.phase-1)/4);
    const key=sacristan.visit.n*3+toll;
    if(sacristan.lastToll!==key && sacristan.phase-1-toll*4<.8){
      sacristan.lastToll=key;
      strike(1);
    }
  }
  T.animateBells(performance.now());
  T.updateDoors(dt,world.state,homes,pos,world.peers);
  for(const o of drops.values())if(o.chestLid){
    const target=world.state.housing?.locks?.[o.metadata.id]?.state==="open"?1:0;
    const old=o.chestOpen||0;
    if(old!==target){
      o.chestOpen=old+Math.sign(target-old)*Math.min(Math.abs(target-old),dt*3.1);
      o.chestLid.rotation.x=1.20*smooth(o.chestOpen);
    }
  }
  voices();
  const ferry=world.state.ferry;
  if(ferry){
    const t=T.ferryPosition(ferry,now);
    if(passage && t>=1){
      pos=V(passage.x,0,-110);passage=null;releaseInput();
    }
  }
  if(passage){
    pos=T.punt.position.add(V(0,.04,0));
    f.root.position=pos;f.root.rotation.y=facing=ferry.east?Math.PI/2:-Math.PI/2;
    T.Animate(f,0);
  }else walk(dt);
  const offer=(performance.now()-activity.offered)/1300;
  if(offer>=0&&offer<1&&!keys.moving&&!seat&&!mounted&&!sleeping&&!boat.mine&&!passage){
    const weight=smooth(offer/.38)*smooth((1-offer)/.36);
    T.bend(f,(activity.lowOffer?.93:.43)*weight,(activity.lowOffer?1.48:.61)*weight);
    f.rightArm.rotation.x-=.55*weight;
    f.leftArm.rotation.x+=.32*weight;
  }
  const reach=(performance.now()-activity.gathered)/750;
  if(reach>=0 && reach<1 && !seat && !mounted){
    const bend=Math.sin(Math.PI*reach);
    if(!keys.moving)T.bend(f,.84*bend,1.42*bend);
  }
  shearFrame(now,dt);
  f.millWorking=activity.millWorking;
  f.reading=reading;
  f.inSaddle=!!mounted;f.afloat=!!boat.mine;
  if(!mounted&&!boat.mine)hold(f, f.downAt||task||activity.swimming?null:held(), activity.swimming?null:world.state.started, now, true);
  millGesture(f,activity.millWorking,now);
  campFrame(dt,now);
  jumpSupport(dt);
  if(f.jumpState)jumpPose(f,f.jump,f.jumpState);
  if(f.support)f.body.position.y+=Math.max(0,f.support-(f.jumpState?.height||0));
  if(activity.down){
    recover(f,now);
    if(!f.downAt){activity.down=false;choose(null)}
  }
  if(!mounted&&!boat.mine&&!sleeping&&!seat&&!passage&&!activity.down)swimPose(f,activity.water,dt);
  else f.swimMotion=f.swimWeight=0;
  if(activity.pet){
    const {a,start}=activity.pet,t=(performance.now()-start-580)/1960;
    if(t>=1||sleeping||boat.mine||passage)activity.pet=null;
    else if(t>=0)strokeBack(f,a,t);
  }
  ride(world.state,world.peers,f,dt,now);
  if(mounted)hold(f,held(),world.state.started,now,true);
  for(const peer of world.peers.values()){
    const actor=peer.f;
    if(actor?.inSaddle)hold(actor,actor.saddleItem,actor.saddleStart,now,false);
  }
  afloat(dt,now,world.peers,f);
  if(boat.mine)hold(f,held(),world.state.started,now,true);
  for(const a of boat.crew){
    const peer=world.peers.get(a.id)?.f;
    if(peer&&a!==boat.mine)hold(peer,peer.saddleItem,peer.saddleStart,now,false);
  }
  const passenger=world.peers.get(ferry?.passenger)?.f;
  if(passenger && now<ferry.departed+9000)passenger.root.position=T.punt.position.add(V(0,.04,0));
  if(sleeping) lieDown(f,sleeping,now/1000);
  if(sleeping || boat.mine) {pos=f.root.position;facing=f.root.rotation.y;}
  updateAnimals(now,dt,pos,sendAnimal,yaw,horses,world.state.floor,sleeping||passage||boat.mine?null:request,world.peers,world.state.fleece,world.state.shearRules?.regrow);
  millFrame(world.state.mill,world.state.millRules,now,pos,homes[8]?.worker,audio,yaw);
  const instrument=tickOrgan(dt,pos,yaw,f,world.peers,T.inChurch(pos.x,pos.z),now);
  // An available, idle monk beside the organ can tend the bellows; do not
  // interrupt prayer, the Office, sleep, conversation or distant routines.
  if(instrument.helper||organAttendant){
    const eligible=w=>w.h?.cell&&!w.common&&!w.asleep&&!w.talk&&!w.moving&&w.f.root.position.x>1&&w.f.root.position.x<3.3&&w.f.root.position.z>81.65&&w.f.root.position.z<84.05;
    if(!organAttendant&&instrument.helper){
      const monk=folk.filter(eligible).sort((a,b)=>Math.hypot(a.f.root.position.x-ORGAN.pumperX,a.f.root.position.z-ORGAN.pumperZ)-Math.hypot(b.f.root.position.x-ORGAN.pumperX,b.f.root.position.z-ORGAN.pumperZ))[0];
      if(monk)organAttendant={monk,blend:0};
    }
    if(organAttendant){
      const {monk}=organAttendant;
      const active=instrument.helper&&eligible(monk);
      organAttendant.blend=Math.max(0,Math.min(1,organAttendant.blend+dt*(active?.55:-.85)));
      const blend=smooth(organAttendant.blend);
      const root=monk.f.root;
      if(!monk.common&&!monk.asleep){
        root.position=B.Vector3.Lerp(root.position,V(ORGAN.pumperX,0,ORGAN.pumperZ),blend);
        if(blend<.86){T.Animate(monk.f,.42);root.rotation.y=Math.atan2(ORGAN.pumperX-root.position.x,ORGAN.pumperZ-root.position.z);}
        else{root.rotation.y=Math.PI/2;organAnimation(monk.f,"pump",0,now);}
      }
      if(!organAttendant.blend&&!active)organAttendant=null;
    }
  }
  view(dt);
  showPlayerNames();
  const seated=seat?smooth(blend):rising?rising.weight*(1-smooth(rising.time/.46)):0;
  shade((now % 3600000)/1000,rising?f.root.position:pos,mounted?1.55:sleeping?.62:1.04-.24*seated,dt);
  if(world.state && lastPatch && Math.hypot(pos.x-lastPatch.x,pos.z-lastPatch.z)>2)refreshDrops(world.state);
  publish(performance.now());
  stream(pos);pineStream(pos);
  if(mobile&&!smoothGraphics){
    const sample=[pos.x,pos.y,pos.z,yaw,pitch];
    if(!graphicsPose||sample.some((v,i)=>Math.abs(v-graphicsPose[i])>.0005)||f.blade||f.jumpState||f.chopping||shearJob||task||boat.mine||mounted||organActive()){
      wakeGraphics();
      graphicsPose=sample;
    }else if(!idleGraphics&&performance.now()-lastGraphicsMotion>6000){
      idleGraphics=true;engine.maxFPS=frameTarget()+1;
      frameTime=actualTime=count=stableSamples=0;
    }
  }
  scene.render();
  if(now>=nextRoast)refreshDrops(world.state);
  updateFocus(performance.now());
  highlightTarget(selectedTarget());
}
async function run() {
  T.town();
  buildCropFields(T.floorHeight);
  buildOrgan();
  berryPlants(T.floorHeight);
  stable();
  household();
  populate(trips);
  smith=T.forge();
  activity.tutor=instructor();
  activity.tutor.say=masterSpeech;
  buildBoat();
  bake();
  index();
  for(const mesh of smith.root.getChildMeshes()){mesh.isPickable=true;mesh.metadata=smith.root.action}
  populateAnimals();
  $("enter").textContent = "Connecting…";
  try {
    await connect(pose, {
      inventory,
      note,
      lesson:masterSpeech,
      dialogue:receiveDialogue,
      npcService:receiveNpcService,
      organ:receiveOrgan,
      nourished:n=>personalMessage(n>=75?"You feel well nourished.":"You feel nourished."),
      speech:(id,text,d=0)=>speech(id,text,voiceDistance(world.peers.get(id)?.f?.root.position,d),id===world.state?.id?null:world.identities.get(id)?.name),
      sessionLost:()=>window.gameIssue("Your character session ended. Return to the menu."),
      bell: strike,
      fire:addLog,
      animal:(id,event,p)=>{
        const a=animals[id];
        if(a&&Math.hypot(p.x-a.root.position.x,p.z-a.root.position.z)<7)
          react(id,event,world.now());
      },
      status: (s) => ($("status").textContent = s),
    },window.tcwSession);
  } catch (e) {
    if(window.tcwSession){window.gameIssue(e.message||"Could not enter the world");throw e;}
    console.warn("Connection:", e.message);
    world.preview = true;
    boat.root.setEnabled(false);
    world.state = {
      id: "145bd03a",
      x: 0,
      z: -2.3,
      yaw: 0,
      bag: [{ id: "gold", sku: "gold", count: 20 }],
      stock: T.stock.map((o) => o.action.id),
      baker:{count:20,started:null},
      floor: [],
    };
    $("warning").textContent =
      "The shared world is unreachable. You can explore offline without saving, or reload to reconnect.";
    $("status").textContent = "Offline preview";
  }
  let s = world.state;
  f = traveler(s.id,s.character?.appearance);
  pos = V(s.x, s.loft?2.2:0, s.z);
  restoreTower(s);
  restoreHorseSpace(s);
  facing=s.yaw;
  if(!sleeping && !boat.mine) yaw=s.yaw;
  if (!stair && !boat.mine && !sleeping && !free(pos,false,mounted,true))
    // A saved location may now be underwater or inside a new bridge pier.
    for (let i = 0; i < 420; i++) {
      let p = pos.add(
        V(Math.sin(i * 2.4), 0, Math.cos(i * 2.4)).scale(0.35 + i * 0.03),
      );
      if (free(p)) {
        pos = p;
        break;
      }
    }
  if (!stair && !boat.mine && !sleeping && !free(pos,false,mounted,true)) pos = V(0, 0, -2.3);
  updateWater();
  frame();
  await scene.whenReadyAsync();
  frame();
  $("enter").textContent = "Enter World";
  $("enter").disabled = false;
  $("enter").onclick = () => {
    $("menu").hidden = true;
    $("hud").hidden = false;
    canvas.focus();
    engine.runRenderLoop(playFrame);
    $("accountExit").hidden=!window.tcwSession;
    if(window.tcwSession){
      const fade=$("arrivalFade");fade.hidden=false;requestAnimationFrame(()=>{fade.classList.add("revealed");setTimeout(()=>fade.hidden=true,1800);});
    }
  };
  if(window.tcwSession)$("enter").click();
}
$("accountExit").onclick=async()=>{
  $("accountExit").disabled=true;leaveOrgan();releaseInput();try{await logout();}finally{location.reload();}
};
export const readyToEnter=run().catch((e) => {
  console.error(e);
  $("warning").textContent = "Could not open the village. " + e.message;
  if(window.tcwSession)throw e;
});
