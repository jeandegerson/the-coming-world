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
let trading=null;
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
  return s?.bag.find((i) => i.id === s.hand);
}
function itemName(i) {
  const k=i.sku;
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
  if(k==="gold"&&i.floor)return "Gold";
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
  if(a.door)return "Door";
  if(a.board)return "Boat";
  if(a.bed!=null)return "Bed";
  if(a.chest!=null||a.coffer)return "Chest";
  if(a.practice)return "Sword master";
  if(a.house!=null)return "House";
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
  trading=null;
  busy = true;
  choice = null;
  $("items").hidden = true;
  $("bag").setAttribute("aria-expanded", "false");
  lastBar = null;
  $("actions").replaceChildren();
  $("actions").textContent = "Updating…";
  try {
    const old=world.state;
    const ok=await (op.startsWith("crop_")?activity.cropAction(op,id):op.startsWith("mill_")||["mix_dough","bake_bread"].includes(op)?activity.millAction(op,id):request(op,id));
    const s=world.state;
    if(ok && (op==="read" ? !!s.chest :
      op==="open" || op==="close" ? !!s.doors?.[id]!==!!old.doors?.[id] :
      op==="fish" ? false :
      s.rev>old.rev || ["board","leave","standboat","sitboat","cross"].includes(op)))audio.cue(op);
    if(ok&&op==="crop_sow")note("Seed sown");
    if(ok&&op==="crop_harvest")note("Vegetables and seed added to your bag");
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
export function selectedTarget(){
  return busy||activity.down||!$("items").hidden||document.activeElement===$("message")?null:choice;
}
export function focusAction(a){
  if(busy || !$("items").hidden || trading!=null)return;
  if(!a&&!choice)return;
  choice=a;
  draw();
}
export function choose(a) {
  choosingAmount=false;
  trading=null;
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
  const key = JSON.stringify([cropStatus,cropSeeds,ovenKey,mill&&[mill.owner,mill.wheat,mill.flour,mill.running,s.baking],activity.shearTask,activity.campTask,a,a?.camp!=null?s.bag.filter(o=>o.sku==="stone").length:null, s.loads?.[a?.coffer??homes[a?.chest]?.id],activity.inTower, activity.bell, s.ferry?.east,s.ferry?.departed, s.doors?.[a?.door], i?.id,i?.sku, s.started, s.leading, s.mount, s.sleeping, boat.mine, boat.crew.length, boat.helm, fishingPhase(s.bite,world.now()), activity.fishResult&&world.now()-activity.fishResult.at<fishResultDuration, activity.near, !!currentSeat()]);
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
    description.textContent=home.owner?"Occupied house":"Available house";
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
    const open=s.doors?.[a.door];
    button(bar,open?"Close door":"Open door",()=>act(open?"close":"open",a.door));
  }
  else if(a?.board) button(bar,"Board boat",()=>enter("board"));
  else if(a?.bed!=null) button(bar,"Sleep",()=>enter("sleep",home.id));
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
    if(shops[a.person]&&!home?.worker?.asleep&&!home?.worker?.common)button(bar,"Trade",()=>{
      if(!activity.atShop(a.person))return note("Move closer to the merchant");
      choose(null);receipt="";trading=a.person;lastBag=null;$("items").hidden=false;bag();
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
    }else if(i.sku==="map") button(bar,"Look",()=>activity.look());
    else if (i.sku==="rod") {
      if(s.bite) button(bar,"Stop fishing",()=>act("uncast"));
      else if(!s.mount && activity.near && !currentSeat()) button(bar,"Fish",()=>act("cast"));
    } else if (!["flint","egg","mint","sage","meat","sword","axe","gold","fish"].includes(i.sku) && (!finds[i.sku] || finds[i.sku][2])) {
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
    if(!s.mount&&!activity.inTower)button(bar, "Drop", () => transfer("drop",i));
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
  const max=item.mill?item.count:camp?(s.camps?.find(c=>c.id===item.camp)?.stones??item.count):item.sku==="log"||item.wild||item.food?1:drop?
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
    const key=i.sku;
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
  const key=JSON.stringify([trading,trading==null?null:[s.stock,s.offers],s.mount,s.leading,s.sleeping,!!boat.mine,!!boat.helm,s.hand,s.bag,s.started]);
  if(lastBag===key)return;
  lastBag=key;
  panel.replaceChildren();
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
    const b=card(grid,i,i.count||group.length,(active?"Stow":"Hold")+(mixed?" · mixed portions":""),()=>act(active?"stow":"hold",i.id));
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
    trading=null;audio.cue("bag",.7);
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
