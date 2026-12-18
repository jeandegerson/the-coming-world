import assert from "node:assert/strict";
import B from "babylonjs";
globalThis.BABYLON = B;
const T = await import("../town.js"),
  R = await import("../render.js"),
  A = await import("../actors.js"),
  N = await import("../network.js");
let scene = new B.Scene(new B.NullEngine());
const U = await import("../tours.js");
R.renderer(scene, {});
T.town(true);
T.palette();
U.toursPalette();
R.bake();
const objects = U.toursPlan().objects.map(({ x, z, source, angle, scale }) => {
  let kind = R.sites[source].kind;
  let [w, d] = U.dimensions[kind] ||
    { Bench: [1.25, 0.28], Barrel: [0.25, 0.25] }[kind] || [0.25, 0.25];

  return { x, z, kind, w: w * scale, d: d * scale, angle };
});
const label = (o) =>
  o.kind + "(" + Math.round(o.x) + "," + Math.round(o.z) + ")";
function hits(a, b) {
  const extent = (o, t) =>
    Math.abs(Math.cos(t - (o.angle || 0))) * o.w +
    Math.abs(Math.sin(t - (o.angle || 0))) * o.d;
  return Math.min(
    ...[a.angle || 0, b.angle || 0]
      .flatMap((t) => [t, t + Math.PI / 2])
      .map(
        (t) =>
          extent(a, t) +
          extent(b, t) -
          Math.abs((a.x - b.x) * Math.cos(t) - (a.z - b.z) * Math.sin(t)),
      ),
  );
}
const fixed = R.solids
  .filter(
    (b) =>
      b.p.y + b.h.y > 0.25 &&
      b.p.y - b.h.y < 1.7 &&
      Math.abs(b.p.x) < 80 &&
      Math.abs(b.p.z) < 100,
  )
  .map(({ name, p, h }) => ({ kind: name, x: p.x, z: p.z, w: h.x, d: h.z }));
for (let [i, a] of objects.entries()) {
  const conflicts = objects
    .slice(i + 1)
    .concat(fixed)
    .filter((b) => hits(a, b) > 0.05);
  assert.equal(
    conflicts.length,
    0,
    label(a) + " overlaps " + conflicts.map(label),
  );
}
for (let r of T.residents) {
  for (let i = 1; i < r.route.length; i++) {
    for (let u = 0; u <= 100; u++) {
      const v = B.Vector3.Lerp(r.route[i - 1], r.route[i], u / 100);
      const bad = objects.find((b) => hits({ ...v, w: 0.28, d: 0.28 }, b) > 0);
      if (bad)
        assert.fail("Blocked resident " + r.role + " near " + label(bad));
    }
  }
}
const grid = new Uint8Array(801 * 801);
const key = (x, z) =>
  Math.round((x + 100) * 4) + 801 * Math.round((z + 70) * 4);
for (const o of [...objects, ...fixed]) {
  const r = o.w + o.d + 1;
  for (let x = Math.floor(o.x - r); x < o.x + r; x += 0.25)
    for (let z = Math.floor(o.z - r); z < o.z + r; z += 0.25) {
      if (x < -99 || x > 99 || z < -69 || z > 129) continue;
      const a = o.angle || 0,
        c = Math.cos(a),
        s = Math.sin(a),
        dx = x - o.x,
        dz = z - o.z;
      if (
        Math.abs(dx * c - dz * s) < o.w + 0.26 &&
        Math.abs(dx * s + dz * c) < o.d + 0.26
      )
        grid[key(x, z)] = 1;
    }
}
for (let x = 0; x <= 800; x++)
  for (const k of [x, 800 * 801 + x, x * 801, x * 801 + 800]) grid[k] = 1;
let todo = [key(-5, 25)];
while (todo.length) {
  const k = todo.pop();
  if (grid[k]) continue;
  grid[k] = 2;
  todo.push(k - 1, k + 1, k - 801, k + 801);
}
for (let [x, z] of [
  [1, 60],
  [-0.4, -12],
  [-40, 34],
  [0, -67],
  [0, 1],
  [-5, 25],
  [-3, 51],
  [-10, 60],
  [0, 77],
  [22, 84],
  [-27, 3],
  [-27, 37],
  [24, 30],
  [-40, 33],
  [37, 24],
  [-17, 125],
])
  assert.equal(grid[key(x, z)], 2, "blocked " + x + "," + z);
console.log(
  "connected",
  objects.length,
  "objects",
  objects.filter((o) => U.dimensions[o.kind]?.[0] === 2.69).length,
  "houses",
);
