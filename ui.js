import {propertyByHome} from "./housing-spec.js";
import {CROP_KINDS,cropStage,cropLabel} from "./crops.js";
import {millSnapshot,MILL_DEFAULT,ovenSlot} from "./mill.js";
import {specialName} from "./dialogue-lines.js";
import {portraits} from "./portraits.js";
import {finds} from "./gather.js";
import {audio} from "./audio.js";
import {homes} from "./life.js";
import {boat} from "./skiff.js";
import { activity, fishingPhase, fishResultDuration } from "./outdoors.js";
import { world, request, say } from "./network.js";
import { portion } from "./actors.js";
export const $ = (id) => document.getElementById(id);
const shops={
  20:"Monastery garden",21:"Monastery kitchen",
  0:"Innkeeper",1:"Scribe",2:"Baker",8:"Miller",
  3:"Fruit seller",4:"Cheesemonger",17:"Fisherman",
  38:"Baker",39:"Cheesemonger",40:"Smith",
  42:"Innkeeper",60:"Blacksmith"
};
activity.canTrade=id=>!!shops[id];
let trading=null,housingPanel=null;
const singletonHousing=sku=>["houseKey","keyRing","smallChest","largeChest"].includes(sku);
const chestSku=sku=>["smallChest","largeChest"].includes(sku);
const housingLock=(s,id)=>s.housing?.locks?.[id];
const housingChest=(s,id)=>s.housing?.chests?.[id];
const housingKey=(s,id)=>s.housing?.keys?.[id];
const housingRing=(s,id)=>s.housing?.rings?.[id]||[];
const smithIds=[60];
const housingServices={smallChest:["Small lockable chest",40],largeChest:["Large lockable chest",80],keyRing:["Key ring",5]};
function housingName(i,s=world.state){
  if(i?.sku==="houseKey"){const k=housingKey(s,i.id);return (k?.valid===false?"Old ":"")+(k?.name||i.name||"Iron key");}
  if(i?.sku==="keyRing")return "Key ring";
  if(chestSku(i?.sku))return housingLock(s,i.id)?.name||housingServices[i.sku][0];
  return null;
}

function icon(k,f=1){
  if(k==="bag")return '<svg viewBox="0 0 64 64" aria-hidden="true">'+'<path fill="#88512b" d="M23 19 16 7Q30 1 47 7L40 19Q71 54 38 58H23Q-5 52 23 19"/><path fill="#be8549" d="M24 21Q-2 55 31 54L35 22Z"/><path stroke="#edb967" stroke-width="4" d="M19 17H44"/><circle cx="32" cy="39" r="9" fill="#80522a" stroke="#dfac57"/><path fill="#ebbf74" d="M32 32 36 39 32 46 28 39Z"/>'+ '</svg>';
  return '<span class="portrait" aria-hidden="true"><img alt="" src="'+portraits[k]+'">'+
    (f<1?'<i style="width:'+Math.round(f*100)+'%"></i>':'')+'</span>';
}
let timer,
  choice,
  busy = false,
  lastChat = 0,
  lastBar,
  lastBag;
export function note(s, duration=2800) {
  $("note").textContent = s;
  clearTimeout(timer);
  timer = setTimeout(() => ($("note").textContent = ""), duration);
}
export function held() {
  let s = world.state;
  const i=s?.bag.find((i) => i.id === s.hand);
  return i?.sku==="keyRing"?{...i,keyCount:housingRing(s,i.id).length}:i;
}
function itemName(i) {
  const k=i.sku;
  if(singletonHousing(k))return housingName(i);
  return { ...Object.fromEntries(Object.entries(finds).map(([key,v])=>[key,v[0]])),cookedFish:"Cooked fish",cookedMeat:"Cooked meat",flint:"Flint and steel",egg:"Raw egg",mint:"Mint",sage:"Sage",stew:"Garden stew",liqueur:"Herbal liqueur",pie:"Meat pie",meat:"Raw meat",sword:"Sword",axe:"Axe",map:"World map",rod:"Fishing rod", fish:"River trout", ale: "Ale",
        apples: "Apple",
        bread: "Bread",
        gold: "Gold × " + i.count,
        cheese: "Cheese", }[k] || k;
}
function label(i) {
  let s = world.state,
    f = portion(i, s.hand === i.id ? s.started : null, world.now()),
    k = i.sku;
  if(k==="gold"&&(i.floor||i.count==null))return "Gold";
  return f === 1
    ? itemName(i)
    : (f >= 0.38 && f <= 0.62
        ? (k === "ale"||k==="liqueur")
          ? "Half-full "
          : "Half-eaten "
        : (k === "ale"||k==="liqueur")
          ? "Partly drunk "
          : "Partly eaten ") + (k==="cookedFish"?"cooked fish":k==="cookedMeat"?"cooked meat":k==="liqueur"?"herbal liqueur":k==="stew"?"garden stew":k==="pie"?"meat pie":finds[k]?.[0] || k);
}
// A heading belongs to exactly one set of controls; unrelated held-item
// and world actions must never share a label.
function actionRow(panel, title, render) {
  const row=document.createElement("div");
  row.className="actionRow";
  if(title){row.setAttribute("role","group");row.setAttribute("aria-label",title);}
  render(row);
  if(!row.children.length)return;
  const controls=Array.from(row.children);
  row.replaceChildren();
  if(title){
    part(row,"span","actionSubject",title+":");
  }
  for(const control of controls)row.append(control);
  panel.append(row);
}
function itemSubject(i) {
  return i.sku==="map"?"Map":i.sku==="gold"?"Gold":itemName(i);
}
function targetSubject(a) {
  if(!a)return "";
  if(a.person!=null){
    const name=homes[a.person]?.worker?.name??homes[a.person]?.owner?.name;
    return name||specialName(a.person)||shops[a.person]||"Person";
  }
  if(a.crop!=null)return cropLabel(a.kind)+" bed";
  if(a.organ)return a.organ==="play"?"Organ":"Bellows";
  if(a.mill)return ({hopper:"Hopper",lever:"Mill",sack:"Flour sack",oven:"Oven",dough:"Kneading table"})[a.mill];
  if(a.horse)return a.horse;
  if(a.tree)return a.treeLabel||"Tree";
  if(a.animal!=null)return ({hen:"Hen",cat:"Cat",dog:"Dog",cow:"Cow",sheep:"Sheep",goat:"Goat"})[a.kind]||a.kind?.replace(/^./,c=>c.toUpperCase())||"Animal";
  if(a.ring)return "Bell";
  if(a.build||a.camp!=null)return "Campfire";
  if(a.ovenBread)return "Oven";
  if(a.fire!=null)return "Hearth";
  if(a.ferry)return "Ferry";
  if(a.door)return housingLock(world.state,a.door)?.name||"Door";
  if(a.housingChest)return housingLock(world.state,a.housingChest)?.name||housingName(a)||"Chest";
  if(a.board)return "Boat";
  if(a.bed!=null)return "Bed";
  if(a.chest!=null||a.coffer)return "Chest";
  if(a.practice)return "Sword master";
  if(a.house!=null)return propertyByHome(a.house)?.name||"House";
  if(a.sku)return itemSubject(a);
  return "Seat";
}
function fishingActions(row,s,i){
  const phase=fishingPhase(s.bite,world.now());
  if(activity.fishResult&&world.now()-activity.fishResult.at<fishResultDuration){
    part(row,"small","",activity.fishResult.caught?"Landed trout…":"Fish escaped…");
    return;
  }
  if(phase==="bite"){
    const b=button(row,"Pull line",()=>act("fish","pull"));
    b.style.borderColor="#e6bb74";b.style.color="#ffe2a3";
  }else if(phase==="waiting")part(row,"small","","Waiting for a bite…");
  if(s.bite)button(row,"Stop fishing",()=>act("uncast"));
  else if(!s.mount&&activity.near&&!currentSeat())button(row,"Fish",()=>act("cast"));
  button(row,"Stow",()=>act("stow",i.id));
  if(!boat.mine&&!s.bite)button(row,"Drop",()=>transfer("drop",i));
}
function button(parent, text, click) {
  let b = document.createElement("button");
  b.textContent = text;
  b.onclick = click;
  parent.append(b);
  return b;
}
async function act(op, id) {
  if (busy) return;
  if(activity.swimming&&!(op==="pickup"&&choice?.waterDrop&&choice.id===String(id).split("|").at(-1))&&!["stow","stop","read"].includes(op))return note("Swim to shore first");

  if(op==="fish"&&fishingPhase(world.state.bite,world.now())!=="bite")return;
  if(op==="cast"&&!activity.beginCast?.())return note("Aim toward reachable water");
  trading=null;housingPanel=null;
  busy = true;
  choice = null;
  $("items").hidden = true;
  $("bag").setAttribute("aria-expanded", "false");
  lastBar = null;
  $("actions").replaceChildren();
  $("actions").textContent = "Updating…";
  try {
    const old=world.state;
    const ok=await (op==="pickup"&&chestSku(old.floor?.find(i=>i.id===id)?.sku)?(await request("save"))&&request(op,id):op.startsWith("crop_")?activity.cropAction(op,id):op.startsWith("mill_")||["mix_dough","bake_bread"].includes(op)?activity.millAction(op,id):request(op,id));
    const s=world.state;
    if(ok && (op==="read" ? !!s.chest :
      op==="open" || op==="close" ? !!s.doors?.[id]!==!!old.doors?.[id] :
      op==="fish" ? false :
      s.rev>old.rev || ["board","leave","standboat","sitboat","cross"].includes(op)))audio.cue(op);
    if(ok&&op==="crop_sow")note("Seed sown");
    if(ok&&op==="crop_harvest")note("Vegetable and seeds added to your bag");
    if(ok&&op==="mill_load")note("Wheat poured into the hopper");
    if(ok&&op==="mill_start")note("The stones begin to turn");
    if(ok&&op==="mill_stop")note("The stones stop");
    if(ok&&op==="mill_collect")note("Flour added to your bag");
    if(ok&&op==="mill_return")note("Wheat returned to your bag");
    if(ok&&op==="mix_dough")note("Flour and water kneaded into dough");
    if(ok&&op==="bake_bread")note("Bread is baking");
    if(ok&&op==="cook")note("Cooking · 10 seconds");
    if(ok&&op==="restorecamp")note("Stone ring repaired");
    if(ok&&op==="clearcamp"){
      const recovered=s.bag.filter(i=>i.sku==="stone").length-old.bag.filter(i=>i.sku==="stone").length;
      if(recovered>0){note(recovered+(recovered===1?" stone":" stones")+" returned to your bag");activity.gathered=performance.now();}
    }
    if(ok&&op==="store")note("Log stored in chest");
    if(ok&&op==="take")note("Carrying a log");
    if(op==="pickup" && id.startsWith("wild:") && s.hand!==old.hand)activity.gathered=performance.now();
    if((op==="buy" || op==="map" || op==="rod") && s.rev!==old.rev && s.rev>old.rev) activity.sale?.();

    if(op==="read" && s.chest) {
      const goods=Object.values(s.chest.goods);
      note(goods.length ? goods.join(" · ") : "Empty chest");
    }
    if(op==="map" && s.bag.length>old.bag.length) note("World map added to your bag");
    if(op==="rod" && s.bag.length>old.bag.length) note("Fishing rod added to your bag");
    if(ok&&op==="fish"&&!s.bite){
      const caught=s.bag.filter(i=>i.sku==="fish").length>old.bag.filter(i=>i.sku==="fish").length;
      activity.fishResult={at:world.now(),caught};
      audio.cue("splash",caught?.8:.5);
      note(caught?"River trout caught and stored":"The fish got away");
    }
    if(ok&&op==="uncast"&&id==="expired"&&old.bite&&!s.bite){
      activity.fishResult={at:world.now(),caught:false};
      note("The fish got away");
    }
    if(op==="dismount") activity.stepDown(!s.mount);
  } finally {
    busy = false;
    draw();
  }
}
let sit, stand, currentSeat;
export function activeNpcInteraction(){
  if($("items").hidden)return null;
  return trading??(housingPanel?.type==="properties"||housingPanel?.type==="smith"||housingPanel?.type==="inn"?housingPanel.person:null);
}
export function selectedTarget(){
  return busy||activity.down||!$("items").hidden||document.activeElement===$("message")?null:choice;
}
export function focusAction(a){
  if(busy || !$("items").hidden || trading!=null||housingPanel)return;
  if(!a&&!choice)return;
  choice=a;
  draw();
}
export function choose(a) {
  choosingAmount=false;
  trading=null;housingPanel=null;
  choice = a;
  $("items").hidden = true;
  $("bag").setAttribute("aria-expanded", "false");
  draw();
}
export function draw() {
  let s = world.state;
  if (!s || busy) return;
  if(activity.down){lastBar=null;$("actions").replaceChildren();return}
  let bar = $("actions"),
    i = held(),
    a = choice;

  if (
    a?.sku &&
    !(s[a.wild?"wild":a.floor ? "floor" : "stock"]||[]).some((v) => (v.id || v) === a.id)
  )
    a = choice = null;
  // A save or realtime refresh may arrive between touch-down and click.
  // Keep the original buttons alive until their actions actually change.
  if(trading!=null&&!$("items").hidden&&activity.atShop?.(trading)===false){trading=null;choice=null;$("items").hidden=true;$("bag").setAttribute("aria-expanded","false");lastBag=null;}
  if(housingPanel&&!$("items").hidden&&!housingPanelReachable(housingPanel,s)){
    housingPanel=null;choice=null;$("items").hidden=true;$("bag").setAttribute("aria-expanded","false");lastBag=null;
  }
  if (!$("items").hidden) bag();
  if(activity.swimming){
    const key=JSON.stringify(["swimming",a?.waterDrop?a:null]);
    if(lastBar===key)return;
    lastBar=key;bar.replaceChildren();
    if(a?.waterDrop)actionRow(bar,itemSubject(a),row=>button(row,"Pick up "+label(a),()=>transfer("pickup",a)));
    return;
  }
  if(i?.sku==="rod"&&(s.bite||activity.fishResult&&world.now()-activity.fishResult.at<fishResultDuration))a=choice=null;
  const millRules=a?.mill?(s.millRules||MILL_DEFAULT):null,mill=a?.mill?millSnapshot(s.mill,world.now(),millRules):null;
  const crop=a?.crop!=null?s.crops?.find(c=>c.id===a.crop):null,cropStatus=crop?cropStage(crop,world.now()):null,cropSeeds=crop?s.bag.filter(i=>i.sku===CROP_KINDS[crop.kind]?.seed).length:0;
  const ovenItems=(s.floor||[]).filter(ovenSlot),ovenKey=ovenItems.map(o=>[o.id,o.ready<=world.now()]);
  const privateLock=a?.door?housingLock(s,a.door):a?.housingChest?housingLock(s,a.housingChest):null;
  const serviceReady=s.housing&&a?.person!=null?(a.person===1?activity.housingService?.("steward",a.person):smithIds.includes(a.person)?activity.housingService?.("smith",a.person):a.person===0?activity.housingService?.("inn",a.person):null):null;
  const key = JSON.stringify([serviceReady,a?.door?activity.insideProperty?.(a.door):null,privateLock,a?.housingChest?housingChest(s,a.housingChest)?.count:null,i?.sku==="houseKey"?housingKey(s,i.id):null,i?.sku==="keyRing"?housingRing(s,i.id):null,!!s.housing,cropStatus,cropSeeds,ovenKey,mill&&[mill.owner,mill.wheat,mill.flour,mill.running,s.baking],activity.shearTask,activity.campTask,a,a?.camp!=null?s.bag.filter(o=>o.sku==="stone").length:null, s.loads?.[a?.coffer??homes[a?.chest]?.id],activity.inTower, activity.bell, s.ferry?.east,s.ferry?.departed, s.doors?.[a?.door], i?.id,i?.sku, s.started, s.leading, s.mount, s.sleeping, boat.mine, boat.crew.length, boat.helm, fishingPhase(s.bite,world.now()), activity.fishResult&&world.now()-activity.fishResult.at<fishResultDuration, activity.near, !!currentSeat()]);
  if (key === lastBar) {
    counter();
    return;
  }
  lastBar = key;
  bar.replaceChildren();

  const panel=bar;
  if(activity.shearTask){
    actionRow(panel,"Sheep",row=>{part(row,"small","","Shearing…");button(row,"Cancel",activity.cancelShear);});
    return;
  }
  if(activity.campTask){
    actionRow(panel,"Campfire",row=>{
      part(row,"small","",activity.campTask+"…");
      button(row,"Cancel",activity.cancelCamp);
    });
    return;
  }
  if(s.sleeping){
    actionRow(panel,"Bed",row=>button(row,"Wake up",()=>act("wake")));
    return;
  }
  if(boat.mine){
    actionRow(panel,"Boat",bar=>{
    const title=document.createElement("small");
    title.textContent=boat.helm?(i?.sku==="rod"?"Boat stopped · fishing":"Steering · "+boat.crew.length+"/3 aboard"):"Passenger";
    bar.append(title);
    button(bar,boat.mine.sit?"Stand":"Sit",()=>act(boat.mine.sit?"standboat":"sitboat"));
    button(bar,"Leave boat",()=>{
      const shore=activity.shore();
      if(!shore) return note("Move alongside the bank or jetty");
      act("leave",JSON.stringify(shore));
    });
    });
    if(i?.sku==="rod")actionRow(panel,itemSubject(i),row=>{
      fishingActions(row,s,i);
    });
    return;
  }
  if(s.leading){
    actionRow(panel,s.leading,row=>button(row,"Release horse",()=>act("release")));
    return;
  }
  if (s.mount) {
    actionRow(panel,s.mount,row=>button(row,"Dismount",()=> {
      if (activity.landing()) act("dismount");
      else note("Find open ground to dismount");
    }));
    if(!i)return;
    a=choice=null;
  }
  if(i?.sku==="rod"&&(s.bite||activity.fishResult&&world.now()-activity.fishResult.at<fishResultDuration)){
    actionRow(panel,itemSubject(i),row=>fishingActions(row,s,i));
    return;
  }
  actionRow(panel,targetSubject(a),bar=>{
  const home=homes[a?.bed ?? a?.chest ?? a?.person ?? a?.house];
  if(home && a.person==null && a.house!=null){
    const description=document.createElement("small");
    const property=propertyByHome(a.house),listing=s.housing?.properties?.find(p=>p.id===property?.id);
    description.textContent=listing?listing.owned?"Your dwelling":listing.available?"Available · "+listing.price+" gold":"Occupied property":home.owner?"Occupied house":"House";
    bar.append(description);
  }
  const enter=(op,id)=>{
    if(i && op!=="mount") return note("Stow your item first");
    stand();
    act(op,id);
  };
  if(crop&&!s.started&&!currentSeat()){
    const def=CROP_KINDS[crop.kind];
    if(cropStatus===0){
      if(cropSeeds&&(!i||i.sku===def.seed))button(bar,"Sow "+def.name.toLowerCase(),()=>act("crop_sow",crop.id));
      else if(cropSeeds)part(bar,"small","","Stow your item");
      else part(bar,"small","","Seed needed");
    }else if(cropStatus===3){
      if(!i)button(bar,"Harvest "+def.name.toLowerCase(),()=>act("crop_harvest",crop.id));
      else part(bar,"small","","Free your hands");
    }else part(bar,"small","","Growing");
  }
  else if(a?.mill&&!s.started&&!currentSeat()){
    const owned=mill.owner===s.id,free=!mill.owner||owned;
    const amount=(op,sku,max)=>transfer(op,{id:sku,sku,count:max,mill:true});
    if(a.mill==="hopper"){
      const max=Math.min(millRules.capacity-mill.wheat,s.bag.filter(o=>o.sku==="wheat").length);
      if(free&&i?.sku==="wheat"&&max>0)button(bar,"Pour wheat",()=>amount("mill_load","wheat",max));
      if(owned&&!mill.running&&mill.wheat>0)button(bar,"Recover wheat",()=>amount("mill_return","wheat",mill.wheat));
      if(!free)part(bar,"small","","In use");
      else if(!max&&mill.wheat>=millRules.capacity)part(bar,"small","","Hopper full");
    }else if(a.mill==="lever"){
      if(owned&&mill.running)button(bar,"Stop",()=>act("mill_stop","1"));
      else if(owned&&mill.wheat>=millRules.ratio)button(bar,"Start",()=>act("mill_start","1"));
      else if(!free)part(bar,"small","","In use");
    }else if(a.mill==="sack"){
      if(owned&&mill.flour>0)button(bar,"Collect flour",()=>amount("mill_collect","flour",mill.flour));
      else if(!free)part(bar,"small","","Reserved");
    }else if(a.mill==="dough"&&i?.sku==="flour")button(bar,"Mix dough",()=>act("mix_dough","1"));
    else if(a.mill==="oven"){
      const ready=ovenItems.find(o=>o.ready<=world.now());
      if(ready)button(bar,"Pick up bread",()=>act("pickup",ready.id));
      else if(ovenItems.length)part(bar,"small","","Baking…");
      else if(i?.sku==="dough")button(bar,"Bake bread",()=>act("bake_bread","1"));
    }
  }
  else if(a?.ring)button(bar,"Ring bell",()=>activity.ring());
  else if(a?.tree){
    if(i?.sku==="axe")button(bar,"Chop",()=>{choose(null);activity.chop(a)});
  }else if(a?.animal!=null){
    const pet=a.kind==="cat"||a.kind==="dog"||a.kind==="sheep";
    const food=pet?["fish"]:a.kind==="hen"?["bread","strawberry"]:["apples","pear"];
    const touch=event=>{choose(null);activity.touchAnimal(a.animal,event);};
    if(pet)button(bar,"Pet",()=>touch("pet"));
    if(a.kind==="sheep"&&a.shear&&i?.sku==="shears")button(bar,"Shear",()=>{choose(null);activity.shear(a.animal)});
    if(!s.started&&food.includes(i?.sku))button(bar,"Feed",()=>touch("offer"));
    else if(!pet)a=choice=null;
  }
  else if(a?.build){
    const count=k=>s.bag.filter(o=>o.sku===k).length;
    if(count("log")>=2&&count("branch")>=3&&count("stone")>=5)
      button(bar,"Build campfire",()=>activity.startCamp("build"));
    else part(bar,"small","","Logs "+count("log")+"/2 · Branches "+count("branch")+"/3 · Stones "+count("stone")+"/5");
  }
  else if(a?.camp!=null&&!s.started){
    const id=a.camp,run=op=>act(op,String(id)),hot=a.phase==="burning"||a.phase==="embers";
    const seated=!!currentSeat(),stones=a.stones??5,missing=5-stones;
    if(missing>0){
      part(bar,"small","",stones+"/5 stones");
      if(!hot&&s.bag.filter(o=>o.sku==="stone").length>=missing)
        button(bar,"Replace "+missing+(missing===1?" stone":" stones"),()=>{if(seated)stand();run("restorecamp")});
    }
    if(!missing&&a.phase==="wood"&&!seated){
      if(i?.sku==="flint")button(bar,"Light fire",()=>activity.startCamp("ignite",id));
      else part(bar,"small","","Hold flint and steel to light");
    }else if(!missing&&i?.sku==="log"&&!seated)button(bar,"Add log",()=>run("fuel"));
    if(a.phase==="burning"&&!seated&&["fish","meat"].includes(i?.sku))button(bar,"Cook "+i.sku,()=>run("cook"));
    if(hot){
      if(a.phase==="embers")part(bar,"small","","Embers still hot");
      if(!seated&&!i){
        button(bar,"Warm hands",()=>activity.startCamp("warm",id));
        if(a.sit)button(bar,"Sit",()=>sit(activity.campSeat(id)));
      }
      button(bar,"Extinguish",()=>{if(seated)stand();run("douse")});
    }
    if(!hot)button(bar,"Pick up "+(stones===1?"stone":"stones · "+stones),()=>{if(seated)stand();transfer("clearcamp",{id:String(id),sku:"stone",camp:id,count:stones});});
  }
  else if(a?.fire!=null){
    if(a.food){
      if(a.seconds>0)part(bar,"small","cooking","Cooking "+(a.food==="cookedFish"?"fish":"meat")+" · "+a.seconds+" s");
      else button(bar,"Pick up "+(a.food==="cookedFish"?"cooked fish":"cooked meat"),()=>transfer("pickup",a));
    }else if((i?.sku==="fish"||i?.sku==="meat")&&!currentSeat())
      button(bar,"Cook "+i.sku,()=>act("cook",String(a.fire)));
    else if(i?.sku==="log" && !currentSeat())button(bar,"Add log",()=>{activity.feed(a.fire);choose(null);});
    else a=choice=null;
  }
  else if(a?.ferry){
    const here=(a.ferry===1)===s.ferry?.east;
    button(bar,here?"Cross by ferry":"Call ferry",()=>enter(here?"cross":"summon"));
  }
  else if(a?.door){
    const lock=housingLock(s,a.door);
    if(lock)lockActions(bar,lock,a.door,false,s);
    else {
      const open=s.doors?.[a.door];
      button(bar,open?"Close door":"Open door",()=>act(open?"close":"open",a.door));
    }
  }
  else if(a?.housingChest){
    const lock=housingLock(s,a.housingChest);
    if(lock)lockActions(bar,lock,a.housingChest,true,s);
  }
  else if(a?.board) button(bar,"Board boat",()=>enter("board"));
  else if(a?.bed!=null) button(bar,"Sleep",async()=>{if(home.guestRoom){if(i)return note("Stow your item first");if(!await request("save"))return;}enter("sleep",home.id);});
  else if(a?.chest!=null||a?.coffer){
    const id=a.coffer??home.id,n=s.loads?.[id]||0;
    if(home)button(bar,"Look in chest",()=>act("read",id));
    const info=document.createElement("small");info.textContent="Logs · "+n;bar.append(info);
    if(i?.sku==="log")button(bar,"Store log",()=>act("store",id));
    else if(n)button(bar,"Take log",()=>i?note("Free your hands first"):act("take",id));
  }
  else if(a?.organ){button(bar,a.organ==="play"?"Play":"Pump",()=>activity.organ(a.organ));}
  else if(a?.practice){
    button(bar,"Talk",()=>activity.talk(61));
    button(bar,"Practise",()=>activity.practice(true));
    button(bar,"Duel",()=>activity.practice(false));
  }
  else if(a?.horse){
    button(bar,"Mount",()=>enter("mount",a.horse));
    button(bar,"Lead horse",()=>enter("lead",a.horse));
  }
  else if(a?.person!=null){
    button(bar,"Talk",()=>activity.talk(a.person));
    if(s.housing?.inn&&a.person===0&&activity.housingService?.("inn",a.person))button(bar,"Rooms",()=>openHousing({type:"inn",person:a.person}));
    if(s.housing&&a.person===1&&activity.housingService?.("steward",a.person))
      button(bar,"Houses",()=>openHousing({type:"properties",person:a.person}));
    if(s.housing&&smithIds.includes(a.person)&&activity.housingService?.("smith",a.person))
      button(bar,"Locksmith",()=>openHousing({type:"smith",person:a.person}));
    if(shops[a.person]&&!home?.worker?.asleep&&!home?.worker?.common)button(bar,"Trade",()=>{
      if(!activity.atShop(a.person))return note("Move closer to the merchant");
      choose(null);receipt="";trading=a.person;lastBag=null;$("items").hidden=false;activity.beginNpcInteraction?.(a.person);bag();
    });
  }
  else if(a?.ovenBread){
    if(a.ready>world.now())part(bar,"small","","Baking…");
    else button(bar,"Pick up bread",()=>act("pickup",a.id));
  }
  else if(a?.sku && a.floor)
    button(bar,(a.wild?"Gather ":"Pick up ")+label(a)+(a.pile>1?" · "+a.pile+" in pile":""),()=>transfer("pickup",a));
  else if (a && !home && a.camp==null && !a.mill && a.crop==null)
    button(bar, "Sit down", () => {
      choice = null;
      sit(a);
      if(currentSeat())audio.cue("wood",.65);
      draw();
    });

  });
  if (i) {
    actionRow(panel,itemSubject(i),bar=>{
    if(i.sku==="sword"&&!currentSeat()){
      for(const mode of ["Attack","Defend"]){
        const b=button(bar,mode,()=>{});
        b.style.touchAction="none";
        b.dataset.blade=mode;
        b.onpointerdown=e=>{
          if(e.button!==0||e.pointerType==="touch"&&e.isTrusted&&"ontouchstart" in window)return;
          e.stopPropagation();
          try{b.setPointerCapture(e.pointerId)}catch{}
          activity.blade(mode,e.pointerId,b);
        };
        if(mode==="Attack")b.onpointermove=e=>{
          if(e.pointerType==="touch"&&e.isTrusted&&"ontouchstart" in window||!b.hasPointerCapture(e.pointerId))return;
          const guard=panel.querySelector('[data-blade="Defend"]');
          if(guard&&document.elementFromPoint(e.clientX,e.clientY)===guard)
            activity.blade("Defend",e.pointerId,guard);
        };
        b.onkeydown=e=>{if(!e.repeat&&["Enter"," "].includes(e.key))activity.blade(mode,"key",b)};
        b.onkeyup=e=>{if(["Enter"," "].includes(e.key))activity.endBlade("key",true)};
      }
    }else if(i.sku==="keyRing")button(bar,"Keys",()=>openHousing({type:"ring",id:i.id}));
    else if(i.sku==="map") button(bar,"Look",()=>activity.look());
    else if (i.sku==="rod") {
      if(s.bite) button(bar,"Stop fishing",()=>act("uncast"));
      else if(!s.mount && activity.near && !currentSeat()) button(bar,"Fish",()=>act("cast"));
    } else if (!singletonHousing(i.sku)&&!["flint","egg","mint","sage","meat","sword","axe","gold","fish"].includes(i.sku) && (!finds[i.sku] || finds[i.sku][2])) {
      let drink = i.sku === "ale"||i.sku==="liqueur",
        text = document.createElement("small");
      text.id = "timer";
      bar.append(text);
      button(
        bar,
        s.started
          ? drink
            ? "Stop drinking"
            : "Stop eating"
          : drink
            ? "Drink"
            : "Eat",
        () => act(s.started ? "stop" : "start", i.id),
      );
    }
    button(bar, "Stow", () => act("stow", i.id));
    if(!s.mount&&!activity.inTower)button(bar, chestSku(i.sku)?"Place":"Drop", () => {
      if(chestSku(i.sku)&&activity.canPlaceChest&&!activity.canPlaceChest(i))return note("Choose clear, dry ground away from doorways");
      transfer("drop",i);
    });
    });
    counter();
  }
  if (currentSeat() && (!a||a.camp!=null||a.fire>=1000))
    actionRow(panel,"Seat",row=>button(row, "Stand", () => {
      stand();
      audio.cue("cloth");
      draw();
    }));
}
function counter() {
  let el = $("timer"),
    i = held(),
    s = world.state;
  if (!el || !i) return;
  let n = Math.max(
    0,
    Math.ceil((i.remaining - (s.started ? world.now() - s.started : 0)) / 1000),
  );
  el.textContent =
    Math.floor(n / 60) +
    ":" +
    String(n % 60).padStart(2, "0");
}
let receipt="";
function part(parent,tag,style,text){
  const node=document.createElement(tag);
  node.className=style;
  if(text!=null)node.textContent=text;
  parent.append(node);
  return node;
}
let choosingAmount=false;
function transfer(op,item){
  const s=world.state,drop=op==="drop",camp=op==="clearcamp";
  const max=item.mill?item.count:camp?(s.camps?.find(c=>c.id===item.camp)?.stones??item.count):item.sku==="log"||singletonHousing(item.sku)||item.wild||item.food?1:drop?
    (item.sku==="gold"?item.count:s.bag.filter(o=>o.sku===item.sku).length):
    s.floor.filter(o=>o.sku===item.sku&&o.hearth==null&&!!o.loft===!!item.loft&&
      o.x===item.x&&o.z===item.z).length;
  if(!(max>1))return act(op,item.mill?"1":camp?"1|"+item.id:item.id);
  const panel=$("items"),verb=item.mill?({mill_load:"Pour",mill_collect:"Collect",mill_return:"Recover"})[op]:drop?"Drop":"Pick up";
  choosingAmount=true;
  trading=null;lastBag=null;
  panel.className="pack amount";
  panel.replaceChildren();
  panel.hidden=false;
  $("bag").setAttribute("aria-expanded","true");
  const head=part(panel,"header","ledger");
  head.insertAdjacentHTML("afterbegin",icon(item.sku));
  part(head,"strong","",item.sku==="gold"?"Gold":label({...item,remaining:180000,count:max}));
  button(head,"Cancel",()=>choose(null));
  const controls=part(panel,"div","stepper");
  let n=1;
  const less=button(controls,"−",()=>set(n-1));
  const count=part(controls,"output","number");
  const more=button(controls,"+",()=>set(n+1));
  const slider=part(panel,"input","slider");
  slider.type="range";slider.min="1";slider.max=String(max);
  slider.setAttribute("aria-label","Quantity");
  slider.oninput=()=>set(Number(slider.value));
  const foot=part(panel,"div","deal");
  button(foot,"All",()=>set(max));
  const confirm=button(foot,verb,()=>{
    if(drop&&world.state.hand!==item.id){choose(null);return note("Held item changed")}
    choosingAmount=false;
    return act(op,item.mill?String(n):!camp&&n===1?item.id:n+"|"+item.id);
  });
  function set(value){
    n=Math.max(1,Math.min(value,max));
    slider.value=String(n);
    count.textContent=n+" / "+max;
    confirm.textContent=verb+" "+n;
    less.disabled=n===1;more.disabled=n===max;
  }
  set(1);
}
function groups(s){
  const groups=new Map();
  for(const i of s.bag){
    if(i.sku==="gold")continue;
    const key=singletonHousing(i.sku)?i.sku+":"+i.id:i.sku;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(i);
  }
  return [...groups.values()];
}
function card(parent,i,count,detail,click){
  const active=i.id!=null && i.id===world.state.hand;
  const b=button(parent,"",click);
  b.className="goods"+(active?" equipped":"");
  b.insertAdjacentHTML("afterbegin",icon(i.sku,portion(i,active?world.state.started:null,world.now())));
  part(b,"span","goods-name",i.sku==="gold"?"Gold":label(i));
  part(b,"span","quantity","×"+count);
  part(b,"small","terms",detail);
  return b;
}
// Physical housing ledger: reachable service desks, open chests, and carried
// key rings only. The client never changes inventory or ownership optimistically.
function housingPanelReachable(p,s){
  if(!s.housing||s.mount||s.leading||s.sleeping||boat.mine||activity.swimming||activity.down)return false;
  if(p.type==="ring")return s.bag.some(i=>i.id===p.id&&i.sku==="keyRing");
  if(p.type==="inn")return activity.housingService?.("inn",p.person)!==false;
  if(p.type==="properties")return activity.housingService?.("steward",p.person)!==false;
  if(p.type==="smith")return activity.housingService?.("smith",p.person)!==false;
  if(p.type==="chest")return housingLock(s,p.id)?.state==="open"&&housingChest(s,p.id)&&
    activity.housingNear?.(p.id)!==false;
  return false;
}
function openHousing(p){
  if(!housingPanelReachable(p,world.state))return note("Move closer");
  choosingAmount=false;choice=null;trading=null;housingPanel=p;lastBag=null;lastBar=null;
  if(p.type==="properties"||p.type==="smith")activity.beginNpcInteraction?.(p.person);
  $("items").hidden=false;$("bag").setAttribute("aria-expanded","true");
  bag();draw();
  // The open chest's contents enter a snapshot only when the player is
  // actually in reach. Refresh once on opening the physical lid/ledger.
  if(p.type==="chest"&&housingChest(world.state,p.id)?.items==null){
    request("save").then(ok=>ok&&request("read")).then(()=>{lastBag=null;draw()});
  }
}
async function housingRequest(op,target,keep=true){
  if(busy||!world.state?.housing)return false;
  if(housingPanel&&!housingPanelReachable(housingPanel,world.state)){choose(null);return false;}
  busy=true;lastBar=null;
  const mode=housingPanel;
  try{
    const ok=await (activity.housingAction?.(op,target)??request(op,target));
    if(ok){
      const sound=op==="lock_open"?"open":op==="lock_close"?"close":
        op==="lock_lock"||op==="lock_unlock"||op==="ring_attach"||op==="ring_remove"?"slideSteel":
        op.startsWith("chest_")?"bag":"trade";
      if(!["lock_open","lock_close","lock_lock","lock_unlock"].includes(op))audio.cue(sound,.72);
      const message={inn_rent:"Room reserved; key in your bag",inn_checkout:"Room returned to the innkeeper",inn_claim:"Belongings returned to your bag",house_buy:"House registered; key in your bag",locksmith_buy:"Purchased from the smith",key_duplicate:"Duplicate key forged",lock_replace:"New lock fitted; old keys no longer work",lock_lock:"Locked",lock_unlock:"Unlocked",chest_deposit:"Placed in chest",chest_withdraw:"Taken from chest",ring_attach:"Key attached",ring_remove:"Key removed"}[op];
      if(message)note(message);
    }
    if(!keep||mode&&!housingPanelReachable(mode,world.state)){housingPanel=null;$("items").hidden=true;$("bag").setAttribute("aria-expanded","false");}
    return ok;
  }finally{busy=false;lastBag=null;lastBar=null;draw();}
}
function lockActions(bar,lock,id,isChest,s){
  const run=op=>housingRequest(op,id,false);
  if(lock.state==="open"){
    button(bar,"Close",()=>run("lock_close"));
    if(isChest)button(bar,"Contents",()=>openHousing({type:"chest",id}));
  }else if(lock.state==="locked"){
    if(lock.hasKey||lock.canUnlock||(lock.kind==="door"&&activity.insideProperty?.(id)))button(bar,"Unlock",()=>run("lock_unlock"));
    else part(bar,"small","","Locked");
  }else{
    button(bar,"Open",async()=>{
      if(await run("lock_open")&&isChest)openHousing({type:"chest",id});
    });
    if(lock.hasKey)button(bar,"Lock",()=>run("lock_lock"));
    if(isChest&&lock.owner&&housingChest(s,id)?.count===0)button(bar,"Pick up",()=>act("pickup",id));
  }
}
function propertyLedger(panel,s,gold,p){
  panel.className="market housing-ledger";
  const columns=part(panel,"div","columns"),left=part(columns,"section","counter"),right=part(columns,"section","counter");
  part(left,"h3","","Available dwellings");part(right,"h3","","Your dwellings");
  const available=part(left,"div","housing-list"),owned=part(right,"div","housing-list");
  const foot=part(panel,"footer","deal"),hint=part(foot,"span","","Select a dwelling to read its description");
  const purchase=button(foot,"Purchase",()=>{});
  purchase.hidden=true;
  for(const row of s.housing.properties||[]){
    if(!row.available&&!row.owned)continue;
    const wrap=part(row.owned?owned:available,"article","property-record");
    part(wrap,"strong","",row.name);part(wrap,"small","",row.location||"");
    part(wrap,"p","",row.description||"Visit the house before purchasing.");
    if(row.owned){part(wrap,"small","terms","Registered to you");continue;}
    const b=button(wrap,row.price+" gold",()=>{
      hint.textContent=row.name+" · "+row.price+" gold";
      purchase.hidden=false;purchase.disabled=gold<row.price;
      purchase.textContent="Purchase";
      purchase.onclick=()=>{
        if(purchase.disabled||busy)return;
        purchase.textContent="Confirm "+row.price+" gold";
        purchase.onclick=()=>housingRequest("house_buy",row.id);
      };
    });b.disabled=false;
  }
  if(!available.children.length)part(available,"small","","No vacant dwellings");
  if(!owned.children.length)part(owned,"small","","None registered to you yet");
}
function locksmithLedger(panel,s,gold,p){
  panel.className="market housing-ledger";
  const columns=part(panel,"div","columns"),left=part(columns,"section","counter"),right=part(columns,"section","counter");
  part(left,"h3","","Ironwork");part(right,"h3","","Keys and locks");
  const stock=part(left,"div","housing-list"),services=part(right,"div","housing-list");
  const footer=part(panel,"footer","deal"),hint=part(footer,"span","","Choose an item or service"),confirm=button(footer,"Purchase",()=>{});
  confirm.hidden=true;
  const chooseService=(title,cost,op,target)=>{
    hint.textContent=title+" · "+cost+" gold";
    confirm.hidden=false;confirm.disabled=gold<cost;confirm.textContent="Confirm";
    confirm.onclick=()=>housingRequest(op,target);
  };
  for(const [sku,[name,cost]] of Object.entries(housingServices)){
    const cardNode=card(stock,{sku,remaining:1},1,cost+" gold",()=>chooseService(name,cost,"locksmith_buy",sku));
    if(gold<cost)cardNode.setAttribute("aria-label",name+" "+cost+" gold; insufficient funds");
  }
  const keys=s.bag.filter(i=>i.sku==="houseKey").map(i=>({...housingKey(s,i.id),id:i.id}))
    .concat(s.bag.filter(i=>i.sku==="keyRing").flatMap(i=>housingRing(s,i.id)));
  part(services,"strong","","Duplicate a carried key · 10 gold");
  for(const k of keys.filter(k=>k.valid!==false&&k.lock)){
    button(services,k.name||"Key",()=>chooseService("Duplicate "+(k.name||"key"),10,"key_duplicate",k.id));
  }
  if(!keys.some(k=>k.valid!==false&&k.lock))part(services,"small","","No valid keys carried");
  part(services,"strong","","Replace an owned lock · 25 gold");
  for(const [id,l] of Object.entries(s.housing.locks||{}))if(l.owner){
    button(services,l.name||id,()=>chooseService("Replace "+(l.name||"lock")+" (invalidates old keys)",25,"lock_replace",id));
  }
}
function ringLedger(panel,s,p){
  panel.className="market housing-ledger";
  const columns=part(panel,"div","columns"),left=part(columns,"section","counter"),right=part(columns,"section","counter");
  part(left,"h3","","Attached keys");part(right,"h3","","Loose keys in your bag");
  const attached=part(left,"div","housing-list"),loose=part(right,"div","housing-list");
  const ring=housingRing(s,p.id);
  for(const k of ring){
    const b=card(attached,{id:k.id,sku:"houseKey",name:k.name,remaining:1},1,k.valid===false?"Old lock · Remove":"Remove",()=>housingRequest("ring_remove",JSON.stringify([p.id,k.id])));
  }
  if(!ring.length)part(attached,"small","","This ring is empty");
  for(const k of s.bag.filter(i=>i.sku==="houseKey")){
    card(loose,k,1,"Attach",()=>housingRequest("ring_attach",JSON.stringify([p.id,k.id])));
  }
  if(!loose.children.length)part(loose,"small","","No loose keys");
  const footer=part(panel,"footer","deal");
  part(footer,"span","",ring.length+" key"+(ring.length===1?"":"s")+" · One inventory slot");
  button(footer,s.hand===p.id?"Stow ring":"Hold ring",()=>act(s.hand===p.id?"stow":"hold",p.id));
}
function transferGroups(items){
  const out=new Map();
  for(const i of items){
    const id=singletonHousing(i.sku)?i.id:i.sku;
    if(!out.has(id))out.set(id,[]);
    out.get(id).push(i);
  }
  return [...out.values()];
}
function chestLedger(panel,s,p){
  panel.className="market housing-ledger";
  const c=housingChest(s,p.id),columns=part(panel,"div","columns"),left=part(columns,"section","counter"),right=part(columns,"section","counter");
  part(left,"h3","",c.count==null?"Chest":"Chest · "+c.count+"/"+c.capacity);part(right,"h3","","Your bag");
  const chest=part(left,"div","shelves"),pack=part(right,"div","shelves");
  const footer=part(panel,"footer","deal housing-transfer");
  const hint=part(footer,"span","",c.items==null?"Looking inside…":"Select an item to move");
  const amount=part(footer,"input","slider");amount.type="range";amount.min="1";amount.max="1";amount.value="1";amount.hidden=true;amount.setAttribute("aria-label","Quantity");
  const send=button(footer,"Move",()=>{});send.hidden=true;
  const select=(g,withdraw)=>{
    const i=g[0],n=i.count||g.length;
    let max=withdraw?n:Math.min(n,Math.max(0,c.capacity-c.count));
    if(singletonHousing(i.sku))max=Math.min(max,1);
    hint.textContent=i.sku==="gold"?"Gold":itemName(i);amount.max=String(Math.max(1,max));amount.value="1";amount.hidden=max<=1;send.hidden=false;send.disabled=max<=0;
    const refresh=()=>{send.textContent=(withdraw?"Take ":"Store ")+amount.value;};
    amount.oninput=refresh;refresh();
    send.onclick=()=>housingRequest(withdraw?"chest_withdraw":"chest_deposit",JSON.stringify([p.id,i.id,Number(amount.value)]));
  };
  if(c.items==null){part(chest,"small","","Opening the chest…");return;}
  for(const g of transferGroups(c.items||[])){
    const i=g[0];card(chest,i,i.count||g.length,"Take",()=>select(g,true));
  }
  if(!chest.children.length)part(chest,"small","","Empty chest");
  for(const g of transferGroups(s.bag.filter(i=>!chestSku(i.sku)))){
    const i=g[0];card(pack,i,i.count||g.length,"Store",()=>select(g,false));
  }
  if(!pack.children.length)part(pack,"small","","Empty bag");
}
function innLedger(panel,s,gold){
  panel.className="market housing-ledger";
  const columns=part(panel,"div","columns"),left=part(columns,"section","counter"),right=part(columns,"section","counter");
  part(left,"h3","","Guest chambers");part(right,"h3","","Your stay");
  const rooms=part(left,"div","housing-list"),your=part(right,"div","housing-list");
  const foot=part(panel,"footer","deal"),hint=part(foot,"span","","A private bed and lockable coffer upstairs.");
  const confirm=button(foot,"Rent",()=>{});confirm.hidden=true;
  for(const row of s.housing.inn?.rooms||[]){
    const wrap=part(row.mine?your:rooms,"article","property-record");
    part(wrap,"strong","",row.name);
    part(wrap,"small","",row.mine?(row.available?"Reservation ended":"Reserved for you · "+(row.until-world.now()>=3600000?Math.ceil((row.until-world.now())/3600000)+" h":Math.max(1,Math.ceil((row.until-world.now())/60000))+" min")+" left"):row.available?"Available":"Occupied");
    if(row.mine)button(wrap,"Check out",()=>{hint.textContent="Return the room; any belongings left inside will be held by Agnès.";confirm.hidden=false;confirm.disabled=false;confirm.textContent="Confirm check out";confirm.onclick=()=>housingRequest("inn_checkout",row.id);});
    if(row.mine||row.available){
      const b=button(wrap,(row.mine?"Extend":"Rent")+" · "+row.price+" gold / "+row.hours+" h",()=>{
        hint.textContent=row.name+" · "+row.price+" gold for "+row.hours+" hours";
        confirm.hidden=false;confirm.disabled=gold<row.price;confirm.textContent="Confirm "+row.price+" gold";
        confirm.onclick=()=>housingRequest("inn_rent",row.id);
      });
    }
  }
  if(s.housing.inn?.claim>0)button(your,"Recover belongings ("+s.housing.inn.claim+")",()=>housingRequest("inn_claim",""));
  part(your,"p","","One key opens the door and coffer. Lock both. Agnès keeps belongings left behind at checkout or reassignment.");
}
function renderHousing(panel,s){
  const p=housingPanel,gold=s.bag.find(i=>i.sku==="gold")?.count||0;
  const head=part(panel,"header","ledger");
  const title=p.type==="inn"?"Rooms at the inn":p.type==="properties"?"Steward's register":p.type==="smith"?"Locksmith":p.type==="ring"?"Key ring":housingLock(s,p.id)?.name||"Chest";
  part(head,"strong","",title);part(head,"span","balance",gold+" gold");button(head,"Close",()=>choose(null));
  if(p.type==="inn")innLedger(panel,s,gold);
  else if(p.type==="properties")propertyLedger(panel,s,gold,p);
  else if(p.type==="smith")locksmithLedger(panel,s,gold,p);
  else if(p.type==="ring")ringLedger(panel,s,p);
  else if(p.type==="chest")chestLedger(panel,s,p);
}
function market(panel,s,gold){
  const id=trading,offers=(s.offers||[]).filter(row=>row[0]===id || (id===21 && row[0]===20 && row[1]==="liqueur"));
  const columns=part(panel,"div","columns");
  const stock=part(columns,"section","counter");
  const pack=part(columns,"section","counter");
  part(stock,"h3","",shops[id]);
  part(pack,"h3","","Your inventory");
  const left=part(stock,"div","shelves"),right=part(pack,"div","shelves");
  const footer=part(panel,"footer","deal");
  const hint=part(footer,"span","",receipt||"Select an item");
  let selection,chosen;
  const confirm=button(footer,"Buy",async()=>{
    if(!selection||busy||confirm.disabled)return;
    if(!activity.atShop(id)){choose(null);return note("Move closer to the merchant")}
    const {i,price,selling}=selection;
    const target=id+":"+(selling?"sell"+i.sku+":"+i.id:i.sku);
    busy=true;
    confirm.disabled=true;
    hint.textContent="Trading…";
    try{
      const ok=await request("trade",target);
      const message=ok?"You "+(selling?"sold":"bought")+" one "+label(i).toLowerCase()+" for "+price+" gold.":"Trade failed. Check stock and gold.";
      if(ok){
        logLine(message,true);
        audio.cue("trade");activity.sale?.();
      }
      if(trading===id)receipt=message;
    }finally{
      busy=false;lastBag=null;draw();
    }
  });
  confirm.hidden=true;
  function offer(parent,i,count,price,selling){
    const b=card(parent,i,count,price==null?"Not accepted":price+" gold",()=>{
      if(busy||b.disabled)return;
      if(chosen)chosen.setAttribute("aria-pressed","false");
      chosen=b;b.setAttribute("aria-pressed","true");
      selection={i,price,selling};
      confirm.hidden=false;
      confirm.textContent=selling?"Sell":"Buy";
      confirm.disabled=!selling&&price>gold;
      hint.textContent=confirm.disabled?"Not enough gold":label(i)+" · "+price+" gold";
    });
    b.disabled=!count||price==null;
  }
  for(const [,sku,price,,units] of offers){
    const count=units??s.stock.filter(k=>k.startsWith(sku+"-")&&(Number(k.split("-")[1])>=80)===(id>=36)).length;
    offer(left,{sku,remaining:180000},count,price,false);
  }
  if(!offers.length)part(left,"small","","Stock unavailable");
  const owned=groups(s);
  if(!owned.length)part(right,"small","","Empty bag");
  for(const group of owned){
    const i=group.find(o=>o.id!==s.hand&&portion(o,null,world.now())===1)||group.find(o=>o.id!==s.hand)||group[0];
    offer(right,i,group.length,offers.find(row=>row[1]===i.sku)?.[3],true);
  }
}
function bag() {
  if(choosingAmount)return;
  const panel=$("items"),s=world.state;
  const key=JSON.stringify([housingPanel,housingPanel?s.housing:null,trading,trading==null?null:[s.stock,s.offers],s.mount,s.leading,s.sleeping,!!boat.mine,!!boat.helm,s.hand,s.bag,s.started]);
  if(lastBag===key)return;
  lastBag=key;
  panel.replaceChildren();
  if(housingPanel){renderHousing(panel,s);return;}
  panel.className=trading!=null?"market":"pack";
  const head=part(panel,"header","ledger");
  part(head,"strong","",trading!=null?"Trade":"Inventory");
  const gold=(s.bag.find(i=>i.sku==="gold")?.count||0)-(s.hand==="gold"?1:0);
  part(head,"span","balance",(trading==null&&s.hand==="gold"?gold+1:gold)+" gold");
  button(head,"Close",()=>choose(null));
  if(trading!=null)return market(panel,s,gold);
  const grid=part(panel,"div","shelves");
  for(const group of groups(s).concat(s.bag.filter(i=>i.sku==="gold").map(i=>[i]))){
    const i=group.find(o=>o.id===s.hand)||group.sort((a,b)=>a.remaining-b.remaining)[0],active=i.id===s.hand;
    const mixed=group.some(o=>o.remaining!==i.remaining);
    const detail=i.sku==="keyRing"?housingRing(s,i.id).length+" attached · Keys":i.sku==="houseKey"&&housingKey(s,i.id)?.valid===false?"Old lock · "+(active?"Stow":"Hold"):(active?"Stow":"Hold")+(mixed?" · mixed portions":"");
    const b=card(grid,i,i.count||group.length,detail,()=>i.sku==="keyRing"?openHousing({type:"ring",id:i.id}):act(active?"stow":"hold",i.id));
    b.disabled=!!s.leading||!!s.sleeping||(!!boat.mine&&i.sku!=="rod");
  }
  if(!s.bag.length)part(grid,"small","","Empty bag");
}
export const bubbles = new Map();
export function speech(id, text, distance=0, name=null) {
  audio.chat(id,text,distance);
  logLine((name?name+" · ":id===world.state.id?"You · ":"")+text);
  const el=document.createElement("div");
  el.className = "bubble";
  el.textContent = text;
  el.hidden = true;
  bubbles.get(id)?.remove();
  bubbles.set(id, el);
  $("hud").append(el);
  setTimeout(() => {
    el.remove();
    if (bubbles.get(id) === el) bubbles.delete(id);
  }, 5800);
}
export function personalMessage(text){logLine(text,true)}
function logLine(text,receipt=false){
  const line=document.createElement("div");
  line.textContent=text;
  if(receipt)line.className="receipt";
  $("lines").append(line);
  if ($("lines").children.length > 20) $("lines").firstChild.remove();
  $("lines").scrollTop=$("lines").scrollHeight;
  setTimeout(() => line.className = "expired", 12000);
}
// Safari can omit a synthetic click when a second finger controls the
// camera. Handle completed taps once, leaving scrolling and keyboard
// activation to the browser.
function touchButtons(root) {
  const taps = new Map();
  root.addEventListener(
    "touchstart",
    (e) => {
      for (const t of e.changedTouches) {
        const b = t.target.closest("button");
        if (b && !b.disabled)
          taps.set(t.identifier, { b, x: t.clientX, y: t.clientY });
      }
    },
    { passive: true },
  );
  root.addEventListener(
    "touchmove",
    (e) => {
      for (const t of e.changedTouches) {
        const a = taps.get(t.identifier);
        if (a && Math.hypot(t.clientX - a.x, t.clientY - a.y) > 10)
          taps.delete(t.identifier);
      }
    },
    { passive: true },
  );
  root.addEventListener("touchcancel", (e) => {
    for (const t of e.changedTouches) taps.delete(t.identifier);
  });
  root.addEventListener(
    "touchend",
    (e) => {
      for (const t of e.changedTouches) {
        const a = taps.get(t.identifier);
        taps.delete(t.identifier);
        if (!a || !e.cancelable || !a.b.isConnected || a.b.disabled) continue;
        if (!a.b.contains(document.elementFromPoint(t.clientX, t.clientY)))
          continue;
        e.preventDefault();
        a.b.click();
      }
    },
    { passive: false },
  );
}
export function ui(opts) {
  touchButtons($("hud"));
  ({ sit, stand, currentSeat } = opts);
  $("bag").innerHTML = icon("bag");
  $("bag").onclick = () => {
    choosingAmount=false;
    if(activity.down)return;
    trading=null;housingPanel=null;audio.cue("bag",.7);
    $("message").blur();
    lastBag = null;
    $("items").hidden = !$("items").hidden;
    choice = null;
    $("bag").setAttribute("aria-expanded", String(!$("items").hidden));
    if (!$("items").hidden) bag();
    draw();
  };
  $("message").onfocus = () => choose(null);
  const send = $("chat").querySelector("button");
  $("chat").onsubmit = async (e) => {
    e.preventDefault();
    let m = $("message"),
      v = m.value.trim();
    if (!v || send.disabled) return;
    const draft = m.value;
    send.disabled = true;
    send.textContent = "…";
    try {
      const wait = lastChat + 1500 - Date.now();
      if (wait > 0)
        await new Promise((r) => setTimeout(r, Math.min(1500, wait)));
      if (!(await say(v)))
        return note("Chat unavailable. Message kept for retry.");
      lastChat = Date.now();
      if (m.value === draft) {
        m.value = "";
        m.blur();
      }
    } catch {
      note("Send failed. Try again.");
    } finally {
      send.textContent = "Send";
      send.disabled = false;
    }
  };
  setInterval(() => {
    counter();
    if(!document.hidden&&!busy&&world.state){
      const bite=world.state.bite, phase=fishingPhase(bite,world.now());
      if(phase==="bite"&&activity.lastBite!==bite){
        activity.lastBite=bite;
        audio.cue("splash",.65);
        note("A bite! Pull the line.",3400);
      }
      if(phase==="expired")act("uncast","expired");
      if(bite||activity.fishResult){draw();if(activity.fishResult&&world.now()-activity.fishResult.at>=fishResultDuration)activity.fishResult=null;}
    }
    if (
      world.state?.started &&
      !busy &&
      held() &&
      world.now() - world.state.started >= held().remaining
    )
      act("read", "");
  }, 500);
}
