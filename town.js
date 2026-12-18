Warning: truncated output (original token count: 22779)
Total output lines: 3253

import { buildCountry, countryHeight, inYard, onPier } from "./countryside.js";
import {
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
export const homes = [], residents = [],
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
export function town() {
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

  Block("Cobbled lane", V(0, -0.09, 27), V(7.8, 0.18, 72), paving, true);
  for (let s = -1; s <= 1; s += 2)
    for (let z = 4; z < 54; z += 4) {
      if (
        (s == 1 && (z == 12 || (z >= 27 && z <= 36))) ||
        (s == -1 && (z == 4 || z == 20))
      )
        continue;
      Block(
        "Raised stone curb",
        V(s * 3.74, 0.01, z),
        V(0.24, 0.12, 3.96),
        stone,
      );
    }
  Block("Market paving", V(7.75, -0.09, 31), V(7.7, 0.18, 13), paving, true);
  Block("Side lane", V(-9.2, -0.09, 19), V(10.6, 0.18, 4), paving, true);

  madder = Surface("Madder", [132, 47, 32, 255], 2);
  spruce = Surface("Fir needles", [39, 55, 43, 255], 2);
  sage = Surface("Sage", [74, 85, 50, 255], 2);
  grain = Surface("Ochre", [190, 129, 60, 255], 2);

  Highlands();

  Gate(0, 0);
  Gate(0, 56);
  for (let i = 0; i < 7; i++) {
    let z = 6 + i * 7.0;
    if (i != 2) House(-6.4, z, 1, i);
    if (i != 3 && i != 4) House(6.5, z + 1, -1, i + 1);
  }

  House(14, 31, -1, 7);
  House(-14, 13, 1, 8);
  House(-14, 25, 1, 9);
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
  for (let i = 0; i < 26; i++) {
    let x = (i % 2 == 0 ? 1 : -1) * (17 + random.NextDouble() * 12);
    let z = random.NextDouble() * 54;
    let h = 3 + random.NextDouble() * 4;
    if (x < -17 && x > -27.5 && z > 8 && z < 52) continue;
    if (
      inYard(x, z) ||
      OnRiverWalk(x, z) ||
      Math.abs(x - RiverCenter(z)) < riverWidth(z) + 1.6
    )
      continue;
    Block("Fir trunk", V(x, h / 4, z), V(0.28, h / 2, 0.28), timber);
    for (let j = 0; j < 3; j++)
      Pyramid(
        "Fir branches",
        x,
        h * (0.26 + j * 0.19),
        z,
        h * (0.49 - j * 0.1),
        h * 0.48,
        earth,
      );
  }

  StreetDetails();
  BackCourts();
  Church();
  Monastery();
  Castle();
  Meadows();

  WoodAndMarket();
  Riverside();

  MillWalk();
  punt=Joint(null,"Ferry",V(39.88,-.16,-110));
  punt.rotation.y=Math.PI/2;
  Block("Hull",V(0,-.16,0),V(3.65,.29,2.23),leather,false,punt);
  for(let j=-6;j<=6;j++)Block("Ferry boards",V(j*.29,0,0),V(.28,.08,2.24),timber,false,punt);
  for(const s of [-1,1]){
    Block("Gunwale",V(0,.13,s*1.09),V(3.84,.31,.12),timber,false,punt);
    Block("Ramp",V(s*1.91,.038,0),V(.35,.11,2.12),timber,false,punt).rotation.z=s*.25;
  }
  Block("Pole",V(.65,1.35,.99),V(.067,3.4,.067),grain,false,punt).rotation.z=-.28;
  buildCountry({
    stone,
    paving,
    plaster,
    timber,
    roof,
    iron,
    amber,
    grain,
    sage,
    spruce,
    linen,
    leather,
    madder,
    RegisterSeat,
    sheet,
    terrain, door,
  });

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

export let punt;
export function ferryPosition(state,now){
  const t=clamp((now-state.departed)/9000);
  const x=36.25+(state.east?1:-1)*4.42*(2*t*t*(3-2*t)-1);
  punt.crossing=t<1;
  punt.position.set(x,-.16+.018*Math.sin(now*.002),-110);
  return t;
}
export const doors=[];
function door(id,x,y,z,side,home=null){
  const width=side?1.59:1.5,height=side?1.96:2.3;
  const hinge=Joint(null,"Oak door",V(x-(side?0:width/2),y,z-(side?width/2:0)));
  const leaf=Block("Plank door",V(width/2,height/2,0),V(width,height,.09),timber,false,hinge);
  if(id)leaf.action={door:id};
  for(const s of [-1,1]){
    for(let j=1;j<6;j++)Block("Board seam",V(j*width/6,height/2,s*.046),V(.012,height,.009),leather,false,hinge);
    for(const h of [.27,height-.27])Block("Strap",V(.43,h,s*.06),V(.86,.075,.024),iron,false,hinge);
    Oval("Latch",hinge,V(width-.18,1,s*.085),V(.11,.12,.1),grain);
  }
  hinge.rotation.y=side?-Math.PI/2:0;
  doors.push({id,home,x,y,z,side,width,hinge,open:0});
}
export function updateDoors(dt,state,homes,player,peers){
  for(const d of doors){
    const {x,y,z,side,home,id,hinge}=d;
    const near=(p,r)=>p && Math.abs(p.y-y)<1.75 && Math.hypot(x-p.x,z-p.z)<r;
    const w=home==null?null:homes[home]?.worker;
    const crossing=id && people.some(a=>near(a.position,1.05));
    let open=id?!!state.doors?.[id]:!w || near(w.f.root.position,1.85);
    const inFrame=p=>p && Math.abs(p.y-y)<1.7 && Math.abs(p.x-x)<(side?.32:1) && Math.abs(p.z-z)<(side?1:.32);
    if(crossing || (d.open>.8 && (inFrame(player) || [...peers.values()].some(a=>inFrame(a.f?.root.position)))))open=true;
    // An occupied threshold stays clear until visitors can leave safely.
    if(w && !id){
      const h=homes[home];
      const inside=p=>p && Math.abs(p.x-h.x)<(side?2.23:2.6) && Math.abs(p.z-h.z)<(side?2.9:h.z-z-.01);
      if(inside(player)||[...peers.values()].some(a=>inside(a.f?.root.position)))open=true;
    }
    d.open=approach(d.open,+open,dt*3.6);
    hinge.rotation.y=(side?-1:0)*Math.PI/2+(side?-side:-1)*d.open*Math.PI/2;
  }
}
export function doorBlocks(p,r){
  return doors.some(d=>d.open<.82 && Math.abs(p.y-d.y)<1.7 &&
    Math.abs(p.x-d.x)<r+(d.side?.06:d.width/2) &&
    Math.abs(p.z-d.z)<r+(d.side?d.width/2:.06));
}
function Room(x, z, side, kind) {
  let books = kind == 0,
    bakery = kind == 7;

  let front = x + side * 2.25,
    back = x - side * 2.24;
  door(kind===null?null:kind===0?"library":kind===2?"inn":"bakery",front,0,z-.67,side,kind===null?homes.length:null);
  Piece("Rear wall", back, 1.1, z, 0.22, 2.2, 5.7, stone, true);
  for (let s = -1; s <= 1; s += 2)
    Piece("Return wall", x, 1.1, z + s * 2.74, 4.7, 2.2, 0.22, stone, true);
  // Opening runs from -1.50 to +.16, clear of the street window.
  Piece("Short pier", front, 1.1, z - 2.175, 0.23, 2.2, 1.35, stone, true);
  Piece("Long pier", front, 1.1, z + 1.505, 0.23, 2.2, 2.69, stone, true);
  Piece("Threshold", front, 0.005, z - 0.67, 1.26, 0.07, 1.66, stone, true);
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
  for (let j = 0; j < 3; j++)
    Piece("Joist", x, 2.15, z - .75 + j * 1.5, 4.5, 0.15, 0.16, timber);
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
  if (kind===null) {
    const id=homes.length, cloth=[sage,madder,grain,spruce,leather][id%5];
    const bx=x-side*1.45, bz=z+1.15;
    homes.push({x,z,side,bx,bz,cx:x+side*1.45,cz:z+1.86});
    Piece("Bedstead",bx,.235,bz,1.12,.47,2.34,timber,true);
    Piece("Tick",bx,.51,bz,1.08,.15,2.29,linen);
    Piece("Quilt",bx,.615,bz-.19,1.11,.1,1.84,cloth);
    for(const dz of [-.88,-.79,.56]) Piece("Quilt binding",bx,.67,bz+dz,1.12,.018,.033,linen);
    Piece("Pillow",bx,.66,bz+.84,.87,.17,.44,linen);
    Piece("Headboard",bx,.48,bz+1.17,1.14,.97,.09,timber);
    const tx=x-side*.19;
    Table(tx,z+1.88,.99,.91,.75);
    Taper(tx,.75,z+2.16,.25);
    Oval("Dish",null,V(tx,.79,z+1.72),V(.29,.069,.29),id%2?iron:leather);
    Piece("Dresser",x-side*1.73,2.67,z+1.89,.65,.94,1.11,timber,true);
    for(let i=0;i<2+id%3;i++) Piece("Folded linen",x-side*1.73,3.19+.098*i,z+1.93,.47,.09,.66,i%2?cloth:linen);
    Piece("Hanging",x+.15,1.35,z+2.58,.93,1.07,.045,cloth);
    return;
  }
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
         …16779 tokens truncated…rue,
      );
      Piece("Machicolations", x, 15 + h, z, 4.2, 0.54, 4.2, paving);
      for (const t of [-1, 1])
        for (let k = -1; k <= 1; k++) {
          Piece(
            "Tower crown",
            x + k * 1.48,
            15.7 + h,
            z + t * 1.7,
            0.86,
            1,
            0.7,
            stone,
          );
          if (!k)
            Piece("Tower crown", x + t * 1.7, 15.7 + h, z, 0.7, 1, 0.86, stone);
        }
      for (let j = 2; j < h; j += 2.4)
        for (const side of [-1, 1]) {
          Piece(
            "Arrow slit",
            x + 0.86 * side,
            15 + j,
            z - 1.91,
            0.16,
            0.91,
            0.06,
            j > 4 ? amber : iron,
          );
          Piece(
            "Arrow slit",
            x + 1.91 * s,
            15 + j,
            z + 0.86 * side,
            0.06,
            0.91,
            0.16,
            iron,
          );
        }
    }
    Piece("Gate pier", 39 + s * 2.36, 18.45, 131, 1.78, 7, 3.24, stone, true);
    Piece(
      "Gate leaf",
      39 + s * 1.36,
      16.65,
      132.53,
      0.15,
      3.3,
      1.91,
      timber,
      true,
    );
    for (let k = 0; k < 4; k++)
      Piece(
        "Arch voussoir",
        39 + s * (1.48 - 0.31 * k),
        18.24 + k * 0.21,
        129.5,
        0.63,
        0.65,
        0.54,
        paving,
      ).rotation = rot(0, 0, -s * 31);
    Piece("Torch", 39 + s * 2.31, 17.16, 129.26, 0.22, 0.67, 0.22, amber);
  }
  wall(39, 147, 18, 0.84, 5);
  Piece("Keystone", 39, 19.08, 129.42, 0.55, 0.79, 0.65, paving);
  Piece("Gate chamber", 39, 20.35, 131, 3, 3.16, 3.2, stone, true);
  for (let i = -2; i <= 2; i++)
    Piece(
      "Gate battlement",
      39 + 1.34 * i,
      22.37,
      129.76,
      0.78,
      1,
      0.73,
      stone,
    );
  // Walk-in great hall, open to the ward.
  for (const s of [-1, 1]) {
    wall(39 + s * 5.2, 143, 0.7, 7, 10.5);
    wall(39 + s * 3.25, 139.5, 4.1, 0.68, 10.5);
    for (const y of [20, 23])
      for (let k = 0; k < 2; k++) {
        const x = 39 + s * (2.25 + 1.68 * k);
        Piece("Window reveal", x, y, 139.13, 0.92, 1.64, 0.17, iron);
        for (const m of [-1, 1])
          Piece(
            "Paired lights",
            x + m * 0.19,
            y,
            139.02,
            0.29,
            1.31,
            0.05,
            amber,
          );
      }
    Piece(
      "Hall bench",
      39 + s * 3.92,
      15.24,
      143.6,
      0.54,
      0.5,
      4.8,
      timber,
      true,
    );
    Piece("Hanging", 39 + s * 4.82, 17.4, 143, 0.09, 3.6, 1.82, madder);
  }
  Piece("Hall lintel", 39, 22.15, 139.5, 2.42, 6.7, 0.68, stone, true);
  wall(39, 146.35, 10.4, 0.7, 10.5);
  for (const z of [140.4, 143.1, 145.6]) {
    Piece("Hall truss", 39, 19.08, z, 10.2, 0.32, 0.33, timber);
    for (const side of [-1, 1]) {
      Beam(
        "Knee brace",
        V(39 + side * 4.84, 17.68, z),
        V(39 + side * 3.14, 19.08, z),
        0.23,
        timber,
      );
      Piece("Sconce", 39 + side * 4.61, 17, z, 0.17, 0.56, 0.17, amber);
    }
  }
  Piece("High table", 39, 15.82, 145.23, 5, 0.17, 1.02, timber, true);
  for (const side of [-1, 1]) {
    Piece(
      "Trestle",
      39 + side * 2.1,
      15.4,
      145.23,
      0.24,
      0.8,
      0.82,
      timber,
      true,
    );
    Taper(39 + side * 1.8, 15.91, 145.22, 0.42);
  }
  Piece("Hall ceiling", 39, 19.46, 143, 10.6, 0.33, 7, timber, true);
  Piece("Keep roof", 39, 25.26, 143, 10.3, 0.4, 7, roof);
  Piece("Standard", 39, 27.5, 143, 0.12, 5, 0.12, timber);
  Piece("Swallowtail", 40.2, 29.1, 143, 2.4, 1.34, 0.06, madder);
  Piece("Gold band", 39.85, 29.1, 142.95, 0.21, 1.34, 0.05, grain);
}

function WestWing() {
  const wood = Surface("Walnut", [88, 53, 33], 1),
    wool = Surface("Blanket", [81, 83, 83], 2);
  const wall = (x, z, w, d) =>
    Piece("West range", x, 1.7, z, w, 3.4, d, stone, true);
  function doors(x, start, end, centers) {
    let a = start;
    for (const z of centers) {
      if (z - 0.81 > a) wall(x, (a + z - 0.81) / 2, 0.32, z - 0.81 - a);
      Piece("Door head", x, 2.88, z, 0.37, 1.04, 1.68, timber, true);
      for (const s of [-1, 1])
        Piece(
          "Door jamb",
          x,
          1.21,
          z + 0.79 * s,
          0.39,
          2.42,
          0.11,
          timber,
          true,
        );
      a = z + 0.81;
    }
    wall(x, (end + a) / 2, 0.32, end - a);
  }
  doors(-22.15, 73, 92.8, [77, 82.4, 88.6]);
  doors(-30, 73, 92.8, [75, 79, 83, 87, 91]);
  wall(-34.4, 82.9, 0.4, 20);
  wall(-28.25, 73, 12.45, 0.36);
  wall(-32.185, 92.8, 4.58, 0.36);
  wall(-25.06, 92.8, 6.07, 0.36);
  Piece("Orchard portal", -28.96, 2.89, 92.8, 1.92, 1.02, 0.36, stone, true);
  for (const z of [77, 81, 85, 89]) wall(-32.2, z, 4.4, 0.23);
  for (const z of [79.7, 85.1]) wall(-24.99, z, 5.65, 0.29);
  Piece(
    "Range flagstones",
    -28.3,
    -0.083,
    82.9,
    12.4,
    0.16,
    19.8,
    paving,
    true,
  );
  Piece("Oak ceiling", -28.3, 3.46, 82.9, 12.6, 0.23, 20.2, wood, true);
  for (const s of [-1, 1])
    Piece(
      "Range slate",
      -28.3 + s * 3.22,
      4.66,
      82.9,
      7.1,
      0.24,
      20.45,
      roof,
    ).rotation = rot(0, 0, -s * 20);
  for (const z of [73, 92.8])
    for (let j = 0; j < 11; j++)
      Piece(
        "Stepped gable",
        -28.3,
        3.6 + j * 0.2,
        z,
        12.6 - j * 1.14,
        0.24,
        0.38,
        stone,
      );
  for (let z = 74; z < 93; z += 2)
    Piece("Crossbeam", -28.3, 3.19, z, 12.4, 0.27, 0.22, timber);
  for (const z of [75, 79, 83, 87, 91]) {
    Piece("Pallet", -32.74, 0.22, z - 1.16, 2.32, 0.44, 0.93, wood, true);
    Piece("Straw tick", -32.74, 0.5, z - 1.16, 2.25, 0.16, 0.9, linen);
    Piece("Coverlet", -32.4, 0.61, z - 1.16, 1.52, 0.11, 0.93, wool);
    Oval("Bolster", null, V(-33.54, 0.62, z - 1.16), V(0.51, 0.24, 0.8), linen);
    Table(-33.43, z + 1.28, 1.24, 0.61, 0.76);
    Taper(-33.7, 0.76, z + 1.29, 0.23);
    Piece("Prayer cross", -32.16, 1.65, z + 1.84, 0.07, 0.65, 0.09, wood);
    Piece("Prayer cross", -32.16, 1.77, z + 1.84, 0.41, 0.07, 0.09, wood);
    Piece("Cell light", -34.17, 2.03, z, 0.08, 1.22, 0.66, amber);
    Piece("Mullion", -34.1, 2.03, z, 0.09, 1.24, 0.075, timber);
  }
  // Dining benches, bread, pewter and a reader's desk.
  Table(-25, 76.1, 3.92, 0.97, 0.8);
  for (const s of [-1, 1]) {
    RegisterSeat(
      Table(-25, 76.1 + s * 0.93, 3.82, 0.39, 0.46),
      V(-25, 0, 76.1 + s * 0.93),
      s > 0 ? 180 : 0,
      0.46,
    );
    for (let i = 0; i < 4; i++) {
      const x = -26.43 + i * 0.94;
      Oval(
        "Pewter trencher",
        null,
        V(x, 0.83, 76.1 + s * 0.29),
        V(0.4, 0.055, 0.32),
        wool,
      );
      Oval(
        "Loaf",
        null,
        V(x, 0.91, 76.1 + s * 0.29),
        V(0.25, 0.15, 0.17),
        grain,
      );
    }
  }
  for (let x of [-26, -24]) Taper(x, 0.8, 76.1, 0.31);
  Table(-23, 73.78, 1, 0.52, 1);
  Piece("Lectionary", -23, 1.04, 73.78, 0.64, 0.08, 0.39, linen);
  // Kitchen hearth, iron pot and chopping bench.
  Piece("Hearth", -25, 0.23, 80.48, 3, 0.46, 1.17, stone, true);
  Piece("Hood", -25, 2.67, 80.46, 3.1, 1.24, 1.19, stone, true);
  Piece("Flue", -25, 4.89, 80.5, 0.92, 3.4, 0.84, stone);
  for (const s of [-1, 1])
    Piece(
      "Fire jamb",
      -25 + s * 1.31,
      1.28,
      80.45,
      0.33,
      1.93,
      1.13,
      stone,
      true,
    );
  for (let i = 0; i < 9; i++)
    Oval(
      "Embers",
      null,
      V(-25.94 + i * 0.235, 0.51, 80.62),
      V(0.22, 0.17 + 0.17 * Math.sin(i) ** 2, 0.35),
      amber,
    );
  Oval("Cauldron", null, V(-25, 1.02, 80.64), V(0.98, 0.78, 0.84), iron);
  Piece("Chain", -25, 1.64, 80.64, 0.055, 0.87, 0.055, iron);
  Table(-25, 84.42, 3.5, 0.91, 0.84);
  Cask(-27.45, 84.33);
  for (let i = 0; i < 6; i++)
    Oval(
      "Root vegetables",
      null,
      V(-26.27 + i * 0.24, 0.94, 84.39),
      V(0.21, 0.2, 0.23),
      i % 2 ? madder : grain,
    );
  // Bound volumes on the north wall, paired desks beside the windows.
  for (let k = 0; k < 5; k++) {
    const x = -22.96 - k * 1.19;
    Piece("Book press", x, 1.38, 92.41, 1.15, 2.76, 0.33, wood, true);
    for (let j = 0; j < 5; j++) {
      const y = 0.34 + j * 0.46;
      Piece("Shelf", x, y, 92.16, 1.15, 0.07, 0.41, timber);
      for (let i = 0; i < 7; i++) {
        const h = 0.27 + 0.126 * noise(i * 4 + j, k + j);
        Piece(
          "Codex",
          x - 0.46 + i * 0.15,
          y + 0.035 + h / 2,
          92.13,
          0.129,
          h,
          0.31,
          [madder, wool, leather, sage, grain][(i + j * 2 + k) % 5],
        );
      }
    }
  }
  for (const x of [-23.8, -26.6]) {
    Table(x, 86.62, 1.94, 0.97, 0.83);
    Taper(x - 0.66, 0.83, 86.59, 0.31);
    for (const s of [-1, 1])
      Piece(
        "Manuscript",
        x + s * 0.19,
        0.91,
        86.58,
        0.38,
        0.065,
        0.52,
        linen,
      ).rotation = rot(0, 0, 9 * s);
    RegisterSeat(Table(x, 87.47, 1.36, 0.38, 0.48), V(x, 0, 87.47), 180, 0.48);
  }
}

function Meadows() {
  const rng = new Random(2304),
    r = () => rng.NextDouble();
  const meadow = Surface("Meadow", [119, 123, 65], 2);
  for (let start = -64; start < 192; start += 16) {
    const v = [],
      t = [],
      origin = V(0, 0, start + 8);
    for (let i = 0; i < 430; i++) {
      const z = start + r() * 16,
        x = -36 + r() * 95,
        bank = Math.abs(x - RiverCenter(z));
      if (
        inYard(x, z) ||
        bank < riverWidth(z) + 0.85 ||
        (z < 57 && x < 17 && x > -23 && z > -7) ||
        (z > 70 && z < 100 && x < 6 && x > -35) ||
        (z > 128 && z < 152 && x > 27 && x < 51) ||
        (z > 87 && z < 92 && x > 17 && x < 42) ||
        (z >= 89 && Math.abs(x - roadX(z)) < 2) ||
        OnRiverWalk(x, z) ||
        (bank > 4 && noise(x * 0.24, z * 0.24) < 0.48)
      )
        continue;
      const y = terrain(x, z) - 0.092;
      for (let j = 0; j < 7; j++) {
        const a = x + r() * 0.42,
          b = z + r() * 0.42,
          h = 0.13 + r() * 0.27,
          k = v.length;
        v.push(
          V(a, y, b),
          V(a + 0.048, y, b + 0.036),
          V(a + 0.23 * r() - 0.064, y + h, b + 0.11 * r()),
        );
        t.push(k, k + 1, k + 2);
      }
    }
    if (t.length) {
      const blades = custom(
        "Bent grass",
        v.map((p) => p.subtract(origin)),
        t,
        meadow,
      );
      blades.position = origin;
    }
  }
  for (let i = 0; i < 220; i++) {
    const x = r() * 94 - 35,
      z = r() * 208 - 36;
    if (
      inYard(x, z) ||
      (z < 92 && z > -10 && x < 29) ||
      (z > 85 && z < 94 && x < 45) ||
      (x < 8 && z < 104 && z > 56) ||
      Math.abs(x - RiverCenter(z)) < riverWidth(z) + 2.4 ||
      OnRiverWalk(x, z) ||
      (x > 28 && x < 40 && z > 87 && z < 97) ||
      (x > 26 && x < 52 && z > 127 && z < 153) ||
      (z > 89 && Math.abs(x - roadX(z)) < 5)
    )
      continue;
    const y = terrain(x, z),
      h = 3 + r() * 5;
    Piece("Ash trunk", x, y + h * 0.29, z, 0.27, h * 0.62, 0.28, timber, true);
    for (let j = 0; j < 3; j++) {
      const a = j * 2.1 + i,
        b = V(x + Math.cos(a), y + h * 0.71 + r(), z + Math.sin(a));
      Beam("Bough", V(x, y + h * 0.35, z), b, 0.15, timber);
      const size = 2.6 + r();
      Oval(
        "Ash canopy",
        null,
        b,
        V(size, 2.6 + r() * 1.7, 2.7 + r()),
        j % 2 ? spruce : sage,
      );
      for (let k = 0; k < 3; k++) {
        const a = i + k * 2.1;
        Oval(
          "Juniper",
          null,
          b.add(
            V(
              Math.cos(a) * size * 0.41,
              0.52 * Math.sin(i + k),
              Math.sin(a) * size * 0.41,
            ),
          ),
          V(1.48, 1.61, 1.41),
          j % 2 ? spruce : sage,
        );
      }
    }
  }
}
