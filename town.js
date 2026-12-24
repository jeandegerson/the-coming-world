import {appearance as characterLook,COLORS,SKINS,HAIR} from "./identity.js";
import {MILL,buildMill,millHeight,inMill,BAKER,bakeryCount,bakerPhase} from "./mill.js";
import {terrainTint} from "./landscape.js";
import {PROPERTIES,propertyByDoor,gardenByHouse,INN_ROOMS} from "./housing-spec.js";
import {frontage,commons,landings,churchyardClearing} from "./village.js";
import {buildWood} from "./longwood.js";
import {H,ground,brook,width as brookWidth,water as brookWater} from "./woodmap.js";
import {walkHeight,westTrack,channel as alpineChannel,streamWidth as alpineWidth,streamSurface as alpineWater} from "./alp.js";
import {buildMarches, marchHeight} from "./marches.js";
import { buildCountry, countryHeight, inYard, onPier } from "./countryside.js";
import {
  V,
  building,
  Joint,
  firelight,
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
export function figureMaterials() {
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

}
export function town(){
  figureMaterials();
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
    terrain, door, fireplace,
  });

  buildWood({stone,paving,plaster,timber,roof,iron,amber,grain,sage,spruce,linen,leather,madder,RegisterSeat,sheet,terrain,earth,door,fireplace,logFire,Taper});
  buildMarches({sheet,terrain,earth,timber,stone,iron,amber,RegisterSeat,grain,linen,madder,plaster,paving,leather,door,fireplace,Taper,SaleObject,bells});
  commons({timber,stone,linen,iron,madder,sage,grain,leather,spruce,paving,roof,earth,sheet,terrain,RegisterSeat,RiverCenter,riverWidth,waterLevel});
  SpawnResident(-2.2, 0.08, [92, 61, 54, 255]);
  SpawnResident(2.4, 0.47, [58, 67, 77, 255]);
  SpawnResident(-1.1, 0.78, [77, 74, 50, 255]);
  for(const property of PROPERTIES.filter(p=>p.style)) PrivateCottage(property);
  for(const property of PROPERTIES.filter(p=>p.existing)) PrivateGardenFence(gardenByHouse(property.id));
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
  const cell=home!=null && home>=19 && home<24,gardenDoor=!!propertyByDoor(id)?.property;
  const guest=INN_ROOMS.some(r=>r.id===id),width=guest?.94:cell?1.46:side?1.59:1.5,height=guest?1.96:cell?2.32:side?1.96:2.3;
  // Keep the stair-side jamb clear throughout the swing.
  const reverse=!!side && !cell;
  const hinge=Joint(null,"Oak door",V(x-(side?0:width/2),y,z+(side?(reverse?1:-1)*width/2:0)));
  hinge.renderRadius=width+height+1;
  const leaf=Block("Plank door",V(width/2,height/2,0),V(width,height,.09),timber,false,hinge);
  if(id)leaf.action={door:id};
  for(const s of [-1,1]){
    for(let j=1;!gardenDoor&&j<6;j++)Block("Board seam",V(j*width/6,height/2,s*.046),V(.012,height,.009),leather,false,hinge);
    for(const h of gardenDoor?[.30]:[.27,height-.27])Block("Strap",V(.43,h,s*.06),V(.86,.075,.024),iron,false,hinge);
    if(gardenDoor)Block("Latch",V(width-.18,1,s*.085),V(.11,.055,.11),grain,false,hinge);
    else Oval("Latch",hinge,V(width-.18,1,s*.085),V(.11,.12,.1),grain);
  }
  if(propertyByDoor(id))for(const s of [-1,1]){
    Block("Door lock plate",V(width-.19,.79,s*.064),V(.16,.18,.026),iron,false,hinge);
    Block("Door key hole",V(width-.19,.824,s*.081),V(.041,.041,.011),leather,false,hinge);
    if(!gardenDoor)Block("Door key slot",V(width-.19,.784,s*.082),V(.025,.077,.012),leather,false,hinge);
  }
  hinge.rotation.y=side?(reverse?1:-1)*Math.PI/2:0;
  doors.push({id,home,x,y,z,side,width,hinge,reverse,open:0});
}
export function updateDoors(dt,state,homes,player,peers){
  const visitors=peers.size?Array.from(peers.values(),a=>a.f?.root.position):[];
  for(const d of doors){
    const {x,y,z,side,home,id,hinge}=d;
    const near=(p,r)=>p && Math.abs(p.y-y)<1.75 && (x-p.x)**2+(z-p.z)**2<r*r;
    const w=home==null?null:homes[home]?.worker;
    // Private property doors honor the authoritative latch/lock state.
    // A passing NPC must never silently unlatch a player's locked door.
    const property=propertyByDoor(id);
    const crossing=id && !property && people.some(a=>near(a.position,1.05));
    let open=id?(property&&state.doors?.[id]===undefined?!property.property&&!property.y:!!state.doors?.[id]):!w || near(w.f.root.position,1.85);
    const inFrame=p=>p && Math.abs(p.y-y)<1.7 && Math.abs(p.x-x)<(side?.32:1) && Math.abs(p.z-z)<(side?1:.32);
    if(crossing || (d.open>.8 && (inFrame(player) || visitors.some(inFrame))))open=true;
    // An occupied threshold stays clear until visitors can leave safely.
    if(w && !id){
      const h=homes[home];
      const inside=p=>p && (h.w?Math.abs(p.x-h.x)<h.w/2 && Math.abs(p.z-h.z)<h.d/2:h.cell
        ? p.x>=-34.4 && p.x<x && Math.abs(p.z-z)<1.93
        : Math.abs(p.x-h.x)<(side?2.23:2.6) && Math.abs(p.z-h.z)<(side?2.9:h.z-z-.01));
      if(inside(player)||visitors.some(inside))open=true;
    }
    d.open=approach(d.open,+open,dt*3.6);
    hinge.rotation.y=(d.reverse?1:-1)*(side?1+side*d.open:d.open)*Math.PI/2;
  }
}
export function doorBlocks(p,r){
  return doors.some(d=>d.open<.82 && Math.abs(p.y-d.y)<1.7 &&
    Math.abs(p.x-d.x)<r+(d.side?.06:d.width/2) &&
    Math.abs(p.z-d.z)<r+(d.side?d.width/2:.06));
}
// Local depth points into the room. The hood and stack share the same axis.
export const fires=[];
export function feedLog(id,now){
  const fire=fires[id];
  if(!fire || (fire.start!=null && now-fire.start<12000))return false;
  fire.start=now;
  return true;
}
export function burnLogs(now){
  for(const fire of fires){
    if(fire.start==null)continue;
    const t=(now-fire.start)/1000,log=fire.log;
    const u=Math.min(1,t/.48);
    log.position.copyFrom(fire.p);
    log.position.y+=.19*(1-u*u);
    log.scaling.setAll(Math.max(0,Math.min(1,(12-t)/5)));
    log.setEnabled(t<12);
    if(t>=12)fire.start=null;
  }
}
function logFire(x,y,z,side,scale=1){
  const bark=Surface("Charred oak",[64,37,24],1);
  const ember=Surface("Coal fissures",[208,59,16],-1);
  ember.Glow=.75;
  const at=(u,v,h)=>V(x+(side?side*v:u)*scale,y+h*scale,z+(side?u:-v)*scale);
  for(let j=0;j<3;j++){
    const v=(j-1)*.114,h=.065+(j===1?.087:0);
    const a=at(-.39+j*.023,v-.024,h),b=at(.35+j*.017,v+.024,h);
    Beam("Split oak",a,b,.113*scale,bark);
    for(const p of [a,b])Oval("End grain",null,p,V(.094,.094,.094).scale(scale),leather);
    Beam("Glowing split",at(-.29,v+.059,h+.037),at(.23,v+.094,h+.04),.017*scale,ember);
  }
  const id=fires.length;
  const p=at(0,.105,.23),log=Joint(null,"Fresh billet",p.clone());
  log.rotation.y=side?Math.PI/2+.22:.22;
  Block("Oak billet",V(),V(.69*scale,.096,.1),timber,false,log);
  for(const s of [-1,1])Block("Cut end",V(s*.345*scale,0,0),V(.005,.078,.082),grain,false,log);
  log.setEnabled(false);
  const rack=Joint(null,"Cooking grate",p.add(V(0,.069,0)));
  rack.rotation.y=side?Math.PI/2:0;
  for(const dz of [-.106,0,.106])
    Block("Iron rail",V(0,0,dz),V(.61,.021,.023),iron,false,rack);
  for(const dx of [-.26,.26])
    Block("Grate support",V(dx,-.022,0),V(.029,.039,.32),iron,false,rack);
  rack.setEnabled(false);
  fires.push({log,p,rack});
  firelight(null,at(0,.02,.115),scale*.82,side);
  const grate=Block("Grate",at(0,.04,.008),side?V(.32,.027,.66):V(.66,.027,.32),iron);
  grate.action={fire:id};
  for(let i=0;i<5;i++){
    const p=at((i-2)*.144,.022*Math.sin(i*4),.16);
    Oval("Coal bed",null,p,V(.165,.046,.175).scale(scale),ember);
  }
}
function fireplace(x,y,z,side,top,lit=true){
  const part=(name,u,v,h,w,d,height,m,solid=false)=>Piece(name,
    x+(side?side*v:u),y+h,z+(side?u:-v),side?d:w,height,side?w:d,m,solid);
  part("Stone hearth",0,.04,.064,1.09,.83,.128,paving);
  part("Fireback",0,-.212,.583,1,.18,.91,stone,true);
  part("Soot",0,-.115,.56,.8,.025,.86,iron);
  for(const sign of [-1,1]){
    part("Hearth jamb",sign*.458,.06,.57,.136,.558,.89,stone,true);
    part("Andiron",sign*.258,.103,.167,.049,.41,.08,iron);
    part("Fire dog",sign*.258,.292,.26,.055,.061,.25,iron);
  }
  part("Mantel",0,.035,1.056,1.15,.762,.133,paving);
  const offset=side?-.42:0;
  for(let i=0;i<4;i++)part("Stepped hood",0,offset*(i+1)/4,1.18+i*.113,1.02-i*.111,.68-i*.047,.12,stone);
  part("Chimney",0,offset,(top+1.56)/2,.645,.54,top-1.56,stone,true);
  part("Coping",0,offset,top,.77,.67,.14,paving);
  part("Flue mouth",0,offset,top+.074,.47,.37,.018,iron);
  const fx=x+side*.102,fz=z-(side?0:.102);
  if(lit)logFire(fx,y+.207,fz,side,.84);
  else for(const v of [0,.12])part("Seasoned log",0,v,.256,.65,.107,.1,timber);
}
// A village bakehouse, not a tavern: a vaulted masonry oven, floured
// kneading board with a water crock, and separate sales counter.
export const bakeryLoaves=[];
let bakeryOvenDough,bakeryOvenBread,lastBakeryCount=-1;
export function bakeryFrame(state,now){
 const count=Math.min(BAKER.capacity,Math.max(0,bakeryCount(state)));
 if(count!==lastBakeryCount){for(const [i,o] of bakeryLoaves.entries())o.setEnabled(i<count);lastBakeryCount=count;}
 const oven=bakerPhase(state?.baker,now).oven;
 if(bakeryOvenDough?.isEnabled()!==(oven===1))bakeryOvenDough?.setEnabled(oven===1);
 if(bakeryOvenBread?.isEnabled()!==(oven===2))bakeryOvenBread?.setEnabled(oven===2);
}
function BakeryKitchen(x,z){
  const brick=Surface("Oven fired brick",[137,81,52],0),
    soot=Surface("Blackened oven mouth",[45,28,20],2),
    crust=Surface("Baked crust",[164,108,53],2),
    meal=Surface("Dusty flour",[223,206,174],2),
    dough=Surface("Fresh dough",[218,190,149],2),
    clay=Surface("Unglazed earthenware",[133,82,49],2),
    water=Surface("Crock water",[76,105,111],2),coal=Surface("Glowing embers",[170,64,19],-1);
  coal.Glow=.52;
  const [ox,oy,oz]=MILL.oven,[tx,ty,tz]=MILL.dough;
  const b=(n,X,Y,Z,w,h,d,m,solid=false)=>Piece(n,X,Y,Z,w,h,d,m,solid);
  b("Oven masonry base",15.67,.39,oz,1.24,.78,1.92,stone,true);
  b("Oven baking hearth",15.62,.79,oz,1.37,.12,1.98,paving,true);
  // A real hollow chamber with a recessed back, not a dark panel
  // painted over a solid dome. The bread rests on the stone deck.
  const front=14.99,back=16.20, spring=1.13, radius=.65, outer=.79;
  const ring=(x,a,r)=>V(x,spring+r*Math.sin(a),oz+r*Math.cos(a));
  const inner=Surface("Warm oven lining",[128,79,47],2);
  inner.Glow=.19;
  for(const sign of [-1,1]){
    b("Oven side masonry",15.61,.99,oz+sign*.72,1.22,.29,.23,brick,true);
    const q=b("Oven jamb",15.04,.99,oz+sign*.72,.19,.29,.25,brick);
    q.action={mill:"oven"};
  }
  for(let j=0;j<12;j++){
    const a=j*Math.PI/12,beta=(j+1)*Math.PI/12;
    const f=ring(front,a,radius),g=ring(front,beta,radius),h=ring(front,beta,outer),i=ring(front,a,outer);
    custom("Oven arch block",[f,g,h,i],[0,1,2,0,2,3],j%3?brick:stone);
    custom("Oven vault exterior",[i,h,ring(back,beta,outer),ring(back,a,outer)],[0,1,2,0,2,3],brick);
    custom("Oven vault interior",[f,ring(back,a,radius),ring(back,beta,radius),g],[0,1,2,0,2,3],inner);
    custom("Oven rear arch",[V(back,spring,oz),ring(back,a,radius),ring(back,beta,radius)],[0,1,2],soot);
  }
  b("Oven back wall",16.18,.99,oz,.13,.29,1.30,inner);
  const hearth=b("Oven loading ledge",14.94,.84,oz,.34,.08,1.35,paving);
  hearth.action={mill:"oven"};
  for(let j=0;j<7;j++)Oval("Oven embers",null,V(15.96,.87,oz-.42+j*.14),V(.18,.055,.14),coal);
  Oval("Mill work lamp",null,V(15.84,.91,oz),V(.10,.025,.11),coal);
  b("Oven smoke hood",15.83,1.95,oz,.68,.31,.68,brick);
  b("Oven flue",16.08,2.12,oz,.49,.38,.58,brick,true);
  b("Chimney",16.59,3.34,oz,.57,4.56,.66,stone,true);
  b("Coping",16.59,5.68,oz,.78,.13,.82,paving);
  b("Chimney mouth",16.59,5.755,oz,.46,.025,.49,iron);
  const board=Table(15.34,tz,1.15,1.17,.82);
  board.action={mill:"dough"};
  const knead=b("Kneading board",14.96,.854,tz,.40,.052,.73,paving);
  knead.action=board.action;
  Oval("Flour scattered on board",null,V(14.95,.888,tz),V(.30,.016,.50),meal);
  const lump=Oval("Unbaked dough",null,V(14.94,.925,tz+.12),V(.26,.11,.28),dough);lump.action=board.action;
  const bowl=Form(null,"Mixing bowl",clay,R(0,.15,.15),R(.035,.185,.185),R(.16,.235,.235));
  bowl.position=V(15.20,.825,tz-.29);bowl.action=board.action;
  Oval("Flour in bowl",null,V(15.20,.94,tz-.29),V(.39,.045,.39),meal);
  const crock=Form(null,"Water crock",clay,R(0,.14,.14),R(.10,.22,.22),R(.38,.19,.19),R(.40,.15,.15));
  crock.position=V(15.66,.82,tz+.25);crock.action=board.action;
  Oval("Water in crock",null,V(15.66,1.205,tz+.25),V(.27,.025,.27),water);
  for(let j=0;j<3;j++){
    const X=15.95-j*.43,Z=33.43,h=.49+.06*(j%2);
    const sack=Form(null,"Flour sack",linen,R(0,.22,.19),R(h*.38,.26,.23),R(h*.85,.19,.17),R(h,.10,.10));
    sack.position=V(X,.03,Z);Oval("Sack tie",null,V(X,h+.03,Z),V(.20,.07,.20),leather);
  }
  b("Baker peel handle",16.06,1.10,31.62,.06,1.44,.06,timber).rotation.z=.10;
  b("Baker peel blade",15.98,.36,31.62,.10,.39,.40,timber).rotation.z=.10;
  Table(12.86,33.10,1.79,.62,.79);
  // Twenty actual visible loaves in two staggered layers. Each root is
  // enabled by the authoritative stock count, not a permanent decoration.
  const crusts=[Surface("Dark baked crust",[113,76,45],2),Surface("Golden baked crust",[133,87,51],2),Surface("Floured crust",[148,105,66],2)],scored=Surface("Baked score",[165,141,107],2);
  for(let j=0;j<BAKER.capacity;j++){
    const layer=Math.floor(j/10),col=j%5,row=Math.floor(j/5)%2;
    const loaf=Joint(null,"Baker stock loaf "+j,V(12.22+col*.318+layer*.022,.875+layer*.15,32.95+row*.30-layer*.014));
    loaf.rotation.y=.18*Math.sin(j*2.1);
    Oval("Fresh loaf",loaf,V(),V(.285,.17+.007*Math.sin(j*2.7),.275),crusts[j%3]);
    Block("Loaf score",V(0,.085,0),V(.12,.014,.035),scored,false,loaf).rotation.y=.4;
    bakeryLoaves.push(loaf);
  }
  // His own loaf bakes in the rear half of the chamber; the player's
  // physical oven slot remains separate and always available.
  bakeryOvenDough=Joint(null,"Baker's dough",V(15.56,.94,oz+.34));
  Oval("Rising dough",bakeryOvenDough,V(),V(.25,.15,.24),dough);
  bakeryOvenBread=Joint(null,"Baker's bread",V(15.56,.94,oz+.34));
  Oval("Baked loaf",bakeryOvenBread,V(),V(.29,.18,.27),crusts[1]);
  Block("Score",V(0,.091,0),V(.11,.01,.028),scored,false,bakeryOvenBread);
  bakeryOvenDough.setEnabled(false);bakeryOvenBread.setEnabled(false);
  Taper(13.55,.79,33.12,.24);
  AddMerchant("Baker",V(12.5,0,32.25),0,linen);
}
function Room(x, z, side, kind) {
  let books = kind == 0,
    bakery = kind == 7;

  let front = x + side * 2.25,
    back = x - side * 2.24;
  const property=kind===null?PROPERTIES.find(p=>p.legacy===homes.length):null;
  door(kind===null?property?.id??null:kind===0?"library":kind===2?"inn":"bakery",front,0,z-.67,side,kind===null?homes.length:null);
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
  if(bakery){
    BakeryKitchen(x,z);
    return;
  }
  const weave=kind===null?[sage,leather,madder,linen,spruce,grain][homes.length%6]:madder;
  Piece("Rug", x, 0.012, z - 0.46, 1.97, 0.018, 1.28, weave);
  if(kind===null && homes.length%3!==1)
    for(const i of [-1,0,1])Piece("Kilim",x+.5*i,.024,z-.46,.32,.004,.32,weave===linen?leather:linen).rotation.y=Math.PI/4;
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
  // Keep the approach to the stairs and doorway clear.
  const shelf=x+side*.65;
  Piece("Hanging shelf",shelf,1.48,z+2.46,1.57,.065,.32,timber);
  for(const sign of [-1,1])
    Piece("Shelf corbel",shelf+sign*.56,1.36,z+2.54,.081,.2,.16,timber);
  for(let n=0;n<5;n++){
    const u=shelf+(n-2)*.281;
    const h=.16+.047*(Math.abs(Math.round(x+z)+n)%4);
    if(books || (kind===null && n<2)){
      Piece("Book spine",u,1.515+h/2,z+2.46,.213,h,.235,n%2?madder:leather);
      Piece("Gilt band",u,1.54,z+2.338,.204,.016,.012,grain);
    }else{
      const jar=Form(null,"Glazed crock",bakery?linen:[sage,leather,grain][n%3],
        R(0,.074,.074),R(h*.39,.113,.113),R(h*.86,.058,.058),R(h,.069,.069));
      jar.position=V(u,1.513,z+2.46);
    }
  }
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
    const tx=x-side*(id%3===0?.29:id%3===1?.04:.17);
    if([0,2,3,4,8].includes(id)){
      for(let k=0;k<3;k++)Oval("Provision",null,V(tx-.27+k*.14,.833,z+1.91),V(.13,id===0?.26:.15,.143),[leather,linen,grain,madder,sage][id%5]);
    }else if([1,6,10,13].includes(id)){
      Piece("Open binding",tx,.773,z+1.87,.53,.04,.37,leather);
      for(const j of [-1,1])Piece("Page",tx+j*.121,.806,z+1.86,.23,.025,.32,linen).rotation.z=j*.064;
    }
    if(id%3===1){
      Piece("Tester",bx,1.93,bz,1.23,.093,2.42,timber);
      for(const j of [-1,1])Piece("Tester post",bx+side*.514,1.16,bz+j*1.03,.068,1.52,.068,timber);
      Piece("Hanging wool",bx+side*.574,1.28,bz+.86,.042,1.31,.56,cloth);
    }
    Table(tx,z+1.88,.99,.91,.75);
    Taper(tx,.75,z+2.16,.25);
    if(![1,6,10,13].includes(id))Oval("Dish",null,V(tx,.79,z+1.72),V(.29,.069,.29),id%2?iron:leather);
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

function StreetDetails() {
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 5; i++) {
      let z = (side>0?7:6) + i * 7 + 1.3;
      let x = side * 3.81;
      if ((side > 0 && (i===0 || i===3 || i===4)) || (side < 0 && z > 17 && z < 23))
        continue;
      Piece("Oak planter", x, 0.42, z, 0.35, 0.3, 1.04, timber);
      Piece("Dark soil", x, 0.57, z, 0.3, 0.031, 0.93, earth);
      for (let j = 0; j < 5; j++) {
        let offset = (j - 2) * 0.16;
        Oval(
          "Potted herbs",
          scenery,
          V(x, 0.66, z + offset),
          V(0.19, 0.22 + (j % 3) * 0.055, 0.23),
          sage,
        );
        if ((i + j) % 3 == 0)
          Oval(
            "Flower heads",
            scenery,
            V(x, 0.8, z + offset),
            V(0.105, 0.081, 0.094),
            madder,
          );
      }
      if (i % 2 == 0) {
        let fenceZ = z + 1.37;
        for (let j = -1; j <= 1; j++)
          Piece(
            "Split oak post",
            x,
            0.37,
            fenceZ + j * 0.37,
            0.095,
            0.74,
            0.096,
            timber,
          );
        Piece("Split rail", x, 0.49, fenceZ, 0.072, 0.092, 0.82, timber);
        Piece("Split rail", x, 0.24, fenceZ, 0.072, 0.092, 0.82, timber);
      }
    }
  }

  for (let j = 0; j < 3; j++) {
    let z = 32.7 + j * 0.72;
    Piece("Sack of grain", 10.8, 0.3, z, 0.74, 0.6, 0.65, linen);
    Piece("Sack tie", 10.8, 0.64, z, 0.15, 0.11, 0.14, leather);
  }
  for (let side = -1; side <= 1; side += 2) {
    let x = 2.1 + side * 0.72;
    let wheel = Form(
      scenery,
      "Cart wheel",
      timber,
      R(0, 0.44, 0.44),
      R(0.105, 0.44, 0.44),
    );
    wheel.position = V(x, 0.45, 51.7);
    wheel.rotation = rot(0, 0, 90);
    Piece("Cart shaft", x, 0.55, 50.9, 0.085, 0.085, 2.25, timber);
  }
  Piece("Cart bed", 2.1, 0.59, 51.9, 1.54, 0.11, 1.28, timber);
  Piece("Cart side", 1.39, 0.78, 51.9, 0.095, 0.38, 1.3, timber);
  Piece("Cart side", 2.81, 0.78, 51.9, 0.095, 0.38, 1.3, timber);
}

function Monastery() {
  const finishPassage=building([-6.1,82.4,1.3,1.25,null,0],{label:"Church passage"});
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

  finishPassage();
  for (let x of [-7.85, -21.0]) {
    const finish=building([x,82.5,1.35,9.35,null,0],{label:x>-10?"East cloister":"West cloister"});
    Piece("Cloister pavement", x, -0.07, 82.5, 2.7, 0.14, 18.7, paving, true);
    Piece("Slate walk roof", x, 3.1, 82.5, 2.85, 0.23, 18.75, roof, true);
    const arcade=x>-10?-9.18:-19.67;
    for(let i=0;i<=6;i++){
      const z=75+2.5*i;CloisterPier(arcade,z);
      if(i<6)CloisterArch(arcade,z+1.25,true,2.5);
    }
    finish();
  }
  for (let z of [74.48, 90.52]) {
    const south=z<80,arcade=south?75:90;
    const finish=building([-14.42,south?74.385:90.33,5.245,south?1.485:1.20,null,0],{label:south?"South cloister":"North cloister",rooms:[[-14.42,south?73.95:90.765,5.245,south?1.05:.765,null,0]]});
    Piece("Cloister pavement",-14.42,-0.073,z,10.45,0.144,2.7,paving,true);
    Piece("Slate walk roof",-14.42,3.1,z,10.48,0.23,2.78,roof,true);
    for(let i=1;i<4;i++)CloisterPier(-19.67+2.6225*i,arcade);
    for(let i=0;i<4;i++)CloisterArch(-19.67+2.6225*(i+.5),arcade,false,2.6225);
    if(south){
      Piece("South enclosure",-13.65,1.78,72.9,17.35,3.56,.46,stone,true);
      Piece("South enclosure coping",-13.65,3.59,72.9,17.35,.28,.64,stone);
    }
    finish();
  }

  Piece("Garden soil", -14.4, -0.082, 82.5, 9.7, 0.065, 13.1, earth, true);
  Piece("Garden gravel", -14.4, -0.035, 82.5, 1.4, 0.064, 13.25, paving, true);
  for (let side = -1; side <= 1; side += 2) {
    let x = -14.4 + side * 2.65;
    for (let j = 0; j < 3; j++) {
      let z = 78.2 + j * 4.1;
      Piece("Herb bed", x, 0.065, z, 2.94, 0.13, 2.35, earth);
      for (let k = 0; k < 8; k++) {
        let px = x + ((k % 4) - 1.5) * 0.63;
        let pz = z + (k / 4 - 0.5) * 0.79;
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
  WestWing();

  BuildMonasticRooms();
  let habit = Surface("Black monastic wool", [29, 28, 32], 2);
  let route = [
    V(-7.7, 0, 74.28),
    V(-21, 0, 74.28),
    V(-21, 0, 90.74),
    V(-7.7, 0, 90.74),
  ];
  AddMonk("Cloister monk", habit, route, 3.2);
  AddMonk("Gardener monk", habit, route, 25.7);
  AddMonk(
    "Cook monk",
    habit,
    [
      [-21, 82.4],
      [-28.94, 82.4],
      [-28.94, 89.6],
      [-24, 89.6],
      [-24, 88.6],
      [-21, 88.6],
    ].map(([x, z]) => V(x, 0, z)),
    8,
  );
  let prayer = CreateFigure("Praying monk", habit);
  prayer.root.position = V(-0.65, 0, 84.8);
  prayer.body.rotation = rot(10, 0, 0);
  prayer.leftArm.rotation = rot(-34, 0, -14);
  prayer.rightArm.rotation = rot(-34, 0, 14);
  people.push(prayer.root);
  prayingFigures.push(prayer);
}
function BuildMonasticRooms() {
  for(const [name,x,z,w,d] of [
    ["North enclosure return",-5.32,91.4,.43,2.9],["South enclosure return",-5.31,73.36,.46,1.15],
    ...[74.35,91.9].map(z=>["West enclosure return",-22.14,z,.4,2.53])
  ]){
    const finish=building([x,z,w/2,d/2,null,0],{label:"Monastic boundary"});
    Piece(name,x,1.8,z,w,3.6,d,stone,true);finish();
  }
  // Separate chapter-room front with a central doorway from the north walk.
  const finishBuilding=building([-14.43,94.62,7.55,3.09,null,0],{label:"Chapter house"});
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
  finishBuilding();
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

// The two mirrored stairs share a walking line and a tread profile.
// q measures horizontal travel, including the short level entry and exit.
const radius=.74, turns=3.25, arc=2*Math.PI*turns, stairEntry=1.28;
export const bellHeight=11.84, stairEnd=stairEntry+arc*radius+.36;
export function stairPoint(side,q){
  const a=arc*clamp((q-stairEntry)/(radius*arc));
  const u=3.94-radius*Math.cos(a)+Math.max(0,q-stairEnd+.36);
  return {p:V(side*u,bellHeight*a/arc,71.1-radius*Math.sin(a)+Math.max(0,stairEntry-q)),
    yaw:Math.PI-side*a};
}
export function towerBase(x,z){
  return Math.abs(Math.abs(x)-4.04)<1.565 && z>69.89 && z<72.38;
}
export function onLanding(x,z){
  return Math.abs(x)>=4.3 && Math.abs(x)<=5.08 && z>=70.36 && z<=71.55;
}
// Resolve the turn nearest the last foot height. Never steer or move X/Z.
// Like house stairs, a continuous walking surface follows the visible treads.
export function towerFloor(x,z,previous){
  const u=Math.abs(x),dx=3.94-u,dz=71.1-z;
  if(previous>bellHeight-.35){
    if(onLanding(x,z) || (u>=3.94 && u<=4.31 && z>=70.36 && z<=70.64))return bellHeight;
    if(u>3.94)return null;
  }
  if(previous<.2 && dz<=0 && u>=2.90 && u<=3.49 && (dz<-.38 || u>=3.13))return 0;
  const r=Math.hypot(dx,dz);
  if(r<.45 || r>.81)return null;
  const phase=Math.atan2(dz,dx);
  const angle=phase+2*Math.PI*Math.round((previous*arc/bellHeight-phase)/(2*Math.PI));
  if(angle<0 || angle>arc)return null;
  return angle*bellHeight/arc;
}
export const bells=new Map();
export function animateBells(now){
  for(const b of bells.values()){
    if(b.start==null)continue;
    const t=(now-b.start)/1000;
    b.frame.rotation.z=.21*Math.sin(t*5.8)*Math.exp(-t*.84);
    b.rope.position.y=(b.frame.position.x>90?85.51:13.27)-.19*Math.sin(Math.PI*Math.min(1,t/.54));
    if(t>6){b.frame.rotation.z=0;b.start=null;}
  }
}
function bellTower(s){
  const block=(name,x,y,z,w,h,d,m=stone,solid=true)=>Piece(name,s*x,y,z,w,h,d,m,solid);
  // The portal is cut only on the nave side. Its reveal stays clear of the aisle pier.
  block("Tower jamb",2.5575,1.24,72.2,.165,2.48,.18);
  block("Tower jamb",4.5675,1.24,72.2,1.615,2.48,.18);
  block("Tower lintel",3.2,2.77,72.2,1.12,.58,.18);
  block("Tower backing",4.04,8.98,72.23,3.13,11.84,.16);
  block("Inner tower wall",2.5575,7.45,71.1,.165,14.9,2.42);
  block("Outer tower wall",5.49,6.15,71.1,.23,12.3,2.42);
  for(const z of [70.16,72.04]) block("Belfry pier",5.49,13.6,z,.23,2.6,.54);
  block("Sound arch lintel",5.49,14.5,71.1,.23,.8,1.34);
  for(const y of [12.45,12.78])block("Oak guard",5.48,y,71.1,.09,.075,1.38,timber,false);
  block("Tower paving",4.04,-.045,70.79,3.12,.09,1.8,paving,false);
  block("Belfry ceiling",4.04,14.78,71.1,3.13,.18,2.42,timber,false);
  let bottom=0;
  for(let j=0;j<3;j++){
    const y=4.23+j*4.55, low=y-.85;
    block("Tower face",4.04,(bottom+low)/2,69.98,3.13,low-bottom,.18);
    for(const a of [-1,1]){
      block("Lancet jamb",4.04+a*1.09,y,69.98,.95,1.7,.18);
      const x=4.04+a*.41;
      for(let k=0;k<4;k++){
        const w=.012+.016*k;
        for(const b of [-1,1])block("Lancet head",x+b*(.205-w),y+.675+k*.05,70,2*w,.05,.22,stone,false);
      }
    }
    block("Lancet mullion",4.04,y,69.98,.41,1.7,.18);
    bottom=y+.85;
    const band=5.6+j*4.55;
    for(const a of [-1,1]){
      block("String course",4.04,band,71.1+a*1.225,3.39,.22,.24,stone,false);
      block("String return",4.04+a*1.575,band,71.1,.24,.22,2.21,stone,false);
    }
  }
  block("Tower crown",4.04,(14.9+bottom)/2,69.98,3.13,14.9-bottom,.18);
  const post=Form(null,"Stone newel",stone,[0,.155,.155],[12.7,.155,.155]);
  post.position=V(s*3.94,0,71.1);
  const count=65, rise=bellHeight/count;
  for(let i=0;i<count;i++){
    const vertices=[],indices=[];
    const point=(j,r,y)=>{
      const a=j*arc/count;
      return V(-s*r*Math.cos(a),y,-r*Math.sin(a));
    };
    const corners=[point(i,.12,0),point(i,1.01,0),point(i+1,1.01,0),point(i+1,.12,0)];
    const face=(...points)=>{
      const n=vertices.length;
      vertices.push(...points);
      indices.push(n,n+1,n+2,n,n+2,n+3);
    };
    const lower=corners.map(v=>v.add(V(0,-rise-.002,0)));
    face(...corners);face(...lower.slice().reverse());
    for(let k=0;k<4;k++){
      const j=(k+1)%4;
      face(corners[k],lower[k],lower[j],corners[j]);
    }
    const tread=custom("Winding stair",vertices,indices,i%3?stone:paving);
    tread.position=V(s*3.94,(i+1)*rise,71.1);
    if(i<61)Beam("Worn handrail",point(i,1,.84).add(tread.position),
      point(i+1,1,.84+rise).add(tread.position),.05,timber);
    if(i<61 && i%4===0) {
      const foot=point(i,1,0).add(tread.position);
      Beam("Rail support",foot,foot.add(V(0,.84,0)),.04,iron);
    }
  }
  // Leave the last half-turn open. The landing stops short of the north wall for headroom.
  block("Bell floor",4.66,bellHeight-.07,70.85,1.44,.14,1.54,timber,false);
  for(let i=0;i<7;i++)block("Landing plank",4.66,bellHeight,70.19+i*.22,1.43,.022,.213,timber,false);
  for(const z of [70.87,71.58])block("Stair guard",4.04,12.32,z,.085,.98,.085,timber,false);
  block("Stair guard rail",4.04,12.8,71.225,.09,.09,.8,timber,false);
  const bronze=Surface("Old bell metal",[151,115,64],1);
  const x=3.61;
  block("Bell yoke",x,14.47,71.1,.29,.24,2.15,timber,false);
  const frame=Joint(null,"Bell axle",V(s*x,14.39,71.1));
  Block("Crown staple",V(0,-.13,0),V(.15,.29,.15),iron,false,frame);
  const scale=s>0?1:.83;
  const bell=Form(frame,"Cast bronze bell",bronze,
    ...[[0,.54],[.06,.55],[.14,.46],[.26,.38],[.6,.29],[.71,.24],[.78,.1]]
    .map(([y,r])=>[y*scale,r*scale,r*scale]));
  bell.position=V(0,-.17-.78*scale,0);
  Block("Clapper shaft",V(0,-.95,0),V(.05,.35,.05),iron,false,frame);
  Oval("Bell clapper",frame,V(0,-1.12,0),V(.17,.21,.17),iron);
  const rope=Joint(null,"Bell pull",V(s*4.2,13.27,71.44));
  Block("Bell rope",V(),V(.034,2.32,.034),grain,false,rope);
  Oval("Rope knot",rope,V(0,-.98,0),V(.097,.18,.097),grain);
  bells.set(s,{frame,rope});
}
export function inChurch(x,z){
  return (Math.abs(x-101)<3.7&&Math.abs(z-622)<6)||(Math.abs(x-131)<3&&Math.abs(z-843)<4)||towerBase(x,z) || (Math.abs(x)<4.85 && z>=72 && z<=90) ||
    (x>=-7.42 && x<=-4.65 && Math.abs(z-82.4)<1.23);
}
function Church() {
  const finishBuilding=building([0,81,4.9,9],[4.04,71.135,1.57,1.25],[-4.04,71.135,1.57,1.25],{label:"Church"});
  let coloredGlass = Surface("Dark stained glass", [65, 52, 62, 255], 2);
  Piece("Churchyard", 0, -0.09, 67.4, 12, 0.18, 8.8, paving, true);
  Piece("Nave pavement", 0, -0.067, 81, 10, 0.14, 18.4, paving, true);
  Piece("West porch", 0, 0.018, 71.9, 3.5, 0.055, 2.35, stone, true);
  Piece("West gallery", 0, 5.53, 72, 4.95, 4.94, 0.58, stone, true);
  Piece("Chancel wall", 0, 4, 90, 10, 8, 0.51, stone, true);
  Piece("Runner", 0, 0.017, 80.5, 1.86, 0.02, 14.8, madder);
  for (let s = -1; s <= 1; s += 2) {
    Piece("Portal", s * 1.9175, 1.56, 72, 1.115, 3.12, 0.58, stone, true);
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
    bellTower(s);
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
    if(s===1) Lantern(s * 1.92, 2.46, 71.43);
    Piece("Brocade edge", s * 0.84, 0.03, 80.5, 0.04, 0.012, 14.77, grain);
    let slope = Piece("Nave roof", s * 2.67, 9.54, 81.375, 6.25, 0.29, 18.45, roof);
    slope.rotation = rot(0, 0, -s * 30.5);
    Piece("Porch roof",s*1.24,10.382,71.775,2.932,.29,.75,roof).rotation=slope.rotation;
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

  }
  for (let i = -10; i <= 10; i++) {
    let h = 3.2 * (1 - Math.abs(i) / 11);
    for (let z of [72, 90])
      if(z===90 || Math.abs(i)<=5)Piece("Gable", i * 0.48, 8 + h / 2, z, 0.48, h, 0.44, stone);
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
  finishBuilding();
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
  let rng = new Random(415);
  const Pick = (min, max) => lerp(min, max, rng.NextDouble());
  let trail = Surface("Woodland soil", [130, 103, 72, 255], 2);
  trail.WorldScale = 0.21;
  // A loop through the eastern wood, with a return path to the churchyard.
  let route = [
    V(3, -0.062, 61),
    V(11, -0.062, 62),
    V(12.5, -0.062, 67),
    V(12.5, -0.062, 74),
    V(13.2, -0.062, 80),
    V(9, -0.062, 76),
    V(8, -0.062, 69),
    V(5, -0.062, 67),
  ];

  for (let i = 1; i < route.length; i++) {
    let d = route[i].subtract(route[i - 1]);
    let p = route[i - 1].add(d.scale(0.5));
    Piece(
      "Footpath",
      p.x,
      p.y + (i % 2) * 0.017,
      p.z,
      2.3,
      0.027,
      d.length() + 0.94,
      trail,
    ).rotation = look(d);
  }
  Piece("Trail post", 4, 0.82, 60, 0.16, 1.74, 0.16, timber, true);
  Lantern(4, 1.85, 60);
  RegisterSeat(Table(12.6, 82, 2.6, 0.49, 0.49), V(12.6, 0, 82), 180, 0.49);

  for (let patch = 0; patch < 6; patch++) {
    for (let j = 0; j < 24; j++) {
      let x = patch < 4 ? Pick(6.6, 28) : Pick(-26, -7.5);
      let z =
        patch < 4
          ? Pick(58 + patch * 8, 66 + patch * 8)
          : Pick(59 + (patch - 4) * 16, 75 + (patch - 4) * 16);
      let clear = x > -36 && x < -5 && z > 70 && z < 94;
      for (let k = 1; k < route.length; k++) {
        let d = route[k].subtract(route[k - 1]);
        let v = V(x, 0, z).subtract(route[k - 1]);
        if (
          v
            .subtract(
              d.scale(clamp(BABYLON.Vector3.Dot(v, d) / d.lengthSquared())),
            )
            .lengthSquared() < 4.7
        )
          clear = true;
      }
      if (
        clear ||
        OnRiverWalk(x, z) ||
        (x > 20 && z > 87) ||
        (x > 12 && x < 18 && z > 79 && z < 84) ||
        (x > 0 && Math.abs(x - RiverCenter(z)) < riverWidth(z) + 1.7)
      )
        continue;
      let h = Pick(4.8, 11.4),
        r = Pick(0.97, 1.83);
      Piece(
        "Pine trunk",
        x,
        h * 0.22,
        z,
        0.32,
        h * 0.48 + 0.26,
        0.32,
        timber,
        true,
      );
      let crown = Form(
        scenery,
        "Fir",
        j % 3 == 0 ? sage : spruce,
        R(h * 0.26, r, r),
        R(h * 0.53, r * 0.38, r * 0.38),
        R(h * 0.46, r * 0.86, r * 0.86),
        R(h * 0.72, r * 0.24, r * 0.24),
        R(h * 0.64, r * 0.63, r * 0.63),
        R(h, 0.016, 0.016),
      );
      crown.position = V(x, 0, z);
      crown.rotation = rot(0, Pick(0, 360), Pick(-4, 4));
      Oval(
        "Understory",
        scenery,
        V(x + 0.39, 0.05, z),
        V(Pick(0.58, 1.4), Pick(0.43, 1.12), 0.91),
        j % 4 == 0 ? stone : sage,
      );
    }
  }
}

const BridgeZ = 36.6,
  ChurchBridgeZ = 69;
export const crossings = [
  { z: BridgeZ, span: 12.5, half: 1.32, rise: 3.36, stonework: false },
  { z: ChurchBridgeZ, span: 12.5, half: 1.83, rise: 3.65, stonework: true },
];
export const tarnRadius=(x,z)=>Math.hypot((x-113)/22,(z-149)/16);
export const tarnDepth=(x,z)=>2.65*smoothStep((1-tarnRadius(x,z))/.46);
function deckAt(x, z) {
  if(z< -137 || z>287)for(const v of landings)if(Math.abs(z-v)<=1.07){
    const s=Math.sin(v-8)>0?1:-1;
    if(Math.abs(x-RiverCenter(v)-s*(riverWidth(v)+.96))<=1.45)return waterLevel(v)+.573;
  }
  if(Math.abs(z+110)<=1.1 && Math.abs(x-36.25)>=5.55 && Math.abs(x-36.25)<=11.6)return 0;
  if(Math.abs(x-113)<1.09 && z>=131 && z<=139.14)return .09;
  for (const b of crossings) {
    if (Math.abs(z - b.z) > b.half) continue;
    const d = Math.abs(x - RiverCenter(b.z));
    if (d <= b.span) return b.rise * clamp((b.span - d) / (b.span - 3.5));
  }
  return null;
}
const EastBankPath = (z) => RiverCenter(z) + 13.6;
export const OnRiverWalk = (x, z) =>
  crossings.some((b) => Math.abs(z - b.z) < b.half + 1.1 && x > 7 && x < 42) ||
  (z > 34 &&
    z < 94 &&
    (Math.abs(x - EastBankPath(z)) < 2.4 || (z > 66 && x > 6 && x < 10.6)));
export const InRiver = ({ x, z }) =>
  !onPier(x, z) &&
  z <= 1600 &&
  Math.abs(x - RiverCenter(z)) < riverWidth(z) + 0.52 &&
  deckAt(x, z) === null;

function buildBridge(b) {
  const { z, span, half, rise, stonework } = b,
    cx = RiverCenter(z);
  const top = (d) => deckAt(cx + d, z);
  const oak = Surface("Tarred oak", [94, 67, 45], 1);
  const cap = stonework ? paving : oak;
  // Divide at the crown so the rendered deck and walking profile coincide.
  for (let i = -25; i < 25; i++) {
    const d = i * 0.5,
      x = cx + d + 0.25,
      y = top(d),
      dy = top(d + 0.5) - y;
    const length = Math.hypot(0.5, dy),
      angle = Math.atan2(dy, 0.5);
    Piece(
      stonework ? "Bridge flags" : "Deck boards",
      x,
      y + dy / 2 - 0.095,
      z,
      length + 0.009,
      0.19,
      half * 2,
      cap,
    ).rotation.z = angle;
    for (const s of [-1, 1]) {
      const edge = z + s * (half - 0.095);
      if (stonework) {
        // Fill the spandrels above a single broad barrel vault.
        const underside = (t) =>
          Math.abs(t) >= 5.5
            ? -1.35
            : -0.86 + 3.87 * Math.sqrt(1 - (t / 5.5) ** 2);
        const a = underside(d),
          e = underside(d + 0.5);
        if (s === 1) {
          const ring = (dx, h) => [
            V(cx + dx, h, z - half + 0.06),
            V(cx + dx, h, z + half - 0.06),
            V(cx + dx, top(dx) - 0.12, z + half - 0.06),
            V(cx + dx, top(dx) - 0.12, z - half + 0.06),
          ];
          const points = [...ring(d, a), ...ring(d + 0.5, e)];
          const faces = [];
          for (let k = 0; k < 4; k++) {
            const l = (k + 1) % 4;
            faces.push(k, l, k + 4, l, l + 4, k + 4);
          }
          custom("Vault and spandrels", points, faces, stone);
        }
        Piece(
          "Parapet",
          x,
          y + dy / 2 + 0.32,
          edge,
          length + 0.04,
          0.72,
          0.27,
          stone,
          true,
        ).rotation.z = angle;
      } else {
        Piece(
          "Longitudinal beam",
          x,
          y + dy / 2 - 0.3,
          edge,
          length + 0.055,
          0.31,
          0.24,
          oak,
        ).rotation.z = angle;
      }
      Piece(
        "Handrail",
        x,
        y + dy / 2 + (stonework ? 0.76 : 0.97),
        edge,
        length + 0.024,
        0.15,
        stonework ? 0.38 : 0.15,
        cap,
        true,
      ).rotation.z = angle;
    }
  }
  for (const s of [-1, 1]) {
    const edge = z + s * (half - 0.095);
    if (stonework) {
      // Radial voussoirs outline the arch on both faces.
      for (let i = 0; i < 28; i++) {
        const a = (Math.PI * i) / 28,
          b = (Math.PI * (i + 1)) / 28;
        const point = (t) =>
          V(cx + 5.5 * Math.cos(t), -0.66 + 3.87 * Math.sin(t), z + s * half);
        Beam("Arch ring", point(a), point(b), 0.43, paving);
      }
      for (const d of [-8, 8]) {
        Piece("Cutwater", cx + d, 0.18, z + s * half, 1.19, 2.1, 0.96, stone);
        Pyramid("Cutwater cap", cx + d, 1.22, z + s * half, 1.34, 0.7, paving);
      }
    } else {
      for (let i = -10; i <= 10; i++) {
        const d = i * 1.25;
        Piece(
          "Oak rail post",
          cx + d,
          top(d) + 0.48,
          edge,
          0.14,
          1.17,
          0.17,
          oak,
          true,
        );
      }
      for (const d of [-10, -5, 5, 10]) {
        const low = Math.abs(d) < 8 ? -4.2 : -0.35,
          high = top(d) - 0.17;
        Piece(
          "Trestle pile",
          cx + d,
          (low + high) / 2,
          edge,
          0.34,
          high - low,
          0.34,
          oak,
          true,
        );
        for (const side of [-1, 1]) {
          const q = d + side * 1.46;
          Beam(
            "Knee brace",
            V(cx + d, high - 1.56, edge),
            V(cx + q, top(q) - 0.3, edge),
            0.2,
            oak,
          );
        }
      }
    }
    for (const d of [-12.5, 12.5]) {
      Piece(
        "Bridge end",
        cx + d,
        0.58,
        edge,
        0.39,
        1.26,
        0.39,
        stonework ? stone : oak,
        true,
      );
      if(d>0 || edge>z)continue;
      Piece("Lamp", cx + d, 1.4, edge, 0.22, 0.37, 0.22, amber);
      Pyramid("Lamp cap", cx + d, 1.59, edge, 0.42, 0.21, iron);
    }
  }
}
function Riverside() {
  for (const b of crossings) buildBridge(b);
  let rng = new Random(2601);
  for (let i = 0; i < 56; i++) {
    let z = 32 + i * 1.22,
      center = RiverCenter(z);
    for (let side = -1; side <= 1; side += 2) {
      let bank = center + side * (riverWidth(z) + 0.88);

      if (
        Math.abs(z - BridgeZ) < 2.1 ||
        Math.abs(z - ChurchBridgeZ) < 2.3 ||
        (side > 0 && Math.abs(z - 93.15) < 2.2)
      )
        continue;
      let offset = rng.NextDouble();
      if (i % 3 == 0)
        Oval(
          "River stone",
          scenery,
          V(bank, 0.02, z),
          V(0.48 + offset, 0.24, 0.46),
          stone,
        );
      for (let stem = 0; stem < 3; stem++) {
        let h = 0.32 + offset * 0.48 + stem * 0.06;
        let reed = Piece(
          "Reed",
          bank + side * (0.13 + stem * 0.09),
          h / 2 - 0.06,
          z + stem * 0.11,
          0.026,
          h,
          0.027,
          sage,
        );
        reed.rotation = rot(stem * 4, 0, side * (stem * 5 - 6));
      }
      if (side > 0 && i % 5 == 0) {
        let rush = Oval(
          "Riverside scrub",
          scenery,
          V(bank + 1.7, 0.21, z),
          V(1.24, 0.84, 1.36),
          spruce,
        );
        rush.rotation = rot(0, i * 22, 0);
      }
    }
  }
  // A short turn past the north stall keeps the bakery and the well accessible.
  Piece("Market cut", 10.47, -0.056, 34.48, 1.97, 0.064, 6.12, paving);
  for (const { z, half, stonework } of crossings) {
    const cx = RiverCenter(z),
      start = stonework ? 4.05 : 9.5,
      end = cx - 12.32;
    Piece(
      "West landing",
      (start + end) / 2,
      -0.052,
      z,
      end - start,
      0.064,
      2 * half,
      paving,
    );
    Piece("East landing", cx + 13.27, -0.046, z, 1.94, 0.067, 2 * half, paving);
  }
}

function MillWalk() {
  let loam = Surface("Packed mill path", [102, 87, 66, 255], 2);
  loam.WorldScale = 0.22;

  let points = [];
  for (let step = 0; step <= 54; step++) {
    let z = lerp(BridgeZ, 89.3, step / 54);
    points.push(V(EastBankPath(z), -0.065, z));
  }
  function LayPath(route, width) {
    for (let j = 1; j < route.length; j++) {
      let vector = route[j].subtract(route[j - 1]);
      let center = route[j].add(route[j - 1]).scale(0.5);
      let piece = Piece(
        "Worn footpath",
        center.x,
        center.y + (j % 2) * 0.003,
        center.z,
        width,
        0.014,
        vector.length() + 0.13,
        loam,
      );
      piece.rotation = look(vector);
    }
  }
  LayPath(points, 1.38);
  LayPath(
    [
      V(4.6, -0.068, 69.9),
      V(8.2, -0.068, 72.1),
      V(8.1, -0.068, 79.7),
      V(8.6, -0.068, 86.7),
      V(12.4, -0.068, 88.8),
    ],
    1.62,
  );
  LayPath([V(37.4,-.056,88.7),V(36.1,-.056,87.9),V(MILL.doorX,-.056,87.9)],1.05);
  for (let z of [42, 53, 62, 74.4, 80.6, 86.8]) {
    let x = EastBankPath(z) + 0.91;
    Piece("Track marker", x, 0.42, z, 0.104, 0.87, 0.104, timber);
    Piece("Painted trail mark", x - 0.056, 0.64, z, 0.014, 0.18, 0.103, grain);
  }

  millWheel=buildMill({stone,paving,plaster,timber,roof,iron,linen,leather,grain,amber});

}

export const lofts=[];
// The same X/Z can be downstairs or upstairs. Only the stair strip joins them.
export function indoorHeight(x,z,previous=0){
  const mill=millHeight(x,z,previous);
  if(mill!==null)return mill;
  for(const h of lofts){
    const u=(x-h.x)*h.side,v=z-h.z;
    if(Math.abs(u)>2.35 || Math.abs(v)>2.75) continue;
    if(v< -1.42) return 2.2*clamp((1.32-u)/2.62);
    return previous>1.99?2.2:0;
  }
  return floorHeight(x,z);
}
// Timber-and-plaster partitions use actual collision, not an access overlay.
function GuestChambers(){
  const y=2.2,front=13.65,back=16.74;
  Piece("Guest partition wall",6.5,y+1.19,(front+back)/2,.14,2.38,back-front,plaster,true);
  Piece("Guest partition post",6.5,y+1.19,front,.15,2.38,.17,timber);
  for(const [i,r] of INN_ROOMS.entries()){
    const L=r.cx-r.hx,R=r.cx+r.hx;
    for(const [a,b] of [[L-.10,r.x-.47],[r.x+.47,R+.10]]){
      Piece("Guest partition wall",(a+b)/2,y+1.19,front,b-a,2.38,.13,plaster,true);
    }
    Piece("Guest door header",r.x,y+2.18,front,.96,.42,.13,timber,true);
    for(const d of [-.50,.50])Piece("Guest door jamb",r.x+d,y+.99,front,.10,1.98,.14,timber);
    door(r.id,r.x,y,front,0);
    const [bx,bz]=r.bed,cloth=i?sage:madder;
    Piece("Guest bedstead",bx,y+.235,bz,1.0,.47,1.9,timber,true);
    Piece("Guest mattress",bx,y+.51,bz,.98,.15,1.87,linen);
    Piece("Guest quilt",bx,y+.615,bz-.18,.99,.10,1.44,cloth);
    Piece("Guest pillow",bx,y+.66,bz+.68,.85,.17,.36,linen);
    Piece("Guest headboard",bx,y+.48,bz+.95,1.04,.96,.08,timber);
    Piece("Guest hanging",bx,y+1.5,16.64,.78,1.07,.035,cloth);
    Piece("Guest room sign",r.cx,y+2.09,front-.09,.30,.16,.035,grain);
    for(let n=0;n<=i;n++)Piece("Carved room mark",r.cx+(n-i*.5)*.08,y+2.09,front-.112,.023,.09,.012,leather);
  }
}
function House(x, z, side, variant) {
  const property=PROPERTIES.find(p=>p.legacy===homes.length&&Math.abs(p.cx-x)<.05&&Math.abs(p.cz-z)<.05);
  const guestInn=variant===2&&side===-1;
  const finishBuilding=building([x,z,2.25,2.74,2.2],guestInn?{label:"Inn",rooms:[...INN_ROOMS.map(r=>[r.cx,r.cz,r.hx,r.hz,null,2.2]),[x,13.11,2.25,.54,null,2.2]]}:property?{label:property.name}:{});
  let height = 4.34 + (variant % 3) * 0.42;
  let width = 4.7,
    length = 5.7;
  let face = x + side * (width / 2 + 0.077);
  const shop = (variant===0 && side===1) || (variant===2 && side===-1) || (variant===7 && x>12);
  Room(x,z,side,shop ? variant : null);
  frontage(x,z,side,height,variant,{timber,stone,linen,iron,madder,sage,grain,leather});
  lofts.push({x,z,side,ridge:height+2.2+.095*Math.cos(Math.atan2(2.2,2.7))});
  for(const sign of [-1,1]){
    Piece("Upper plaster",x+sign*2.32,(height+2.2)/2,z,.19,height-2.2,5.82,plaster,true);
    Piece("Upper gable",x,(height+2.2)/2,z+sign*2.76,4.59,height-2.2,.19,plaster,true);
  }
  Piece("Loft floor",x,2.14,z+.65,4.5,.12,4.14,timber,true);
  for(let j=0;j<11;j++)
    Piece("Loft plank",x,2.207,z-1.23+j*.37,4.46,.014,.362,j%3?timber:leather);
  Piece("Upper landing",x-side*1.77,2.14,z-2.03,.94,.12,1.23,timber,true);
  for(let j=0;j<13;j++){
    const u=1.32-(j+.5)*2.62/13,y=(j+1)*2.2/13;
    Piece("Oak stair",x+side*u,y-.09,z-2.04,.204,.18,1.22,timber);
  }
  Beam("Stair string",V(x+side*1.32,.03,z-1.46),V(x-side*1.3,2.23,z-1.46),.09,timber);
  Piece("Gallery rail",x+side*.54,3.01,z-1.42,3.28,.085,.09,timber,true);
  for(let j=0;j<7;j++) Piece("Baluster",x+side*(-1.07+j*.53),2.61,z-1.42,.06,.83,.06,timber);
  const shade=[sage,madder,grain,spruce][variant%4];
  if(!guestInn){
  Piece("Woven wall hanging",x,3.45,z+2.643,1.36,1.83,.031,shade);
  for(const sign of [-1,1]){
    Piece("Border",x+sign*.565,3.45,z+2.622,.056,1.83,.014,linen);
    Piece("Woven lozenge",x,3.45+sign*.32,z+2.618,.36,.36,.018,variant%2?linen:leather).rotation.z=Math.PI/4;
  }
  Piece("Wool runner",x,2.226,z+.7,1.46,.018,2.42,variant%2?sage:madder);
  Piece("Window seat",x+side*1.88,2.42,z+.62,.52,.44,1.61,timber,true);
  }else GuestChambers();
  if(variant===7&&x>12){
    const [bx,y,bz]=BAKER.bed;
    Piece("Bedstead",bx,y+.235,bz,1.12,.47,2.34,timber,true);
    Piece("Tick",bx,y+.51,bz,1.08,.15,2.29,linen);
    Piece("Quilt",bx,y+.615,bz-.19,1.11,.10,1.84,sage);
    Piece("Pillow",bx,y+.66,bz+.84,.87,.17,.44,linen);
    Piece("Headboard",bx,y+.48,bz+1.17,1.14,.97,.09,timber);
    for(let j=0;j<3;j++){
      const h=.46+.06*(j%2),sack=Form(null,"Stored flour sack",linen,R(0,.18,.17),R(h*.4,.24,.21),R(h*.85,.17,.15),R(h,.09,.09));
      sack.position=V(13.03+j*.46,2.22,33.22);
      Oval("Sack tie",null,V(13.03+j*.46,2.22+h,33.22),V(.19,.07,.19),leather);
    }
  }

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
  if(!(variant===0 && side===1)&&!(variant===7&&x>12))
    fireplace(x-side*1.83,0,z-(shop?0:.62),side,height+1.99,shop);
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
  for (let s = -1; s <= 1; s += 2)
    Block(
      "Door jamb",
      V(face + side * 0.08, 1.04, z - 0.67 + s * 0.86),
      V(0.18, 2.12, 0.12),
      stone,
    );
  Block(
    "Door lintel",
    V(face + side * 0.08, 2.08, z - 0.67),
    V(0.18, 0.18, 1.84),
    stone,
    true,
  );
  let inn = variant == 2 && side == -1;
  Window(face, 2.9, z, side, 0.68, 0.82);
  Window(face, 1.35, z + 1.09, side, inn ? 1.36 : 0.74, 0.89, shop);
  if(shop) Lantern(face + side * 0.47, 2, z - 1.91);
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
  finishBuilding();
}

// Two modest dwellings selected from clear land, at the woodland edge and
// beside the cultivated fields. Their new decor never consumes the old RNG.
function PrivateCottage(p){
  const {cx:x,cz:z,hx:a,hz:b}=p, farm=p.style==="farm",y=p.y,garden=gardenByHouse(p.id);
  const finish=building([x,z,a,b,null,y],{label:p.name});
  const lime=Surface("Cottage lime",[151,129,100],2),thatch=Surface("Old thatch",[130,112,75],1);
  const height=farm?2.88:2.65,rise=farm?1.82:1.48;
  const timberwall=farm?lime:timber,cover=farm?thatch:roof;
  const box=(name,xx,yy,zz,w,h,d,m,solid=false)=>Piece(name,xx,y+yy,zz,w,h,d,m,solid);
  box("Cottage flagstones",x,-.065,z,2*a,.13,2*b,paving,true);
  // The foundations follow the same level walking surface. No tabletop or
  // hearth may narrow the route through the door and into the central room.
  for(const s of [-1,1]){
    // Preserve the original wall/window on the west. The east wall now has
    // a real opening to the private garden and a relocated window.
    const exit=garden&&s===1,wallStart=z-b,wallEnd=exit?garden.z-.83:z+b;
    const wx=z+(exit?-.80:farm?.6:.3),winW=.81,lower=.98,upper=1.93;
    const span=wallEnd-wallStart,mid=(wallEnd+wallStart)/2;
    box("Cottage sill",x+s*a,.20,mid,.26,.40,span,stone,true);
    box("Cottage wall",x+s*a,(lower+.4)/2,mid,.20,lower-.4,span,timberwall,true);
    box("Cottage wall",x+s*a,(upper+height)/2,mid,.20,height-upper,span,timberwall,true);
    const left=wx-winW/2-wallStart,right=wallEnd-(wx+winW/2);
    box("Cottage wall",x+s*a,(lower+upper)/2,wallStart+left/2,.20,upper-lower,left,timberwall,true);
    box("Cottage wall",x+s*a,(lower+upper)/2,wallEnd-right/2,.20,upper-lower,right,timberwall,true);
    Window(x+s*a,y+(upper+lower)/2,wx,s,winW,upper-lower,false);
    if(exit){
      const hi=garden.z+.83,w=z+b-hi;
      box("Garden door return",x+a,height/2,hi+w/2,.22,height,w,timberwall,true);
      box("Garden door header",x+a,(height+1.96)/2,garden.z,.23,height-1.96,1.66,timberwall,true);
      for(const sign of [-1,1])box("Garden door jamb",x+a,1.0,garden.z+sign*.86,.24,2,.07,timber,true);
      box("Garden door threshold",x+a,.008,garden.z,.38,.04,1.62,stone);
      door(garden.id,garden.x,y,garden.z,1);
    }
    for(const q of [-1,1]){
      box("Cottage upright",x+s*a,height/2,z+q*b,.24,height,.24,timber,true);
      Beam("Cottage brace",V(x+s*a,y+height-.24,z+q*(b-.13)),V(x+s*a,y+height-1.08,z+q*(b-.86)),.08,timber);
    }
    box("Eaves beam",x+s*a,height-.015,z,.23,.16,2*b+.30,timber);
    if(!farm&&!exit)for(let j=0;j<5;j++){
      const h=.5+j*.33;
      if(h>lower-.06&&h<upper+.06)continue;
      box("Plank siding",x+s*(a+.106),h,z,.012,.025,2*b,leather);
    }
    // Front wall has a generous clear approach and a lockable oak door.
    const w=a-.87;
    box("Front wall",x+s*(.87+w/2),(height+.4)/2,z-b,w,height-.4,.21,timberwall,true);
    box("Front sill",x+s*(.87+w/2),.20,z-b,w,.40,.26,stone,true);
    box("Door jamb",x+s*.80,1.15,z-b,.15,2.30,.24,timber,true);
    box("Rear wall",x+s*(a-.09)/2,height/2,z+b,a-.09,height,.22,farm?stone:timberwall,true);
  }
  box("Rear wall",x,height/2,z+b,.18,height,.22,farm?stone:timberwall,true);
  box("Door header",x,(height+2.3)/2,z-b,1.74,height-2.3,.25,timberwall,true);
  if(farm){
    box("Front tie beam",x,height-.075,z-b-.13,2*a,.15,.13,timber);
    for(const s of [-1,1]){
      box("Front upright",x+s*1.02,height/2,z-b-.12,.14,height,.13,timber);
      Beam("Front brace",V(x+s*(a-.1),y+height-.14,z-b-.13),
        V(x+s*1.13,y+.45,z-b-.13),.13,timber);
    }
  }
  door(p.id,p.x,y,p.z,0);
  // Pitched roof, exposed gables, smoked timber under the overhang. A low
  // single storey leaves the complete interior accessible from every entrance.
  const over=a+.35;
  for(const s of [-1,1]){
    const r=box("Cottage roof",x+s*over/2,height+rise/2,z,Math.hypot(over,rise),farm?.27:.17,2*b+.72,cover);
    r.rotation.z=-s*Math.atan2(rise,over);
    for(let j=1;j<=3;j++){
      const f=j/4;
      const course=box(farm?"Thatch roof course":"Shingle course",x+s*over*f,height+rise*(1-f)+.11,z,.065,.055,2*b+.74,cover);
      course.rotation.z=r.rotation.z;
    }
    for(const q of [-1,1]){
      Beam("Gable rafter",V(x,y+height+rise,z+s*b),V(x+q*a,y+height,z+s*b),.11,timber);
      Beam("Gable roof brace",V(x,y+height+.08,z+s*b),V(x+q*(a*.72),y+height+.48,z+s*b),.075,timber);
    }
    // A single doubled triangular gable has the same silhouette as the
    // old row of narrow blocks and needs only six vertices.
    const f=z+s*(b+.08),q=z+s*(b-.08),u=y+height;
    custom("Gable infill",[V(x-a,u,f),V(x,u+rise,f),V(x+a,u,f),V(x-a,u,q),V(x,u+rise,q),V(x+a,u,q)],
      s>0?[0,1,2,3,5,4]:[0,2,1,3,4,5],timberwall);
  }
  Beam("Roof ridge",V(x,y+height+rise,z-b-.35),V(x,y+height+rise,z+b+.35),.19,cover);
  const [bx,bz]=p.bed;
  box("Bedstead",bx,.235,bz,1.12,.47,2.34,timber,true);
  box("Straw tick",bx,.51,bz,1.08,.15,2.29,linen);
  box("Quilt",bx,.615,bz-.19,1.11,.10,1.84,farm?madder:sage);
  box("Pillow",bx,.66,bz+.84,.87,.17,.44,linen);
  box("Headboard",bx,.48,bz+1.17,1.14,.97,.09,timber);
  for(const v of [-.88,-.79,.56])box("Quilt binding",bx,.67,bz+v,1.12,.018,.033,linen);
  // A simple table and a usable settle alongside the wall, not in the
  // doorway. Existing item placement supports belongings on the room floor.
  const tx=x+a-1.05,tz=z+.52;
  Table(tx,tz,farm?1.24:.91,farm?1.05:.69,.77);
  const sy=0.46,sz=z-1.2;
  const place=Table(tx,sz,farm?1.22:.91,.42,sy);
  RegisterSeat(place,V(tx,y,sz),0,sy);
  box("Hanging shelf",x-a+.27,1.48,z+1.75,.32,.07,1.1,timber);
  Taper(tx-.2,.77,tz+.11,.20);
  box("Hearth slab",x+.25,.062,z+b-.42,1.21,.124,.77,stone);
  box("Fireback",x+.25,.70,z+b-.16,1.21,1.40,.19,stone,true);
  for(const s of [-1,1])box("Hearth jamb",x+.25+s*.46,.55,z+b-.47,.21,1.1,.51,stone,true);
  box("Hearth lintel",x+.25,1.13,z+b-.47,1.21,.24,.51,stone,true);
  box("Chimney",x+.25,(height+rise+1.1)/2,z+b-.24,.70,height+rise+1.1,.49,stone);
  box("Chimney coping",x+.25,height+rise+1.15,z+b-.24,.82,.14,.59,stone);
  box("Wool mat",x,.01,z-.06,1.55,.017,1.35,farm?sage:madder);
  finish();
  // A little gravel and a well-worn porch, entirely outside the house.
  const walk=Surface("Cottage track",[118,96,67],2);
  const pathRows=[];
  for(let i=0;i<p.path.length;i++){
    const [xx,zz]=p.path[i],a=p.path[Math.max(0,i-1)],b=p.path[Math.min(i+1,p.path.length-1)];
    const d=V(b[1]-a[1],0,a[0]-b[0]).normalize().scale(.51);
    const v=V(xx,terrain(xx,zz)-.069,zz);
    pathRows.push([v.subtract(d),v.add(d)]);
  }
  sheet("Cottage footpath",walk,pathRows,V(x,0,z),null,true);
  PrivateGardenFence(garden);
}

function PrivateGardenFence(garden){
    if(!garden)return;
    // A snug timber enclosure directly attached to the house wall. Three
    // fence sides close the garden without an exterior gate. A single solid
    // panel per span handles collision; individual battens give it texture.
    const l=garden.cx-garden.hx,r=garden.cx+garden.hx,
      b=garden.cz-garden.hz,t=garden.cz+garden.hz;
    const fence=(x0,z0,x1,z1)=>{
      const dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz),n=Math.ceil(len/.44);
      const xx=(x0+x1)/2,zz=(z0+z1)/2,spread=1.72;
      const ground=floorHeight(xx,zz);
      const p=Piece("Private garden fence",xx,ground+spread/2,zz,dx?len+.06:.12,spread,dz?len+.06:.12,timber,true);
      // Vertical seams on the two faces and irregular plank tips share
      // simple quads rather than a separate six-faced box per plank.
      const verts=[],tris=[];
      for(let i=1;i<n;i++){
        const f=i/n,x=x0+dx*f,z=z0+dz*f,y=floorHeight(x,z);
        for(const sign of [-1,1]){
          const k=verts.length,ox=dz?sign*.064:0,oz=dx?sign*.064:0,wx=dx?.014:0,wz=dz?.014:0;
          verts.push(V(x-wx+ox,y,z-wz+oz),V(x+wx+ox,y,z+wz+oz),V(x+wx+ox,y+spread,z+wz+oz),V(x-wx+ox,y+spread,z-wz+oz));
          tris.push(k,k+1,k+2,k,k+2,k+3);
        }
      }
      custom("Fence plank grooves",verts,tris,leather);
      // A few staggered batten caps break the flat silhouette.
      for(let i=1;i<n;i+=3){
        const f=i/n,x=x0+dx*f,z=z0+dz*f,y=floorHeight(x,z),h=.075+.035*Math.sin(i*2.1);
        Piece("Oak batten tip",x,y+spread+h/2,z,dx?.29:.12,h,dz?.29:.12,timber);
      }
      for(const h of [.40,1.38])Piece("Garden fence rail",xx,ground+h,zz,dx?len+.08:.19,.13,dz?len+.08:.19,leather);
      for(const f of [0,.5,1]){const x=x0+dx*f,z=z0+dz*f,y=floorHeight(x,z);Piece("Oak fence post",x,y+.96,z,.21,1.92,.21,timber);}
    };
    if(garden.side===0){fence(l,b,l,t);fence(l,t,r,t);fence(r,t,r,b);}
    else{fence(l,b,r,b);fence(r,b,r,t);fence(r,t,l,t);}
}

function Window(x, y, z, side, w, h, lit=false) {
  Block("Window recess", V(x, y, z), V(0.16, h + 0.22, w + 0.24), timber);
  x += side * 0.119;
  Block("Lit glass", V(x, y, z), V(0.045, h, w), lit ? amber : iron);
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
  if(z===0) Lantern(x + 3.18, 2.2, z + 0.9);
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
          At(lane, 11),
          At(-1.5, 19),
          At(-0.8, 28),
          At(0.6, 29.4),
          At(4.8, 29.4),
          At(5.45, 28.6),
        ]
      : role == 1
        ? [At(lane, 44), At(2, 35), At(1.4, 31), At(4.5, 31), At(5.55, 30.15)]
        : [At(lane, 7), At(-2.3, 12), At(-2.7, 17), At(-2.2, 20), At(-0.8, 23)];
  let figure = CreateFigure(["Scribe","Seamstress","Porter"][role], Surface("Wool", garment, 2));
  figure.root.position = route[0];
  residents.push({ figure, phase, route, role });
  people.push(figure.root);
}

function Highlands() {
  Valley();

  Block("Gallery floor", V(-16, -0.09, 19), V(3, 0.18, 6), paving, true);
  for (let s = -1; s <= 1; s += 2) {
    Block(
      "Gallery pier",
      V(-14, 1.6, 19 + s * 1.88),
      V(1.12, 3.2, 0.68),
      stone,
      true,
    );
    for (let y of [0.18, 2.47, 2.61])
      Block("Impost", V(-14, y, 19 + s * 1.88), V(1.29, 0.15, 0.85), stone);
    for (let i = 0; i < 12; i++) {
      let u = (i + 0.5) / 12;
      let rise = 1.34 * Math.sqrt(u) * (1.19 - 0.19 * u);
      let y = 2.52 + rise;
      Block(
        "Vault",
        V(-14, (y + 4.62) / 2, 19 + s * 1.56 * (1 - u)),
        V(1.1, 4.62 - y, 0.132),
        stone,
      );
      let voussoir = Block(
        "Arch moulding",
        V(-14, y, 19 + s * 1.56 * (1 - u)),
        V(1.19, 0.21, 0.18 / Math.sqrt(u + 0.15)),
        stone,
      );
      voussoir.rotation = rot(
        s * Math.atan(0.43 / Math.sqrt(u)) * (1 / degree),
        0,
        0,
      );
    }
  }
  Block("Coping", V(-14, 4.64, 19), V(1.32, 0.17, 4.6), stone);
  for (let s of [-1, 1])
    Block(
      "Parapet",
      V(-17, 0.35, 19 + s * 2.11),
      V(0.41, 0.7, 1.78),
      stone,
      true,
    );
  Block("Votive table", V(-13, 0.48, 17.39), V(1.36, 0.96, 0.46), timber, true);
  for (let i = 0; i < 10; i++) {
    let x = -13.56 + i * 0.122,
      h = 0.13 + 0.035 * ((i * 7) % 5);
    Block("Wax", V(x, 0.96 + h / 2, 17.44), V(0.042, h, 0.042), linen);
    Block("Flame", V(x, 1 + h, 17.44), V(0.029, 0.078, 0.029), amber);
  }

  let monk = CreateFigure("Sacristan", Surface("Black monastic wool", [29, 28, 32], 2));
  monk.root.position = V(1.2, 0, 86.05);
  monk.root.rotation = V(0, 0, 0);
  people.push(monk.root);
  prayingFigures.push(monk);
  monk.body.rotation = rot(5, 0, 0);
}
let nextPortrait = 1;
export function CreateFigure(label, wool, identity = 0, customLook=null) {
  const look=customLook?characterLook(customLook):null;
  if(look)wool=Surface("Dyed wool",COLORS[look.color],2);
  let portrait = identity == 0 ? -nextPortrait++ : identity;
  let f = {
    root: Joint(null, label, V(0, 0, 0)),
    wool,
    hands: [], boots: [],
    phase: 0,
    stride: 0, breath:Math.abs(portrait)*2.39,
  };
  f.root.renderRadius=6;
  let monk = label == "Sacristan" || label.endsWith("monk");
  const npc=label!=="Traveler", variant=Math.abs(portrait);
  const longDress=look?look.body===1||look.outfit===2:["Innkeeper","Seamstress","Fruit seller","Farmer","Weaver"].includes(label);
  const apron=["Baker","Innkeeper","Miller","Cheesemonger","Seamstress"].includes(label);
  const trim=monk?Surface("Black scapular",[19,19,22],2):[sage,linen,madder,spruce,grain,leather][variant%6];
  const hem=look?(longDress?-.50:look.outfit===1?-.38:-.28):monk?-.81:longDress?-.69:npc?-.19-.09*(variant%4):-.28;
  if(look?.body)f.root.scaling=V(.88,1,.92);
  if(npc){
    const width=.87+.058*(variant%6);
    f.root.scaling=V(width,.94+.022*((variant*3)%7),width);
  }
  let b = (f.body = Joint(f.root, "Pelvis", V(0, 0.86, 0)));
  Form(
    b,
    "Gathered tunic",
    wool,
    R(hem, longDress?.31:.26, .22),
    R(-0.05, 0.194, 0.145),
    R(0.12, 0.16, 0.118),
    R(0.33, 0.204, 0.14, 0.008),
    R(0.48, 0.212, 0.124),
    R(0.55, 0.083, 0.093),
  );
  Form(b, "Girdle", monk?trim:leather, R(0.07, 0.18, 0.135), R(0.117, 0.173, 0.13));
  Form(
    b,
    "Collar",
    monk ? wool : linen,
    R(0.51, 0.109, 0.109),
    R(0.61, 0.078, 0.078),
  );
  ShapeHead(f, portrait, monk,look);
  if(monk){
    Form(b,"Folded cowl",wool,R(.27,.16,.123,-.1),R(.44,.24,.16,-.065),R(.57,.135,.13,-.04));
    Block("Scapular",V(0,-.17,.176),V(.205,1.18,.025),trim,false,b).rotation.x=.085;
  }else if(npc){
    Form(b,"Woven hem",trim,R(hem+.012,longDress?.314:.264,.224),R(hem+.05,longDress?.305:.257,.217));
    if(apron){
      Block("Apron",V(0,(hem+.13)/2,.189),V(.29,.066-hem,.025),label==="Baker"?leather:linen,false,b).rotation.x=.11;
    }else{
      Block("Belt purse",V(.152,.005,.113),V(.112,.14,.076),leather,false,b);
      Oval("Clasp",b,V(.089,.43,.159),V(.057,.057,.022),grain);
    }
  }
  let cloth =
    label == "Traveler" ? Surface("Umber mantle",look?COLORS[(look.color+3)%COLORS.length]:[102, 83, 60, 255], 2) : monk?wool:trim;
  let mantleLength = look?[.17,.63,.37][look.outfit]:monk ? 1.16 : apron?.25:0.45 + 0.27 * repeat(portrait * 0.38197, 1);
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
    R(-Math.min(.4,mantleLength*.72), 0.203, 0.059, -0.073),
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
      R(-0.243, monk?.112:.054, monk?.105:.055),
      R(-0.114, 0.082, 0.077),
      R(0.024, 0.072, 0.076),
    );
    f.hands.push(
      Form(
        elbow,
        "Hand",
        PortraitSkin(portrait,look),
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
    const ankle=Joint(knee,"Ankle",V(0,-.364,0));
    f.boots.push(ankle);
    Form(
      ankle,
      "Boot",
      leather,
      R(-.072, 0.073, 0.143, 0.067),
      R(-.016, 0.072, 0.141, 0.065),
      R(.054, 0.059, 0.071),
      R(.081,.062,.074),
    );
    Form(
      knee,
      "Calf",
      iron,
      R(-.346,.057,.071),
      R(-0.18, 0.07, 0.077),
      R(-0.082, 0.079, 0.083),
      R(0.031, 0.066, 0.072),
    );
    if (s < 0) {
      f.leftArm = arm;
      f.leftElbow = elbow;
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

function PortraitSkin(identity,look=null) {
  if(look)return PortraitTint(SKINS[look.skin]);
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

function ShapeHead(figure, id, monk,look=null) {
  let h = (figure.head = Joint(figure.body, "Head", V(0, 0.64, 0)));
  let flesh = PortraitSkin(id,look);

  let face = look?.face??PortraitIndex(id, 923177, 4),
    hairStyle = look?.hair??PortraitIndex(id, 1069817, 4);
  h.scaling = V(0.89 + face * 0.075, 1.02 + (face % 2) * 0.09, 1);
  let hair = look?PortraitTint(HAIR[look.hairColor]):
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
  const local=figure.root.name!=="Traveler";
  const build=local ? PortraitIndex(id,19349663,7)-3 : 0;
  const profile=local ? PortraitIndex(id,83492791,5)-2 : 0;
  h.scaling.x+=build*.026;
  h.scaling.y-=build*.019;
  let jaw = 0.046 + face * 0.009 + build*.004,
    nose = 0.115 + (face % 3) * 0.015 + profile*.006;
  Form(
    h,
    "Jaw and cheekbones",
    flesh,
    R(-0.066, 0.042, 0.07, 0.031),
    R(-0.038, jaw, 0.082, 0.034),
    R(0.009, 0.085+build*.003, 0.091, 0.026),
    R(0.065, 0.086, 0.097, 0.017),
    R(0.128, 0.076, 0.086),
    R(0.157, 0.046, 0.053),
  );
  Form(
    h,
    "Nasal bridge",
    flesh,
    R(0.007, 0.019+build*.002, 0.027, nose),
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
    let x = side * (0.037 + face * 0.002 + profile*.002);
    let z = 0.108 - face * 0.001;
    Oval("Eye", h, V(x, 0.061, z), V(0.029, 0.012, 0.009), eyeWhite);
    Oval("Iris", h, V(x, 0.061, z + 0.005), V(0.012, 0.012, 0.007), iris);
    Oval("Brow", h, V(x, 0.083+profile*.003, z), V(0.038, 0.009, 0.012), hair).rotation =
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
      R(look?[-.015,-.035,-.08,-.17,-.045][hairStyle]:hairStyle == 3 ? -0.1 : -0.032, 0.079, 0.05, -0.057),
      R(0.084, 0.097, 0.096, -0.021),
      R(0.147, 0.08, 0.09),
      R(0.181, 0.048, 0.054),
    );
    if(look&&hairStyle===4)Oval("Bound hair",h,V(0,.01,-.10),V(.11,.12,.12),hair);
    if(look&&hairStyle===3)for(const sign of [-1,1])Oval("Long hair",h,V(sign*.082,-.10,-.032),V(.055,.23,.12),hair);
    let cap = look?(look.outfit===2?1:2):PortraitIndex(id, 1923821, 3);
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
  const role=figure.root.name;
  if(["Innkeeper","Fruit seller","Seamstress","Weaver","Farmer"].includes(role)){
    Form(h,"Linen veil",linen,R(-.171,.147,.095,-.094),R(.033,.109,.088,-.035),R(.144,.106,.124),R(.204,.073,.085));
    return;
  }
  if(["Miller","Fisherman","Forester","Beekeeper"].includes(role)){
    Form(h,"Broad felt brim",leather,R(.113,.184,.19),R(.136,.174,.181),R(.15,.103,.11),R(.225,.071,.077));
    Form(h,"Tapered beard",hair,R(-.153,.032,.027,.098),R(-.057,.078,.064,.067),R(-.022,.073,.051,.056));
    return;
  }
  if(look){
    if(look.beard===1||look.beard===2)Oval("Beard",h,V(0,look.beard===2?-.075:-.052,.093),V(.103,look.beard===2?.105:.042,.072),hair);
    if(look.beard===1||look.beard===3)Oval("Moustache",h,V(0,-.017,.125),V(.069,.012,.018),hair);
    return;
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

// Two equal leg segments fold in opposite directions above a level sole.
export function bend(f,pitch,knee){
  const half=knee*.5;
  f.body.rotation.x=pitch;
  f.body.position.set(0,.072+.728*Math.cos(half)+.06*Math.cos(pitch),.06*Math.sin(pitch));
  f.leftLeg.rotation.x=f.rightLeg.rotation.x=-pitch-half;
  f.leftKnee.rotation.x=f.rightKnee.rotation.x=knee;
  for(const ankle of f.boots)ankle.rotation.x=-half;
}
export function Animate(f, amount, reverse=false, elapsed=Time.deltaTime) {
  for(const ankle of f.boots)ankle.rotation.x=0;
  if(f.swimArms||f.millArms){
    f.rightArm.rotationQuaternion=f.rightElbow.rotationQuaternion=null;
    f.swimArms=f.millArms=false;
  }
  if(f.stroking){
    f.leftArm.rotationQuaternion=f.leftElbow.rotationQuaternion=null;
    f.leftElbow.rotation=rot(-16,0,0);
    f.stroking=false;
  }
  f.stride = approach(f.stride, amount, elapsed * 4.7);
  const pace=f.sprint||0;
  // Blend walk into a compact jog, then lengthen the same continuous stride.
  const blend=Math.min(1,2*pace),fast=Math.max(0,2*pace-1);
  const run=blend*blend*(3-2*blend)*f.stride;
  const reach=fast*fast*(3-2*fast);
  f.runWeight=run*(.72+.28*reach);
  f.phase += elapsed * ((9.5+3.6*pace) * f.stride) * (reverse?-1:1);
  let a = Math.sin(f.phase) * f.stride,
    b = Math.sin(f.phase * 2) * f.stride;
  let swing = Math.cos(f.phase) * f.stride;
  let liftL = Math.max(0, -swing),
    liftR = Math.max(0, swing);
  f.body.position = V(
    0.019 * swing,
    0.86 - 0.061 * a * a,
    0,
  );
  f.body.rotation = rot(3 * f.stride, -a * 4, swing * 2);
  f.leftLeg.rotation = rot(a * 25 - 24 * liftL, 0, 0);
  f.rightLeg.rotation = rot(-a * 25 - 24 * liftR, 0, 0);
  f.leftKnee.rotation = rot(47 * liftL, 0, 0);
  f.rightKnee.rotation = rot(47 * liftR, 0, 0);
  if (f.riding) { f.leftElbow.rotation = rot(-16,0,0); f.riding=false; }
  f.leftArm.rotation = rot(-a * 21 + 4, 0, -6);
  f.rightArm.rotation = rot(a * 21 + 4, 0, 6);
  if(run>0){
    // Each foot sweeps back through stance then folds up and through.
    // Solve hip and knee angles from the ankle path, keeping the trunk
    // pitched independently of the lower body.
    const lean=reverse?.04+.02*reach:.115+.115*reach;
    const length=.297+.053*reach;
    const height=.813-.009*reach-(.029+.014*reach)*Math.cos(2*f.phase);
    f.body.position.y+=(height-f.body.position.y)*run;
    f.body.rotation.x+=(lean-f.body.rotation.x)*run;
    f.body.rotation.y-=(.055+.04*reach)*a*run;
    for(let i=0;i<2;i++){
      const leg=i?f.rightLeg:f.leftLeg,knee=i?f.rightKnee:f.leftKnee;
      const phase=f.phase+i*Math.PI;
      const swing=Math.max(0,-Math.cos(phase));
      const forward=-length*Math.sin(phase);
      const lift=swing*(.145+.09*reach-(.065+.055*reach)*forward/length);
      const drop=height-.06*Math.cos(lean)-.072-lift;
      const half=Math.acos(Math.min(1,Math.hypot(drop,forward)/.728));
      const hip=-Math.atan2(forward,drop)-half;
      leg.rotation.x+=(hip-lean-leg.rotation.x)*run;
      knee.rotation.x+=(2*half-knee.rotation.x)*run;
      f.boots[i].rotation.x=((.44+.26*reach)*swing-hip-2*half)*run;
    }
    f.leftArm.rotation.x-=run*((.13+.26*reach)*a+.11+.06*reach);
    f.rightArm.rotation.x+=run*((.13+.26*reach)*a-.11-.06*reach);
  }
  if(f.sprint!==undefined)f.leftElbow.rotation.x=(-16-53*f.runWeight)*degree;
  const breath=Math.sin(Time.time*1.48+f.breath)*(1-f.stride);
  f.leftArm.position.y=f.rightArm.position.y=.46+.004*breath;
  f.cape.rotation = rot(7*f.stride+19*pace*f.stride+2*Math.sin(2*f.phase-.52)*f.stride+.52*breath,3*a,-2*swing);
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
  for(const ankle of figure.boots)ankle.rotation.x=0;
  // Lean forward while shifting weight, then settle back on the bench.
  figure.body.rotation = rot(5*blend+16*Math.sin(Math.PI*blend), 0, 0);
  // Solve the thigh angle from the seat, leaving the shin upright.
  const pitch=figure.body.rotation.x;
  const knee=Math.acos(Math.min(1,Math.max(0,(figure.body.position.y-.06*Math.cos(pitch)-.436)/.364)));
  figure.leftLeg.rotation = figure.rightLeg.rotation = V(-knee-pitch,0,0);
  figure.leftKnee.rotation = figure.rightKnee.rotation = V(knee,0,0);
  if(seatHeight<.2)figure.leftKnee.rotation=figure.rightKnee.rotation=V(knee-1.06*blend,0,0);
  figure.leftArm.rotation = rot(-31 * blend, 0, -8+12*blend);
  figure.rightArm.rotation = rot(-31 * blend, 0, 8-12*blend);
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
// West of the candle arch. Keep the existing parcels and street openings.
function BackCourts() {
  const lime = Surface("Sunwashed lime", [164, 139, 109], 2),
    leaf = Surface("Pear leaves", [56, 73, 46], 2),
    fruit = Surface("Pear skin", [175, 144, 65], 2),
    clay = Surface("Earthenware", [134, 66, 44], 2),
    rain = Surface("Basin", [53, 72, 77], -1);
  const rng = new Random(9451),
    rand = () => rng.NextDouble();
  const floor = (x, z, w, d, y = -0.024) =>
    Piece("Back lane", x, y - 0.06, z, w, 0.12, d, paving, true);
  function wall(x, z, w, d, h) {
    Piece("Garden wall", x, h / 2 - 0.03, z, w, h + 0.06, d, stone, true);
    Piece("Weathered cap", x, h + 0.06, z, w + 0.09, 0.13, d, roof);
  }
  function bench(x, z, a) {
    const across = a % 180 === 0;
    const top = Table(x, z, across ? 2 : 0.49, across ? 0.49 : 2, 0.49);
    RegisterSeat(top, V(x, 0, z), a, 0.49);
  }
  function door(x, z, s) {
    Piece("Oak planks", x, 1.06, z, 0.11, 2.12, 1.08, timber);
    for (let t of [-1, 1]) {
      Piece("Jamb", x, 1.12, z + t * 0.59, 0.19, 2.25, 0.15, stone);
      Piece(
        "Strap",
        x + s * 0.066,
        1 + t * 0.68,
        z - 0.17,
        0.04,
        0.065,
        0.64,
        iron,
      );
    }
    Piece("Latch", x + s * 0.1, 1, z + 0.34, 0.11, 0.07, 0.16, iron);
    Piece("Lintel", x, 2.22, z, 0.25, 0.2, 1.47, stone);
  }
  function tree(x, z, h) {
    Piece("Pear trunk", x, h * 0.25, z, 0.31, h * 0.54, 0.31, timber, true);
    for (let i = 0; i < 6; i++) {
      let a = i * 2.4,
        X = x + Math.cos(a) * 1.06,
        Z = z + Math.sin(a) * 1.08,
        Y = h * (0.61 + 0.25 * rand());
      Beam("Bough", V(x, h * 0.35, z), V(X, Y, Z), 0.145, timber);
      Oval(
        "Pear crown",
        null,
        V(X, Y, Z),
        V(2.3, 2.1 + rand(), 2.4),
        i % 3 ? sage : leaf,
      );
      for (let j = 0; j < 3; j++)
        Oval(
          "Hanging pear",
          null,
          V(X + rand() - 0.5, Y - 0.99 - rand() * 0.26, Z + rand() - 0.5),
          V(0.13, 0.19, 0.13),
          fruit,
        );
    }
  }
  // A court framed by two gables, with a covered domestic gallery.
  House(-24.5, 14, -1, 10);
  House(-24.5, 25, -1, 11);
  floor(-19.63, 19.53, 5.26, 9.2);
  floor(-18.97, 26.55, 2.64, 5.03, -0.017);
  wall(-17.69, 15.07, 2.86, 0.32, 1.36);
  wall(-22.3, 19.48, 0.38, 5.14, 2.58);
  Piece("Gallery infill", -22.29, 3.48, 19.5, 0.36, 2.2, 5.14, lime, true);
  Piece("Covered walk", -21.35, 2.42, 19.53, 1.97, 0.21, 10.16, timber, true);
  Piece(
    "Gallery eaves",
    -21.27,
    4.79,
    19.53,
    2.56,
    0.16,
    10.54,
    roof,
    true,
  ).rotation.z = -0.22;
  for (let i = 0; i <= 5; i++) {
    const z = 14.57 + i * 1.98;
    Piece("Gallery upright", -20.54, 2.21, z, 0.16, 4.46, 0.16, timber, true);
    Piece("Stone shoe", -20.54, 0.19, z, 0.33, 0.4, 0.32, stone);
    for (let s of [-1, 1])
      Beam(
        "Knee brace",
        V(-20.54, 1.75, z),
        V(-20.54, 2.35, z + s * 0.57),
        0.105,
        timber,
      );
  }
  for (const y of [2.65, 3.39, 4.43])
    Piece("Handrail", -20.54, y, 19.52, 0.13, 0.13, 10.08, timber);
  for (let i = 0; i < 35; i++)
    Piece(
      "Baluster",
      -20.54,
      3.01,
      14.62 + i * 0.286,
      0.064,
      0.76,
      0.068,
      timber,
    );
  for (const z of [17.9, 21.2]) Window(-22.08, 3.55, z, 1, 0.71, 0.91);
  door(-22.09, 19.6, 1);
  // Outside stair to the upper household door.
  for (let i = 0; i < 13; i++)
    Piece(
      "Loft step",
      -21.32,
      0.095 + i * 0.194,
      10.74 + i * 0.29,
      1.18,
      0.18,
      0.31,
      timber,
    );
  for (let x of [-21.85, -20.79]) {
    Beam("Stringer", V(x, -0.03, 10.6), V(x, 2.39, 14.45), 0.17, timber);
    Beam("Stair rail", V(x, 0.95, 10.6), V(x, 3.37, 14.45), 0.103, timber);
    for (let i = 0; i < 4; i++)
      Piece(
        "Stair post",
        x,
        0.5 + i * 0.8,
        10.6 + i * 1.28,
        0.1,
        1,
        0.1,
        timber,
      );
  }
  Piece("Stair cupboard", -21.32, 0.89, 13.51, 1.16, 1.78, 1.92, timber);
  Piece(
    "Gallery foundation",
    -21.31,
    1.12,
    19.53,
    1.52,
    2.35,
    10.16,
    stone,
    true,
  );
  door(-20.49, 19.58, 1);
  Piece("Gallery end rail", -21.31, 2.93, 24.49, 1.75, 0.9, 0.13, timber, true);
  Cask(-16.98, 17.41);
  for (const z of [16.16, 22.83]) {
    Piece("Loft door", -22.1, 3.47, z, 0.14, 1.95, 0.97, timber);
    Piece("Loft latch", -21.97, 3.44, z + 0.28, 0.16, 0.09, 0.18, iron);
  }
  wall(-19.8, 9.19, 5.41, 0.27, 1.28);
  wall(-20.65, 12.51, 0.12, 3.64, 0.84);

  wall(-22.01, 12.51, 0.12, 3.64, 0.84);
  wall(-16.35, 12.45, 0.25, 4.94, 1.12);
  wall(-22.57, 28.58, 0.34, 1.76, 1.56);
  wall(-14.7, 52.06, 5.35, 0.31, 1.32);
  bench(-18.06, 15.76, 0);
  // An open trough below the back wall, fed by a brass pipe.
  Piece("Cistern", -16.95, 0.31, 25.55, 1.09, 0.68, 2.38, stone, true);
  Piece("Still water", -16.96, 0.66, 25.55, 0.89, 0.04, 2.11, rain);
  for (const s of [-1, 1]) {
    Piece("Basin rim", -16.95 + s * 0.49, 0.71, 25.55, 0.11, 0.17, 2.38, stone);
    Piece("Basin end", -16.95, 0.71, 25.55 + s * 1.13, 1, 0.17, 0.12, stone);
  }
  Piece("Spout", -16.69, 1.32, 25.55, 0.62, 0.1, 0.1, grain);
  Piece("Trickle", -16.98, 0.98, 25.55, 0.018, 0.63, 0.018, linen);
  Window(-16.38, 3.16, 24.8, -1, 0.77, 1.11);
  wall(-21.37, 29.05, 2.83, 0.35, 1.79);
  wall(-14.65, 29.05, 6.68, 0.35, 1.79);
  for (const x of [-20, -18]) {
    Piece("Wicket post", x, 1.25, 29.05, 0.2, 2.57, 0.22, timber, true);
    Beam(
      "Wicket brace",
      V(x, 1.87, 29.04),
      V(x + (x === -20 ? 0.5 : -0.5), 2.43, 29.04),
      0.115,
      timber,
    );
  }
  Piece("Gate beam", -19, 2.46, 29.05, 2.6, 0.16, 0.35, timber, true);
  // Kitchen garden with an old pear tree and a turn back toward the street.
  wall(-22.68, 32.68, 0.35, 7.46, 1.62);
  wall(-22.68, 40.65, 0.35, 4.12, 1.62);
  Piece("Vine gate lintel", -22.68, 2.44, 37.5, 0.44, 0.24, 2.66, timber, true);
  for (const z of [36.4, 38.6])
    Piece("Vine gate jamb", -22.68, 1.2, z, 0.42, 2.4, 0.24, stone, true);
  wall(-18.62, 42.56, 8.18, 0.35, 1.32);
  wall(-11.62, 32.43, 0.33, 6.75, 1.18);
  floor(-19.13, 33.05, 1.52, 8);
  floor(-14.18, 37.5, 11.08, 1.52, -0.032);
  floor(-6.34, 37.5, 5.09, 1.17, -0.021);
  floor(-10.1, 40.48, 1.76, 22.9, -0.042);
  floor(-12.83, 41.28, 3.76, 1.68);
  floor(-7.34, 51.83, 7.26, 1.73, -0.029);
  for (const x of [-16.73, -13.85]) {
    for (const z of [31.63, 34.62]) {
      Piece("Cultivated earth", x, 0.075, z, 2.22, 0.34, 2.27, leather, true);
      for (const s of [-1, 1]) {
        Piece("Bed edge", x + 1.11 * s, 0.17, z, 0.075, 0.19, 2.35, timber);
        Piece("Bed end", x, 0.17, z + 1.14 * s, 2.22, 0.19, 0.075, timber);
      }
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const a = x + (i - 1.5) * 0.51,
            b = z + (j - 1.5) * 0.51,
            h = 0.24 + rand() * 0.23;
          Oval(
            "Kitchen greens",
            null,
            V(a, 0.29, b),
            V(0.41, h, 0.42),
            i % 2 ? sage : leaf,
          );
          if (z > 33 && x < -15) {
            Piece("Stem", a, 0.45, b, 0.022, 0.54, 0.022, sage);
            Oval(
              "Hollyhocks",
              null,
              V(a, 0.68, b),
              V(0.14, 0.21, 0.14),
              j % 2 ? madder : linen,
            );
          }
        }
    }
  }
  tree(-20.91, 39.4, 5.2);
  tree(-21.38, 32.56, 4.55);
  bench(-18.34, 41.77, 180);
  Table(-21.85, 35.45, 0.73, 2.1, 0.77);
  for (let j = 0; j < 3; j++) {
    const z = 34.78 + j * 0.62;
    Form(
      null,
      "Pot",
      clay,
      R(0, 0.12, 0.12),
      R(0.32, 0.2, 0.2),
      R(0.37, 0.21, 0.21),
    ).position = V(-21.85, 0.77, z);
    Oval("Sage", null, V(-21.85, 1.19, z), V(0.43, 0.35, 0.45), sage);
  }
  // Back lane leading past the weaver's house to the northern gate.
  House(-14.07, 46.29, 1, 10);
  House(-20.41, 46.44, 1, 12);
  wall(-22.68, 50.3, 11.75, 0.34, 1.88);
  for (let z of [33, 40, 47]) Window(-8.79, 2.99, z, -1, 0.8, 1.04);
  Window(-8.8, 1.25, 42.05, -1, .71, .91);
  Cask(-11.33, 47.9);
  Beam("Line", V(-16.63, 3.14, 45.9), V(-17.99, 3.02, 45.9), 0.027, leather);
  for (let i = 0; i < 3; i++)
    Piece(
      "Drying linen",
      -16.86 - i * 0.45,
      2.64,
      45.9,
      0.38,
      0.89 - i * 0.07,
      0.04,
      i === 2 ? madder : linen,
    );
}

// Supabase stores X/Z. The enclosed base gives each spot one floor height.
export function floorHeight(x, z) {
  const deck = deckAt(x, z);
  if (deck !== null) return deck;
  if (z > 90 || z < 0 || x < -30) return terrain(x, z);
  if (x < -22.18 || x > -20.54 || z < 10.59 || z > 24.62) return 0;
  return Math.min(2.525, (z - 10.59) * 0.67);
}

// A narrow spring in the north broadens into the village reach, then flows south.
const smoothStep = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t));
export function RiverCenter(z) {
  const u = smoothStep((z - 96) / 42),
    d = smoothStep((31 - z) / 24);
  return (
    (23.7 +
      2.1 * smoothStep((60 - z) / 20) +
      0.65 * Math.sin((z - 55) * 0.17)) *
      (1 - u - d) +
    // Bend west around the castle spur, leaving a level bank below its foundations.
    u * (7 + 6 * Math.sin(z * 0.048) + 3 * Math.cos(z * 0.091)) -
    5 * smoothStep((z - 100) / 27) * (1 - smoothStep((z - 155) / 34)) +
    d * (32 + 4 * Math.sin(z * 0.042) + 2 * Math.sin(z * 0.113))
  );
}
// Half-width. Only the final rocky headwaters taper below boating width.
export const riverWidth = (z) =>
  lerp(
    7.6 +
      1.12 * Math.sin(z * 0.051) * smoothStep((Math.abs(z - 75) - 25) / 42) +
      0.48 * Math.cos(z * 0.107) * smoothStep((Math.abs(z - 75) - 25) / 50),
    1.28,
    smoothStep((z - 1520) / 80),
  );
export const waterLevel = (z) => valleyY(z) - 0.54;
export function channelDepth(x, z) {
  if (z > 1600) return 0;
  const u = Math.abs(x - RiverCenter(z)) / riverWidth(z);
  return (
    Math.min(3.55 + 0.38 * Math.sin(z * 0.063), riverWidth(z) * 0.56) *
    clamp((1 - u) / 0.52)
  );
}
// This is a separate foot-travel surface; canExplore still means dry land
// for horses, buildings, docking, camps, and all existing landscape checks.
export function waterContact(x,z,underBridge=false){
 if(inMill(x,z))return null;
 if(z< -1560||z>1600)return null;
 const make=(level,bed,kind)=>{
   const deck=deckAt(x,z);
   if(deck!==null&&!(underBridge&&deck>level+1.4))return null;
   const depth=Math.max(0,level-bed);
   return {level,bed,depth,kind,swim:smoothStep((depth-.72)/.55),y:Math.max(bed,level-.96)};
 };
 const tr=x>90&&x<136&&z>132&&z<166?tarnRadius(x,z):Infinity;
 if(tr<=1.025){
   const bed=tr<1?.006-tarnDepth(x,z):floorHeight(x,z);
   return make(.006,bed,"tarn");
 }
 const w=x> -20&&x<55?riverWidth(z):0,d=w?Math.abs(x-RiverCenter(z))-w:Infinity;
 if(d<=.88&&!onPier(x,z)){
   const level=waterLevel(z);
   // The rendered bank rises from the water to the dry valley over .85m.
   const bed=d<=0?level-channelDepth(x,z):level+(floorHeight(x,z)-level)*clamp(d/.85);
   return make(level,bed,"river");
 }
 // Both small streams are currently shallow, so they are waded rather
 // than treating a hand-width torrent as a swimming pool.
 if(x<15&&x> -1259&&z>=-420&&z<=500){
   const u=-x,span=u<180?3.2:brookWidth(u)*smoothStep((1259-u)/10);
   if(Math.abs(z-brook(u))<span){
     const level=brookWater(u);return make(level,Math.min(level,floorHeight(x,z)),"brook");
   }
 }
 if(z>=224&&z<762&&x>115&&x<154&&Math.abs(x-alpineChannel(z))<alpineWidth(z)){
   const level=alpineWater(z);return make(level,Math.min(level,floorHeight(x,z)),"torrent");
 }
 return null;
}
// Camera collision uses the actual underwater terrain, not the old flat
// village walking plane. A camera above a bridge still respects the deck;
// below its arch it can continue to follow a swimmer.
export function cameraGround(x,z,pivotY){
 const water=waterContact(x,z,true);
 if(!water)return floorHeight(x,z);
 const deck=deckAt(x,z);
 return deck!==null&&pivotY>=deck+.12?deck:water.bed;
}
const valleyY = (z) =>
  Math.max(0, z - 1260) * 0.067 + Math.min(0, z + 140) * 0.008;
const ascent = (z) => clamp((z - 92) / 38);
export const roadX = (z) => 39 + 6.5 * Math.sin(2 * Math.PI * ascent(z));
const hillFoot = (z) => Math.max(21, RiverCenter(z) + riverWidth(z) + 3.9);
function terrain(x, z) {
  if(x>90&&x<136&&z>132&&z<166&&tarnRadius(x,z)<1)return .006-tarnDepth(x,z);
  if(x<=-180)return H(-x,z);
  if(z>=-292&&z<=-284&&x<RiverCenter(z))return valleyY(z)-(.77-.334*(15-x)/195)*Math.max(0,1-Math.abs(z+288)/4);
  if(x>=64 && z>=224 && z<=1056)return walkHeight(x,z)??marchHeight(x,z);
  if(z>=224&&z<=1056&&x>=20)return marchHeight(x,z);
  if(x < -4){
    const rise=24*smoothStep((-x-70)/43)*smoothStep((z-68)/94);
    return valleyY(z)+countryHeight(x,z)+rise;
  }
  if (z <= 92 || z >= 176) return valleyY(z);
  const hill =
    15 *
    ascent(z) *
    clamp((176 - z) / 26) *
    (x < 39
      ? clamp((x - hillFoot(z)) / Math.min(7, 39 - hillFoot(z)))
      : clamp((64 - x) / 14));
  return valleyY(z) + hill;
}
export function canExplore(p) {
  const { x, z } = p;
  if (z > 1597 && z < 1604 && Math.abs(x - 14) < 7.6) return false;
  if(tarnRadius(x,z)<1.012 && deckAt(x,z)===null)return false;
  if (z < -1560 || z > 1610 || InRiver(p)) return false;
  const bank = Math.abs(x - RiverCenter(z));
  return (
    (x>=-1465 && x<=-165 && z>=-420 && z<=500) ||
    (z >= -138 && z <= 226 && x >= -165 && x <= 165) ||
    (z>226 && z<=996 && x>=60 && x<=1310) || (z>226 && z<=996 && x>=RiverCenter(z)+riverWidth(z) && x<60) ||
    (z > 100 && z <= 147 && x >= -70 && x <= 0) ||
    bank <= riverWidth(z) + 9 ||
    (z > 85 && z < 153 && x >= 18 && x <= 54)
  );
}
// Local origins let Babylon cull river and hillside sections independently.
function sheet(name, m, rows, origin, paint=null, terrainSurface=false, normalAt=null) {
  if(name==="Valley"&&rows.some(row=>row.length!==rows[0].length))throw new Error("Valley cross-section topology mismatch");
  const points = [],
    indices = [];
  for (const row of rows) {
    const n = row.length;
    for (let i = 0; i < n; i++) {
      const k = points.length;
      points.push(row[i].subtract(origin));
      if (k >= n && i) indices.push(k - n - 1, k - n, k - 1, k - 1, k - n, k);
    }
  }
  const mesh = custom(name, points, indices, m);
  mesh.position = origin;
  mesh.landscape = true;
  mesh.paint=paint;
  mesh.terrainSurface=terrainSurface;
  // East-going and west-going ribbons have opposite winding. They are
  // still top surfaces; orient the light consistently on both halves.
  if(terrainSurface)for(let i=0;i<mesh.data.normals.length;i+=3){
    if(mesh.data.normals[i+1]<0)for(let j=0;j<3;j++)mesh.data.normals[i+j]*=-1;
  }
  // Match normals at shared borders without recomputing meshes during play.
  if(normalAt)for(let i=0;i<points.length;i++){
    const v=points[i].add(origin),n=normalAt(v.x,v.y,v.z);
    if(n){mesh.data.normals[i*3]=n.x;mesh.data.normals[i*3+1]=n.y;mesh.data.normals[i*3+2]=n.z;}
  }
  return mesh;
}
export function groundNormal(height,x,z){
 const d=2;
 return V(height(x-d,z)-height(x+d,z),2*d,height(x,z-d)-height(x,z+d)).normalize();
}
function Valley() {
  const water = Surface("River", [44, 77, 83], -1),
    shingle = Surface("Wet gravel", [126, 111, 86], 2);
  water.River = true;
  shingle.WorldScale = 0.22;
  const rng = new Random(612),
    r = () => rng.NextDouble();
  for (let start = -1760; start < 1760; start += 64) {
    const origin = V(0, 0, start + 32),
      beds = [],
      surface = [],
      banks = [[], []];
    const local = start >= -160 && start < 256;
    for (let j = 0; j <= 64; j += local ? 1 : start>=224&&start<1056 ? 2 : 4) {
      const z = start + j,
        x = RiverCenter(z),
        y = valleyY(z),
        w = riverWidth(z);
      const foot = hillFoot(z);
      const shoulder = foot >= 39 ? foot + 1 : Math.min(39, foot + 7);
      const coast = z <= 1600 ? waterLevel(z) : y - 0.08;
      const row = [
        ...[
          -76, -67, -62, -60, -54, -52, -46, -44, -38, -30, -24, -18, -12,
        ].map((a) => {
          const col =
            a <= -24 ? a : -24 + (a + 24) * Math.min(1, (x - w - 1 + 24) / 12);
          return V(col, terrain(col, z) - 0.08, z);
        }),
        V(x - w - 0.85, z===-288?coast-.2:y - 0.08, z),
        ...[-1, -0.48, 0, 0.48, 1].map((u) =>
          V(x + u * w, coast - channelDepth(x + u * w, z), z),
        ),
        V(x + w + 0.85, y - 0.08, z),
        ...(start>=224&&start<1056
          ? Array.from({length:33},(_,i)=>foot+(64-foot)*i/32)
          : [foot, shoulder, Math.max(50, shoulder + 1), 64]).map((a) =>
          V(a, terrain(a, z) - .08, z),
        ),
      ];
      for (let side of [-1, 1]) {
        const cut=side>0 && start>=224 && start<1056;
        const expanded=start>=-224 && start<304;
        if(expanded && side<0)for(let col=-80;col>=-180;col-=4)row.unshift(V(col,terrain(col,z)-.08,z));
        const spread=smoothStep((z+320)/96)*(1-smoothStep((z-304)/96));
        const eastEdge=Math.max(85,x+45)+(184-Math.max(85,x+45))*spread;
        const edge=side<0?(expanded?-184:Math.min(-79,x-45)):eastEdge;
        if(side>0&&!cut){
          const shoulder=64+(edge-64)*.92;
          // Tessellate the tarn basin, not a single flat quad under the water.
          if(start>=96&&start<224)for(let a=66;a<=156;a+=2)row.push(V(a,terrain(a,z)-.08,z));
          row.push(V(shoulder,terrain(shoulder,z)-.08,z));
        }
        const hills = [0, 1, 2, 3].map((i) =>
          V(
            edge + side * i * 20,
            terrain(edge,z) -
              0.08 +
              (i===0?0:i*(5+noise(z*.027,i+side*5)*15)*(side>0?smoothStep(Math.min(Math.abs(z-224),Math.abs(z-1056))/84):1)),
            z,
          ),
        );
        if(side<0 && start>=-608 && start<736){
          if(!expanded)for(let col=-80;col>=-180;col-=4)row.unshift(V(col,terrain(col,z)-.08,z));
        }else if (side < 0) row.unshift(...hills.reverse());
        else if(!cut)row.push(...hills);
        if (z <= 1600) {
          const bx = x + side * w;
          banks[(side + 1) / 2].push([
            V(bx - side * 0.1, coast - 0.015, z),
            V(bx + side * 0.85, y - 0.064, z),
            V(bx + side * (0.96 + 0.37 * noise(z * 0.58, side)), y - 0.069, z),
          ]);
        }
      }
      beds.push(row);
      if (z <= 1600)
        surface.push([V(x - w, waterLevel(z), z), V(x + w, waterLevel(z), z)]);
    }
    sheet("Valley",earth,beds,origin,(x,y,z)=>{
      const base=terrainTint(x,y,z),rd=z<=1600?channelDepth(x,z):0,td=tarnDepth(x,z),depth=Math.max(rd,td);
      const wet=smoothStep(depth/.42);
      const gravel=[.36,.33,.25];
      return base.map((v,i)=>v+(gravel[i]-v)*wet);
    },true,(x,y,z)=>{
      if(z!==start&&z!==start+64&&x!==-180&&x!==64)return null;
      if(Math.abs(x-RiverCenter(z))<riverWidth(z)+1.2||!(-180<=x&&x<=177))return null;
      if(Math.abs(y-(terrain(x,z)-.08))>.025)return null;
      return groundNormal(terrain,x,z);
    });
    if (surface.length > 1) {
      const stream = sheet("Flowing reach", water, surface, origin);
      stream.data.uvs = surface.flatMap(() => [0, 0, 1, 0]);
      for (const bank of banks) sheet("Waterline", shingle, bank, origin);
    }
    // Submerged gravel and worn stones remain purely scenery; don't add
    // them to the persistent collectible-resource table or alter existing RNG.
    if(start>=-224&&start<352){
      const below=new Random(9137+start);
      for(let i=0;i<9;i++){
        const z=start+64*below.NextDouble(),side=i%2?1:-1;
        const x=RiverCenter(z)+side*riverWidth(z)*(.68+.25*below.NextDouble());
        const y=waterLevel(z)-channelDepth(x,z)+.07;
        Oval("Submerged stone",null,V(x,y,z),V(.26+below.NextDouble()*.62,.19,.35+below.NextDouble()*.48),stone);
      }
    }
    // Riparian clumps, keeping a continuous walking lane behind the reeds.
    const reeds = [],
      faces = [];
    for (let i = 0; i < 30; i++) {
      const z = start + 64 * r(),
        sign = i % 2 ? 1 : -1;
      if (z > 1598 || (z > 52 && z < 101) || (z > 16 && z < 22)) continue;
      const x = RiverCenter(z) + sign * (riverWidth(z) + 0.8),
        y = valleyY(z) - 0.07;
      for (let j = 0; j < 7; j++) {
        const a = x + sign * r() * 0.37,
          b = z + r() * 0.76,
          k = reeds.length;
        reeds.push(
          V(a, y, b),
          V(a + 0.055, y, b + 0.045),
          V(a + r() * 0.35 - 0.15, y + 0.21 + r() * 0.61, b + r() * 0.22),
        );
        faces.push(k, k + 1, k + 2);
      }
    }
    if (faces.length)
      custom(
        "Sedges",
        reeds.map((p) => p.subtract(origin)),
        faces,
        sage,
      ).position = origin;
    for (let i = 0; i < 42; i++) {
      const z = start + r() * 64,
        side = r() < 0.5 ? -1 : 1,
        x = RiverCenter(z) + side * (riverWidth(z) + 3.5 + r() * 25);
      if (z > -137 && z < 176) continue;
      const y = z>=224 && z<=1056 && side>0 ? terrain(x,z) : valleyY(z),
        h = 3 + r() * 8;
      if(side>0 && (Math.abs(z-246)<2.5 || Math.abs(z-350)<3 || (z>=350&&z<=556&&Math.abs(x-westTrack(z))<3))){
        if(i%3!==0)r();
        continue;
      }
      if (i % 3 === 0) {
        Piece(
          "Scots pine",
          x,
          y + h * 0.22,
          z,
          0.25,
          h * 0.48,
          0.25,
          timber,
          true,
        );
        Form(
          null,
          "River fir",
          i % 2 ? sage : spruce,
          R(h * 0.22, h * 0.19, h * 0.19),
          R(h * 0.58, h * 0.09, h * 0.09),
          R(h * 0.48, h * 0.16, h * 0.16),
          R(h, 0.03, 0.03),
        ).position = V(x, y, z);
      } else
        Oval(
          "Juniper",
          null,
          V(x, y + 0.28, z),
          V(1.6, 0.5 + r(), 1.4),
          i % 5 ? sage : stone,
        );
    }
  }
  for (let i = 0; i < 17; i++) {
    const z = 1600 + Math.sin(i * 0.7) * 2.5;
    Oval(
      "Spring outcrop",
      null,
      V(RiverCenter(z) + (i - 8) * 0.84, valleyY(z) + 0.25, z),
      V(2, 1 + r() * 3, 2.8),
      stone,
    );
  }
}

function Castle() {
  const road = Surface("Rutted chalk", [156, 133, 98], 2);
  road.WorldScale = 0.21;
  const rows = [];
  for (let z = 89; z <= 133; z += 0.5) {
    const x = roadX(z),
      w = 1.54 + 0.17 * Math.sin(z * 1.8);
    rows.push([-w, w].map((k) => V(x + k, terrain(x + k, z) - 0.025, z)));
  }
  sheet("Castle road", road, rows, V(39, 0, 110));
  Piece("Mill fork", 38, -0.052, 89.3, 4.7, 0.038, 2.3, road);
  for (let z = 94; z < 130; z += 2) {
    const x = roadX(z),
      y = terrain(x, z);
    for (const s of [-1, 1]) {
      const edge = x + s * 1.94;
      Piece("Waystone", edge, y + 0.21, z, 0.34, 0.59, 0.4, stone, true);
      if (z % 8 === 6) {
        Piece("Whitewash", edge, y + 0.44, z, 0.35, 0.09, 0.41, plaster);
        if (s === 1)
          Piece("Amber glass", edge, y + 0.59, z, 0.19, 0.19, 0.18, amber);
      }
      const t = V(x + s * (4 + noise(z, s) * 2), y + 0.1, z);
      t.y = terrain(t.x, z) + 0.1;
      Oval("Weathered outcrop", null, t, V(2, 0.9, 1.5), z % 6 ? stone : sage);
    }
  }
  for (const [x, z] of [
    [40.6, 86.9],
    [39, 87.3],
  ]) {
    Piece("Oak fingerpost", x - 1.75, 1, z, 0.16, 2.15, 0.16, timber, true);
    Piece("Carved board", x - 1.55, 1.67, z, 1.2, 0.48, 0.1, timber);
    for (let i = -1; i <= 1; i++)
      Piece(
        "Castle device",
        x - 1.55 + i * 0.16,
        1.67,
        z - 0.06,
        0.13,
        i ? 0.28 : 0.18,
        0.03,
        linen,
      );
  }
  Piece("Castle ward", 39, 14.91, 139, 20, 0.18, 18, paving, true);
  function wall(x, z, w, d, h) {
    Piece("Curtain wall", x, 15 + h / 2 - 0.05, z, w, h + 0.1, d, stone, true);
    Piece("Corbel band", x, 15 + h, z, w + 0.21, 0.28, d + 0.21, paving);
    const n = Math.round(Math.max(w, d) / 1.37);
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n - 0.5;
      Piece(
        "Merlon",
        x + (w > d ? w * f : 0),
        15.56 + h,
        z + (w > d ? 0 : d * f),
        0.73,
        0.94,
        0.73,
        stone,
      );
    }
  }
  for (const s of [-1, 1]) {
    wall(39 + s * 9, 139, 0.86, 16, 5);
    wall(39 + s * 5.25, 131, 7.5, 1.12, 5);
    for (const z of [131, 147]) {
      const x = 39 + s * 9,
        h = z === 131 ? 8 : 10;
      Piece(
        "Flanking tower",
        x,
        15 + h / 2 - 0.45,
        z,
        3.8,
        h + 0.9,
        3.8,
        stone,
        true,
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
  const finishHall=building([39,143,5.2,3.5,null,15]);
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
  finishHall();
}

function WestWing() {
  const roomRect=(left,right,front,back)=>[(left+right)/2,(front+back)/2,(right-left)/2,(back-front)/2,null,0];
  const rooms=[roomRect(-30,-27.815,73,92.8),roomRect(-27.815,-22.15,73,79.7),
    roomRect(-27.815,-22.15,79.7,85.1),roomRect(-27.815,-22.15,85.1,92.8)];
  for(const [front,back] of [[73,77],[77,81],[81,85],[85,89],[89,92.8]])rooms.push(roomRect(-34.4,-30,front,back));
  const finishBuilding=building([-28.275,82.9,6.125,9.9,null,0],{label:"West range",rooms});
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
  for(let i=0;i<5;i++)door(null,-30,0,75+4*i,1,19+i);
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
    Piece("Range crossbeam", -28.3, 3.19, z, 12.4, 0.27, 0.22, timber);
  for (const z of [75, 79, 83, 87, 91]) {
    Piece("Pallet", -32.74, 0.22, z - 1.16, 2.32, 0.44, 0.93, wood, true);
    Piece("Straw tick", -32.74, 0.5, z - 1.16, 2.25, 0.16, 0.9, linen);
    Piece("Coverlet", -32.4, 0.61, z - 1.16, 1.52, 0.11, 0.93, wool);
    Oval("Bolster", null, V(-33.54, 0.62, z - 1.16), V(0.51, 0.24, 0.8), linen);
    Table(-33.43, z + 1.28, 1.24, 0.61, 0.76);
    Taper(-33.7, 0.76, z + 1.29, 0.23);
    Piece("Psalter binding",-33.18,.792,z+1.25,.38,.061,.29,leather);
    for(const sign of [-1,1])Piece("Vellum",-33.18+.087*sign,.83,z+1.25,.17,.034,.265,linen).rotation.z=sign*.12;
    Piece("Bookmark",-33.18,.837,z+1.09,.022,.012,.18,madder);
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
  for(const dx of [-.64,0,.64])logFire(-25+dx,.46,80.62,0,.77);
  Oval("Cauldron", null, V(-25, 1.02, 80.64), V(0.98, 0.78, 0.84), iron);
  Piece("Chain", -25, 1.64, 80.64, 0.055, 0.87, 0.055, iron);
  Table(-25, 84.42, 3.5, 0.91, 0.84);
  Cask(-27.45, 84.33);
  for(const x of [-24.78,-24.43,-24.08]){
    Oval("Serving bowl",null,V(x,.932,84.19),V(.29,.13,.29),leather);
    Oval("Stew",null,V(x,.98,84.19),V(.24,.04,.24),grain);
  }
  for(const x of [-23.77,-23.54]){
    Oval("Herbal cordial",null,V(x,1.03,84.48),V(.18,.29,.18),sage);
    Piece("Bottle neck",x,1.19,84.48,.079,.14,.079,sage);
    Piece("Wax seal",x,1.27,84.48,.089,.052,.089,madder);
  }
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
  finishBuilding();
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
        const tipX=a+0.23*r()-0.064,tipZ=b+0.11*r();
        // Consume the same seeded random samples so existing tree anchors
        // and remaining grass positions stay exactly unchanged. Five or six blades
        // per tuft instead of seven pay for the new churchyard geometry
        // while retaining the same meadow distribution and silhouette.
        if(churchyardClearing(a,b)||PROPERTIES.some(p=>p.style&&Math.abs(a-p.cx)<p.hx+.12&&Math.abs(b-p.cz)<p.hz+.12)||
          (Math.abs(a-(-39))<1.9&&Math.abs(b-(-43.75))<2.5)||j===6||(j===5&&i%2===0))continue;
        v.push(V(a,y,b),V(a+.048,y,b+.036),V(tipX,y+h,tipZ));
        t.push(k,k+1,k+2);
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
// The angler and float share a world-space target on open water.
export function castTarget({x,y,z},heading,aboard=false){
  const lake=tarnRadius(x,z)<=1.18;
  const cx=RiverCenter(z),w=riverWidth(z);
  const bridge=crossings.some(b=>Math.abs(z-b.z)<=b.half&&Math.abs(x-RiverCenter(b.z))<=b.span);
  if(!lake && (z>1599 || z< -1560 || (Math.abs(x-cx)>w+3.0&&!bridge) ||
    (!bridge&&y-waterLevel(z)>1.65)))return null;
  if(lake&&y>.7)return null;
  // Explicit heading is the player's aim. Find the first reachable water
  // along that ray; nearby side casts alter the line, never the body heading.
  const bearing=Number.isFinite(heading)?heading:lake?Math.atan2(113-x,149-z):(x<cx?1:-1)*Math.PI/2;
  const ranges=bridge?[3.5,4.2,4.8,5.5,6.2,2.8]:aboard?[3.0,3.7,4.2,2.4,5.1]:[4.2,3.6,4.8,3,2.4,5.5,6.0,1.8];
  for(const offset of [0,.18,-.18,.36,-.36,.55,-.55,.76,-.76,1.05,-1.05]){
    const a=bearing+offset;
    for(const range of ranges){
      const u=x+range*Math.sin(a),v=z+range*Math.cos(a);
      if(deckAt(u,v)!==null || onPier(u,v))continue;
      if(lake){
        if(tarnRadius(u,v)>.965 || (Math.abs(u-113)<1.35 && v<139.5))continue;
        return V(u,.006,v);
      }
      if(v>1599 || channelDepth(u,v)<.53 || Math.abs(u-RiverCenter(v))>riverWidth(v)-.48 ||
        Math.abs(v+110)<2 || crossings.some(b=>Math.abs(v-b.z)<b.half+.25))continue;
      return V(u,waterLevel(v),v);
    }
  }
  return null;
}

export function cachedCastTarget(angler,p,heading,aboard=false){
 const old=angler.castProbe;
 if(old&&old.aboard===aboard&&Math.abs(p.x-old.x)<.045&&Math.abs(p.z-old.z)<.045&&
    Math.abs(p.y-old.y)<.08&&Math.abs(heading-old.heading)<.012)return old.target;
 const target=castTarget(p,heading,aboard);
 angler.castProbe={x:p.x,y:p.y,z:p.z,heading,aboard,target};
 return target;
}

// Open-front smithy beside the eastern market lane.
export function forge(){
 const box=(n,x,y,z,w,h,d,m,solid=false)=>Block(n,V(x,y,z),V(w,h,d),m,solid);
 const smith=CreateFigure("Blacksmith",leather,119);
 smith.root.position=V(13,0,42.2);smith.root.rotation.y=Math.PI;
 smith.root.action={person:60};
 people.push(smith.root);
 const finishSmithy=building([13,42,2,1.86]);
 for(const j of [-1,1]){
  for(const k of [-1,1]){
   box("Forge post",13+j*2,1.48,42+k*1.86,.21,3,.21,timber,true);
   Beam("Brace",V(13+j*2,2.13,42+k*1.86),V(13+j*1.28,2.93,42+k*1.86),.12,timber);
  }
  box("Smithy roof",13+j*1.14,3.42,42,2.74,.2,4.62,roof).rotation.z=-j*.42;
  box("Lintel",13,2.93,42+j*1.86,4.42,.19,.22,timber);
 }
 box("Forge wall",14,1.46,43.9,2.09,3,.24,stone,true);
 box("Forge wall",11.25,1.46,43.9,.58,3,.24,stone,true);
 box("Forge lintel",12.25,2.66,43.9,1.46,.61,.24,stone,true);
 box("Hearth",14.32,.37,43,1.21,.74,1.23,stone,true);
 box("Coals",14.32,.78,42.83,.93,.14,.84,amber);
 box("Flue",14.32,2.72,43.49,.81,4.52,.73,stone,true);
 box("Cap",14.32,4.98,43.49,1,.21,.94,paving);
 box("Anvil block",13.58,.29,41.42,.56,.58,.49,timber,true);
 box("Anvil",13.58,.68,41.42,.48,.23,.34,iron,true);
 box("Face",13.58,.84,41.42,.87,.12,.36,iron);
 for(let i=0;i<5;i++)box("Horn",13.99+i*.063,.84,41.42,.078,.11-.017*i,.3-.05*i,iron);
 box("Forge chest",11.35,.34,41,1.14,.66,.69,timber,true).action={coffer:"forge"};
 for(const j of [-1,1])box("Bands",11.35+.37*j,.35,41,.08,.68,.72,iron);
 box("Chest lock",11.35,.42,40.63,.12,.15,.04,grain);
 box("Sign",11.74,2.48,39.93,1.04,.82,.11,leather);
 box("Axe sign",11.68,2.48,39.85,.08,.69,.04,grain).rotation.z=-.55;
 box("Blade sign",11.9,2.6,39.84,.38,.25,.05,grain).rotation.z=-.55;
 // Smoke hood, masonry cheeks and a shelved rack of unfinished tools.
 for(const j of [-1,1]){
  box("Hearth cheek",14.32+j*.54,1.04,43.11,.16,.68,.92,stone);
  box("Eaves",13+j*2,2.93,42,.18,.21,4.48,timber);
  for(let k=0;k<6;k++)Beam("Rafter",V(13+j*2.23,2.83,40+k*.81),V(13,3.84,40+k*.81),.103,timber);
  for(let k=0;k<4;k++)box("Roof course",13+j*(.35+k*.57),4.02-k*.255,42,.093,.065,4.68,timber).rotation.z=-j*.42;
 }
 box("Ridge",13,3.98,42,.24,.21,4.79,timber);
 for(let i=0;i<7;i++)box("Smoke hood",14.32,1.43+i*.123,43.12+i*.053,1.5-i*.105,.135,1.45-i*.109,i===0?iron:stone);
 for(let i=0;i<18;i++)box("Clinker",13.94+i%6*.15,.85+.024*Math.sin(i),42.58+Math.floor(i/6)*.21,.135,.091,.161,i%3?iron:amber);
 for(const y of [1.18,1.93])box("Rack",13.4,y,43.7,.85,.105,.13,timber);
 for(let i=0;i<5;i++){
  box("Hanging tool",13.09+i*.16,1.52,43.58,.04,.9+.23*Math.sin(i),.049,iron);
  box("Handle",13.09+i*.16,2,43.58,.065,.28,.068,timber);
 }
 for(const y of [.13,.34,.55])for(let i=0;i<4;i++)
  box("Billets",11.29+i*.21,y,43.26,.195,.18,.89,timber);
 const tub=(name,y,r,h,m)=>{Form(null,name,m,[0,r,r],[h,r,r]).position=V(14.68,y,41.02)};
 tub("Quench tub",0,.33,.74,timber);
 for(const y of [.11,.59,.73])tub("Hoop",y,.35,.044,iron);
 tub("Water",.75,.316,.018,Surface("Trough",[61,88,94],0));
 for(let i=0;i<3;i++)for(let k=0;k<9;k++){
  const a=.33+k*.31;
  box("Horseshoe",13.32+i*.36+.119*Math.cos(a),2.55-.16*Math.sin(a),39.995,.056,.069,.07,iron).rotation.z=-a;
 }
 finishSmithy();
 const joint=(name,parent=null)=>Joint(parent,name,V());
 smith.hammer=joint("Hammer grip",smith.rightElbow);
 Block("Hammer",V(0,0,.1),V(.046,.048,.46),timber,false,smith.hammer);
 Block("Hammer head",V(0,0,.31),V(.15,.21,.13),iron,false,smith.hammer);
 smith.tongs=joint("Tongs",smith.leftElbow);
 for(const j of [-1,1])Block("Tong",V(.078,0,.16+j*.02),V(.025,.03,.52),iron,false,smith.tongs).rotation.y=.41+j*.092;
 Block("Hot stock",V(.195,0,.453),V(.31,.048,.069),amber,false,smith.tongs);
 Block("Apron",V(0,.1,.139),V(.34,.64,.048),leather,false,smith.body);
 Block("Buckle",V(0,.046,.17),V(.093,.061,.016),grain,false,smith.body);
 smith.sparks=Array.from({length:7},()=>{
  const spark=joint("Scale");
  Block("Spark",V(),V(.018,.038,.018),amber,false,spark);
  spark.setEnabled(false);return spark;
 });
 return smith;
}
