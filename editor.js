import { toursPlan, toursPalette, dimensions } from "./tours.js";
const params = new URLSearchParams(location.search),
  tours = params.get("editor") === "tours";
import * as T from "./town.js";
import { V, solids, sites, bake, renderer, lighting } from "./render.js";
import { actors, traveler } from "./actors.js";
import { draftStore } from "./network.js";

const $ = (id) => document.getElementById(id),
  B = BABYLON,
  canvas = $("view");
$("menu").hidden = true;
document.body.insertAdjacentHTML(
  "beforeend",
  `<div id="studio">
<nav><a href="./">Game</a><button id="undo">Undo</button><button id="redo">Redo</button><button id="save">Save</button><button id="load">Load</button><button id="walk" class="accent">Walk</button></nav>
<div id="aim">+</div><output id="hint">Opening the valley…</output><div id="mark" hidden></div>
<section><select id="tool" aria-label="Tool"><option>Move</option><option>Pan</option><option>Place</option><option>Raise</option><option>Lower</option><option>Road</option><option>Cobbles</option><option>River</option><option>Erase</option><option>Light</option><option>File</option></select><span id="files" hidden><button id="export">Export</button> <button id="import">Import</button><input hidden type="file" id="source" accept=".json,application/json"></span>
<select id="kind" aria-label="Object" hidden></select>
<label id="brush" hidden>Width <input type="range" id="size" min="2" max="44" value="8"><span id="meters"></span></label>
<label id="lamp" hidden>Light <input type="range" id="light" min="40" max="205" value="110"></label>
<span id="selection" hidden><button id="rotate">Rotate</button> <button id="smaller">−</button> <button id="larger">+</button> <button id="copy">Copy</button> <button id="remove">Delete</button></span>
</section><footer><button id="plus" aria-label="Zoom in">+</button><button id="minus" aria-label="Zoom out">−</button><button id="home" aria-label="Village">⌂</button><button id="all" aria-label="Whole map">◇</button></footer></div>`,
);
const engine = new B.Engine(canvas, true),
  scene = new B.Scene(engine),
  cam = new B.FreeCamera("Survey", V(), scene);
cam.inputs.clear();
scene.detachControl();
scene.clearColor = new B.Color4(0.259, 0.278, 0.357, 1);
const pixels = new Uint8Array(1024 * 1024 * 4);
function clear() {
  pixels.fill(0);
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = 128;
    pixels[i + 3] = 255;
  }
}
clear();
const tex = B.RawTexture.CreateRGBATexture(
  pixels,
  1024,
  1024,
  scene,
  false,
  false,
  B.Texture.BILINEAR_SAMPLINGMODE,
);
tex.wrapU = tex.wrapV = B.Texture.CLAMP_ADDRESSMODE;
const shade = renderer(scene, tex);
T.town(true);
const count = sites.length;
T.palette();
toursPalette();
bake();
const walker = traveler("ab01cd34");
const catalogue = sites.slice(count),
  kind = $("kind"),
  tool = $("tool");
for (const s of catalogue) kind.add(new Option(s.kind, s.kind));
const initial = tours
  ? toursPlan()
  : {
      objects: sites
        .slice(0, count)
        .map(({ x, z }, source) => ({ x, z, source, scale: 1, angle: 0 })),
      strokes: [],
      light: 1.1,
    };
for (const s of sites) s.root.setEnabled(false);
const storage = tours ? "tcw.atlas.tours.1" : "tcw.atlas.1",
  past = [],
  future = [],
  roots = new Map(),
  keys = new Set();
let plan = initial,
  chosen = null,
  cx = 0,
  cz = 26,
  span = tours ? 114 : 200,
  walking = false,
  yaw = tours ? -0.08 : 0,
  pitch = tours ? -0.114 : 0.18,
  position = V(),
  revision = 0,
  secret,
  dirty = false;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)),
  radius = {
    ...Object.fromEntries(
      Object.entries(dimensions).map(([k, d]) => [k, Math.max(...d)]),
    ),
    House: 4.2,
    Fir: 2.6,
    Oak: 3.3,
    Lamp: 0.55,
    Fence: 1.6,
    Barrel: 0.55,
    Bench: 1.3,
    Rock: 1,
  };
function info(t) {
  $("hint").hidden = false;
  $("hint").textContent = t;
}
function index(x, z) {
  return 4 * ((Math.round(z) + 512) * 1024 + Math.round(x) + 442);
}
function relief(x, z) {
  return (pixels[index(x, z)] - 128) * 0.125;
}
function stamp(s, x, z) {
  const r = s.width / 2;
  for (let i = Math.floor(x - r); i <= x + r; i++)
    for (let j = Math.floor(z - r); j <= z + r; j++) {
      const d = Math.hypot(x - i, z - j) / r;
      if (d > 1) continue;
      const k = index(i, j);
      if (s.type === "Raise" || s.type === "Lower")
        pixels[k] = clamp(
          pixels[k] +
            (s.type === "Raise" ? 1 : -1) * Math.round(8 * (1 - d * d) ** 2),
          12,
          244,
        );
      else {
        pixels[k + 3] = s.type === "Cobbles" ? 0 : 255;
        pixels[k + 1] = s.type === "Road" ? 255 : 0;
        pixels[k + 2] = s.type === "River" ? 255 : 0;
        if (s.type === "Erase") pixels[k] = 128;
      }
    }
}
function dot(s, x, z) {
  const [a, b] = s.points.at(-1) || [x, z],
    d = Math.hypot(x - a, z - b),
    steps = Math.max(1, Math.ceil(d / Math.max(0.5, s.width * 0.18)));
  for (let i = 1; i <= steps; i++)
    stamp(s, a + ((x - a) * i) / steps, b + ((z - b) * i) / steps);
  s.points.push([x, z]);
  dirty = true;
}
function rebuild() {
  clear();
  for (const s of plan.strokes) {
    const copy = { ...s, points: [] };
    for (const p of s.points) dot(copy, ...p);
  }
  for (const root of roots.values()) root.dispose();
  roots.clear();
  chosen = null;
  dirty = true;
  for (const o of plan.objects) place(o);
  $("light").value = plan.light * 100;
  controls();
}
function place(o) {
  let root = roots.get(o);
  if (!root) {
    root = sites[o.source].root.clone("Study");
    root.setEnabled(true);
    roots.set(o, root);
  }
  root.position.set(o.x, T.height(o.x, o.z), o.z);
  root.rotation.y = o.angle;
  root.scaling.setAll(o.scale);
}
function snapshot() {
  return JSON.stringify(plan);
}
function remember(before) {
  if (before === snapshot()) return;
  past.push(before);
  if (past.length > 35) past.shift();
  future.length = 0;
  persist();
}
function persist() {
  try {
    localStorage.setItem(storage, JSON.stringify({ secret, revision, plan }));
  } catch {
    info("Device storage full · Save to cloud");
  }
  controls();
}
function history(from, to) {
  if (!from.length) return;
  to.push(snapshot());
  plan = JSON.parse(from.pop());
  rebuild();
  persist();
  info("Draft updated");
}
function controls() {
  $("undo").disabled = !past.length;
  $("redo").disabled = !future.length;
  $("selection").hidden = !chosen || tool.value !== "Move";
  kind.hidden = tool.value !== "Place";
  $("files").hidden = tool.value !== "File";
  $("brush").hidden = ![
    "Raise",
    "Lower",
    "Road",
    "Cobbles",
    "River",
    "Erase",
  ].includes(tool.value);
  $("lamp").hidden = tool.value !== "Light";
  $("meters").textContent = $("size").value + " m";
}
function select(o) {
  chosen = o;
  controls();
  info(
    o
      ? sites[o.source].kind +
          " · " +
          Math.round(o.x) +
          " E, " +
          Math.round(o.z) +
          " N · " +
          o.scale.toFixed(2) +
          "×"
      : "Drag empty ground to pan · pinch to zoom",
  );
}
function change(fn) {
  if (!chosen) return;
  const before = snapshot();
  fn(chosen);
  if (chosen) place(chosen);
  remember(before);
  select(chosen);
}
$("rotate").onclick = () => change((o) => (o.angle += Math.PI / 12));
$("larger").onclick = () =>
  change((o) => (o.scale = Math.min(4, o.scale * 1.12)));
$("smaller").onclick = () =>
  change((o) => (o.scale = Math.max(0.25, o.scale / 1.12)));
$("copy").onclick = () =>
  change((o) => {
    if (plan.objects.length >= 500) return;
    chosen = {
      ...o,
      x:
        o.x +
        (o.x > 425 ? -1 : 1) *
          Math.min(14, 2 * radius[sites[o.source].kind] * o.scale + 1),
    };
    plan.objects.push(chosen);
  });
$("remove").onclick = () =>
  change((o) => {
    roots.get(o).dispose();
    roots.delete(o);
    plan.objects.splice(plan.objects.indexOf(o), 1);
    chosen = null;
  });
$("undo").onclick = () => history(past, future);
$("redo").onclick = () => history(future, past);
$("size").oninput = controls;
let lightBefore;
$("light").oninput = (e) => {
  lightBefore ??= snapshot();
  plan.light = e.target.value / 100;
};
$("light").onchange = () => {
  remember(lightBefore ?? snapshot());
  lightBefore = null;
};
tool.onchange = () => {
  $("size").min = ["Raise", "Lower"].includes(tool.value) ? 10 : 2;
  chosen = null;
  controls();
  info(
    {
      Move: "Drag a house or tree · empty ground pans",
      File: "Transfer a draft as JSON · private save key excluded",
      Pan: "Drag to pan · pinch to zoom",
      Place: "Tap the ground to place an object",
      Light: "Preview the light in real time",
      Erase: "Brush away draft terrain, roads and water",
    }[tool.value] || "Drag to paint · two fingers to navigate",
  );
};
const pointers = new Map();
let drag,
  pinch,
  joy = [0, 0],
  look;
function zoom(n) {
  span = clamp(n, 20, Math.max(900, (840 * innerHeight) / innerWidth));
}
function center(x, z) {
  cx = clamp(x, -300, 440);
  cz = clamp(z, -360, 360);
}
$("plus").onclick = () => zoom(span * 0.67);
$("minus").onclick = () => zoom(span * 1.5);
$("home").onclick = () => {
  center(0, 26);
  zoom(tours ? 114 : 200);
};
$("all").onclick = () => {
  center(70, 0);
  zoom(Math.max(780, (800 * innerHeight) / innerWidth));
};
const ratio = () => span / innerHeight;
function world(x, y) {
  return [
    cx + (x - innerWidth / 2) * ratio(),
    cz - (y - innerHeight / 2) * ratio(),
  ];
}
function touch(e) {
  return [e.clientX, e.clientY];
}
function metric() {
  const [[x, y], [u, v]] = pointers.values();
  return [(x + u) / 2, (y + v) / 2, Math.max(1, Math.hypot(x - u, y - v))];
}
function finish() {
  if (drag?.before) remember(drag.before);
  drag = null;
}
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  const [u, v] = touch(e);
  pointers.set(e.pointerId, [u, v]);
  if (walking) {
    if (u < innerWidth * 0.46) joy = [0, 0, e.pointerId, u, v];
    else look = e.pointerId;
    return;
  }
  if (pointers.size > 1) {
    if (drag?.before && (drag.stroke?.points.length === 1 || drag.created)) {
      plan = JSON.parse(drag.before);
      drag = null;
      rebuild();
    }
    finish();
    pinch = metric();
    return;
  }
  const [x, z] = world(u, v);
  drag = { u, v, cx, cz };
  if (tool.value === "Move") {
    let best = Infinity,
      hit;
    for (const o of plan.objects) {
      const d = Math.hypot(o.x - x, o.z - z);
      if (
        d < best &&
        d < Math.max(12 * ratio(), radius[sites[o.source].kind] * o.scale)
      ) {
        best = d;
        hit = o;
      }
    }
    select(hit);
    if (hit)
      Object.assign(drag, { before: snapshot(), o: hit, x: hit.x, z: hit.z });
  } else if (tool.value === "Place" && plan.objects.length < 500) {
    drag.before = snapshot();
    drag.created = true;
    const o = {
      x: clamp(x, -300, 440),
      z: clamp(z, -360, 360),
      angle: 0,
      scale: 1,
      source: count + kind.selectedIndex,
    };
    plan.objects.push(o);
    place(o);
    tool.value = "Move";
    select(o);
    Object.assign(drag, { o, x: o.x, z: o.z });
  } else if (!$("brush").hidden) {
    drag.before = snapshot();
    drag.stroke = {
      type: tool.value,
      width: Math.max(
        ["Raise", "Lower"].includes(tool.value) ? 10 : 2,
        +$("size").value,
      ),
      points: [],
    };
    plan.strokes.push(drag.stroke);
    paint(x, z);
  }
};
function paint(x, z) {
  if (x < -300 || x > 440 || z < -360 || z > 360) return;
  const s = drag.stroke,
    p = s.points.at(-1);
  if (p && Math.hypot(x - p[0], z - p[1]) < Math.max(0.5, s.width * 0.1))
    return;
  dot(s, Math.round(x * 10) / 10, Math.round(z * 10) / 10);
}
canvas.onpointermove = (e) => {
  const last = pointers.get(e.pointerId);
  if (!last) return;
  const [x, y] = touch(e);
  pointers.set(e.pointerId, [x, y]);
  if (walking) {
    if (joy[2] === e.pointerId) {
      joy[0] = (x - joy[3]) / 45;
      joy[1] = (joy[4] - y) / 45;
    }
    if (look === e.pointerId) {
      yaw += (x - last[0]) * 0.006;
      pitch = clamp(pitch + (y - last[1]) * 0.005, -0.9, 1);
    }
    return;
  }
  if (pointers.size > 1) {
    const n = metric();
    center(cx - (n[0] - pinch[0]) * ratio(), cz + (n[1] - pinch[1]) * ratio());
    zoom((span * pinch[2]) / n[2]);
    pinch = n;
    return;
  }
  if (!drag) return;
  const dx = (x - drag.u) * ratio(),
    dz = (drag.v - y) * ratio();
  if (drag.o) {
    drag.o.x = clamp(drag.x + dx, -300, 440);
    drag.o.z = clamp(drag.z + dz, -360, 360);
    place(drag.o);
  } else if (drag.stroke) paint(...world(x, y));
  else center(drag.cx - dx, drag.cz - dz);
};
canvas.onpointerup = canvas.onpointercancel = (e) => {
  pointers.delete(e.pointerId);
  if (e.pointerId === joy[2]) joy = [0, 0];
  if (e.pointerId === look) look = null;
  if (drag?.o) select(drag.o);
  finish();
};
canvas.onwheel = (e) => {
  e.preventDefault();
  if (!walking) zoom(span * Math.exp(e.deltaY * 0.001));
};
function free(x, z) {
  if (
    x < -300 ||
    x > 440 ||
    Math.abs(z) > 360 ||
    T.InRiver({ x, z }) ||
    pixels[index(x, z) + 2]
  )
    return false;
  const y = T.height(x, z);
  for (const { p, h } of solids)
    if (
      Math.abs(p.x - x) < h.x + 0.26 &&
      Math.abs(p.z - z) < h.z + 0.26 &&
      p.y + h.y > y + 0.23 &&
      p.y - h.y < y + 1.65
    )
      return false;
  for (const o of plan.objects) {
    const kind = sites[o.source].kind,
      s = Math.sin(o.angle),
      c = Math.cos(o.angle),
      a = x - o.x,
      b = z - o.z;
    const [w, d] = dimensions[kind] ||
      {
        House: [o.source < count ? 3.2 : 2.4, 3.7],
        Fence: [1.5, 0.12],
        Bench: [1.25, 0.28],
        Rock: [0.9, 0.65],
      }[kind] || [0.26, 0.26];
    if (
      Math.abs(a * c - b * s) < w * o.scale + 0.26 &&
      Math.abs(b * c + a * s) < d * o.scale + 0.26
    )
      return false;
  }
  return true;
}
$("walk").onclick = () => {
  if (!walking) {
    let ok = false;
    for (let i = 0; i < 700; i++) {
      const x = cx + Math.cos(i * 2.4) * i * 0.03,
        z = cz + Math.sin(i * 2.4) * i * 0.03;
      if (free(x, z)) {
        position = V(x, T.height(x, z), z);
        ok = true;
        break;
      }
    }
    if (!ok) return info("Pan the centre onto clear ground");
  } else center(position.x, position.z);
  walking = !walking;
  walker.root.setEnabled(walking);
  $("studio").classList.toggle("walk", walking);
  $("walk").textContent = walking ? "Edit" : "Walk";
  info(
    walking
      ? "Drag left to walk · right to look · WASD"
      : "Draft · centred on your last steps",
  );
  if (tours && walking)
    setTimeout(() => {
      if (walking) $("hint").hidden = true;
    }, 4800);
  joy = [0, 0];
  keys.clear();
  pointers.clear();
  finish();
};
onkeydown = (e) => {
  keys.add(e.code);
  if (e.code === "Escape" && walking) $("walk").click();
};
onkeyup = (e) => keys.delete(e.code);
onblur = () => {
  keys.clear();
  joy = [0, 0];
  pointers.clear();
  finish();
};
function preview(dt) {
  let x = joy[0] + keys.has("KeyD") - keys.has("KeyA"),
    z = joy[1] + keys.has("KeyW") - keys.has("KeyS"),
    speed = Math.hypot(x, z),
    k = (2.25 * dt) / Math.max(1, speed);
  const dx = k * (x * Math.cos(yaw) + z * Math.sin(yaw)),
    dz = k * (z * Math.cos(yaw) - x * Math.sin(yaw));
  if (free(position.x + dx, position.z)) position.x += dx;
  if (free(position.x, position.z + dz)) position.z += dz;
  position.y = T.height(position.x, position.z);
  walker.root.position = position;
  walker.root.rotation.y = speed ? Math.atan2(dx, dz) : yaw;
  T.Animate(walker, Math.min(1, speed));
  cam.mode = B.Camera.PERSPECTIVE_CAMERA;
  cam.maxZ = 280;
  let boom = 0;
  for (let d = 0.25; d <= 4; d += 0.25) {
    if (!free(position.x - d * Math.sin(yaw), position.z - d * Math.cos(yaw)))
      break;
    boom = d;
  }
  walker.root.setEnabled(boom > 1);

  cam.position.set(
    position.x - boom * Math.sin(yaw),
    position.y +
      relief(position.x, position.z) +
      1.54 +
      Math.max(-0.65, boom * Math.sin(pitch)),
    position.z - boom * Math.cos(yaw),
  );
  cam.position.y = Math.max(
    cam.position.y,
    T.height(cam.position.x, cam.position.z) +
      relief(cam.position.x, cam.position.z) +
      0.4,
  );
  cam.rotation.set(pitch, yaw, 0);
}
function survey() {
  cam.mode = B.Camera.ORTHOGRAPHIC_CAMERA;
  cam.maxZ = 900;
  cam.position.set(cx, 125, cz);
  cam.rotation.set(Math.PI / 2, 0, 0);
  cam.orthoTop = span / 2;
  cam.orthoBottom = -span / 2;
  cam.orthoRight = (ratio() * innerWidth) / 2;
  cam.orthoLeft = -cam.orthoRight;
  if (chosen) {
    const d = Math.max(
      22,
      (2 * radius[sites[chosen.source].kind] * chosen.scale) / ratio(),
    );
    Object.assign($("mark").style, {
      width: d + "px",
      height: d + "px",
      left: innerWidth / 2 + (chosen.x - cx) / ratio() + "px",
      top: innerHeight / 2 - (chosen.z - cz) / ratio() + "px",
    });
  }
}
function validate(p) {
  if (
    !p ||
    !Array.isArray(p.objects) ||
    !Array.isArray(p.strokes) ||
    p.objects.length > 500 ||
    !Number.isFinite(p.light) ||
    p.light < 0.4 ||
    p.light > 2.05
  )
    throw Error("Invalid draft");
  for (const o of p.objects)
    if (
      ![o.x, o.z, o.scale, o.angle].every(Number.isFinite) ||
      !Number.isInteger(o.source) ||
      !sites[o.source] ||
      o.scale < 0.25 ||
      o.scale > 4 ||
      o.x < -300 ||
      o.x > 440 ||
      Math.abs(o.z) > 360
    )
      throw Error("Incompatible object");
  for (const s of p.strokes)
    if (
      !["Raise", "Lower", "Road", "Cobbles", "River", "Erase"].includes(
        s.type,
      ) ||
      !Number.isFinite(s.width) ||
      s.width < 2 ||
      s.width > 44 ||
      !Array.isArray(s.points) ||
      s.points.some(
        ([x, z]) =>
          !Number.isFinite(x) ||
          !Number.isFinite(z) ||
          x < -300 ||
          x > 440 ||
          Math.abs(z) > 360,
      )
    )
      throw Error("Incompatible terrain");
  return p;
}
$("export").onclick = () => {
  const url = URL.createObjectURL(
    new Blob([snapshot()], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.download = "coming-world-draft.json";
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
};
$("import").onclick = () => $("source").click();
$("source").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    if (file.size > 400000) throw Error("Draft exceeds 400 KB");
    const next = validate(JSON.parse(await file.text())),
      before = snapshot();
    let work = 0;
    for (const s of next.strokes) {
      let prev;
      for (const [x, z] of s.points) {
        if (prev) work += Math.hypot(x - prev[0], z - prev[1]) * s.width;
        prev = [x, z];
      }
    }
    if (work > 8000000) throw Error("Brush history too long");
    plan = next;
    rebuild();
    remember(before);
    info("Imported locally · Undo to restore");
  } catch (e) {
    info("Import failed · " + e.message);
  }
  e.target.value = "";
};
async function sync(save) {
  const before = snapshot();
  $("load").disabled = $("save").disabled = true;
  info(save ? "Saving private draft…" : "Reading draft…");
  try {
    const data = await draftStore(
      secret,
      save ? revision : null,
      save ? JSON.parse(before) : null,
    );
    if (!save) {
      if (!data.plan) return info("No cloud save yet on this device");
      if (snapshot() !== before)
        return info("Edits made during download · load again");
      plan = validate(data.plan);
      rebuild();
      remember(before);
    }
    revision = data.revision;
    persist();
    info(
      (save ? "Saved to Supabase" : "Loaded from Supabase") +
        " · draft " +
        revision +
        (save && snapshot() !== before ? " · newer local edits" : ""),
    );
  } catch (e) {
    info("Local copy retained · " + e.message);
  } finally {
    $("load").disabled = $("save").disabled = false;
  }
}
$("save").onclick = () => sync(true);
$("load").onclick = () => sync(false);
secret = Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) =>
  n.toString(16).padStart(2, "0"),
).join("");
try {
  const local = JSON.parse(localStorage.getItem(storage));
  if (local) {
    plan = validate(local.plan);
    revision = local.revision;
    secret = local.secret;
  }
  persist();
  info(
    tours
      ? "Vieux Tours · drag a house or tap Walk"
      : "Private draft · drag houses or trees · pinch or scroll to zoom",
  );
} catch {
  info("Local storage unavailable");
}
rebuild();
walker.root.setEnabled(false);
if (tours && params.has("walk")) {
  const views = new Map([
    ["tower", [1, 60, -1.31, -0.38]],
    ["lane", [-0.4, -12, 0.013, -0.12]],
    ["court", [-40, 34, -0.36, -0.09]],
  ]);
  const [x, z, direction, tilt] = views.get(params.get("walk")) ?? [
    -5, 25, -0.08, -0.114,
  ];
  center(x, z);
  yaw = direction;
  pitch = tilt;
  $("walk").click();
}
onresize = () => engine.resize();
engine.runRenderLoop(() => {
  if (dirty) {
    tex.update(pixels);
    dirty = false;
  }
  const dt = clamp(engine.getDeltaTime() / 1000, 0.001, 0.08),
    now = Date.now();
  actors(dt, now);
  $("mark").hidden = walking || !chosen;
  if (walking) preview(dt);
  else survey();
  lighting(!walking, plan.light * (walking ? 1 : 1.28));
  shade((now % 3600000) / 1000, position);
  scene.render();
});
