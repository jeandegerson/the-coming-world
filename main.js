import {animals,populateAnimals,updateAnimals,react} from "./animals.js";
import {sendAnimal} from "./network.js";
import {berryPlants} from "./gather.js";
import {household,folk,homes,populate,lieDown} from "./life.js";
import {trips} from "./routes.js";
import {boat,buildBoat,syncBoat,row,afloat,land} from "./skiff.js";
import { stable, horses, ride, nearby, activity } from "./outdoors.js";
import * as T from "./town.js";
import { exteriorLimit, V, solids, bake, acousticSources, sheltered, renderer, degree, targets } from "./render.js";
import { world, connect, publish, request, sendLog, sendBell } from "./network.js";
import {
  actors,
  traveler,
  turn,
  hold,
  prop,
  portion,
  smooth,
} from "./actors.js";
import { audio } from "./audio.js";
import { $, speech, bubbles, held, ui, choose, draw, note } from "./ui.js";
if (!window.BABYLON?.Engine.isSupported()) {
  audio.PaintTownMenu();
  $("warning").textContent =
    "This browser could not start WebGL. Open the game in Safari or another browser with hardware acceleration.";
  $("enter").hidden = true;
  throw new Error("WebGL unavailable");
}
const B = BABYLON,
  canvas = $("view"),
  engine = new B.Engine(canvas, true, {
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
const touchDisplay = matchMedia("(pointer: coarse)").matches;
if (touchDisplay) engine.maxFPS = 60;
let resolution = Math.min(
  devicePixelRatio,
  touchDisplay ? 1.35 : 1.55,
  Math.sqrt((touchDisplay ? 1250000 : 1800000) / (innerWidth * innerHeight)),
);
function resize() {
  engine.setHardwareScalingLevel(1 / resolution);
  engine.resize();
}
resize();
new ResizeObserver(resize).observe(canvas);
const page = document.documentElement;
const modeButton = $("screenMode");
const installed = matchMedia("(display-mode: standalone)");
const iphone = /iPhone|iPod/.test(navigator.userAgent);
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
  $("hud").style.setProperty(
    "--keyboard",
    Math.max(
      0,
      $("hud").clientHeight -
        (window.visualViewport?.height ?? innerHeight) -
        (window.visualViewport?.offsetTop ?? 0),
    ) + "px",
  );
}
window.addEventListener("resize", fitChat);
window.visualViewport?.addEventListener("resize", fitChat);
window.visualViewport?.addEventListener("scroll", fitChat);
fitChat();
audio.PaintTownMenu();
audio.PrepareVillageAudio();
let f,
  pos = V(0, 0, -2.3),
  lookUntil = 0,
  yaw = 0,
  pitch = 4 * degree,
  facing = 0,
  boom = 4.48,
  room = 0,
  seat = null,
  blend = 0,
  startSeat,
  dist = 0;
let passage=null;
const pose = () => ({
  x: passage ? passage.x : boat.mine ? boat.x : pos.x,
  z: passage ? -110 : boat.mine ? boat.z : pos.z,
  stair: stair ? {...stair,y:pos.y} : null,
  yaw: boat.mine ? boat.yaw : facing,
  sleeping: world.state?.sleeping,
  aboard: !!boat.mine, helm: boat.helm, drive: boat.drive, spin: boat.spin,
  item: held(),
  mount: world.state?.mount,
  loft: pos.y>=2 && T.lofts.some(h=>Math.abs(pos.x-h.x)<2.35 && Math.abs(pos.z-h.z)<2.75),
  leading:world.state?.leading,leadPos:activity.leadPos?.(),
  cast: !!f?.casting,
  started: world.state?.started,
  seat: seat?.height || 0,
});
const drops = new Map();
let mounted=null, landing=null, reeling=false;
let sleeping=null;
let listenAfter=0;
function voices(sale=false){
  const now=performance.now();
  if(!sale && now<listenAfter) return;
  listenAfter=now+1300;
  const nearby=folk.filter(w=>!w.asleep && Math.abs(w.f.root.position.y-pos.y)<1.8 &&
    B.Vector3.DistanceSquared(w.f.root.position,pos)<(sale?25:81));
  if(sale){
    const w=nearby.find(w=>w.onSite && [0,2,3,4,17].includes(w.i));
    if(w) audio.murmur(w.i,B.Vector3.Distance(w.f.root.position,pos));
    return;
  }
  for(const w of nearby){
    if(!w.quiet || Math.random()>.19) continue;
    const other=nearby.find(v=>v!==w && v.onSite && !v.moving && v.action!=="At prayer" &&
      B.Vector3.DistanceSquared(v.f.root.position,w.f.root.position)<10.56);
    if(!other) continue;
    audio.murmur(w.i,B.Vector3.Distance(w.f.root.position,pos));
    audio.murmur(other.i,B.Vector3.Distance(other.f.root.position,pos),1.28+Math.random()*.5);
    listenAfter=now+12000+Math.random()*18000;
    break;
  }
}
activity.sale=()=>voices(true);
activity.shore=()=>land(p=>free(p));
function inventory(s) {

  const wasAboard=boat.mine, wasSleeping=sleeping;
  syncBoat(s);
  if(s.ferry?.passenger===s.id && s.ferry.departed+9000>world.now() && !passage){
    passage={x:s.x};seat=null;blend=0;releaseInput();choose(null);
  }
  sleeping=homes.find(h=>h.id===s.sleeping);
  if((wasAboard && !boat.mine) || (wasSleeping && !sleeping)){
    pos=V(s.x,T.floorHeight(s.x,s.z),s.z);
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
  mounted=s.mount;
  if(lostMount && f && !boat.mine && !sleeping)restoreHorseSpace(s);
  for (let o of T.stock) o.mesh.setEnabled(s.stock.includes(o.action.id));
  refreshDrops(s);
  draw();
}
let lastPatch;
function refreshDrops(s){
  lastPatch=pos.clone();
  const visible=s.floor.concat((s.wild||[]).filter(i=>Math.hypot(i.x-pos.x,i.z-pos.z)<18).map(i=>({...i,wild:true,remaining:40000})));
  for (let [id, root] of drops)
    if (!visible.some((i) => i.id === id)) {
      root.dispose();
      drops.delete(id);
    }
  for (let i of visible)
    if (!drops.has(i.id) && !T.InRiver(i)) {
      let p = V(
          i.x,
          T.indoorHeight(i.x,i.z,i.loft?2.2:0) + (i.height ?? (i.sku === "gold" ? 0.025 : 0.087)),
          i.z,
        ),
        o = prop(i, null, p, portion(i, null, world.now()));
      o.metadata = { ...i, floor: true };
      drops.set(i.id, o);
    }
}
const grid = new Map(),
  key = (x, z) => Math.floor(x / 5) + 100 * Math.floor(z / 5);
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
function free(p, walking = false, riding = mounted) {
  if(T.towerBase(p.x,p.z)){
    if(!walking || riding || activity.leading)return false;
    const y=T.towerFloor(p.x,p.z,pos.y);
    if(y===null)return false;
    p.y=y;
  }else p.y = T.indoorHeight(p.x,p.z,walking?pos.y:p.y);
  if(walking && activity.leading){
    const q=horses.find(h=>h.name===activity.leading).root.position;
    if((B.Vector3.DistanceSquared(q,p)<.85 && B.Vector3.DistanceSquared(q,p)<B.Vector3.DistanceSquared(q,pos)) || B.Vector3.DistanceSquared(q,p)>13.5 || T.lofts.some(h=>Math.abs(p.x-h.x)<2.35 && Math.abs(p.z-h.z)<2.75)) return false;
  }
  if (walking && Math.abs(p.y - pos.y) > 0.18) return false;
  return (
    bounds(p) && !T.doorBlocks(p,riding?.5:.257) &&
    !(grid.get(key(p.x, p.z)) || []).some(
      (b) =>
        b.p.y + b.h.y > p.y + 0.24 &&
        b.p.y - b.h.y < p.y + (riding ? 2.72 : 1.68) &&
        hits(p,b,riding ? .5 : .257),
    ) &&
    !horses.some(h=>h.name!==mounted && h.name!==activity.leading &&
      B.Vector3.DistanceSquared(p,h.root.position)<(riding ? 1.25 : .49) &&
      (!walking || B.Vector3.DistanceSquared(p,h.root.position)<=B.Vector3.DistanceSquared(pos,h.root.position))) &&
    !T.people.some((r) => B.Vector3.DistanceSquared(p, r.position) < 0.27) &&
    ![...world.peers.values()].some(
      (q) => q.f && B.Vector3.DistanceSquared(p, q.f.root.position) < 0.27,
    )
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
  seat = null;
  blend = 0;
  draw();
}
ui({
  currentSeat: () => seat,
  stand,
  sit: (a) => {
    if (B.Vector3.Distance(a.position, pos) > 3.6) return note("Move closer");
    if (
      [...world.peers.values()].some(
        (q) =>
          q.f &&
          B.Vector3.DistanceSquared(a.position, q.f.root.position) < 0.25,
      )
    )
      return note("Seat occupied");
    stand();
    startSeat = pos.clone();
    seat = a;
    blend = 0;
  },
});
let fingers = new Map(),
  keys = {},
  stick = V();
onkeydown = (e) => {
  if (e.target.tagName !== "INPUT") {
    keys[e.code] = 1;
    if (e.code === "Escape") choose(null);
  }
};
onkeyup = (e) => delete keys[e.code];
function releaseInput() {
  keys = {};
  fingers.clear();
  resetStick();
}
function resetStick() {
  stick = V();
  $("stick").firstChild.style.transform = "";
  $("stick").hidden = true;
}
for (const event of [
  "blur",
  "pagehide",
  "pageshow",
  "orientationchange",
  "resize",
])
  window.addEventListener(event, releaseInput);
$("bag").addEventListener("pointerdown", releaseInput);
$("screenMode").addEventListener("pointerdown", releaseInput);
document.addEventListener("visibilitychange", releaseInput);
$("message").addEventListener("focus", releaseInput);
canvas.onpointerdown = (e) => {
  if (document.activeElement === $("message")) {
    $("message").blur();
    return;
  }
  if (!$("items").hidden || (landing && mounted)) {
    choose(null);
    return;
  }
  // A fresh primary touch cannot belong to the previous gesture.
  if (e.pointerType === "touch" && e.isPrimary) clearTouches();
  finishPointer(e.pointerId);
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch {
    /* Window listeners also cover browsers without capture. */
  }
  let x = e.clientX,
    y = e.clientY;
  fingers.set(e.pointerId, {
    type: e.pointerType,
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
};
canvas.onpointermove = (e) => {
  let a = fingers.get(e.pointerId);
  if (!a) return;
  let dx = e.clientX - a.x,
    dy = e.clientY - a.y;
  if (Math.hypot(dx, dy) > (e.pointerType === "touch" ? 10 : 6)) a.moved = true;
  if (!a.moved) return;
  if (a.walk) {
    stick = V(dx, 0, -dy).scale(1 / Math.max(46, Math.hypot(dx, dy)));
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
      (stair?-65:-22) * degree,
      Math.min((stair?66:42) * degree, pitch + (e.clientY - a.v) * 0.004),
    );
  }
  a.u = e.clientX;
  a.v = e.clientY;
};
function finishPointer(id, tap = false) {
  const a = fingers.get(id);
  if (!a) return;
  fingers.delete(id);
  if (a.walk) resetStick();
  if (tap && !a.moved) pick(a.x, a.y);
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
// Touch identifiers and pointer IDs are independent in Safari.
for (const event of ["touchend", "touchcancel"])
  window.addEventListener(
    event,
    (e) => {
      if (!e.touches.length) clearTouches();
    },
    { capture: true, passive: true },
  );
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
  facing=Math.atan2(p.x-pos.x,p.z-pos.z);
  activity.stroke=performance.now();
  react(id,event,world.now());
  sendAnimal(id,event);
  audio.animal(a.cat&&event==="pet"?"purr":a.kind,B.Vector3.Distance(pos,p),0,true);
};
function pick(x, y) {
  if(passage || stair)return;
  let best = Infinity,
    action;
  // Use the hull centre for the boarding range, even when tapping the bow.
  const reachBoat = !world.preview && (
    Math.hypot(boat.x-pos.x,boat.z-pos.z)<=4.3 ||
    (!boat.crew.length && Math.abs(pos.z-boat.z)<=5 &&
      Math.hypot(boat.x-pos.x,boat.z-pos.z)<=11 &&
      (T.tarnRadius(pos.x,pos.z)<=1.16 || Math.abs(pos.x-T.RiverCenter(pos.z))<=T.riverWidth(pos.z)+2.8) &&
      !T.crossings.some(b=>Math.abs(pos.z-b.z)<=b.half))
  );
  function test(p, a) {
    let d = B.Vector3.Distance(p, pos);
    if (a.board ? !reachBoat : d > 4.1 || (a.door && pos.y>1.8) || Math.abs(p.y-pos.y)>1.95) return;
    let screen = project(p),
      r = Math.hypot(screen.x - x, screen.y - y);
    if (screen.z <= 0 || screen.z >= 1 || r > (a.sku ? 30 : 44) || r >= best)
      return;
    if (obstructed(pos.add(V(0,1.25,0)), p, a)) return;
    best = r;
    action = a;
  }
  for(const [fire,h] of T.fires.entries())test(h.p,{fire});
  nearby(test);
  for(const a of animals)if(!a.deer&&!a.crow&&a.root.isEnabled())
    test(a.root.position.add(V(0,a.h*a.root.scaling.y,0)),{animal:a.id,kind:a.kind});
  for(const h of homes) if(h.worker){
    const r=h.worker.f.root;
    test(r.position.add(V(0,h.worker.asleep?.85:1.14,0)),r.action);
  }
  test(boat.root.position.add(V(0,.34,0)),{board:true});
  for (let o of targets) if (o.mesh.isEnabled() && !o.action.door) test(o.position, o.action);
  for(const d of T.doors)if(d.id)test(V(d.x,d.y+1,d.z),{door:d.id});
  for (let o of drops.values()) test(o.position, o.metadata);
  let exact = scene.pick(
    x,
    y,
    (mesh) => mesh.isPickable && mesh.isEnabled() && !!mesh.metadata,
  );
  if (
    exact.hit &&
    (exact.pickedMesh.metadata.board ? reachBoat : B.Vector3.Distance(exact.pickedPoint, pos) < 3.8 && Math.abs(exact.pickedPoint.y-pos.y)<1.95) &&
    !obstructed(pos.add(V(0,1.25,0)), exact.pickedPoint, exact.pickedMesh.metadata)
  )
    action = exact.pickedMesh.metadata;
  if(action?.door && pos.y>1.8)return;
  choose(action);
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
  if(!stair?.landing || !T.onLanding(pos.x,pos.z))return;
  if(strike(stair.side))sendBell(stair.side);
};
function walk(dt) {
  let x =
      stick.x +
      (keys.KeyD || keys.ArrowRight || 0) -
      (keys.KeyA || keys.ArrowLeft || 0),
    z =
      stick.z +
      (keys.KeyW || keys.ArrowUp || 0) -
      (keys.KeyS || keys.ArrowDown || 0);
  if (!$("items").hidden || (landing && mounted)) {
    x = z = 0;
  }
  if(boat.mine || sleeping) {
    if(boat.helm) row(x,z,dt);
    T.Animate(f,0);
    f.casting=false;
    return;
  }
  let len = Math.hypot(x, z),
    step = ((mounted ? 5.15 : 2.25) * dt) / Math.max(1, len),
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  if (len > 0.09 && seat) stand();
  if (seat) {
    blend = Math.min(1, blend + dt * 1.9);
    pos = B.Vector3.Lerp(startSeat, seat.position, smooth(blend));
    facing = turn(facing, seat.heading * degree, dt * 10);
    T.PoseSeated(f, seat.height, smooth(blend));
  } else {
    let before = pos;
    if (len > 0.09) {
      if (!keys.moving) choose(null);
      keys.moving = true;
      const dx=(x*c+z*s)*step, dz=(z*c-x*s)*step;
      // Same camera-relative walking and axis sliding everywhere.
      let p=pos.add(V(dx,0,0));
      if(free(p,true))pos=p;
      p=pos.add(V(0,0,dz));
      if(free(p,true))pos=p;
      facing=turn(facing,Math.atan2(dx,dz),dt*13);
      updateTower();
    }
    if (len <= 0.09) keys.moving = false;
    let delta = B.Vector3.Distance(pos, before);
    dist += delta;
    if (dist > 0.78) {
      dist -= 0.78;
      let ground = (grid.get(key(pos.x, pos.z)) || []).findLast(
        (b) => b.p.y + b.h.y <= 0.22 && hits(pos, b, 0),
      );
      if(mounted)audio.cue("hoof");
      else audio.VillageFootstep(
        (pos.y > 0 && pos.x < -20 && pos.x > -22.3 && pos.z < 25) ||
          ground?.name === "Floorboard"
          ? 2
          : !ground || ground.name === "Ground"
            ? 1
            : 0,
      );
    }
    T.Animate(f, Math.min(1, delta / dt / 2.25));
  }
  const state=world.state;
  const target=held()?.sku==="rod" && T.castTarget(pos);
  const near=!!target;
  if (activity.near!==near) {
    activity.near=near;
    draw();
  }
  f.casting=!!state.bite && near && len<=.09 && !seat && !reeling;
  if (state.bite && !f.casting && !reeling && world.online) {
    reeling=true;
    request("uncast").finally(()=>setTimeout(()=>reeling=false,800));
  }
  if(f.casting) facing=Math.atan2(target.x-pos.x,target.z-pos.z);
  facing = Math.atan2(Math.sin(facing), Math.cos(facing));
  f.root.position = pos;
  f.root.rotation.y = facing;
}
function view(dt) {
  if(boat.mine && performance.now()>lookUntil &&
      !Array.from(fingers.values()).some(a=>!a.walk && a.moved) &&
      (Math.abs(boat.spin)>.01 || Math.abs(boat.drive)>.08 ||
       Math.abs(Math.sin((boat.yaw-yaw)/2))<.21)) {
    yaw=turn(yaw,boat.yaw,1-Math.exp(-dt*6));
  }
  let { x, z } = pos,
    inside = !!stair ||
      T.lofts.some(h=>Math.abs(x-h.x)<2.42 && Math.abs(z-h.z)<2.89) ||
      homes.some(h=>Math.abs(x-h.x)<2.42 && Math.abs(z-h.z)<2.89) ||
      (pos.y > 0.2 && x < -20 && x > -22.3 && z >= 10 && z < 25) ||
      (x < -22 && x > -34.6 && z > 72 && z < 94) ||
      [
        [-6.4, 6],
        [6.5, 14],
        [14, 31],
        [-14, -1],
        [56, 77],
        [-32, 112],
      ].some(([a, b]) => Math.abs(x - a) < 2.44 && Math.abs(z - b) < 2.86);
  room +=
    Math.sign(+inside - room) * Math.min(Math.abs(+inside - room), dt * 3.8);
  let r = smooth(room);
  camera.fov = (62 + 6 * r) * degree;
  let pivot = pos.add(V(0, (mounted ? 2.17 : 1.46) - 0.29 * r - 0.36 * blend, 0)),
    back = V(
      -Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      -Math.cos(yaw) * Math.cos(pitch),
    );
  if(sleeping) pivot=pos.add(V(0,.89,0));
  const under=boat.mine && T.crossings.some(b=>Math.abs(b.z-z)<9);
  if(under) {pivot.y=pos.y+1.27;back.y=Math.min(.14,back.y);}
  let desired = sleeping ? 2.35 : boat.mine ? (under?3.7:6.2) : mounted ? 5.85 : seat ? 3.5 - .94 * r : 4.48 - 1.78 * r;
  for (let d = 0.06; d <= desired; d += 0.08) {
    let p = pivot.add(back.scale(d));
    if (p.y < (boat.mine ? T.waterLevel(p.z) : T.floorHeight(p.x, p.z)) + 0.15) {
      desired = Math.max(0, d - 0.12);
      break;
    }
  }
  boom = Math.min(desired, boom + dt * 6);
  const arm=exteriorLimit(pos,back,boom);
  boom=arm;
  const close=1-smooth(Math.min(1,arm/(mounted?3.65:2.68)));
  // Raise the eye as the arm shortens, retaining third person in narrow lanes.
  const target=pivot.add(V(0,-close*(mounted?.69:.49),0));
  // Stay below the next floor when backing up to an indoor wall.
  const house=T.lofts.find(h=>Math.abs(x-h.x)<2.25&&Math.abs(z-h.z)<2.74);
  const ceiling=house?(pos.y<.12?1.96:pos.y+1.98):inside&&!stair?pos.y+2.36:Infinity;
  const lift=Math.min(close*(mounted?3.14:2.17),ceiling-target.y-back.y*arm);
  camera.position=target.add(back.scale(arm)).add(V(0,lift,0));
  const tilt=Math.atan2(back.y*arm+lift,Math.max(.001,Math.cos(pitch)*arm));
  camera.rotation=V(tilt-(1.6*degree*arm)/4.48,yaw,0);
  f.root.setEnabled(true);
  const dry=sheltered(x,pos.y+.5,z);
  const flow=Math.max(0,1-Math.max(0,Math.abs(x-T.RiverCenter(z))-T.riverWidth(z)+1)/7);
  audio.surroundings(pos,dry,flow,acousticSources,
    boat.mine ? Math.abs(boat.drive)/3+Math.abs(boat.spin)*.6 : 0,Math.sin(world.now()*.0037));
  audio.VillageSoundscape(
    Math.abs(x - 6.5) < 2.25 && Math.abs(z - 14) < 2.52
      ? 1
      : T.inChurch(x,z)
        ? 2
        : 0,
    flow,dry,
  );
  for (let [id, b] of bubbles) {
    let root = id === world.state.id ? f.root : world.peers.get(id)?.f?.root;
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
window.addEventListener("item-animation-error", () =>
  note("Item animation paused. Stow the item to reset it."),
);
// Lower only the 3D buffer under sustained load. Keep the interface sharp.
const mobile = matchMedia("(pointer: coarse)").matches,
  ceiling = resolution;
let frameTime = 0,
  count = 0;
function tune() {
  const ms = engine.getDeltaTime();
  if (!mobile || document.hidden || ms <= 0 || ms > 250) return;
  frameTime += ms;
  if (++count < 100) return;
  const average = frameTime / count;
  frameTime = count = 0;
  const next =
    average > 36
      ? Math.max(Math.min(1, ceiling), resolution - 0.15)
      : average < 21
        ? Math.min(ceiling, resolution + 0.1)
        : resolution;
  if (Math.abs(next - resolution) > 0.01) {
    resolution = next;
    resize();
  }
}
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
  if (contextLost || failures >= 3) return;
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
  actors(dt, now);
  T.burnLogs(performance.now());
  T.animateBells(performance.now());
  T.updateDoors(dt,world.state,homes,pos,world.peers);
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
  const reach=(performance.now()-activity.gathered)/750;
  if(reach>=0 && reach<1 && !seat && !mounted){
    const bend=Math.sin(Math.PI*reach);
    f.body.rotation.x+=bend*.74;
    f.body.position.y-=.21*bend;
    f.leftKnee.rotation.x+=bend*.58;
    f.rightKnee.rotation.x+=bend*.58;
  }
  const stroke=(performance.now()-activity.stroke)/950;
  if(stroke>=0&&stroke<1&&!seat&&!mounted&&!keys.moving&&!sleeping&&!boat.mine){
    const reach=Math.sin(stroke*Math.PI);
    f.body.rotation.x+=reach*.79;
    f.body.position.y-=reach*.26;
    f.leftKnee.rotation.x+=reach*.7;
    f.rightKnee.rotation.x+=reach*.7;
    f.leftArm.rotation.x-=reach*(.45+.23*Math.sin(stroke*15));
  }
  hold(f, held(), world.state.started, now, true);
  ride(world.state,world.peers,f,dt,now);
  afloat(dt,now,world.peers,f);
  const passenger=world.peers.get(ferry?.passenger)?.f;
  if(passenger && now<ferry.departed+9000)passenger.root.position=T.punt.position.add(V(0,.04,0));
  if(sleeping) lieDown(f,sleeping,now/1000);
  if(sleeping || boat.mine) {pos=f.root.position;facing=f.root.rotation.y;}
  updateAnimals(now,dt,pos,sendAnimal,yaw,horses);
  view(dt);
  shade((now % 3600000) / 1000, pos,mounted?1.55:sleeping?.62:seat?.8:1.04,dt);
  if(world.state && lastPatch && Math.hypot(pos.x-lastPatch.x,pos.z-lastPatch.z)>2)refreshDrops(world.state);
  publish(performance.now());
  scene.render();
}
async function run() {
  T.town();
  berryPlants(T.floorHeight);
  stable();
  household();
  populate(trips);
  buildBoat();
  bake();
  index();
  populateAnimals();
  $("enter").textContent = "Connecting…";
  try {
    await connect(pose, {
      inventory,
      note,
      speech,
      bell: strike,
      fire:addLog,
      animal:(id,event,p)=>{
        const a=animals[id];
        if(a&&Math.hypot(p.x-a.root.position.x,p.z-a.root.position.z)<7)
          react(id,event,world.now());
      },
      status: (s) => ($("status").textContent = s),
    });
  } catch (e) {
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
      floor: [],
    };
    $("warning").textContent =
      "The shared world is unreachable. You can explore offline without saving, or reload to reconnect.";
    $("status").textContent = "Offline preview";
  }
  let s = world.state;
  f = traveler(s.id);
  pos = V(s.x, s.loft?2.2:0, s.z);
  restoreTower(s);
  restoreHorseSpace(s);
  facing=s.yaw;
  if(!sleeping && !boat.mine) yaw=s.yaw;
  if (!stair && !boat.mine && !sleeping && !free(pos))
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
  if (!stair && !boat.mine && !sleeping && !free(pos)) pos = V(0, 0, -2.3);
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
  };
}
run().catch((e) => {
  console.error(e);
  $("warning").textContent = "Could not open the village. " + e.message;
});
