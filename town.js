import {
  site,
  precinct,
  frontage,
  foliage,
  V,
  Joint,
  Block,
  Form,
  Oval,
  Pyramid,
  Beam,
  Surface,
  custom,
  noise,
  Random,
  degree,
  rot,
} from "./render.js";
export const residents = [],
  prayingFigures = [],
  people = [],
  stock = [],
  seats = [],
  monks = [],
  merchants = [],
  Time = { time: 0, deltaTime: 0 };
export let millWheel,
  stone,
  paving,
  plaster,
  timber,
  roof,
  earth,
  iron,
  amber,
  leather,
  linen,
  madder,
  spruce,
  sage,
  grain;
const scenery = null,
  random = new Random(27),
  R = (...args) => args,
  PortraitTint = (color) => Surface("Tint", color, -1);
const PortraitIndex = (id, m, c) => (Math.imul(id, m) >>> 16) % c;
const clamp = (x) => Math.max(0, Math.min(x, 1)),
  lerp = (a, b, t) => a + (b - a) * t,
  approach = (a, b, d) => a + Math.sign(b - a) * Math.min(Math.abs(a - b), d);
function RegisterSeat(board, position, heading, height) {
  let seat = { position, heading, height };
  board.action = seat;
  seats.push(seat);
}
function SaleObject(o, sku, label, price, index) {
  o.action = { sku, label, price, id: sku + "-" + index };
  stock.push(o);
}
function AddMerchant(name, p, y, w) {
  let f = CreateFigure(name, w);
  f.root.position = p;
  f.root.rotation.y = y * degree;
  people.push(f.root);
  merchants.push(f);
}
function AddMonk(name, w, route, offset) {
  let figure = CreateFigure(name, w);
  people.push(figure.root);
  monks.push({ figure, route: [...route, route[0]], offset });
}
let editing = false;
export function town(editor = false) {
  editing = editor;
  stone = Surface("Rubble masonry", [103, 87, 71, 255], 0);

  paving = Surface("Cobbles", [128, 105, 81, 255], 0);

  plaster = Surface("Lime plaster", [140, 119, 93, 255], 2);
  timber = Surface("Oak", [67, 48, 37, 255], 1);
  roof = Surface("Weathered shingles", [76, 58, 48, 255], 0);

  earth = Surface("Earth", [96, 91, 64, 255], 2);

  iron = Surface("Iron", [36, 30, 29, 255], 2);
  amber = Surface("Light", [255, 150, 59], -1);
  amber.Glow = 0.9;
  roof.WorldScale = 0.43;
  stone.WorldScale = 0.3;
  paving.WorldScale = 0.31;
  plaster.WorldScale = 0.54;
  earth.WorldScale = 0.17;
  leather = Surface("Leather", [55, 39, 33, 255], 1);
  linen = Surface("Linen", [156, 143, 118, 255], 2);

  madder = Surface("Madder", [132, 47, 32, 255], 2);
  spruce = Surface("Fir needles", [39, 55, 43, 255], 2);
  sage = Surface("Sage", [74, 85, 50, 255], 2);
  grain = Surface("Ochre", [190, 129, 60, 255], 2);

  landscape();
  village();
  precinct(() => {
    Church();
    Monastery();
    abbeyRooms();
  });
  for (let f of prayingFigures) {
    f.root.position.x *= -1.5;
    f.root.position.z = 72 + (f.root.position.z - 72) * 1.55;
  }
  for (let monk of monks)
    monk.route = monk.route.map((p) =>
      V(-1.5 * p.x, 0, 72 + (p.z - 72) * 1.55),
    );
  mill();
  let innBench = Block(
    "Inn bench seat",
    V(3.86, 0.48, 8.65),
    V(0.38, 0.12, 1.58),
    timber,
  );
  RegisterSeat(innBench, V(3.86, 0, 8.65), 270, 0.54);
  for (let side = -1; side <= 1; side += 2)
    Block(
      "Bench leg",
      V(3.86, 0.22, 8.65 + side * 0.58),
      V(0.27, 0.45, 0.12),
      timber,
    );
  for (let i = 0; i < 3; i++) {
    let z = 26.5 + i * 0.58;
    Block("Market crate", V(9.3, 0.23, z), V(0.51, 0.46, 0.52), timber);
    Block("Crate rim", V(9.3, 0.48, z), V(0.54, 0.08, 0.54), leather);
  }

  Block("Well", V(7, 0.48, 30), V(2, 0.95, 2), stone, true);
  Beam("Well posts", V(6.1, 0.9, 30), V(6.1, 2.7, 30), 0.15, timber);
  Beam("Well posts", V(7.9, 0.9, 30), V(7.9, 2.7, 30), 0.15, timber);
  Beam("Well crossbar", V(5.9, 2.7, 30), V(8.1, 2.7, 30), 0.16, timber);

  WoodAndMarket();
  RegisterSeat(Table(229, 19, 2.6, 0.49, 0.49), V(229, 0, 19), 180, 0.49);
  SpawnResident(-2.2, 0.08, [92, 61, 54, 255]);
  SpawnResident(2.4, 0.47, [58, 67, 77, 255]);
  SpawnResident(-1.1, 0.78, [77, 74, 50, 255]);
}
function Taper(x, y, z, h) {
  Piece("Beeswax", x, y + h / 2, z, 0.047, h, 0.047, linen);
  Oval("Flame", scenery, V(x, y + h + 0.04, z), V(0.038, 0.1, 0.038), amber);
}
function Cask(x, z) {
  Form(
    scenery,
    "Coopered oak",
    timber,
    R(0, 0.29, 0.29),
    R(0.41, 0.352, 0.352),
    R(0.83, 0.29, 0.29),
  ).position = V(x, 0, z);
  for (let y of [0.16, 0.65])
    Form(
      scenery,
      "Hoop",
      iron,
      R(y, 0.33, 0.33),
      R(y + 0.043, 0.33, 0.33),
    ).position = V(x, 0, z);
  Piece("Barrel core", x, 0.39, z, 0.47, 0.76, 0.47, timber, true);
}
function Table(x, z, w, d, h) {
  let board = Piece("Oak board", x, h - 0.055, z, w, 0.11, d, timber, true);
  for (let i = -1; i <= 1; i += 2)
    for (let j = -1; j <= 1; j += 2)
      Piece(
        "Trestle",
        x + i * (w / 2 - 0.094),
        h / 2,
        z + j * (d / 2 - 0.094),
        0.105,
        h,
        0.105,
        timber,
      );
  return board;
}

function Room(x, z, side, kind) {
  let books = kind == 0,
    bakery = kind == 7;

  let front = x + side * 2.25,
    back = x - side * 2.24;
  Piece("Rear wall", back, 1.1, z, 0.22, 2.2, 5.7, stone, true);
  for (let s = -1; s <= 1; s += 2)
    Piece("Return wall", x, 1.1, z + s * 2.74, 4.7, 2.2, 0.22, stone, true);
  // Opening runs from -1.50 to +.16, clear of the street window.
  Piece("Short pier", front, 1.1, z - 2.175, 0.23, 2.2, 1.35, stone, true);
  Piece("Long pier", front, 1.1, z + 1.505, 0.23, 2.2, 2.69, stone, true);
  Piece("Threshold", front, 0.005, z - 0.67, 1.26, 0.07, 1.66, stone, true);
  Piece(
    "Open plank door",
    front - side * 0.84,
    1,
    z - 1.48,
    1.5,
    2,
    0.09,
    timber,
    true,
  );
  for (let j = 0; j < 2; j++)
    Piece(
      "Strap",
      front - side * 0.8,
      0.44 + j * 1.15,
      z - 1.42,
      1.38,
      0.07,
      0.03,
      iron,
    );
  for (let j = 0; j < 15; j++)
    Piece(
      "Floorboard",
      x,
      -0.04,
      z - 2.52 + j * 0.36,
      4.45,
      0.08,
      0.358,
      timber,
      true,
    );
  for (let j = 0; j < 4; j++)
    Piece("Joist", x, 2.15, z - 2.25 + j * 1.5, 4.5, 0.15, 0.16, timber);
  Piece("Rug", x, 0.012, z - 0.46, 1.97, 0.018, 1.28, madder);
  for (let s = -1; s <= 1; s += 2)
    Piece(
      "Woven border",
      x + s * 0.85,
      0.023,
      z - 0.46,
      0.05,
      0.01,
      1.27,
      linen,
    );
  Table(x, z + 1.35, 2.16, 0.81, 0.79);
  RegisterSeat(
    Table(x, z + 2.13, 1.96, 0.34, 0.43),
    V(x, 0, z + 2.13),
    180,
    0.43,
  );
  Chair(x - 0.77, z + 0.57, 0);
  Chair(x + 0.77, z + 0.57, 0);
  Taper(x + 0.78, 0.79, z + 1.3, 0.26);
  Lantern(x, 1.89, z + 0.48);
  if (books) {
    for (let j = 0; j < 4; j++) {
      let y = 0.48 + j * 0.405;
      Piece(
        "Book shelf",
        back + side * 0.31,
        y,
        z,
        0.43,
        0.058,
        3.35,
        timber,
        true,
      );
      for (let k = 0; k < 21; k++) {
        let h = 0.21 + ((k * 3 + j) % 5) * 0.029;
        Piece(
          "Bound volume",
          back + side * 0.34,
          y + 0.03 + h / 2,
          z - 1.52 + k * 0.144,
          0.3,
          h,
          0.127,
          k % 4 == 0 ? madder : k % 3 == 0 ? sage : leather,
        );
      }
    }
    for (let s = -1; s <= 1; s += 2) {
      Piece(
        "Manuscript",
        x + s * 0.18,
        0.825,
        z + 1.39,
        0.35,
        0.05,
        0.51,
        linen,
      );
      for (let i = 0; i < 6; i++)
        Piece(
          "Staff",
          x + s * 0.18,
          0.853,
          z + 1.22 + i * 0.061,
          0.25,
          0.003,
          0.009,
          i % 3 == 0 ? madder : iron,
        );
    }
  } else {
    let stove = back + side * 0.48;
    Piece("Fireback", stove, 1.05, z - 0.05, 0.65, 2.1, 1.66, stone, true);
    Piece("Hearth", stove + side * 0.34, 0.59, z, 0.07, 1.1, 1.19, iron);
    Piece("Mantel", stove, 1.22, z, 0.98, 0.15, 1.81, stone);
    for (let j = 0; j < 6; j++)
      Pyramid(
        "Embers",
        stove + side * 0.43,
        0.08,
        z - 0.4 + j * 0.16,
        0.2,
        0.22 + (j % 3) * 0.14,
        amber,
      );
    for (let i = 0; i < 5; i++) {
      let a = x - 0.82 + 0.3 * i;
      if (bakery)
        SaleObject(
          Oval(
            "Rye loaf",
            scenery,
            V(a, 0.884, z + 1.31),
            V(0.28, 0.19, 0.39),
            grain,
          ),
          "bread",
          "Bread",
          2,
          i,
        );
      else {
        let mug = Form(
          scenery,
          "Earthen mug",
          leather,
          R(0, 0.057, 0.057),
          R(0.15, 0.078, 0.078),
        );
        mug.position = V(a, 0.79, z + 1.27 + (i % 2) * 0.23);

        SaleObject(mug, "ale", "Ale", 3, i);
      }
    }
    Cask(back + side * 0.64, z - 2);
    Cask(back + side * 0.64, z + 2);
  }

  if (!books)
    AddMerchant(
      bakery ? "Baker" : "Innkeeper",
      V(x + 1.55, 0, z + 1.28),
      270,
      bakery ? linen : madder,
    );
}

function Monastery() {
  Piece(
    "Church passage floor",
    -6.1,
    -0.08,
    82.4,
    2.6,
    0.16,
    2.5,
    paving,
    true,
  );
  Piece(
    "Church passage lintel",
    -6.1,
    2.96,
    82.4,
    2.65,
    0.37,
    2.72,
    stone,
    true,
  );
  for (let side = -1; side <= 1; side += 2)
    Piece(
      "Church passage wall",
      -6.1,
      1.35,
      82.4 + side * 1.23,
      2.62,
      2.7,
      0.23,
      stone,
      true,
    );

  for (let x of [-7.85, -21.0]) {
    Piece("Cloister pavement", x, -0.07, 82.5, 2.7, 0.14, 18.7, paving, true);
    Piece("Slate walk roof", x, 3.1, 82.5, 2.85, 0.23, 18.75, roof, true);
  }
  for (let z of [74.48, 90.52]) {
    Piece(
      "Cloister pavement",
      -14.42,
      -0.073,
      z,
      10.45,
      0.144,
      2.7,
      paving,
      true,
    );
    Piece("Slate walk roof", -14.42, 3.1, z, 10.48, 0.23, 2.78, roof, true);
  }
  for (let i = 0; i <= 6; i++) {
    let z = 75 + 2.5 * i;
    for (let x of [-9.18, -19.67]) {
      CloisterPier(x, z);
      if (i < 6) CloisterArch(x, z + 1.25, true, 2.5);
    }
  }
  for (let i = 1; i < 4; i++) {
    let x = -19.67 + 2.6225 * i;
    CloisterPier(x, 75);
    CloisterPier(x, 90);
  }
  for (let i = 0; i < 4; i++) {
    let x = -19.67 + 2.6225 * (i + 0.5);
    CloisterArch(x, 75, false, 2.6225);
    CloisterArch(x, 90, false, 2.6225);
  }

  Piece("Garden soil", -14.4, -0.082, 82.5, 9.7, 0.065, 13.1, earth, true);
  Piece("Garden gravel", -14.4, -0.035, 82.5, 1.4, 0.064, 13.25, paving, true);
  for (let side = -1; side <= 1; side += 2) {
    let x = -14.4 + side * 2.65;
    for (let j = 0; j < 2; j++) {
      let z = 79.4 + j * 6.2;
      Piece("Herb bed", x, 0.065, z, 3.6, 0.13, 4.4, earth);
      for (let k = 0; k < 8; k++) {
        let px = x + ((k % 4) - 1.5) * 0.63;
        let pz = z + (Math.floor(k / 4) - 0.5) * 2.1;
        Oval(
          "Medicinal herbs",
          scenery,
          V(px, 0.19, pz),
          V(0.47, 0.47, 0.48),
          k % 3 == 0 ? spruce : sage,
        );
        if (k % 3 == 1)
          Oval(
            "Herb flowers",
            scenery,
            V(px, 0.44, pz),
            V(0.15, 0.13, 0.17),
            linen,
          );
      }
    }
  }
  Piece("Cross walk", -14.4, -0.036, 82.5, 10, 0.06, 1.35, paving, true);
  Piece("Garden basin", -14.4, 0.35, 82.5, 1.63, 0.7, 1.63, stone, true);
  Piece(
    "Basin water",
    -14.4,
    0.707,
    82.5,
    1.36,
    0.015,
    1.36,
    Surface("Still water", [61, 82, 91, 255], 2),
  );

  Piece(
    "Dormitory upper storey",
    -23.8,
    4.15,
    84.5,
    3.25,
    2.2,
    16.1,
    plaster,
    true,
  );
  for (let i = 0; i < 7; i++)
    Piece(
      "Dormitory window",
      -22.14,
      4.15,
      77.9 + i * 2.02,
      0.075,
      0.93,
      0.48,
      i % 3 == 0 ? amber : iron,
    );
  let dormRoof = Piece(
    "Dormitory slate",
    -23.58,
    5.57,
    84.5,
    4.2,
    0.24,
    16.65,
    roof,
  );
  dormRoof.rotation = rot(0, 0, -15);
  Piece(
    "Chapter house wall",
    -14.44,
    2.03,
    97.8,
    15.75,
    4.06,
    0.47,
    stone,
    true,
  );
  for (let i = 0; i < 5; i++)
    Piece(
      "Chapter house window",
      -20.1 + i * 2.75,
      2.13,
      97.535,
      0.71,
      1.5,
      0.09,
      i % 2 == 0 ? amber : iron,
    );

  BuildMonasticRooms();
  let habit = Surface("Monastic wool", [54, 48, 44, 255], 2);
  let route = [
    V(-7.7, 0, 74.18),
    V(-21, 0, 74.18),
    V(-21, 0, 90.72),
    V(-7.7, 0, 90.72),
  ];
  AddMonk("Cloister monk", habit, route, 3.2);
  AddMonk("Gardener monk", habit, route, 25.7);
  let prayer = CreateFigure("Praying monk", habit);
  prayer.root.position = V(-0.65, 0, 84.8);
  prayer.body.rotation = rot(10, 0, 0);
  prayer.leftArm.rotation = rot(-34, 0, -14);
  prayer.rightArm.rotation = rot(-34, 0, 14);
  people.push(prayer.root);
  prayingFigures.push(prayer);
}
function BuildMonasticRooms() {
  Piece("South enclosure", -13.65, 1.78, 72.9, 17.35, 3.56, 0.46, stone, true);
  Piece("South enclosure coping", -13.65, 3.59, 72.9, 17.35, 0.28, 0.64, stone);
  Piece(
    "North enclosure return",
    -5.32,
    1.8,
    91.4,
    0.43,
    3.6,
    2.9,
    stone,
    true,
  );
  Piece(
    "South enclosure return",
    -5.31,
    1.8,
    73.36,
    0.46,
    3.6,
    1.15,
    stone,
    true,
  );
  for (let z of [74.35, 91.9])
    Piece("West enclosure return", -22.14, 1.8, z, 0.4, 3.6, 2.53, stone, true);
  // Separate chapter-room front with a central doorway from the north walk.
  for (let x of [-19, -9.85])
    Piece("Chapter room front", x, 1.46, 91.53, 7.5, 2.92, 0.22, stone, true);
  Piece(
    "Chapter room lintel",
    -14.43,
    2.77,
    91.53,
    1.85,
    0.32,
    0.24,
    stone,
    true,
  );
  Piece("Chapter floor", -14.43, -0.072, 94.62, 15.1, 0.14, 6.29, paving, true);
  Piece("Chapter roof", -14.42, 3.62, 94.55, 15.6, 0.23, 6.6, roof, true);
  Piece(
    "Chapter west return",
    -22.14,
    1.6,
    94.61,
    0.32,
    3.2,
    6.35,
    stone,
    true,
  );
  Piece("Chapter east return", -6.68, 1.6, 94.61, 0.32, 3.2, 6.35, stone, true);
  Table(-17.86, 95.65, 2.86, 0.96, 0.72);
  Table(-11.86, 95.65, 2.86, 0.96, 0.72);
  Table(-17.86, 96.78, 2.67, 0.4, 0.46);
  Table(-11.86, 96.78, 2.67, 0.4, 0.46);
  Taper(-17.95, 0.72, 95.65, 0.2);
  Piece("Open chapter book", -17.49, 0.755, 95.62, 0.43, 0.036, 0.3, linen);
  for (let i = 0; i < 5; i++) {
    Piece(
      "Monastic cupboard",
      -10.5 + i * 0.59,
      0.62,
      97.42,
      0.56,
      1.24,
      0.28,
      timber,
    );
    Piece(
      "Cupboard latch",
      -10.5 + i * 0.59,
      0.62,
      97.26,
      0.11,
      0.09,
      0.06,
      iron,
    );
  }
}

function CloisterPier(x, z) {
  Piece("Pier plinth", x, 0.13, z, 0.53, 0.26, 0.53, stone, true);
  Piece("Cloister pillar", x, 1.05, z, 0.29, 1.83, 0.29, stone, true);
  Piece("Carved capital", x, 1.99, z, 0.52, 0.18, 0.52, stone);
}

function CloisterArch(x, z, alongZ, span) {
  let radius = span * 0.5;
  for (let i = 0; i < 9; i++) {
    let angle = (Math.PI * (i + 0.5)) / 9;
    let along = radius * Math.cos(angle);
    let y = 1.91 + Math.sin(angle) * 0.82;
    let block = Piece(
      "Cloister arch stone",
      x + (alongZ ? 0 : along),
      y,
      z + (alongZ ? along : 0),
      alongZ ? 0.31 : 0.43,
      0.25,
      alongZ ? 0.43 : 0.31,
      stone,
    );
    let rotation =
      Math.atan2(0.82 * Math.cos(angle), -radius * Math.sin(angle)) *
      (1 / degree);
    block.rotation = alongZ ? rot(-rotation, 0, 0) : rot(0, 0, rotation);
  }
  Piece(
    "Arcade cornice",
    x,
    2.92,
    z,
    alongZ ? 0.37 : span,
    0.15,
    alongZ ? span : 0.37,
    stone,
  );
}

function Church() {
  let coloredGlass = Surface("Dark stained glass", [65, 52, 62, 255], 2);
  Piece("Churchyard", 0, -0.09, 67.4, 12, 0.18, 8.8, paving, true);
  Piece("Nave pavement", 0, -0.067, 81, 10, 0.14, 18.4, paving, true);
  Piece("West porch", 0, 0.018, 71.9, 3.5, 0.055, 2.35, stone, true);
  Piece("West gallery", 0, 5.53, 72, 10, 4.94, 0.58, stone, true);
  Piece("Chancel wall", 0, 4, 90, 10, 8, 0.51, stone, true);
  Piece("Runner", 0, 0.017, 80.5, 1.86, 0.02, 14.8, madder);
  for (let s = -1; s <= 1; s += 2) {
    Piece("Portal", s * 3.18, 1.56, 72, 3.64, 3.12, 0.58, stone, true);
    Piece("Open church door", s * 1.35, 1.5, 72.9, 0.13, 3, 1.38, timber, true);
    if (s > 0) Piece("Aisle", 4.85, 4, 81, 0.4, 8, 18, stone, true);
    else {
      Piece(
        "West aisle toward entrance",
        -4.85,
        4,
        76.55,
        0.4,
        8,
        9.1,
        stone,
        true,
      );
      Piece(
        "West aisle toward altar",
        -4.85,
        4,
        86.95,
        0.4,
        8,
        6.1,
        stone,
        true,
      );
      Piece(
        "Cloister door lintel",
        -4.85,
        5.36,
        82.4,
        0.48,
        5.28,
        2.6,
        stone,
        true,
      );
    }
    Piece("Bell tower", s * 4.04, 7.45, 71.1, 3.13, 14.9, 2.42, stone, true);
    Pyramid("Slate spire", s * 4.04, 14.9, 71.1, 3.56, 8.45, roof);
    Piece("Steeple cross", s * 4.04, 23.67, 71.1, 0.09, 0.83, 0.075, iron);
    Piece("Steeple cross arm", s * 4.04, 23.78, 71.1, 0.52, 0.089, 0.075, iron);
    for (let corner = -1; corner <= 1; corner += 2)
      for (let depth = -1; depth <= 1; depth += 2) {
        let px = s * 4.04 + corner * 1.38,
          pz = 71.1 + depth * 1.05;
        Piece("Tower pinnacle base", px, 14.96, pz, 0.48, 1.15, 0.48, stone);
        Pyramid("Tower pinnacle", px, 15.55, pz, 0.51, 1.12, roof);
      }
    for (let j = 0; j < 3; j++) {
      Piece(
        "String course",
        s * 4.04,
        5.6 + j * 4.55,
        71.1,
        3.39,
        0.22,
        2.69,
        stone,
      );
      for (let a = -1; a <= 1; a += 2)
        Piece(
          "Belfry opening",
          s * 4.04 + a * 0.41,
          4.23 + j * 4.55,
          69.86,
          0.41,
          1.7,
          0.11,
          iron,
        );
    }
    Lantern(s * 1.92, 2.46, 71.43);
    Piece("Brocade edge", s * 0.84, 0.03, 80.5, 0.04, 0.012, 14.77, grain);
    let slope = Piece("Nave roof", s * 2.67, 9.54, 81, 6.25, 0.29, 19.2, roof);
    slope.rotation = rot(0, 0, -s * 30.5);
    for (let i = 0; i < 5; i++) {
      let z = 74.2 + i * 3.39;
      Piece("Buttress", s * 5.22, 3.21, z, 0.77, 6.42, 0.72, stone, true);
      Piece("Pier", s * 3.24, 2.48, z, 0.52, 4.96, 0.52, stone, true);
      Piece("Capital", s * 3.24, 4.87, z, 0.86, 0.32, 0.86, stone);
      Beam("Vault rib", V(s * 3.24, 4.96, z), V(0, 7.64, z), 0.27, stone);
      Beam("Wall rib", V(s * 3.24, 4.96, z), V(s * 4.8, 6.41, z), 0.23, stone);
      // The western center bay is the portal to the cloister.
      if (s < 0 && i == 2) continue;
      Piece(
        "Dark lancet",
        s * 4.63,
        3.66,
        z + 1.22,
        0.09,
        3.26,
        1.05,
        coloredGlass,
      );
      Piece(
        "Stone tracery",
        s * 4.55,
        3.66,
        z + 1.22,
        0.11,
        3.36,
        0.085,
        stone,
      );
      for (let j = 0; j < 4; j++)
        Piece(
          "Leaded light",
          s * 4.56,
          2.51 + j * 0.74,
          z + 1.22,
          0.11,
          0.063,
          1.1,
          iron,
        );
    }
    Taper(s * 0.96, 1.08, 87.31, 0.32);
    for (let j = 0; j < 8; j++) {
      let a = j * 0.26;
      let h = 0.65 + j * 0.24;
      Piece(
        "Organ pipe",
        s * (3.98 - a),
        2.05 + h / 2,
        89.38,
        0.21,
        h,
        0.29,
        linen,
      );
      Piece("Pipe mouth", s * (3.98 - a), 2.22, 89.22, 0.14, 0.053, 0.04, iron);
    }
    Piece("Organ case", s * 3, 1.03, 89.23, 2.17, 2.06, 0.82, timber, true);
  }
  for (let i = -10; i <= 10; i++) {
    let h = 3.2 * (1 - Math.abs(i) / 11);
    for (let z of [72, 90])
      Piece("Gable", i * 0.48, 8 + h / 2, z, 0.48, h, 0.44, stone);
  }
  Piece("Votive stand", -3.17, 0.53, 76.12, 0.38, 1.06, 0.38, timber);
  Taper(-3.17, 1.06, 76.12, 0.24);
  Piece("Altar", 0, 0.52, 87.4, 2.83, 1.04, 1.1, stone, true);
  Piece("Altar linen", 0, 1.05, 87.4, 2.97, 0.06, 1.19, linen);
  Piece("Cross", 0, 3.34, 89.46, 0.19, 3.68, 0.18, grain);
  Piece("Crossbeam", 0, 4.05, 89.46, 1.75, 0.19, 0.18, grain);
  for (let j = 0; j < 12; j++) {
    let a = (j * Math.PI) / 6;
    Beam(
      "Rose spoke",
      V(0, 5.74, 71.54),
      V(1.36 * Math.cos(a), 5.74 + 1.36 * Math.sin(a), 71.54),
      0.082,
      stone,
    );
  }
  Oval(
    "Rose glass",
    scenery,
    V(0, 5.74, 71.64),
    V(2.64, 2.64, 0.12),
    coloredGlass,
  );
}

function WoodAndMarket() {
  for (let s = -1; s <= 1; s += 2) {
    let z = 31 + s * 4.7;
    Table(6.6, z, 3.75, 1.14, 0.81);
    for (let j = -1; j <= 1; j += 2) {
      Piece("Stall post", 6.6 + j * 1.8, 1.22, z, 0.093, 2.44, 0.093, timber);
      Cask(6.6 + j * 2.38, z);
    }
    for (let j = 0; j < 9; j++) {
      let x = 4.8 + j * 0.45;
      let cloth = j % 2 == 0 ? linen : s < 0 ? madder : sage;
      Piece("Striped awning", x, 2.34, z, 0.45, 0.082, 1.85, cloth).rotation =
        rot(-s * 12, 0, 0);
      Piece("Valance", x, 2.06, z - s * 0.87, 0.45, 0.23, 0.062, cloth);
      for (let k = 0; k < 3; k++) {
        let position = V(x + 0.09 * (k % 2), 0.916, z + (k - 1) * 0.26);
        if (s < 0)
          SaleObject(
            Oval(
              "Apple",
              scenery,
              position,
              V(0.23, 0.21, 0.24),
              j % 3 == 0 ? sage : madder,
            ),
            "apples",
            "Apples",
            2,
            j * 3 + k,
          );
        else
          SaleObject(
            Piece(
              "Cheese",
              position.x,
              0.878,
              position.z,
              0.28,
              0.13,
              0.22,
              grain,
              true,
            ),
            "cheese",
            "Cheese",
            3,
            j * 3 + k,
          );
      }
    }
  }
  Beam("Well rope", V(7, 1.17, 30), V(7, 2.7, 30), 0.032, leather);
  Piece("Bucket", 7, 1.13, 30, 0.37, 0.34, 0.37, timber);

  AddMerchant("Fruit seller", V(6.6, 0, 25.2), 0, sage);
  AddMerchant("Cheesemonger", V(6.6, 0, 36.8), 180, grain);
}
function mill() {
  let millZ = 93.15;
  let millX = RiverCenter(millZ) + width(millZ) + 1.8;
  Piece(
    "Millstone foundation",
    millX,
    0.33,
    millZ,
    2.48,
    0.8,
    3.24,
    stone,
    true,
  );
  Piece(
    "Mill timber and lime plaster",
    millX,
    1.66,
    millZ,
    2.32,
    2.12,
    3.07,
    plaster,
    true,
  );
  Piece("Mill entrance", millX, 0.97, millZ - 1.56, 0.76, 1.88, 0.1, timber);
  Piece(
    "Light in the mill",
    millX + 0.64,
    1.91,
    millZ - 1.574,
    0.31,
    0.43,
    0.055,
    amber,
  );
  Piece("Mill lintel", millX, 1.94, millZ - 1.64, 0.89, 0.13, 0.18, timber);
  Piece("Chimney", millX + 0.8, 3.44, millZ + 0.93, 0.41, 1.01, 0.43, stone);
  for (let side of [-1, 1]) {
    let slope = Piece(
      "Mill shingles",
      millX + side * 0.67,
      3.2,
      millZ,
      1.75,
      0.19,
      3.62,
      roof,
    );
    slope.rotation = rot(0, 0, -side * 36);
    Piece(
      "Mill corner post",
      millX + side * 1.1,
      1.68,
      millZ - 1.57,
      0.13,
      2.12,
      0.13,
      timber,
    );
  }
  for (let j = 0; j < 3; j++) {
    let y = 0.46 + j * 0.81;
    Piece(
      "Mill cross timber",
      millX,
      y,
      millZ - 1.56,
      2.37,
      0.105,
      0.12,
      timber,
    );
    if (j < 2)
      Piece(
        "Flour sack",
        millX + 1.67,
        0.24,
        millZ - 1.25 + j * 0.55,
        0.35,
        0.53,
        0.36,
        linen,
      );
  }
  let wheelX = millX - 1.81;
  Piece("Wheel bearing", millX - 1.2, 0.98, millZ, 0.49, 0.19, 0.21, iron);

  millWheel = Joint(null, "Wheel", V(0, 0, 0));
  millWheel.position = V(wheelX, 0.98, millZ);
  const paddles = 12;
  for (let j = 0; j < paddles; j++) {
    let angle = (j * 360) / paddles,
      radians = angle * degree;
    let radial = V(0, Math.cos(radians), Math.sin(radians));
    let rotation = rot(angle, 0, 0);
    Block(
      "Wheel paddle",
      radial.scale(1.01),
      V(0.47, 0.13, 0.33),
      timber,
      false,
      millWheel,
    ).rotation = rotation;
    if (j % 2 == 0)
      Block(
        "Wheel spoke",
        radial.scale(0.49),
        V(0.18, 1.0, 0.085),
        timber,
        false,
        millWheel,
      ).rotation = rotation;
    for (let side = -1; side <= 1; side += 2)
      Block(
        "Wheel rim",
        radial.scale(0.93).add(V(side * 0.2, 0, 0)),
        V(0.077, 0.13, 0.5),
        timber,
        false,
        millWheel,
      ).rotation = rotation;
  }
  Block("Wheel axle", V(0, 0, 0), V(0.78, 0.16, 0.16), iron, false, millWheel);
}

function House(x, z, side, variant) {
  let height = 3.7 + (variant % 3) * 0.42;
  let width = 4.7,
    length = 5.7;
  let face = x + side * (width / 2 + 0.077);
  let accessible =
    (variant == 0 && side == 1) || variant == 2 || (variant == 7 && x > 12);
  if (accessible) Room(x, z, side, variant);
  else
    Block(
      "Stone ground floor",
      V(x, 1.1, z),
      V(width, 2.2, length),
      stone,
      true,
    );
  Block(
    "Plaster upper floor",
    V(x, (height + 2.2) / 2, z),
    V(width + 0.15, height - 2.2, length + 0.15),
    plaster,
    true,
  );
  let over = width / 2 + 0.35;
  let rise = 2.2;
  for (let s = -1; s <= 1; s += 2) {
    let slope = Block(
      "Roof slope",
      V(x + (s * over) / 2, height + rise / 2, z),
      V(Math.sqrt(over * over + rise * rise), 0.19, length + 0.58),
      roof,
    );
    let angle = -s * Math.atan2(rise, over) * (1 / degree);
    slope.rotation = rot(0, 0, angle);
    for (let j = 1; j <= 5; j++) {
      let f = j / 6;
      let course = Block(
        "Shingle course edge",
        V(x + s * over * f, height + rise * (1 - f) + 0.166, z),
        V(0.055, 0.04, length + 0.55),
        roof,
      );
      course.rotation = rot(0, 0, angle);
    }
  }
  for (let s = -1; s <= 1; s += 2) {
    Beam(
      "Gable rafter",
      V(x + (s * width) / 2, height, z + (s * length) / 2),
      V(x, height + rise, z + (s * length) / 2),
      0.2,
      timber,
    );
    for (let j = 0; j < 7; j++) {
      let section = (j + 0.5) / 7;
      let h = rise * (1 - Math.abs(section * 2 - 1));
      Block(
        "Gable infill",
        V(
          x + (section - 0.5) * width,
          height + h / 2,
          z + s * (length / 2 - 0.04),
        ),
        V(width / 7, h, 0.21),
        plaster,
      );
    }
  }
  Block(
    "Chimney",
    V(x - 0.9, height + 1.7, z + 1.5),
    V(0.65, 2.15, 0.71),
    stone,
  );
  for (let s = -1; s <= 1; s += 2) {
    Beam(
      "Upright",
      V(face, 2.2, z + s * 2.76),
      V(face, height, z + s * 2.76),
      0.17,
      timber,
    );
    Beam(
      "Diagonal brace",
      V(face, 2.25, z + s * 2.6),
      V(face, height - 0.07, z + s * 0.55),
      0.13,
      timber,
    );
  }
  Beam("Floor beam", V(face, 2.2, z - 2.9), V(face, 2.2, z + 2.9), 0.2, timber);
  Beam(
    "Eaves beam",
    V(face, height, z - 2.9),
    V(face, height, z + 2.9),
    0.2,
    timber,
  );
  if (!accessible)
    Block("Oak door", V(face, 1.04, z - 0.67), V(0.18, 2.08, 1.03), timber);
  for (let s = -1; s <= 1; s += 2)
    Block(
      "Door jamb",
      V(face + side * 0.08, 1.04, z - 0.67 + s * (accessible ? 0.86 : 0.55)),
      V(0.18, 2.12, 0.12),
      stone,
    );
  Block(
    "Door lintel",
    V(face + side * 0.08, 2.08, z - 0.67),
    V(0.18, 0.18, accessible ? 1.84 : 1.25),
    stone,
    accessible,
  );
  if (!accessible)
    for (let j = 0; j < 2; j++)
      Block(
        "Iron hinge",
        V(face + side * 0.111, 0.55 + j * 0.88, z - 0.95),
        V(0.035, 0.065, 0.36),
        iron,
      );
  let inn = variant == 2;
  Window(face, 2.9, z, side, 0.68, 0.82);
  Window(face, 1.35, z + 1.09, side, inn ? 1.36 : 0.74, 0.89);
  if (variant % 2 == 0 || inn || accessible)
    Lantern(face + side * 0.47, 2.0, z - (accessible ? 1.91 : 1.42));
  if (inn) {
    Beam(
      "Inn sign bracket",
      V(face, 2.62, z - 0.66),
      V(face + side * 0.95, 2.62, z - 0.66),
      0.08,
      iron,
    );
    Block(
      "Inn sign",
      V(face + side * 0.78, 2.34, z - 0.66),
      V(0.55, 0.42, 0.11),
      timber,
    );
  }
}

function Window(x, y, z, side, w, h) {
  Block("Window recess", V(x, y, z), V(0.16, h + 0.22, w + 0.24), timber);
  x += side * 0.119;
  Block("Lit glass", V(x, y, z), V(0.045, h, w), amber);
  x += side * 0.051;
  Block("Mullion", V(x, y, z), V(0.05, h, 0.065), timber);
  for (let bar = -1; bar <= 1; bar += 2)
    Block("Lead came", V(x, y + bar * h * 0.245, z), V(0.04, 0.025, w), iron);
  Block("Transom", V(x + side * 0.018, y, z), V(0.05, 0.066, w), timber);
}
function Gate(x, z) {
  for (let side = -1; side <= 1; side += 2) {
    Block("Gate pier", V(x + side * 3.8, 2, z), V(1.0, 4, 1.65), stone, true);
    Block(
      "Curtain wall",
      V(x + side * 8, 1.68, z),
      V(7.5, 3.35, 1.5),
      stone,
      true,
    );
    for (let i = 0; i < 6; i++)
      Block(
        "Battlement",
        V(x + side * (4.6 + i * 1.22), 3.63, z),
        V(0.6, 0.58, 1.5),
        stone,
      );
  }
  const stones = 11;
  for (let i = 0; i < stones; i++) {
    let a = (Math.PI * (i + 0.5)) / stones;
    let ashlar = Block(
      "Arch stone",
      V(x + 3.32 * Math.cos(a), 2.8 + 2.05 * Math.sin(a), z),
      V(1.06, 0.62, 1.65 + 0.008 * (i % 2)),
      stone,
    );
    ashlar.rotation = rot(
      0,
      0,
      Math.atan2(2.05 * Math.cos(a), -3.32 * Math.sin(a)) * (1 / degree),
    );
  }
  Lantern(x + 3.18, 2.2, z + 0.9);
}

function Lantern(x, y, z) {
  let pos = V(x, y, z);
  Block("Lantern glass", pos, V(0.2, 0.29, 0.2), amber);
  Block("Iron cap", pos.add(V(0, 0.17, 0)), V(0.29, 0.07, 0.29), iron);
  Block("Iron base", pos.add(V(0, -0.17, 0)), V(0.26, 0.06, 0.26), iron);
  for (let s = -1; s <= 1; s += 2)
    Block(
      "Lantern iron",
      pos.add(V(s * 0.1, 0, s * 0.1)),
      V(0.028, 0.33, 0.028),
      iron,
    );
}

function SpawnResident(lane, phase, garment) {
  const At = (x, z) => V(x, 0.012, z);
  let role = residents.length;
  let route =
    role == 0
      ? [
          At(-23, 3),
          At(-8, 8),
          At(-1.5, 19),
          At(-0.8, 28),
          At(0.6, 29.4),
          At(4.8, 29.4),
          At(5.45, 28.6),
        ]
      : role == 1
        ? [At(-6, 58), At(2, 35), At(1.4, 31), At(4.5, 31), At(5.55, 30.15)]
        : [At(1, -16), At(-2.3, 12), At(-2.7, 17), At(-2.2, 20), At(-0.8, 23)];
  let figure = CreateFigure("Townsfolk", Surface("Wool", garment, 2));
  figure.root.position = route[0];
  residents.push({ figure, phase, route, role });
  people.push(figure.root);
}

function sacristan() {
  let monk = CreateFigure("Sacristan", Surface("Habit", [39, 34, 36, 255], 2));
  monk.root.position = V(1.2, 0, 86.05);
  monk.root.rotation = V(0, 0, 0);
  people.push(monk.root);
  prayingFigures.push(monk);
  monk.body.rotation = rot(5, 0, 0);
}
let nextPortrait = 1;
export function CreateFigure(label, wool, identity = 0) {
  let portrait = identity == 0 ? -nextPortrait++ : identity;
  let f = {
    root: Joint(null, label, V(0, 0, 0)),
    wool,
    hands: [],
    phase: 0,
    stride: 0,
  };
  let monk = label == "Sacristan" || label.endsWith("monk");
  let b = (f.body = Joint(f.root, "Pelvis", V(0, 0.86, 0)));
  Form(
    b,
    "Gathered tunic",
    wool,
    R(monk ? -0.81 : -0.28, 0.26, 0.22),
    R(-0.05, 0.194, 0.145),
    R(0.12, 0.16, 0.118),
    R(0.33, 0.204, 0.14, 0.008),
    R(0.48, 0.212, 0.124),
    R(0.55, 0.083, 0.093),
  );
  Form(b, "Girdle", leather, R(0.07, 0.18, 0.135), R(0.117, 0.173, 0.13));
  Form(
    b,
    "Collar",
    monk ? wool : linen,
    R(0.51, 0.109, 0.109),
    R(0.61, 0.078, 0.078),
  );
  ShapeHead(f, portrait, monk);
  let cloth =
    label == "Traveler" ? Surface("Umber mantle", [102, 83, 60, 255], 2) : wool;
  let mantleLength = monk ? 0.81 : 0.45 + 0.27 * repeat(portrait * 0.38197, 1);
  Form(
    b,
    "Shoulder cape",
    cloth,
    R(0.388, 0.274, 0.17),
    R(0.497, 0.243, 0.146),
    R(0.564, 0.121, 0.116),
  );
  f.cape = Joint(b, "Mantle", V(0, 0.46, -0.109));
  Form(
    f.cape,
    "Folded wool",
    cloth,
    R(-mantleLength, 0.244, 0.048, -0.142),
    R(-0.4, 0.203, 0.059, -0.073),
    R(0, 0.178, 0.052),
  );
  for (let s = -1; s <= 1; s += 2) {
    let arm = Joint(b, "Shoulder", V(s * 0.212, 0.46, 0));
    Form(
      arm,
      "Sleeve",
      wool,
      R(-0.3, 0.075, 0.079),
      R(-0.18, 0.089, 0.092),
      R(0.01, 0.072, 0.078),
      R(0.044, 0.038, 0.049),
    );
    let elbow = Joint(arm, "Elbow", V(0, -0.274, 0));
    Form(
      elbow,
      "Cuff",
      wool,
      R(-0.243, 0.054, 0.055),
      R(-0.114, 0.082, 0.077),
      R(0.024, 0.072, 0.076),
    );
    f.hands.push(
      Form(
        elbow,
        "Hand",
        PortraitSkin(portrait),
        R(-0.38, 0.026, 0.037, 0.014),
        R(-0.308, 0.041, 0.055),
        R(-0.23, 0.034, 0.039),
      ),
    );
    elbow.rotation = rot(monk ? -96 : -16, 0, 0);
    arm.rotation = rot(-12, 0, s * 5);
    let hip = Joint(b, "Hip", V(s * 0.096, -0.06, 0));
    Form(
      hip,
      "Hose",
      iron,
      R(-0.39, 0.066, 0.069),
      R(-0.19, 0.091, 0.097),
      R(0.012, 0.095, 0.102),
    );
    let knee = Joint(hip, "Knee", V(0, -0.364, 0));
    Form(
      knee,
      "Boot",
      leather,
      R(-0.436, 0.073, 0.143, 0.067),
      R(-0.38, 0.072, 0.141, 0.065),
      R(-0.31, 0.059, 0.071),
      R(-0.146, 0.078, 0.086),
      R(-0.113, 0.079, 0.084),
    );
    Form(
      knee,
      "Calf",
      iron,
      R(-0.18, 0.07, 0.077),
      R(-0.082, 0.079, 0.083),
      R(0.031, 0.066, 0.072),
    );
    if (s < 0) {
      f.leftArm = arm;
      f.leftLeg = hip;
      f.leftKnee = knee;
    } else {
      f.rightArm = arm;
      f.rightElbow = elbow;
      f.rightLeg = hip;
      f.rightKnee = knee;
    }
  }
  return f;
}

function PortraitSkin(identity) {
  switch (PortraitIndex(identity, 755009, 5)) {
    case 0:
      return PortraitTint([196, 142, 116, 255]);
    case 1:
      return PortraitTint([165, 106, 78, 255]);
    case 2:
      return PortraitTint([133, 86, 65, 255]);
    case 3:
      return PortraitTint([207, 161, 133, 255]);
    default:
      return PortraitTint([173, 125, 91, 255]);
  }
}

function ShapeHead(figure, id, monk) {
  let h = (figure.head = Joint(figure.body, "Head", V(0, 0.64, 0)));
  let flesh = PortraitSkin(id);

  let face = PortraitIndex(id, 923177, 4),
    hairStyle = PortraitIndex(id, 1069817, 4);
  h.scaling = V(0.89 + face * 0.075, 1.02 + (face % 2) * 0.09, 1);
  let hair =
    hairStyle == 0
      ? PortraitTint([42, 28, 27, 255])
      : hairStyle == 1
        ? PortraitTint([112, 65, 43, 255])
        : hairStyle == 2
          ? PortraitTint([115, 109, 105, 255])
          : PortraitTint([63, 42, 31, 255]);
  let lips = PortraitTint([110, 66, 62, 255]);
  let iris =
    PortraitIndex(id, 223927, 2) == 0
      ? PortraitTint([61, 75, 80, 255])
      : leather;
  let eyeWhite = PortraitTint([172, 153, 137, 255]);
  let jaw = 0.046 + face * 0.009,
    nose = 0.115 + (face % 3) * 0.015;
  Form(
    h,
    "Jaw and cheekbones",
    flesh,
    R(-0.066, 0.042, 0.07, 0.031),
    R(-0.038, jaw, 0.082, 0.034),
    R(0.009, 0.085, 0.091, 0.026),
    R(0.065, 0.086, 0.097, 0.017),
    R(0.128, 0.076, 0.086),
    R(0.157, 0.046, 0.053),
  );
  Form(
    h,
    "Nasal bridge",
    flesh,
    R(0.007, 0.019, 0.027, nose),
    R(0.025, 0.021, 0.035, nose),
    R(0.071, 0.011, 0.024, 0.107),
  );
  Oval(
    "Mouth",
    h,
    V(0, -0.029, 0.111),
    V(0.054 + face * 0.005, 0.01, 0.013),
    lips,
  );
  for (let side = -1; side <= 1; side += 2) {
    let x = side * (0.037 + face * 0.002);
    let z = 0.108 - face * 0.001;
    Oval("Eye", h, V(x, 0.061, z), V(0.029, 0.012, 0.009), eyeWhite);
    Oval("Iris", h, V(x, 0.061, z + 0.005), V(0.012, 0.012, 0.007), iris);
    Oval("Brow", h, V(x, 0.083, z), V(0.038, 0.009, 0.012), hair).rotation =
      rot(0, side * 13, side * (face - 1) * 7);
    Oval("Ear", h, V(side * 0.084, 0.024, 0), V(0.029, 0.052, 0.037), flesh);
  }
  if (monk) {
    Form(
      h,
      "Tonsure",
      hair,
      R(-0.03, 0.077, 0.049, -0.047),
      R(0.071, 0.095, 0.093, -0.024),
      R(0.124, 0.079, 0.089, -0.024),
    );
  } else {
    Form(
      h,
      "Hair",
      hair,
      R(hairStyle == 3 ? -0.1 : -0.032, 0.079, 0.05, -0.057),
      R(0.084, 0.097, 0.096, -0.021),
      R(0.147, 0.08, 0.09),
      R(0.181, 0.048, 0.054),
    );
    let cap = PortraitIndex(id, 1923821, 3);
    if (cap == 0)
      Form(
        h,
        "Felt cap",
        figure.wool,
        R(0.121, 0.106, 0.115),
        R(0.153, 0.123, 0.136),
        R(0.201, 0.096, 0.104, -0.016),
      );
    else if (cap == 1)
      Form(
        h,
        "Linen coif",
        linen,
        R(0.045, 0.099, 0.087, -0.018),
        R(0.122, 0.105, 0.114, -0.006),
        R(0.17, 0.075, 0.09, -0.018),
      );
  }
  if (face == 0 || face == 3) {
    Oval(
      "Beard",
      h,
      V(0, face == 3 ? -0.075 : -0.052, 0.093),
      V(0.103, face == 3 ? 0.099 : 0.042, 0.072),
      hair,
    );
    if (face == 0)
      Oval("Moustache", h, V(0, -0.017, 0.125), V(0.069, 0.012, 0.018), hair);
  }
}

export function Animate(f, amount) {
  f.stride = approach(f.stride, amount, Time.deltaTime * 4.7);
  f.phase += Time.deltaTime * (9.5 * f.stride);
  let a = Math.sin(f.phase) * f.stride,
    b = Math.sin(f.phase * 2) * f.stride;
  let swing = Math.cos(f.phase) * f.stride;
  let liftL = Math.max(0, -swing),
    liftR = Math.max(0, swing);
  f.body.position = V(
    0.019 * swing,
    0.86 - 0.061 * a * a + 0.003 * Math.sin(Time.time * 2),
    0,
  );
  f.body.rotation = rot(3 * f.stride, -a * 4, swing * 2);
  f.leftLeg.rotation = rot(a * 25 - 24 * liftL, 0, 0);
  f.rightLeg.rotation = rot(-a * 25 - 24 * liftR, 0, 0);
  f.leftKnee.rotation = rot(47 * liftL, 0, 0);
  f.rightKnee.rotation = rot(47 * liftR, 0, 0);
  f.leftArm.rotation = rot(-a * 21 + 4, 0, -6);
  f.rightArm.rotation = rot(a * 21 + 4, 0, 6);
  f.cape.rotation = rot(7 * f.stride + 3 * b, 3 * a, -2 * swing);
}
function Chair(x, z, heading) {
  let seat = { position: V(x, 0, z), heading, height: 0.46 };
  let board = Piece("Chair seat", x, 0.42, z, 0.45, 0.08, 0.44, timber, true);
  let back = Piece(
    "Chair back",
    x,
    0.72,
    z - 0.19,
    0.45,
    0.56,
    0.08,
    timber,
    true,
  );
  seats.push(seat);
  board.action = seat;
  back.action = seat;
  for (let side = -1; side <= 1; side += 2)
    for (let end = -1; end <= 1; end += 2)
      Piece(
        "Chair leg",
        x + side * 0.17,
        0.19,
        z + end * 0.17,
        0.075,
        0.38,
        0.075,
        timber,
      );
}

export function PoseSeated(figure, seatHeight, blend = 1) {
  figure.stride = 0;
  figure.body.position = V(0, lerp(0.86, seatHeight + 0.16, blend), 0);
  figure.body.rotation = rot(5, 0, 0);
  figure.leftLeg.rotation = figure.rightLeg.rotation = rot(-84 * blend, 0, 0);
  figure.leftKnee.rotation = figure.rightKnee.rotation = rot(87 * blend, 0, 0);
  figure.leftArm.rotation = rot(-19 * blend, 0, -8);
  figure.rightArm.rotation = rot(-19 * blend, 0, 8);
  figure.cape.rotation = V(0, 0, 0);
}

function Piece(name, x, y, z, w, h, d, m, solid = false) {
  return Block(name, V(x, y, z), V(w, h, d), m, solid);
}
function look(d) {
  return V(0, Math.atan2(d.x, d.z), 0);
}
function repeat(x) {
  return x - Math.floor(x);
}

const { sin, cos, abs, hypot } = Math,
  roll = () => random.NextDouble();
export const RiverCenter = (z) =>
  242 + 14 * sin((z - 14) / 31) + 6 * sin((z - 14) / 15) + 0.072 * (z - 14);
const width = (z) => 5.5 + sin(z / 19) + 0.45 * cos(z / 7);
export const InRiver = ({ x, z }) =>
  abs(x - RiverCenter(z)) < width(z) + 0.16 && abs(z - 14) > 1.21;
const bank = (x, z) => abs(x - RiverCenter(z)) - width(z);
export function height(x, z) {
  const b = bank(x, z);
  if (abs(z - 14) < 1.6 && abs(x - 242) < 11)
    return 0.13 * clamp((11 - abs(x - 242)) / 2);
  const west = clamp((-x - 108) / 94),
    north = clamp((z - 144) / 170);
  return (
    clamp((b - 5) / 32) *
    (north * north * (38 + 11 * sin(x / 24) + 7 * cos(z / 22)) +
      west * (9 + 6 * sin(z / 32)) +
      clamp((x - 106) / 33) *
        (1.7 * sin(x / 17) * cos(z / 15) + 0.58 * sin(z / 6 + x / 11)) +
      clamp((-z - 270) / 120) * (9 + 5 * cos(x / 23)))
  );
}
function sheet(name, rows, m) {
  const ids = [],
    n = rows[0].length;
  for (let j = 1; j < rows.length; j++)
    for (let i = 1; i < n; i++) {
      const a = (j - 1) * n + i - 1;
      ids.push(a, a + 1, a + n, a + n, a + 1, a + n + 1);
    }
  const c = rows[rows.length >> 1][n >> 1];
  const o = custom(
    name,
    rows.flat().map((p) => p.subtract(c)),
    ids,
    m,
  );
  o.position = c;
  o.land = true;
}
const roads = [];
function path(points, w, m = paving) {
  const rows = [];
  for (let j = 1; j < points.length; j++) {
    const [x, z] = points[j - 1],
      [u, v] = points[j],
      dx = u - x,
      dz = v - z,
      d = hypot(dx, dz);
    roads.push([x, z, dx, dz, d, w]);
    for (let i = 0; i < Math.ceil(d / 1.4); i++) {
      const t = i / Math.ceil(d / 1.4);
      rows.push(
        [-1, 0, 1].map((s) => {
          const r = (s * w * 0.5 * (1 + 0.05 * sin(i * 0.7))) / d,
            X = x + t * dx + dz * r,
            Z = z + t * dz - dx * r;
          return V(
            X,
            height(X, Z) -
              0.027 +
              0.065 * clamp(Math.max(X - 105, Z - 145, -Z - 270) / 25) +
              0.002 * (j % 4),
            Z,
          );
        }),
      );
    }
  }
  sheet("Way", rows, m);
}
function onPath(x, z) {
  return roads.some(([a, b, dx, dz, d, w]) => {
    const t = clamp(((x - a) * dx + (z - b) * dz) / d ** 2);
    return hypot(x - a - dx * t, z - b - dz * t) < w / 2 + 1.35;
  });
}
function tree(x, z, h, type) {
  let y = height(x, z),
    w = h * 0.053;
  Piece("Bole", x, y + h * 0.28, z, w, h * 0.62, w, timber, true);
  for (let i = 0; i < 2; i++) {
    const pine = type === 0,
      r = h * (pine ? 0.59 - 0.14 * i : 0.83 - 0.15 * i);
    foliage(
      V(x + i * h * 0.115 * (pine ? 0 : 1), y + h * (0.58 + 0.19 * i), z),
      V(r, h * (pine ? 0.71 : 0.57), r * 0.92),
      [spruce, sage, earth][type],
      pine,
    );
  }
  if (type !== 0)
    foliage(
      V(x - 0.19 * h, y + 0.51 * h, z - 0.12 * h),
      V(0.53 * h, 0.4 * h, 0.46 * h),
      type === 1 ? sage : earth,
    );
  if (type !== 0)
    Beam(
      "Bough",
      V(x, y + 0.27 * h, z),
      V(x + h * 0.18, y + h * 0.59, z + 0.42),
      w * 0.55,
      timber,
    );
}
function landscape() {
  const soil = Surface("Earth", [139, 110, 75], 2),
    water = Surface("Current", [65, 95, 107], 2);
  water.River = 1;
  soil.WorldScale = 0.18;
  // Warp the last two grid columns to follow the changing banks.
  for (let z = -576; z < 576; z += 48) {
    const stream = [];
    for (let j = z; j <= z + 48; j += 3)
      stream.push(
        [-1, 1].map((s) => V(RiverCenter(j) + s * (width(j) + 0.36), -0.27, j)),
      );
    sheet("Water", stream, water);
    for (let s of [-1, 1])
      for (let k = 0; k < (s < 0 ? 15 : 9); k++) {
        const rows = [];
        for (let j = z; j <= z + 48; j += 3) {
          const edge = RiverCenter(j) + s * width(j),
            row = [];
          if (k === 0)
            for (let r of [-width(j) - 0.02, -1, 0, 1]) {
              const x = edge + s * r;
              row.push(
                V(
                  x,
                  r < 0
                    ? r === -1
                      ? -0.91
                      : -2.2 - 0.76 * sin(j / 18)
                    : -0.068,
                  j,
                ),
              );
            }
          for (let i = k * 16; i <= k * 16 + 16; i++) {
            const x = edge + s * (2 + 3 * i);
            row.push(V(x, height(x, j) - 0.068, j));
          }
          rows.push(s === 1 ? row : row.reverse());
        }
        // Flat strips only need the two edge columns. Keep every edge
        // sample along the river to match the neighbouring chunks.
        const flat = rows.every((row) => row.every((v) => v.y === -0.068));
        sheet(
          "Meadow",
          flat && !editing ? rows.map((r) => [r[0], r.at(-1)]) : rows,
          earth,
        );
      }
  }
  path(
    [
      [0, -69],
      [-3, -93],
      [5, -121],
      [3, -151],
      [-7, -181],
      [-10, -213],
      [-3, -250],
      [-4, -312],
      [-13, -390],
    ],
    5,
    soil,
  );
  path(
    [
      [-17, 134],
      [-19, 158],
      [-32, 181],
      [-25, 201],
      [-4, 227],
      [2, 256],
      [-11, 293],
      [6, 335],
      [18, 393],
    ],
    3.8,
    soil,
  );
  path(
    [
      [0, -82],
      [33, -74],
      [69, -65],
      [101, -49],
      [116, -24],
      [133, -9],
      [150, -15],
      [164, 2],
      [181, 9],
      [195, 5],
      [215, 15],
      [233, 14],
    ],
    2.7,
    soil,
  );
  path(
    [
      [251, 14],
      [269, 14],
      [283, 23],
      [303, 18],
      [321, 24],
      [346, 37],
      [378, 39],
      [409, 30],
      [460, 48],
    ],
    2.5,
    soil,
  );
  for (let i = -22; i <= 22; i++) {
    const x = 242 + i * 0.47;
    Piece(
      "Bridge plank",
      x,
      height(x, 14) - 0.075,
      14,
      0.458,
      0.15,
      3.25,
      timber,
    );
  }
  for (let s of [-1, 1]) {
    Piece("Handrail", 242, 1.03, 14 + s * 1.51, 20, 0.14, 0.14, timber);
    Piece("Guard", 242, 0.42, 14 + s * 1.51, 20, 0.08, 0.13, timber, true);
    for (let i = -5; i <= 5; i++)
      Piece(
        "Pile",
        242,
        -0.8,
        14 + s * 1.51,
        0.23,
        4.1,
        0.23,
        timber,
        true,
      ).position.x += i * 2;
  }
  for (let i = 0; i < 900; i++) {
    const z = roll() * 800 - 400,
      x = RiverCenter(z) + (roll() < 0.5 ? 1 : -1) * (width(z) + roll() * 2);
    if (abs(z - 14) < 3 || abs(z - 93) < 4) continue;
    foliage(
      V(x, 0.04, z),
      V(0.28 + roll(), 0.18 + 0.55 * roll(), 0.6),
      i % 3 ? stone : sage,
    );
    if (i % 4 === 0)
      for (let j = 0; j < 4; j++)
        Piece("Reeds", x + j * 0.12, 0.34, z, 0.04, 0.52 + roll(), 0.048, sage);
  }
  for (let i = 0; i < 5050; i++) {
    const x = roll() * 370 + 100,
      z = roll() * 680 - 308;
    if (
      x < 113 + Math.max(0, -z - 53) * 0.75 ||
      bank(x, z) < 7 ||
      onPath(x, z) ||
      hypot(x - 229, z - 19) < 5 ||
      sin(x / 20) + cos(z / 19) > 1.65 ||
      (x < 220 && abs(z) > 174 && roll() < 0.73)
    )
      continue;
    tree(x, z, 5 + roll() * 11, i % 3);
    foliage(V(x + 1.2, height(x, z) + 0.23, z), V(2, 1.45, 1.7), sage);
    if (i % 7 === 0)
      Beam(
        "Windfall",
        V(x, height(x, z) + 0.1, z),
        V(x + 2, height(x + 2, z + 1) + 0.1, z + 1),
        0.16,
        timber,
      );
  }
  for (let i = 0; i < 480; i++) {
    const x = roll() * 495 - 308,
      z = roll() * 760 - 380;
    if ((x > -114 && z < 147 && z > -278) || onPath(x, z) || bank(x, z) < 10)
      continue;
    if (i % 3) tree(x, z, 4 + roll() * 9, i % 3);
    else foliage(V(x, height(x, z), z), V(7, 5, 6), stone);
  }
  for (let i = 0; i < 56; i++) {
    const a = (i * 6.283) / 56;
    Pyramid(
      "Distant ridge",
      80 + 535 * sin(a),
      -18,
      510 * cos(a),
      149,
      60 + roll() * 140,
      earth,
    );
  }
  fields(soil);
}
function fields(soil) {
  for (let s of [-1, 1])
    for (let j = 0; j < 4; j++) {
      const z = -112 - j * 42,
        x = s * (42 + 4 * sin(j * 4)),
        w = 25 + j;
      const rows = [];
      for (let i = 0; i <= 34; i++) {
        let left = x - w + 3 * sin(i / 19 + j),
          right = x + w - i * 0.12;
        rows.push([V(left, -0.042, z + i), V(right, -0.042, z + i)]);
        if (i % 2 === 0) {
          Piece(
            "Furrow",
            (left + right) / 2,
            -0.02,
            z + i,
            right - left,
            0.07,
            0.33,
            leather,
          );
          if (j !== 2)
            for (let k = 0; k < 18; k++) {
              let h = 0.48 + 0.54 * roll() + j * 0.09;
              foliage(
                V(left + 1 + (k * (right - left)) / 18, h * 0.34, z + i),
                V(3, h * 1.7, 1.14),
                j === 0 ? grain : sage,
              );
            }
        }
        if (i % 3 === 0) {
          const X = x + s * w;
          Piece("Fence post", X, 0.54, z + i, 0.17, 1.17, 0.18, timber, true);
          if (i < 33)
            Piece("Pale", X, 0.73, z + i + 1.5, 0.11, 0.14, 3, timber, true);
        }
      }
      sheet("Ploughland", rows, soil);
      for (let i = -w; i < w; i += 2)
        foliage(V(x + i, 0.43, z - 1), V(3.4, 2, 2.2), sage);
      tree(x + s * w, z - 3, 8, 1);
      Cask(x - s * w, z - 3);
    }
}
function abbeyRooms() {
  sacristan();
  for (let s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      let z = 84.8 + i * 0.62;
      Piece("Choir stall", s * 2, 0.46, z, 0.47, 0.12, 0.6, timber, true);
      Piece("Carved back", s * 2.25, 0.85, z, 0.11, 1.7, 0.61, timber, true);
      Piece("Arm", s * 2, 0.38, z - 0.29, 0.51, 0.76, 0.07, timber, true);
    }
  for (let i = 0; i < 3; i++) {
    const z = 79.15 + i * 5.36;
    Piece("Outer wall", -25.45, 1.55, z, 0.3, 3.1, 5.4, stone, true);
    Piece("Floor", -23.8, -0.08, z, 3.3, 0.16, 5.36, paving, true);
    for (let s of [-1, 1]) {
      Piece(
        "Cloister doors",
        -22.15,
        1.54,
        z + s * 1.68,
        0.32,
        3.08,
        2,
        stone,
        true,
      );
      Piece(
        "Partition",
        -23.8,
        1.54,
        z + s * 2.68,
        3.3,
        3.08,
        0.17,
        stone,
        true,
      );
    }
    if (i === 0) {
      Piece("Hearth", -24.85, 0.63, z, 0.91, 1.26, 2, stone, true);
      Cask(-23.1, z + 1.9);
      Table(-23.4, z - 1.8, 1.7, 0.78, 0.74);
      Taper(-23.4, 0.74, z - 1.8);
    } else if (i === 1) {
      Table(-24, z, 1, 3.8, 0.76);
      Table(-24.95, z, 0.36, 3.6, 0.46);
      Taper(-24, 0.76, z);
    } else
      for (let j = -1; j <= 1; j++) {
        Table(-24.3, z + j * 1.62, 1.65, 0.84, 0.37);
        Piece("Pallet", -24.3, 0.51, z + j * 1.62, 1.81, 0.18, 0.82, linen);
        Piece("Cover", -23.98, 0.62, z + j * 1.62, 1.17, 0.07, 0.85, madder);
      }
  }
  Piece("Return", -22.15, 1.5, 75.5, 0.4, 3, 2.1, stone, true);
}
const circuit = [
  [-11, -72],
  [-43, -65],
  [-74, -46],
  [-93, -16],
  [-99, 19],
  [-95, 54],
  [-82, 82],
  [-63, 110],
  [-42, 129],
  [-28, 134],
  [-6, 134],
  [38, 132],
  [65, 108],
  [83, 73],
  [94, 39],
  [97, 3],
  [83, -26],
  [65, -49],
  [37, -66],
  [11, -72],
];
function village() {
  Gate(0, -72);
  Gate(-17, 134);
  for (let j = 1; j < circuit.length; j++) {
    const [x, z] = circuit[j - 1],
      [u, v] = circuit[j],
      d = hypot(x - u, z - v);
    if (j !== 10) {
      const ang = Math.atan2(u - x, v - z);
      for (let [y, w, h, m] of [
        [2.7, 2, 5.5, stone],
        [5.55, 2.27, 0.23, roof],
      ]) {
        let o = Piece("Curtain", (x + u) / 2, y, (z + v) / 2, w, h, d + 0.1, m);
        o.rotation.y = ang;
        o.land = true;
      }
      for (let i = 0; i < d; i += 1.4) {
        let X = x + ((u - x) * i) / d,
          Z = z + ((v - z) * i) / d;
        Piece("Merlon", X, 6, Z, 0.88, 0.74, 0.85, stone);
        Piece("Wall core", X, 2.7, Z, 1.95, 5.5, 1.95, stone, true);
      }
    }
  }
  for (let [x, z] of circuit) {
    Piece("Watchtower", x, 4, z, 5, 8, 5, stone, true).land = true;
    Piece("Battlements", x, 7.94, z, 5.46, 0.46, 5.46, stone);
    for (let s of [-1, 1])
      for (let k = -2; k <= 2; k += 2) {
        Piece("Crown", x + k, 8.56, z + s * 2.25, 0.94, 0.85, 0.91, stone);
        Piece("Crown", x + s * 2.25, 8.56, z + k, 0.91, 0.85, 0.94, stone);
        Piece("Arrow slit", x + s * 2.51, 6, z, 0.19, 1.2, 0.19, iron);
      }
  }
  for (let [x, z] of [
    [-13, 17],
    [16, 37],
    [-15, 36],
    [11, 11],
  ]) {
    for (let i = 0; i < 4; i++)
      Piece(
        "Kerb",
        x + 1.4 * cos(i * 1.57),
        0.12,
        z + 1.4 * sin(i * 1.57),
        i % 2 ? 3 : 0.22,
        0.32,
        i % 2 ? 0.22 : 3,
        stone,
        true,
      );
    Piece("Orchard bed", x, 0.06, z, 2.75, 0.14, 2.75, earth);
    tree(x, z, 6.8, 1);
  }
  Piece("Square", 0, -0.092, 25, 41, 0.18, 39, paving, true);
  path(
    [
      [0, -83],
      [1, -60],
      [7, -42],
      [4, -21],
      [-3, 0],
      [0, 11],
    ],
    5,
  );
  path(
    [
      [-7, 41],
      [-5, 51],
      [0, 61],
      [0, 73],
    ],
    5,
  );
  path(
    [
      [-5, 50],
      [-16, 64],
      [-18, 86],
      [-14, 115],
      [-17, 136],
    ],
    3,
  );
  path(
    [
      [-18, 22],
      [-36, 19],
      [-53, 27],
      [-66, 46],
      [-54, 62],
      [-35, 72],
      [-16, 64],
    ],
    4,
  );
  path(
    [
      [-1, -58],
      [-21, -39],
      [-37, -25],
      [-54, -14],
      [-62, 6],
      [-53, 27],
    ],
    3.6,
  );
  path(
    [
      [-40, -22],
      [-22, -6],
      [-19, 11],
    ],
    3,
  );
  path(
    [
      [4, -26],
      [28, -32],
      [50, -19],
      [65, 2],
      [60, 30],
      [48, 51],
      [35, 59],
      [0, 55],
    ],
    4,
  );
  path(
    [
      [16, 24],
      [33, 24],
      [60, 30],
    ],
    4,
  );
  path(
    [
      [16, 9],
      [38, 1],
      [50, -19],
    ],
    3,
  );
  House(-27.5, 4, 1, 2);
  House(-27, 38, 1, 0);
  House(24, 31, -1, 7);
  // Attached timber-framed wings around the taproom.
  for (let z of [-2, 10]) House(-29, z, 1, 12 + (z > 0 ? 1 : 0));
  for (let [x, z] of [
    [-49, 1],
    [-67, 19],
    [-77, 35],
    [-58, 48],
    [-46, 53],
    [-35, 48],
    [-38, 84],
    [-10, 57],
    [13, 46],
    [27, 50],
    [44, 39],
    [57, 44],
    [43, 16],
    [71, 12],
    [52, -6],
    [35, -12],
    [24, -22],
    [17, -44],
    [-11, -43],
    [-23, -30],
  ]) {
    const side = x < 0 ? 1 : -1;
    let w = 1.1 + 0.49 * roll(),
      depth = 1.04 + 0.57 * roll();
    site("House", x, z, () => {
      frontage(x, z, w, depth, () =>
        House(x, z, side, 10 + Math.floor(roll() * 8)),
      );
      if (!editing)
        path(
          [
            [x + side * 2, z - 0.67],
            [x + side * 6, z - 1],
            [x + side * 9, z + 1],
          ],
          1.65,
        );
      Cask(x + side * 4.1, z + 3.8);
      if (roll() < 0.48) {
        Table(x + side * 5, z + 2.3, 1.25, 2, 0.8);
        Piece(
          "Workshop canopy",
          x + side * 4.8,
          2.5,
          z + 2.3,
          3,
          0.16,
          2.56,
          roll() < 0.5 ? madder : linen,
        );
        for (let i = 0; i < 4; i++)
          Piece(
            "Pottery",
            x + side * 5,
            1,
            z + 1.67 + i * 0.4,
            0.24,
            0.32,
            0.24,
            leather,
          );
      } else {
        for (let i = 0; i < 6; i++)
          foliage(V(x - side * 4, 0.32, z - 3 + i), V(2, 1.5, 1.7), sage);
        Piece(
          "Garden fence",
          x - side * 5,
          0.46,
          z,
          0.13,
          0.88,
          7,
          timber,
          true,
        );
      }
    });
  }
  for (let [x, z] of [
    [-39, 32],
    [-47, -8],
    [-52, 13],
    [-75, 8],
    [-42, 62],
    [-33, 65],
    [-58, 89],
    [-34, 103],
    [-28, 95],
    [6, 64],
    [37, 76],
    [56, 71],
    [64, 59],
    [78, 32],
    [37, 34],
    [24, 14],
    [58, -24],
    [44, -34],
    [19, -35],
    [-9, -23],
    [-49, -36],
    [-71, -15],
    [-20, 29],
    [-21, 46],
    [-17, 11],
  ])
    site("Oak", x, z, () => tree(x, z, 6 + roll() * 6, 1));
  for (let [x, z] of [
    [-21, 6],
    [-18, 19],
    [19, 25],
    [2, 52],
    [3, -17],
    [-50, 29],
    [50, -15],
  ]) {
    Piece("Lamp post", x, 1.16, z, 0.15, 2.35, 0.15, timber, true);
    Lantern(x, 2.41, z);
  }
  Table(13, 30, 1.15, 4, 0.8);
  for (let s of [-1, 1])
    Piece("Post", 13, 1.24, 30 + s * 1.9, 0.13, 2.48, 0.13, timber, true);
  Piece("Canvas", 13, 2.5, 30, 2.2, 0.14, 4.4, linen);
  for (let j = 0; j < 6; j++)
    foliage(V(13, 1, 28.7 + j * 0.5), V(0.68, 0.45, 0.42), grain);
}
export function palette() {
  for (const kind of [
    "House",
    "Oak",
    "Fir",
    "Barrel",
    "Fence",
    "Lamp",
    "Bench",
    "Rock",
  ]) {
    const root = site(kind, 0, 0, () => {
      switch (kind) {
        case "House":
          House(0, 0, 1, 11);
          break;
        case "Oak":
        case "Fir":
          tree(0, 0, 9, kind === "Oak" ? 1 : 0);
          break;
        case "Barrel":
          Cask(0, 0);
          break;
        case "Lamp":
          Piece("Post", 0, 1.2, 0, 0.16, 2.4, 0.16, timber);
          Lantern(0, 2.4, 0);
          break;
        case "Bench":
          Table(0, 0, 2.5, 0.55, 0.5);
          break;
        case "Rock":
          foliage(V(0, 0.29, 0), V(2, 1.6, 1.4), stone);
          break;
        case "Fence":
          for (const x of [-1.5, 0, 1.5])
            Piece("Post", x, 0.6, 0, 0.14, 1.2, 0.14, timber);
          for (const y of [0.36, 0.98])
            Piece("Rail", 0, y, 0, 3, 0.11, 0.12, timber);
      }
    });
    root.setEnabled(false);
  }
}
