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
  shrub = D.CreateIcoSphere({ radius: 0.5, subdivisions: 1, flat: true }),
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
export function bake() {
  let groups = new Map();
  for (let o of pending) {
    let { data, name, position: p, scaling: s, m, solid, parent, action } = o;
    let key = action
      ? o
      : parent ||
        (o.grove ? "grove/"+Math.floor(p.x/26)+"/"+Math.floor(p.z/26) : null) ||
        (p.z < -64 || p.z >= 192
          ? "valley/" + Math.floor(p.z / 64) + "/far"
          : null) ||
        [
          Math.floor(p.x / 13),
          Math.floor(p.z / 13),
          o.landscape || p.y > 10 || s.length() > 22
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
      solids.push({ name, p, h: s.scale(0.5), seat: action });
    for (let i of data.indices) g.indices.push(i + base);
    for (let i = 0; i < data.positions.length; i += 3) {
      Vec.FromArrayToRef(data.positions, i, v);
      v.multiplyInPlace(s).rotateByQuaternionToRef(q, v);
      g.positions.push(v.x + p.x, v.y + p.y, v.z + p.z);
      Vec.FromArrayToRef(data.normals, i, v);
      v.rotateByQuaternionToRef(q, v);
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
        mesh.addLODLevel(key.endsWith("detail") ? 32 : 93, null);
    }
  }
  pending = [];
}
export function renderer(s) {
  scene = s;
  mat = new B.ShaderMaterial(
    "Town dusk",
    scene,
    { vertexSource: vertex, fragmentSource: fragment },
    {
      attributes: ["position", "normal", "uv", "uv2", "color"],
      uniforms: ["world", "worldViewProjection", "eye", "walker", "clock"],
      samplers: ["grain"],
    },
  );
  mat.backFaceCulling = false;
  const grain=textures(scene);
  mat.setTexture("grain",grain);
  const sky=B.MeshBuilder.CreateSphere("Blue hour",{segments:10,diameter:2},scene);
  sky.isPickable=false;
  sky.infiniteDistance=true;
  const dusk=new B.ShaderMaterial("Dusk",scene,{vertexSource:duskVertex,fragmentSource:duskFragment},
    {attributes:["position"],uniforms:["worldViewProjection","clock"],samplers:["grain"]});
  dusk.backFaceCulling=false;
  dusk.disableDepthWrite=true;
  dusk.setTexture("grain",grain);
  sky.material=dusk;
  return (time, pos) =>{
    dusk.setFloat("clock",time);
    return mat
      .setVector3("eye", scene.activeCamera.position)
      .setVector3("walker", pos)
      .setFloat("clock", time);
  };
}
const vertex = `precision highp float;
attribute vec3 position,normal;attribute vec2 uv,uv2;attribute vec4 color;
uniform mat4 world,worldViewProjection;
varying vec4 tint,coords;varying vec3 P,N;
void main(){P=(world*vec4(position,1.)).xyz;N=mat3(world)*normal;coords=vec4(uv,uv2);tint=color;gl_Position=worldViewProjection*vec4(position,1.);}`;
const fragment = `precision highp float;
varying vec4 tint,coords;varying vec3 P,N;uniform vec3 eye,walker;uniform float clock;uniform sampler2D grain;
float poolLight(vec3 d){return exp2(-dot(d,d)*.49);}
float nave(vec3 p){return (1.-smoothstep(4.55,4.78,abs(p.x)))*smoothstep(72.25,73.4,p.z)*(1.-smoothstep(89.5,90.,p.z))*(1.-smoothstep(7.8,8.8,p.y));}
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
                    float moss = smoothstep(.265,.415,value);
                    color *= mix(vec3(1.29,1.08,.96), vec3(.82,1.,.76),moss);
                }
            }
// World-space grain stays the same size on a blade and a mature tree.
if(coords.w>5.5 || (coords.w>3.5 && coords.w<4.5)){
 vec2 leafPlane=P.xz+P.y*vec2(.61,.87);
 float clump=texture2D(grain,leafPlane*.29).a;
 vec2 crossPlane=P.zy+P.x*vec2(-.43,.82);
 float leaves=texture2D(grain,crossPlane*.69).a;
 float tuft=texture2D(grain,leafPlane*vec2(1.45,.61)).a;
 if(coords.w>5.5){
  float sun=smoothstep(.36,.8,clump*.4+tuft*.25+leaves*.35);
  color=tint.rgb*mix(vec3(.51,.64,.65),vec3(1.49,1.35,1.08),sun)*(.56+.46*tuft+.31*leaves);
 }else{
  color=mix(color,tint.rgb*vec3(.83,.91,.72),.34);
  color*=mix(vec3(.76,.87,.71),vec3(1.18,1.12,.91),smoothstep(.29,.89,tuft));
 }
}
            vec3 p=P;
            float side=step(0.,p.x);
            vec3 lampOffset=vec3(abs(p.x)-3.6,p.y-1.85,fract((p.z-4.58-side*8.)/14.+.5)*14.-7.);
            float warmth=exp2(-dot(lampOffset,lampOffset)*.59)*smoothstep(0.,3.,p.z)*(1.-smoothstep(46.,51.,p.z));
            // Continuous local illumination independent of per-object light selection.
            vec3 room = vec3(-6.4,1.7,6.48);
            if (p.x>0.) room = p.z<23. ? vec3(6.5,1.7,14.48) : vec3(14.,1.7,31.48);
            float interior = poolLight((p-room)*vec3(.73,1.,.68));
            float candles = poolLight(p-vec3(-13.,1.4,17.6));
            float gateZ = p.z<28. ? .9 : 56.9;
            float gates = poolLight(p-vec3(3.18,2.06,gateZ));
            float path = poolLight(p-vec3(4.,1.7,60.))+poolLight(p-vec3(4.,1.7,62.9));
            float portal = poolLight(vec3(abs(p.x)-1.92,p.y-2.3,p.z-71.43));
            warmth += interior*.94+candles+gates+path*.67+portal;
            if(p.x < -8.) warmth+=poolLight(p-vec3(-20.36,1.85,18.54))+.8*poolLight(p-vec3(-11.2,2.11,44.39));
            float cloister=poolLight(p-vec3(-7.45,1.75,82.4))
                +.48*poolLight(p-vec3(-14.4,1.7,91.3));
            float pavement=step(.82,abs(normal.y))*(1.-smoothstep(.02,.28,p.y));
            vec3 amberSpill=vec3(1.68,.79,.31);
            float lateral=abs(sin(p.x*8.2+p.z*4.3));
            float groundGlint=pavement*warmth*smoothstep(.5,.93,lateral)*.14;
            warmth+=cloister*.96+.53*poolLight(p-vec3(32.9,1.62,91.4));
 if(p.x < -21.){
   warmth+=1.4*poolLight((p-vec3(-25.,1.,80.8))*vec3(.68,.75,.8))
   +.65*poolLight((p-vec3(-25.,1.,76.1))*vec3(.6,1.,1.))
   +.67*poolLight((p-vec3(-25.,1.,86.6))*vec3(.55,1.,1.));
 }
 if(p.x < -28. && p.z>43.){
  warmth+=.98*poolLight((p-vec3(-34.,2.2,50.))*vec3(.72,.75,.62))
    +.78*poolLight(p-vec3(-39.,4.4,111.))+.93*poolLight(p-vec3(-30.,3.4,111.3));
 }
 if(p.x>40.) warmth+=poolLight((p-vec3(51.6,2.35,20.5))*vec3(.72,.78,.65))
  +poolLight(p-vec3(57.9,1.38,76.3))+poolLight(p-vec3(60.,1.38,18.03));
 if(p.z<0.) warmth+=poolLight(p-vec3(-12.,1.38,-1.67))+.85*poolLight(p-vec3(-30.,2.39,-16.3));
 if(p.y>14.) warmth+=poolLight(vec3(abs(p.x-39.)-2.31,p.y-17.16,p.z-129.26));
            float inNave=nave(p);
            float altarFlames = poolLight(p-vec3(-.96,1.44,87.31))+poolLight(p-vec3(.96,1.44,87.31));
            float votive = poolLight(p-vec3(-3.17,1.34,76.12));
            float flicker=.96+.04*sin(clock*8.8)+.025*sin(clock*14.1);
            float localFlames=(altarFlames*.71+votive*.88)*flicker;
            warmth=mix(warmth,localFlames,inNave);
            groundGlint*=1.-inNave;
vec3 daylight=vec3(.52,.53,.65)+vec3(.28,.27,.25)*max(0.,dot(normal,normalize(vec3(.55,.6,-.5))));
vec3 result=color*mix(daylight*mix(1.,.43,inNave)+(warmth+groundGlint)*amberSpill,vec3(1.),glow);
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
 float fresnel=pow(1.-clamp(normalize(eye-p).y,0.,1.),3.);
 result=mix(water,sky,.23+.65*fresnel)+(n-.57)*vec3(.15,.19,.23);
 result+=vec3(.32,.36,.39)*smoothstep(.815,.975,n)*(1.-smoothstep(8.,30.,distance(p,eye)));
 // Shade the water beneath the two crossings.
 float shade=min(abs(q.y-36.6)-1.32,abs(q.y-69.)-1.83);
 result*=mix(.41,1.,smoothstep(-.35,1.25,shade+.28*(n-.5)));
}
float d=distance(P,eye),haze=(1.-exp2(-max(0.,d-5.)*.021))*(1.-.92*inNave*nave(eye));
gl_FragColor=vec4(mix(result,mix(vec3(.17,.19,.26),vec3(.259,.278,.357),smoothstep(18.,94.,d)),haze),1.);}`;
// A stationary blue hour, with two slowly separating layers of cloud.
const duskVertex=`precision highp float;
attribute vec3 position;
uniform mat4 worldViewProjection;
varying vec3 ray;
void main(){
  ray=position;
  gl_Position=worldViewProjection*vec4(position,1.);
  gl_Position.z=gl_Position.w*.999999;
}`;
const duskFragment=`precision highp float;
varying vec3 ray;
uniform float clock;
uniform sampler2D grain;
float cloud(vec2 p){return texture2D(grain,p).a;}
void main(){
  vec3 d=normalize(ray);
  float h=max(0.,d.y);
  vec3 fog=vec3(.259,.278,.357);
  vec3 light=normalize(vec3(-.76,.186,.61));
  float a=max(0.,dot(d,light));
  vec3 color=mix(vec3(.52,.487,.535),vec3(.135,.175,.29),smoothstep(.015,.68,h));
  color+=vec3(.32,.166,.071)*pow(a,11.);
  float radius=length(d-light);
  color+=vec3(.43,.385,.285)*(1.-smoothstep(.018,.021,radius));
  vec2 uv=d.xz/(h+.16)*vec2(.11,.18);
  vec2 drift=vec2(clock/3600.,0.);
  float low=cloud(uv+drift)*.65+cloud(uv*2.27+drift+vec2(.21,.42))*.35;
  float high=cloud(uv*vec2(1.5,3.8)+drift*2.)*.74+cloud(uv*6.+drift*2.)*.26;
  color=mix(color,vec3(.64,.60,.66),smoothstep(.58,.79,high)*.38);
  vec3 shade=mix(vec3(.395,.393,.47),vec3(.215,.244,.327),smoothstep(.55,.78,low));
  shade+=vec3(.22,.123,.082)*pow(a,6.)*(1.-smoothstep(.53,.67,low));
  color=mix(color,shade,smoothstep(.508,.663,low)*.91);
  color=mix(fog,color,smoothstep(.0,.17,h));
  gl_FragColor=vec4(color,1.);
}`;
