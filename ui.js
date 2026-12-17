import { world, request, say } from "./network.js";
import { portion } from "./actors.js";
export const $ = (id) => document.getElementById(id);
const icons = {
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
    icons[k] +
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
  lastChat = 0;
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
        ale: "Ale",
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
          : "Partly eaten ") + (k === "apples" ? "apple" : k);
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
  busy = true;
  choice = null;
  $("items").hidden = true;
  $("actions").replaceChildren();
  try {
    await request(op, id);
  } finally {
    busy = false;
    draw();
  }
}
let sit, stand, currentSeat;
export function choose(a) {
  choice = a;
  $("items").hidden = true;
  draw();
}
export function draw() {
  let s = world.state;
  if (!s || busy) return;
  let bar = $("actions"),
    i = held(),
    a = choice;
  bar.replaceChildren();
  if (
    a?.sku &&
    !s[a.floor ? "floor" : "stock"].some((v) => (v.id || v) === a.id)
  )
    a = choice = null;
  if (a?.sku)
    button(
      bar,
      a.floor
        ? "Pick up " + label(a)
        : "Buy " + a.label + " (" + a.price + " gold coins)",
      () => act(a.floor ? "pickup" : "buy", a.id),
    );
  else if (a)
    button(bar, "Sit down", () => {
      choice = null;
      sit(a);
      draw();
    });
  if (a) button(bar, "Cancel", () => choose(null));
  else if (i) {
    if (i.sku !== "gold") {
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
    button(bar, "Drop", () => act("drop", i.id));
  }
  if (currentSeat() && !a)
    button(bar, "Stand", () => {
      stand();
      draw();
    });
  if (!$("items").hidden) bag();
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
  panel.innerHTML = "<strong>Inventory</strong>";
  for (let i of world.state.bag) {
    let active = i.id === world.state.hand,
      b = button(panel, label(i), () => act(active ? "stow" : "hold", i.id));
    b.insertAdjacentHTML(
      "afterbegin",
      icon(i.sku, portion(i, active ? world.state.started : null, world.now())),
    );
    b.classList.toggle("selected", active);
  }
}
export const bubbles = new Map();
export function speech(id, text) {
  let line = document.createElement("div"),
    el = document.createElement("div");
  line.textContent =
    (id === world.state.id ? "You" : "Traveller " + id.slice(0, 4)) +
    " · " +
    text;
  $("lines").append(line);
  if ($("lines").children.length > 3) $("lines").firstChild.remove();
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
export function ui(opts) {
  ({ sit, stand, currentSeat } = opts);
  $("bag").innerHTML = icon("bag");
  $("bag").onclick = () => {
    $("items").hidden = !$("items").hidden;
    choice = null;
    draw();
  };
  $("chat").onsubmit = (e) => {
    e.preventDefault();
    let m = $("message"),
      v = m.value.trim();
    if (!v || Date.now() - lastChat < 1500) return;
    if (say(v)) {
      lastChat = Date.now();
      m.value = "";
      m.blur();
    } else note("Nearby chat needs a connection");
  };
  setInterval(() => {
    counter();
    if (
      world.state?.started &&
      !busy &&
      held() &&
      world.now() - world.state.started >= held().remaining
    )
      act("read", "");
  }, 500);
}
