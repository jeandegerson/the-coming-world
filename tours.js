// A Vieux Tours study in the editor's ordinary object and brush format.
// New models are appended to the palette to keep previous source IDs stable.
import {
  V,
  Block,
  Beam,
  Surface,
  custom,
  site,
  sites,
  Pyramid,
} from "./render.js";
import { timber, iron, amber, leather, linen } from "./town.js";
const names = [
  "Plumereau",
  "Briçonnet",
  "Rôtisserie",
  "Grand Marché",
  "Change",
  "Tuffeau",
];
const box = (x, y, z, w, h, d, m) =>
  Block("Joinery", V(x, y, z), V(w, h, d), m);
const lime = Surface("Limestone", [186, 169, 141], 0),
  slate = Surface("Slate", [55, 58, 69], 0),
  glass = Surface("Leaded glass", [54, 61, 68], -1),
  honey = Surface("Hearthlight", [245, 176, 95], -1);
lime.WorldScale = 0.29;
slate.WorldScale = 0.54;
honey.Glow = 0.52;
const paint = (rgb) => Surface("Paint", rgb, 1);
const beams = [
  [88, 45, 33],
  [61, 47, 39],
  [108, 49, 38],
  [48, 67, 67],
  [79, 55, 35],
  [118, 104, 86],
].map(paint);
const plaster = [
  [194, 160, 114],
  [186, 171, 145],
  [198, 175, 150],
  [167, 149, 122],
  [204, 180, 139],
].map((c) => Surface("Limewash", c, 2));
function mullion(x, y, z, w, h, m, lit) {
  const face = z > 0 ? 1 : -1;
  box(x, y, z, w + 0.19, h + 0.21, 0.14, m);
  box(x, y, z + face * 0.083, w, h, 0.05, lit ? honey : glass);
  box(x, y, z + face * 0.121, 0.064, h, 0.053, m);
  box(x, y + h * 0.17, z + face * 0.123, w, 0.065, 0.06, m);
  box(x, y - h / 2 - 0.13, z + face * 0.09, w + 0.35, 0.105, 0.29, m);
}
// The shopfront faces south, with a recessed door under the first jetty.
function maison(i) {
  const stone = i === 5,
    oak = beams[i],
    wall = plaster[i] || lime,
    levels = [2, 1, 2, 2, 1, 2][i],
    eave = 3 + levels * 2.55,
    rise = [3.2, 3.6, 3, 2.7, 2.9, 3.55][i],
    front = -3.32;
  box(0, 1.5, 0, 5.38, 3, 6, lime);
  box(-1.25, 1.07, 3.04, 1.02, 2.13, 0.12, timber);
  mullion(0.99, 1.58, 3.05, 1.06, 0.98, oak, i === 2);
  for (let x of [-2.55, -0.85, 2.54])
    box(x, 1.49, -3.03, 0.21, 2.98, 0.2, stone ? lime : oak);
  box(-1.71, 1.18, -3.04, 1.28, 2.37, 0.13, timber);
  for (let h of [0.43, 1.89]) box(-2, h, -3.12, 0.64, 0.053, 0.04, iron);
  box(-1.28, 1, -3.13, 0.1, 0.1, 0.12, honey);
  mullion(0.79, 1.52, -3.065, 2.53, 1.48, oak, i % 3 !== 1);
  box(0.79, 0.69, -3.26, 2.98, 0.14, 0.56, timber);
  if (i % 2 === 0) {
    box(
      0.79,
      2.54,
      -3.44,
      3.11,
      0.11,
      1.05,
      i === 0 ? beams[3] : beams[2],
    ).rotation.x = -0.28;
    box(-2.23, 2.74, -3.65, 0.08, 0.09, 1.44, iron);
    box(-2.23, 2.27, -4.21, 0.12, 0.72, 0.62, oak);
    box(-2.23, 2.27, -4.21, 0.14, 0.38, 0.28, honey);
  }
  box(0, (eave + 3) / 2, -0.15, 5.38, eave - 3, 6.3, wall);
  for (let j = 0; j < levels; j++) {
    const y = 3 + j * 2.55;
    box(0, y, -0.16, 5.51, 0.19, 6.55, stone ? lime : oak);
    if (!stone) {
      for (let x of [-2.56, -1.93, -0.48, 0.48, 1.93, 2.56]) {
        box(x, y + 1.26, front, 0.119, 2.55, 0.125, oak);
        if (!j) box(x, 2.78, -3.18, 0.17, 0.35, 0.44, oak);
      }
      for (const side of [-1, 1]) {
        const a = side * (i === 2 ? -0.49 : 1.95),
          b = side * (i === 2 ? 0.49 : 2.57);
        Beam(
          "Saltire",
          V(a, y + 0.1, front - 0.03),
          V(b, y + 2.46, front - 0.03),
          0.103,
          oak,
        );
        box(side * 2.696, y + 1.3, -0.4, 0.085, 2.55, 0.14, oak);
      }
      box(0, y + 0.48, front, 5.35, 0.107, 0.12, oak);
    }
    for (let side of [-1, 1])
      mullion(
        1.2 * side,
        y + 1.28,
        front - 0.03,
        1.12,
        1.49,
        stone ? lime : oak,
        (i + j + side + 3) % 3 === 0,
      );
    mullion(0, y + 1.23, 3.03, 1.25, 1.32, oak, false);
  }
  box(0, eave, -0.15, 5.52, 0.17, 6.55, stone ? lime : oak);
  const top = eave + rise;
  for (let z of [front, 3]) {
    custom(
      "Gable",
      [V(-2.68, eave, z), V(2.68, eave, z), V(0, top, z)],
      [0, 1, 2],
      { ...wall, layer: 0 },
    );
    for (let s of [-1, 1]) {
      Beam("Bargeboard", V(0, top, z), V(s * 2.74, eave, z), 0.17, oak);
      box(s * 0.78, eave + rise * 0.34, z, 0.105, rise * 0.68, 0.12, oak);
    }
  }
  mullion(0, eave + 0.99, front - 0.044, 0.83, 1.13, oak, i === 4);
  for (let s of [-1, 1]) {
    const slope = Math.atan2(rise, 2.68);
    box(
      s * 1.39,
      top - rise * 0.519,
      -0.22,
      Math.hypot(2.78, rise * 1.037),
      0.18,
      6.87,
      slate,
    ).rotation.z = -s * slope;
    Beam(
      "Verge",
      V(0, top, -3.68),
      V(s * 2.78, eave - 0.12, -3.68),
      0.138,
      oak,
    );
  }
  box(1.58, top - 1.29, 0.8, 0.65, 3.3, 0.8, lime);
  box(1.58, top + 0.35, 0.8, 0.78, 0.2, 0.91, beams[2]);
}
function belfry() {
  box(0, 10, 0, 8, 20, 8, lime);
  for (const y of [1, 7, 14, 20]) box(0, y, 0, 8.63, 0.36, 8.63, lime);
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      box(3.89 * s, 9.6, 3.89 * t, 0.94, 19.2, 0.94, lime);
      for (const h of [3.2, 10, 16.5]) {
        for (const axis of [0, 1]) {
          const arc = [V(1.65 * s, h + 1.71, 4.105 * t)];
          const ids = [];
          for (let n = 0; n <= 10; n++) {
            const theta = (Math.PI * n) / 10;
            arc.push(
              V(
                1.65 * s + 0.785 * Math.cos(theta),
                h + 1.71 + 0.785 * Math.sin(theta),
                4.105 * t,
              ),
            );
            if (n) ids.push(0, n, n + 1);
          }
          custom(
            "Romanesque arch",
            axis ? arc.map((v) => V(v.z, v.y, v.x)) : arc,
            ids,
            glass,
          );
        }
        box(1.65 * s, h, 4.14 * t, 0.12, 3.46, 0.17, lime);
        box(4.14 * t, h, 1.65 * s, 0.17, 3.46, 0.12, lime);
        box(1.65 * s, h, 4.04 * t, 1.57, 3.42, 0.14, glass);
        box(4.04 * t, h, 1.65 * s, 0.14, 3.42, 1.57, glass);
        for (let k = -4; k <= 4; k++) {
          const theta = (k * Math.PI) / 9,
            a = 1.65 * s + Math.sin(theta),
            y = h + 1.71 + Math.cos(theta);
          box(a, y, 4.1 * t, 0.34, 0.42, 0.24, lime).rotation.z = -theta;
          box(4.1 * t, y, a, 0.24, 0.42, 0.34, lime).rotation.x = theta;
        }
      }
    }
  Pyramid("Bell roof", 0, 20, 0, 8.42, 3.25, slate);
  box(0, 23.8, 0, 0.14, 2, 0.14, iron);
  box(0, 24, 0, 1.12, 0.13, 0.14, iron);
}
export function toursPalette() {
  for (const [i, name] of names.entries()) site(name, 0, 0, () => maison(i));
  site("Charlemagne", 0, 0, belfry);
  site("Trestles", 0, 0, () => {
    box(0, 0.81, 0, 1.8, 0.11, 0.74, timber);
    for (let s of [-1, 1]) {
      box(0.67 * s, 0.4, 0, 0.14, 0.8, 0.59, leather);
      box(0, 0.46, s * 0.81, 1.83, 0.11, 0.32, timber);
      for (let t of [-1, 1])
        box(0.73 * t, 0.24, s * 0.81, 0.14, 0.48, 0.31, timber);
    }
    box(0, 0.876, 0, 0.56, 0.03, 0.76, linen);
    box(0.31, 1.01, 0, 0.15, 0.29, 0.15, leather);
    box(0, 1, 0, 0.055, 0.21, 0.055, amber);
  });
}
export const dimensions = Object.fromEntries([
  ...names.map((n) => [n, [2.69, 3.08]]),
  ["Charlemagne", [4.35, 4.35]],
  ["Trestles", [0.97, 1]],
]);
export function toursPlan() {
  const objects = [],
    strokes = [];
  function add(kind, x, z, degrees = 0, scale = 1) {
    const source = sites.findLastIndex((s) => s.kind === kind);
    if (source < 0) throw Error(kind);
    objects.push({ x, z, angle: (degrees * Math.PI) / 180, scale, source });
  }
  const lane = (width, ...points) =>
    strokes.push({ type: "Cobbles", width, points });
  // Fractions of a bay offset the rooflines while keeping party walls close.
  let sequence = 0;
  function row(x, z, face, n, scale = 1, bend = 0) {
    const angle = (face * Math.PI) / 180;
    for (let i = 0; i < n; i++) {
      const k = sequence++,
        d = 5.59 * scale * i,
        offset = 0.11 * Math.sin(k * 3.9) + bend * i;
      add(
        names[[0, 2, 1, 3, 5, 4, 2, 3, 0, 1, 5][k % 11]],
        x + d * Math.cos(angle) + offset * Math.sin(angle),
        z - d * Math.sin(angle) + offset * Math.cos(angle),
        face,
        scale,
      );
    }
  }
  // Place Plumereau. Four staggered openings lead into the surrounding lanes.
  row(-17, 44, 0, 3, 1, 0.1);
  row(4.4, 44.7, 0, 3, 1, -0.2);
  row(-18, 22, -90, 2, 0.97);
  row(-20.4, 33.6, -90, 1);
  row(19.9, 22, 90, 2, 0.92);
  row(20.9, 37.8, 90, 1, 0.93);
  row(5.5, 11.6, 180, 1, 0.92);
  row(-9.2, 11.3, 180, 2, 0.95);
  // A narrow processional street opening onto the collegiate forecourt.
  row(-10.5, 51.1, -90, 2, 0.95, 0.42);
  row(5.65, 56.5, 90, 2, 0.96, -0.28);
  add("Charlemagne", -17.5, 65);
  row(12.5, 63.3, 0, 4, 0.99, -0.17);
  row(-30, 56, -90, 3, 1.02);
  row(-27, 74, 0, 2, 0.88);
  // The inn court, narrow street south and a second, smaller market yard.
  row(-7, -17, -90, 5, 0.94, -0.11);
  row(6.8, 5.2, 90, 5, 0.94, 0.19);
  row(-10, -23, 180, 4, 0.95);
  row(23, -23, 180, 3);
  row(-35, -7, -90, 5, 1);
  row(-38, 23, 0, 3, 0.99);
  row(-27.5, 16.6, 180, 1, 0.86);
  row(-35, 43, -90, 2, 1);
  row(-49, 33, -90, 4, 0.95);
  row(-42.5, 57, 0, 2, 0.92);
  row(32, 39, 90, 4);
  row(29, 9, 180, 3, 1.01);
  row(43, 15, -90, 4, 0.98);
  row(31, 48, 0, 4, 1.04);
  row(53, 34, -90, 2, 1.05);
  row(-56, 8, -73, 3, 0.94);
  row(-66, 46, 12, 3, 0.95);
  row(-53, -14, 169, 3, 0.92);
  row(48, -10, 163, 3);
  row(29, -40, 191, 3, 0.91);
  row(-20, -44, -157, 3, 0.94);
  row(62, 0, 73, 3, 0.94);
  row(57, 68, 24, 2, 0.95);
  // Gardens, tables, stools and lighting.
  for (const [x, z] of [
    [-10, 22],
    [-10, 25.6],
    [-10, 29.4],
    [-7, 35],
    [-3, 35],
    [-19, 1],
    [-20, 5],
    [13, 20],
  ])
    add("Trestles", x, z, x === -10 ? 90 : 7);
  for (const [x, z] of [
    [-11, 32],
    [-8, 19],
    [11, 39],
    [18, 26],
    [-7, 59],
    [-21, 54],
    [-32, 28],
    [37, 16],
    [0, -24],
    [-24, -15],
  ])
    add("Lamp", x, z);
  for (const [x, z] of [
    [-12, 21],
    [12, 16],
    [-22, 6],
    [-31, 18],
    [29, 43],
    [-27, 53],
  ])
    add("Barrel", x, z);
  for (const [x, z] of [
    [-35, 34],
    [-32, 31],
    [-24, 61],
    [10, 55],
    [22, 54],
    [23, 4],
    [-18, -9],
    [18, -12],
    [-41, 7],
    [-62, 29],
    [-51, 70],
    [-43, 90],
    [-21, 96],
    [44, 70],
    [66, 37],
    [53, -4],
    [-17, -37],
    [27, -32],
    [42, -26],
    [-46, -22],
    [-53, -5],
    [-69, 54],
    [8, 65],
    [68, 10],
  ])
    add("Oak", x, z, 0, 0.86);
  for (const [x, z] of [
    [-29, 29],
    [-40, 38],
    [-11, 62],
    [12, 54],
    [-17, -6],
    [20, -9],
  ])
    add("Bench", x, z);
  lane(8, [0, -67], [1, -34], [0, -14], [-1, 4], [-3, 18]);
  lane(8, [-22, 3], [-14, 4], [-5, 4]);
  lane(6, [-26, 29], [-22, 13], [-22, 4], [-21, -14], [-4, -16]);
  lane(7, [-50, 26], [-31, 29], [-20, 28], [0, 28]);
  lane(6, [-24, 23], [-23, 45], [-24, 53], [-18, 55]);
  lane(6, [-43, 23], [-42, 52], [-32, 51], [-19, 52]);
  lane(6, [0, 37], [-1, 44], [-3.8, 51], [-4.7, 58], [0, 67]);
  lane(14, [-17, 55], [-10, 60], [-3, 60], [2, 62]);
  lane(6, [10, 51], [25, 52], [33, 54], [48, 55]);
  lane(6, [15, 26], [24, 23], [38, 23], [37, 43], [25, 45], [10, 49]);
  lane(6, [26, 25], [26, 13], [11, 15]);
  lane(6, [13, 4], [13, -15], [-3, -17]);
  lane(5, [-33, 28], [-53, 27], [-66, 45], [-52, 61], [-30, 53]);
  lane(5, [35, 24], [47, 26], [60, 30], [49, 52]);
  lane(5, [40, -12], [29, -32], [7, -41], [-15, -35], [-38, -23]);
  return { objects, strokes, light: 1.28 };
}
