import { V, rot, Joint, Surface, bake, Block, Form, Oval } from "./render.js";
import * as T from "./town.js";
import { world, interpolate } from "./network.js";
import { audio } from "./audio.js";
const { Vector3: Vec, Quaternion: Q } = BABYLON;
export const clamp = (x) => Math.max(0, Math.min(x, 1)),
  smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
export function turn(a, b, k) {
  let d = b - a;
  return a + Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, k);
}
export function traveler(id) {
  let f = T.CreateFigure(
    "Traveler",
    Surface("Blue wool coat", [66, 78, 94], 2),
    parseInt(id.slice(0, 8), 16) || 1,
  );
  bake();
  return f;
}
function walk({ route, figure: f, role, phase, offset }, clock, dt) {
  let monk = offset != null,
    cycle = (clock + (role === 2 ? 27 : 0)) % 96,
    back = cycle >= 54,
    visit = cycle >= 36 && cycle < 54,
    talk = visit && role < 2 && cycle >= 40 && cycle < 49;
  let len = 0;
  for (let i = 1; i < route.length; i++)
    len += Vec.Distance(route[i - 1], route[i]);
  let d = monk
    ? (clock * 0.73 + offset) % len
    : len * (back ? 1 - smooth((cycle - 54) / 36) : smooth(cycle / 36));
  let i = 1;
  while (i < route.length - 1 && d > Vec.Distance(route[i - 1], route[i])) {
    d -= Vec.Distance(route[i - 1], route[i]);
    i++;
  }
  let a = route[i - 1],
    b = route[i],
    p = Vec.Lerp(a, b, d / Vec.Distance(a, b)),
    dir = b.subtract(a).scale(back && !monk ? -1 : 1);
  if (!monk && visit)
    dir = (
      talk
        ? T.residents[1 - role].route.at(-1)
        : role < 2
          ? V(7, 0, 30)
          : V(-4, 0, 20)
    ).subtract(p);
  let r = f.root,
    speed = Vec.Distance(p, r.position) / dt;
  r.position = p;
  r.rotation.y = turn(r.rotation.y, Math.atan2(dir.x, dir.z), dt * 6);
  T.Animate(f, clamp(speed / 1.45));
  if (!monk && visit) {
    let gesture = Math.max(0, Math.sin(cycle * 2.1 + phase * 10)) ** 2;
    if (talk && Math.floor((cycle - 40) / 2.5) % 2 === role)
      f.rightArm.rotation = rot(-8 - 30 * gesture, -7, 10 + 9 * gesture);
    if (!talk)
      f.body.rotation = rot(4 + 4 * gesture, 6 * Math.sin(cycle * 1.1), 0);
  }
}
export function actors(dt, now) {
  let t = now / 1000;
  T.Time.time = t;
  T.Time.deltaTime = dt;
  T.millWheel.rotation.x = ((t % 18) * Math.PI) / 9;
  for (let r of [...T.residents, ...T.monks]) walk(r, t, dt);
  T.prayingFigures.forEach((f, i) => {
    let breath = Math.sin(t * 1.68 + i * 0.82),
      c = (t + i * 3.1) % 18,
      bow = smooth((c - 11) / 2.1) * (1 - smooth((c - 14.6) / 2.15));
    f.body.position = V(0, 0.856 + 0.007 * breath - 0.09 * bow, 0.016 * bow);
    f.body.rotation = rot(9 + 22 * bow + 1.2 * breath, 0, 0.75 * breath);
    f.leftArm.rotation = rot(-39 - 8 * bow + 1.8 * breath, 0, -16);
    f.rightArm.rotation = rot(-39 - 8 * bow + 1.8 * breath, 0, 16);
    f.leftLeg.rotation = f.rightLeg.rotation = rot(-12 * bow, 0, 0);
    f.leftKnee.rotation = f.rightKnee.rotation = rot(24 * bow, 0, 0);
    f.cape.rotation = rot(-3.5 * bow + 1.4 * breath, 0, 0);
  });
  T.merchants.forEach((f, i) => {
    T.Animate(f, 0);
    f.head.rotation.y = Math.sin(t * 0.64 + i) * 0.3;
  });
  // Let the camera frustum and depth buffer determine visibility.
  for (let [id, peer] of world.peers) {
    if (performance.now() - peer.last > 6500) {
      peer.f?.root.dispose();
      world.peers.delete(id);
      continue;
    }
    let p = interpolate(peer.samples, now),
      v = V(p.x, T.floorHeight(p.x, p.z), p.z);
    if (!peer.f) {
      peer.f = traveler(id);
      peer.f.root.position = v;
    }
    let f = peer.f,
      r = f.root;
    let prev = r.position;
    r.position = Vec.Lerp(prev, v, 1 - Math.exp(-dt * 19));
    r.rotation.y = turn(r.rotation.y, p.yaw, dt * 14);
    T.Animate(f, clamp(Vec.Distance(prev, r.position) / dt / 2.25));
    if (p.seat) T.PoseSeated(f, p.seat);
    f.casting = !!p.cast;
    hold(f, p.item, p.started, now, false);
  }
}
export function portion(item, started, now) {
  return ["fish","rod","gold"].includes(item.sku)
    ? 1
    : clamp(
        (item.remaining - (started ? now - started : 0)) /
          (item.sku === "ale" ? 180000 : 40000),
      );
}
export function prop(item, parent, p, fraction) {
  let root = Joint(parent, item.sku, p),
    sku = item.sku;
  if (sku === "rod") {
    Form(root,"Hazel",T.grain,[-.23,.018,.018],[.28,.016,.016],[2.45,.006,.006]);
    Form(root,"Grip",T.leather,[-.23,.023,.023],[.15,.023,.023]);
    for (const y of [.18,1.15,2.39])
      Form(root,"Binding",T.iron,[y,.018,.018],[y+.034,.018,.018]);
    if (!parent) root.rotation.x=Math.PI/2;
    else {
      root.line=Joint(root,"Fishing line",V(0,2.45,0));
      Block("Thread",V(0,.5,0),V(.007,1,.007),T.linen,false,root.line);
      root.float=Joint(root,"Float",V());
      Oval("Cork",root.float,V(),V(.084,.13,.084),T.madder);
      root.line.setEnabled(false);
      root.float.setEnabled(false);
    }
  } else if (sku === "fish") {
    Oval("Trout",root,V(),V(.094,.164,.38),T.sage);
    Oval("Belly",root,V(0,-.034,.01),V(.088,.107,.31),T.linen);
    for (const side of [-1,1]) {
      Oval("Tail",root,V(0,side*.04,-.205),V(.034,.072,.137),T.madder).rotation.x=side*.52;
      Oval("Eye",root,V(.033*side,.019,.127),V(.019,.021,.021),T.iron);
    }
  } else if (sku === "ale") {
    Form(
      root,
      "Tankard",
      T.leather,
      [-0.076, 0.058, 0.058],
      [0.064, 0.077, 0.077],
      [0.07, 0.063, 0.063],
      [-0.05, 0.05, 0.05],
    );
    for (let y of [-0.059, 0.046])
      Form(root, "Hoop", T.iron, [y, 0.077, 0.077], [y + 0.012, 0.077, 0.077]);
    Block(
      "Handle",
      V(0.091, 0, 0),
      V(0.021, 0.09, 0.026),
      T.leather,
      false,
      root,
    );
    for (let y of [-0.04, 0.04])
      Block(
        "Handle",
        V(0.08, y, 0),
        V(0.044, 0.014, 0.025),
        T.leather,
        false,
        root,
      );
    root.liquid = Joint(root, "Ale", V(0, -0.04 + 0.1 * fraction, 0));
    Oval("Foam", root.liquid, V(), V(0.129, 0.011, 0.129), T.grain);
  } else if (sku === "gold")
    Oval("Coin", root, V(), V(0.119, 0.021, 0.119), T.grain);
  else {
    if (sku === "cheese")
      Block("Cheese", V(), V(0.135, 0.065, 0.095), T.grain, false, root);
    else
      Oval(
        "Serving",
        root,
        V(),
        sku === "bread" ? V(0.18, 0.115, 0.13) : V(0.099, 0.103, 0.095),
        sku === "bread" ? T.grain : T.madder,
      );
    root.scaling.x = 0.22 + 0.78 * fraction;
  }
  bake();
  return root;
}
// The elbow joint is 27.4 cm from the shoulder. The centre of the palm
// sits another 30.8 cm down the forearm, in the figure's local space.
function reachPalm(f, palm) {
  const upper = 0.274,
    lower = 0.308;
  const reach = palm.subtract(f.rightArm.position);
  const distance = Math.max(
    0.05,
    Math.min(upper + lower - 0.002, reach.length()),
  );
  const axis = reach.normalize();
  const along = (upper ** 2 - lower ** 2 + distance ** 2) / (2 * distance);
  const bend = V(0.78, -1, -0.24);
  bend.subtractInPlace(axis.scale(Vec.Dot(axis, bend))).normalize();
  const elbow = axis
    .scale(along)
    .add(bend.scale(Math.sqrt(Math.max(0, upper ** 2 - along ** 2))));
  // Do not normalize the elbow position in place before solving the wrist.
  const wrist = axis.scale(distance).subtract(elbow);
  const aim = (v) =>
    Q.FromUnitVectorsToRef(Vec.Down(), v.normalizeToNew(), new Q());
  const arm = aim(elbow),
    fore = aim(wrist);
  f.rightArm.rotationQuaternion = arm;
  f.rightElbow.rotationQuaternion = Q.Inverse(arm).multiply(fore);
  return fore;
}
function rotate(v, q) {
  return v.rotateByQuaternionToRef(q, V());
}
// A broken item effect on one player must not stop anyone's render loop.
export function hold(f, item, start, now, local) {
  const action = item ? item.id + "/" + start : "";
  if (f.failedAction && f.failedAction === action) return;
  f.failedAction = null;
  try {
    animateItem(f, item, start, now, local);
  } catch (error) {
    console.error("Item animation paused", error);
    f.failedAction = action;
    f.prop?.setEnabled(false);
    f.held = null;
    f.release = 0;
    f.lift = f.tip = 0;
    f.head.rotation.x = 0;
    if (local && typeof window !== "undefined")
      window.dispatchEvent(new Event("item-animation-error"));
  }
}
function animateItem(f, item, start, now, local) {
  const frac = item ? portion(item, start, now) : 0;
  if (!frac) item = null;
  const dt = Math.min(0.067, T.Time.deltaTime || 0.016);
  const changed = f.held !== item?.id;
  if (changed || f.servingStart !== start) {
    if (local) audio.stopMouthSound();
    f.sound = null;
    f.servingStart = start;
  }
  if (changed) {
    f.prop?.dispose();
    f.held = item?.id;
    f.prop = item ? prop(item, f.rightElbow, V(), frac) : null;
  }
  f.head.rotation.x = 0;
  f.rightElbow.rotation = rot(-16, 0, 0);
  if (!item) {
    // Ease back into the current walking or sitting pose after releasing.
    f.lift = f.tip = 0;
    f.release = Math.max(0, (f.release || 0) - dt / 0.34);
    if (f.release && f.lastArm) {
      const weight = smooth(f.release);
      f.rightArm.rotationQuaternion = Q.Slerp(
        Q.FromEulerVector(f.rightArm.rotation),
        f.lastArm,
        weight,
      );
      f.rightElbow.rotationQuaternion = Q.Slerp(
        Q.FromEulerVector(f.rightElbow.rotation),
        f.lastElbow,
        weight,
      );
      f.head.rotation.x = f.lastNod * weight;
    }
    return;
  }
  if (item.sku==="rod" || item.sku==="fish") {
    const rod=item.sku==="rod", cast=rod && f.casting;
    f.castWeight = Math.min(1,cast ? (f.castWeight||0)+dt*1.7 : 0);
    const k=smooth(f.castWeight), angle=rod ? .33+.9*k+.025*Math.sin(now*.003) : 0;
    const palm=V(.28,.16+.12*k,.27+.11*k);
    const inverse=Q.Inverse(reachPalm(f,palm));
    const prop=f.prop;
    prop.position=V(0,-.308,0);
    prop.rotationQuaternion=inverse.multiply(Q.FromEulerVector(V(angle,0,0)));
    if (rod) {
      prop.line.setEnabled(k>.98);
      prop.float.setEnabled(k>.98);
      if (k>.98) {
        // Express the water surface and rod tip in the hand's coordinate system.
        const p=f.root.position;
        const y=T.waterLevel(p.z)-p.y-f.body.position.y-palm.y+.03*Math.sin(now*.004);
        const cork=rotate(V(0,y,3.88),Q.FromEulerVector(V(-angle,0,0)));
        prop.float.position=cork;
        const line=cork.subtract(prop.line.position);
        prop.line.scaling.y=line.length();
        prop.line.rotationQuaternion=Q.FromUnitVectorsToRef(Vec.Up(),line.normalize(),new Q());
      }
    }
    f.release=0;
    return;
  }
  const drink = item.sku === "ale";
  const elapsed = start ? Math.max(0, (now - start) / 1000) : 0;
  const interval = drink ? 20 : 8,
    phase = elapsed % interval;
  const up = drink ? 1.26 : 0.94,
    lower = drink ? 3.66 : 1.57;
  const pulse = (a, b, c, d) =>
    smooth((phase - a) / (b - a)) * (1 - smooth((phase - c) / (d - c)));
  const liftTarget = start ? pulse(0, up, lower, lower + 1.04) : 0;
  const tipTarget = start && drink ? pulse(1.08, 1.91, 3.16, 3.81) : 0;
  const follow = (old, target) =>
    old == null ? target : old + (target - old) * (1 - Math.exp(-dt * 14));
  const lift = (f.lift = follow(f.lift, liftTarget)),
    tip = (f.tip = follow(f.tip, tipTarget));
  const chew =
    start && !drink ? pulse(1.28, 1.58, 3.76, 4.56) * Math.sin(phase * 13) : 0;
  const nod = drink ? 2 * lift - 10 * tip : 7 * lift + 1.1 * chew;
  f.head.rotation.x = rot(nod, 0, 0).x;
  f.body.rotation.x += rot(drink ? -3 * tip : 2 * lift, 0, 0).x;
  const mouth = f.head.position.add(
    rotate(
      V(0, -0.029 * f.head.scaling.y, 0.111),
      Q.FromEulerVector(f.head.rotation),
    ),
  );
  // Lead with the rim, then tip around it. Keep food in front of the lips.
  const orientation = Q.FromEulerVector(
    rot(drink ? -(33 + 17 * (1 - frac)) * tip : 8 * lift, 0, 0),
  );
  const contact = drink
    ? V(0, 0.07, -0.07)
    : V(0, 0.012, item.sku === "bread" ? -0.061 : -0.044);
  const grip = drink
    ? V(0.091, 0, 0)
    : V(0.036 * frac, -(item.sku === "cheese" ? 0.052 : 0.068), 0.014);
  const offset = rotate(grip, orientation);
  const target = mouth.subtract(rotate(contact, orientation)).add(offset);
  const palm = Vec.Lerp(V(0.286, 0.154, 0.265), target, lift);
  palm.x += 0.044 * Math.sin(lift * Math.PI);
  palm.z += 0.094 * Math.sin(lift * Math.PI);
  const fore = reachPalm(f, palm);
  const inverse = Q.Inverse(fore);
  f.prop.position = V(0, -0.308, 0).subtract(rotate(offset, inverse));
  f.prop.rotationQuaternion = inverse.multiply(orientation);
  if (drink) f.prop.liquid.position.y = -0.04 + 0.1 * frac;
  else if (item.sku !== "gold") f.prop.scaling.x = 0.22 + 0.78 * frac;
  f.lastArm = f.rightArm.rotationQuaternion;
  f.lastElbow = f.rightElbow.rotationQuaternion;
  f.lastNod = f.head.rotation.x;
  f.release = 1;
  const cycle = Math.floor(elapsed / interval);
  const cue = drink ? 1.85 : 1.08;
  if (
    local &&
    start &&
    phase >= cue &&
    phase < cue + 0.42 &&
    f.sound !== cycle
  ) {
    f.sound = cycle;
    audio.VillageMouthSound(drink ? 0 : item.sku === "apples" ? 1 : 2);
  }
}
