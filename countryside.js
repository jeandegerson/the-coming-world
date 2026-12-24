import {
  building,
  V,
  Block,
  Oval,
  Form,
  Beam,
  Surface,
  custom,
  forestCrown,
  crownBand,
  woodlandStyle,
  woodlandFern,
  Random,
  rot,
} from "./render.js";

import {wheatBatch,fieldWheat,finishWheat} from "./gather.js";
import {PROPERTIES,gardenByHouse} from "./housing-spec.js";

const clamp = (x) => Math.min(1, Math.max(0, x));
// The breaks in the vineyard slope are also columns in the valley mesh.
export function countryHeight(x, z) {
  const terrace = clamp((z - 22) / 11) * clamp((74 - z) / 10);
  const shelf =
    clamp((-44 - x) / 2) + clamp((-52 - x) / 2) + clamp((-60 - x) / 2);
  const ridge = 2.1 * clamp((z - 99) / 9) + 4.1 * clamp((z - 126) / 12);
  return (
    terrace * shelf * 0.84 +
    ridge * clamp((-12 - x) / 12) * clamp((163 - z) / 16)
  );
}
export const onPier = (x, z) =>
  x >= 35.1 && x <= 44.4 && Math.abs(z - 19) <= 1.14;
export const inYard = (x, z) =>
  (x < -27 && z > 0 && z < 142) ||
  (z < 0 && z >= -40 && x < 20) ||
  (z > 99 && x < 0 && z < 147) ||
  (x > 34 && z >= 7 && z <= 96);

export const walks = {
  court: [
    [-19.1, 37.5],
    [-24, 37.5],
    [-27, 40.2],
    [-31.7, 45.6],
  ],
  terrace: [
    [-38.7, 46.9],
    [-41, 49],
    [-45, 48.7],
    [-66.8, 48.7],
  ],
  press: [
    [-31.7, 45.6],
    [-34, 47.1],
    [-34, 50.3],
  ],
  vineyard: [
    [-31.7, 45.6],
    [-38.7, 46.9],
    [-39.4, 53.2],
    [-43, 62.5],
    [-48.5, 73],
    [-39.2, 91.1],
  ],
  orchard: [
    [-28.95, 89.6],
    [-28.95, 95],
    [-33.5, 96.8],
    [-39.5, 95.6],
    [-41.3, 102.2],
    [-35, 107.9],
    [-25.3, 106.3],
    [-18.7, 110.5],
    [-17.6, 120.5],
    [-19.8, 128.8],
    [-18.5, 136.6],
  ],
  apiary: [
    [-25.3, 106.3],
    [-25.1, 112],
    [-25, 118.1],
    [-24, 124.9],
  ],
  cider: [
    [-35, 107.9],
    [-39, 108.2],
    [-39, 112],
  ],
  honey: [
    [-35, 107.9],
    [-32, 108.1],
    [-32, 112],
  ],
  farmhouse: [
    [-14, -6.2],
    [-14, -1],
  ],
  cottage: [
    [56, 12.5],
    [58, 14.4],
    [58, 18.7],
  ],
  loft: [
    [-22, -3.8],
    [-26, -7.8],
    [-34.7, -10.6],
    [-35.2, -17.9],
    [-33.9, -19.7],
    [-30, -19.5],
    [-30, -15.5],
  ],
  cloister: [
    [-39.2, 91.1],
    [-39.5, 95.6],
  ],
  farm: [
    [-31.7, 45.6],
    [-30, 29.2],
    [-32.9, 17.3],
    [-29, 1.9],
    [-22, -3.8],
    [-16, -6.4],
    [-7, -5.7],
    [0, -5],
  ],
  lane: [
    [0, 0],
    [0, -5],
    [-2.6, -12.1],
    [-0.7, -21.1],
    [-3.9, -28],
    [-7, -37],
  ],
  yard: [
    [39.4, 36.6],
    [48.1, 32.2],
    [47.2, 26.6],
    [44.6, 23.3],
    [44.4, 19],
    [35.2, 19],
  ],
  shed: [
    [44.4, 19],
    [47, 15.3],
    [51, 13.2],
    [56, 12.5],
    [59, 10],
  ],
  wood: [
    [39.4, 36.6],
    [49, 45.6],
    [57.2, 51.8],
    [65.9, 66.6],
    [64.3, 73.6],
    [62.9, 81.5],
    [53.1, 82.8],
    [51.6, 88.5],
    [43.2, 92.6],
    [39.0, 90],
    [38.6, 88.9],
    [37.4, 88.7],
  ],
  hut: [
    [64.3, 73.6],
    [60, 71.3],
    [56, 71.7],
    [56, 77],
  ],
};
// Keep the original woodland generation mask for persistent tree/harvest
// IDs even though the footpath makes a short detour around the larger mill.
const legacyWoodWalk=[...walks.wood.slice(0,-3),[37.8,90],[37.4,89.3]];
const generationWalks=Object.values({...walks,wood:legacyWoodWalk});
function nearRoad(x, z, limit) {
  for (const route of generationWalks)
    for (let i = 1; i < route.length; i++) {
      const [a, b] = route[i - 1],
        [c, d] = route[i],
        dx = c - a,
        dz = d - b;
      const u = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz));
      if ((x - a - u * dx) ** 2 + (z - b - u * dz) ** 2 < limit * limit)
        return true;
    }
  return false;
}
export const outerPaths={
 wood:[[-104,1],[-130,-9],[-155,-6],[-180,-18]],
 highwood:[[-148,188],[-180,204]],
 ascent:[[114,170],[116,184],[107,202],[112,224]],
 ridge:[[-18.5,136.6],[-25,149],[-49,157],[-69,148],[-90,153],[-104,166],[-118,177],[-137,175],[-148,188]],
 descent:[[-118,177],[-130,160],[-126,142],[-121,115],[-134,93],[-131,64],[-118,45],[-113,34],[-114,25],[-119,24]],
 clay:[[-66.8,48.7],[-80,48],[-96,34],[-107,25],[-119,24],[-121,16],[-104,1],[-97,-24],[-73,-43],[-39,-50],[-12,-51],[-7,-37]],
 ferry:[[-12,-51],[-16,-70],[-6,-96],[12,-110],[26,-110]],
 towpath:[[59,10],[54,-4],[44,-24],[49,-42],[43,-61],[51,-79],[52,-94],[51,-102],[52,-109],[57,-110],[47,-110]],
 quay:[[57,-110],[61,-115],[68,-115]],
 lake:[[62.9,81.5],[58.15,91],[89,97],[97,115],[113,131]],
 tarn:[[39,123],[52,123],[69,118],[86,127],[99,125],[113,131]],
 shore:[[113,131],[132,133],[141,145],[136,162],[114,170],[95,165],[85,152],[87,136],[99,125]]
};
function nearOuter(x,z,r){
  for(const path of Object.values(outerPaths))for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1],[c,d]=path[i],u=c-a,v=d-b;
    const t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v));
    if(Math.hypot(x-a-u*t,z-b-v*t)<r)return true;
  }
  return false;
}
export function buildCountry({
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
  terrain: H, door, fireplace,
}) {
  const rng = new Random(704),
    r = () => rng.NextDouble(),
    wood = Surface("Hewn oak", [105, 73, 46], 1),
    loam = Surface("Cart track", [139, 115, 83], 2),
    straw = Surface("Stubble", [163, 133, 71], 2),
    soil = Surface("Loam", [91, 66, 49], 2),
    leaf = Surface("Pear leaves", [89, 108, 55], 2),
    lavender = Surface("Grapes", [75, 58, 87], 2),
    slate = Surface("Blue slate", [65, 67, 72], 0);
  loam.WorldScale = 0.21;
  soil.WorldScale = 0.25;
  slate.WorldScale = 0.41;
  const box = (name, x, y, z, w, h, d, m, solid = false) =>
    Block(name, V(x, y, z), V(w, h, d), m, solid);
  function seat(x, z, yaw) {
    const y = H(x, z),
      across = yaw % 180 === 0;
    const b = box(
      "Settle",
      x,
      y + 0.435,
      z,
      across ? 2 : 0.51,
      0.11,
      across ? 0.51 : 2,
      wood,
      true,
    );
    for (const s of [-0.77, 0.77])
      box(
        "Foot",
        x + (across ? s : 0),
        y + 0.16,
        z + (across ? 0 : s),
        across ? 0.16 : 0.44,
        0.44,
        across ? 0.44 : 0.16,
        timber,
      );
    RegisterSeat(b, V(x, y, z), yaw, 0.49);
  }
  // Sample the centre and both edges separately to follow the hillside.
  function ribbon(name, path, width, m, bias = 0) {
    const rows = [];
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1],
        [c, d] = path[i],
        u = c - a,
        v = d - b,
        L = Math.hypot(u, v),
        n = Math.ceil(L * 2);
      for (let j = i === 1 ? 0 : 1; j <= n; j++) {
        const t = j / n,
          x = a + t * u,
          z = b + t * v;
        rows.push(
          [-1, 0, 1].map((s) => {
            const w = s * width * 0.5 * (1 + 0.064 * Math.sin(z * 1.3 + x)),
              X = x + (v / L) * w,
              Z = z - (u / L) * w;
            return V(X, H(X, Z) - 0.024 + bias, Z);
          }),
        );
      }
    }
    sheet(name, m, rows, rows[Math.floor(rows.length / 2)][1],null,true);
  }
  Object.entries(walks).forEach(([name, p], i) =>
    ribbon(
      name,
      p,
      name === "lane" ? 3.55 : name === "wood" ? 1.85 : 2.18,
      loam,
      0.001 * i,
    ),
  );
  function gatepost(x, z, angle = 0) {
    const y = H(x, z);
    box("Guide post", x, y + 0.88, z, 0.17, 1.99, 0.17, timber, true);
    box("Fingerboard", x, y + 1.51, z, 1.27, 0.31, 0.11, wood).rotation = rot(
      0,
      angle,
      0,
    );
    box("Post cap", x, y + 1.92, z, 0.23, 0.09, 0.23, stone);
  }
  for (const p of [
    [-24, 39.1],
    [-30, 47],
    [-38, 93.4],
    [-3, -6],
    [41, 36.6, 90],
    [62, 70],
    [47, 25, 90],
  ])
    gatepost(...p);
  function tree(x, z, h, fruit = false, wild = false) {
    const y = H(x, z);
    box(
      "Orchard trunk",
      x,
      y + h * 0.26,
      z,
      0.28,
      h * 0.58,
      0.31,
      timber,
      true,
    );
    for (let j = 0; j < 3; j++) {
      const a = j * 2.095 + x,
        off = h * 0.19,
        p = V(
          x + Math.sin(a) * off,
          y + h * (0.62 + r() * 0.21),
          z + Math.cos(a) * off,
        );
      Beam("Bough", V(x, y + h * 0.28, z), p, 0.14, timber);
      if(wild){
        const style=woodlandStyle(x,z,false);
        forestCrown("Forest crown",style.kind,p.add(V(0,-h*.22,0)),
          h*.34*style.width,h*.53*style.height,h*.32*style.width,style.material,style.angle+j*.8);
      }else Oval(
        "Juniper",
        null,
        p,
        V(h * 0.68, h * 0.57, h * 0.66),
        j === 1 ? sage : fruit ? leaf : spruce,
      );
      if (fruit)
        for (let k = 0; k < 4; k++) {
          const theta = k * 1.57 + j;
          Oval(
            "Juniper",
            null,
            p.add(
              V(
                Math.sin(theta) * h * 0.249,
                -h * 0.139,
                Math.cos(theta) * h * 0.249,
              ),
            ),
            V(0.15, 0.19, 0.15),
            k % 3 ? madder : grain,
          );
        }
    }
  }
  function barrel(x, z) {
    const y = H(x, z);
    Form(
      null,
      "Coopered staves",
      wood,
      [0, 0.34, 0.34],
      [0.52, 0.411, 0.411],
      [1, 0.34, 0.34],
    ).position = V(x, y, z);
    for (const h of [0.18, 0.78])
      Form(
        null,
        "Barrel iron",
        iron,
        [h, 0.389, 0.389],
        [h + 0.064, 0.39, 0.39],
      ).position = V(x, y, z);
    box("Cask", x, y + 0.46, z, 0.58, 0.91, 0.58, wood, true);
  }
  function hut(x, z, w, d, open = false, cover = roof, property=null) {
    const y = H(x, z),
      a = w / 2,
      b = d / 2;
    const finishBuilding=building([x,z,a,b,null,y],{label:property?.name||(open?"Open country shelter":"Country cottage")});
    const garden=property&&gardenByHouse(property.id);
    if(!open){
      const px=x+a-.23;
      box("Peg shelf",px,y+1.87,z,.26,.071,1.61,timber);
      for(let j=0;j<5;j++){
        const v=z-.58+.29*j;
        if(x===58||x===56)box("Tool haft",px,y+1.55,v,.061,.68,.063,wood).rotation.x=.16;
        else Oval("Store",null,V(px,y+2.04,v),V(.22,.27,.23),x===-32?straw:x===-119?stone:wood);
      }
    }
    box("Cottage floor", x, y - 0.09, z, w, 0.18, d, paving);
    for (const s of [-1, 1]) {
      box("Sill", x + s * a, y + 0.15, z, 0.26, 0.56, d + 0.19, stone, true);
      if (!open)
        box("Lime wash", x + s * a, y + 1.46, z, 0.19, 2.73, d, plaster, true);
      for (const t of [-1, 0, 1])
        box(
          "Queen post",
          x + s * a,
          y + 1.47,
          z + b * t,
          0.27,
          3.1,
          0.28,
          timber,
          true,
        );
      box("Eaves", x + s * a, y + 2.81, z, 0.33, 0.23, d + 0.5, wood);
      box(
        "Pitched roof",
        x + s * a * 0.55,
        y + 3.65,
        z,
        (a + 0.42) / Math.cos(Math.atan(1.75 / (a + 0.35))),
        0.2,
        d + 0.9,
        cover,
      ).rotation = rot(
        0,
        0,
        (-s * Math.atan(1.75 / (a + 0.35)) * 180) / Math.PI,
      );
      for (const t of [-1, 1]) {
        Beam(
          "Rafter",
          V(x, y + 4.52, z + t * (b + 0.42)),
          V(x + s * (a + 0.4), y + 2.74, z + t * (b + 0.42)),
          0.17,
          timber,
        );
        Beam(
          "Wind brace",
          V(x + s * a, y + 1.87, z + t * b),
          V(x + s * (a - 0.86), y + 2.79, z + t * b),
          0.16,
          wood,
        );
      }
      box("Gable tie", x, y + 2.77, z + s * b, w + 0.39, 0.23, 0.24, timber);
      if (!open) {
        box(
          "Door surround",
          x + (s * (a + 0.79)) / 2,
          y + 1.4,
          z - b,
          a - 0.79,
          2.8,
          0.2,
          plaster,
          true,
        );
        box(
          "Door frame",
          x + s * 0.81,
          y + 1.18,
          z - b,
          0.14,
          2.38,
          0.25,
          timber,
          true,
        );
        box("Lintel peg",x+s*.71,y+2.41,z-b-.17,.093,.09,.21,wood);
        box("Gutter",x+s*(a+.37),y+2.76,z,.17,.13,d+.81,wood);
        for (const t of [-1, 1]) {
          const v=z+t*d*.23;
          box("Stone sill",x+s*(a+.16),y+1.035,v,.39,.11,1.16,stone);
          box("Shutter",x+s*(a+.18),y+1.65,v+t*.72,.087,1.21,.47,timber);
          box("Shutter hinge",x+s*(a+.239),y+1.27,v+t*.72,.041,.05,.43,iron);
          box(
            "Cottage window",
            x + s * (a + 0.11),
            y + 1.67,
            z + t * d * 0.23,
            0.06,
            1.15,
            0.84,
            amber,
          );
          box(
            "Mullion",
            x + s * (a + 0.15),
            y + 1.67,
            z + t * d * 0.23,
            0.08,
            1.22,
            0.07,
            timber,
          );
        }
        for (let j = 0; j < 10; j++)
          box(
            "Gable",
            x,
            y + 2.92 + j * 0.154,
            z + s * b,
            w * (1 - j / 10),
            0.16,
            0.14,
            wood,
          );
      }
    }
    if (open) {
      box("Pendant", x, y + 2.43, z - 1, 0.21, 0.41, 0.21, amber);
      box("Lantern top", x, y + 2.68, z - 1, 0.32, 0.12, 0.32, iron);
    }
    box("Ridge", x, y + 4.53, z, 0.26, 0.2, d + 1, wood);
    if(garden){
      // Existing gable, roof, hearth and sideboard remain in place. Cut a
      // real central rear doorway through only the existing plaster wall.
      for(const sign of [-1,1]){
        const span=a-.82;
        box("Rear wall",x+sign*(.82+span/2),y+1.4,z+b,span,2.82,.19,plaster,true);
        box("Garden door jamb",x+sign*.81,y+1.15,z+b,.13,2.30,.24,timber,true);
      }
      box("Garden door header",x,y+2.56,z+b,1.64,.52,.19,timber,true);
      box("Garden door threshold",x,y+.008,z+b,1.5,.04,.42,stone);
      door(garden.id,garden.x,y,garden.z,0);
    }else{
    box(
      "Rear wall",
      x,
      y + 1.4,
      z + b,
      w,
      2.82,
      0.19,
      open ? wood : plaster,
      true,
    );
    }
    if (!open) {
      box("Lintel", x, y + 2.57, z - b, 1.68, 0.54, 0.19, wood, true);
      fireplace(x+a-.7,y,z+b-.82,0,5.05);
      box(
        "Bedstead",
        x - a + 0.81,
        y + 0.26,
        z + b - 1.38,
        1.07,
        0.52,
        2.34,
        timber,
        true,
      );
      box(
        "Wool cover",
        x - a + 0.81,
        y + 0.56,
        z + b - 1.55,
        1.11,
        0.17,
        1.86,
        madder,
      );
      box(
        "Bolster",
        x - a + 0.81,
        y + 0.61,
        z + b - 0.45,
        1,
        0.23,
        0.41,
        linen,
      );
      box(
        "Sideboard",
        x + a - 0.54,
        y + 0.45,
        z - 0.52,
        0.81,
        0.91,
        1.94,
        wood,
        true,
      );
      for(let k=0;k<3;k++){
        box("Folded towels",x+a-.54,y+.94+k*.065,z+.084,.59,.062,.43,k===1?sage:linen);
        Oval("Wooden bowl",null,V(x+a-.49,y+.946+k*.06,z-1.15),V(.39,.114,.39),wood);
      }
      box("Candle", x + a - 0.6, y + 1.09, z - 0.67, 0.1, 0.37, 0.1, linen);
      Oval(
        "Flame",
        null,
        V(x + a - 0.6, y + 1.34, z - 0.67),
        V(0.09, 0.2, 0.09),
        amber,
      );
    }
    finishBuilding?.();
  }
  // Northwest orchard, with a cart shed, a beekeeper's room and straw skeps.
  hut(-39, 112, 5.3, 6, true, slate);
  hut(-32, 112, 5, 6, false, slate);
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 4; j++) {
      const x = -49 + i * 3.93 + j * 0.48,
        z = 110 + j * 3.97 + i * 0.33;
      if ((z < 116.6 && x > -43) || nearRoad(x, z, 1.91)) continue;
      tree(x, z, 3.38 + r() * 1.31, true);
    }
  for (let row = 0; row < 2; row++)
    for (let j = 0; j < 4; j++) {
      const x = -23.5 + j * 1.43,
        z = 116 + row * 3.7,
        y = H(x, z);
      box("Hive stand", x, y + 0.19, z, 0.81, 0.47, 0.8, wood, true);
      Form(
        null,
        "Straw skep",
        straw,
        [0.4, 0.37, 0.37],
        [0.88, 0.32, 0.32],
        [1.13, 0.24, 0.24],
        [1.2, 0.06, 0.06],
      ).position = V(x, y, z);
      for (let k = 0; k < 4; k++) {
        const rr = 0.386 - k * 0.022;
        Form(
          null,
          "Binding",
          leather,
          [0.49 + k * 0.15, rr, rr],
          [0.524 + k * 0.15, rr, rr],
        ).position = V(x, y, z);
      }
      box("Hive entrance", x, y + 0.5, z - 0.37, 0.13, 0.095, 0.08, iron);
    }
  for (const z of [110.3, 112, 113.7]) barrel(-40.8, z);
  seat(-38.5, 114, 180);
  seat(-25.2, 125.4, 90);
  for (let j = 0; j < 17; j++) tree(-56 + r() * 3, 97 + j * 2.37, 4 + r() * 3);
  // Three stepped vine terraces and a common timber screw press.
  hut(-34, 51, 5.5, 7, true);
  for (let i = 0; i < 3; i++) {
    const x = -48.8 - i * 8;
    for (let j = 0; j < 4; j++) {
      const a = x - 2.2 + j * 1.35,
        b = 33 + i * 2 + j * 0.28;
      for (const [start, end] of [
        [b, 47],
        [50.2, b + 24.8],
      ]) {
        const n = Math.ceil((end - start) / 1.25),
          y = H(a, start);
        for (const z of [start, end, (start + end) / 2])
          box("Vine stake", a, y + 0.69, z, 0.105, 1.53, 0.105, timber, true);
        box(
          "Vine tie",
          a,
          y + 0.99,
          (start + end) / 2,
          0.06,
          0.055,
          end - start,
          wood,
        );
        for (let q = 0; q < n; q++) {
          const c = start + ((end - start) * (q + 0.5)) / n;
          box("Stock", a, y + 0.42, c, 0.091, 0.98, 0.091, wood);
          Oval(
            "Juniper",
            null,
            V(a, y + 1.02 + r() * 0.18, c),
            V(0.69, 0.76 + r() * 0.43, 1.82),
            q % 3 ? leaf : sage,
          );
          // Pickable bunches are supplied by the shared harvest.

        }
      }
    }
    for (const z of [36, 44, 53.3]) {
      const a = -45.5 - 8 * i;
      box(
        "Dry stone riser",
        a,
        H(a, z) + 0.015,
        z,
        0.4,
        0.73,
        7.55,
        stone,
        true,
      );
    }
  }
  for (const a of [-35.35, -32.65])
    box("Press upright", a, 1.32, 52, 0.32, 2.74, 0.39, timber, true);
  box("Press beam", -34, 2.58, 52, 3.2, 0.42, 0.54, wood);
  box("Press bed", -34, 0.33, 52, 2.8, 0.66, 1.84, stone, true);
  Form(
    null,
    "Grape basket",
    wood,
    [0.64, 0.83, 0.83],
    [1.45, 0.84, 0.84],
  ).position = V(-34, 0, 52);
  for (const h of [0.79, 1.22])
    Form(
      null,
      "Basket hoop",
      iron,
      [h, 0.856, 0.856],
      [h + 0.075, 0.86, 0.86],
    ).position = V(-34, 0, 52);
  box("Platen", -34, 1.52, 52, 1.85, 0.16, 1.65, timber);
  for (let i = 0; i < 13; i++)
    box(
      "Wooden screw",
      -34,
      1.68 + i * 0.124,
      52,
      0.36,
      0.081,
      0.36,
      wood,
    ).rotation = rot(0, i * 25, 0);
  box("Lever", -34, 1.9, 51.75, 2.14, 0.12, 0.12, timber);
  barrel(-36.03, 48.8);
  barrel(-36.08, 50.02);
  // Wheat has slightly irregular rows, ear-height variation and darker
  // earth between plants. Keep geometry grouped by field and material.
  const furrowSoil=Surface("Worked earth",[123,98,68],2);
  furrowSoil.WorldScale=.25;
  const ridgeSoil=Surface("Turned loam",[117,92,64],2);
  function wheatPlot(at,origin,count){
    const crop=wheatBatch(),ridgeV=[],ridgeT=[],sites=[];
    // The same 24 authoritative harvest locations in each plot as milling.sql.
    for(let i=0;i<6;i++)for(let j=0;j<4;j++)sites.push(at((i+.5)/6,(j+.5)/4));
    for(let i=0;i<count;i++){
      const u=(i+.5)/count,a=at(u,0),b=at(u,1),delta=b.subtract(a),length=delta.length();
      let prev=null;
      const norm=V(delta.z/length,0,-delta.x/length);
      for(let j=0;j<=Math.ceil(length);j++){
        const f=j/Math.ceil(length),p=a.add(delta.scale(f));
        const wiggle=.105*Math.sin(i*2.1+f*9)+.045*Math.sin(f*17+i);
        p.addInPlace(norm.scale(wiggle));
        p.y=H(p.x,p.z)-.034;
        const idx=ridgeV.length;
        ridgeV.push(p.add(norm.scale(-.105)).add(V(0,-.008,0)).subtract(origin),p.add(V(0,.016,0)).subtract(origin),p.add(norm.scale(.105)).add(V(0,-.008,0)).subtract(origin));
        if(prev!==null)ridgeT.push(prev,idx,idx+1,prev,idx+1,prev+1,prev+1,idx+1,idx+2,prev+1,idx+2,prev+2);
        prev=idx;
      }
      for(let j=0;j<length;j+=.32){
        // Keep the original random stream intact for the rest of the village.
        const sample=r(),f=j/length;
        if(j<.37||j>length-.37)continue;
        const p=a.add(delta.scale(f));
        p.addInPlace(norm.scale(.105*Math.sin(i*2.1+f*9)+.045*Math.sin(f*17+i)+.09*(sample-.5)));
        // Leave a little earth around ripe, separately interactive clumps.
        if(sites.some(q=>(q.x-p.x)**2+(q.z-p.z)**2<.28**2))continue;
        p.y=H(p.x,p.z)-.041;
        const patch=.5+.5*Math.sin(i*.55+f*8.5);
        const h=.54+.20*patch+.18*sample,seed=i*1.81+j*3.229;
        const tone=(patch*.45+sample*.55);
        fieldWheat(crop,p.subtract(origin),h,seed,.045+.042*sample,.095,tone,sample>.52);
        // A few offset shorter shoots give the rows depth without filling
        // the whole view with identical tall wheat clumps.
        if(sample>.91){
          const q=p.add(norm.scale(.105*(sample>.8?1:-1)));
          fieldWheat(crop,q.subtract(origin),h*.78,seed+2.1,.035,.074,(tone+.35)%1,false);
        }
      }
    }
    const ridge=custom("Soft wheat furrows",ridgeV,ridgeT,ridgeSoil);
    ridge.position=origin;ridge.landscape=true;
    for(let k=0;k<ridge.data.normals.length;k+=3){ridge.data.normals[k]=0;ridge.data.normals[k+1]=1;ridge.data.normals[k+2]=0;}
    finishWheat(crop,null,"Wheat field",origin);
  }
  // Irregular cultivated plots. Batch the grain blades by field rather than by stalk.
  function field(P, type, hidden=false) {
    const at = (u, v) => {
      const [a, b, c, d] = P;
      const coord = (i) =>
        (1 - v) * ((1 - u) * a[i] + u * b[i]) + v * ((1 - u) * d[i] + u * c[i]);
      return V(coord(0), -0.047, coord(1));
    };
    const origin = at(0.5, 0.5),
      rows = [],
      v = [],
      t = [];
    for (let j = 0; j <= 20; j++) {
      const f=j/20;
      if(type===2)rows.push([at(.004+.004*Math.sin(j*1.7),f),at(.995-.003*Math.cos(j*1.3),f)]);
      else rows.push([at(0,f),at(1,f)]);
    }
    if(type===2){
      sheet("Furrows",furrowSoil,rows,origin,null,false,()=>V(0,1,0));
    }else if(!hidden) sheet("Furrows",soil,rows,origin);
    const count = Math.ceil(at(0, 0).subtract(at(1, 0)).length() / 0.57);
    if(type===2){wheatPlot(at,origin,count);return;}
    for (let i = 0; i < count; i++) {
      const a = at((i + 0.5) / count, 0),
        b = at((i + 0.5) / count, 1);
      if(!hidden) Beam(
        "Ploughed ridge",
        a,
        b,
        0.128,
        type === 0 ? leather : type === 1 ? sage : straw,
      );
      if (!type) continue;
      const length = b.subtract(a).length();
      for (let j = 0; j < length; j += 0.32) {
        const p = a.add(b.subtract(a).scale(j / length)).subtract(origin),
          h = (type === 1 ? 0.26 : 0.77) * (0.69 + r() * 0.52),
          k = v.length;
        if(hidden)continue; // retain random sequence for the rest of the valley
        v.push(
          p.add(V(-0.117, 0, 0)),
          p.add(V(0.117, 0, 0)),
          p.add(V(0.1, h, 0.09)),
          p.add(V(0, 0, -0.135)),
          p.add(V(0, 0, 0.135)),
          p.add(V(-0.06, h, 0.02)),
        );
        t.push(k, k + 1, k + 2, k + 3, k + 4, k + 5);
      }
    }
    if (t.length) {
      const crop = Surface(
        "Meadow",
        type === 1 ? [108, 125, 62] : [205, 161, 76],
        2,
      );
      const plants = custom("Seed heads", v, t, crop);
      plants.position = origin;
      // Upright shading for the crossed stalks, viewed from either side.
      for (let k = 0; k < plants.data.normals.length; k += 3) {
        plants.data.normals[k] = 0;
        plants.data.normals[k + 1] = 1;
        plants.data.normals[k + 2] = 0;
      }
    }
  }
  field(
    [
      [-67, -2.4],
      [-42, -5.3],
      [-44.5, -17.4],
      [-69, -13.4],
    ],
    2,
  );
  field(
    [
      [-38.5, -6],
      [-10, -9],
      [-11, -11],
      [-41, -13],
    ],
    0,
  );
  field(
    [
      [-42, -23],
      [-10, -20],
      [-14, -34],
      [-49, -33],
    ],
    2,
  );
  field(
    [
      [-69, -16],
      [-46, -20],
      [-53, -34],
      [-71, -31],
    ],
    1,
  );
  field(
    [
      [7, -8],
      [15, -6],
      [17, -25],
      [4, -31],
    ],
    1, true, // replaced by interactive eastern vegetable gardens
  );
  hut(-14, -1, 4.22, 6.3, false, straw);
  hut(-30, -15.3, 6.4, 6, true, roof);
  for (let i = 0; i < 4; i++) {
    const x = -32 + i * 1.33;
    box("Straw bale", x, 0.58, -13.6, 1.26, 1.14, 1.55, straw, true);
    for (const d of [-0.35, 0.35])
      box("Bale tie", x + d, 0.58, -13.6, 0.04, 1.18, 1.57, leather);
  }
  for (let i = 0; i < 7; i++) {
    const x = -25 + r() * 13,
      z = -22 - r() * 8;
    Form(
      null,
      "Hayrick",
      straw,
      [0, 1.34, 1.34],
      [1.6, 1.22, 1.22],
      [2.71, 0.17, 0.17],
    ).position = V(x, 0, z);
    box("Hay pole", x, 1.47, z, 0.13, 3.04, 0.13, wood, true);
  }
  function fence(x, z, n) {
    for (let i = 0; i <= n; i++) {
      box("Fence post", x + 2 * i, 0.5, z, 0.16, 1.17, 0.16, wood, true);
      if (i < n)
        for (const y of [0.42, 0.89])
          box("Rail", x + 2 * i + 1, y, z, 2.01, 0.126, 0.1, timber, true);
    }
  }
  fence(-69, -1.4, 12);
  fence(6, -6, 5);
  fence(-40, -36, 12);
  for (const [x, z] of [
    [-43, -4],
    [-19, -2],
    [-6, -12],
    [2, -24],
    [4, -34],
    [-48, -17],
    [-61, -36],
    [-71, -9],
    [-23, -33],
  ])
    tree(x, z, 4.8 + r() * 2);
  seat(-18, -7.25, 180);
  // Boatyard on the east bank. The jetty is outside the four-metre navigation strip.
  hut(51.6, 21.5, 6.1, 7.1, true, slate);
  hut(58, 18.7, 5.2, 6.6, false);
  ribbon(
    "Jetty apron",
    [
      [44.2, 19],
      [48, 18],
      [51.6, 16],
      [58, 14.45],
    ],
    1.86,
    loam,
    0.006,
  );
  for (let i = 0; i < 31; i++)
    box("Jetty boards", 35.25 + i * 0.3, -0.068, 19, 0.292, 0.136, 2.34, wood);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = 35.34 + 2.07 * i;
      box(
        "Jetty piles",
        x,
        -1.91,
        19 + s * 1.09,
        0.23,
        4.61,
        0.24,
        timber,
        true,
      );
      box("Pile band", x, 0.28, 19 + s * 1.09, 0.24, 0.08, 0.25, iron);
    }
    box("Stringer", 39.75, -0.22, 19 + s * 0.89, 9.32, 0.23, 0.19, timber);
  }
  // A clinker-built hull on stocks, open above, with curved timbers and thwarts.
  for (const z of [20.14, 22.87])
    box("Boat cradle", 51.6, 0.26, z, 2.47, 0.53, 0.33, timber, true);
  box("Keel", 51.6, 0.58, 21.5, 0.23, 0.28, 5.72, wood, true);
  for (let i = 0; i <= 16; i++) {
    const point = (k, s, f) => {
      const u = (k - 8) / 8,
        beam = 0.12 + 0.93 * (1 - u * u);
      return V(
        51.6 + s * beam * (0.11 + 0.89 * f),
        0.64 + 0.77 * f * f + 0.37 * u * u,
        21.5 + 2.85 * u,
      );
    };
    for (const s of [-1, 1]) {
      if (i % 2 === 0)
        for (let k = 0; k < 4; k++)
          Beam(
            "Rib",
            point(i, s, k / 4),
            point(i, s, (k + 1) / 4),
            0.09,
            timber,
          );
      if (i < 16)
        for (let k = 0; k < 5; k++)
          Beam(
            "Strake",
            point(i, s, k / 4),
            point(i + 1, s, k / 4),
            k === 4 ? 0.119 : 0.169,
            k % 2 ? timber : wood,
          );
    }
    if (i === 5 || i === 11)
      box("Thwart", 51.6, 1.17, point(i, 1, 1).z, 1.56, 0.09, 0.31, wood);
  }
  for (let i = 0; i < 5; i++)
    box(
      "Seasoned boards",
      47.6,
      i * 0.13 + 0.08,
      23,
      0.47,
      0.115,
      4.47,
      wood,
      true,
    );
  barrel(54.2, 16.5);
  barrel(55.25, 16.2);
  seat(42.7, 21.8, 270);
  // Lighter patch at the fork and a clearing around the forester's house.
  hut(56, 77, 5.2, 6.5, false, slate);
  for (let i = 0; i < 10; i++) {
    const k = i < 4 ? 0 : i < 7 ? 1 : i < 9 ? 2 : 3;
    const a = Form(
      null,
      "Firewood",
      wood,
      [0, 0.184, 0.184],
      [2.72, 0.184, 0.184],
    );
    a.position = V(
      59.17,
      0.2 + k * 0.32,
      75.8 + (i - [0, 4, 7, 9][k]) * 0.4 + k * 0.2,
    );
    a.rotation = rot(0, 0, -90);
  }
  box("Log rack", 60.5, 0.36, 76.4, 2.6, 0.65, 1.15, timber, true);
  seat(60.1, 60.7, 270);
  for (let i = 0; i < 295; i++) {
    const x = 41 + r() * 42,
      z = 39 + r() * 51;
    if (
      nearRoad(x, z, 2.9) ||
      Math.hypot(x - 56, z - 77) < 8.3 ||
      Math.hypot(x - 62, z - 60) < 6.3 ||
      Math.hypot(x - 47, z - 45) < 5
    )
      continue;
    const h = 5 + r() * 8;
    if (i % 4 === 0) tree(x, z, h * 0.76, false, true);
    else {
      box("Spruce bole", x, h * 0.23, z, 0.32, h * 0.51, 0.32, timber, true);
      const w = 1.1 + r() * 1.35;
      const style=woodlandStyle(x,z,true);
      const [base,high]=crownBand("spruce");
      forestCrown("Woodland spruce","spruce",V(x,h*base,z),w*style.width,h*high*style.height,w*style.width*.92,style.material,style.angle);
    }
    if (i % 2 === 0)
      Oval(
        "Juniper",
        null,
        V(x + 0.51, 0.33, z),
        V(1 + r(), 0.7 + r() * 0.5, 1.45),
        i % 6 ? sage : stone,
      );
  }
  // The far margins of the fields end in hedges and small copses.
  for (let i = 0; i < 90; i++) {
    const x = -72 + r() * 0.9,
      z = -35 + i * 1.08;
    Oval(
      "Juniper",
      null,
      V(x, H(x, z) + 0.55, z),
      V(2.3, 1.5 + r(), 2.25),
      i % 4 ? sage : spruce,
    );
    if (i % 8 === 0) tree(x - 1, z, 5 + r() * 3);
  }
  for (let i = 0; i < 64; i++) {
    const x = -73 + i * 1.43,
      z = -38.5 + r();
    if (Math.abs(x + 7) < 2.5) continue;
    Oval(
      "Juniper",
      null,
      V(x, 0.45, z),
      V(2.55, 1.21 + r() * 0.72, 2.1),
      i % 3 ? sage : spruce,
    );
  }
  for (let i = 0; i < 53; i++) {
    const x = -70 + r() * 39,
      z = 5 + r() * 89;
    if (nearRoad(x, z, 2.95) || (z > 24 && z < 68) || z < 10) continue;
    tree(x, z, 4 + r() * 5);
  }
  for (const [x, z, yaw] of [
    [42, 35, 90],
    [53, 71, 0],
  ]) {
    if (nearRoad(x, z, 0.78)) continue;
    const y = H(x, z);
    box("Way lamp", x, y + 0.9, z, 0.14, 2.04, 0.14, timber, true);
    box("Glazed lamp", x, y + 2.02, z, 0.29, 0.41, 0.29, amber);
    box("Lamp hood", x, y + 2.28, z, 0.42, 0.09, 0.42, iron).rotation = rot(
      0,
      yaw,
      0,
    );
  }
  for(const [i,x,z] of [[15,-14,-4.15],[16,-32,109],[17,58,15.4],[18,56,73.75]])door(null,x,H(x,z),z,0,i);
  // The outer lanes begin at existing paths. Keep the old random stream intact.
  const clay=Surface("Fired clay",[157,77,47],2),chalk=Surface("Limestone",[157,151,130],2);
  // The two forest entries are drawn as continuous routes by Longwood.
  for(const [name,path] of Object.entries(outerPaths)) if(name!=="wood"&&name!=="highwood")ribbon(name,path,name==="ridge"?1.65:2.32,loam,.016);
  const cottage=(id,x,z,w=5,d=6,cover=slate)=>{
    const property=PROPERTIES.find(p=>p.existing===id);
    hut(x,z,w,d,false,cover,property);
    door(property?.id||id,x,H(x,z),z-d/2,0);
  };
  // The ridge shelter looks south over a line of weathered outcrops.
  hut(-118,181,5,4,true,straw);
  seat(-117,179.8,180);
  seat(-96,154,135);
  for(let i=0;i<54;i++){
    const x=-154+r()*107,z=193+9*Math.sin(x*.09)+r()*14;
    const h=.4+r()*2.8;
    Oval("Limestone outcrop",null,V(x,H(x,z)+h*.2,z),V(h*2,h,h*1.3),i%4?stone:chalk);
  }
  for(const [x,z] of [[-77,153],[-105,174],[-139,132],[-103,73],[-94,20]]){
    for(let i=0;i<15;i++){
      const a=x+i*.76,b=z+Math.sin(i*.3);
      box("Dry stone wall",a,H(a,b)+.25,b,.81,.48+r()*.24,.45,stone,true);
    }
  }
  // Potters' yard, with a kiln, throwing wheel, drying racks and a clay pit.
  cottage("pottery",-119,29,6,6,roof);
  hut(-109,31,6,5,true,straw);
  hut(-127,22,4.6,5,true,slate);
  Form(null,"Bottle kiln",clay,[0,1.65,1.65],[1.5,1.52,1.52],[2.7,.65,.65],[4,.44,.44],[4.14,.55,.55]).position=V(-113,0,20);
  box("Kiln core",-113,1,20,2.2,2,2.2,clay,true);
  box("Fire mouth",-113,.58,18.51,.83,.95,.16,iron);
  box("Coals",-113,.32,18.4,.68,.24,.08,amber);
  for(const [x,z] of [[-109,31],[-127,23],[-117,20]]){
    for(const y of [.68,1.36]){
      box("Drying board",x,y,z,3.55,.095,.68,wood,true);
      for(let i=0;i<7;i++){
        const h=.31+.26*r();
        Form(null,"Earthenware",i%3?clay:grain,[0,.12,.12],[h*.44,.21,.21],[h*.87,.098,.098],[h,.13,.13],[h,.084,.084],[h*.8,.07,.07]).position=V(x-1.48+i*.49,y+.05,z);
      }
    }
    for(const a of [-1.68,1.68])box("Rack post",x+a,.73,z,.11,1.46,.62,timber);
  }
  for(const y of [.14,.72])Form(null,"Potter wheel",wood,[0,.47,.47],[.08,.47,.47]).position=V(-111,y,26);
  box("Spindle",-111,.4,26,.13,.79,.13,iron,true);
  seat(-112,26,90);
  for(let i=0;i<4;i++) Oval("Clay cutting",null,V(-123+i*1.3,-.18,10+i),V(11-i,.64,7-i),i%2?soil:clay);
  // A sheltered tarn with a jetty, rushes and a quiet seat.
  const pool=Surface("Tarn",[50,86,91],-1); pool.River=true;
  const rows=[];
  for(let j=0;j<=72;j++){
    const a=-j*Math.PI/36;
    rows.push([0,.5,1].map(k=>V(113+22*k*Math.sin(a),.006,149+16*k*Math.cos(a))));
  }
  const lake=sheet("Tarn",pool,rows,V(113,0,149));
  lake.data.uvs=rows.flatMap(()=>[.5,0,.75,0,1,0]);
  const gravelRng=new Random(1681);
  for(let i=0;i<44;i++){
    const a=gravelRng.NextDouble()*Math.PI*2,k=.69+.29*gravelRng.NextDouble();
    const x=113+22*k*Math.sin(a),z=149+16*k*Math.cos(a);
    if(Math.abs(x-113)<1.5&&z<139.2)continue;
    const y=H(x,z)+.07;
    Oval("Tarn gravel",null,V(x,y,z),V(.25+gravelRng.NextDouble()*.6,.18,.3+gravelRng.NextDouble()*.45),stone);
  }
  for(let i=0;i<130;i++){
    const a=r()*Math.PI*2,x=113+22.2*Math.sin(a),z=149+16.2*Math.cos(a);
    if(z<140 && Math.abs(x-113)<3)continue;
    if(i%3)Oval("Shore rock",null,V(x,.02,z),V(.2+r(),.14+r()*.46,.36+r()),stone);
    else for(let j=0;j<6;j++)box("Rush",x+r()*.51,.23,z+r()*.43,.044,.43+r()*.5,.045,sage);
  }
  for(let i=0;i<26;i++)box("Tarn jetty",113,.036,131+i*.32,2.2,.12,.307,wood);
  for(const x of [112,114])for(const z of [133,136,139])box("Pile",x,.17,z,.13,.64,.13,timber);
  seat(110,131,0);
  // The ferry hamlet. Leave the middle of the navigable channel clear.
  cottage("ferry",57,-104,6,6,roof);
  cottage("lodge",68,-111,5,6,straw);
  hut(51,-116,5,5,true,slate);
  hut(17,-105,4,4,true,straw);
  for(const x of [17,50])seat(x,-108,x===17?90:270);
  for(const s of [-1,1]){
    for(let j=0;j<20;j++)box("Landing",36.25+s*(5.6+j*.31),-.02,-110,.3,.15,2.25,wood);
    for(const a of [5.7,8.7,11.3])for(const b of [-1,1])box("Mooring post",36.25+s*a,.01,-110+b,.19,1.25,.19,timber);
  }
  for(const s of [-1,1]){
    const x=36.25+s*7.5;
    box("Bell post",x,.89,-109.12,.14,1.78,.14,wood);
    box("Ferry bell",x,1.4,-109.34,.36,.41,.35,grain).action={ferry:s};
    box("Ferry board",x,.99,-109.26,.72,.38,.09,wood).action={ferry:s};
  }
  for(const [x,z] of [[54,-112],[55,-112],[49,-115],[19,-106],[-127,21]])barrel(x,z);
  for(let j=0;j<13;j++)for(const s of [-1,1]){
    const x=s<0?-54+j*1.8:82+j*1.75;
    box("Fallow furrow",x,-.04,-71+Math.sin(j*.3),1.56,.09,19+j*.3,j%3?straw:soil);
  }
  for(let i=0;i<940;i++){
    const east=i<570;
    const x=east?72+r()*99:-165+r()*88,z=east?30+r()*193:-42+r()*230;
    if((east && x<84 && z<94)||(!east && (z>148 || Math.hypot(x+117,z-22)<23)) ||
       (east && Math.hypot((x-113)/26,(z-149)/20)<1.04) || nearOuter(x,z,3.4))continue;
    const y=H(x,z),h=4+r()*9,w=1.6+r()*1.5;
    box("Coppice trunk",x,y+h*.23,z,.31,h*.52,.31,timber,true).treeLabel=i%3?"Silver fir":"Beech";
    const style=woodlandStyle(x,z,!!(i%3));
    const kind=i%3?"fir":"beech",[base,high]=crownBand(kind);
    forestCrown(i%3?"Silver fir":"Beech",kind,V(x,y+h*base,z),
      w*style.width,h*high*style.height,w*style.width*.89,style.material,style.angle);
  }
  // Jittered stands. The broad gaps between them are meadows and sight lines.
  const glades=[[94,69,8],[134,95,10],[120,193,12],[79,157,7],[-102,97,8],
    [-140,58,11],[-75,117,7],[-83,-66,11],[124,-39,13],[66,-56,8]];
  const moss=Surface("Shaded leaves",[57,77,58],2),fern=Surface("Shaded leaves",[83,107,60],2);
  for(let a=-167;a<=169;a+=3.8)for(let b=-140;b<230;b+=3.8){
    const x=a+(r()-.5)*2.94,z=b+(r()-.5)*2.94;
    const east=x>64 && (z>92 || x>83 || z<35) && !(z< -60 && x<112);
    const west=x< -68 && z<143 && Math.hypot(x+119,z-22)>25;
    const south=z< -44 && ((x<8 && (x< -58 || z< -87)) || (x>58 && z> -63));
    const riverside=(x>47 && x<65 && z>96 && z<125 || x>54 && x<78 && z>37 && z<93 && Math.hypot(x-56,z-77)>9 && Math.hypot(x-62,z-60)>7 || x< -42 && x> -69 && z>82 && z<138);
    const north=z>166 && (x< -28 && x> -74 || x>48);
    if(!(east||west||south||north||riverside)||Math.hypot((x-113)/25,(z-149)/19)<1.01 ||
       glades.some(([u,v,w])=>Math.hypot(x-u,z-v)<w) ||
       nearOuter(x,z,2.68)||nearRoad(x,z,2.55))continue;
    const patch=Math.sin(.12*x+.061*z)+Math.cos(.079*z-.03*x)+.6*Math.sin(.21*z);
    if(r()>(east||west?.75:.61)+patch*.16)continue;
    const y=H(x,z),h=5.2+6.8*r(),w=1.8+r()*1.39,pointed=r()<.57;
    const trunk=box("Forest trunk",x,y+h*.23-.22,z,.21+h*.012,h*.52+.48,.25,timber,true);
    trunk.broadleaf=!pointed;
    trunk.treeLabel=pointed?"Conifer":"Broadleaf tree";
    r(); // keep the original palette roll in the world RNG
    const ratio=.78+r()*.39,angle=r()*6;
    const style=woodlandStyle(x,z,pointed);
    const [base,high]=crownBand(style.kind);
    const crown=forestCrown("Forest crown",style.kind,V(x,y+h*base,z),
      w*style.width,h*high*style.height,w*style.width*ratio,
      style.material,angle);
    crown.grove=trunk.grove=true;
    if(r()<.31){
      const sw=.59+r(),sh=.74+r();
      const shrub=style.open||style.kind==="beech"||style.kind==="birch"?
        woodlandFern(V(x+.48,y+.02,z+.43),V(sw*.61,sh*.53,.72),fern,angle):
        forestCrown("Underwood","hazel",V(x+.48,y-.12,z+.43),sw*1.03,sh*.94,.82,moss,angle);
      shrub.grove=true;
    }
  }
}
