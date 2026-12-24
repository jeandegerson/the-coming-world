export const campLights=Array.from({length:4},()=>new BABYLON.Vector4(0,0,0,0));
export const campLight=campLights[0];
const B = BABYLON,
  { Vector3: Vec, Quaternion: Q, VertexData: D } = B;
export const V = (...v) => new Vec(...v),
  degree = Math.PI / 180,
  rot = (x, y, z) => V(x * degree, y * degree, z * degree);
export class Random {
  constructor(n) {
    this.n = n;
  }
  NextDouble() {
    return (this.n = (1664525 * this.n + 1013904223) >>> 0) / 4294967296;
  }
}
const rng = new Random(27),
  rand = () => rng.NextDouble(),
  table = Float32Array.from({ length: 65536 }, rand),
  hash = (x, y) => table[(x & 255) + ((y & 255) << 8)],
  smooth = (x) => x * x * (3 - 2 * x),
  mix = (a, b, x) => a + (b - a) * x;
export function noise(x, y) {
  let i = Math.floor(x),
    j = Math.floor(y),
    u = smooth(x - i),
    v = smooth(y - j);
  return mix(
    mix(hash(i, j), hash(i + 1, j), u),
    mix(hash(i, j + 1), hash(i + 1, j + 1), u),
    v,
  );
}
export function Surface(label, color, pattern) {
  return {
    label,
    color: color.slice(0, 3).map((c) => c / 255),
    layer: ["Fir needles", "Shaded leaves", "Pine needles", "Sage", "Pear leaves", "Meadow"].includes(label)
      ? 6
      : pattern < 0
        ? 0
        : label === "Cobbles"
          ? 1
          : pattern === 0
            ? 2
            : pattern === 1
              ? 3
              : label === "Earth"
                ? 4
                : 5,
  };
}
// The low-frequency earth/leaf grain lives in alpha. Equalise its opposite
// edges once, before uploading the atlas; repeated UVs then have no visible
// straight join. Leave the masonry and wood channels exactly as painted.
export function seamlessGroundGrain(pixels,size=256,band=28){
  const alpha=new Uint8Array(size*size);
  for(let i=0;i<alpha.length;i++)alpha[i]=pixels[i*4+3];
  const fade=d=>.5*(1-smooth(Math.min(1,d/band)));
  const horizontal=new Uint8Array(alpha.length);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x,d=Math.min(x,size-1-x),w=fade(d);
    horizontal[i]=Math.round(alpha[i]*(1-w)+alpha[y*size+size-1-x]*w);
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x,d=Math.min(y,size-1-y),w=fade(d);
    pixels[4*i+3]=Math.round(horizontal[i]*(1-w)+horizontal[(size-1-y)*size+x]*w);
  }
  return pixels;
}
function textures(scene) {
  // packed monochrome grain fields, sampled by surface class
  let pixels = new Uint8Array(256 * 256 * 4);
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      let n = noise(7 + x * 0.079, 3 + y * 0.085),
        patch = noise(x * 0.024 + 2, y * 0.024 + 6) - 0.5,
        base = 0.78 + n * 0.32 + rand() * 0.12 + patch * 0.36;
      function stone(road) {
        let v = (y + 4 * (n - 0.5) + patch * 5) / (road ? 13 : 25),
          row = Math.floor(v),
          width = 256 / ((road ? 11 : 6) + ((row + 16) % 3)),
          u = (x + 5 * patch + 3 * n) / width + row * 0.47;
        let edge = (t) => Math.abs(t - Math.floor(t) - 0.5) * 2,
          dx = edge(u),
          dy = edge(v),
          e = Math.max(dx, dy) + 0.19 * dx * dy;
        return (
          base *
          (0.73 + 0.51 * noise(32 + Math.floor(u) * 0.71, 31 + row * 0.77)) *
          mix(1.04, 0.76, smooth(Math.min(1, Math.max(0, (e - 0.8) * 4))))
        );
      }
      pixels.set(
        [
          stone(true),
          stone(false),
          base * (0.74 + noise(x * 0.56, y * 0.045) * 0.4),
          base + patch * 0.52,
        ].map((x) => Math.max(0, Math.min(255, x * 156))),
        4 * (x + y * 256),
      );
    }
  seamlessGroundGrain(pixels);
  let tex = B.RawTexture.CreateRGBATexture(
    pixels,
    256,
    256,
    scene,
    true,
    false,
    B.Texture.TRILINEAR_SAMPLINGMODE,
  );
  tex.wrapU = tex.wrapV = B.Texture.WRAP_ADDRESSMODE;
  tex.anisotropicFilteringLevel = 4;
  return tex;
}
let scene,
  mat, solidPass, glass, waterPass,
  pending = [];
export const solids = [],
  targets = [];
const cube = D.CreateBox({ size: 1 }),
  shrub = D.CreateIcoSphere({ radius: 0.5, subdivisions: 1, flat: true }),
  sphere = D.CreateSphere({ segments: 4, diameter: 1 }),
  one = V(1, 1, 1);
export function Joint(parent, name, position) {
  let o = new B.TransformNode(name, scene);
  o.parent = parent;
  o.position = position;
  return o;
}
export function geometry(data, name, position, scaling, m, solid, parent) {
  let o = { data, name, position, scaling, m, solid, parent, rotation: V() };
  pending.push(o);
  return o;
}
export const rainWindows=[];
export function Block(name, p, s, m, solid = false, parent = null) {
  if(!parent && /^(Window recess|Chapter house window|Cottage window|Window reveal|Dark lancet)$/.test(name))
    rainWindows.push(p.clone());
  return geometry(cube, name, p, s, m, solid, parent);
}
export function Oval(name, parent, p, s, m) {
  return geometry(
    name === "Juniper" ? shrub : sphere,
    name,
    p,
    s,
    m,
    false,
    parent,
  );
}
export function Beam(name, a, b, t, m) {
  let d = b.subtract(a),
    o = Block(name, a.add(b).scale(0.5), V(t, d.length(), t), m);
  o.rotation = Q.FromUnitVectorsToRef(
    Vec.Up(),
    d.normalize(),
    new Q(),
  ).toEulerAngles();
  return o;
}
const pyramidShape=D.CreateCylinder({diameterTop:0,diameterBottom:Math.SQRT2,height:1,tessellation:4});
export function Pyramid(name, x, y, z, w, h, m) {
  let o = geometry(
    pyramidShape,
    name,
    V(x, y + h / 2, z),
    V(w,h,w),
    m,
  );
  o.rotation.y = Math.PI / 4;
  return o;
}
export function custom(name, verts, indices, m) {
  let positions = verts.flatMap((v) => v.asArray()),
    normals = [];
  D.ComputeNormals(positions, indices, normals);
  return geometry({ positions, indices, normals }, name, V(), one, m);
}
// A small reusable library of faceted crowns. Each profile has its own
// silhouette (rather than recolouring the same cone). The existing tree
// anchor, trunk collision and harvest ID are untouched.
const crownRings={
  spruce:[[0,.90],[.17,1],[.31,.55],[.27,.83],[.50,.42],[.45,.62],[.73,.25],[.67,.40],[1,.015]],
  fir:[[0,.88],[.12,1],[.36,.47],[.30,.67],[.60,.30],[.53,.44],[.80,.14],[1,.015]],
  pine:[[0,.22],[.19,.73],[.37,1],[.67,.91],[.87,.68],[1,.21]],
  oak:[[0,.32],[.20,.76],[.43,1],[.69,.96],[.91,.63],[1,.20]],
  beech:[[0,.27],[.18,.54],[.41,.88],[.72,1],[.91,.65],[1,.12]],
  birch:[[0,.16],[.23,.51],[.43,.75],[.66,.84],[.87,.56],[1,.08]],
  willow:[[0,.72],[.23,1],[.55,.89],[.80,.54],[1,.12]],
  chestnut:[[0,.36],[.22,.79],[.52,1],[.77,.80],[.94,.49],[1,.16]],
  alder:[[0,.20],[.25,.61],[.53,1],[.81,.69],[1,.15]],
  hazel:[[0,.48],[.24,.95],[.55,1],[.82,.68],[1,.12]],
};
const crowns=new Map();
export function crownData(kind){
  if(crowns.has(kind))return crowns.get(kind);
  const rings=crownRings[kind]||crownRings.oak,positions=[],indices=[],normals=[],uvs=[];
  const needle=kind==="spruce"||kind==="fir",sides=7;
  for(const [row,[h,r]] of rings.entries())for(let j=0;j<sides;j++){
    const a=j*Math.PI*2/sides+row*.11;
    // Uneven radial growth, a gently displaced crown and tilted top.
    const scallop=1+(needle?.085:.15)*Math.sin(a*3+row*.96)+.045*Math.cos(a*5-row);
    const x=Math.cos(a)*r*scallop+(needle?.035:.13)*Math.sin(h*4.1+1)*h;
    const z=Math.sin(a)*r*scallop+(needle?.022:.10)*Math.cos(h*4.6)*h;
    positions.push(x,h+(row&&row<rings.length-1?.022*Math.sin(a*2+row):0),z);
    uvs.push(j/(sides-1),h);
    if(row){
      const k=row*sides+j,n=row*sides+(j+1)%sides;
      indices.push(k-sides,k,n,n,n-sides,k-sides);
    }
  }
  for(let i=1;i<sides-1;i++){
    indices.push(0,i,i+1);
    const t=(rings.length-1)*sides;indices.push(t,t+i+1,t+i);
  }
  D.ComputeNormals(positions,indices,normals);
  const data={positions,indices,normals,uvs};
  crowns.set(kind,data);return data;
}
export function forestCrown(name,kind,p,w,h,d,m,angle=0){
  const o=geometry(crownData(kind),name,p,V(w,h,d),m);
  o.rotation.y=angle;
  return o;
}
// Fern rosettes use a handful of folded blades rather than spherical bushes.
let fernShape;
export function woodlandFern(p,s,m,angle){
  if(!fernShape){
    const positions=[],indices=[],normals=[],uvs=[];
    for(let i=0;i<5;i++){
      const a=i*2.399,dx=Math.cos(a),dz=Math.sin(a),sx=-dz,sz=dx;
      const k=positions.length/3;
      for(const [dist,height,width] of [[.02,0,.025],[.31,.58,.13],[.65,.70,.10],[.95,.42,.003]]){
        positions.push(dx*dist-sx*width,height,dz*dist-sz*width,dx*dist+sx*width,height,dz*dist+sz*width);
        uvs.push(0,dist,1,dist);
      }
      for(let j=0;j<3;j++)indices.push(k+j*2,k+j*2+2,k+j*2+1,k+j*2+1,k+j*2+2,k+j*2+3);
    }
    D.ComputeNormals(positions,indices,normals);
    fernShape={positions,indices,normals,uvs};
  }
  const o=geometry(fernShape,"Underwood",p,s,m);
  o.rotation.y=angle;return o;
}
// Slow-changing local habitat fields yield recognisable stands: dense dark
// conifer groves, lighter open pine woods and taller deciduous copses. A
// separate fine-grained field prevents clones inside a stand. No generator
// RNG is consumed here, so world layout and pickups remain byte-for-byte stable.
const leafTones=[[58,78,51],[75,93,54],[91,105,68],[94,91,51],[48,76,53],[108,113,73]].map(c=>Surface("Shaded leaves",c,2));
const needleTones=[[35,60,54],[42,67,61],[57,78,58],[78,88,53]].map(c=>Surface("Fir needles",c,2));
export function crownBand(kind){
  // Scots pines show a long bare bole and broad elevated umbrella;
  // spruce and fir retain the characteristic tiered evergreen silhouette.
  return kind==="pine"?[.42,.57]:kind==="fir"?[.30,.72]:kind==="spruce"?[.27,.76]:[.34,.67];
}
export function woodlandStyle(x,z,needle){
  const stand=noise(x*.028+109,z*.028-73);
  const age=noise(x*.048-91,z*.048+91);
  const grain=noise(x*.47+19,z*.47-15);
  const mix=noise(x*.081,z*.081);
  const kind=needle?(stand<.38?"pine":stand>.64?"fir":"spruce"):(stand<.33?"birch":stand>.69?"oak":mix>.58?"chestnut":"beech");
  const width=(kind==="birch"||kind==="fir" ? .69 : kind==="oak"||kind==="pine" ? 1.12 : .89)*(.78+.46*age)*(.82+.36*grain);
  const height=(.82+.38*age)*(.92+.16*grain);
  const material=needle?needleTones[kind==="pine"?2:kind==="fir"?1:stand>.53?0:3]:
    leafTones[kind==="birch"?5:kind==="oak"?0:kind==="chestnut"?3:stand<.49?2:4];
  return {kind,width,height,material,angle:grain*Math.PI*2,open:stand<.38};
}
export function Form(parent, name, m, ...rings) {
  let positions = [],
    indices = [],
    normals = [],
    uvs = [],
    n = 12;
  for (let [j, [y, w, d, f = 0]] of rings.entries())
    for (let i = 0; i <= n; i++) {
      let a = (i * 2 * Math.PI) / n,
        k = positions.length / 3;
      positions.push(Math.sin(a) * w, y, f + Math.cos(a) * d);
      uvs.push(i / n, y * 2);
      if (j && i < n) indices.push(k - n - 1, k - n, k, k, k - n, k + 1);
    }
  let top = positions.length / 3 - n - 1;
  for (let i = 1; i < n - 1; i++)
    indices.push(0, i + 1, i, top, top + i, top + i + 1);
  D.ComputeNormals(positions, indices, normals);
  return geometry(
    { positions, indices, normals, uvs },
    name,
    V(),
    one,
    m,
    false,
    parent,
  );
}
// Static geometry batches by street block, articulated parts by joint.
// Collect real light sources as the static geometry is baked. A hearth's coals
// share one pool. Strength controls both reach and brightness.
// Index actual roof projections once, including open galleries and market stalls.
const roofs=new Map();
const roofKey=(x,z)=>Math.floor(x/5)*65536+Math.floor(z/5);
function addRoof(name,p,s,rotation){
  if(!/roof|ceiling|Gallery eaves|Range slate|Mill shingles|Striped awning|Covered walk|Church passage lintel/i.test(name))return;
  const half=(a,r)=>(a*Math.abs(Math.cos(r))+s.y*Math.abs(Math.sin(r)))/2+.045;
  const w=half(s.x,rotation.z),d=half(s.z,rotation.x);
  const roof={x:p.x,z:p.z,w,d,top:p.y+s.y/2+Math.abs(Math.sin(rotation.z))*s.x/2+Math.abs(Math.sin(rotation.x))*s.z/2};
  for(let i=Math.floor((p.x-w)/5);i<=Math.floor((p.x+w)/5);i++)
    for(let j=Math.floor((p.z-d)/5);j<=Math.floor((p.z+d)/5);j++){
      const k=i*65536+j;
      if(!roofs.has(k))roofs.set(k,[]);
      roofs.get(k).push(roof);
    }
}
export function sheltered(x,y,z){
  const cell=roofs.get(roofKey(x,z));
  if(cell)for(const r of cell)
    if(y<r.top && Math.abs(x-r.x)<=r.w && Math.abs(z-r.z)<=r.d)return true;
  return false;
}
// One depth-tested line batch. Wrap around the view in world space so that
// walking or turning never drags the rain across the landscape.
function drizzle(scene){
  const random=new Random(784),rand=()=>random.NextDouble();
  const drops=Array.from({length:560},()=>[rand()*18,rand()*10,rand()*18,3+rand()*1.6,.056+rand()*.068]);
  const mesh=B.MeshBuilder.CreateLineSystem("Fine rain",{
    lines:drops.map(()=>[V(),V()]),updatable:true,useVertexAlpha:true
  },scene);
  mesh.isPickable=false;
  mesh.alwaysSelectAsActiveMesh=true;
  mesh.color=new B.Color3(.69,.74,.82);
  mesh.alpha=.135;
  const data=new Float32Array(drops.length*6);
  const wrap=(a,c,n)=>a+n*Math.round((c-a)/n);
  let lastRain=-1;
  return (time,pos,eye)=>{
    const dry=sheltered(pos.x,pos.y+.5,pos.z)||sheltered(eye.x,eye.y,eye.z);
    if(mesh.isEnabled()===dry)mesh.setEnabled(!dry);
    if(dry){lastRain=-1;return;}
    if(time>=lastRain && time-lastRain<.031)return;
    lastRain=time;
    let i=0;
    for(const drop of drops){
      const x=wrap(drop[0],eye.x,18),z=wrap(drop[2],eye.z,18);
      const y=wrap(drop[1]-time*drop[3],eye.y,10);
      const skip=sheltered(x,y,z)||(x-eye.x)**2+(z-eye.z)**2<.85;
      data[i++]=x;data[i++]=y;data[i++]=z;
      data[i++]=x;data[i++]=skip?y:y+drop[4];data[i++]=z;
    }
    mesh.updateVerticesData("position",data,false);
  };
}
const lamps=[],forestCells=new Set();
export function acousticSources(pos){
  let heat=0;
  for(const l of lamps)if(l.name==="Embers" || l.name==="Coals")
    heat=Math.max(heat,1-Vec.Distance(pos,l.p)/5);
  return {heat,trees:forestCells.has(roofKey(pos.x,pos.z))};
}
function registerLamp(name,p){
  const power={Flame:.78,Embers:1.65,Coals:1.55,Torch:1.55,Sconce:1.15,
    "Lantern glass":1.28,"Glazed lamp":1.28,"Amber glass":.91,"Mill work lamp":.57,"Organ candle flame":.47,Lamp:1.1,Pendant:1.2}[name];
  if(!power)return;
  const group=lamps.find(l=>l.name===name && Vec.DistanceSquared(l.p,p)<(name==="Embers"?4:.12));
  if(group){
    group.p.addInPlace(p.subtract(group.p).scale(1/++group.n));
    return;
  }
  lamps.push({name,p:p.clone(),n:1,power});
}
// One RGBA light map. Channels represent four heights above the local ground.
// Border texels stay black so distant terrain samples darkness when clamped.
let lightMap,westMap;
function westPixels(){
 const pixels=new Uint8Array(1024*1024*4);
 for(const {p,power} of lamps){
  if(p.x>=-180){
    if(p.z<224||p.x<64)continue;
    const u=p.x-.5,v=p.z-.5;
    for(let j=Math.floor(v)-6;j<=v+6;j++)for(let i=Math.floor(u)-6;i<=u+6;i++){
     const k=(j*1024+i)*4+2,e=power*2**(-.36*((i-u)**2+(j-v)**2)/power);
     pixels[k]=Math.round(255-(255-pixels[k])*Math.exp(-.76*e));
     pixels[k+1]=Math.round(p.y);
    }
    continue;
  }
  const u=(-p.x-165)*.75-.5,v=p.z+432-.5;
  for(let j=Math.floor(v)-6;j<v+6;j++)for(let i=Math.floor(u)-5;i<u+5;i++){
    if(i<1||i>=1023||j<1||j>=1023)continue;
    const d=((i-u)/.75)**2+(j-v)**2,k=(j*1024+i)*4;
    const energy=power*2**(-.33*d/power);
    pixels[k]=Math.round(255-(255-pixels[k])*Math.exp(-.82*energy));
    pixels[k+1]=Math.round((p.y+8)*2);
  }
 }
 return pixels;
}
export function lightPixels(){
  const pixels=new Uint8Array(512*512*4);
  for(const {p,power} of lamps){
    const u=(p.x+160)*1.6-.5,v=(p.z+128)*1.6-.5;
    const base=p.y>12?15:p.z>102&&p.x<0?2.1:0;
    for(let j=Math.floor(v)-10;j<=v+10;j++)for(let i=Math.floor(u)-10;i<=u+10;i++){
      if(i<1||i>510||j<1||j>510)continue;
      const r=((i-u)**2+(j-v)**2)/2.56;
      for(let k=0;k<4;k++){
        const d2=r+(base+k*1.5-p.y)**2;
        const energy=power*2**(-.47*d2/power);
        const n=(j*512+i)*4+k;
        pixels[n]=Math.round(255-(255-pixels[n])*Math.exp(-.82*energy));
      }
    }
  }
  return pixels;
}
// Tie each building's scenery to its own footprint, including doors and trim.
// The returned callback closes the range before the next building is built.
export function building(...rects){
  const start=pending.length;
  const options=Array.isArray(rects.at(-1))?{}:rects.pop()||{};
  // Mark architectural pieces for complete rather than partial transparency.
  const owner={rects,rooms:options.rooms||null,label:options.label||null,parts:new Set(),bottom:Infinity,top:-Infinity,base:Infinity};
  return ()=>{
    for(let i=start;i<pending.length;i++)pending[i].owner??=owner;
    buildings.add(owner);
  };
}

// Village embellishments are authored after their structural buildings.
 // Carry explicit ownership through the same bake rather than leaving wall
 // decorations suspended when their supporting building disappears.
export function ownBuildingPart(part,label,decor=false){
  part.buildingLabel=label;part.wallDecor=decor;return part;
}
const streets=new Map(), fading=new Set(), dirty=new Set(),buildings=new Set();
const cutRect=new B.Vector4(0,0,0,0);
const foreignRects=Array.from({length:3},()=>new B.Vector4(0,0,0,0));
const foreignLevels=V(1e6,1e6,1e6);
let cutLevel=-1;
function occupiedBuilding(pos){
  let selected=null,best=Infinity;
  for(const owner of buildings){
    if(!owner.parts.size||pos.y>=owner.top-.035)continue;
    // The outer footprint is a fallback for door thresholds between the
    // explicit rooms. Smaller individual rooms and corridors win inside.
    for(const rect of owner.rooms?[...owner.rects,...owner.rooms]:owner.rects){
      const [x,z,w,d,upper,base]=rect,dx=Math.abs(pos.x-x),dz=Math.abs(pos.z-z);
      const ground=Number.isFinite(base)?base:owner.base;
      if(dx>w-.045||dz>d-.045||Number.isFinite(ground)&&pos.y<ground-.30)continue;
      const score=w*d+dx/w+dz/d;
      if(score<best){selected={owner,rect,upper:Number.isFinite(upper)?upper:null};best=score;}
    }
  }
  return selected;
}
// Diagnostic snapshot is only constructed when explicitly requested by tests.
export function cutawayDiagnostics(pos){
  const active=occupiedBuilding(pos);
  return {active:active?{label:active.owner.label,rect:active.rect}:null,
    buildings:[...buildings].map(o=>({label:o.label,rects:o.rects,rooms:o.rooms,
      parts:[...o.parts].map(p=>({name:p.name,...partWorld(p),fade:p.fade}))}))};
}
const roofPiece=/roof|shingle|ceiling|ridge|eaves|rafter|truss|gable infill|stepped gable|pitched gable|range crossbeam|^voussoir$|^gable$|vault rib|wall rib|range slate|arcade cornice|slate spire|steeple cross|^chimney$|^flue$|flue mouth|^coping$/i;
const wallPiece=/wall|facade|façade|front|rear|return|enclosure|cloister (pillar|arch stone|ring)|carved capital|pier plinth|arcade (post|cornice)|queen post|forge post|^post$|^prop$|^rail$|wall plate|^back$|^side$|pier|jamb|lintel|plaster|window|lancet|leaded light|lit glass|dark glass|lantern glass|glazed lamp|lead came|transom|iron cap|iron base|lantern iron|mullion|muntin|shutter|quoin|cladding|wattle|^sill$|^sash$|^light$|glazing|^recess$|door|brace|upright|timber plate|tie beam|west range|or(chard)? portal|frontage bracket|^bracket$|^stone repair$|^moss joint$|^gable end$|^gable bay$|buttress|^aisle$|^tie$|^string course$/i;
const furniture=/hanging|shelf|cupboard|dresser|bench|table|seat|bed|chest|sack|rack|chair|altar|book|crock|stone frame|gear|hopper|chute|anvil|sieve/i;
function partWorld(part){
  const {mid,h,parent}=part;
  // Only hinged door parts are parented candidates in the scenery index.
  if(!parent)return {x:mid.x,y:mid.y,z:mid.z,w:h.x,d:h.z,hh:h.y};
  const c=Math.cos(parent.rotation.y),s=Math.sin(parent.rotation.y);
  return {x:parent.position.x+c*mid.x+s*mid.z,y:mid.y+parent.position.y,z:parent.position.z+c*mid.z-s*mid.x,w:Math.abs(c)*h.x+Math.abs(s)*h.z,d:Math.abs(c)*h.z+Math.abs(s)*h.x,hh:h.y};
}
const primaryStair=/^(oak stair|stone step|loft step|winding stair|handrail|worn handrail|oak rail post|stair (string|guard( rail)?|post|rail|brace|curb)|mill stair (post|stringer|handrail))$/i;
const stairPiece=/^(oak stair|stone step|loft step|winding stair|handrail|worn handrail|oak rail post|stair (string|guard( rail)?|post|rail|brace|curb)|gallery (end )?rail|baluster|mill stair (post|stringer|handrail)|mill loft (bottom rail|guardrail|baluster))$/i;
const wallDecor=/^(woven wall hanging|wall hanging|hanging|woven lozenge|border)$/i;
function cameraFaces(active,eye,pos){
  const {owner,rect:occupied}=active;
  const faces=[],seen=new Set();
  const add=(rect,axis,side)=>{
    const [x,z,w,d]=rect,coordinate=axis===0?x+side*w:z+side*d;
    const along=axis===0?z:x,span=axis===0?d:w;
    const a=axis===0?eye.x:eye.z,b=axis===0?pos.x:pos.z;
    // A plane must face the actual camera and lie before the occupant.
    if(side*(a-coordinate)<-.12||side*(b-coordinate)>.045||Math.abs(a-b)<.002)return;
    const u=(coordinate-a)/(b-a);
    if(rect!==occupied){
      if(u<-.04||u>1.04)return;
      const cross=axis===0?eye.z+(pos.z-eye.z)*u:eye.x+(pos.x-eye.x)*u;
      if(Math.abs(cross-along)>span+.35)return;
    }
    const key=[axis,coordinate,along,span].join('/');
    if(!seen.has(key)){faces.push({axis,coordinate,along,span});seen.add(key);}
  };
  // Exterior walls and internal partitions in front of the player, not just
  // the exterior wall of the whole wing. An active room's near side clears
  // along its complete length; adjacent rooms only count if crossed.
  for(const rect of new Set([occupied,...owner.rects,...(owner.rooms||[])]))
    for(const axis of [0,1])for(const side of [-1,1])add(rect,axis,side);
  return faces;
}
function onCameraFacade(part,p,faces,pos){
  if(p.y+p.hh<pos.y+.12||stairPiece.test(part.name))return false;
  // A door leaf, its board seams, iron straps and latch are one object.
  // Keep the entire moving door's trim with the facade at its hinge.
  if(part.parent?.name==="Oak door"){
    const hinge=part.parent.position;
    return faces.some(({axis,coordinate,along,span})=>Math.abs((axis===0?hinge.x:hinge.z)-coordinate)<.66&&Math.abs((axis===0?hinge.z:hinge.x)-along)<span+1.6);
  }
  const decor=part.wallDecor||wallDecor.test(part.name);
  if(!decor&&furniture.test(part.name))return false;
  const structural=wallPiece.test(part.name)||decor||
    part.solid&&p.hh>.38&&Math.min(p.w,p.d)<.36&&Math.max(p.w,p.d)>.40;
  if(!structural)return false;
  for(const {axis,coordinate,along,span} of faces){
    const normal=axis===0?p.x:p.z,other=axis===0?p.z:p.x;
    const depth=axis===0?p.w:p.d,length=axis===0?p.d:p.w;
    // Long wall segments must be parallel to the selected boundary, not a
    // perpendicular partition whose centre happens to be near it.
    if(depth>Math.max(.40,length*2.7))continue;
    if(Math.abs(normal-coordinate)<.66&&Math.abs(other-along)<=span+length+.22)return true;
  }
  return false;
}
function indoorCutaway(pos,eye,tick){
  cutLevel=-1;
  const active=occupiedBuilding(pos);
  if(!active)return;
  const {owner,rect,upper}=active,faces=cameraFaces(active,eye,pos);
  const below=upper!==null&&pos.y<upper-.12;
  if(below){
    const [x,z,w,d]=rect;
    cutLevel=upper-.075;
    cutRect.set(x-w-.34,z-d-.34,x+w+.34,z+d+.34);
  }
  for(const part of owner.parts){
    const p=partWorld(part),low=p.y-p.hh,high=p.y+p.hh;
    if(high<pos.y+.12||primaryStair.test(part.name)||!below&&stairPiece.test(part.name))continue;
    const upperSlab=below&&(low>=upper-.255||
      /loft floor|loft plank|upper landing|upper boards|wool runner|joist|floor beam/i.test(part.name)&&high>=upper-.28);
    const roof=roofPiece.test(part.name)||
      p.y>pos.y+2.05&&p.hh<.22&&p.w>1.25&&p.d>1.25&&!furniture.test(part.name);
    if(!upperSlab&&!roof&&!onCameraFacade(part,p,faces,pos))continue;
    part.seen=tick;part.goal=1;fading.add(part);
  }
  return active;
}
// Select the complete obstructing building group, rather than revealing
// isolated walls. This is modelled on RuneScape's selective roof removal:
// the occupied tile and the finite camera-to-player corridor select groups.
// A volume hit is needed, so a building behind the player or below a high
// camera never disappears. Actual ground surfaces remain rendered.
function corridorHit(eye,target,rect,base,top){
  const [x,z,w,d]=rect;
  const ox=eye.x,oy=eye.y,oz=eye.z,dx=target.x-ox,dy=target.y-oy,dz=target.z-oz;
  let lo=0,hi=.98;
  function slab(o,v,a,b){
    if(Math.abs(v)<1e-8)return o>=a&&o<=b;
    let t0=(a-o)/v,t1=(b-o)/v;if(t0>t1)[t0,t1]=[t1,t0];
    lo=Math.max(lo,t0);hi=Math.min(hi,t1);return lo<=hi;
  }
  const shrink=.065;
  if(!slab(ox,dx,x-w+shrink,x+w-shrink)||!slab(oz,dz,z-d+shrink,z+d-shrink)||
     !slab(oy,dy,base+.065,top-.035))return false;
  const cameraInside=Math.abs(ox-x)<w&&Math.abs(oz-z)<d&&oy>base+.035&&oy<top;
  return cameraInside||hi-lo>.045&&Math.hypot(dx,dz)*(hi-lo)>.18;
}
function foreignCutaways(pos,eye,height,tick,active){
  foreignLevels.set(1e6,1e6,1e6);
  const target=V(pos.x,pos.y+height,pos.z),range=Math.hypot(eye.x-pos.x,eye.z-pos.z)||1;
  let slots=0;
  for(const owner of buildings){
    if(owner===active||!owner.parts.size||!Number.isFinite(owner.top))continue;
    let base=Number.isFinite(owner.base)?owner.base:owner.bottom+.10;
    const hit=[];
    for(const rect of owner.rects){
      const [x,z,w,d,upper,level]=rect;
      const ground=Number.isFinite(level)?level:base;
      if(Math.abs(x-pos.x)>w+range+.5||Math.abs(z-pos.z)>d+range+.5)continue;
      if(corridorHit(eye,target,rect,ground,owner.top))hit.push([rect,ground]);
    }
    if(!hit.length)continue;
    owner.revealedPass=tick;
    for(const part of owner.parts){
      const p=partWorld(part),high=p.y+p.hh;
      if(high<=base+.085)continue; // stable ground plane, including the foundation
      part.seen=tick;part.goal=1;fading.add(part);
    }
    // Animated gears, props and other inhabitants in the intervening
    // footprint should not appear to float in the corridor either.
    for(const [rect,ground] of hit){
      if(slots>=foreignRects.length)break;
      const [x,z,w,d]=rect;foreignRects[slots].set(x-w-.24,z-d-.24,x+w+.24,z+d+.24);
      if(slots===0)foreignLevels.x=ground+.085;
      else if(slots===1)foreignLevels.y=ground+.085;
      else foreignLevels.z=ground+.085;
      slots++;
    }
  }
}
function registerScenery(mesh,parts){
  const batch={mesh,count:0},cells=new Set();
  for(const part of parts){
    (part.tree||part).batch=batch;
    if(part.owner){
      const owner=part.owner,p=partWorld(part);
      owner.parts.add(part);buildings.add(owner);
      owner.bottom=Math.min(owner.bottom,p.y-p.hh);owner.top=Math.max(owner.top,p.y+p.hh);
      if(/^(floorboards?|cottage floor|chapter floor|nave pavement|range flagstones|mill floor|hall floor|cloister pavement|church passage floor|bedding)$/i.test(part.name))
        owner.base=Math.min(owner.base,p.y+p.hh);
    }
    const p=part.parent?.position||part.mid;
    const pad=part.parent?2:0;
    for(let i=Math.floor((p.x-part.h.x-pad)/8);i<=Math.floor((p.x+part.h.x+pad)/8);i++)
      for(let j=Math.floor((p.z-part.h.z-pad)/8);j<=Math.floor((p.z+part.h.z+pad)/8);j++){
        const k=i*4096+j;
        if(!streets.has(k))streets.set(k,[]);
        streets.get(k).push(part);cells.add(k);
      }
  }
  mesh.onDisposeObservable.addOnce(()=>{
    for(const k of cells){
      const list=streets.get(k)?.filter(p=>(p.tree||p).batch!==batch);
      if(list?.length)streets.set(k,list);else streets.delete(k);
    }
    for(const p of parts){fading.delete(p.tree||p);if(p.owner){p.owner.parts.delete(p);if(!p.owner.parts.size)buildings.delete(p.owner);}}
    batch.ghost?.dispose();
  });
}
// Fifteen finite eye-to-player sightlines sample the character silhouette.
// A tree is judged as one object; unrelated scenery must qualify on its own.
const rays=new Float64Array(45),hits=[];
const majority=9; // 60% of the sampled silhouette
let changing=false;
function count(mask){
  let n=0;
  while(mask){mask&=mask-1;n++;}
  return n;
}
function coverage(eye,x,y,z,w,h,d){
  let mask=0;
  const X=x-eye.x,Y=y-eye.y,Z=z-eye.z;
  for(let i=0;i<15;i++){
    const k=i*3;
    const a=X*rays[k],b=Y*rays[k+1],c=Z*rays[k+2];
    const u=Math.abs(w*rays[k]),v=Math.abs(h*rays[k+1]),s=Math.abs(d*rays[k+2]);
    const start=Math.max(.002,a-u,b-v,c-s),end=Math.min(.96,a+u,b+v,c+s);
    if(start<=end)mask|=1<<i;
  }
  return mask;
}
// The bounds above are only a cheap rejection test, never evidence of
// occlusion. Test the actual baked triangles of the individual candidate,
// including the sloped faces and empty corners of low-poly tree crowns.
// Transform rays into the local coordinates of hinged doors when necessary.
function meshCoverage(part,eye,mask){
  const mesh=(part.tree||part).batch.mesh;
  const positions=mesh.getVerticesData("position"),indices=mesh.getIndices();
  if(!positions||!indices)return 0;
  let ox=eye.x,oy=eye.y,oz=eye.z,c=1,s=0;
  if(part.parent){
    const p=part.parent.position;
    c=Math.cos(part.parent.rotation.y);s=Math.sin(part.parent.rotation.y);
    const x=ox-p.x,z=oz-p.z;
    ox=c*x-s*z;oz=s*x+c*z;oy-=p.y;
  }
  let result=0;
  for(let i=0;i<15;i++){
    const bit=1<<i;
    if(!(mask&bit))continue;
    const k=i*3,dx=1/rays[k],dy=1/rays[k+1],dz=1/rays[k+2];
    const vx=c*dx-s*dz,vz=s*dx+c*dz;
    for(let j=part.firstIndex;j<part.lastIndex;j+=3){
      const a=indices[j]*3,b=indices[j+1]*3,d=indices[j+2]*3;
      const ex=positions[b]-positions[a],ey=positions[b+1]-positions[a+1],ez=positions[b+2]-positions[a+2];
      const fx=positions[d]-positions[a],fy=positions[d+1]-positions[a+1],fz=positions[d+2]-positions[a+2];
      const px=dy*fz-vz*fy,py=vz*fx-vx*fz,pz=vx*fy-dy*fx;
      const det=ex*px+ey*py+ez*pz;
      if(Math.abs(det)<1e-10)continue;
      const tx=ox-positions[a],ty=oy-positions[a+1],tz=oz-positions[a+2];
      const u=(tx*px+ty*py+tz*pz)/det;
      if(u<0||u>1)continue;
      const qx=ty*ez-tz*ey,qy=tz*ex-tx*ez,qz=tx*ey-ty*ex;
      const v=(vx*qx+dy*qy+vz*qz)/det;
      if(v<0||u+v>1)continue;
      const t=(fx*qx+fy*qy+fz*qz)/det;
      // Never reveal a surface at or beyond the character's silhouette.
      if(t>.002&&t<.96){result|=bit;break;}
    }
  }
  return result;
}
let pass=0;
function reveal(pos,eye,height,dt){

  const tick=++pass, dx=eye.x-pos.x,dy=eye.y-pos.y-height,dz=eye.z-pos.z;
  const span=height>1.5?.43:.29, length=Math.hypot(dx,dz)||1;
  hits.length=0;
  changing=false;
  // Indoor cutaway is floor-aware; outdoors the separate majority-only
  // sightline logic below still handles trees, walls and other obstructions.
  const active=indoorCutaway(pos,eye,tick);
  foreignCutaways(pos,eye,height,tick,active?.owner);
  for(let i=0;i<15;i++){
    const side=(i%3-1)*span;
    rays[i*3]=1/((-dx+side*dz/length)||1e-8);
    rays[i*3+1]=1/((-dy+height*(Math.floor(i/3)-2)*.32)||1e-8);
    rays[i*3+2]=1/((-dz-side*dx/length)||1e-8);
  }
  for(let i=Math.floor((Math.min(pos.x,eye.x)-2)/8);i<=Math.floor((Math.max(pos.x,eye.x)+2)/8);i++)
    for(let j=Math.floor((Math.min(pos.z,eye.z)-2)/8);j<=Math.floor((Math.max(pos.z,eye.z)+2)/8);j++){
      const list=streets.get(i*4096+j);
      if(!list)continue;
      for(const part of list){
        if(part.tick===tick || (part.tree && cuts[part.tree.id])||
           part.owner?.revealedPass===tick||
           active&&part.owner===active.owner&&stairPiece.test(part.name))continue;
        part.tick=tick;
        const {mid,h,parent}=part;
        let x=mid.x,y=mid.y,z=mid.z,w=h.x,d=h.z;
        if(parent){
          const c=Math.cos(parent.rotation.y),s=Math.sin(parent.rotation.y);
          x=parent.position.x+c*mid.x+s*mid.z;
          z=parent.position.z+c*mid.z-s*mid.x;
          y+=parent.position.y;
          w=Math.abs(c)*h.x+Math.abs(s)*h.z;
          d=Math.abs(c)*h.z+Math.abs(s)*h.x;
        }
        if(y+h.y<pos.y+.12||Math.abs(x-pos.x-dx*.5)>w+Math.abs(dx)*.5+1.5||
           Math.abs(z-pos.z-dz*.5)>d+Math.abs(dz)*.5+1.5)continue;
        const bounds=coverage(eye,x,y,z,w,h.y,d);
        if(!bounds)continue;
        const target=part.tree||part.coverGroup||part;
        // A loft floor and its boards are one physical surface, but only
        // the boards actually crossing a sightline should disappear.
        if(target===part&&count(bounds)<majority)continue;
        const mask=meshCoverage(part,eye,bounds);
        if(!mask)continue;
        if(target.sample!==tick){
          hits.push(target);target.sample=tick;target.mask=0;
          if(target.pieces)target.pieces.length=0;
        }
        target.mask|=mask;
        if(target.pieces)target.pieces.push(part);
      }
    }
  for(const part of hits){
    if(count(part.mask)<majority)continue;
    part.blocked=part.blockedPass===tick-1?(part.blocked||0)+dt:dt;
    part.blockedPass=tick;
    if(part.blocked<.10){changing=true;continue;}
    if(part.pieces){
      for(const piece of part.pieces){
        piece.seen=tick;piece.goal=1;fading.add(piece);
      }
    }else{
      part.seen=tick;part.goal=1;fading.add(part);
    }
  }
  for(const part of fading){
    const b=part.batch, old=part.fade, goal=part.seen===tick?part.goal:0;
    // Restore immediately once the object no longer covers a majority:
    // walking past a tree must not leave it transparent behind the player.
    let f=goal?old+(goal-old)*(1-Math.exp(-dt*10)):0;
    if(Math.abs(goal-f)<.003)f=goal;
    if(f!==goal)changing=true;
    if(f===old){if(!f)fading.delete(part);continue;}
    if(!b.mask){
      b.mask=new Float32Array(b.mesh.getTotalVertices()*2);
      b.mesh.setVerticesData("uv3",b.mask,true,2);
      b.ghost=b.mesh.clone("Foreground scenery",b.mesh.parent,true);
      b.ghost.isPickable=false;
      b.ghost.material=glass;
    }
    if(!old)b.count++;
    if(!f){b.count--;fading.delete(part);}
    part.fade=f;
    // Fully clear architectural layers so stacked surfaces cannot accumulate haze.
    b.mask.fill(part.owner?-f:f,part.start*2,part.end*2);
    dirty.add(b);
  }
  for(const b of dirty){
    const target=b.count?solidPass:mat;
    if(b.mesh.material!==target)b.mesh.material=target;
    b.ghost.setEnabled(b.count>0&&b.mesh.isEnabled());
    b.mesh.updateVerticesData("uv3",b.mask);
  }
  dirty.clear();
}
export function bake(tile=false) {
  const built=[];
  let root=null;
  const before=lamps.length;
  let groups = new Map();
  const named=new Map([...buildings].filter(b=>b.label).map(b=>[b.label,b]));
  for (let o of pending) {
    if(o.buildingLabel&&!o.owner)o.owner=named.get(o.buildingLabel);
    let { data, name, position: p, scaling: s, m, solid, parent, action } = o;
    if(name==="Forest trunk")forestCells.add(roofKey(p.x,p.z));
    if(!parent)addRoof(name,p,s,o.rotation);
    if(m.Glow && !parent)registerLamp(name,p);
    // Tree builders emit the trunk first, followed by its branches and fruit.
    const trunk=/^(Forest trunk|Coppice trunk|Ash trunk|Pear trunk|Orchard trunk|Pine trunk|Fir trunk|Spruce bole|Scots pine)$/.test(name);
    if(trunk)root=o;
    else if(!/^(Forest crown|Silver fir|Beech|Fir|Fir branches|River fir|Woodland spruce|Bough|Ash canopy|Pear crown|Hanging pear)$/.test(name)
      && !(name==="Juniper" && root && /^(Orchard|Ash) trunk$/.test(root.name) && p.y>root.position.y))root=null;
    const tree=!!root, anchor=root?.position;
    let key = o.focusBatch|| (m.River?"water/"+Math.floor(p.x/64)+"/"+Math.floor(p.z/64)+"/far":tile?"wood/far":tree ? "trees/"+Math.floor(anchor.x/26)+"/"+Math.floor(anchor.z/26) : action
      ? o
      : parent ||
        (o.grove ? "grove/"+Math.floor(p.x/26)+"/"+Math.floor(p.z/26) : null) ||
        (p.x>=-180 && !(p.x>=64&&p.z>=224&&p.z<=1056) && (p.z < -64 || p.z >= 192)
          ? "valley/" + Math.floor(p.z / 64) + "/far"
          : null) ||
        [
          Math.floor(p.x / 13),
          Math.floor(p.z / 13),
          m.Glow || o.landscape || p.y > 10 || s.length() > 22
            ? "far"
            : s.length() < 0.64
              ? "detail"
              : "near",
        ].join("/"));
    if (!groups.has(key))
      groups.set(key, {
        positions: [],
        indices: [],
        normals: [],
        uvs: [],
        colors: [],
        uvs2: [],
        parts: [],
        focusParts: [],
        parent,
        o,
      });
    let g = groups.get(key),
      base = g.positions.length / 3,
      q = Q.FromEulerVector(o.rotation),
      v = V();
    const candidate=(!parent||parent.name==="Oak door") && !o.landscape && !m.River && !action?.sku;
    const low=candidate?V(Infinity,Infinity,Infinity):null,high=candidate?V(-Infinity,-Infinity,-Infinity):null;
    if(trunk)root.group={start:base,fade:0,p,id:treeKey(p)};
    if (solid && !action?.sku)
      solids.push({ name, tree, broadleaf:o.broadleaf, treeLabel:o.treeLabel, p, h: s.scale(0.5), seat: action });
    const firstIndex=g.indices.length;
    for (let i of data.indices) g.indices.push(i + base);
    for (let i = 0; i < data.positions.length; i += 3) {
      Vec.FromArrayToRef(data.positions, i, v);
      v.multiplyInPlace(s).rotateByQuaternionToRef(q, v);
      g.positions.push(v.x + p.x, v.y + p.y, v.z + p.z);
      const color=o.paint?o.paint(v.x+p.x,v.y+p.y,v.z+p.z,m.color):m.color;
      if(candidate){low.minimizeInPlace(v);high.maximizeInPlace(v);}

      Vec.FromArrayToRef(data.normals, i, v);
      v.rotateByQuaternionToRef(q, v);
      g.normals.push(v.x, v.y, v.z);
      g.colors.push(...color, m.Glow || 0);

      g.uvs2.push((m.WorldScale || 0)*(o.terrainSurface?-1:1),m.River?-1:m.layer+(o.owner&&primaryStair.test(name)?8:0));
      g.uvs.push(
        data.uvs?.[(i / 3) * 2] || 0,
        data.uvs?.[(i / 3) * 2 + 1] || 0,
      );
    }
    if(o.focusSlice)g.focusParts.push({o,start:base*4,end:g.positions.length/3*4});
    if(candidate&&Number.isFinite(low.x)){
      const h=high.subtract(low).scale(.5);
      if(tree)root.group.end=g.positions.length/3;
      if(h.x<55&&h.z<55){
        const part={name,solid,tree:root?.group,owner:o.owner,wallDecor:o.wallDecor,coverGroup:o.coverGroup,mid:low.add(high).scale(.5).add(p),h,parent,start:base,end:g.positions.length/3,firstIndex,lastIndex:g.indices.length,fade:0};
        if(o.owner&&/^(Loft floor|Loft plank|Upper landing|Wool runner)$/.test(name))
          part.coverGroup=o.owner.floor??={pieces:[]};
        g.parts.push(part);
      }
    }
  }
  for (let [key, g] of groups) {
    let mesh = new B.Mesh(g.o.name, scene),
      data = new D();
    for (let k of ["positions", "indices", "normals", "uvs", "uvs2", "colors"])
      data[k] = g[k];
    data.applyToMesh(mesh);
    built.push(mesh);
    for(const {o,start,end} of g.focusParts)o.highlightRange={mesh,start,end};
    mesh.material=g.o.m.River?waterPass:mat;
    mesh.parent = g.parent;
    if(g.parts.length){registerScenery(mesh,g.parts);for(const tree of new Set(g.parts.map(p=>p.tree)))if(tree)registerTree(tree,mesh);}
    mesh.isPickable = !!g.o.action;
    if (g.o.action) {
      g.o.mesh = mesh;
      mesh.metadata = g.o.action;
      targets.push(g.o);
    }
    if (!g.parent) {
      mesh.freezeWorldMatrix();
      const limit=typeof key==="string"&&!key.endsWith("far")?(key.endsWith("detail")?32:93):0;
      if(limit)mesh.addLODLevel(limit,null);
      // Harvestable trees can change bounds during a fall.
      const hasTree=g.parts.some(p=>p.tree);
      // The crown can sweep sideways during felling. Keep a conservative
      // padded bound for the coarse spatial test, then let Babylon test the mesh.
      const pad=hasTree?mesh.getBoundingInfo().boundingBox.extendSizeWorld.y*2+2:0;
      fixed.set(mesh,{limit,pad});
    }
  }
  if(lamps.length!==before){
    if(!westMap || lamps.slice(before).some(l=>l.p.x< -180)){
      if(westMap)westMap.update(westPixels());
      else {
        westMap=B.RawTexture.CreateRGBATexture(westPixels(),1024,1024,scene,false,false,B.Texture.BILINEAR_SAMPLINGMODE);
        westMap.wrapU=westMap.wrapV=B.Texture.CLAMP_ADDRESSMODE;
        for(const material of [mat,solidPass,glass,waterPass])material.setTexture("westMap",westMap);
      }
    }
    const pixels=lightPixels();
    if(lightMap)lightMap.update(pixels);
    else{
      lightMap=B.RawTexture.CreateRGBATexture(pixels,512,512,scene,false,false,B.Texture.BILINEAR_SAMPLINGMODE);
      lightMap.wrapU=lightMap.wrapV=B.Texture.CLAMP_ADDRESSMODE;
      for(const material of [mat,solidPass,glass,waterPass])material.setTexture("lightMap",lightMap);
    }
  }
  pending = [];
  return ()=>built.forEach(m=>m.dispose());
}
// Merge stationary ground finds into a spatial tile without making a mesh
// for each item. Use the very same authored pieces and transforms as prop().
export function groundFindBatch(rows,build){
  if(pending.length)throw new Error("Ground-find batch requires an empty geometry queue");
  for(const row of rows){
    const start=pending.length,root=Joint(null,row.sku,row.position);
    build(root,row);
    const q=Q.FromEulerVector(root.rotation);
    for(let j=start;j<pending.length;j++){
      const o=pending[j];
      const local=o.position.multiply(root.scaling),rotated=V();
      local.rotateByQuaternionToRef(q,rotated);
      o.position=rotated.add(root.position);
      o.rotation=q.multiply(Q.FromEulerVector(o.rotation)).toEulerAngles();
      o.scaling=o.scaling.multiply(root.scaling);
      o.parent=null;
      // This ground decoration is never a wall, roof or camera obstruction.
      o.landscape=true;
    }
    root.dispose();
  }
  return bake(true);
}
// Babylon still handles per-mesh frustum and LOD checks. Reject whole groups
// of fixed geometry before walking their meshes or evaluating character rigs.
const fixed=new WeakMap();
export function partition(s){
  const cells=new Map(),rigs=new Map(),loose=[],result={data:[],length:0};
  let count=-1;
  s.onMeshRemovedObservable.add(()=>{count=-1});
  function rebuild(){
    cells.clear();rigs.clear();loose.length=0;
    count=s.meshes.length;
    for(const m of s.meshes){
      const record=fixed.get(m);
      if(record!==undefined&&!m.parent&&m.isWorldMatrixFrozen){
        const {limit,pad}=record;
        const box=m.getBoundingInfo().boundingBox,c=box.centerWorld;
        const key=Math.floor(c.x/32)*65536+Math.floor(c.z/32);
        let cell=cells.get(key);
        if(!cell)cells.set(key,cell={lo:box.minimumWorld.clone(),hi:box.maximumWorld.clone(),list:[]});
        cell.lo.minimizeInPlace(pad?box.minimumWorld.subtractFromFloats(pad,pad,pad):box.minimumWorld);
        cell.hi.maximizeInPlace(pad?box.maximumWorld.add(V(pad,pad,pad)):box.maximumWorld);
        cell.list.push({m,c,limit});
      }else{
        let root=m;
        while(root.parent)root=root.parent;
        if(!root.renderRange&&!root.renderRadius){loose.push(m);continue}
        if(!rigs.has(root))rigs.set(root,[]);
        rigs.get(root).push(m);
      }
    }
  }
  s.getActiveMeshCandidates=()=>{
    const eye=s.activeCamera?.position,planes=s.frustumPlanes;
    if(!eye||!planes?.length)return {data:s.meshes,length:s.meshes.length};
    if(count!==s.meshes.length)rebuild();
    const list=result.data;
    list.length=0;
    for(const m of loose)list.push(m);
    for(const [root,parts] of rigs){
      if(!root.isEnabled()||(root.renderRange&&Vec.DistanceSquared(eye,root.position)>root.renderRange**2))continue;
      // Cull articulated characters as a whole before updating individual
      // mesh matrices. Bounds include all poses, held tools and dismounts.
      if(root.renderRadius&&planes.some(p=>p.dotCoordinate(root.position)<-root.renderRadius))continue;
      for(const m of parts)list.push(m);
    }
    cells:for(const {lo,hi,list:parts} of cells.values()){
      for(const plane of planes){
        const {x,y,z}=plane.normal;
        if(x*(x>0?hi.x:lo.x)+y*(y>0?hi.y:lo.y)+z*(z>0?hi.z:lo.z)+plane.d<-.5)continue cells;
      }
      for(const {m,c,limit} of parts)if(!limit||Vec.DistanceSquared(eye,c)<=limit*limit)list.push(m);
    }
    result.length=list.length;
    return result;
  };
  return result;
}
// Character creation uses the identical articulated meshes and colors
// without constructing terrain, weather, world collision or audio.
export function previewRenderer(s){
 scene=s;mat=new B.StandardMaterial("Preview wool",scene);
 mat.diffuseColor=new B.Color3(1,1,1);mat.specularColor=new B.Color3(.02,.02,.02);
 mat.backFaceCulling=false;solidPass=glass=waterPass=mat;
 return mat;
}
export function renderer(s) {
  scene = s;
  roofs.clear();forestCells.clear();
  lamps.length=0;lightMap=westMap=null;
  streets.clear();fading.clear();dirty.clear();buildings.clear();cutLevel=-1;foreignLevels.set(1e6,1e6,1e6);
  changing=false;
  const makeMaterial=(blend,scenery=false)=>new B.ShaderMaterial(
    "Town dusk",
    scene,
    { vertexSource: vertex, fragmentSource: fragment },
    {
      attributes: ["position", "normal", "uv", "uv2", "color",...(scenery?["uv3"]:[])],
      defines: scenery?(blend?["#define SCENERY","#define VEIL"]:["#define SCENERY"]):[],
      needAlphaBlending:!!blend,
      uniforms: ["world", "worldViewProjection", "viewProjection", "eye", "walker", "clock","campLight","campB","campC","campD","cutRect","cutLevel","foreignA","foreignB","foreignC","foreignLevels"],
      samplers: ["grain","lightMap","westMap"],
    },
  );
  mat=makeMaterial(false);
  solidPass=makeMaterial(false,true);
  glass=makeMaterial(true,true);
  glass.disableDepthWrite=true;
  waterPass=makeMaterial(true);
  waterPass.name="Translucent water";
  waterPass.disableDepthWrite=true;
  const grain=textures(scene);
  const materials=[mat,solidPass,glass,waterPass];
  for(const material of materials){material.backFaceCulling=false;material.setTexture("grain",grain);}
  const sky=B.MeshBuilder.CreateSphere("Blue hour",{segments:44,diameter:2},scene);
  paintSky(sky);
  sky.isPickable=false;
  sky.infiniteDistance=true;
  const dusk=new B.ShaderMaterial("Dusk",scene,{vertexSource:duskVertex,fragmentSource:duskFragment},
    {attributes:["position","color"],uniforms:["worldViewProjection"]});
  dusk.backFaceCulling=false;
  dusk.disableDepthWrite=true;
  sky.material=dusk;
  const rain=drizzle(scene);
  const lastPos=V(),lastEye=V();
  let previousHeight=-1,idle=0;
  return (time, pos,height=1.05,dt=.033) =>{
    const eye=scene.activeCamera.position;
    idle+=dt;
    if(idle>=.08||height!==previousHeight||changing||
        Vec.DistanceSquared(lastPos,pos)>.0001||Vec.DistanceSquared(lastEye,eye)>.0001){
      reveal(pos,eye,height,idle);
      lastPos.copyFrom(pos);lastEye.copyFrom(eye);previousHeight=height;idle=0;
    }
    rain(time,pos,scene.activeCamera.position);
    flameMaterial?.setFloat("clock",time);

    for(const material of materials)material
      .setVector3("eye", scene.activeCamera.position)
      .setVector3("walker", pos)
      .setVector4("cutRect",cutRect)
      .setFloat("cutLevel",cutLevel)
      .setVector4("foreignA",foreignRects[0])
      .setVector4("foreignB",foreignRects[1])
      .setVector4("foreignC",foreignRects[2])
      .setVector3("foreignLevels",foreignLevels)
      .setFloat("clock", time)
      .setVector4("campLight",campLight)
      .setVector4("campB",campLights[1])
      .setVector4("campC",campLights[2])
      .setVector4("campD",campLights[3]);
    return mat;
  };
}
const vertex = `precision highp float;
attribute vec3 position,normal;attribute vec2 uv,uv2;attribute vec4 color;
uniform mat4 world,worldViewProjection;
#ifdef INSTANCES
attribute vec4 world0,world1,world2,world3;
uniform mat4 viewProjection;
#endif
varying vec4 tint,coords;varying vec3 P,N;varying float keepStair;
#ifdef SCENERY
attribute vec2 uv3;
#endif
void main(){
#ifdef INSTANCES
 mat4 model=mat4(world0,world1,world2,world3);
 P=(model*vec4(position,1.)).xyz;N=mat3(model)*normal;gl_Position=viewProjection*vec4(P,1.);
#else
 P=(world*vec4(position,1.)).xyz;N=mat3(world)*normal;gl_Position=worldViewProjection*vec4(position,1.);
#endif
 coords=vec4(uv,uv2);keepStair=step(7.5,coords.w);coords.w-=8.*keepStair;tint=color;
#ifdef SCENERY
#ifdef VEIL
 if(uv3.x==0. || uv3.x<=-1.)gl_Position=vec4(2.,2.,2.,1.);
 tint.a=-(1.-(uv3.x<0.?1.:.975)*sqrt(abs(uv3.x)));
#else
 if(uv3.x!=0.)gl_Position=vec4(2.,2.,2.,1.);
#endif
#endif
}`;
const fragment = `precision highp float;
varying vec4 tint,coords;varying vec3 P,N;varying float keepStair;uniform vec3 eye,walker;uniform float clock;uniform vec4 campLight,campB,campC,campD;uniform sampler2D grain;
uniform sampler2D lightMap,westMap;
uniform vec4 cutRect;uniform float cutLevel;
uniform vec4 foreignA,foreignB,foreignC;uniform vec3 foreignLevels;
bool inForeign(vec4 r,float level){return P.y>=level && P.x>=r.x && P.z>=r.y && P.x<=r.z && P.z<=r.w;}
float nave(vec3 p){return (1.-smoothstep(4.55,4.78,abs(p.x)))*smoothstep(72.25,73.4,p.z)*(1.-smoothstep(89.5,90.,p.z))*(1.-smoothstep(7.8,8.8,p.y));}
float vegetationTone(){
 // Light grey scree and snow still use the continuous terrain projection,
 // but not the green moss treatment used by grass and woodland soil.
 return coords.z<0.&&coords.w>3.5&&coords.w<4.5
   ?1.-smoothstep(.29,.49,min(tint.r,min(tint.g,tint.b))):1.;
}
vec3 sampleTint(vec2 uv){
 float l=coords.w;if(l<.5)return tint.rgb;
 vec4 t=texture2D(grain,uv)*1.635;
 return tint.rgb*(l<1.5?t.x:l<2.5?t.y:l<3.5?t.z:l<4.5?mix(mix(1.,t.w,.48),t.w,vegetationTone()):mix(1.,t.w,.48));}
void main(){
 // Keep NPCs, dropped objects, and animated machinery on the hidden
 // upper storey out of the ground-floor cutaway as well. This is a
 // local view filter only; collision and multiplayer state stay intact.
 if((inForeign(foreignA,foreignLevels.x)||inForeign(foreignB,foreignLevels.y)||inForeign(foreignC,foreignLevels.z)) &&
    (distance(P.xz,walker.xz)>.72||P.y>walker.y+2.75))discard;
 if(keepStair<.5 && cutLevel>0. && P.y>=cutLevel && P.x>=cutRect.x && P.z>=cutRect.y && P.x<=cutRect.z && P.z<=cutRect.w){
  // The walker crosses the ceiling plane before their feet reach the
  // next floor on a stair. Never cut the local character's head and arms.
  bool localClimber=walker.y+2.05>=cutLevel && distance(P.xz,walker.xz)<.70 && P.y<walker.y+2.75;
  if(!localClimber)discard;
 }
 vec3 normal=normalize(N),axis=abs(normal);float scale=abs(coords.z),glow=max(0.,tint.a);
 vec2 uv=scale>0.?((coords.z<0. || axis.y>max(axis.x,axis.z))?P.xz:axis.x>axis.z?P.zy:P.xy)*scale:coords.xy;
 vec3 color=vec3(0.);
float vegetation=vegetationTone();
if(coords.w>=0.)color=sampleTint(uv);
if(scale>0. && coords.w>=0.) {
vec2 plane = P.xz + P.y * vec2(.3,.73);
                vec3 weather = sampleTint( plane * .063).rgb;
                float value = dot(weather,vec3(.3,.55,.15));
                color *= .65 + value * .92;
                if (scale > .25 && scale < .4)
                {
                    color = mix(color, weather,.24);
                    color *= mix(vec3(.68,.63,.59),vec3(1.16,1.04,.94),smoothstep(.17,.52,value));
                }
                // Contact shadow follows elevated ground and cannot stain walls.
                if(axis.y>.68 && abs(P.y-walker.y)<.3){
                    vec2 foot=(P.xz-walker.xz)*vec2(1.55,1.2);
                    color*=1.-.53*(1.-smoothstep(0.,.9,dot(foot,foot)))*(1.-smoothstep(.09,.3,abs(P.y-walker.y)));
                }
                if (scale < .2)
                {
                    float moss = smoothstep(.265,.415,value);
                    color *= mix(vec3(1.),mix(vec3(1.29,1.08,.96),vec3(.82,1.,.76),moss),vegetation);
                }
            }
// World-space grain stays the same size on a blade and a mature tree.
if(coords.w>5.5 || (coords.w>3.5 && coords.w<4.5 && vegetation>.001)){
 vec2 leafPlane=P.xz+P.y*vec2(.61,.87);
 float clump=texture2D(grain,leafPlane*.29).a;
 vec2 crossPlane=P.zy+P.x*vec2(-.43,.82);
 float leaves=texture2D(grain,crossPlane*.69).a;
 float tuft=texture2D(grain,leafPlane*vec2(1.45,.61)).a;
 if(coords.w>5.5){
  float sun=smoothstep(.36,.8,clump*.4+tuft*.25+leaves*.35);
  color=tint.rgb*mix(vec3(.51,.64,.65),vec3(1.49,1.35,1.08),sun)*(.56+.46*tuft+.31*leaves);
 }else{
  vec3 leafy=mix(color,tint.rgb*vec3(.83,.91,.72),.34);
  leafy*=mix(vec3(.76,.87,.71),vec3(1.18,1.12,.91),smoothstep(.29,.89,tuft));
  color=mix(color,leafy,vegetation);
 }
}
vec3 p=P;
float inNave=nave(p);
vec4 pools=texture2D(lightMap,(p.xz+vec2(160.,128.))/320.);
float ground=15.*step(12.,p.y)*step(26.,p.x)*step(p.x,52.)*step(123.,p.z)*step(p.z,158.)
  +2.1*step(102.,p.z)*step(p.x,0.);
float layer=clamp((p.y-ground)/1.5,0.,4.);
float warmth=1.65*dot(pools,max(vec4(0.),1.-abs(layer-vec4(0.,1.,2.,3.))));
if(p.x< -180.){
 vec2 fire=texture2D(westMap,vec2((-p.x-165.)*.75,p.z+432.)/1024.).rg;
 warmth=1.12*fire.x*(1.-smoothstep(.75,4.8,abs(p.y+8.-fire.y*127.5)));
}
if(p.x>64. && p.x<1023. && p.z>224. && p.z<1023.){
 vec2 lamp=texture2D(westMap,p.xz/1024.).ba;
 warmth=1.31*lamp.x*(1.-smoothstep(1.,5.,abs(p.y-lamp.y*255.)));
}
vec3 amberSpill=vec3(1.87,.94,.38);
// Retain blue skylight even on back-facing surfaces in the woods.
vec3 dusk=vec3(.294,.325,.455)+vec3(.204,.205,.22)*max(0.,dot(normal,normalize(vec3(.55,.6,-.5))));
if(campLight.w>0.)warmth+=.79*campLight.w*(1.-smoothstep(.32,5.45,distance(p,campLight.xyz)));
if(campB.w>0.)warmth+=.79*campB.w*(1.-smoothstep(.32,5.45,distance(p,campB.xyz)));
if(campC.w>0.)warmth+=.79*campC.w*(1.-smoothstep(.32,5.45,distance(p,campC.xyz)));
if(campD.w>0.)warmth+=.79*campD.w*(1.-smoothstep(.32,5.45,distance(p,campD.xyz)));
vec3 result=color*mix(dusk*mix(1.,.62,inNave)+warmth*amberSpill,vec3(1.16,1.09,1.),glow);
float surfaceAlpha=1.;
if(coords.w<0.){
 // Two advected, differently scaled ripple fields, broken sky and bank reflections.
 vec2 q=p.xz; float bank=abs(2.*coords.x-1.);
 float a=texture2D(grain,vec2(q.x*.18,q.y*.073+clock*.027)).a;
 float b=texture2D(grain,vec2(q.x*.34+.24*a,q.y*.47+clock*.16)).a;
 float sweep=sin(18.*q.y+clock*6.+a*11.+b*8.);
 float n=a*.42+b*.58+.065*sweep;
 float shallow=smoothstep(.67,1.08,bank+n*.17);
 vec3 water=mix(vec3(.042,.122,.143),vec3(.26,.255,.19),shallow);
 vec3 sky=mix(vec3(.38,.435,.52),vec3(.095,.165,.152),smoothstep(.44,.85,bank+.48*n));
 float fresnel=pow(1.-clamp(abs(normalize(eye-p).y),0.,1.),3.);
 // Transparent, tinted shallows; deeper reaches retain more reflected sky.
 surfaceAlpha=clamp(mix(.62,.26,shallow)+.16*fresnel,.24,.82);
 float swimmerDistance=length(q-walker.xz);
 float ripple=(1.-smoothstep(.25,1.75,swimmerDistance))*step(walker.y+.035,p.y)*step(p.y-walker.y,1.3);
 float wake=ripple*pow(max(0.,sin(swimmerDistance*26.-clock*9.)),5.);

 result=mix(water,sky,.23+.65*fresnel)+(n-.57)*vec3(.15,.19,.23)+wake*vec3(.13,.17,.19);
 result+=vec3(.32,.36,.39)*smoothstep(.815,.975,n)*(1.-smoothstep(8.,30.,distance(p,eye)));
 // Shade the water beneath the two crossings.
 float shade=min(abs(q.y-36.6)-1.32,abs(q.y-69.)-1.83);
 result*=vec3(.62,.67,.78)*mix(.49,1.,smoothstep(-.35,1.25,shade+.28*(n-.5)));
}
result+=warmth*vec3(.16,.072,.023)*step(coords.w,-.1);
float d=distance(P,eye),haze=(1.-exp2(-max(0.,d-5.)*mix(.021,.008,smoothstep(46.,138.,eye.y))))*(1.-.92*inNave*nave(eye));
if(eye.z>224. && eye.x>64.)haze*=.68;
gl_FragColor=vec4(mix(result,mix(vec3(.105,.121,.184),vec3(.178,.198,.276),smoothstep(18.,94.,d)),haze),coords.w<0.?surfaceAlpha:(tint.a<0.?-tint.a:1.));}`;
// Paint the sky once, then let the rasterizer interpolate the palette.
function paintSky(sky){
  const points=sky.getVerticesData("position"),colors=[];
  const light=V(-.76,.186,.61).normalize();
  const ramp=(a,b,t)=>smooth(Math.max(0,Math.min(1,(t-a)/(b-a))));
  for(let i=0;i<points.length;i+=3){
    const d=Vec.FromArray(points,i).normalize(),h=Math.max(0,d.y);
    const u=d.x/(h+.16)*2.5,v=d.z/(h+.16)*3.7;
    const cloud=noise(u,v)*.67+noise(2.25*u+7,2.25*v)*.33;
    const height=ramp(.015,.68,h),mist=ramp(0,.17,h);
    const a=Math.max(0,Vec.Dot(light,d)),afterglow=a**11;
    const veil=ramp(.39,.69,cloud)*.86;
    for(let j=0;j<3;j++){
      const skyTone=mix([.369,.356,.433][j],[.096,.128,.235][j],height)
        +[.227,.12,.058][j]*afterglow+.32*Math.pow(a,2400);
      const grey=mix([.31,.31,.39][j],[.15,.178,.268][j],ramp(.42,.84,cloud))
        +[.13,.075,.04][j]*afterglow;
      colors.push(mix([.178,.198,.276][j],mix(skyTone,grey,veil),mist));
    }
    colors.push(1);
  }
  sky.setVerticesData("color",colors);
}
const duskVertex=`precision highp float;
attribute vec3 position;
attribute vec4 color;
uniform mat4 worldViewProjection;
varying lowp vec4 skyTint;
void main(){
  skyTint=color;
  gl_Position=worldViewProjection*vec4(position,1.);
  gl_Position.z=gl_Position.w*.999999;
}`;
const duskFragment=`precision mediump float;
varying lowp vec4 skyTint;
void main(){gl_FragColor=skyTint;}`;

// A tree occupies a contiguous range in a batched mesh, including its crown.
export const treeKey=p=>Math.round(p.x*100)+":"+Math.round(p.z*100);
const standing=new Map(),falling=new Set();
let cuts={},groundAt;
function registerTree(t,mesh){
  standing.set(t.id,t);
  mesh.onDisposeObservable.addOnce(()=>{
    if(standing.get(t.id)===t)standing.delete(t.id);
    falling.delete(t);
  });
  if(cuts[t.id])falling.add(t);
}
// A distant tile uses one shared low-detail pine model and a transform per
// tree. Nearby tiles retain individual crowns, tree fading and felling.
const distantCuts=new Map();
export function distantPines(trees,wood,needles){
  if(!scene.getEngine().getCaps().instancedArrays)return null;
  if(!trees.length)return ()=>{};
  const stands=new Map(),keys=[],meshes=[];
  for(const tree of trees){
    const [x,y,z,h,k]=tree,style=woodlandStyle(x,z,true);
    const kind=k===2?"pine":style.kind;
    if(!stands.has(kind))stands.set(kind,[]);
    stands.get(kind).push({x,y,z,h,style});
  }
  for(const [kind,live] of stands){
    const mesh=new B.Mesh("Distant "+kind+" stand",scene);
    const data=new D();
    data.positions=[];data.indices=[];data.normals=[];data.uvs=[];data.uvs2=[];data.colors=[];
    function tier(shape,w,h,y,m){
      const base=data.positions.length/3;
      for(const i of shape.indices)data.indices.push(i+base);
      for(let i=0;i<shape.positions.length;i+=3){
        data.positions.push(w*shape.positions[i],y+h*shape.positions[i+1],w*shape.positions[i+2]);
        data.normals.push(shape.normals[i],shape.normals[i+1],shape.normals[i+2]);
        data.colors.push(...m.color,0);data.uvs.push(0,0);data.uvs2.push(0,m.layer);
      }
    }
    tier(cube,.037,.55,.19,wood);
    const [base,high]=crownBand(kind);
    tier(crownData(kind),kind==="pine"?.26:.22,high,base,live[0].style.material||needles);
    data.applyToMesh(mesh);
    const transforms=new Float32Array(live.length*16);
    live.forEach(({x,y,z,h,style},i)=>{
      const key=treeKey({x,z});
      keys.push(key);
      const setStanding=(show,upload=true)=>{
        if(show)B.Matrix.Compose(V(h*style.width,h*style.height,h*style.width*.95),Q.RotationYawPitchRoll(style.angle,0,0),V(x,y,z)).copyToArray(transforms,16*i);
        else {transforms.fill(0,16*i,16*i+16);transforms[16*i+15]=1;}
        if(upload)mesh.thinInstanceBufferUpdated("matrix");
      };
      setStanding(!cuts[key],false);
      distantCuts.set(key,setStanding);
    });
    mesh.material=mat;mesh.isPickable=false;
    mesh.thinInstanceSetBuffer("matrix",transforms,16,false);
    mesh.freezeWorldMatrix();meshes.push(mesh);
  }
  return ()=>{for(const key of keys)distantCuts.delete(key);for(const mesh of meshes)mesh.dispose()};
}
export function syncForest(state,floor,onCut){
  groundAt=floor;
  for(const key in state)if(!cuts[key]){
    distantCuts.get(key)?.(false);
    if(standing.has(key))falling.add(standing.get(key));
    onCut?.(key,state[key][0]);
  }
  // The authoritative cut map also removes entries when a tree regrows.
  // Restore only the changed vertex range; never rebuild the whole forest.
  for(const key in cuts)if(!state[key]){
    distantCuts.get(key)?.(true);
    const t=standing.get(key);
    if(t){
      falling.delete(t);
      if(t.base){
        const m=t.batch.mesh,data=m.getVerticesData("position");
        for(let i=0;i<t.base.length;i++)data[t.start*3+i]=t.base[i];m.setVerticesData("position",data,true,3);
        t.base=null;
      }
    }
  }
  cuts=state;
}
export function fallTrees(now){
  if(!falling.size)return;
  const changed=new Map();
  for(const t of falling){
    const [start,a]=cuts[t.id],m=t.batch.mesh;
    let data=changed.get(m);
    if(!data){data=m.getVerticesData("position");changed.set(m,data)}
    const k=Math.min(1,Math.max(0,(now-start)/1500));
    t.base??=data.slice(t.start*3,t.end*3);
    if(k===1){
      data.fill(0,t.start*3,t.end*3);
      falling.delete(t);
      continue;
    }
    const {x,z}=t.p,y=groundAt(x,z),u=Math.sin(a),v=Math.cos(a);
    const angle=1.53*k*k, c=Math.cos(angle),s=Math.sin(angle);
    for(let i=0;i<t.base.length;i+=3){
      const j=t.start*3+i,X=t.base[i]-x,Y=t.base[i+1]-y,Z=t.base[i+2]-z;
      const d=X*u+Z*v,delta=d*(c-1)+Y*s;
      data[j]=x+X+delta*u;data[j+1]=y+Y*c-d*s;data[j+2]=z+Z+delta*v;
    }
  }
  for(const [mesh,data] of changed)mesh.setVerticesData("position",data,true,3);
}

// Tree meshes contain many trees. Change just the selected vertex range
// on entry and restore its exact original colours on exit.
export function lightTree(key){
  const tree=standing.get(key),mesh=tree?.batch?.mesh;
  if(!mesh||mesh.isDisposed())return;
  return brighten(mesh,tree.start*4,tree.end*4);
}

// Cutaway clones deliberately share Babylon Geometry with their opaque
// originals. Track highlights on that shared geometry, not mesh instances.
// Otherwise the opaque door and its ghost take turns saving each other's
// already-brightened colours, making every new selection a little whiter.
// Selection adds 30% of the original pigment, without changing its glow.
const selectionBrightness=1.30;
const activeHighlights=new WeakMap();
export function brighten(mesh,start=0,end){
  if(mesh.isDisposed())return;
  const geometry=mesh.geometry||mesh,colors=geometry.getVerticesData("color");
  if(!colors)return;
  start=Math.max(0,Math.floor(start/4)*4);
  end=Math.min(colors.length,Math.floor((end??colors.length)/4)*4);
  if(start>=end)return;
  let ranges=activeHighlights.get(geometry);
  if(!ranges)activeHighlights.set(geometry,ranges=new Set());
  // Two meshes may request the exact same highlight (e.g. a newly
  // created ghost). Only the final release should restore its colours.
  let range=[...ranges].find(r=>r.start===start&&r.end===end);
  if(range)range.refs++;
  else{
    const before=colors.slice(start,end);
    // A vertex already covered by another range must use its original
    // pigment, not its temporarily brightened colour. This also protects
    // partial tree ranges in shared scenery buffers.
    for(const r of ranges){
      const lo=Math.max(start,r.start),hi=Math.min(end,r.end);
      for(let i=lo;i<hi;i++)before[i-start]=r.before[i-r.start];
    }
    range={start,end,before,refs:1};ranges.add(range);
    for(let i=start;i<end;i+=4){
      const j=i-start;
      colors[i]=before[j]*selectionBrightness;
      colors[i+1]=before[j+1]*selectionBrightness;
      colors[i+2]=before[j+2]*selectionBrightness;
      // Alpha carries the authored glow; never modify it.
    }
    geometry.setVerticesData("color",colors,true,4);
  }
  let released=false;
  return ()=>{
    if(released)return;
    released=true;
    if(--range.refs>0)return;
    ranges.delete(range);
    if(!ranges.size)activeHighlights.delete(geometry);
    // A shared geometry may remain live after one of its mesh instances
    // is disposed, so restore the geometry itself rather than that mesh.
    if(geometry.isDisposed?.())return;
    const data=geometry.getVerticesData("color");
    if(!data)return;
    let changed=false;
    const remaining=[...ranges];
    for(let i=range.start;i<range.end&&i<data.length;i+=4){
      if(remaining.some(r=>i>=r.start&&i<r.end))continue;
      const j=i-range.start;
      data[i]=range.before[j];data[i+1]=range.before[j+1];data[i+2]=range.before[j+2];
      changed=true;
    }
    if(changed)geometry.setVerticesData("color",data,true,4);
  };
}

// A single batch per fire. Each ribbon has a separate root among the logs.
// Only its width follows the camera, so the base stays planted as we orbit.
let flameMaterial;
export function firelight(parent,base,scale=1,side=false){
  if(!flameMaterial||flameMaterial.getScene()!==scene){
    flameMaterial=new B.ShaderMaterial("Wood fire",scene,{vertexSource:fireVertex,fragmentSource:fireFragment},{
      attributes:["position","uv","uv2"],uniforms:["world","view","viewProjection","clock"],needAlphaBlending:true
    });
    flameMaterial.backFaceCulling=false;
    flameMaterial.disableDepthWrite=true;
  }
  if(!parent)registerLamp("Embers",base);
  const mesh=new B.Mesh("Living flame",scene),data=new D();
  mesh.parent=parent;mesh.position=base;mesh.isPickable=false;
  mesh.renderRange=75;
  mesh.material=flameMaterial;
  data.positions=[];data.uvs=[];data.uvs2=[];data.indices=[];
  for(let i=0;i<(parent?12:11);i++){
    const a=2.4*i,r=Math.sqrt(i/10),x=.276*r*Math.sin(a),z=.185*r*Math.cos(a);
    const h=i===11?1.65*scale:(.89-.43*r+.095*Math.cos(i*4))*scale;
    for(const [u,v] of [[-1,0],[1,0],[1,1],[-1,1]]){
      data.positions.push(i===11?0:(side?z:x)*scale,v*h,i===11?0:(side?x:z)*scale);
      data.uvs.push(u,v);data.uvs2.push(i*4.37+base.x+base.z,i===11?-h:h);
    }
    const j=i*4;
    data.indices.push(j,j+1,j+2,j,j+2,j+3);
  }
  data.applyToMesh(mesh);
  return mesh;
}
const fireVertex=`precision highp float;
attribute vec3 position;
attribute vec2 uv,uv2;
uniform mat4 world,view,viewProjection;
uniform float clock;
varying vec2 st;
varying float shift,smoke,mist;
void main(){
  st=uv;smoke=step(uv2.y,0.);
  shift=mod(uv2.x+world[3].x*1.7+world[3].z*.36,53.);
  float t=floor(clock*12.)*.5+shift;
  float lift=.93+.08*sin(t*.63)+.045*sin(t*1.71+shift);
  vec4 p=world*vec4(position.x,position.y*lift,position.z,1.);
  vec3 right=vec3(view[0].x,view[1].x,view[2].x);
  p.xyz+=right*abs(uv2.y)*(uv.x*.34+uv.y*(.047*sin(t*.6)+.037));
  gl_Position=viewProjection*p;
  mist=1.-exp2(-max(0.,gl_Position.w-5.)*.018);
}`;
const fireFragment=`precision highp float;
varying vec2 st;
varying float shift,smoke,mist;
uniform float clock;
// Interpolate a moving lattice. Carry both large eddies and smaller folds
// upward, with the strongest lateral motion at the top of the plume.
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float field(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
             mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y)-.5;
}
void main(){
  float y=st.y;
  if(smoke>.5){
    vec2 p=st*vec2(2.,5.)+vec2(shift,-clock*1.38);
    float w=field(p),v=field(p*2.3+w);
    float veil=1.-smoothstep(.04,.27+.55*y,abs(st.x-.49*w-.15*v));
    float a=.19*veil*smoothstep(.15,.39,y)*(1.-smoothstep(.5,1.,y));
    gl_FragColor=vec4(.42,.41,.39,a*(.56+.6*w+.48*v));
    return;
  }
  // Sample on a small sprite grid, with stepped animation independent of frame rate.
  vec2 cell=(floor(st*vec2(14.,36.))+.5)/vec2(14.,36.);
  y=cell.y;
  float frame=floor(clock*12.+fract(shift));
  float t=frame*(.196+.031*sin(shift));
  float bend=field(vec2(shift,y*3.8-t));
  float x=cell.x-(.18+.96*y)*bend;
  vec2 p=vec2(shift+2.5*x,y*5.4-t*1.55);
  float fold=field(p+bend);
  float grain=field(p*2.17+fold);
  float fuel=.94-1.28*y-1.58*abs(x+.13*grain)
            +(.39+.61*y)*(fold+.42*grain);
  float mask=smoothstep(-.065,.085,fuel);
  vec3 hue=mix(vec3(.68,.245,.115),vec3(.865,.405,.155),smoothstep(.07,.13,fuel));
  hue=mix(hue,vec3(.956,.602,.255),smoothstep(.3,.37,fuel));
  hue=mix(hue,vec3(1.,.797,.454),smoothstep(.58,.66,fuel));
  float alpha=mask*(.54+.34*smoothstep(.08,.54,fuel));
  alpha*=smoothstep(0.,.07,y)*(1.-smoothstep(.76,.98,y));
  gl_FragColor=vec4(mix(hue,vec3(.18,.19,.26),mist),alpha);
}`;
