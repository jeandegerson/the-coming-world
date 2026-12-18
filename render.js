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
    layer:
      pattern < 0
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
  mat,
  pending = [];
export const solids = [],
  targets = [];
const cube = D.CreateBox({ size: 1 }),
  sphere = D.CreateSphere({ segments: 4, diameter: 1 }),
  one = V(1, 1, 1);
export function Joint(parent, name, position) {
  let o = new B.TransformNode(name, scene);
  o.parent = parent;
  o.position = position;
  return o;
}
function geometry(data, name, position, scaling, m, solid, parent) {
  let o = { data, name, position, scaling, m, solid, parent, rotation: V() };
  pending.push(o);
  return o;
}
export function Block(name, p, s, m, solid = false, parent = null) {
  return geometry(cube, name, p, s, m, solid, parent);
}
export function Oval(name, parent, p, s, m) {
  return geometry(sphere, name, p, s, m, false, parent);
}
export function Beam(name, a, b, t, m) {
  let d = b.subtract(a),
    o = Block(name, a.add(b).scale(0.5), V(t, d.length(), t), m);
  o.rotation = Q.FromUnitVectorsToRef(
    Vec.Up(),
    d.normalize(),
    new Q(),
  ).toEulerAngles();
}
export function Pyramid(name, x, y, z, w, h, m) {
  let o = geometry(
    D.CreateCylinder({
      diameterTop: 0,
      diameterBottom: w * Math.SQRT2,
      height: h,
      tessellation: 4,
    }),
    name,
    V(x, y + h / 2, z),
    one,
    m,
  );
  o.rotation.y = Math.PI / 4;
}
export function custom(name, verts, indices, m) {
  let positions = verts.flatMap((v) => v.asArray()),
    normals = [];
  D.ComputeNormals(positions, indices, normals);
  return geometry({ positions, indices, normals }, name, V(), one, m);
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
// Apply a site transform after modelling, before spatial batching.
export function frontage(x, z, w, d, build) {
  const start = pending.length;
  build();
  for (const o of pending.slice(start)) {
    o.position = V(
      x + (o.position.x - x) * w,
      o.position.y,
      z + (o.position.z - z) * d,
    );
    o.stretch = V(w, 1, d);
  }
}
export function precinct(build) {
  const start = pending.length;
  build();
  for (const o of pending.slice(start))
    if (!o.parent) {
      o.position = V(
        -1.5 * o.position.x,
        o.position.y,
        72 + (o.position.z - 72) * 1.55,
      );
      o.precinct = true;
    }
}
export function bake() {
  plantBatches();
  let groups = new Map();
  for (let o of pending) {
    let { data, name, position: p, scaling: s, m, solid, parent, action } = o;
    if (name === "Wall core") {
      solids.push({ name, p, h: s.scale(0.5) });
      continue;
    }
    let key = action
      ? o
      : parent ||
        [
          Math.floor(p.x / (o.land ? 84 : 36)),
          Math.floor(p.z / (o.land ? 84 : 36)),
          o.land || p.y > 10 || s.length() > 22
            ? "far"
            : s.length() < 0.64
              ? "detail"
              : "near",
        ].join("/");
    if (!groups.has(key))
      groups.set(key, {
        positions: [],
        indices: [],
        normals: [],
        uvs: [],
        colors: [],
        uvs2: [],
        parent,
        o,
      });
    let g = groups.get(key),
      base = g.positions.length / 3,
      q = Q.FromEulerVector(o.rotation),
      v = V();
    if (solid && !action?.sku)
      solids.push({
        name,
        p,
        h: o.stretch
          ? s.multiply(o.stretch).scale(0.5)
          : o.precinct
            ? s.multiply(V(0.75, 0.5, 0.775))
            : s.scale(0.5),
        seat: action,
      });
    for (let i of data.indices) g.indices.push(i + base);
    for (let i = 0; i < data.positions.length; i += 3) {
      Vec.FromArrayToRef(data.positions, i, v);
      v.multiplyInPlace(s).rotateByQuaternionToRef(q, v);
      if (o.stretch) v.multiplyInPlace(o.stretch);
      if (o.precinct) {
        v.x *= -1.5;
        v.z *= 1.55;
      }
      g.positions.push(v.x + p.x, v.y + p.y, v.z + p.z);
      Vec.FromArrayToRef(data.normals, i, v);
      v.rotateByQuaternionToRef(q, v);
      if (o.precinct) {
        v.x /= -1.5;
        v.z /= 1.55;
        v.normalize();
      }
      g.normals.push(v.x, v.y, v.z);
      g.colors.push(...m.color, m.Glow || 0);
      g.uvs2.push(m.WorldScale || 0, m.River ? -1 : m.layer);
      g.uvs.push(
        data.uvs?.[(i / 3) * 2] || 0,
        data.uvs?.[(i / 3) * 2 + 1] || 0,
      );
    }
  }
  for (let [key, g] of groups) {
    let mesh = new B.Mesh(g.o.name, scene),
      data = new D();
    for (let k of ["positions", "indices", "normals", "uvs", "uvs2", "colors"])
      data[k] = g[k];
    data.applyToMesh(mesh);
    mesh.material = mat;
    mesh.parent = g.parent;
    mesh.isPickable = !!g.o.action;
    if (g.o.action) {
      g.o.mesh = mesh;
      mesh.metadata = g.o.action;
      targets.push(g.o);
    }
    if (!g.parent) {
      mesh.freezeWorldMatrix();
      if (typeof key === "string" && !key.endsWith("far"))
        mesh.addLODLevel(key.endsWith("detail") ? 50 : 173, null);
    }
  }
  pending = [];
}
// Editor-only grouping keeps movable pieces out of static world batches.
export const sites = [];
let mapTexture, groveMaterial;
export function site(kind, x, z, build) {
  if (!mapTexture) return build();
  const start = pending.length;
  build();
  const root = Joint(null, kind, V(x, 0, z));
  for (const o of pending.slice(start)) {
    o.position = o.position.subtract(root.position);
    o.parent = root;
    o.solid = false;
  }
  sites.push({ kind, x, z, root });
  return root;
}
export function lighting(aerial, light) {
  for (const m of [mat, groveMaterial])
    if (m) m.setFloat("aerial", +aerial).setFloat("day", light);
}
const mapHeader = `uniform sampler2D relief;uniform float aerial,day;
vec4 paint(vec2 p){return texture2D(relief,(p+vec2(442.5,512.5))/1024.);}
float rise(vec2 p){return (paint(p).r*255.-128.)*.125;}`;
function painted(src) {
  if (!mapTexture) return src;
  return src
    .replace("precision highp float;", "precision highp float;" + mapHeader)
    .replace(
      "uniform mat4 world,worldViewProjection;",
      "uniform mat4 world,worldViewProjection,viewProjection;",
    )
    .replace("N=mat3(world)", "P.y+=rise(P.xz);N=mat3(world)")
    .replace(
      "gl_Position=worldViewProjection*vec4(position,1.);",
      "gl_Position=viewProjection*vec4(P,1.);",
    )
    .replace(
      "vec3 n=normalize(mat3(tree)",
      "point.y+=rise(point.xz);vec3 n=normalize(mat3(tree)",
    )
    .replace(
      "gl_Position=viewProjection*point;",
      "shade=mix(shade,hue*light,aerial)*day;gl_Position=viewProjection*point;",
    )
    .replace(
      "gl_FragColor=vec4(mix(result",
      `
 if(coords.z>0. && axis.y>.67 && coords.z<=.32){
 vec4 ink=paint(P.xz);
 if(ink.a<1. && P.y-rise(P.xz)<.09){
 float grainValue=texture2D(grain,P.xz*.31).r;
 result=mix(result,vec3(.58,.52,.46)*grainValue,1.-ink.a);
 }
 result=mix(result,vec3(.49,.355,.218)*(.85+.36*color.r),smoothstep(.18,.8,ink.g));
 result=mix(result,vec3(.12,.31,.405)+.05*sin(P.z*3.+clock*2.+sin(P.x)),smoothstep(.18,.8,ink.b));
 if(aerial>.5)result*=1.+.24*(rise(P.xz+vec2(1.,1.))-rise(P.xz-vec2(1.,1.)));
 }
 result*=day;haze*=1.-aerial;
 gl_FragColor=vec4(mix(result`,
    );
}
export function renderer(s, texture = null) {
  mapTexture = texture;
  scene = s;
  mat = new B.ShaderMaterial(
    "Town dusk",
    scene,
    { vertexSource: painted(vertex), fragmentSource: painted(fragment) },
    {
      attributes: ["position", "normal", "uv", "uv2", "color"],
      uniforms: [
        ...(texture ? ["day", "aerial", "viewProjection"] : []),
        "world",
        "worldViewProjection",
        "eye",
        "walker",
        "clock",
      ],
      samplers: texture ? ["grain", "relief"] : ["grain"],
    },
  );
  if (texture) mat.setTexture("relief", texture);
  mat.backFaceCulling = false;
  mat.setTexture("grain", textures(scene));
  return (time, pos) =>
    mat
      .setVector3("eye", scene.activeCamera.position)
      .setVector3("walker", pos)
      .setFloat("clock", time);
}
const vertex = `precision highp float;
attribute vec3 position,normal;attribute vec2 uv,uv2;attribute vec4 color;
uniform mat4 world,worldViewProjection;
varying vec4 tint,coords;varying vec3 P,N;
void main(){P=(world*vec4(position,1.)).xyz;N=mat3(world)*normal;coords=vec4(uv,uv2);tint=color;gl_Position=worldViewProjection*vec4(position,1.);}`;
const fragment = `precision highp float;
varying vec4 tint,coords;varying vec3 P,N;uniform vec3 eye,walker;uniform float clock;uniform sampler2D grain;
float poolLight(vec3 d){return exp2(-dot(d,d)*.49);}
float nave(vec3 p){p.x/=-1.5;p.z=72.+(p.z-72.)/1.55;return (1.-smoothstep(4.55,4.78,abs(p.x)))*smoothstep(72.25,73.4,p.z)*(1.-smoothstep(89.5,90.,p.z))*(1.-smoothstep(7.8,8.8,p.y));}
vec3 sampleTint(vec2 uv){
 vec4 t=texture2D(grain,uv)*1.635;float l=coords.w;
 return tint.rgb*(l<.5?1.:l<1.5?t.x:l<2.5?t.y:l<3.5?t.z:l<4.5?t.w:mix(1.,t.w,.48));}
void main(){
 vec3 normal=normalize(N),axis=abs(normal);float scale=coords.z,glow=tint.a;
 vec2 uv=scale>0.?(axis.y>max(axis.x,axis.z)?P.xz:axis.x>axis.z?P.zy:P.xy)*scale:coords.xy;
 vec3 color=sampleTint(uv);
if(scale>0.) {
vec2 plane = P.xz + P.y * vec2(.3,.73);
                vec3 weather = sampleTint( plane * .063).rgb;
                float value = dot(weather,vec3(.3,.55,.15));
                color *= .65 + value * .92;
                if (scale > .25 && scale < .4)
                {
                    color = mix(color, weather,.24);
                    color *= mix(vec3(.68,.63,.59),vec3(1.16,1.04,.94),smoothstep(.17,.52,value));
                }
                if(P.y < .09){
                    vec2 foot=(P.xz-walker.xz)*vec2(1.55,1.2);
                    color*=.38+.62*smoothstep(0.,.9,dot(foot,foot));
                }
                if (scale < .2)
                {
                    float moss = smoothstep(.22,.46,value);
                    color = mix(color, tint.rgb, .47)*mix(vec3(1.05,1.,.93), vec3(.84,1.,.78),moss);
                }
            }
            vec3 p=P;
            float side=step(0.,p.x);
            vec3 lampOffset=vec3(abs(p.x)-3.6,p.y-1.85,fract((p.z-4.58-side*8.)/14.+.5)*14.-7.);
            float warmth=poolLight(p-vec3(-21.,2.41,5.))+poolLight(p-vec3(3.,2.41,-17.));
            // Continuous local illumination independent of per-object light selection.
            vec3 room = vec3(-27.5,1.7,4.48);
            if(p.z>20.) room = p.x<0.?vec3(-27.,1.7,38.48):vec3(24.,1.7,31.48);
            float interior = poolLight((p-room)*vec3(.73,1.,.68));
            float candles = poolLight(p-vec3(-18.,2.41,19.));
            float gateZ = p.z<28. ? -71.1 : 134.9;
            float gates = poolLight(p-vec3(p.z<28.?3.18:-13.82,2.06,gateZ));
            float path = poolLight(p-vec3(2.,2.41,52.))+poolLight(p-vec3(19.,2.41,25.));
            p.x/=-1.5;p.z=72.+(p.z-72.)/1.55;
 float portal = poolLight(vec3(abs(p.x)-1.92,p.y-2.3,p.z-71.43));
            warmth += interior*.94+candles+gates+path*.67+portal;
            float cloister=poolLight(p-vec3(-7.45,1.75,82.4))
                +.48*poolLight(p-vec3(-14.4,1.7,91.3));
            float pavement=step(.82,abs(normal.y))*(1.-smoothstep(.02,.28,p.y));
            vec3 amberSpill=vec3(1.68,.79,.31);
            float lateral=abs(sin(p.x*8.2+p.z*4.3));
            float groundGlint=pavement*warmth*smoothstep(.5,.93,lateral)*.14;
            warmth+=cloister*.96+.53*poolLight(p-vec3(22.1,1.62,91.4));
            float inNave=nave(P);
            float altarFlames = poolLight(p-vec3(-.96,1.44,87.31))+poolLight(p-vec3(.96,1.44,87.31));
            float votive = poolLight(p-vec3(-3.17,1.34,76.12));
            float flicker=.96+.04*sin(clock*8.8)+.025*sin(clock*14.1);
            float localFlames=(altarFlames*.71+votive*.88)*flicker;
            warmth=mix(warmth,localFlames,inNave);
            groundGlint*=1.-inNave;
vec3 daylight=vec3(.52,.53,.65)+vec3(.28,.27,.25)*max(0.,dot(normal,normalize(vec3(.55,.6,-.5))));
vec3 result=color*mix(daylight*mix(1.,.43,inNave)+(warmth+groundGlint)*amberSpill,vec3(1.),glow);
if(coords.w<0.){
 float current=.5+.5*sin(p.z*4.9+sin(p.x*2.3+p.z*.36)*1.8+clock*2.4);
 float streak=pow(.5+.5*sin(p.x*10.4+sin(p.z*1.12+clock*.8)*1.85),7.);
 float fresnel=pow(1.-clamp(normalize(eye-p).y,0.,1.),3.);
 result=color*(.32+current*.31+fresnel*.28)+vec3(.14,.19,.22)*streak*current*.45;
}
float d=distance(P,eye),haze=(1.-exp2(-max(0.,d-5.)*.0105))*(1.-.92*inNave*nave(eye));
haze=mix(haze,1.,smoothstep(172.,275.,d));
gl_FragColor=vec4(mix(result,mix(vec3(.17,.19,.26),vec3(.259,.278,.357),smoothstep(18.,94.,d)),haze),1.);}`;
// Shared low-poly templates are baked once per cell to avoid per-tree draw calls.
const leaf = D.CreatePolyhedron({ type: 3, size: 0.5 }),
  fir = D.CreateCylinder({
    diameterTop: 0,
    diameterBottom: 1,
    height: 1,
    tessellation: 6,
  });
export function foliage(p, s, m, cone = false) {
  const o = geometry(cone ? fir : leaf, "Canopy", p, s, m, false, null);
  o.rotation.y = p.x * 4.31;
  return o;
}

// Draw repeated foliage and masonry by cell. The vertex shader shades these
// small, flat faces once per vertex instead of running interior lighting.
function plantBatches() {
  if (!scene.getEngine().getCaps().instancedArrays) return;
  const cells = new Map();
  pending = pending.filter((o) => {
    if (o.parent) return true;
    if (
      ![
        "Canopy",
        "Bole",
        "Merlon",
        "Furrow",
        "Reeds",
        "Bough",
        "Windfall",
      ].includes(o.name)
    )
      return true;
    const p = o.position;
    const key = [
      Math.floor(p.x / 60),
      Math.floor(p.z / 60),
      o.data === cube ? 0 : o.data === fir ? 1 : 2,
    ].join("/");
    if (!cells.has(key))
      cells.set(key, { matrices: [], colors: [], data: o.data });
    const c = cells.get(key);
    const matrix = B.Matrix.Compose(
      o.scaling,
      Q.FromEulerVector(o.rotation),
      p,
    );
    c.matrices.push(...matrix.asArray());
    c.colors.push(...o.m.color);
    if (o.solid) solids.push({ name: o.name, p, h: o.scaling.scale(0.5) });
    return false;
  });
  if (!cells.size) return;
  const grove = new B.ShaderMaterial(
    "Orchard",
    scene,
    {
      vertexSource: painted(`precision highp float;
 attribute vec3 position,normal,hue;
 attribute vec4 world0,world1,world2,world3;
 uniform mat4 viewProjection;
 uniform vec3 cameraPosition;
 varying vec3 shade;
 void main(){
 mat4 tree=mat4(world0,world1,world2,world3);
 vec4 point=tree*vec4(position,1.);
 vec3 n=normalize(mat3(tree)*normal);
 float d=distance(cameraPosition,point.xyz);
 vec3 light=vec3(.50,.52,.62)+vec3(.31,.29,.26)*max(0.,dot(n,normalize(vec3(.55,.6,-.5))));
 shade=mix(hue*light,mix(vec3(.17,.19,.26),vec3(.259,.278,.357),smoothstep(18.,94.,d)),1.-exp2(-max(0.,d-5.)*.0105));
 shade=mix(shade,vec3(.259,.278,.357),smoothstep(172.,275.,d));
 gl_Position=viewProjection*point;
 }`),
      fragmentSource: `precision highp float; varying vec3 shade; void main(){gl_FragColor=vec4(shade,1.);}`,
    },
    {
      attributes: ["position", "normal", "hue"],
      uniforms: [
        "viewProjection",
        "cameraPosition",
        ...(mapTexture ? ["day", "aerial"] : []),
      ],
      samplers: mapTexture ? ["relief"] : [],
    },
  );
  if (mapTexture) {
    groveMaterial = grove;
    grove.setTexture("relief", mapTexture);
  }
  grove.backFaceCulling = false;
  const crown = D.CreatePolyhedron({ type: 1, size: 0.51 });
  for (const c of cells.values()) {
    const mesh = new B.Mesh("Hedgerow", scene);
    c.data.applyToMesh(mesh);
    mesh.material = grove;
    mesh.isPickable = false;
    mesh.thinInstanceSetBuffer(
      "matrix",
      new Float32Array(c.matrices),
      16,
      true,
    );
    mesh.thinInstanceSetBuffer("hue", new Float32Array(c.colors), 3, true);
    mesh.freezeWorldMatrix();
    // Keep the same transforms, hues and silhouettes with fewer faces.
    if (c.data === leaf) {
      const distant = new B.Mesh("Distant canopy", scene);
      crown.applyToMesh(distant);
      distant.material = grove;
      distant.isPickable = false;
      distant.thinInstanceSetBuffer(
        "matrix",
        new Float32Array(c.matrices),
        16,
        true,
      );
      distant.thinInstanceSetBuffer("hue", new Float32Array(c.colors), 3, true);
      distant.freezeWorldMatrix();
      mesh.addLODLevel(130, distant);
    }
  }
}
