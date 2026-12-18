const url = "https://tiohseyhyuvczlslvnzj.supabase.co",
  key = "sb_publishable_Ybi6NO7xNEjeBXRm1L894Q_gcvvclcp";
export const world = {
  state: null,
  offset: 0,
  online: false,
  peers: new Map(),
  now: () => Date.now() + world.offset,
};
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
  p.x >= -300 &&
  p.x <= 440 &&
  Math.abs(p.z) <= 360;
export async function connect(current, callbacks) {
  pose = current;
  events = callbacks;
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
  await rpc("read");
  await db.realtime.setAuth();
  channel = db.channel("tcw:village", {
    config: {
      private: false,
      broadcast: { ack: true },
      presence: { key: world.state.id },
    },
  });
  channel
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
        peer = { samples: [] };
        world.peers.set(p.id, peer);
      }
      if (peer.samples.at(-1)?.t >= p.t) return;
      if (!["gold", "ale", "bread", "apples", "cheese"].includes(p.item?.sku))
        p.item = null;
      p.seat = [0.43, 0.46, 0.49, 0.54].includes(p.seat) ? p.seat : 0;
      peer.samples.push(p);
      if (peer.samples.length > 32) peer.samples.shift();
      peer.last = performance.now();
    })
    .on("broadcast", { event: "say" }, ({ payload: p }) => {
      let peer = world.peers.get(p?.id),
        a = peer?.samples.at(-1),
        b = pose();
      if (
        a &&
        typeof p.text === "string" &&
        Math.hypot(a.x - b.x, a.z - b.z) <= 9 &&
        (!peer.spoke || performance.now() - peer.spoke > 1200)
      ) {
        peer.spoke = performance.now();
        events.speech(p.id, p.text.slice(0, 160));
      }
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
        channel.track({ id: world.state.id });
        request("read");
        lastSend = 0;
      }
    });
  setInterval(() => {
    if (world.online && !document.hidden) request("read");
  }, 45000);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) checkpoint();
    else request("read");
  });
  window.addEventListener("online", () => request("read"));
}
function send(event, payload) {
  if (world.online) channel.send({ type: "broadcast", event, payload });
}
export async function say(text) {
  if (!world.online) return false;
  // Establish proximity for listeners even when both players are at rest.
  const id = world.state.id;
  send("move", { ...pose(), t: world.now(), id });
  const result = await channel.send(
    { type: "broadcast", event: "say", payload: { id, text } },
    { timeout: 4500 },
  );
  if (result !== "ok") return false;
  events.speech(world.state.id, text);
  return true;
}
async function rpc(op, target = "") {
  const a = pose(),
    before = Date.now();
  let { data, error } = await db
    .rpc("tcw_play", {
      op,
      target,
      px: a.x,
      pz: a.z,
      heading: a.yaw,
      revision: world.state?.rev ?? null,
      guest,
    })
    .abortSignal(AbortSignal.timeout(8500));
  if (error) throw error;
  if (Date.now() - before < 3000)
    world.offset = data.now - (Date.now() + before) / 2;
  if (!world.state || op !== "read") lastSave = a;
  world.state = data;
  events.inventory(data);
  if (op !== "read" && op !== "save") {
    lastSend = 0;
    if (["drop", "buy", "pickup"].includes(op)) send("changed", {});
  }
}
export function request(op, target) {
  if (world.preview) {
    events.note("Offline preview · trading needs a connection");
    return Promise.resolve();
  }
  queue = queue
    .then(() => rpc(op, target))
    .catch(async (e) => {
      events.note(e.message?.slice(0, 72) || "Connection interrupted");
      if (op !== "read") await rpc("read").catch(() => {});
    });
  return queue;
}
function checkpoint() {
  let p = pose();
  if (
    !lastSave ||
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
      p.yaw !== lastPose.yaw ||
      p.seat !== lastPose.seat;
  if (
    t - lastSend >
    (moving ? 82 : atRest && t - atRest < -1050 ? 100 : 1500)
  ) {
    send("move", { ...p, t: world.now(), id: world.state.id });
    lastPose = p;
    lastSend = t;
    if (moving) atRest = t + 1250;
  }
  if (t - saved > 18000 || (atRest && t > atRest)) {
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
  if (dt > 450 || b.seat || a.seat) f = Math.min(1, f);
  const d = b.yaw - a.yaw;
  return {
    ...b,
    x: a.x + (b.x - a.x) * f,
    z: a.z + (b.z - a.z) * f,
    yaw: a.yaw + Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, f),
  };
}
let studio;
export async function draftStore(secret, expected = null, draft = null) {
  studio ??= supabase.createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: "tcw.editor",
    },
  });
  const { data, error } = await studio
    .rpc("tcw_draft", { secret, expected, draft })
    .abortSignal(AbortSignal.timeout(12000));
  if (error) throw error;
  return data;
}
