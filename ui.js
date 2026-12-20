import {finds} from "./gather.js";
import {audio} from "./audio.js";
import {homes} from "./life.js";
import {boat} from "./skiff.js";
import { activity } from "./outdoors.js";
import { world, request, say } from "./network.js";
import { portion } from "./actors.js";
export const $ = (id) => document.getElementById(id);
const shops={
  0:["Innkeeper","ale",3],1:["Scribe","map",5],2:["Baker","bread",2],
  3:["Fruit seller","apples",2],4:["Cheesemonger","cheese",3],17:["Fisherman","rod",5],
  38:["Baker","bread",2],39:["Cheesemonger","cheese",3],40:["Smith","axe",10],
  42:["Innkeeper","ale",3],60:["Blacksmith","axe",10]
};
activity.canTrade=id=>!!shops[id];
let trading=null;
const icons = {
  meat:'<path d="M9 26Q15 5 33 12L52 22Q64 40 40 51Q14 60 9 26" fill="#9c4840" stroke="#ebc799" stroke-width="4"/><ellipse cx="26" cy="27" rx="6" ry="5" fill="#efddbc"/>',
  sword:'<path fill="#dbd9c5" stroke="#645548" d="M14 44L47 8L59 5L56 17L21 51Z"/><path fill="#929291" d="M59 5L56 17L21 51L18 47Z"/><path stroke="#daaa58" stroke-width="5" d="M8 37L28 57M18 47L6 59"/>',
  axe:'<g transform="rotate(34 24 22)"><path fill="#ae7044" stroke="#5d3821" stroke-width="2" d="M23 9h6v48h-7z"/><path fill="#90949a" stroke="#413830" stroke-width="2" d="M14 10h17l18-8q7 14 1 27l-19-9H14Z"/><path fill="#ede3c7" d="M45 5l4-3q7 14 1 27l-4-2q4-11-1-22"/></g>', 
  map:'<path fill="#e4c081" stroke="#794321" stroke-width="2" d="M4 13L22 6L42 14L59 8V51L42 57L22 49L4 55Z"/><path fill="none" stroke="#476f79" stroke-width="3" d="M32 11Q11 29 32 34T32 53"/><path stroke="#87572d" opacity=".5" d="M22 7V49M42 14V57"/><circle fill="#a42d1e" cx="43" cy="28" r="5"/>',
  rod: '<path fill="none" stroke="#ddaf69" stroke-width="4" d="M6 58Q26 8 52 6"/><path fill="none" stroke="#ede2ba" stroke-width="2" d="M52 6V50q-5 13-10 2"/><ellipse cx="52" cy="36" rx="5" ry="8" fill="#be5634"/>',
  fish: '<path fill="#86a08a" d="M4 16L20 26Q43 6 61 31Q44 57 20 38L4 48Z"/><path fill="#e6d3a3" d="M20 36Q41 42 60 31Q45 54 20 36"/><circle cx="48" cy="28" r="3" fill="#282222"/>',
  bag: '<path fill="#88512b" d="M23 19 16 7Q30 1 47 7L40 19Q71 54 38 58H23Q-5 52 23 19"/><path fill="#be8549" d="M24 21Q-2 55 31 54L35 22Z"/><path stroke="#edb967" stroke-width="4" d="M19 17H44"/><circle cx="32" cy="39" r="9" fill="#80522a" stroke="#dfac57"/><path fill="#ebbf74" d="M32 32 36 39 32 46 28 39Z"/>',
  gold: '<g fill="#e1aa49" stroke="#966329" stroke-width="3"><ellipse cx="24" cy="44" rx="20" ry="9"/><ellipse cx="24" cy="38" rx="20" ry="9"/><ellipse cx="24" cy="32" rx="20" ry="9"/><circle cx="40" cy="29" r="17"/><circle cx="40" cy="29" r="13"/></g><path fill="#fff0a2" d="M40 17 44 28 50 29 44 31 40 41 36 31 30 29 36 28Z"/>',
  bread:
    '<g transform="rotate(-24 32 32)"><ellipse fill="#9c5429" cx="32" cy="34" rx="30" ry="17"/><ellipse fill="#d79849" cx="32" cy="30" rx="28" ry="14"/><path fill="#f4c47b" d="M13 20Q21 19 23 37L18 35ZM26 16Q34 16 36 34L31 31ZM40 16Q48 20 49 33L45 30Z"/></g>',
  apples:
    '<path fill="#ab3c25" d="M32 18C-9 0 8 66 32 55 57 66 73 2 32 18"/><ellipse fill="#e37849" cx="19" cy="27" rx="5" ry="8"/><path stroke="#ad8550" stroke-width="3" d="M32 20 29 5"/><path fill="#8d9b51" d="M32 15Q38 1 53 5Q49 17 32 15"/>',
  cheese:
    '<path fill="#d59a46" d="M6 31 44 12 58 29V50L6 54Z"/><path fill="#ffdc88" d="M6 31 44 12Q56 18 58 29Z"/><g fill="#a56832"><circle cx="25" cy="38" r="4"/><circle cx="44" cy="44" r="5"/></g>',
  ale: '<path fill="none" stroke="#c19869" stroke-width="5" d="M44 21Q70 22 44 46"/><path fill="#91512b" d="M10 14H46V54H10Z"/><path stroke="#dfa967" stroke-width="2" d="M18 17V51M31 17V51"/><path stroke="#b4a287" stroke-width="5" d="M9 18H47M9 49H47"/><ellipse fill="#f8dda7" cx="28" cy="14" rx="19" ry="6"/>',
};
function icon(k, f = 1) {
  return (
    '<svg viewBox="0 0 64 64" aria-hidden="true">' +
    (icons[k] || '<text x="32" y="49" text-anchor="middle" font-size="44">'+(finds[k]?.[1]||"·")+'</text>') +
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
export function note(s) {
  $("note").textContent = s;
  clearTimeout(timer);
  timer = setTimeout(() => ($("note").textContent = ""), 2800);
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
        ...Object.fromEntries(Object.entries(finds).map(([key,v])=>[key,v[0]])),meat:"Raw meat",sword:"Sword",axe:"Axe",map:"World map",rod:"Fishing rod", fish:"River trout", ale: "Ale",
        apples: "Apple",
        bread: "Bread",
        gold: "Gold × " + i.count,
        cheese: "Cheese",
      }[k]
    : (f >= 0.38 && f <= 0.62
        ? k === "ale"
          ? "Half-full "
          : "Half-eaten "
        : k === "ale"
          ? "Partly drunk "
          : "Partly eaten ") + (finds[k]?.[0] || k);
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
    if(ok&&op==="trade")note(id.startsWith("17:sellfish:")?"Sold trout · +3 gold":"Purchased · "+label({sku:id.split(":")[1],remaining:180000}));
    if(ok&&op==="store")note("Log stored in chest");
    if(ok&&op==="take")note("Carrying a log");
    if(op==="pickup" && id.startsWith("wild:") && s.hand!==old.hand)activity.gathered=performance.now();
    if((op==="trade"||op==="buy" || op==="map" || op==="rod") && s.rev!==old.rev && s.rev>old.rev) activity.sale?.();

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
  const key = JSON.stringify([a, s.loads?.[a?.coffer??homes[a?.chest]?.id],activity.gallop, activity.inTower, activity.bell, s.ferry?.east,s.ferry?.departed, s.doors?.[a?.door], i?.id, s.started, s.leading, s.mount, s.sleeping, boat.mine, boat.crew.length, boat.helm, !!s.bite, activity.near, !!currentSeat()]);
  if (key === lastBar) {
    counter();
    return;
  }
  lastBar = key;
  bar.replaceChildren();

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
    if(!i)button(bar,activity.gallop?"Trot":"Gallop",()=>{
      activity.gallop=!activity.gallop;
      draw();
    });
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
  else if(a?.fire!=null){
    if(i?.sku==="log" && !currentSeat())button(bar,"Add log",()=>{activity.feed(a.fire);choose(null);});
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
  else if(a?.practice)button(bar,"Duel",activity.practice);
  else if(a?.horse){
    button(bar,"Mount",()=>enter("mount",a.horse));
    button(bar,"Lead horse",()=>enter("lead",a.horse));
  }
  else if(shops[a?.person]&&!home?.worker?.asleep)
    button(bar,"Trade",()=>{
      if(!activity.atShop(a.person))return note("Move closer to the merchant");
      choose(null);trading=a.person;lastBag=null;$("items").hidden=false;bag();
    });
  else if(a?.sku && a.floor)
    button(bar,(a.wild?"Gather ":"Pick up ")+label(a)+(a.pile>1?" · "+a.pile+" in pile":""),()=>act("pickup",a.id));
  else if (a && !home)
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
    } else if (!["meat","sword","axe","gold","fish"].includes(i.sku) && (!finds[i.sku] || finds[i.sku][2])) {
      let drink = i.sku === "ale",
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
  if (currentSeat() && !a)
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
function bag() {
  let panel = $("items");
  const key = JSON.stringify([
    trading, trading==null?null:world.state.stock,world.state.mount, world.state.leading, world.state.sleeping, !!boat.mine,
    world.state.hand,
    world.state.bag,
    world.state.started,
  ]);
  if (lastBag === key) return;
  lastBag = key;
  if(trading!=null){
    const id=trading,[name,sku,price]=shops[id],s=world.state;
    const gold=(s.bag.find(i=>i.sku==="gold")?.count||0)-(s.hand==="gold"?1:0);
    const stock=["map","rod","axe"].includes(sku)?null:s.stock.filter(k=>k.startsWith(sku+"-")&&(Number(k.split("-")[1])>=80)===(id>=36)).length;
    panel.innerHTML="<strong>Trade · "+name+"</strong><strong>"+gold+" gold available</strong>";
    const entry=button(panel,label({sku,remaining:180000})+" · "+price+" gold"+(stock==null?"":" · "+stock+" left"),()=>{
      if(!activity.atShop(id)){choose(null);return note("The merchant has moved away")}
      act("trade",id+":"+sku);
    });
    entry.insertAdjacentHTML("afterbegin",icon(sku));
    entry.disabled=stock===0||gold<price;
    entry.style.gridColumn="1/-1";
    if(sku==="ale"){
      const meat=button(panel,"Raw meat · 2 gold",()=>{
        if(!activity.atShop(id)){choose(null);return note("Move closer to the merchant")}
        act("trade",id+":meat");
      });
      meat.insertAdjacentHTML("afterbegin",icon("meat"));
      meat.disabled=gold<2;meat.style.gridColumn="1/-1";
    }
    if(sku==="axe"||id===17){
      const fish=s.bag.filter(o=>o.sku==="fish");
      const sale=id===17;
      const extra=button(panel,sale?"Sell trout · 3 gold ("+fish.length+" owned)":"Sword · 20 gold",()=>{
        if(!activity.atShop(id)){choose(null);return note("Move closer to the merchant")}
        act("trade",sale?"17:sellfish:"+fish[0].id:id+":sword");
      });
      extra.insertAdjacentHTML("afterbegin",icon(sale?"fish":"sword"));
      extra.disabled=sale?!fish.length:gold<20;
      extra.style.gridColumn="1/-1";
    }
    button(panel,"Close",()=>choose(null));
    return;
  }
  panel.innerHTML = "<strong>Inventory</strong>";
  for (let i of world.state.bag) {
    let active = i.id === world.state.hand,
      b = button(panel, label(i), () => act(active ? "stow" : "hold", i.id));
    b.disabled=!!world.state.leading || !!world.state.sleeping || !!boat.mine;
    b.insertAdjacentHTML(
      "afterbegin",
      icon(i.sku, portion(i, active ? world.state.started : null, world.now())),
    );
    b.classList.toggle("selected", active);
  }
}
export const bubbles = new Map();
export function speech(id, text, distance=0) {
  audio.chat(id,text,distance);
  let line = document.createElement("div"),
    el = document.createElement("div");
  line.textContent = (id===world.state.id?"You · ":"")+text;
  $("lines").append(line);
  if ($("lines").children.length > 3) $("lines").firstChild.remove();
  $("lines").scrollTop=$("lines").scrollHeight;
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
  setTimeout(() => line.remove(), 12000);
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
