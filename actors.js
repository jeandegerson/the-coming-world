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
export function actors(dt, now, pos) {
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
  for (let root of T.people)
    root.setEnabled(Vec.DistanceSquared(root.position, pos) < 48 ** 2);
  for (let [id, peer] of world.peers) {
    if (performance.now() - peer.last > 6500) {
      peer.f?.root.dispose();
      world.peers.delete(id);
      continue;
    }
    let p = interpolate(peer.samples, now),
      v = V(p.x, 0, p.z);
    if (Vec.DistanceSquared(v, pos) > 40 ** 2) {
      peer.f?.root.setEnabled(false);
      continue;
    }
    if (!peer.f) {
      peer.f = traveler(id);
      peer.f.root.position = v;
    }
    let f = peer.f,
      r = f.root;
    r.setEnabled(true);
    let prev = r.position;
    r.position = Vec.Lerp(prev, v, 1 - Math.exp(-dt * 19));
    r.rotation.y = turn(r.rotation.y, p.yaw, dt * 14);
    T.Animate(f, clamp(Vec.Distance(prev, r.position) / dt / 2.25));
    if (p.seat) T.PoseSeated(f, p.seat);
    hold(f, p.item, p.started, now, false);
  }
}
export function portion(item, started, now) {
  return item.sku === "gold"
    ? 1
    : clamp(
        (item.remaining - (started ? now - started : 0)) /
          (item.sku === "ale" ? 180000 : 40000),
      );
}
export function prop(item, parent, p, fraction) {
  let root = Joint(parent, item.sku, p),
    sku = item.sku;
  if (sku === "ale") {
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
      Block("Cheese", V(), V(0.2, 0.1, 0.15), T.grain, false, root);
    else
      Oval(
        "Serving",
        root,
        V(),
        sku === "bread" ? V(0.24, 0.15, 0.17) : V(0.145, 0.146, 0.14),
        sku === "bread" ? T.grain : T.madder,
      );
    root.scaling.x = 0.22 + 0.78 * fraction;
  }
  bake();
  return root;
}
export function hold(f, item, start, now, local) {
  let frac = item ? portion(item, start, now) : 0;
  if (!frac) item = null;
  if (f.held !== item?.id) {
    f.prop?.dispose();
    f.held = item?.id;
    f.prop = item ? prop(item, f.rightElbow, V(0, -0.31, 0.062), frac) : null;
    f.sound = "";
  }
  f.rightArm.rotationQuaternion = f.rightElbow.rotationQuaternion = null;
  if (!item) {
    f.rightElbow.rotation = rot(-16, 0, 0);
    return;
  }
  let drink = item.sku === "ale",
    elapsed = start ? (now - start) / 1000 : 0,
    interval = drink ? 20 : 8,
    phase = elapsed % interval;
  let lift = start
    ? smooth(phase / 1.08) * smooth(((drink ? 4.3 : 3.2) - phase) / 0.82)
    : 0;
  f.body.rotation.x +=
    (((drink ? -7 : 4) * lift +
      (start && !drink && phase > 1.25 && phase < 5.2
        ? Math.sin(phase * 15) * 1.25
        : 0)) *
      Math.PI) /
    180;
  let shoulder = f.rightArm.position,
    reach = Vec.Lerp(
      V(0.29, 0.11, 0.24),
      V(0.035, drink ? 0.61 : 0.65, drink ? 0.25 : 0.18),
      lift,
    ).subtract(shoulder);
  let d = Math.max(0.05, Math.min(0.569, reach.length())),
    axis = reach.normalize(),
    along = (0.274 ** 2 - 0.3 ** 2 + d * d) / (2 * d);
  let bend = V(0.65, -1, 0.12);
  bend.subtractInPlace(axis.scale(Vec.Dot(axis, bend))).normalize();
  let elbow = axis
    .scale(along)
    .add(bend.scale(Math.sqrt(Math.max(0, 0.274 ** 2 - along ** 2))));
  let aim = (v) => Q.FromUnitVectorsToRef(Vec.Down(), v.normalize(), new Q());
  let arm = (f.rightArm.rotationQuaternion = aim(elbow)),
    fore = aim(axis.scale(d).subtract(elbow));
  f.rightElbow.rotationQuaternion = Q.Inverse(arm).multiply(fore);
  f.prop.rotationQuaternion = Q.Inverse(
    Q.FromEulerVector(f.body.rotation).multiply(fore),
  ).multiply(Q.FromEulerVector(rot((drink ? -52 : 14) * lift, 0, 0)));
  if (drink) f.prop.liquid.position.y = -0.04 + 0.1 * frac;
  else if (item.sku !== "gold") f.prop.scaling.x = 0.22 + 0.78 * frac;
  let mark = start + "/" + Math.floor(elapsed / interval);
  if (local && start && phase > 1.1 && phase < 2.3 && f.sound !== mark) {
    f.sound = mark;
    audio.VillageMouthSound(drink ? 0 : item.sku === "apples" ? 1 : 2);
  }
}
