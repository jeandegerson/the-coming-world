import {finds} from "./gather.js";
import {audio} from "./audio.js";
import {homes} from "./life.js";
import {boat} from "./skiff.js";
import { activity } from "./outdoors.js";
import { world, request, say } from "./network.js";
import { portion } from "./actors.js";
export const $ = (id) => document.getElementById(id);
const shops={
  20:"Monastery garden",21:"Monastery kitchen",
  0:"Innkeeper",1:"Scribe",2:"Baker",
  3:"Fruit seller",4:"Cheesemonger",17:"Fisherman",
  38:"Baker",39:"Cheesemonger",40:"Smith",
  42:"Innkeeper",60:"Blacksmith"
};
activity.canTrade=id=>!!shops[id];
let trading=null;
const sprig=color=>'<g transform="rotate(23 32 32)"><path stroke="#9a9d61" stroke-width="3" d="M32 59V9"/><path fill="'+color+'" d="M31 46Q8 46 7 26Q27 25 31 46M33 40Q35 19 55 21Q56 39 33 40M31 29Q12 24 15 10Q31 11 31 29M32 23Q28 7 42 3Q47 17 32 23"/><path stroke="#e4b76e" stroke-width="4" d="M26 48H38"/></g>';
const icons = {
  flint:'<path fill="#525667" stroke="#aaa69a" d="M4 41L13 20 32 14 45 32 28 55 11 51Z"/><path fill="#969789" d="M13 20L31 15 20 37 5 41Z"/><path fill="none" stroke="#d6c9ad" stroke-width="6" d="M33 25Q22 18 34 10L56 16 49 47Q38 57 35 44"/>',
  egg:'<path fill="#c59464" d="M32 4C18 4 9 30 11 43C15 65 49 65 53 43C55 30 46 4 32 4"/><path fill="#f2dab0" d="M31 4C19 4 11 29 12 41Q18 57 39 48Q55 32 38 7Z"/><ellipse fill="#fff3d8" cx="24" cy="23" rx="4" ry="8" transform="rotate(20 24 23)"/><path stroke="#a27553" stroke-width="2" d="M19 39h2m6 5h2m10-12h2"/>',
  mint:sprig("#83ae65"),sage:sprig("#93a69a"),
  liqueur:'<path fill="#496034" stroke="#94a86c" stroke-width="2" d="M26 9H38V22Q57 33 49 55Q32 62 15 55Q7 33 26 22Z"/><path fill="#b48852" d="M25 4H39V12H25Z"/><path stroke="#ebbf65" stroke-width="3" d="M24 14H40M14 36H50"/><circle cx="32" cy="41" r="9" fill="#9c3524" stroke="#d79555"/><path fill="#ffe3a4" d="M32 35L35 41 32 47 29 41Z"/>',
  stew:'<path fill="#a5653e" d="M3 25H61Q56 56 32 56Q8 56 3 25"/><ellipse cx="32" cy="25" rx="28" ry="13" fill="#d2943c" stroke="#efd3a1" stroke-width="3"/><path fill="#678040" d="M17 25L26 17 31 26ZM34 30L46 21 47 30Z"/><circle cx="36" cy="20" r="4" fill="#a34323"/>',
  pie:'<ellipse fill="#844327" cx="32" cy="38" rx="25" ry="14"/><ellipse fill="#c07b36" cx="32" cy="32" rx="29" ry="15"/><ellipse fill="#e5ac57" cx="32" cy="28" rx="26" ry="14" stroke="#ffcf7d" stroke-width="3" stroke-dasharray="3 2"/><path stroke="#754024" stroke-width="3" d="M19 30l6-8m3 11 7-11m3 11 6-9"/>',
  log:'<g transform="rotate(-32 32 32)"><path fill="#77442c" d="M12 16H51V48H12Z"/><path fill="#a5663b" d="M10 18H52V25L12 30Z"/><path stroke="#462a21" stroke-width="3" d="M14 34h24m-9 8h22M24 23h18"/><ellipse fill="#deb477" stroke="#57311e" stroke-width="3" cx="12" cy="32" rx="10" ry="16"/><ellipse fill="none" stroke="#955634" stroke-width="2" cx="12" cy="32" rx="5" ry="10"/></g>',
  branch:'<path d="M6 54L21 31 15 21 23 26 28 23 36 23 50 5 54 7 42 24 57 20 59 23 39 30 31 30 14 60Z" fill="#66412a"/><path fill="#ac7946" d="M7 54L24 29 20 25 25 27 28 23 36 23 50 5 52 6 39 26 57 20 44 26 29 27 11 57Z"/><path d="M12 50L25 31M32 25L36 25 48 11" stroke="#d4a469" stroke-width="2"/><path fill="#f3cb88" d="M6 54L10 53 15 57 14 60 8 59Z"/>',
  stone:'<path fill="#696560" d="M3 39L13 21 31 10 51 17 62 36 54 48 28 54 9 48Z"/><path fill="#b6afa1" d="M3 39L13 21 31 10 51 17 44 32 21 40Z"/><path fill="#918a82" d="M44 32L51 17 62 36 54 45 32 48Z"/><path fill="#d5cbbb" d="M13 21L31 10 51 17 29 24 17 32Z"/><path fill="#857f77" d="M3 39L13 21 17 32 21 40 9 48Z"/>',
  feather:'<path fill="#e7d9b6" d="M11 49L13 29 19 35 19 23Q35 2 58 5L49 25 38 29 44 31 29 43Z"/><path fill="#a08c71" d="M11 49L58 5 49 25 38 29 44 31 29 43Z"/><path stroke="#f7e8c4" stroke-width="2" d="M5 58L49 13"/>',
  mushroom:'<path fill="#e6cfaa" d="M29 23L21 54Q34 61 43 53L36 23Z"/><path fill="#995335" d="M4 32Q30-17 60 32Q32 46 4 32"/><path fill="#c68250" d="M6 30Q23 4 38 14L25 17 16 29Z"/>',
  pear:'<path fill="#a8a04c" d="M25 16Q35 9 40 24L54 43Q53 60 30 58Q5 55 12 37Z"/><path fill="#ded275" d="M25 22L13 40 19 50 25 32Z"/><path stroke="#795436" stroke-width="4" d="M31 16L37 4"/>',

  meat:'<path d="M9 26Q15 5 33 12L52 22Q64 40 40 51Q14 60 9 26" fill="#9c4840" stroke="#ebc799" stroke-width="4"/><ellipse cx="26" cy="27" rx="6" ry="5" fill="#efddbc"/>',
  sword:'<g transform="rotate(44 32 32)"><path fill="#c3c6c6" stroke="#393639" d="M27 43V-1L32-9 37-1V43Z"/><path fill="#858893" d="M32-9L37-1V43H32Z"/><path stroke="#4a4951" stroke-width="2" d="M32 42V6"/><path stroke="#5c3626" stroke-width="7" d="M32 45V63"/><path stroke="#ba9165" stroke-width="6" stroke-dasharray="1 3" d="M32 46V63"/><path stroke="#88817b" stroke-width="4" d="M16 41L32 43 48 41"/><circle fill="#aaa7a0" stroke="#494746" cx="32" cy="65" r="5"/></g>',
  axe:'<g transform="rotate(34 24 22)"><path fill="#ae7044" stroke="#5d3821" stroke-width="2" d="M23 9h6v48h-7z"/><path fill="#90949a" stroke="#413830" stroke-width="2" d="M14 10h17l18-8q7 14 1 27l-19-9H14Z"/><path fill="#ede3c7" d="M45 5l4-3q7 14 1 27l-4-2q4-11-1-22"/></g>', 
  map:'<path fill="#e4c081" stroke="#794321" stroke-width="2" d="M4 13L22 6L42 14L59 8V51L42 57L22 49L4 55Z"/><path fill="none" stroke="#476f79" stroke-width="3" d="M32 11Q11 29 32 34T32 53"/><path stroke="#87572d" opacity=".5" d="M22 7V49M42 14V57"/><circle fill="#a42d1e" cx="43" cy="28" r="5"/>',
  rod: '<path fill="none" stroke="#ddaf69" stroke-width="4" d="M6 58Q26 8 52 6"/><path fill="none" stroke="#ede2ba" stroke-width="2" d="M52 6V50q-5 13-10 2"/><ellipse cx="52" cy="36" rx="5" ry="8" fill="#be5634"/>',
  fish: '<path fill="#9d4b39" d="M3 15L24 28V36L3 48L8 32Z"/><path fill="#86a08a" d="M15 29Q43 6 61 31Q44 57 15 36Z"/><path fill="#e6d3a3" d="M20 36Q41 42 60 31Q45 54 20 36"/><circle cx="48" cy="28" r="3" fill="#282222"/>',
  bag: '<path fill="#88512b" d="M23 19 16 7Q30 1 47 7L40 19Q71 54 38 58H23Q-5 52 23 19"/><path fill="#be8549" d="M24 21Q-2 55 31 54L35 22Z"/><path stroke="#edb967" stroke-width="4" d="M19 17H44"/><circle cx="32" cy="39" r="9" fill="#80522a" stroke="#dfac57"/><path fill="#ebbf74" d="M32 32 36 39 32 46 28 39Z"/>',
  gold: '<g fill="#e1aa49" stroke="#966329" stroke-width="3"><ellipse cx="24" cy="44" rx="20" ry="9"/><ellipse cx="24" cy="38" rx="20" ry="9"/><ellipse cx="24" cy="32" rx="20" ry="9"/><circle cx="40" cy="29" r="17"/><circle cx="40" cy="29" r="13"/></g><path fill="#fff0a2" d="M40 17 44 28 50 29 44 31 40 41 36 31 30 29 36 28Z"/>',
  bread:
    '<g transform="rotate(-24 32 32)"><ellipse fill="#9c5429" cx="32" cy="34" rx="30" ry="17"/><ellipse fill="#d79849" cx="32" cy="30" rx="28" ry="14"/><path fill="#f4c47b" d="M13 20Q21 19 23 37L18 35ZM26 16Q34 16 36 34L31 31ZM40 16Q48 20 49 33L45 30Z"/></g>',
  apples:
    '<path fill="#ab3c25" d="M32 18C-9 0 8 66 32 55 57 66 73 2 32 18"/><ellipse fill="#e37849" cx="19" cy="27" rx="5" ry="8"/><path stroke="#ad8550" stroke-width="3" d="M32 20 29 5"/><path fill="#8d9b51" d="M32 15Q38 1 53 5Q49 17 32 15"/>',
  cheese:'<path fill="#c78c3b" d="M5 22L38 14 59 23V43L26 53 5 43Z"/><path fill="#f4cf79" d="M5 22L38 14 59 23 26 33Z"/><path fill="#dfa84d" d="M26 33L59 23V43L26 53Z"/><path stroke="#ffe7a3" d="M6 23L26 33 58 24M26 33V51"/>',
  ale: '<path fill="none" stroke="#c19869" stroke-width="5" d="M44 21Q70 22 44 46"/><path fill="#91512b" d="M10 14H46V54H10Z"/><path stroke="#dfa967" stroke-width="2" d="M18 17V51M31 17V51"/><path stroke="#b4a287" stroke-width="5" d="M9 18H47M9 49H47"/><ellipse fill="#f8dda7" cx="28" cy="14" rx="19" ry="6"/>',
};
icons.cookedMeat=icons.meat.replace("#9c4840","#97552a").replace("#efddbc","#dfaf72")+
  '<path stroke="#4b291d" stroke-width="3" d="M29 17L17 35M41 19L24 44M51 25L37 45"/>';
icons.cookedFish=icons.fish.replace("#86a08a","#ba7c39").replace("#9d4b39","#794127")+
  '<path stroke="#583322" stroke-width="2" d="M30 23l-5 11m13-13-6 14m13-14-6 14"/>';
function botanical(k){
  const leaves='<path fill="#7e9647" d="M32 18Q7 25 6 6Q21 4 32 18Q44 2 57 8Q52 24 32 18"/>';
  if(["blackberry","grapes","strawberry"].includes(k)){
    const color={blackberry:"#40364d",grapes:"#815484",strawberry:"#b6402c"}[k];
    return leaves+[[19,24],[34,22],[47,26],[23,38],[40,39],[32,50],[32,31]].map(([x,y])=>
      `<circle cx="${x}" cy="${y}" r="9" fill="${color}" stroke="#291d21"/><circle cx="${x-3}" cy="${y-3}" r="2" fill="#ffe9c5" opacity=".55"/>`).join("");
  }
  if(k==="chamomile"||k==="flower")
    return [[14,26],[45,24],[31,14]].map(([x,y],j)=>
      `<path stroke="#819249" stroke-width="3" d="M32 60L${x} ${y}"/><g transform="translate(${x} ${y})" fill="${k==="chamomile"?"#fff1cc":["#be788a","#a593cb","#f1cb91"][j]}">`+
      [0,60,120].map(a=>`<ellipse rx="4" ry="13" transform="rotate(${a})"/>`).join("")+'<circle r="5" fill="#daa53d"/></g>').join("");
  return '<g transform="rotate(24 32 32)"><path fill="#a45a2f" d="M13 24Q32 0 51 24Q53 51 32 59Q10 50 13 24"/><path fill="#d79453" d="M17 25Q15 43 30 51L25 25Z"/>'+
    (k==="acorn"?'<path fill="#756139" d="M8 26Q9 10 30 10V4H36V11Q53 12 56 26Z"/>':k==="hazelnut"?leaves:'<path fill="#e1b379" d="M13 26Q31 17 51 26L32 6Z"/>')+'</g>';
}
function icon(k, f = 1) {
  return (
    '<svg viewBox="0 0 64 64" aria-hidden="true">' +
    (icons[k] || botanical(k)) +
    (f < 1
      ? '<rect fill="#130e0be0" x="' +
        (f * 56 + 4) +
        '" width="64" height="64"/><rect y="60" width="' +
        64 * f +
        '" height="3" fill="#e9bf79"/>'
      : "") +
    "</svg>"
  );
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
function label(i) {
  let s = world.state,
    f = portion(i, s.hand === i.id ? s.started : null, world.now()),
    k = i.sku;
  return f === 1
    ? {
        ...Object.fromEntries(Object.entries(finds).map(([key,v])=>[key,v[0]])),cookedFish:"Cooked fish",cookedMeat:"Cooked meat",flint:"Flint and steel",egg:"Raw egg",mint:"Mint",sage:"Sage",stew:"Garden stew",liqueur:"Herbal liqueur",pie:"Meat pie",meat:"Raw meat",sword:"Sword",axe:"Axe",map:"World map",rod:"Fishing rod", fish:"River trout", ale: "Ale",
        apples: "Apple",
        bread: "Bread",
        gold: "Gold × " + i.count,
        cheese: "Cheese",
      }[k]
    : (f >= 0.38 && f <= 0.62
        ? (k === "ale"||k==="liqueur")
          ? "Half-full "
          : "Half-eaten "
        : (k === "ale"||k==="liqueur")
          ? "Partly drunk "
          : "Partly eaten ") + (k==="cookedFish"?"cooked fish":k==="cookedMeat"?"cooked meat":k==="liqueur"?"herbal liqueur":k==="stew"?"garden stew":k==="pie"?"meat pie":finds[k]?.[0] || k);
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
    const ok=await request(op, id);
    const s=world.state;
    if(ok && (op==="read" ? !!s.chest :
      op==="open" || op==="close" ? !!s.doors?.[id]!==!!old.doors?.[id] :
      op==="fish" ? s.bag.length>old.bag.length :
      s.rev>old.rev || ["board","leave","standboat","sitboat","cross"].includes(op)))audio.cue(op);
    if(ok&&op==="cook")note("Cooking · 10 seconds");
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
    if(op==="fish" && s.bag.length>old.bag.length) note("River trout caught and stored");
    if(op==="fish" && s.bite===old.bite) await request("uncast");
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
  if(a?.person!=null&&!shops[a.person])a=null;
  if(!a&&!choice)return;
  choice=a;
  draw();
}
export function choose(a) {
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
  const key = JSON.stringify([activity.campTask,a, s.loads?.[a?.coffer??homes[a?.chest]?.id],activity.inTower, activity.bell, s.ferry?.east,s.ferry?.departed, s.doors?.[a?.door], i?.id, s.started, s.leading, s.mount, s.sleeping, boat.mine, boat.crew.length, boat.helm, !!s.bite, activity.near, !!currentSeat()]);
  if (key === lastBar) {
    counter();
    return;
  }
  lastBar = key;
  bar.replaceChildren();

  if(activity.campTask){
    part(bar,"small","",activity.campTask+"…");
    button(bar,"Cancel",activity.cancelCamp);
    return;
  }
  if(s.sleeping){
    button(bar,"Wake up",()=>act("wake"));
    return;
  }
  if(boat.mine){
    const title=document.createElement("small");
    title.textContent=boat.helm?"Steering · "+boat.crew.length+"/3 aboard":"Passenger";
    bar.append(title);
    button(bar,boat.mine.sit?"Stand":"Sit",()=>act(boat.mine.sit?"standboat":"sitboat"));
    button(bar,"Leave boat",()=>{
      const shore=activity.shore();
      if(!shore) return note("Move alongside the bank or jetty");
      act("leave",JSON.stringify(shore));
    });
    return;
  }
  if(s.leading){
    button(bar,"Release horse",()=>act("release"));
    return;
  }
  if (s.mount) {
    button(bar,"Dismount",()=> {
      if (activity.landing()) act("dismount");
      else note("Find open ground to dismount");
    });
    if(!i)return;
    a=choice=null;
  }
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
  if(a?.ring)button(bar,"Ring bell",()=>activity.ring());
  else if(a?.tree){
    if(i?.sku==="axe")button(bar,"Chop tree",()=>{choose(null);activity.chop(a)});
  }else if(a?.animal!=null){
    const pet=a.kind==="cat"||a.kind==="dog";
    const food=pet?["fish"]:a.kind==="hen"?["bread","strawberry"]:["apples","pear"];
    const touch=event=>{choose(null);activity.touchAnimal(a.animal,event);};
    if(pet)button(bar,"Pet",()=>touch("pet"));
    if(!s.started&&food.includes(i?.sku))button(bar,"Feed",()=>touch("offer"));
    else if(!pet)a=choice=null;
  }
  else if(a?.build){
    const count=k=>s.bag.filter(o=>o.sku===k).length;
    if(count("log")>=2&&count("branch")>=3&&count("stone")>=5)
      button(bar,"Build campfire",()=>activity.startCamp("build"));
    else part(bar,"small","","Logs "+count("log")+"/2 · Branches "+count("branch")+"/3 · Stones "+count("stone")+"/5");
  }
  else if(a?.camp!=null&&!currentSeat()&&!s.started){
    const id=a.camp,run=op=>act(op,String(id)),hot=a.phase==="burning"||a.phase==="embers";
    if(a.phase==="wood"){
      if(i?.sku==="flint")button(bar,"Light fire",()=>activity.startCamp("ignite",id));
      else part(bar,"small","","Hold flint and steel to light");
    }else if(i?.sku==="log")button(bar,"Add log",()=>run("fuel"));
    if(a.phase==="burning"&&["fish","meat"].includes(i?.sku))button(bar,"Cook "+i.sku,()=>run("cook"));
    if(hot&&!i){
      button(bar,"Warm hands",()=>activity.startCamp("warm",id));
      if(a.sit)button(bar,"Sit",()=>sit(activity.campSeat(id)));
      button(bar,"Extinguish",()=>run("douse"));
    }else if(!hot&&!i)button(bar,"Dismantle",()=>run("clearcamp"));
  }
  else if(a?.fire!=null){
    if(a.food){
      if(a.seconds>0)part(bar,"small","cooking","Cooking "+(a.food==="cookedFish"?"fish":"meat")+" · "+a.seconds+" s");
      else button(bar,"Pick up "+(a.food==="cookedFish"?"cooked fish":"cooked meat"),()=>act("pickup",a.id));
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
  else if(a?.practice){
    button(bar,"Practise",()=>activity.practice(true));
    button(bar,"Duel",()=>activity.practice(false));
  }
  else if(a?.horse){
    button(bar,"Mount",()=>enter("mount",a.horse));
    button(bar,"Lead horse",()=>enter("lead",a.horse));
  }
  else if(shops[a?.person]&&!home?.worker?.asleep)
    button(bar,"Trade",()=>{
      if(!activity.atShop(a.person))return note("Move closer to the merchant");
      choose(null);receipt="";trading=a.person;lastBag=null;$("items").hidden=false;bag();
    });
  else if(a?.sku && a.floor)
    button(bar,(a.wild?"Gather ":"Pick up ")+label(a)+(a.pile>1?" · "+a.pile+" in pile":""),()=>act("pickup",a.id));
  else if (a && !home && a.camp==null)
    button(bar, "Sit down", () => {
      choice = null;
      sit(a);
      if(currentSeat())audio.cue("wood",.65);
      draw();
    });

  // Keep every button for one source together, including on narrow displays.
  const panel=bar;
  function nextRow(){
    if(!panel.children.length)return panel;
    if(panel.children[0].className!=="actionRow"){
      const first=document.createElement("div");
      first.className="actionRow";
      const controls=Array.from(panel.children);
      panel.replaceChildren();
      for(const control of controls)first.append(control);
      panel.append(first);
    }
    const row=document.createElement("div");
    row.className="actionRow";
    panel.append(row);
    return row;
  }
  if (i) {
    bar=nextRow();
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
    }else if(i.sku==="map") button(bar,"Look at map",()=>activity.look());
    else if (i.sku==="rod") {
      if(s.bite) button(bar,"Stop fishing",()=>act("uncast"));
      else if(!s.mount && activity.near && !currentSeat()) button(bar,"Fish",()=>act("cast"));
    } else if (!["flint","egg","mint","sage","meat","sword","axe","gold","fish"].includes(i.sku) && (!finds[i.sku] || finds[i.sku][2])) {
      let drink = i.sku === "ale"||i.sku==="liqueur",
        text = document.createElement("small");
      text.id = "timer";
      bar.append(text);
      counter();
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
    if(!s.mount&&!activity.inTower)button(bar, "Drop", () => act("drop", i.id));
  }
  if (currentSeat() && (!a||a.camp!=null||a.fire>=1000))
    button(nextRow(), "Stand", () => {
      stand();
      audio.cue("cloth");
      draw();
    });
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
    label(i) +
    " · " +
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
function groups(s){
  const groups=new Map();
  for(const i of s.bag){
    if(i.sku==="gold")continue;
    const key=i.sku+":"+i.remaining;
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
    const i=group.find(o=>o.id!==s.hand)||group[0];
    offer(right,i,group.length,offers.find(row=>row[1]===i.sku)?.[3],true);
  }
}
function bag() {
  const panel=$("items"),s=world.state;
  const key=JSON.stringify([trading,trading==null?null:[s.stock,s.offers],s.mount,s.leading,s.sleeping,!!boat.mine,s.hand,s.bag,s.started]);
  if(lastBag===key)return;
  lastBag=key;
  panel.replaceChildren();
  panel.className=trading!=null?"market":"pack";
  const head=part(panel,"header","ledger");
  part(head,"strong","",trading!=null?"Trade":"Inventory");
  const gold=(s.bag.find(i=>i.sku==="gold")?.count||0)-(s.hand==="gold"?1:0);
  part(head,"span","balance",gold+" gold");
  button(head,"Close",()=>choose(null));
  if(trading!=null)return market(panel,s,gold);
  const grid=part(panel,"div","shelves");
  for(const group of groups(s).concat(s.bag.filter(i=>i.sku==="gold").map(i=>[i]))){
    const i=group.find(o=>o.id===s.hand)||group[0],active=i.id===s.hand;
    const b=card(grid,i,i.count||group.length,active?"Stow":"Hold",()=>act(active?"stow":"hold",i.id));
    b.disabled=!!s.leading||!!s.sleeping||!!boat.mine;
  }
  if(!s.bag.length)part(grid,"small","","Empty bag");
}
export const bubbles = new Map();
export function speech(id, text, distance=0) {
  audio.chat(id,text,distance);
  logLine((id===world.state.id?"You · ":"")+text);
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
    if (world.state?.bite && !busy && !document.hidden && world.now()>world.state.bite+250)
      act(world.now()>world.state.bite+60000 ? "uncast":"fish");
    if (
      world.state?.started &&
      !busy &&
      held() &&
      world.now() - world.state.started >= held().remaining
    )
      act("read", "");
  }, 500);
}
