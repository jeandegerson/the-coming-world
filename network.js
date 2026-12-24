import {makeClient,signPacket,readPacket,verifyPacket,SUPABASE_URL,SUPABASE_KEY} from "./identity.js";
import {physicalFactor,clampNourishment,effortTarget,attackPace} from "./nourishment.js";
import {validOrganPacket,atStation} from "./organ-spec.js";
import {validExchange,validInteraction} from "./dialogue.js";
import {finds} from "./gather.js";
const url = "https://tiohseyhyuvczlslvnzj.supabase.co",
  key = "sb_publishable_Ybi6NO7xNEjeBXRm1L894Q_gcvvclcp";
export const world = {
  state: null,
  offset: 0,
  online: false,
  peers: new Map(), identities:new Map(),
  now: () => Date.now() + world.offset,
};
let effortOwner=null,effortAck=0,effortPending=0,lastEffortCache=0;
const effortKey=()=>effortOwner?"tcw.effort."+effortOwner:null;
function cacheEffort(){
  const key=effortKey();if(!key)return;
  try{
    const target=effortTarget(effortAck,effortPending);
    if(target>effortAck)localStorage.setItem(key,String(target));
    else localStorage.removeItem(key);
  }catch{}
}
function syncEffort(data){
  if(!Number.isSafeInteger(data.effortMilli)||data.effortMilli<0)return;
  if(effortOwner!==data.id){
    effortOwner=data.id;effortAck=data.effortMilli;effortPending=0;
    try{
      const saved=Number(localStorage.getItem(effortKey()));
      if(Number.isSafeInteger(saved)&&saved>effortAck&&saved-effortAck<=100000)effortPending=(saved-effortAck)/1000;
    }catch{}
  }else{
    effortPending=Math.max(0,effortPending-Math.max(0,data.effortMilli-effortAck)/1000);
    effortAck=Math.max(effortAck,data.effortMilli);
  }
  cacheEffort();
}
export function nourishment(){return clampNourishment((world.state?.nourishment??100)-(effortTarget(effortAck,effortPending)-effortAck)/1000)}
export function physical(){return physicalFactor(nourishment(),world.state?.maxLoss??.10)}
export function spendEffort(amount){
  if(!world.online||document.hidden||!Number.isSafeInteger(world.state?.effortMilli)||!Number.isFinite(amount)||amount<=0)return;
  effortPending+=Math.min(amount,nourishment());
  const now=performance.now();
  if(now-lastEffortCache>=1000){lastEffortCache=now;cacheEffort();}
}
function readBlade(move,time){
  if(!["guard","wind","cut","lower","stun"].includes(move?.mode)||
        !Number.isFinite(move.at)||move.at>time+100||
        (["cut","lower"].includes(move.mode)&&!(Number.isFinite(move.power)&&move.power>=0&&move.power<=1))||
        (move.mode==="stun"&&!(Number.isFinite(move.length)&&move.length>0&&move.length<=1500)))return null;
  return {physical:attackPace(move),quick:move.mode==="cut"&&move.quick===true,drive:Number.isFinite(move.drive)?Math.max(-1,Math.min(1,move.drive)):0,mode:move.mode,at:move.at,auto:move.auto===true,
        since:Number.isFinite(move.since)&&move.since<=move.at?move.since:move.at,
        side:[-1,0,1,2,3].includes(move.side)?move.side:0,
        changed:Number.isFinite(move.changed)&&move.changed>=move.at&&move.changed<=time+100?move.changed:move.at,
        hit:move.mode==="stun"&&move.hit===true,power:Number.isFinite(move.power)?Math.min(1,Math.max(0,move.power)):0,length:move.mode==="stun"?move.length:0};
}
function readBind(h,t){
  if(!h||!["hit","partial","block","parry","lock"].includes(h.result)||
    ![h.time,h.force,h.phase,h.at].every(Number.isFinite)||h.time<t-1600||h.time>t+100||
    h.force<0||h.force>1||Math.abs(h.phase)>1)return null;
  return {at:h.at,time:h.time,force:h.force,phase:h.phase,result:h.result,perfect:h.perfect===true,
    side:[-1,0,1,2,3].includes(h.side)?h.side:0};
}
function readMaster(p){
  const m=p.master;
  if(!m||![m.x,m.z,m.yaw].every(Number.isFinite)||Math.abs(m.x-39)>=8.57||
     m.z<=131||m.z>=146.58||(m.z>=139.5&&Math.abs(m.x-39)<=5.55)||
     Math.hypot(m.x-p.x,m.z-p.z)>25||p.aboard||p.mount||p.sleeping||
     (m.active&&p.item?.sku!=="sword"))return null;
  return {x:m.x,z:m.z,yaw:m.yaw,active:m.active===true,blade:readBlade(m.blade,p.t),
    sprint:Number.isFinite(m.sprint)?Math.min(1,Math.max(0,m.sprint)):0,
    wear:Number.isFinite(m.wear)?Math.min(1,Math.max(0,m.wear)):0,
    downAt:Number.isFinite(m.downAt)&&m.downAt>p.t-5400&&m.downAt<=p.t+100?m.downAt:0,
    fallSide:[-1,0,1,2].includes(m.fallSide)?m.fallSide:2,
    dropped:Number.isFinite(m.dropped)&&m.dropped>p.t-6500&&m.dropped<=p.t+100?m.dropped:0,
    bind:readBind(m.bind,p.t),student:readBind(m.student,p.t)};
}
let account=null,sequence=0,signQueue=Promise.resolve(),unknownAfter=0;
const receiveQueues=new Map();
function syncDirectory(rows){
 if(!account||!Array.isArray(rows))return;
 const next=new Map();
 for(const row of rows){
   if(!row?.id||!row?.generation||!row.key)continue;
   const old=world.identities.get(row.id);
   if(old?.generation===row.generation){Object.assign(old,row);next.set(row.id,old);}
   else {const peer=world.peers.get(row.id);if(peer){peer.f?.root.dispose();world.peers.delete(row.id);}next.set(row.id,{...row,seen:new Map()});}
 }
 world.identities=next;
}
function receiveSigned(event,raw,fn){
 const p=readPacket(raw,event,world.now());if(!p||p.id===world.state?.id)return;
 const record=world.identities.get(p.id);
 if(!record||record.generation!==p.generation||record.expires<world.now()){
   if(performance.now()>unknownAfter){unknownAfter=performance.now()+1500;request("read");}return;
 }
 const lane=receiveQueues.get(p.id)??{tail:Promise.resolve(),pending:0};
 if(lane.pending>=12)return;
 lane.pending++;receiveQueues.set(p.id,lane);
 lane.tail=lane.tail.then(async()=>{
   if(record!==world.identities.get(p.id)||record.expires<world.now()||p.seq<=(record.seen.get(event)||0))return;
   if(!await verifyPacket(raw,record))return;
   if(record!==world.identities.get(p.id))return;
   record.seen.set(event,p.seq);
   fn({payload:p.payload});
 }).catch(()=>{}).finally(()=>{lane.pending--;if(!lane.pending)receiveQueues.delete(p.id)});
}
let guest = null,
  db,
  channel,
  pose,
  events,
  lastPose,
  lastSave,
  lastSend = 0,
  queue = Promise.resolve(),
  refreshTimer;
const valid = (p) =>
  p &&
  typeof p.id === "string" &&
  /^[0-9a-f-]{36}$/.test(p.id) &&
  [p.x, p.z, p.yaw, p.t].every(Number.isFinite) &&
  (p.x >= -165 || (p.x>=-1465 && p.z>=-420 && p.z<=500)) &&
  (p.x<=165 || (p.x<=1310&&p.z>=224&&p.z<=996)) &&
  p.z >= -1560 &&
  p.z <= 1610;
export async function connect(current, callbacks,sessionContext=null) {
  account=sessionContext;
  pose = current;
  events = callbacks;
  if(account){db=account.db;guest=null;}
  else {
  db = supabase.createClient(url, key, {
    global: {
      fetch: (input, options) =>
        fetch(input, {
          ...options,
          signal: options?.signal || AbortSignal.timeout(9000),
        }),
    },
    auth: { storageKey: "tcw.session", detectSessionInUrl: false },
    realtime: { params: { eventsPerSecond: 20 } },
  });
  let {
    data: { session },
  } = await db.auth.getSession();
  if (!session) {
    guest = localStorage.getItem("tcw.guest.v1");
    if (!guest) {
      guest = Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) =>
        n.toString(16).padStart(2, "0"),
      ).join("");
      localStorage.setItem("tcw.guest.v1", guest);
    }
  }
  }
  await rpc("read");
  await db.realtime.setAuth();
  channel = db.channel(account?"tcw:inhabitants:v2":"tcw:village", {
    config: {
      private: false,
      broadcast: { ack: true },
      presence: { key: world.state.id },
    },
  });
  const wire={
    on(kind,filter,fn){channel.on(kind,filter,account&&kind==="broadcast"?({payload})=>receiveSigned(filter.event,payload,fn):fn);return this;},
    subscribe(fn){return channel.subscribe(fn);}
  };
  wire
    .on("broadcast", { event: "move" }, ({ payload: p }) => {
      if (
        !valid(p) ||
        p.id === world.state.id ||
        Math.abs(world.now() - p.t) > 8000
      )
        return;
      let peer = world.peers.get(p.id);
      if (!peer) {
        if (world.peers.size >= 48) return;
        peer = { samples: [],identity:world.identities.get(p.id) };
        world.peers.set(p.id, peer);
      }
      const previous=peer.samples.at(-1);
      if(previous?.t>=p.t)return;
      if(previous && (p.t-previous.t>3200 || Math.hypot(p.x-previous.x,p.z-previous.z)>4)){
        peer.samples.length=0;
        peer.rejoined=true;
      }
      if (!Object.hasOwn(finds,p.item?.sku) && !["flint","cookedMeat","cookedFish","egg","mint","sage","stew","liqueur","pie","meat","sword","axe","map", "log", "rod", "fish", "gold", "ale", "bread", "apples", "cheese"].includes(p.item?.sku))
        p.item = null;
      const work=p.millWork;
      p.millWork=work&&["mill_load","mill_start","mill_stop","mill_collect","mill_return","mix_dough","bake_bread"].includes(work.op)&&
        Number.isFinite(work.start)&&work.start<=p.t+100&&work.start>=p.t-3200&&[650,1150,1550,2800].includes(work.duration)?work:null;
      p.fishYaw=p.item?.sku==="rod"&&p.aboard&&Number.isFinite(p.fishYaw)?Math.atan2(Math.sin(p.fishYaw),Math.cos(p.fishYaw)):null;
      p.fishBite=p.cast&&p.item?.sku==="rod"&&Number.isFinite(p.fishBite)&&p.fishBite<=p.t+500&&p.fishBite>=p.t-11000?p.fishBite:null;
      const fr=p.fishResult;
      p.fishResult=p.item?.sku==="rod"&&Number.isFinite(fr?.at)&&fr.at<=p.t+500&&fr.at>=p.t-3000?{at:fr.at,caught:fr.caught===true}:null;
      p.chopPace=attackPace({physical:p.chopPace});
      p.water=p.water===true&&!p.mount&&!p.aboard&&!p.sleeping&&!p.seat;
      p.downAt=Number.isFinite(p.downAt)&&p.downAt<=p.t+100&&p.downAt>p.t-5400?p.downAt:0;
      p.engaged=p.engaged===true&&p.item?.sku==="sword";
      p.wear=Number.isFinite(p.wear)?Math.min(1,Math.max(0,p.wear)):0;
      p.fallSide=[-1,0,1,2].includes(p.fallSide)?p.fallSide:2;
      p.support=Number.isFinite(p.support)?Math.min(.74,Math.max(0,p.support)):0;
      const j=p.jump;
      if(!Number.isFinite(j?.start)||j.start>p.t+100||p.mount||p.aboard||p.seat||p.sleeping||
         j.release!=null&&(!Number.isFinite(j.release)||j.release<j.start||j.release>p.t+100||
         !Number.isFinite(j.peak)||j.peak<.08||j.peak>.741))p.jump=null;
      if(p.jump)p.jump.run=Number.isFinite(j.run)?Math.max(0,Math.min(1,j.run)):0;
      p.blade=p.item?.sku==="sword"?readBlade(p.blade,p.t):null;
      p.master=readMaster(p);
      p.seat = [0.12,0.43, 0.46, 0.48, 0.49, 0.54].includes(p.seat) ? p.seat : 0;
      if(!Number.isFinite(p.drive) || Math.abs(p.drive)>5) p.drive=0;
      if(!Number.isFinite(p.spin) || Math.abs(p.spin)>2) p.spin=0;
      peer.samples.push(p);
      if (peer.samples.length > 32) peer.samples.shift();
      peer.last = performance.now();
    })
    .on("broadcast",{event:"animal"},({payload:p})=>{
      const peer=world.peers.get(p?.id),sample=peer?.samples.at(-1);
      if(sample && performance.now()-peer.last<5000 && Number.isInteger(p.animal))
        events.animal?.(p.animal,p.action,sample);
    })
    .on("broadcast",{event:"log"},({payload:p})=>{
      const peer=world.peers.get(p?.id),last=peer?.samples.at(-1);
      if(last?.item?.sku==="log" && performance.now()-peer.last<4000 && Number.isInteger(p.fire)){
        events.fire(p.fire,last);
        last.item=null;
      }
    })
    .on("broadcast",{event:"bell"},({payload:p})=>{
      const peer=world.peers.get(p?.id),last=peer?.samples.at(-1);
      if(last&&p.side===2&&performance.now()-peer.last<4000&&Math.abs(last.x-107)<1.1&&Math.abs(last.z-618)<1.1){events.bell(2);return;}
      if(!last || ![-1,1].includes(p.side) || performance.now()-peer.last>4000 ||
         !(last.stair?.y>=11.8 && last.stair.y<=11.85) ||
         !(last.x*p.side>=4.29 && last.x*p.side<=5.09 && last.z>=70.35 && last.z<=71.56))return;
      events.bell(p.side);
    })
    .on("broadcast",{event:"lesson"},({payload:p})=>{
      const peer=world.peers.get(p?.id),a=peer?.samples.at(-1);
      if(!a||a.item?.sku!=="sword"||performance.now()-peer.last>4000||
         typeof p.key!=="string"||p.key.length>24||!Number.isFinite(p.x)||!Number.isFinite(p.z)||
         Math.hypot(a.x-p.x,a.z-p.z)>9||performance.now()<(peer.lessonAfter||0))return;
      const viewer=pose();
      if(Math.hypot(viewer.x-p.x,viewer.z-p.z)>9)return;
      peer.lessonAfter=performance.now()+1200;
      events.lesson?.(p.key,p.x,p.z);
    })
    .on("broadcast",{event:"npc-talk"},({payload:e})=>{
      if(!validExchange(e,world.now())||e.id===world.state.id)return;
      const peer=world.peers.get(e.id),a=peer?.samples.at(-1);
      if(!a||performance.now()-peer.last>4000||a.sleeping||a.mount||a.aboard||
          Math.hypot(a.x-e.tx,a.z-e.tz)>1.2||Math.abs(a.t-e.at)>3000)return;
      events.dialogue?.(e,a);
    })
    .on("broadcast",{event:"npc-service"},({payload:e})=>{
      if(!validInteraction(e,world.now())||e.id===world.state.id)return;
      if(e.end){events.npcService?.(e,null);return;}
      const peer=world.peers.get(e.id),a=peer?.samples.at(-1);
      if(!a||performance.now()-peer.last>4000||a.sleeping||a.mount||a.aboard||
          Math.hypot(a.x-e.tx,a.z-e.tz)>1.2||Math.abs(a.t-e.at)>3000)return;
      events.npcService?.(e,a);
    })
    .on("broadcast", { event: "say" }, ({ payload: p }) => {
      let peer = world.peers.get(p?.id),
        a = peer?.samples.at(-1),
        b = pose();
      if (
        a &&
        typeof p.text === "string" &&
        Math.hypot(a.x - b.x, a.z - b.z,(a.stair?.y||0)-(b.stair?.y||0)) <= 9 &&
        (!peer.spoke || performance.now() - peer.spoke > 1200)
      ) {
        peer.spoke = performance.now();
        events.speech(p.id, p.text.slice(0, 160),Math.hypot(a.x-b.x,a.z-b.z,(a.stair?.y||0)-(b.stair?.y||0)));
      }
    })
    .on("broadcast",{event:"organ"},({payload:p})=>{
      if(!validOrganPacket(p,world.now())||p.id===world.state.id)return;
      const peer=world.peers.get(p.id),a=peer?.samples.at(-1);
      if(!a||performance.now()-peer.last>4500||!atStation(a,p.role)||a.mount||a.aboard||a.sleeping)return;
      events.organ?.(p);
    })
    .on("broadcast", { event: "changed" }, () => {
      if (!refreshTimer)
        refreshTimer = setTimeout(() => {
          refreshTimer = null;
          request("read");
        }, 300);
    })
    .on("presence", { event: "join" }, () => {
      lastSend = 0;
    })
    .subscribe((status) => {
      world.online = status === "SUBSCRIBED";
      events.status(world.online ? "" : "Reconnecting…");
      if (world.online) {
        lastPose=null;
        channel.track({ id: world.state.id });
        request("read");
        lastSend = 0;
      }
    });
  setInterval(() => {
    if (world.online && !document.hidden) request("read");
  }, account?12000:30000);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {cacheEffort();checkpoint();}
    else {lastPose=null;lastSend=0;request("read");}
  });
  window.addEventListener("online", () => request("read"));
  window.addEventListener("pagehide",()=>{
    cacheEffort();
    if(account&&account.accessToken&&world.state){
      const p=pose(),target=p.leadPos?JSON.stringify(p.leadPos):p.loft?"loft":"";
      const packet={proof:account.proof,px:p.x,pz:p.z,heading:p.yaw,target};
      fetch(SUPABASE_URL+"/rest/v1/rpc/tcw_depart",{method:"POST",keepalive:true,headers:{apikey:SUPABASE_KEY,Authorization:"Bearer "+account.accessToken,"Content-Type":"application/json"},body:JSON.stringify(packet)}).catch(()=>{});
    }
  });
}
function send(event,payload){
 if(!world.online)return Promise.resolve("error");
 if(!account)return Promise.resolve(channel.send({type:"broadcast",event,payload})).catch(()=>"error");
 const n=++sequence,now=world.now();
 const signed=signQueue.then(()=>signPacket(account,event,payload,now,n));
 signQueue=signed.then(()=>{},()=>{});
 return signed.then(packet=>world.online?channel.send({type:"broadcast",event,payload:packet},{timeout:4500}):"error").catch(()=>"error");
}
export async function organLease(operation,station="play"){
 if(!world.online||!account)throw Error("Sign in to play the shared organ");
 const {data,error}=await db.rpc("tcw_organ",{proof:account.proof,operation,station});
 if(error)throw error;return data;
}
export function sendOrgan(p){if(world.online&&account)return send("organ",p);}
export async function logout(){
 if(!account)return;
 await request("save");world.online=false;
 await db.rpc("tcw_leave",{proof:account.proof}).catch(()=>{});
 await db.auth.signOut({scope:"local"});
}
export function sendLog(fire,log){
  if(!world.online || log?.sku!=="log")return;
  const id=world.state.id;
  send("move",{...pose(),item:log,id,t:world.now()});
  send("log",{id,fire});
}
export function sendAnimal(animal,action){
  if(world.preview)return;
  const id=world.state.id;
  send("move",{...pose(),id,t:world.now()});
  send("animal",{id,animal,action});
}
export function sendBell(side){
  if(!world.online)return;
  const id=world.state.id;
  send("move",{...pose(),id,t:world.now()});
  send("bell",{id,side});
}
export function sendLesson(key,point){
  if(!world.online)return;
  const id=world.state.id;
  send("move",{...pose(),id,t:world.now()});
  send("lesson",{id,key,x:point.x,z:point.z});
}
export async function sendDialogue(e) {
  if(!world.online)return false;
  send("move",{...pose(),id:world.state.id,t:world.now()});
  const result=await send("npc-talk",e);
  return result==="ok";
}
export function sendNpcService(e){
  if(!world.online)return Promise.resolve("error");
  if(!e.end)send("move",{...pose(),id:world.state.id,t:world.now()});
  return send("npc-service",e);
}
export async function say(text) {
  if (!world.online) return false;
  // Establish proximity for listeners even when both players are at rest.
  const id = world.state.id;
  send("move", { ...pose(), t: world.now(), id });
  const result=await send("say",{id,text});
  if (result !== "ok") return false;
  events.speech(world.state.id, text);
  return true;
}
async function rpc(op, target = "", retried=false, checkpointTarget=effortTarget(effortAck,effortPending)) {
  const a = pose(),
    before = Date.now();
  let wireTarget=(op==="save" || op==="release") && a.leadPos ? JSON.stringify(a.leadPos) :
        op==="save" && a.loft ? "loft" : op==="drop" && a.loft ? "loft:"+target : target;
  if(effortOwner&&checkpointTarget>effortAck){
    wireTarget="!n:"+checkpointTarget+":"+wireTarget;
    cacheEffort();
  }
  let { data, error } = await db
    .rpc(account?"tcw_session_play":"tcw_play", {
      op,
      target:wireTarget,
      px: a.x,
      pz: a.z,
      heading: a.yaw,
      revision: world.state?.rev ?? null,
      ...(account?{proof:account.proof}:{guest}),
    })
    .abortSignal(AbortSignal.timeout(8500));
  if (error) throw error;
  syncEffort(data);
  if(account){if(data.generation!==account.generation)throw Error("Character session ended. Return to the menu");syncDirectory(data.directory);}
  if (Date.now() - before < 3000)
    world.offset = data.now - (Date.now() + before) / 2;
  if (op==="save") lastSave=a;
  if(op==="save"){
    try{
      const key="tcw.stair."+data.id;
      if(a.stair)localStorage.setItem(key,JSON.stringify({...a.stair,x:a.x,z:a.z}));
      else localStorage.removeItem(key);
    }catch{}
  }
  // A fast realtime cut can arrive before its database registration.
  // One retry is safe because the server consumes the swing atomically.
  if(!retried&&op==="contact"&&!data.accepted&&data.hand===target.split(":")[2]&&
     world.now()-Number(target.split(":")[0])<1100){
    await new Promise(resolve=>setTimeout(resolve,220));
    world.state=data;
    return rpc("contact",target,true,checkpointTarget);
  }
  world.state = data;
  events.inventory(data);
  if(data.nourished>=.5)events.nourished?.(data.nourishment);
  if (op !== "read" && op !== "save") {
    lastSend = 0;
    if ((op==="contact"&&data.accepted)||["inn_rent","inn_checkout","inn_claim","house_buy","locksmith_buy","key_duplicate","lock_replace","lock_open","lock_close","lock_lock","lock_unlock","ring_attach","ring_remove","chest_deposit","chest_withdraw","crop_sow","crop_harvest","mill_load","mill_start","mill_stop","mill_collect","mill_return","mix_dough","bake_bread","shear_begin","shear_finish","shear_cancel","build","ignite","fuel","douse","clearcamp","restorecamp","cook","scavenge","cross","summon","open","close","board","leave","sitboat","standboat","sleep","wake","mount","lead","release","dismount","drop","trade","store","take","chop", "buy", "pickup"].includes(op)) send("changed", {});
  }
}
// Keep one unsent checkpoint and one pending refresh. Always capture the
// latest pose when execution starts. Never merge inventory or trade actions.
const pending=new Map();
export function request(op, target) {
  if (world.preview) {
    events.note("Offline preview · trading needs a connection");
    return Promise.resolve();
  }
  const merge=op==="save" || op==="read";
  if(merge && pending.get(op)===queue)return queue;
  const checkpointTarget=effortTarget(effortAck,effortPending);
  queue = queue
    .then(async () => {
      if(merge && pending.get(op)===result)pending.delete(op);
      await rpc(op,target,false,checkpointTarget);
      return true;
    })
    .catch(async (e) => {
      if(account&&/Character session ended|Sign in with a verified email/i.test(e.message)){world.online=false;events.sessionLost?.();return false;}
      if(!/Hold a log first|Hold suitable food first|Equip a fishing rod/i.test(e.message))
        events.note(e.message?.slice(0, 72) || "Connection interrupted");
      if (op !== "read") await rpc("read").catch(() => {});
    });
  const result=queue;
  if(merge)pending.set(op,result);
  return result;
}
function checkpoint() {
  let p = pose();
  if (
    effortTarget(effortAck,effortPending)>effortAck || p.aboard || p.sleeping || p.leading || p.mount || !lastSave || p.loft !== lastSave.loft ||
    Math.hypot(p.x - lastSave.x, p.z - lastSave.z) > 0.05 ||
    Math.abs(p.yaw - lastSave.yaw) > 0.05
  )
    request("save");
}
let saved = 0,
  atRest = 0;
export function publish(t) {
  if (!world.online) return;
  let p = pose(),
    moving =
      !lastPose ||
      Math.hypot(p.x - lastPose.x, p.z - lastPose.z) > 0.002 ||
      !!p.master || !!lastPose.master || p.millWork!==lastPose.millWork || p.engaged!==lastPose.engaged || p.wear!==lastPose.wear || p.support!==lastPose.support || p.jump!==lastPose.jump || p.downAt!==lastPose.downAt || p.blade!==lastPose.blade || p.chopping!==lastPose.chopping || p.chopPace!==lastPose.chopPace || p.reading!==lastPose.reading || p.started!==lastPose.started || p.item?.id!==lastPose.item?.id || p.item?.sku!==lastPose.item?.sku || p.yaw !== lastPose.yaw ||
      p.fishYaw!==lastPose.fishYaw || p.fishBite!==lastPose.fishBite || p.fishResult!==lastPose.fishResult || p.water!==lastPose.water || p.aboard!==lastPose.aboard || p.sleeping!==lastPose.sleeping || p.seat !== lastPose.seat || p.cast !== lastPose.cast || p.mount !== lastPose.mount || p.leading !== lastPose.leading || p.loft !== lastPose.loft;
  if (
    t - lastSend >
    (moving ? 82 : atRest && t - atRest < -1050 ? 100 : 1500)
  ) {
    send("move", { ...p, t: world.now(), id: world.state.id });
    lastPose = p;
    lastSend = t;
    if (moving) atRest = t + 1250;
  }
  if (t - saved > ((p.helm || p.leading || p.mount) && moving ? 2500 : p.aboard ? 9000 : 10000) || (atRest && t > atRest)) {
    checkpoint();
    saved = t;
    atRest = 0;
  }
}
export function interpolate(samples, now) {
  const t = now - 180;
  while (samples.length > 2 && samples[1].t <= t) samples.shift();
  const a = samples[0],
    b = samples[1] || a,
    dt = Math.max(1, b.t - a.t);
  let f = Math.min(1 + Math.min(110 / dt, 1), Math.max(0, (t - a.t) / dt));
  if (dt > 450 || b.seat || a.seat || b.mount!==a.mount || b.aboard!==a.aboard) f = Math.min(1, f);
  // The first move after an idle heartbeat must not crawl over the idle interval.
  if(dt>450)f=Math.min(1,Math.max(0,1+(t-b.t)/120));
  const d = b.yaw - a.yaw;
  // Use the same interpolation window for both ends of an exchange.
  let master=b.master;
  if(a.master&&master&&dt<=450){
    const u=a.master,angle=master.yaw-u.yaw;
    master={...master,x:u.x+(master.x-u.x)*f,z:u.z+(master.z-u.z)*f,
      yaw:u.yaw+Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,f)};
  }
  return {
    ...b,master,
    stairY: b.stair && Number.isFinite(b.stair.y) ?
      Math.min(11.84,Math.max(0,Number.isFinite(a.stair?.y)?
        a.stair.y+(b.stair.y-a.stair.y)*Math.min(1,f):b.stair.y)):0,
    x: a.x + (b.x - a.x) * f,
    z: a.z + (b.z - a.z) * f,
    yaw: a.yaw + Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, f),
  };
}
