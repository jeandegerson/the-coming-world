import assert from "node:assert/strict";
import B from "babylonjs";
globalThis.BABYLON = B;
const T = await import("../town.js"),
  R = await import("../render.js"),
  A = await import("../actors.js"),
  N = await import("../network.js");
let scene = new B.Scene(new B.NullEngine());
const shadeWorld=R.renderer(scene);
T.town();
const O = await import('../outdoors.js');
O.stable();
R.bake();
// Probe the baked geometry along both walking lines, including the landing.
for(const side of [-1,1]){
  const meshes=scene.meshes.filter(m=>{
    if(m.parent||m.infiniteDistance||m.name==="Fine rain")return false;
    m.computeWorldMatrix(true);
    const b=m.getBoundingInfo().boundingBox;
    return b.minimumWorld.z<=72.4 && b.maximumWorld.z>=70 &&
      b.minimumWorld.x<=4*side+1.6 && b.maximumWorld.x>=4*side-1.6;
  });
  const probe=(p,dy)=>{
    const ray=new B.Ray(p.add(R.V(0,.32,0)),R.V(0,dy,0),4);
    let nearest=Infinity;
    for(const m of meshes){
      const h=ray.intersectsMesh(m);
      if(h.hit)nearest=Math.min(nearest,h.distance);
    }
    return .32+dy*nearest;
  };
  let headroom=Infinity;
  for(let i=0;i<=160;i++){
    const {p}=T.stairPoint(side,i*T.stairEnd/160);
    const floor=probe(p,-1),above=probe(p,1);
    assert(R.sheltered(p.x,p.y+1.6,p.z),String(p));
    assert(Math.abs(floor)<.2,"floor "+p+" "+floor);
    assert(above>1.68,"clearance "+p+" "+above);
    headroom=Math.min(headroom,above);
  }
  for(const u of [4.3,4.72,5.08])for(const z of [70.36,70.94,71.55]){
    const p=R.V(side*u,T.bellHeight,z);
    assert(T.onLanding(p.x,z) && Math.abs(probe(p,-1))<.03 && probe(p,1)>1.68);
  }
  const a={x:side*3.2,z:71.1,stair:{y:3},yaw:0,t:0};
  const b={...a,stair:{y:3.1},t:100};
  assert(Math.abs(N.interpolate([a,b],230).stairY-3.05)<.001);
  // Two distinct lines up and down, resolving turns from the preceding height.
  for(const r of [.53,.74]){
    let last=0;
    for(let j=0;j<=1040;j++){
      const u=1-Math.abs(j-520)/520,a=6.5*Math.PI*u;
      const x=side*(3.94-r*Math.cos(a)),z=71.1-r*Math.sin(a);
      const y=T.towerFloor(x,z,last);
      assert(y!==null && Math.abs(y-T.bellHeight*u)<1e-6);
      assert(!R.solids.some(b=>Math.abs(x-b.p.x)<b.h.x+.257 &&
        Math.abs(z-b.p.z)<b.h.z+.257 && b.p.y+b.h.y>y+.24 && b.p.y-b.h.y<y+1.68));
      last=y;
    }
  }
  assert.equal(T.towerFloor(side*3.94,71.1,5),null);
  const bell=T.bells.get(side);
  bell.start=100;
  T.animateBells(310);
  assert(Math.abs(bell.frame.rotation.z)>.1 && bell.rope.position.y<13.2);
  T.animateBells(6400);
  assert.equal(bell.frame.rotation.z,0);
  console.log("Tower",side,"minimum centreline headroom",headroom);
}
// Follow each bend of the west loop at less than one walking step.
const passage = [
  [0, 19.4],
  [-19.1, 19.4],
  [-19.1, 37.5],
  [-10.1, 37.5],
  [0, 37.5],
];
const gallery = [
  [-19.1, 19.4],
  [-19.78, 18],
  [-19.78, 10.03],
  [-21.34, 10.03],
  [-21.34, 23.6],
];
const orchard = [
  [-19.1, 37.5],
  [-18, 40.6],
  [-13, 41.28],
  [-10.1, 41.28],
  [-10.1, 51.83],
  [0, 51.83],
];
const towpath = Array.from({ length: 54 }, (_, i) => {
  const z = 36.6 + ((89.3 - 36.6) * i) / 53;
  return [T.RiverCenter(z) + 13.6, z];
});
const climb = [
  [0, 66],
  [0, 69],
  [T.RiverCenter(69) + 13.6, 69],
  ...towpath.filter(([, z]) => z > 69),
  [39, 89.3],
  ...Array.from({ length: 77 }, (_, i) => [T.roadX(92 + i / 2), 92 + i / 2]),
  [39, 144],
];
const wing = [
  [-7.7, 82.4],
  [-7.7, 90.74],
  [-21, 90.74],
  [-21, 82.4],
  [-29, 82.4],
  [-29, 75],
  [-33, 75],
  [-29, 75],
  [-29, 78.6],
  [-22.7, 78.6],
  [-22.7, 77],
  [-21, 77],
  [-21, 88.6],
  [-29, 88.6],
  [-29, 91],
  [-33, 91],
];
for (const path of [
  ...Object.values((await import("../countryside.js")).walks),
  passage,
  gallery,
  orchard,
  climb,
  [[0, 33], [10.47, 33], [10.47, 36.6], ...towpath, [39, 89.3]],
  wing,
  ...T.monks.map((m) => m.route.map((p) => [p.x, p.z])),
]) {
  let y = T.floorHeight(...path[0]);
  for (let i = 1; i < path.length; i++) {
    let [a, b] = path[i - 1],
      [c, d] = path[i],
      steps = Math.ceil(Math.hypot(c - a, d - b) / 0.1);
    for (let j = 0; j <= steps; j++) {
      let x = a + ((c - a) * j) / steps,
        z = b + ((d - b) * j) / steps,
        next = T.floorHeight(x, z);
      const hit = R.solids.find(
        ({ p, h }) =>
          Math.abs(p.x - x) < h.x + 0.257 &&
          Math.abs(p.z - z) < h.z + 0.257 &&
          p.y + h.y > next + 0.24 &&
          p.y - h.y < next + 1.68,
      );
      assert.ok(
        T.canExplore({ x, z }) && !hit && Math.abs(next - y) <= 0.18,
        JSON.stringify({ x, z, hit: hit?.name, next, y }),
      );
      y = next;
    }
  }
}
assert.equal(T.floorHeight(-65, 48.7), 2.52);
assert.ok(T.floorHeight(-39, 112) > 2);
assert.ok(!T.InRiver({ x: 35.55, z: 19 }));
assert.ok(T.InRiver({ x: 35.55, z: 17.5 }));
assert.ok(T.InRiver({ x: 34.7, z: 19 }));
console.log("Country walks, terraces, orchard and jetty passed");
// Measure the actual bed and undersides, including braces and projecting stones.
// Sample a four-metre-wide passage with three metres of air above water.
for (const { z } of T.crossings) {
  let depth = Infinity,
    height = Infinity;
  const meshes = scene.meshes.filter((m) => {
    m.computeWorldMatrix(true);
    const box = m.getBoundingInfo().boundingBox;
    return (
      !m.parent &&
      box.minimumWorld.z <= z + 2 &&
      box.maximumWorld.z >= z - 2 &&
      box.minimumWorld.x <= T.RiverCenter(z) + 3 &&
      box.maximumWorld.x >= T.RiverCenter(z) - 3
    );
  });
  for (let j = -8; j <= 8; j++)
    for (let k = -8; k <= 8; k++) {
      const pz = z + j / 4,
        x = T.RiverCenter(pz) + k / 4,
        y = T.waterLevel(pz);
      function nearest(sign) {
        const origin = R.V(x, y + sign * 0.015, pz);
        const ray = new B.Ray(origin, R.V(0, sign, 0), 6);
        let distance = Infinity;
        for (const m of meshes) {
          const hit = ray.intersectsMesh(m);
          if (hit.hit) distance = Math.min(distance, hit.distance + 0.015);
        }
        return distance;
      }
      const below = nearest(-1),
        above = nearest(1);
      assert.ok(
        below > 3 && below < 4,
        "bed " + JSON.stringify({ x, pz, below }),
      );
      assert.ok(
        above > 3 && (Math.abs(j) > 4 || above < 5),
        "span " + JSON.stringify({ x, pz, above }),
      );
      depth = Math.min(depth, below);
      height = Math.min(height, above);
    }
  console.log(
    "Crossing",
    z,
    "minimum headroom",
    height,
    "minimum depth",
    depth,
  );
}
for (let z = -1560; z <= 1520; z += 0.5) {
  const center = T.RiverCenter(z);
  assert.ok(T.riverWidth(z) > 5.9);
  for (const dx of [-2, 0, 2]) {
    assert.ok(T.channelDepth(center + dx, z) > 3);
  }
}

assert.equal(T.floorHeight(39, 144), 15);
for (const z of [129.1, 132.9, 145.1, 148.9])
  assert.ok(T.floorHeight(28.1, z) >= 14.1);
for (let z = -1560; z < 1600; z++) {
  const x = T.RiverCenter(z);
  if (T.crossings.every((b) => Math.abs(z - b.z) > b.half))
    assert.ok(T.InRiver({ x, z }));
  if (z < -40 || (z > 176 && z < 1598)) {
    assert.ok(T.canExplore({ x: x + T.riverWidth(z) + 2, z }));
    assert.ok(T.canExplore({ x: x - T.riverWidth(z) - 2, z }));
  }
}
console.log(
  "Castle approach, monastic rooms, monks and river continuity passed",
);
assert.equal(T.floorHeight(-21.32, 19), 2.525);
console.log("West court, gallery stair and both street exits passed");
assert.equal(T.stock.length, 74);
assert.equal(T.bakeryLoaves.length,20);
assert.equal(new Set(T.stock.map((o) => o.action.id)).size, 74);
assert.equal(T.seats.length, 64); // Bakehouse replaces the three tavern-style seats with working stations.
assert.equal(T.monks.length, 3);
assert.equal(T.prayingFigures.length, 2);
assert.equal(T.merchants.length, 5);
assert.equal(T.residents.length, 3);
assert.ok(!T.InRiver(R.V(T.RiverCenter(36.6), 0, 36.6)));
assert.ok(T.InRiver(R.V(T.RiverCenter(78), 0, 78)));
assert.ok(!T.InRiver(R.V(T.RiverCenter(69), 0, 69)));
const distant = {
  samples: [{ x: 85, z: 0, yaw: 0, t: 0 }],
  last: performance.now(),
};
N.world.peers.set("deaf0022", distant);
A.actors(0.016, 0, R.V(-60, 0, 0));
assert.ok(distant.f.root.isEnabled());
const galleryPeer = {
  samples: [{ x: -21.34, z: 19, yaw: 0, t: 0 }],
  last: performance.now(),
};
N.world.peers.set("deaf0033", galleryPeer);
A.actors(0.016, 1);
assert.equal(galleryPeer.f.root.position.y, 2.525);
galleryPeer.f.root.dispose();
N.world.peers.delete("deaf0033");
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
// The horses must fit through the open side of each stall and out to market.
assert.equal(O.horses.length,3);
for(const h of O.horses) {
  const z=h.root.position.z;
  for(let x=14;x>10;x-=.1) checkRide(x,z);
  for(let t=z;t<32;t+=.1) checkRide(10,t);
}
function checkRide(x,z) {
  const hit=R.solids.find(({p,h})=>Math.abs(p.x-x)<h.x+.5 &&
    Math.abs(p.z-z)<h.z+.5 && p.y+h.y>.24 && p.y-h.y<2.72);
  assert(!hit,JSON.stringify([x,z,hit?.name]));
}
const camera=new B.FreeCamera("Selection",R.V(),scene);
for(const [x,z,eye,expected] of [
  [14,15.4,R.V(11.4,1.8,15.4),{horse:"Ash"}],
  [46.4,18.5,R.V(44,1.74,19),{fisher:true}]
]) {
  camera.position=eye;
  camera.setTarget(R.V(x,1.16,z));
  scene.render();
  const hit=scene.pick(256,128,m=>m.isPickable && !!m.metadata);
  assert.deepEqual(hit.pickedMesh?.metadata,expected);
}
const rider=A.traveler("8ab8392");
for(let i=0;i<65;i++){
  rider.root.position=R.V(14-i*.06,0,15.4);
  rider.root.rotation.y=-Math.PI/2;
  T.Animate(rider,1);
  A.hold(rider,null,null,i*16,false);
  O.ride({mount:"Ash"},new Map(),rider,.016,i*16);
  assert(rider.body.position.y>1.5);
  assert(O.horses[1].root.position.equals(rider.root.position));
}
for(const sku of ["fish","rod"]) {
  rider.root.position=R.V(36,0,19);
  rider.root.rotation.y=-Math.PI/2;
  rider.casting=true;
  T.Time.deltaTime=.02;
  for(let i=0;i<65;i++){
    T.Animate(rider,0);
    A.hold(rider,{sku,id:sku,remaining:1},null,i*20,false);
  }
  scene.render();
  assert(!rider.failedAction);
  if(sku==="rod"){
    const cork=rider.prop.float.getAbsolutePosition();
    assert(Math.abs(cork.y-T.waterLevel(19))<.06);
    assert(T.channelDepth(cork.x,cork.z)>0);
    for(let j=0;j<96;j++){
      const a=j*Math.PI/48;
      const p=R.V(113+23.8*Math.cos(a),0,149+17.3*Math.sin(a));
      rider.root.position=p;
      rider.root.rotation.y=Math.atan2(113-p.x,149-p.z);
      A.hold(rider,{sku,id:sku,remaining:1},null,2200+j*20,false);
      rider.prop.float.computeWorldMatrix(true);
      const q=rider.prop.float.getAbsolutePosition();
      assert(rider.prop.float.isEnabled() && T.tarnRadius(q.x,q.z)<.97 && Math.abs(q.y)<.06);
      assert(!(Math.abs(q.x-113)<1.1 && q.z<139.2));
    }
    for(let z=-1549;z<1590;z+=.87)for(const side of [-1,1]){
      const x=T.RiverCenter(z)+side*(T.riverWidth(z)+2.7);
      const q=T.castTarget(R.V(x,T.floorHeight(x,z),z));
      if(q)assert(T.InRiver(q)&&T.channelDepth(q.x,q.z)>.52);
    }
    assert(!T.castTarget(R.V(0,0,15)));
    assert(T.castTarget(R.V(113,.09,138)).z>139.5);
    console.log("Float follows open water at the Tarn, jetty and winding river");
  }
}
console.log("Stable access, picking, riding, fishing rod and trout passed");
for(const {x,z} of T.lofts){
  assert(R.sheltered(x,.5,z) && R.sheltered(x,3,z));
}
for(const point of [[0,1,81],[-6.1,1,82.4],[-7.85,1,82],[-28,1,83],[14,1,15],[6.6,1,26.3],[39,16,143],[57,1,-104]])
  assert(R.sheltered(...point),"missing roof "+point);
assert(!R.sheltered(-14,1,82));
assert(!R.sheltered(0,1,31));
const rain=scene.getMeshByName("Fine rain");
camera.position.copyFromFloats(0,2,81);
shadeWorld(1,R.V(0,0,81));
assert(!rain.isEnabled());
camera.position.copyFromFloats(0,2,31);
shadeWorld(2,R.V(0,0,31));
assert(rain.isEnabled());
const drops=rain.getVerticesData("position");
let falling=0;
for(let i=0;i<drops.length;i+=6){
  if(drops[i+4]===drops[i+1])continue;
  falling++;
  assert(!R.sheltered(drops[i],drops[i+1],drops[i+2]));
}
assert(falling>100);
console.log("Rain, lofts, galleries, market shelter and open courtyard passed");
const fixedMap=shadeWorld(0,R.V(4,0,60))._textures.lightMap;
assert(fixedMap);
const initialPools=R.lightPixels();
camera.position.copyFromFloats(113,2,149);
assert.equal(shadeWorld(55,R.V(113,0,149))._textures.lightMap,fixedMap);
assert.deepEqual(R.lightPixels(),initialPools);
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
const {pieces,pianoBar}=await import("../audio.js");
assert.equal(pieces.length,6);
for(let t=1;t<pieces.length;t++){
  let notes=0,duration=0;
  pieces[t].bars.forEach((_,i)=>{
    duration+=pianoBar(t,i,(pitch,offset,gain,length)=>{
      assert(pitch>20&&pitch<90&&offset>=0&&gain>0&&length>0);
      notes++;
    });
  });
  assert(notes>90&&duration>48&&pieces[t].rest>=9);
  console.log(pieces[t].title,notes,"notes",duration.toFixed(1),"seconds");
}
const pools=R.lightPixels();
const spill=(x,y,z)=>pools[4*(Math.floor((z+128)*1.6)*512+Math.floor((x+160)*1.6))+Math.round(y/1.5)];
for(const [x,y,z] of [[-.96,1.44,87.31],[-25,.51,80.62],[4,1.85,60],[-113,.32,18.4]]){
  assert(spill(x,y,z)>65, "missing fixed light at "+[x,y,z]);
}
assert.equal(spill(113,0,149),0);
console.log("Altar candles, hearth, lantern, kiln and unlit tarn passed");

const sitter=A.traveler("a0f10000");
for(const h of new Set(T.seats.map(s=>s.height))){
  for(let j=0;j<=40;j++){
    T.PoseSeated(sitter,h,A.smooth(j/40));
    for(const foot of sitter.boots){
      const p=B.Vector3.TransformCoordinates(R.V(0,-.072,0),foot.computeWorldMatrix(true));
      assert(Math.abs(p.y)<.001,"Sole height at seat "+h+": "+p.y);
    }
  }
}
console.log("Boot contact through all seat heights passed");

const {trailX}=await import("../marches.js");
const obstacles=R.solids.filter(b=>b.p.z>=165 && b.p.x>75);
function checkClear(x,z,r,h){
  const y=T.indoorHeight(x,z);
  assert(T.canExplore({x,z}),"Out of bounds at "+[x,z]);
  const hit=obstacles.find(b=>Math.abs(x-b.p.x)<b.h.x+r &&
    Math.abs(z-b.p.z)<b.h.z+r && b.p.y+b.h.y>y+.24 && b.p.y-b.h.y<y+h);
  assert(!hit,"Blocked by "+hit?.name+" at "+[x,z]);
  return y;
}
let previous=0;
for(let z=170;z<=940;z+=.25){
  const x=z<184?114+(z-170)/7:z<202?116-(z-184)/2:z<224?107+5*(z-202)/22:trailX(z);
  const y=checkClear(x,z,.5,2.72);
  assert(Math.abs(y-previous)<.18);
  previous=y;
}
for(const [x,z] of [[100,569],[101,616],]){
  for(let a=112;a>=x;a-=.2)checkClear(a,z-1,.257,1.68);
  for(let b=z-1;b<=z+4;b+=.2)checkClear(x,b,.257,1.68);
  assert(R.sheltered(x,T.floorHeight(x,z)+1,z+3));
}
console.log("Tarn to High Pass mounted clearance, inn, church and keep access passed");
