import assert from "node:assert/strict";
import B from "babylonjs";
globalThis.BABYLON = B;
const T = await import("../town.js"),
  R = await import("../render.js"),
  A = await import("../actors.js"),
  N = await import("../network.js");
let scene = new B.Scene(new B.NullEngine());
R.renderer(scene);
T.town();
R.bake();
// Flood the ground plane with a player-sized capsule at half-metre spacing.
const stride = 1501,
  cells = new Uint8Array(stride * 1451);
const at = (x, z) =>
  Math.round((z + 362) * 2) * stride + Math.round((x + 302) * 2);
for (const { p, h } of R.solids) {
  const y = T.height(p.x, p.z);
  if (p.y + h.y <= y + 0.24 || p.y - h.y >= y + 1.68) continue;
  for (
    let x = Math.ceil((p.x - h.x - 0.257) * 2) / 2;
    x < p.x + h.x + 0.257;
    x += 0.5
  )
    for (
      let z = Math.ceil((p.z - h.z - 0.257) * 2) / 2;
      z < p.z + h.z + 0.257;
      z += 0.5
    )
      cells[at(x, z)] = 1;
}
for (let z = -360; z <= 360; z += 0.5) {
  cells[at(-300, z)] = cells[at(440, z)] = 1;
  for (let x = 180; x < 310; x += 0.5)
    if (T.InRiver({ x, z })) cells[at(x, z)] = 1;
}
for (let x = -300; x <= 440; x += 0.5)
  cells[at(x, -360)] = cells[at(x, 360)] = 1;
const queue = new Int32Array(cells.length);
queue[0] = at(0, -2);
let end = 1;
for (let i = 0; i < end; i++)
  for (const k of [
    queue[i] + 1,
    queue[i] - 1,
    queue[i] + stride,
    queue[i] - stride,
  ])
    if (!cells[k]) {
      cells[k] = 2;
      queue[end++] = k;
    }
for (let [x, z] of [
  [0, 78],
  [0, 91],
  [21, 83],
  [21, 105],
  [34.5, 83],
  [34.5, 92],
  [34, 99],
  [-27.5, 3.5],
  [24, 30],
  [-27, 37],
  [-17, 134],
  [0, -72],
  [0, -179],
  [3, 240],
  [242, 14],
  [330, 14],
  [414, 31],
])
  assert.equal(cells[at(x, z)], 2, "unreachable " + x + "," + z);
console.log("walkable", end, "meshes", scene.meshes.length);
for (let a of [...T.residents, ...T.monks])
  for (let i = 1; i < a.route.length; i++) {
    const p = a.route[i - 1],
      q = a.route[i];
    for (let j = 0; j <= 80; j++) {
      const v = B.Vector3.Lerp(p, q, j / 80);
      assert.equal(
        cells[at(v.x, v.z)],
        2,
        "route obstruction " + v.x + "," + v.z,
      );
    }
  }
assert.equal(T.stock.length, 64);
assert.equal(new Set(T.stock.map((o) => o.action.id)).size, 64);
assert.equal(T.seats.length, 11);
assert.equal(T.monks.length, 2);
assert.equal(T.prayingFigures.length, 2);
assert.equal(T.merchants.length, 4);
assert.equal(T.residents.length, 3);
assert.ok(!T.InRiver(R.V(T.RiverCenter(14), 0, 14)));
assert.ok(T.InRiver(R.V(T.RiverCenter(78), 0, 78)));
assert.ok(T.InRiver(R.V(T.RiverCenter(89.3), 0, 89.3)));
const distant = {
  samples: [{ x: 85, z: 0, yaw: 0, t: 0 }],
  last: performance.now(),
};
N.world.peers.set("deaf0022", distant);
A.actors(0.016, 0, R.V(-60, 0, 0));
assert.ok(distant.f.root.isEnabled());
assert.ok(T.people.every((root) => root.isEnabled()));
distant.f.root.dispose();
N.world.peers.clear();
const f = A.traveler("deaf0011");
for (let i = 0; i < 100; i++) {
  A.actors(0.016, i * 1000, R.V());
  T.Animate(f, 0.8);
  T.PoseSeated(f, 0.46, 0.9);
  A.hold(f, { sku: "ale", id: "ale-3", remaining: 180000 }, 1, i * 1000, false);
  assert.ok(Number.isFinite(f.rightElbow.rotationQuaternion.x));
}
for (let mesh of scene.meshes)
  assert.ok(
    Number.isFinite(mesh.getBoundingInfo().boundingSphere.radius),
    mesh.name,
  );
assert.equal(A.portion({ sku: "bread", remaining: 40000 }, 10000, 30000), 0.5);
const pose = N.interpolate(
  [
    { t: 0, x: 0, z: 0, yaw: 3 },
    { t: 100, x: 1, z: 0, yaw: -3 },
  ],
  230,
);
assert.equal(pose.x, 0.5);
assert.ok(Math.abs(pose.yaw - Math.PI) < 0.001);
console.log("geometry, rigs, paths and interpolation passed");
// Exercise local audio cue timing and remote poses.
const { audio } = await import("../audio.js");
const cues = [],
  original = audio.VillageMouthSound;
audio.VillageMouthSound = (kind) => cues.push(kind);
T.Time.deltaTime = 1 / 60;
for (const sku of ["cheese", "apples", "bread", "ale"]) {
  for (const seated of [true, false])
    for (const local of [true, false]) {
      const item = { sku, id: sku, remaining: sku === "ale" ? 180000 : 40000 };
      const actor = A.traveler("1337abcd");
      function frame(ms, started, serving = item) {
        T.Animate(actor, seated ? 0 : 0.6);
        if (seated) T.PoseSeated(actor, 0.46);
        A.hold(actor, serving, started, ms, local);
        if (actor.prop) {
          actor.prop.computeWorldMatrix(true);
          assert.ok(
            actor.prop.getWorldMatrix().asArray().every(Number.isFinite),
          );
          return actor.prop.getAbsolutePosition().clone();
        }
      }
      cues.length = 0;
      let prev = frame(0, null);
      for (let i = 0; i < 300; i++) {
        const now = (i * 1000) / 60;
        const p = frame(10000 + now, 10000);
        assert.ok(B.Vector3.Distance(prev, p) < 0.04, sku + " discontinuity");
        prev = p;
        if (i === (sku === "ale" ? 140 : 78)) {
          const lip = B.Vector3.TransformCoordinates(
            R.V(0, -0.029, 0.111),
            actor.head.computeWorldMatrix(true),
          );
          const edge = R.V(
            0,
            sku === "ale" ? 0.07 : 0.012,
            sku === "ale" ? -0.07 : sku === "bread" ? -0.061 : -0.044,
          );
          const contact = B.Vector3.TransformCoordinates(
            edge,
            actor.prop.getWorldMatrix(),
          );
          assert.ok(
            B.Vector3.Distance(contact, lip) < 0.012,
            sku + " misses lips",
          );
        }
      }
      assert.deepEqual(
        cues,
        local ? [sku === "ale" ? 0 : sku === "apples" ? 1 : 2] : [],
      );
      item.remaining /= 2;
      for (let i = 0; i < 45; i++) frame(15000 + i * 16, null);
      assert.ok(actor.lift < 0.001);
      frame(16000, 16000);
      frame(16000 + item.remaining, 16000);
      assert.equal(actor.prop, null);
      for (let i = 0; i < 25; i++) frame(200000 + i * 16, null, null);
      assert.equal(actor.rightArm.rotationQuaternion, null);
      actor.root.dispose();
    }
}
audio.VillageMouthSound = original;
console.log("food and drink motion, contact, sound timing and release passed");
scene.dispose();

// Web Audio exposes Q as a read-only AudioParam. Only Q.value is writable.
let scheduled = 0,
  stopped = 0;
const context = {
  state: "running",
  currentTime: 1,
  sampleRate: 44100,
  createBiquadFilter() {
    const q = { value: 1 };
    return {
      get Q() {
        return q;
      },
      frequency: {},
      connect() {
        assert.equal(q.value, 0.64);
      },
    };
  },
  createBuffer(_, n) {
    return { getChannelData: () => new Float32Array(n) };
  },
  createGain() {
    return { gain: {}, connect() {} };
  },
  createBufferSource() {
    return {
      connect() {},
      start() {
        scheduled++;
      },
      stop() {
        stopped++;
      },
    };
  },
};
for (const kind of [2, 1, 0]) {
  audio.playMouthSound(kind, { context, master: {} });
  audio.stopMouthSound();
}
assert.equal(scheduled, 11);
assert.equal(stopped, scheduled);
console.log("bite and sip filters and audio cancellation passed");
// Two independent network clients with an in-memory Realtime transport.
const endpoints = [],
  messages = [];
const interval = globalThis.setInterval;
globalThis.setInterval = () => 0;
globalThis.document = globalThis.window = { addEventListener() {} };
globalThis.supabase = {
  createClient() {
    const id = "eead0000-0000-4000-8000-00000000000" + endpoints.length;
    const handlers = {};
    endpoints.push(handlers);
    return {
      auth: {
        async getSession() {
          return { data: { session: {} } };
        },
      },
      rpc() {
        return {
          abortSignal() {
            return { data: { id, now: Date.now() } };
          },
        };
      },
      realtime: { async setAuth() {} },
      channel() {
        return {
          on(type, { event }, cb) {
            handlers[event] = cb;
            return this;
          },
          subscribe(cb) {
            cb("SUBSCRIBED");
          },
          track() {},
          async send({ event, payload }) {
            for (const other of endpoints)
              if (other !== handlers) other[event]?.({ payload });
            return "ok";
          },
        };
      },
    };
  },
};
const clients = [];
for (const x of [305, 311]) {
  const client = await import("../network.js?client=" + x);
  clients.push(client);
  await client.connect(() => ({ x, z: 236, yaw: 0 }), {
    status() {},
    inventory() {},
    speech(id, text) {
      messages.push([x, text]);
    },
  });
}
await clients[0].say("near");
assert.ok(messages.some(([x, t]) => x === 311 && t === "near"));
assert.equal([...clients[1].world.peers.values()][0].samples[0].x, 305);
const distantId = clients[0].world.state.id;
endpoints[1].move({
  payload: { id: distantId, x: -250, z: 236, yaw: 0, t: Date.now() + 100 },
});
assert.equal(clients[1].world.peers.get(distantId).samples.at(-1).x, -250);
clients[1].world.peers.get(distantId).spoke = 0;
endpoints[1].say({ payload: { id: distantId, text: "far" } });
assert.ok(!messages.some(([, t]) => t === "far"));
globalThis.setInterval = interval;
console.log("movement and proximity across enlarged world passed");
