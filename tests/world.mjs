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
assert.equal(T.stock.length, 64);
assert.equal(new Set(T.stock.map((o) => o.action.id)).size, 64);
assert.equal(T.seats.length, 11);
assert.equal(T.monks.length, 2);
assert.equal(T.prayingFigures.length, 2);
assert.equal(T.merchants.length, 4);
assert.equal(T.residents.length, 3);
assert.ok(!T.InRiver(R.V(T.RiverCenter(71), 0, 71)));
assert.ok(T.InRiver(R.V(T.RiverCenter(78), 0, 78)));
assert.ok(!T.InRiver(R.V(T.RiverCenter(89.3), 0, 89.3)));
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
scene.dispose();
