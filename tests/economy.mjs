import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
let db = new PGlite();
await db.exec(
  "create role anon; create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$select current_setting('test.id',true)::uuid$$;insert into auth.users values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002');",
);
await db.exec(
  readFileSync(new URL("../db/world.sql", import.meta.url), "utf8"),
);
await db.exec(
  readFileSync(new URL("../db/guests.sql", import.meta.url), "utf8"),
);
await db.exec(
  readFileSync(new URL("../db/valley.sql", import.meta.url), "utf8"),
);
await db.exec(
  readFileSync(new URL("../db/countryside.sql", import.meta.url), "utf8"),
);
await db.exec(readFileSync(new URL("../db/outdoors.sql", import.meta.url), "utf8"));
for(const file of ["life","homes","skiff-fix","persistent-skiff","rhythms","companions","valley-doors","gathering","woodland","animals"]) await db.exec(readFileSync(new URL("../db/"+file+".sql", import.meta.url),"utf8"));
const {rhythm}=await import("../rhythm.js");
// The SQL test connection does not preload the API's safeupdate guard.
const definition = (await db.query(
  "select prosrc from pg_proc where oid='tcw.perform_action(uuid,text,text,real,real,real,bigint)'::regprocedure"
)).rows[0].prosrc;
const writes = definition.match(/update\s+tcw\.skiff\s+set[^;]+/gi);
assert.equal(writes.length, 2);
for (const stmt of writes) assert.match(stmt, /where\s+singleton\s+is\s+true/i);
await db.exec("set role anon");
await assert.rejects(
  db.query("select public.tcw_play()"),
  /Missing guest proof/,
);
async function guest(k) {
  return (
    await db.query("select public.tcw_play(guest=>$1) as state", [k.repeat(64)])
  ).rows[0].state;
}
let first = await guest("a");
assert.equal(first.id, (await guest("a")).id);
assert.notEqual(first.id, (await guest("b")).id);
await assert.rejects(db.query("select * from tcw.guests"));
await db.exec("reset role");
async function act(id, op = "read", target = "", rev = 0, x = 14, z = 32) {
  await db.exec(
    "set role authenticated;set test.id='00000000-0000-4000-8000-00000000000" +
      id +
      "'",
  );
  return (
    await db.query("select public.tcw_play($1,$2,$3,$4,0,$5) as data", [
      op,
      target,
      x,
      z,
      rev,
    ])
  ).rows[0].data;
}
let bread = "bread-1";
assert.equal((await act(1)).stock.length, 64);
await assert.rejects(act(2, "buy", bread, 0, 0, 0), /Move closer/);
assert.equal((await act(1, "buy", bread)).bag.at(-1).count, 18);
await assert.rejects(act(2, "buy", bread), /available/);
await act(1, "hold", bread, 1);
await act(1, "start", bread, 2);
await db.exec("reset role;update tcw.players set started=started-20000");
let left = (await act(1, "stop", bread, 3)).bag[0].remaining;
assert.ok(left > 18000 && left <= 20000);
await act(1, "drop", bread, 4);
assert.equal((await act(2, "pickup", bread)).bag[0].remaining, left);
await assert.rejects(act(1, "pickup", bread, 5));
await assert.rejects(db.query("select * from tcw.players"));
await db.exec("reset role");
assert.equal((await db.query("select gold from tcw.earnings")).rows[0].gold, 2);
console.log("economy passed");
for (const [index, sku] of ["cheese", "bread", "apples", "ale"].entries()) {
  const id = index + 3,
    target = sku + "-0";
  await db.exec(
    "reset role;insert into auth.users values ('00000000-0000-4000-8000-00000000000" +
      id +
      "')",
  );
  const { x, z } = (
    await db.query("select x,z from tcw.objects where id=$1", [target])
  ).rows[0];
  let s = await act(id);
  const doAction = async (op) => (s = await act(id, op, target, s.rev, x, z));
  const advance = (ms) =>
    db.exec(
      "reset role;update tcw.players set started=started-" +
        ms +
        " where hand='" +
        target +
        "'",
    );
  const full = sku === "ale" ? 180000 : 40000;
  await doAction("buy");
  await doAction("hold");
  await doAction("start");
  await advance(full / 2);
  await doAction("stop");
  const remaining = s.bag.find((i) => i.id === target).remaining;
  assert.ok(remaining <= full / 2 && remaining > full / 2 - 1500);
  await doAction("stow");
  await doAction("hold");
  await doAction("start");
  await advance(1500);
  await doAction("drop");
  const dropped = s.floor.find((i) => i.id === target);
  assert.ok(dropped.remaining <= remaining - 1500);
  await doAction("pickup");
  await doAction("start");
  await advance(dropped.remaining + 1);
  await doAction("read");
  assert.equal(s.started, null);
  assert.equal(s.hand, null);
  assert.ok(!s.bag.some((i) => i.id === target));
  assert.equal(s.bag.length, 1);
}
console.log("all servings stop, stow, resume, drop, pickup and finish passed");
for (const [x, z] of [
  [39, 142],
  [-32, 83],
  [8, 1590],
  [26, -1550],
  [-61, 52],
  [-48, 118],
  [-60, -21],
  [74, 61],
  [48, 23],
]) {
  await db.exec("reset role;update tcw.players set stamp=0");
  await act(1, "save", "", 0, x, z);
  assert.equal((await act(1)).z, z);
}
await assert.rejects(act(1, "save", "", 0, 39, 142), /Invalid position/);
console.log("Valley saves and travel speed guard passed");
await db.exec("reset role;update tcw.players set stamp=0,gold=20,hand=null,started=null,rev=0");
await act(1,"save","loft",0,6.5,7);
assert((await act(1)).loft);
await act(1,"hold","gold",0,6.5,7);
const upstairs=await act(1,"drop","loft:gold",1,6.5,7);
assert(upstairs.floor.some(i=>i.loft && i.sku==="gold"));
await act(1,"save","",2,6.5,7);
assert(!(await act(1)).loft);
await db.exec("reset role; update tcw.players set stamp=0,gold=20,hand=null,started=null,rev=0");
const horse=await act(1,"mount","Ash",0,12,15.4);
assert.equal(horse.mount,"Ash");
assert.equal(horse.horses.find(h=>h.name==="Ash").rider,horse.id);
await assert.rejects(act(2,"mount","Ash",0,12,15.4),/unavailable/);
await assert.rejects(act(2,"mount","Bay",0,0,0),/Move closer/);
await db.exec("reset role; update tcw.players set stamp=stamp-1000");
await act(1,"save","",1,9,15.4);
assert.equal((await act(1,"dismount","",1,9,15.4)).mount,null);
assert.equal((await act(2,"mount","Ash",0,9,15.4)).mount,"Ash");
await db.exec("reset role;update tcw.horses set until_ms=0; update tcw.players set stamp=0");
assert.equal((await act(2)).mount,null);
assert.equal((await act(2)).horses.find(h=>h.name==="Ash").x,9);
const lead=await act(2,"lead","Ash",1,8,15.4);
assert.equal(lead.leading,"Ash");
assert.equal(lead.mount,null);
assert.equal(lead.x,8);
await assert.rejects(act(1,"mount","Ash",2,9,15.4),/unavailable/);
await db.exec("reset role;update tcw.players set stamp=0");
await act(2,"save","[6,15.4,-1.57]",2,4,15.4);
await assert.rejects(act(2,"release","[50,15.4,0]",2,4,15.4),/close/);
assert.equal((await act(2,"release","[6,15.4,-1.57]",2,4,15.4)).leading,null);
assert.equal((await act(1)).horses.find(h=>h.name==="Ash").x,6);
await db.exec("reset role;update tcw.players set stamp=0");
await assert.rejects(act(1,"rod","",2,0,1),/Move closer/);
const shop=await act(1,"rod","",2,45.6,17);
const rod=shop.bag.find(i=>i.sku==="rod").id;
assert.equal(shop.bag.find(i=>i.sku==="gold").count,15);
await assert.rejects(act(1,"cast","",3,45.6,17),/Equip/);
await act(1,"hold",rod,3,45.6,17);
await assert.rejects(act(1,"cast","",4,45.6,17),/closer/);
await assert.rejects(act(1,"start",rod,4,45.6,17),/Inedible/);
await db.exec("reset role;update tcw.players set stamp=0");
const cast=await act(1,"cast","",4,36,19);
assert(cast.bite>=cast.now+12000);
await assert.rejects(act(1,"fish","",5,36,19),/Cast again/);
await db.exec("reset role;update tcw.players set bite=bite-30000");
const caught=await act(1,"fish","",5,36,19);
assert.equal(caught.bag.filter(i=>i.sku==="fish").length,1);
await assert.rejects(act(1,"fish","",5,36,19),/Refresh inventory/);
assert.equal((await act(1,"save","",6,36.5,19)).bite,null);
assert.equal((await act(1)).bag.filter(i=>i.sku==="fish").length,1);
console.log("Riding, exclusive mounts, expiry, rod purchase, fishing and persistence passed");
await db.exec("reset role;update tcw.players set stamp=0");
assert((await act(1,"cast","",(await act(1)).rev,113,138)).bite);
for(const [key,x,z] of [["library",-4,5],["bakery",11,30],["inn",4,13],["pottery",-119,25],["lodge",68,-115],["ferry",57,-108]]){
  await db.exec("reset role;update tcw.players set stamp=0");
  await act(2,"open",key,0,x,z);
  assert.equal((await act(1)).doors[key],true);
  assert.equal((await act(2,"close",key,0,x,z)).doors[key],false);
}
await db.exec("reset role;update tcw.players set stamp=0");
await assert.rejects(act(2,"open","home0",0,4,6),/public doors/);
await assert.rejects(act(2,"open","bakery",0,4,6),/public doors/);
const voyage=await act(2,"cross","",0,44,-110);
assert.equal(voyage.x,29);
assert.equal(voyage.ferry.passenger,voyage.id);
await assert.rejects(act(2,"cross","",0,29,-110),/underway/);
await db.exec("reset role;update tcw.ferry set departed=0 where singleton");
assert.equal((await act(2,"cross","",0,29,-110)).x,43.5);
console.log("Tarn fishing, public door sharing, private locks and return ferry passed");
await db.exec("reset role;reset test.id");
// Separate guests use the same public RPC as the mobile client.
await db.exec("create or replace function auth.uid() returns uuid language sql as $$select null::uuid$$");
const players=["c","d","e","f"].map(k=>k.repeat(64));
async function play(n,op="read",target="",x=35.55,z=19) {
  const query=async(action,rev)=> (await db.query(
    "select public.tcw_play($1,$2,$3,$4,0,$5,$6) as s",
    [action,target,x,z,rev,players[n]])).rows[0].s;
  const state=await query("read",null);
  return op==="read"?state:query(op,state.rev);
}
await assert.rejects(play(0,"board","",1,2),/closer/);
for(let n=0;n<3;n++)assert.equal((await play(n,"board")).boat.crew.length,n+1);
await assert.rejects(play(3,"board"),/full/);
const helm=await play(0,"sitboat","",33,19);
assert(helm.boat.crew[0].sit);
assert.equal((await play(2,"save","",5,99)).boat.x,33);
await assert.rejects(play(0,"save","",2,19),/out of reach/);
await db.exec("update tcw.skiff set stamp=0");
assert.equal((await play(0,"save","",26,36.6)).boat.z,36.6);
assert.equal((await play(1)).boat.z,36.6);
await assert.rejects(play(0,"leave","[25,37]",26,36.6),/alongside/);
await db.exec("update tcw.skiff set stamp=0");
await play(0,"leave","[35.55,19]",33,19);
assert.equal((await play(1)).boat.crew[0].id,(await play(1)).id);
assert.equal((await play(1,"standboat","",33,19)).boat.crew.length,2);
await db.exec("update tcw.places set expires=0; update tcw.players set stamp=0");
assert.equal((await play(1)).boat.crew.length,0);
await db.exec("update tcw.skiff set stamp=0, z=21 where singleton is true");
assert.equal((await play(0,"sleep","home5",-6.5,41)).sleeping,"home5");
assert.equal((await db.query("select z from tcw.skiff")).rows[0].z,21);
await assert.rejects(play(3,"sleep","home5",-6.5,41),/occupied/);
await assert.rejects(play(0,"board"),/Wake up/);
assert.equal((await play(0,"wake")).sleeping,null);
assert.equal((await play(3,"sleep","home5",-6.5,41)).sleeping,"home5");
assert.equal((await play(0,"read","home1")).chest.goods.keepsake,"ink pot");
assert.equal((await play(0,"read","home5")).chest.goods.tool,undefined);
console.log("Boat capacity, pilot authority, handover, landing, sleeping and storage passed");
// Simulate an unattended boat, check a fresh guest sees it and can board from shore.
await db.exec("update tcw.skiff set stamp=0,x=3.3,z=492,yaw=1.2 where singleton is true");
players.push("1".repeat(64),"2".repeat(64));
const upstream=(await play(4)).boat;
assert.deepEqual([upstream.x,upstream.z,upstream.yaw],[3.3,492,1.2]);
await assert.rejects(play(4,"board"),/closer/);
const boarded=(await play(4,"board","",11.5,492)).boat;
assert.deepEqual([boarded.x,boarded.z,boarded.yaw],[3.3,492,1.2]);
await assert.rejects(play(5,"board","",11.5,492),/closer/);
await db.exec("update tcw.places set expires=0 where berth is not null; update tcw.skiff set stamp=0 where singleton is true");
assert.deepEqual((await play(5)).boat,upstream);
assert.equal((await play(5,"board","",11.5,492)).boat.crew.length,1);
console.log("Upstream position and heading survive idle time, expiry and reboarding");
await db.exec("reset role;update tcw.players set stamp=0,hand=null,started=null;delete from tcw.places;update tcw.horses set rider=null");
const gather=play;
const harvest=await gather(1,"pickup","wild:94",-10,-11);
assert.equal(harvest.bag.find(i=>i.id===harvest.hand).sku,"log");
await assert.rejects(gather(2,"pickup","wild:94",-10,-11),/another/);
await assert.rejects(gather(1,"start",harvest.hand,-10,-11),/Inedible/);
await db.exec("reset role;update tcw.players set stamp=0");
assert.equal((await gather(1,"feed","0",8,14)).hand,null);
const fruit=await gather(2,"pickup","wild:1",-48,110);
assert((await gather(2,"start",fruit.hand,-48,110)).started);
const nodes=(await db.query("select distinct on(sku) * from tcw.gathering where ready=0 order by sku,id")).rows;
assert.equal(nodes.length,13);
for(const node of nodes){
  await db.exec("update tcw.players set stamp=0");
  const {x,z,id,sku}=node;
  const got=await gather(1,"pickup",id,x,z);
  assert.equal(got.bag.find(i=>i.id===got.hand).sku,sku);
  const hand=got.hand;
  assert.equal((await gather(1,"stow",hand,x,z)).hand,null);
  assert.equal((await gather(1,"hold",hand,x,z)).hand,hand);
  assert((await gather(1,"drop",hand,x,z)).floor.some(i=>i.id===hand));
  assert.equal((await gather(1,"pickup",hand,x,z)).hand,hand);
}
console.log("Thirteen shared harvests, stowing, drops, pickup and firewood passed");
const apple=(await play(1)).bag.find(i=>i.sku==="apples");
await db.exec("update tcw.players set stamp=0");
await play(1,"hold",apple.id,-33,-44);
await assert.rejects(play(1,"offer","0",-33,-44),/closer/);
const fed=await play(1,"offer","11",-33,-44);
assert(!fed.hand && !fed.bag.some(v=>v.id===apple.id));
await assert.rejects(play(1,"offer","11",-33,-44),/suitable/);
const west=readFileSync(new URL("../db/longwood.sql",import.meta.url),"utf8");
await db.exec("reset role;update tcw.players set stamp=0");
await db.exec(west);
await db.exec(west);
const spot=(await db.query("select * from tcw.gathering where id='wild:west900'")).rows[0];
const saved=await play(1,"save","",spot.x,spot.z);
assert(saved.wild.some(g=>g.id===spot.id));
assert((await play(1,"pickup",spot.id,spot.x,spot.z)).hand);
await assert.rejects(play(1,"save","",-1400,750),/Invalid position/);
await db.exec("reset role;update tcw.players set stamp=0,hand=null");
await db.exec(readFileSync(new URL("../db/woodhearths.sql",import.meta.url),"utf8"));
const wood=(await db.query("select * from tcw.gathering where id like 'wild:west%' and sku='log' limit 1")).rows[0];
await gather(1,"pickup",wood.id,wood.x,wood.z);
await db.exec("reset role;update tcw.players set stamp=0");
assert.equal((await gather(1,"feed","24",-582,-104)).hand,null);
await db.exec("reset role;update tcw.players set stamp=0");
assert((await gather(1,"open","woodchapel",-947,176)).doors.woodchapel);
console.log("Longwood save, gathering, chapel and communal fire passed");
await db.exec("reset role;update tcw.players set stamp=0,hand=null,gold=30");
await db.exec(readFileSync(new URL("../db/alpine.sql",import.meta.url),"utf8"));
await play(1,"save","",991,736);
await db.exec("reset role;update tcw.players set stamp=0");
assert((await play(1,"open","parish",101,616)).doors.parish);
await db.exec("reset role;update tcw.players set stamp=0");
await play(1,"buy","bread-80",123,576);
await db.exec("reset role;update tcw.players set stamp=0,gold=5,hand=null");
await db.exec(readFileSync(new URL("../db/village-map.sql",import.meta.url),"utf8"));
const purchase=await play(1,"map","",-6,5);
const chartId=purchase.bag.find(i=>i.sku==="map").id;
assert.equal(purchase.bag.find(i=>i.sku==="gold")?.count||0,0);
await assert.rejects(play(1,"map","",-6,5),/Not enough gold/);
assert.equal((await play(1,"hold",chartId,-6,5)).hand,chartId);
await assert.rejects(play(1,"start",chartId,-6,5),/Inedible/);
await play(1,"drop",chartId,-6,5);
assert((await play(1,"pickup",chartId,-6,5)).bag.some(i=>i.id===chartId));
console.log("Scribe purchase and map handling passed");
await db.exec(readFileSync(new URL("../db/gallop.sql",import.meta.url),"utf8"));
await db.exec("reset role;update tcw.players set stamp=0,hand=null;update tcw.horses set rider=null,led=false,until_ms=0,x=14,z=stall");
await db.exec(readFileSync(new URL("../db/saddle.sql",import.meta.url),"utf8"));
await play(1,"hold",chartId,12,15.4);
assert.equal((await play(1,"mount","Ash",12,15.4)).hand,chartId);
assert.equal((await play(1,"stow",chartId,14,15.4)).hand,null);
assert.equal((await play(1,"hold",chartId,14,15.4)).mount,"Ash");
await play(1,"stow",chartId,14,15.4);
await assert.rejects(play(1,"cast","",14,15.4),/Dismount/);
await db.exec("reset role;insert into tcw.objects(id,sku,place,owner,remaining) select 'travel-bread','bread','bag',owner,40000 from tcw.objects where sku='map' limit 1");
await play(1,"hold","travel-bread",14,15.4);
assert((await play(1,"start","travel-bread",14,15.4)).started);
assert.equal((await play(1,"stop","travel-bread",14,15.4)).started,null);
await play(1,"stow","travel-bread",14,15.4);
console.log("Mounted inventory passed");
await db.exec("reset role;update tcw.players set stamp=stamp-2500");
await play(1,"save","",12,38.4);
await assert.rejects(play(1,"save","",12,120),/Invalid position/);
console.log("Gallop save and speed guard passed");
{
await db.exec("reset role;update tcw.players set hand=null,stamp=0,gold=20;update tcw.horses set rider=null");
await db.exec(readFileSync(new URL("../db/timber.sql",import.meta.url),"utf8"));
await db.exec("insert into tcw.timber values('1200:4100',12,41,3,null,null)");
const shop=(op,id)=>play(1,op,id,12,41);
const bought=await shop("trade","60:axe");
assert.equal(bought.bag.find(i=>i.sku==="gold").count,10);
await shop("hold",bought.bag.find(i=>i.sku==="axe").id);
let woodcut=await shop("chop","1200:4100");
assert.equal(woodcut.floor.filter(o=>o.id.startsWith("wood/")).length,3);
await assert.rejects(shop("chop","1200:4100"),/standing/);
let carried=await shop("pickup","wood/1200:4100/1");
assert(carried.carry&&!carried.bag.some(i=>i.sku==="log"));
await assert.rejects(shop("stow",carried.hand),/store/);
assert.equal((await shop("store","forge")).loads.forge,1);
assert.equal((await shop("take","forge")).carry.id,carried.hand);
await db.exec(readFileSync(new URL("../db/log-bag.sql",import.meta.url),"utf8"));
const migrated=await shop("read","");
assert(migrated.bag.some(o=>o.id===carried.hand));
await shop("stow",carried.hand);
const another=await shop("pickup","wood/1200:4100/2");
assert.equal(another.bag.filter(o=>o.sku==="log").length,2);
await shop("stow",another.hand);
await shop("hold",carried.hand);
await shop("store","forge");
const taken=await shop("take","forge");
assert(taken.bag.some(o=>o.id===carried.hand));
await shop("drop",carried.hand);
await shop("trade","4:cheese");
console.log("Trade, chop, log carry, chest, retrieval and drop passed");
await db.exec("reset role;update tcw.players set stamp=0,gold=20");
await db.exec(readFileSync(new URL("../db/blades.sql",import.meta.url),"utf8"));
const blade=await shop("trade","60:sword");
const sword=blade.bag.find(i=>i.sku==="sword").id;
await assert.rejects(shop("trade","60:sword"),/gold/);
await shop("hold",sword);await shop("drop",sword);await shop("pickup",sword);
await db.exec("reset role;update tcw.players set stamp=0,hand=null;insert into tcw.objects(id,sku,place,owner,remaining) select 'trout','fish','bag',owner,1 from tcw.objects where sku='sword'");
const sell=id=>play(1,"trade","17:sellfish:"+id,46,19);
await play(1,"hold","trout",46,19);
await assert.rejects(sell(sword),/fish/);
const sold=await sell("trout");assert.equal(sold.hand,null);assert.equal(sold.bag.find(o=>o.sku==="gold").count,3);
await assert.rejects(sell("trout"),/fish/);console.log("Sword and fish sales passed");
await db.exec("reset role;update tcw.players set stamp=0,hand=null");
await db.exec(readFileSync(new URL("../db/crows.sql",import.meta.url),"utf8"));
const atInn=(op,id)=>play(1,op,id,5,14);
const venison=(await atInn("trade","0:meat")).bag.find(i=>i.sku==="meat");
await atInn("hold",venison.id);
const food=(await atInn("drop",venison.id)).floor.find(i=>i.id===venison.id);
assert(food.dropped);
const eat=stamp=>atInn("scavenge",food.id+"@"+stamp);
assert((await eat(food.dropped)).floor.some(o=>o.id===food.id));
await db.exec("reset role;update tcw.objects set dropped_ms=dropped_ms-10000 where sku='meat'");
assert((await eat(food.dropped)).floor.some(o=>o.id===food.id));
assert(!(await eat(food.dropped-10000)).floor.some(o=>o.id===food.id));
console.log("Crow feeding and stale drop protection passed");
await db.exec('reset role');
await db.exec(readFileSync(new URL("../db/pecks.sql",import.meta.url),"utf8"));
await db.exec("insert into tcw.objects(id,sku,place,x,z,remaining,dropped_ms) values('lunch','fish','floor',5,19,1,10)");
for(let n=0;n<5;n++){
 await db.exec("reset role;update tcw.objects set last_peck=0 where id='lunch'");
 const result=await atInn("scavenge","lunch@10@"+n);
 const left=result.floor.find(o=>o.id==="lunch");
 if(n===4)assert(!left);
 else{
  assert.equal(left.pecks,n+1);
  assert.equal((await atInn("scavenge","lunch@10@"+(n+1))).floor.find(o=>o.id==="lunch").pecks,n+1);
 }
}
console.log("Five shared portions and simultaneous peck protection passed");
await db.exec("reset role;update tcw.players set stamp=0,hand=null,started=null,gold=40;update tcw.horses set rider=null");
await db.exec(readFileSync(new URL("../db/duels.sql",import.meta.url),"utf8"));
await db.exec(readFileSync(new URL("../db/guard.sql",import.meta.url),"utf8"));
const fight=(n,op,id)=>play(n,op,id,12+n,41);
const fighters=[];
for(const n of [1,2]){
 const bought=await fight(n,"trade","60:sword");
 const weapon=bought.bag.find(o=>o.sku==="sword").id;
 fighters[n]=await fight(n,"hold",weapon);
}
let last=0;
async function score(n,points,partial=false){
 const other=3-n,t=last=Math.max(Date.now(),last+1);
 await fight(n,"swing",t+":"+points);
 const key=t+":"+fighters[n].id+":"+fighters[other].hand+":0"+(partial?":partial":"");
 const result=await fight(other,"contact",key);
 assert(result.accepted);
 assert(!(await fight(other,"contact",key)).accepted);
 return result;
}
assert.equal((await score(1,1,true)).duel.theirs,0);
let duelState=await score(1,2,true);
assert.equal(duelState.duel.theirs,1);
assert(duelState.duel.goal>=15&&duelState.duel.goal<=20);
assert.equal((await score(2,3,true)).duel.theirs,2);
let hits=1;
while(!duelState.duel.done&&hits<20){
 duelState=await score(1,3);hits+=3;
 assert.equal(duelState.duel.theirs,hits);
 assert.equal(duelState.duel.mine,2);
}
assert(duelState.duel.done&&duelState.hand===null);
assert.equal(duelState.floor.filter(o=>o.id===fighters[2].hand).length,1);
const won=await fight(1,"read","");
assert.equal(won.hand,fighters[1].hand);assert.equal(won.duel.mine,hits);
assert.equal((await fight(2,"pickup",fighters[2].hand)).hand,fighters[2].hand);
console.log("Shared duel scoring, duplicate protection and disarm passed");
await db.exec(readFileSync(new URL("../db/sprint.sql",import.meta.url),"utf8"));
await db.exec("reset role;update tcw.players set stamp=stamp-10000");
await play(1,"save","",13,87);
await assert.rejects(play(1,"save","",13,125),/Invalid position/);
console.log("Sustained sprint and excessive speed rejection passed");
await db.exec(readFileSync(new URL("../db/merchants.sql",import.meta.url),"utf8"));
const reset=()=>db.exec("reset role;update tcw.players set stamp=0,gold=50,hand=null,started=null");
await reset();
const trade=(id,x=13,z=42)=>play(1,"trade",id,x,z);
const stock=(s,id,k)=>s.offers.find(a=>a[0]===id&&a[1]===k)[4];
const coins=s=>s.bag.find(i=>i.sku==="gold").count;
for(const [id,k,x,z,price,bid] of [[60,"axe",13,42,10,5],[60,"sword",13,42,20,10],[17,"fish",46,19,5,3]]){
 await reset();
 const before=await play(1), bought=await trade(id+":"+k,x,z);
 const obj=bought.bag.find(o=>o.sku===k&&!before.bag.some(i=>i.id===o.id));
 assert.equal(coins(bought),50-price);
 assert.equal(stock(await play(2),id,k),stock(before,id,k)-1);
 const sale=id+":sell"+k+":"+obj.id;
 await assert.rejects(trade(id+":sell"+k+":gold",x,z));
 const after=await trade(sale,x,z);
 assert.equal(coins(after),50-price+bid);
 assert.equal(stock(after,id,k),stock(before,id,k));
 await assert.rejects(trade(sale,x,z));
}
await reset();
const meal=await trade("0:pie",5,14);
const pie=meal.bag.find(i=>i.sku==="pie");
assert.equal(pie.remaining,40000);assert.equal(coins(meal),46);
await assert.rejects(trade("0:sellpie:"+pie.id,5,14));
await atInn("hold",pie.id);assert.ok((await atInn("start",pie.id)).started);
console.log("Merchant stock, buyback, duplicate sales and edible pie passed");
await db.exec(readFileSync(new URL("../db/monastery.sql",import.meta.url),"utf8"));
await reset();
await db.exec("update tcw.offers set made=9999999999999 where merchant in (20,21)");
const abbey=id=>trade(id,-20,82);
const bottle=await abbey("21:liqueur");
assert.equal(coins(bottle),35);assert.equal(stock(bottle,20,"liqueur"),5);
assert.equal(bottle.bag.find(i=>i.sku==="liqueur").remaining,180000);
assert.equal(stock(await abbey("20:liqueur"),20,"liqueur"),4);
await assert.rejects(abbey("21:sage"));
await abbey("20:sage");await abbey("20:mint");
const dinner=await abbey("21:stew");
assert.equal(dinner.bag.find(i=>i.sku==="stew").remaining,40000);
assert.equal(coins(dinner),12);
console.log("Shared cellar, herb trade, cook and prices passed");
await db.exec(readFileSync(new URL("../db/hens.sql",import.meta.url),"utf8"));
await reset();
await db.exec("update tcw.hen_runs set due=0");
await play(1,"save","",-10,2);
const eggs=async()=> (await play(1)).floor.filter(i=>i.sku==="egg");
const clutch=await eggs();assert.equal(clutch.length,6);
assert.equal(new Set(clutch.map(o=>o.id.split("-")[1])).size,6);
assert.deepEqual((await eggs()).map(i=>i.id).sort(),clutch.map(i=>i.id).sort());
const egg=clutch.find(i=>i.id.startsWith("hen-5-"));
await reset();
await assert.rejects(play(1,"offer","5",egg.x,egg.z),/suitable/);
const picked=await play(1,"pickup",egg.id,egg.x,egg.z);
assert(picked.bag.some(i=>i.id===egg.id));
assert.equal((await eggs()).length,5);
await db.exec("update tcw.hen_runs set due=0 where hen=5");
assert.equal((await eggs()).length,6);
await play(1,"hold",egg.id,egg.x,egg.z);
await db.exec(readFileSync(new URL("../db/vespers.sql",import.meta.url),"utf8"));
await assert.rejects(play(1,"start",egg.id,egg.x,egg.z),/Inedible/);
const samples=await db.query(`select i,ms,tcw.rhythm(i*29,ms) as state
 from generate_series(0,23) i cross join generate_series(1797610000000,1797616000000,7361) ms`);
for(const row of samples.rows){
  const r=rhythm(row.i,Number(row.ms));
  assert.equal(row.state,r.asleep?0:r.carrying?2:1);
}
console.log("Shared sleep and tool states agree across",samples.rows.length,"samples");

console.log("Six shared eggs, pickup, cooldown, replacement and raw egg rejection passed");
await db.exec(readFileSync(new URL("../db/cooking.sql",import.meta.url),"utf8"));
await reset();
const camp=(op,target,n=1)=>play(n,op,target,8.14,14);
await assert.rejects(camp("cook","0"),/Hold raw/);
for(const [raw,sku,vendor,x,z] of [["fish","cookedFish",17,46,19],["meat","cookedMeat",0,5,14]]){
 await reset();
 const stock=await trade(vendor+":"+raw,x,z);
 const id=stock.bag.find(i=>i.sku===raw).id;
 await play(1,"hold",id,x,z);
 await assert.rejects(play(1,"cook","54",x,z),/closer/);
 await db.exec("reset role;update tcw.players set stamp=0");
 const result=await camp("cook","0");
 assert(!result.hand&&!result.bag.some(i=>i.id===id));
 const pan=result.floor.find(o=>o.id===id);
 assert.equal(pan.hearth,0);assert.equal(pan.ready-pan.dropped,10000);
 await assert.rejects(camp("pickup",id),/Still cooking/);
 const extra=(await camp("trade","0:meat")).bag.find(i=>i.sku==="meat");
 await camp("hold",extra.id);
 await assert.rejects(camp("cook","0"),/occupied/);
 await db.exec("reset role;update tcw.objects set ready_ms=0 where hearth_id=0;update tcw.players set stamp=0");
 const food=await camp("pickup",id,2);
 assert(food.bag.some(o=>o.sku===sku&&o.id===id&&o.remaining===40000));
 await assert.rejects(camp("pickup",id),/available/);
 await camp("stow",id,2);await camp("hold",id,2);
 assert((await camp("start",id,2)).started);
 await camp("stop",id,2);
}
console.log("Cooking range, time, exclusivity, multiplayer pickup, storage and eating passed");
await reset();await db.exec(readFileSync(new URL("../db/campfires.sql",import.meta.url),"utf8"));
await db.exec(readFileSync(new URL("../db/persistent-campfires.sql",import.meta.url),"utf8"));
const kit=(await play(1,"trade","60:flint",13,42)).bag.find(o=>o.sku==="flint");
await reset();await db.exec("insert into tcw.objects(id,sku,place,owner,remaining) select gen_random_uuid()::text,k,'bag',o.owner,1 from tcw.objects o cross join (values ('log'),('log'),('log'),('stone'),('stone'),('stone'),('stone'),('stone'),('branch'),('branch'),('branch'),('meat')) r(k) where o.sku='flint'");
const field=(op,target)=>play(1,op,target,-75,60), equip=async k=>field("hold",(await field("read","")).bag.find(o=>o.sku===k).id);
await equip("log");await field("plan","-74:60");await assert.rejects(field("build",""),/again/);await db.exec("reset role;update tcw.camp_build set started=started-11000");
const cid=String((await field("build","")).camps[0].id);await equip("flint");await field("ignite",cid);await field("stow",kit.id);await equip("log");await field("fuel",cid);await equip("meat");const campMeal=(await field("cook",cid)).floor.find(o=>o.hearth==cid);await assert.rejects(field("douse",cid),/Collect/);await db.exec("reset role;update tcw.objects set ready_ms=0 where hearth_id>=1000");await field("pickup",campMeal.id);await field("douse",cid);
await db.exec("reset role;update tcw.camps set expires=0 where id="+cid);
const remains=(await field("read","")).camps.find(c=>String(c.id)===cid);
assert(remains&&remains.fade+180000<=Date.now()&&remains.expires>Date.now());
await reset();
const visitor=await play(2,"save","",-75,60);
assert(visitor.camps.some(c=>String(c.id)===cid),"other player sees cold ring");
// A second builder must not delete expired camp sites or overlap an old ring.
await db.exec("reset role;insert into tcw.objects(id,sku,place,owner,remaining) select gen_random_uuid()::text,'log','bag',owner,1 from tcw.objects where id='"+kit.id+"'");
await equip("log");
await assert.rejects(field("plan","-74:60"),/too close/);
// Adding fresh wood works on an old ring, and the ring can be relit.
await field("fuel",cid);const refuel=(await field("read","")).camps.find(c=>String(c.id)===cid);
assert.equal(refuel.lit,null);
await equip("flint");await field("ignite",cid);await assert.rejects(field("clearcamp",cid),/Extinguish/);await field("douse",cid);
const oldStones=(await field("read","")).bag.filter(i=>i.sku==="stone").length;
const dismantled=await field("clearcamp",cid);
assert.equal(dismantled.camps.length,0);
assert.equal(dismantled.bag.filter(i=>i.sku==="stone").length,oldStones+5);
assert.equal(dismantled.hand,kit.id,"recover stones directly to bag even with held tool");
await assert.rejects(field("clearcamp",cid),/Move closer/);
assert.equal((await field("read","")).bag.filter(i=>i.sku==="stone").length,oldStones+5);
assert(!(await play(2,"read","",-75,60)).camps.some(c=>String(c.id)===cid));
console.log("Cold camp persists across expiry and players; relighting and explicit stone recovery passed");
await reset();await db.exec(readFileSync(new URL("../db/woodfall.sql",import.meta.url),"utf8"));
await db.exec("insert into tcw.timber values('1201:4100',12.01,41,2,null,null)");
const smithTest=(op,id)=>play(1,op,id,12,41);
await smithTest("hold",(await smithTest("trade","60:axe")).bag.find(i=>i.sku==="axe").id);
const limbs=(await smithTest("chop","1201:4100")).floor.filter(i=>i.id.startsWith("limb/")&&i.sku==="branch");
assert([1,2].includes(limbs.length));
assert.equal((await smithTest("pickup",limbs[0].id)).hand,limbs[0].id);
console.log("Scattered resources, tree limbs and pickup passed");
await reset();
await db.exec(readFileSync(new URL("../db/stacks.sql",import.meta.url),"utf8"));
await db.exec(`insert into tcw.objects(id,owner,sku,place,remaining)
select 'batch'||n,uid,case when n<=5 then 'pie' else 'log' end,'bag',40000-n
from tcw.players cross join generate_series(1,7)n where uid=(select owner from tcw.objects where id='${limbs[0].id}')`);
await smithTest('hold','batch6');
await assert.rejects(smithTest('drop','2|batch6'),/individually/);
await smithTest('hold','batch1');
const pies=await smithTest('drop','3|batch1');
assert.equal(pies.floor.filter(i=>i.id.startsWith('batch')).length,3);
await assert.rejects(smithTest('pickup','4|batch1'),/Pile changed/);
const returned=await smithTest('pickup','2|batch1');
assert.equal(returned.bag.filter(i=>i.id.startsWith('batch')&&i.sku==='pie').length,4);
assert.equal(returned.bag.find(i=>i.id==='batch1').remaining,39999);
await smithTest('hold','gold');
await assert.rejects(smithTest('drop','51|gold'),/Not enough/);
const stackCoins=await smithTest('drop','7|gold');
assert.equal(stackCoins.bag.find(i=>i.sku==='gold').count,43);
const stackCoin=stackCoins.floor.find(i=>i.sku==='gold'&&Math.abs(i.x-12)<.1&&Math.abs(i.z-41.62)<.1);
assert.equal((await smithTest('pickup','5|'+stackCoin.id)).bag.find(i=>i.sku==='gold').count,48);
console.log("Partial drops, pickups, portions, gold and log limits passed");
await reset();
const before=(await db.query("select sku,count(*)::int n from tcw.gathering where sku in ('branch','stone') group by sku order by sku")).rows;
await db.exec(readFileSync(new URL("../db/resource-scarcity.sql",import.meta.url),"utf8"));
const after=(await db.query("select sku,count(*) filter(where enabled)::int n,count(*)::int total from tcw.gathering where sku in ('branch','stone') group by sku order by sku")).rows;
for(let j=0;j<before.length;j++){
 assert.equal(after[j].n,Math.ceil(before[j].n/5));assert.equal(after[j].total,before[j].n);
}
assert.equal((await db.query("select count(*)::int n from tcw.gathering where sku not in ('branch','stone') and not enabled")).rows[0].n,0);
const disabled=(await db.query("select id,x,z from tcw.gathering where sku='branch' and not enabled and x between -150 and 140 and z between -120 and 200 limit 1")).rows[0];
const enabled=(await db.query("select id,x,z from tcw.gathering where sku='stone' and enabled and x between -150 and 140 and z between -120 and 200 limit 1")).rows[0];
await reset();
assert(!(await play(1,"save","",disabled.x,disabled.z)).wild.some(i=>i.id===disabled.id));
await assert.rejects(play(1,"pickup",disabled.id,disabled.x,disabled.z),/another/);
await reset();
const seen=await play(1,"save","",enabled.x+55,enabled.z);
assert(seen.wild.some(i=>i.id===enabled.id),"eligible stone visible from 55m");
await assert.rejects(play(1,"pickup",enabled.id,enabled.x+55,enabled.z),/another/);
await reset();
const collected=await play(1,"pickup",enabled.id,enabled.x,enabled.z);
assert(collected.bag.some(i=>i.sku==="stone"));
assert(!collected.wild.some(i=>i.id===enabled.id));
console.log("Resource density, far visibility and authoritative pickup validated",after);
await reset();
const riverSwimmer=await play(1,"save","",23.7,45);
assert(Math.abs(riverSwimmer.x-23.7)<.001&&riverSwimmer.z===45);
assert.equal((await play(1,"read","")).z,45);
await reset();
const lakeSwimmer=await play(1,"save","",113,149);
assert.equal(lakeSwimmer.x,113);assert.equal(lakeSwimmer.z,149);
console.log("Swimming coordinates persist in river and tarn through the authoritative save/read RPC");
await reset();
await db.exec("insert into tcw.objects(id,sku,place,x,z,remaining,dropped_ms) values('bank-regression-rod','rod','floor',31.8786,55.6778,40000,1)");
const visibleRod=(await play(1,"save","",32.5,55.6778)).floor.find(i=>i.id==="bank-regression-rod");
assert(visibleRod,"server shares riverbank item");
await reset();
const pickedRod=await play(2,"pickup","bank-regression-rod",32.5,55.6778);
assert(pickedRod.bag.some(i=>i.id==="bank-regression-rod"));
assert(!pickedRod.floor.some(i=>i.id==="bank-regression-rod"));
console.log("Persistent riverbank rod remains recoverable by the normal pickup RPC");

await db.exec(readFileSync(new URL("../db/fishing-access.sql",import.meta.url),"utf8"));
const fishSpot=async(x,z)=>(await db.query("select tcw.fishing_spot($1,$2) ok",[x,z])).rows[0].ok;
assert(await fishSpot(31.2,55.6778));assert(await fishSpot(26,36.6));assert(await fishSpot(23.7,69));
assert(!await fishSpot(24,55.6778));assert(!await fishSpot(0,0));
await reset();
await db.exec("delete from tcw.places; update tcw.horses set rider=null; update tcw.skiff set x=24,z=55.6778,yaw=0,stamp=0 where singleton; insert into tcw.objects(id,sku,place,owner,remaining) select 'fish-access-'||id,'rod','bag',uid,1 from tcw.players where id is not null on conflict do nothing");
const playerA=await play(0),playerB=await play(1),rodA="fish-access-"+playerA.id,rodB="fish-access-"+playerB.id;
await play(0,"hold",rodA,31.2,55.6778);assert((await play(0,"cast","",31.2,55.6778)).bite);
await reset();await play(0,"hold",rodA,26,36.6);assert((await play(0,"cast","",26,36.6)).bite);
await play(0,"stow",rodA,26,36.6);
await reset();await play(0,"board","",25,55.6778);await play(1,"board","",25,55.6778);
const beforeBoat=await play(0);
await play(1,"hold",rodB,24,55.6778);assert((await play(1,"cast","",24,55.6778)).bite);
await assert.rejects(play(1,"fish","",24,55.6778),/Cast again/);
await db.exec("update tcw.players set bite=(extract(epoch from clock_timestamp())*1000)::bigint-500 where id='"+playerB.id+"'");
const catchB=await play(1,"fish","",24,55.6778);assert(catchB.bag.some(i=>i.sku==="fish"));
await play(0,"hold",rodA,24,55.6778);assert((await play(0,"cast","",24,55.6778)).bite);
const frozen=(await play(0,"save","",25,55.6778)).boat;assert.equal(frozen.x,beforeBoat.boat.x);
await play(0,"stow",rodA,24,55.6778);await play(1,"stow",rodB,24,55.6778);
const sailed=(await play(0,"save","",24.1,55.7)).boat;assert(Math.abs(sailed.x-24.1)<.001);
console.log("Authoritative wading and bridge fishing, passengers, bite timers, stopped pilot and resumed steering passed");
// New manual flow: seconds of waiting, a limited bite window, one
// server-owned roll and no automatic re-cast on either land or aboard.
await db.exec(readFileSync(new URL("../db/manual-fishing.sql",import.meta.url),"utf8"));
await db.exec(readFileSync(new URL("../db/fishing-bite-timing.sql",import.meta.url),"utf8"));
const fishCount=s=>s.bag.filter(i=>i.sku==="fish").length;
const setBite=async(id,delta)=>db.query("update tcw.players set bite=(extract(epoch from clock_timestamp())*1000)::bigint+$2 where id=$1",[id,delta]);
const checkManual=async(n,id,rod,x,z)=>{
  await play(n,"hold",rod,x,z);
  const first=await play(n,"cast","",x,z),before=fishCount(first);
  assert(first.bite>=first.now+2990&&first.bite<=first.now+60000);
  await setBite(id,60000);
  await assert.rejects(play(n,"fish","pull",x,z),/Wait for a bite/);
  await assert.rejects(play(n,"cast","",x,z),/Already fishing/);
  await setBite(id,-2000);
  const waiting=await play(n);
  assert.equal(fishCount(waiting),before,"read must never auto-catch");
  await assert.rejects(play(n,"fish","",x,z),/Reload to use manual fishing/);
  const initial=new Set();
  for(let i=0;i<12;i++){
    if(i){const cast=await play(n,"cast","",x,z);assert(cast.bite>=cast.now+2990&&cast.bite<=cast.now+60000);await setBite(id,-1500);}
    const old=await play(n);
    // Seed both outcomes independently; no change to application RNG.
    await db.query("select setseed($1)",[-.92+i*.16]);
    const pulled=await play(n,"fish","pull",x,z);
    assert.equal(pulled.bite,null,"must manually cast after each attempt");
    const nCaught=fishCount(pulled)-fishCount(old);
    assert([0,1].includes(nCaught));initial.add(nCaught);
    await assert.rejects(play(n,"fish","pull",x,z),/Wait for a bite/);
  }
  assert.deepEqual([...initial].sort(),[0,1],"both catch and escape must occur");
  const expired=await play(n,"cast","",x,z);
  await setBite(id,-12000);
  const lost=await play(n,"fish","pull",x,z);
  assert.equal(lost.bite,null);assert.equal(fishCount(lost),fishCount(expired));
  await play(n,"cast","",x,z);
  assert.equal((await play(n,"uncast","expired",x,z)).bite,null);
  await play(n,"stow",rod,x,z);
};
// Still aboard after previous access test.
await checkManual(1,playerB.id,rodB,24.1,55.7);
await checkManual(0,playerA.id,rodA,24.1,55.7);
await db.exec("delete from tcw.places;update tcw.players set stamp=0,bite=null");
await checkManual(0,playerA.id,rodA,31.2,55.6778);
console.log("Manual bite timing, early/legacy/duplicate rejection, catch and escape, expiry, cancellation for shore, passenger and captain passed");
// Upgrade of live rings and nearby existing floor objects; no material is
// invented or deleted by the migration itself.
await db.exec("reset role;insert into tcw.camps(x,z,lit,fade,expires) values(-75,60,0,0,0);insert into tcw.objects(id,sku,place,x,z,loft,remaining) values('old-coin-a','gold','floor',10,51,false,1),('old-coin-b','gold','floor',10.3,51,false,1),('old-coin-loft','gold','floor',10.3,51,true,1),('old-stone','stone','floor',10.3,51,false,1)");
await db.exec(readFileSync(new URL("../db/stacked-floor-and-camp-stones.sql",import.meta.url),"utf8"));
const oldCoin=(await db.query("select id,x,z,loft from tcw.objects where id like 'old-coin-%' order by id")).rows;
assert.equal(oldCoin.length,3);assert.equal(oldCoin[0].x,oldCoin[1].x);assert.notEqual(oldCoin[2].x,oldCoin[0].x);
await reset();await db.exec("delete from tcw.places;update tcw.players set bite=null,stamp=0");
const countGold=s=>s.bag.find(i=>i.sku==="gold")?.count||0;
await play(0,"hold","gold",-75,80);
const firstPile=await play(0,"drop","3|gold",-75,80);
const coin=firstPile.floor.find(i=>i.sku==="gold"&&Math.abs(i.x+75)<.01&&Math.abs(i.z-80.62)<.01);
assert(coin);
await play(1,"hold","gold",-74.7,80);
const joined=await play(1,"drop","2|gold",-74.7,80);
const atPile=i=>i.sku==="gold"&&i.x===coin.x&&i.z===coin.z;
assert.equal(joined.floor.filter(atPile).length,5);
const beforeGold=countGold(await play(1));
const partial=await play(1,"pickup","4|"+coin.id,-75,80);
assert.equal(countGold(partial),beforeGold+4);assert.equal(partial.floor.filter(atPile).length,1);
assert.equal((await play(0)).floor.filter(atPile).length,1);
const lastCoin=partial.floor.find(atPile);
assert.equal((await play(0,"pickup",lastCoin.id,-75,80)).floor.filter(atPile).length,0);
await reset();
const ring=(await play(0,"save","",-75,60)).camps.find(i=>i.x===-75&&i.z===60);
assert.equal(ring.stones,5);
const ringId=String(ring.id),stoneN=s=>s.bag.filter(i=>i.sku==="stone").length;
const beforeStone=stoneN(await play(0));
const one=await play(0,"clearcamp","1|"+ringId,-75,60);
assert.equal(stoneN(one),beforeStone+1);assert.equal(one.camps.find(i=>i.id===ring.id).stones,4);
const beforePeer=stoneN(await play(1,"save","",-75,60));
assert.equal((await play(1)).camps.find(i=>i.id===ring.id).stones,4);
await assert.rejects(play(1,"clearcamp","5|"+ringId,-75,60),/Stone count changed/);
const two=await play(1,"clearcamp","2|"+ringId,-75,60);
assert.equal(stoneN(two),beforePeer+2);assert.equal(two.camps.find(i=>i.id===ring.id).stones,2);
await assert.rejects(play(0,"ignite",ringId,-75,60),/Replace missing stones/);
const oldAll=await play(0,"clearcamp",ringId,-75,60);
assert.equal(stoneN(oldAll),beforeStone+3);assert(!oldAll.camps.some(i=>i.id===ring.id));
await db.exec("insert into tcw.camps(x,z,lit,fade,expires,stones) values(-75,60,0,0,0,2)");
const repair=(await play(0)).camps.find(i=>i.x===-75&&i.z===60),available=stoneN(await play(0));
assert(available>=3);
const repaired=await play(0,"restorecamp",String(repair.id),-75,60);
assert.equal(repaired.camps.find(i=>i.id===repair.id).stones,5);assert.equal(stoneN(repaired),available-3);
console.log("Server piles merge nearby drops and conserve individual items; partial ring removal, cross-player counts, legacy recovery and repair passed");
// Organic renewal: the migration changes no inventory or placed object.
await db.exec("reset role");
const snapshot=async()=> (await db.query("select id,sku,place,owner,x,z,remaining,loft,coffer,hearth_id,dropped_ms from tcw.objects order by id")).rows;
const capacity=async()=> (await db.query("select floor(x/50)::int cx,floor(z/50)::int cz,sku,count(*)::int n from tcw.gathering where enabled group by 1,2,3 order by 1,2,3")).rows;
const oldObjects=await snapshot(),oldCapacity=await capacity();
await db.exec(readFileSync(new URL("../db/organic-renewal.sql",import.meta.url),"utf8"));
assert.deepEqual(await snapshot(),oldObjects);
assert.deepEqual(await capacity(),oldCapacity);
assert.equal((await db.query("select has_function_privilege('anon','tcw.renew_nature(bigint,real,real)','execute') allowed")).rows[0].allowed,false);
assert((await db.query("select count(*)::int n from tcw.gathering where not enabled and suitable and id like 'wild:renew%'")).rows[0].n>1000);
const ecologyClock=()=>db.query("select floor(extract(epoch from clock_timestamp())*1000)::bigint ms").then(r=>Number(r.rows[0].ms));
let clock=await ecologyClock();
// A quiet test habitat with three natural stones. Existing catalogue rows
// are untouched; synthetic positions are confined to the local test DB.
await db.exec("insert into tcw.gathering(id,sku,x,z,height,enabled) values ('wild:test-renew-1','stone',-101,-1301,.066,true),('wild:test-renew-2','stone',-104,-1304,.066,true),('wild:test-renew-3','stone',-107,-1307,.066,true),('wild:test-renew-a','stone',-111,-1311,.066,false),('wild:test-renew-b','stone',-115,-1315,.066,false),('wild:test-renew-c','stone',-120,-1320,.066,false)");
const natural=async()=> (await db.query("select id,enabled,ready,retry_after from tcw.gathering where id like 'wild:test-renew-%' order by id")).rows;
const active=async()=> (await natural()).filter(r=>r.enabled&&Number(r.ready)===0);
const move=async(n,x,z)=>{await db.exec("update tcw.players set stamp=0");return play(n,"save","",x,z)};
const gatherTest=async(n,id,x,z)=>{await move(n,x,z);return play(n,"pickup",id,x,z)};
// Synthetic coordinates must be in actual accessible world bounds. Move
// fixture to far western cell, avoiding any live catalogue ID collisions.

for(let i=1;i<=3;i++){
 const x=-98-i*3,z=x-1200,id="wild:test-renew-"+i;
 const collected=await gatherTest(0,id,x,z);
 const material=(await db.query("select id,origin,source_site from tcw.objects where source_site=$1",[id])).rows[0];
 assert.equal(material.origin,"wild");assert(collected.bag.some(i=>i.id===material.id));
 await assert.rejects(play(1,"pickup",id,x,z),/another/);
}
assert.equal((await active()).length,0);
const queue=(await natural()).filter(r=>r.enabled).map(r=>Number(r.ready)).sort((a,b)=>a-b);
assert(queue[0]-clock>=1079000&&queue[0]-clock<=2525000);
for(let i=1;i<queue.length;i++)assert(queue[i]-queue[i-1]>=1079000&&queue[i]-queue[i-1]<=2525000);
const renew=async(ms)=>{await db.exec("update tcw.renewal_clock set last_run=0 where singleton");return db.query("select tcw.renew_nature($1)",[ms])};
await db.exec("delete from tcw.renewal_presence;update tcw.players set stamp=0;delete from tcw.places");
await renew(queue[0]-1);assert.equal((await active()).length,0);
await db.query("insert into tcw.renewal_presence values((select uid from tcw.players limit 1),-110,-1310,$1)",[queue[0]]);
await renew(queue[0]);assert.equal((await active()).length,0,"stationary observer must prevent materialisation");
await db.exec("delete from tcw.renewal_presence");
await renew(queue[0]+200000);assert.equal((await active()).length,1);assert((await active())[0].id.endsWith("a")||(await active())[0].id.endsWith("b")||(await active())[0].id.endsWith("c"));
for(let j=0;j<5;j++)await renew(queue[2]+86400000+j*200000);assert.equal((await active()).length,3,"offline catch-up only fills debts");
await renew(queue[2]+172800000);assert.equal((await active()).length,3);
assert.equal((await natural()).filter(r=>r.enabled).length,3);assert.equal((await natural()).length,6,"the catalogue never grows on renewal");
// Two clients start from the same observed world state and request the
// same available site. Exactly one response can succeed.
const sourceItem=(await db.query("select id from tcw.objects where source_site='wild:test-renew-1'")).rows[0].id;
const contested=(await active())[0],spot2=(await db.query("select x,z from tcw.gathering where id=$1",[contested.id])).rows[0];
const pa=await move(0,spot2.x,spot2.z),pb=await move(1,spot2.x,spot2.z);
const attempt=(n,rev)=>db.query("select public.tcw_play($1,$2,$3,$4,0,$5,$6)",["pickup",contested.id,spot2.x,spot2.z,rev,players[n]]);
const beforeContested=(await db.query("select count(*)::int n from tcw.objects where source_site=$1",[contested.id])).rows[0].n;
const pair=await Promise.allSettled([attempt(0,pa.rev),attempt(1,pb.rev)]);
assert.equal(pair.filter(r=>r.status==="fulfilled").length,1);
assert.equal((await db.query("select count(*)::int n from tcw.objects where source_site=$1",[contested.id])).rows[0].n,beforeContested+1);
const debtBefore=await natural();
await move(0,-101,-1301);
await play(0,"hold",sourceItem,-101,-1301);
let drop=await play(0,"drop","2|"+sourceItem,-101,-1301);
assert(drop.floor.some(o=>o.id===sourceItem));
await play(0,"pickup","2|"+sourceItem,-101,-1301);
assert.deepEqual(await natural(),debtBefore,"moving harvested items never creates resource debt");
const provenance=(await db.query("select origin,source_site from tcw.objects where id=$1",[sourceItem])).rows[0];
assert.equal(provenance.source_site,"wild:test-renew-1");assert.equal(provenance.origin,"wild");
// Explicit ring material identity and provenance survive partial recovery.
await db.exec(`insert into tcw.camps(x,z,lit,fade,expires,stones,stone_sources) values(-110,-1301,0,0,0,2,'[{"id":"renew-ring-a","origin":"wild","source_site":"wild:historic"},{"id":"renew-ring-b","origin":"player"}]')`);
const ringState=await move(0,-110,-1301),rRing=ringState.camps.find(c=>c.x===-110&&c.z===-1301);
const recovered=await play(0,"clearcamp","1|"+rRing.id,-110,-1301);
assert(recovered.bag.some(o=>o.id==="renew-ring-a"));assert.equal(recovered.camps.find(c=>c.id===rRing.id).stones,1);
assert.equal((await db.query("select source_site from tcw.objects where id='renew-ring-a'")).rows[0].source_site,"wild:historic");
await play(0,"clearcamp","1|"+rRing.id,-110,-1301);
assert.equal((await db.query("select count(*)::int n from tcw.objects where id like 'renew-ring-%'")).rows[0].n,2);
// Real construction recipe carries the consumed stone identities into the
// ring; dismantling returns them, not five unrelated newly generated items.
await move(0,-115,-1350);
const builder=(await db.query("select owner from tcw.objects where id=$1",[sourceItem])).rows[0].owner;
await db.query("insert into tcw.objects(id,sku,place,owner,remaining,origin,source_site) select '00-renew-stone-'||i,'stone','bag',$1,1,'wild','wild:recipe-'||i from generate_series(1,5)i",[builder]);
await db.query("insert into tcw.objects(id,sku,place,owner,remaining) select '00-renew-log-'||i,'log','bag',$1,1 from generate_series(1,2)i",[builder]);
await db.query("insert into tcw.objects(id,sku,place,owner,remaining) select '00-renew-branch-'||i,'branch','bag',$1,1 from generate_series(1,3)i",[builder]);
await play(0,"hold","00-renew-log-1",-115,-1350);
await play(0,"plan","-115:-1348.5",-115,-1350);
await db.exec("update tcw.camp_build set started=started-11000");
const built=await play(0,"build","",-115,-1350),builtRing=built.camps.find(c=>c.x===-115&&c.z===-1348.5);
assert.equal(builtRing.stones,5);
assert.equal((await db.query("select count(*)::int n from tcw.objects where id like '00-renew-stone-%'")).rows[0].n,0);
assert.equal((await db.query("select jsonb_array_length(stone_sources) n from tcw.camps where id=$1",[builtRing.id])).rows[0].n,5);
await play(0,"clearcamp","2|"+builtRing.id,-115,-1350);
await play(0,"clearcamp","3|"+builtRing.id,-115,-1350);
assert.equal((await db.query("select count(*)::int n from tcw.objects where id like '00-renew-stone-%' and origin='wild' and source_site like 'wild:recipe-%'")).rows[0].n,5);
// All timings are configurable and vary within the declared margins.
for(const [sku,average] of [["branch",1200000],["stone",1800000],["chamomile",2700000],["mushroom",2700000]]){
 const rate=(await db.query("select interval_ms from tcw.renewal_config where sku=$1",[sku])).rows[0];
 assert.equal(Number(rate.interval_ms),average);
}
// Regrow after the slow elapsed-time threshold; never destroy old yield.
await db.exec("insert into tcw.timber(key,x,z,yield,cut,angle) values('-13000:-133000',-130,-1330,2,1,0)");
await db.exec("delete from tcw.renewal_presence;update tcw.players set stamp=0");
await renew(queue[2]+172800000);
assert.equal((await db.query("select cut from tcw.timber where key='-13000:-133000'")).rows[0].cut,null);
await move(0,-130,-1330);
const axe=(await play(0)).bag.find(o=>o.sku==="axe");
if(axe){
 await play(0,"hold",axe.id,-130,-1330);
 const cut=await play(0,"chop","-13000:-133000",-130,-1330);
 const firstIds=cut.floor.filter(o=>o.id.startsWith("wood/-13000:-133000/")).map(o=>o.id);
 assert.equal(firstIds.length,2);
 // Earlier yield is deliberately moved away from the regrowing trunk.
 await db.exec("update tcw.objects set x=-140 where source_site='-13000:-133000' and place='floor';update tcw.timber set cut=1 where key='-13000:-133000';delete from tcw.renewal_presence;update tcw.players set stamp=0");
 await renew(queue[2]+172800000);
 await move(0,-130,-1330);
 const recut=await play(0,"chop","-13000:-133000",-130,-1330);
 assert.equal(recut.floor.filter(o=>o.id.startsWith("wood/-13000:-133000/")).length,4);
}
assert.equal((await db.query("select count(*)::int n from tcw.objects where id='old-coin-loft'")).rows[0].n,1);
console.log("Organic renewal: unchanged initial capacities and objects, staggered depletion, observer guard, bounded offline recovery, conserved provenance through stack/ring, slow tree regrowth and unique re-felling passed");

{
// Nourishment migration preserves all existing players and possessions.
const preserved=(await db.query("select count(*)::int n from tcw.objects")).rows[0].n;
await db.exec(readFileSync(new URL("../db/nourishment.sql",import.meta.url),"utf8"));
assert.equal((await db.query("select count(*)::int n from tcw.objects")).rows[0].n,preserved);
assert.equal((await db.query("select count(*)::int n from tcw.players where nourishment<>100 or effort_milli<>0")).rows[0].n,0);
assert.equal((await guest("9")).nourishment,100);
const nx=13,nz=42;
await db.exec("delete from tcw.places;update tcw.horses set rider=null;update tcw.players set stamp=0,hand=null,started=null");
const nstate=await move(0,nx,nz),otherState=await move(1,14,nz);
const nOwner=(await db.query("select uid from tcw.players where id=$1",[nstate.id])).rows[0].uid;
const otherOwner=(await db.query("select uid from tcw.players where id=$1",[otherState.id])).rows[0].uid;
const nearN=(a,b,eps=.08)=>assert(Math.abs(Number(a)-b)<eps,JSON.stringify([a,b]));
const publicAction=async(n,op,target,x=nx,z=nz,revision=null)=>(await db.query("select public.tcw_play($1,$2,$3,$4,0,$5,$6) s",[op,target,x,z,revision,players[n]])).rows[0].s;
let ns=await publicAction(0,"save","!n:25000:");nearN(ns.nourishment,75);assert.equal(ns.effortMilli,25000);
ns=await publicAction(0,"save","!n:25000:");nearN(ns.nourishment,75); // same checkpoint cannot debit twice
ns=await publicAction(0,"read","!n:50000:");nearN(ns.nourishment,50);assert.equal(ns.effortMilli,50000);
await db.exec("update tcw.players set stamp=stamp-86400000");
ns=await play(0);nearN(ns.nourishment,50); // elapsed time is irrelevant
await db.query("update tcw.players set nourishment=0,stamp=0,hand=null,started=null where uid=$1",[nOwner]);
await db.query("insert into tcw.objects(id,sku,place,owner,remaining) values ('nutr-bread','bread','bag',$1,40000),('nutr-stew','stew','bag',$1,40000),('nutr-sword','sword','bag',$1,1)",[nOwner]);
await play(0,"hold","nutr-bread",nx,nz);
let start=await play(0,"start","nutr-bread",nx,nz);nearN(start.nourishment,0);
await db.query("update tcw.players set started=started-20000 where uid=$1",[nOwner]);
ns=await play(0,"stop","nutr-bread",nx,nz);nearN(ns.nourishment,12.5);assert(ns.nourished>12);
await assert.rejects(publicAction(0,"stop","nutr-bread",nx,nz,ns.rev),/Already stopped/);
nearN((await play(0)).nourishment,12.5);
await play(0,"start","nutr-bread",nx,nz);
await db.query("update tcw.players set started=started-40001 where uid=$1",[nOwner]);
ns=await play(0);nearN(ns.nourishment,25,.001);assert(!ns.bag.some(i=>i.id==="nutr-bread"));
nearN((await play(0)).nourishment,25,.001);
await play(0,"hold","nutr-stew",nx,nz);await play(0,"start","nutr-stew",nx,nz);
await db.query("update tcw.players set started=started-40001 where uid=$1",[nOwner]);
ns=await play(0);nearN(ns.nourishment,100,.001);
const snapshot=await db.query("select tcw.food_nourishment(k,d)::float8 n from (values ('blackberry',40000),('cheese',40000),('cookedFish',40000),('cookedMeat',40000),('pie',40000),('stew',40000),('ale',90000),('stone',40000)) v(k,d)");
assert.deepEqual(snapshot.rows.map(r=>r.n),[10,30,50,60,80,100,2.5,0]);
await db.query("update tcw.players set nourishment=0,stamp=0,hand='nutr-sword',started=null where uid=$1",[nOwner]);
await db.query("insert into tcw.objects(id,sku,place,owner,remaining) values ('nutr-foe-sword','sword','bag',$1,1)",[otherOwner]);
await db.query("update tcw.players set nourishment=100,stamp=0,hand='nutr-foe-sword',started=null where uid=$1",[otherOwner]);
await db.exec("delete from tcw.swings;delete from tcw.duels");
let at=Date.now(),shot=await play(0,"swing",at+":3",nx,nz);
nearN((await db.query("select strength::float8 n from tcw.swings where fighter=$1",[nstate.id])).rows[0].n,.9,.000001);
let landed=await play(1,"contact",at+":"+nstate.id+":nutr-foe-sword:0:full",14,nz);assert(landed.accepted);nearN(landed.duel.theirs,2.7,.000001);
assert(!(await play(1,"contact",at+":"+nstate.id+":nutr-foe-sword:0:full",14,nz)).accepted);
for(const [n,factor] of [[0,.9],[25,.925],[50,.95],[75,.975],[100,1]]){
 await db.query("update tcw.players set nourishment=$1 where uid=$2",[n,nOwner]);
 nearN((await db.query("select tcw.nourishment_factor($1::numeric)::float8 a",[n])).rows[0].a,factor,.000001);
}
await db.query("update tcw.players set nourishment=0 where uid=$1",[nOwner]);
ns=await publicAction(0,"save","!n:51000:",nx,nz);nearN(ns.nourishment,0);assert.equal(ns.effortMilli,51000);
assert(!(await db.query("select has_function_privilege('anon','tcw.food_nourishment(text,bigint)','execute') as a")).rows[0].a);
console.log("Nourishment: full defaults, exact effort retries, no time drain, partial and complete food credit, cap, server-authoritative fractional sword scoring, five levels and private helpers passed");
}

{
await db.exec("reset role");
const oldObjects=(await db.query("select count(*)::int n from tcw.objects")).rows[0].n;
await db.exec(readFileSync(new URL("../db/shearing.sql",import.meta.url),"utf8"));
assert.equal((await db.query("select count(*)::int n from tcw.objects")).rows[0].n,oldObjects);
assert.deepEqual((await db.query("select id from tcw.sheep_fleece order by id")).rows.map(r=>r.id),[11,12,13,14,15,16,17,25,26,32,33,41,46]);
assert.deepEqual((await db.query("select ask,bid from tcw.offers where kind='shears' order by merchant")).rows,[{ask:8,bid:4},{ask:8,bid:4}]);
await db.exec("delete from tcw.places;update tcw.horses set rider=null;update tcw.players set stamp=0,loft=false,hand=null,started=null,gold=50");
const buyer=await play(0,"trade","60:shears",13,42),second=await play(1,"trade","60:shears",13,42);
assert.equal(buyer.bag.find(x=>x.sku==="gold").count,42);
const tool=buyer.bag.find(o=>o.sku==="shears").id,tool2=second.bag.find(o=>o.sku==="shears").id;
const owner=(await db.query("select uid from tcw.players where id=$1",[buyer.id])).rows[0].uid;
await play(0,"hold",tool,13,42);await play(1,"hold",tool2,13,42);
await assert.rejects(play(0,"start",tool,13,42),/Inedible/);
const point=async(id)=> (await db.query("select q.x,q.z from tcw.sheep_fleece a cross join lateral tcw.sheep_position(a,floor(extract(epoch from clock_timestamp())*1000)::bigint) q where a.id=$1",[id])).rows[0];
const stand=async(n,id)=>{const q=await point(id);await move(n,q.x,q.z);return q};
await assert.rejects(play(0,"shear_begin","11",13,42),/closer/);
let q=await stand(0,11);
let first=await play(0,"shear_begin","11",q.x,q.z),lease=first.fleece[11];
assert.equal(lease.holder,buyer.id);
assert.equal((await play(1)).fleece[11].holder,buyer.id);
q=await stand(1,11);
await assert.rejects(play(1,"shear_begin","11",q.x,q.z),/already being shorn/);
await assert.rejects(play(0,"shear_finish","11:"+lease.start,q.x,q.z),/not completed/);
await play(0,"shear_cancel","11:"+lease.start,q.x,q.z);
assert.equal((await play(1)).fleece[11].holder,null);
assert(!(await play(0)).bag.some(i=>i.sku==="wool"));
await db.exec("update tcw.sheep_fleece set ends=ends-2000 where id=11");
q=await stand(0,11);
first=await play(0,"shear_begin","11",q.x,q.z);lease=first.fleece[11];
await db.query("update tcw.sheep_fleece set started=started-10001,frozen=frozen-10001 where id=11");
let current=(await play(0)).fleece[11];q=await point(11);await move(0,q.x,q.z);
const target="11:"+current.start;
const success=await play(0,"shear_finish",target,q.x,q.z);
assert(success.shearReward.bag>=2&&success.shearReward.bag<=3);
assert.equal(success.shearReward.floor,0);
assert.equal(success.bag.filter(o=>o.sku==="wool").length,success.shearReward.bag);
assert(success.fleece[11].shorn>0);assert.equal(success.fleece[12],undefined);
assert.equal((await play(1)).fleece[11].shorn,success.fleece[11].shorn);
await assert.rejects(play(0,"shear_finish",target,q.x,q.z),/not completed/);
await assert.rejects(play(0,"shear_begin","11",q.x,q.z),/still growing/);
const wool=success.bag.filter(o=>o.sku==="wool");await play(0,"hold",wool[0].id,q.x,q.z);
let dropped=await play(0,"drop","2|"+wool[0].id,q.x,q.z);
assert.equal(dropped.floor.filter(o=>wool.some(w=>w.id===o.id)).length,2);
const pile=dropped.floor.find(o=>o.id===wool[0].id);
await move(1,pile.x,pile.z);
let picked=await play(1,"pickup","2|"+wool[0].id,pile.x,pile.z);
assert.equal(picked.bag.filter(o=>wool.some(w=>w.id===o.id)).length,2);
await play(0,"hold",tool,q.x,q.z);
// The timestamp alone permits regrowth after a prolonged absence.
await db.exec("update tcw.sheep_fleece set shorn=shorn-3600001 where id=11;update tcw.sheep_fleece set ends=ends-17000 where id=11");
q=await stand(0,11);first=await play(0,"shear_begin","11",q.x,q.z);
assert.equal(first.fleece[11].holder,buyer.id);
// Moving away cancels; expiry causes no reward and another person can reserve.
await db.exec("update tcw.players set stamp=0");
await play(0,"save","",q.x+8,q.z);
assert.equal((await play(0)).fleece[11].holder,null);
await play(1,"hold",tool2,pile.x,pile.z);
q=await stand(1,12);first=await play(1,"shear_begin","12",q.x,q.z);
await db.exec("update tcw.sheep_fleece set ends=ends-20000 where id=12");
assert.equal((await play(1)).fleece[12].holder,null);
assert.equal((await db.query("select shorn from tcw.sheep_fleece where id=12")).rows[0].shorn,0);
// Two concurrent starts from separate guests must yield precisely one reservation.
q=await stand(0,14);await stand(1,14);
const before0=await play(0),before1=await play(1);
const concurrency=await Promise.allSettled([0,1].map((n)=>db.query("select public.tcw_play('shear_begin','14',$1,$2,0,$3,$4) s",[q.x,q.z,n===0?before0.rev:before1.rev,players[n]])));
assert.equal(concurrency.filter(x=>x.status==="fulfilled").length,1);
const winner=concurrency[0].status==="fulfilled"?0:1;
const won=concurrency[winner].value.rows[0].s;
await play(winner,"shear_cancel","14:"+won.fleece[14].start,q.x,q.z);
// Capacity fallback (normal rule is unlimited).
await db.exec("create or replace function tcw.shear_rules() returns jsonb language sql immutable set search_path='' as $$select jsonb_build_object('duration',10000,'regrow',3600000,'minYield',2,'maxYield',2,'grace',6000,'bagCapacity',0)$$");
q=await stand(0,13);first=await play(0,"shear_begin","13",q.x,q.z);
await db.exec("update tcw.sheep_fleece set started=started-10001,frozen=frozen-10001 where id=13");
q=await stand(0,13);const st=(await play(0)).fleece[13].start;
const fallback=await play(0,"shear_finish","13:"+st,q.x,q.z);
assert.deepEqual(fallback.shearReward,{bag:0,floor:2});assert.equal(fallback.floor.filter(o=>o.id.startsWith("wool/13/")).length,2);
assert(!(await db.query("select has_table_privilege('anon','tcw.sheep_fleece','select') a")).rows[0].a);
console.log("Shearing: both smiths, exact tool, 13 independent routes, shared reservation, early/duplicate rejection, cancel/expiry, two-to-three wool, stacks/transfers, regrowth, capacity fallback and private state passed");
}
{
await db.exec("reset role");
const objectCount=(await db.query("select count(*)::int n from tcw.objects")).rows[0].n;
await db.exec(readFileSync(new URL("../db/milling.sql",import.meta.url),"utf8"));
await db.exec(readFileSync(new URL("../db/bakery.sql",import.meta.url),"utf8"));
await db.exec(readFileSync(new URL("../db/oven.sql",import.meta.url),"utf8"));
await db.exec(readFileSync(new URL("../db/one-loaf.sql",import.meta.url),"utf8"));
assert.equal((await db.query("select tcw.mill_rules() rules")).rows[0].rules.loaves,1);
assert.equal((await db.query("select count(*)::int n from tcw.objects")).rows[0].n,objectCount);
assert.equal((await db.query("select count(*)::int n from tcw.gathering where sku='wheat' and enabled")).rows[0].n,48);
await db.exec(readFileSync(new URL("../db/living-bakery.sql",import.meta.url),"utf8"));
const breadCount=async()=> (await db.query("select count(*)::int n from tcw.objects where sku='bread' and place='stock' and z<500")).rows[0].n;
assert.equal(await breadCount(),20);
assert.equal((await db.query("select count(*)::int n from tcw.dwellings where key='home2' and resident='Martin' and x>15 and z>32")).rows[0].n,1);
assert.equal((await db.query("select count(*)::int n from tcw.dwellings where key='home60' and resident is null")).rows[0].n,1);

await db.exec("delete from tcw.places;update tcw.horses set rider=null;update tcw.players set stamp=0,loft=false,hand=null,started=null,gold=50");
const a=await play(0),b=await play(1);
const owner=async id=>(await db.query("select uid from tcw.players where id=$1",[id])).rows[0].uid;
const u=await owner(a.id),v=await owner(b.id);
const stand=async(n,x,z,up=false)=>{await db.exec("update tcw.players set stamp=0");return play(n,"save",up?"loft":"",x,z)};
const count=(s,sku)=>s.bag.filter(i=>i.sku===sku).length;
await stand(0,13,31,false);
const buying=await play(0,"trade","2:bread",13,31);
assert.equal(buying.baker.count,19);
assert.equal(await breadCount(),19);
assert(buying.bag.some(i=>i.sku==="bread"&&i.remaining===40000));
const t0=1800000000000;
const working=(await db.query("select t from generate_series($1::bigint,$1::bigint+1800000,1000::bigint) t where tcw.baker_working(t) limit 1",[t0])).rows[0].t;
const asleep=(await db.query("select t from generate_series($1::bigint,$1::bigint+1800000,1000::bigint) t where tcw.rhythm(58,t)=0 and tcw.rhythm(58,t+40000)=0 limit 1",[t0])).rows[0].t;
await db.query("update tcw.offers set made=$1 where merchant=2 and kind='bread'",[asleep]);
await db.query("select tcw.advance_baker($1)",[Number(asleep)+40000]);assert.equal(await breadCount(),19);
await db.query("update tcw.offers set made=$1 where merchant=2 and kind='bread'",[working]);
await db.query("select tcw.advance_baker($1)",[Number(working)+39999]);assert.equal(await breadCount(),19);
await db.query("select tcw.advance_baker($1)",[Number(working)+40000]);assert.equal(await breadCount(),20);
await db.query("select tcw.advance_baker($1)",[Number(working)+3600000]);assert.equal(await breadCount(),20);
await db.exec("update tcw.players set gold=50,stamp=0");
console.log("Baker: 20 real stock objects, purchase removes one, refill after 40s, cap and relocated dwelling passed");
const fields=(await db.query("select id,x,z from tcw.gathering where sku='wheat' order by id limit 4")).rows;
for(const q of fields){
 await stand(0,q.x,q.z);
 const s=await play(0,"pickup",q.id,q.x,q.z);
 assert(s.bag.some(i=>i.sku==="wheat"&&i.id===s.hand));
 await stand(1,q.x,q.z);
 await assert.rejects(play(1,"pickup",q.id,q.x,q.z),/another|closer/);
}
let first=await play(0);
assert.equal(count(first,"wheat"),4);
await assert.rejects(play(0,"start",first.hand,fields.at(-1).x,fields.at(-1).z),/Inedible/);
await stand(0,35.2,92.6,false);
await assert.rejects(play(0,"mill_load","4",35.2,92.6),/correct mill station/);
await stand(0,35.2,92.6,true);
first=await play(0,"mill_load","4",35.2,92.6);
assert.equal(first.mill.owner,a.id);assert.equal(first.mill.wheat,4);assert.equal(count(first,"wheat"),0);
await stand(1,35.2,92.6,true);
await assert.rejects(play(1,"mill_load","1",35.2,92.6),/Another player/);
await stand(0,35.8,91.2,false);
first=await play(0,"mill_start","1",35.8,91.2);
assert(first.mill.running);
assert.equal((await play(1)).mill.owner,a.id);
await stand(1,35.8,91.2,false);
await assert.rejects(play(1,"mill_stop","1",35.8,91.2),/Another player/);
await db.exec("update tcw.mill_batch set tick=tick-4000 where singleton");
first=await play(0,"mill_stop","1",35.8,91.2);
assert(!first.mill.running&&first.mill.progress>=4000&&first.mill.progress<10000);
assert.equal(first.mill.wheat,4);
first=await play(0,"mill_start","1",35.8,91.2);
await db.exec("update tcw.mill_batch set tick=tick-16000 where singleton");
first=await play(1);assert.equal(first.mill.flour,2);assert.equal(first.mill.wheat,0);assert(!first.mill.running);
await stand(1,35.6,94.25,false);await assert.rejects(play(1,"mill_collect","1",35.6,94.25),/Another player/);
await stand(0,35.6,94.25,true);await assert.rejects(play(0,"mill_collect","1",35.6,94.25),/correct mill station/);
await stand(0,35.6,94.25,false);
first=await play(0,"mill_collect","1",35.6,94.25);assert.equal(count(first,"flour"),1);assert.equal(first.mill.flour,1);
first=await play(0,"mill_collect","1",35.6,94.25);assert.equal(count(first,"flour"),2);assert.equal(first.mill.owner,null);
await assert.rejects(play(0,"mill_collect","1",35.6,94.25),/no batch/);
await stand(0,13,31,false);
const flour=first.bag.find(o=>o.sku==="flour");first=await play(0,"trade","2:sellflour:"+flour.id,13,31);
assert.equal(count(first,"flour"),1);assert.equal(first.bag.find(o=>o.sku==="gold").count,53);
await play(0,"hold",first.bag.find(o=>o.sku==="flour").id,13,31);
const priorBread=count(first,"bread");
await stand(0,14.4,30.38,false);
await assert.rejects(play(0,"bake_bread","1",14.4,30.38),/Hold dough first/);
await stand(0,14,32.62,false);
first=await play(0,"mix_dough","1",14,32.62);
assert.equal(count(first,"flour"),0);assert.equal(count(first,"dough"),1);
assert.equal(first.bag.find(o=>o.id===first.hand).sku,"dough");
await assert.rejects(play(0,"mix_dough","1",14,32.62),/Hold flour first/);
await stand(0,14.4,30.38,false);
first=await play(0,"bake_bread","1",14.4,30.38);
const loaves=first.floor.filter(i=>i.hearth===-1||i.hearth===-2);
assert.equal(loaves.length,1);assert.equal(count(first,"bread"),priorBread);assert.equal(count(first,"dough"),0);
assert(loaves.every(i=>i.sku==="bread"&&i.ready>0&&Math.abs(i.x-15.22)<.001));
await assert.rejects(play(0,"pickup",loaves[0].id,14.4,30.38),/Still cooking/);
await stand(1,14.4,30.38,false);
const peer=await play(1);assert.deepEqual(peer.floor.filter(i=>i.hearth<0).map(i=>i.id).sort(),loaves.map(i=>i.id).sort());
await assert.rejects(play(1,"bake_bread","1",14.4,30.38),/oven is occupied/);
await db.exec("update tcw.objects set ready_ms=0 where hearth_id in (-1,-2)");
first=await play(0);assert.equal(count(first,"bread"),priorBread);
assert.equal(first.floor.filter(i=>i.hearth<0).length,1);
await stand(0,14.4,30.38,true);
await assert.rejects(play(0,"pickup",loaves[0].id,14.4,30.38),/oven|hearth/);
await stand(0,14.4,30.38,false);
const other=await play(1,"pickup",loaves[0].id,14.4,30.38);
assert(other.bag.some(i=>i.id===loaves[0].id&&i.sku==="bread"));
assert.equal(other.floor.filter(i=>i.hearth<0).length,0);
await assert.rejects(play(0,"pickup",loaves[0].id,14.4,30.38),/available/);
assert.equal(count(await play(0),"bread"),priorBread);
await db.query("insert into tcw.objects(id,sku,place,owner,remaining) values ('new-dough','dough','bag',$1,1)",[u]);
await play(0,"hold","new-dough",14.4,30.38);
const second=await play(0,"bake_bread","1",14.4,30.38);
assert.equal(second.floor.filter(i=>i.hearth<0).length,1);
await db.exec("update tcw.objects set ready_ms=0 where hearth_id in (-1,-2)");
first=await play(0,"pickup",second.floor.find(i=>i.hearth<0).id,14.4,30.38);
assert.equal(count(first,"bread"),priorBread+1);
assert.equal(first.floor.filter(i=>i.hearth<0).length,0);
console.log("Physical oven: exactly one persistent loaf per dough, no early pickup, public pickup, no duplicates, floor gate and reusable oven passed");
// Capacity, simultaneous deposit and abandonment: returned materials
// are private and paid only once, even after someone else releases the mill.
await db.query("insert into tcw.objects(id,sku,place,owner,remaining) select 'mill-test-a/'||i,'wheat','bag',$1,1 from generate_series(1,21)i",[u]);
await db.query("insert into tcw.objects(id,sku,place,owner,remaining) select 'mill-test-b/'||i,'wheat','bag',$1,1 from generate_series(1,2)i",[v]);
await stand(0,35.2,92.6,true);await stand(1,35.2,92.6,true);
await play(0,"hold","mill-test-a/1",35.2,92.6);await play(1,"hold","mill-test-b/1",35.2,92.6);
await assert.rejects(play(0,"mill_load","21",35.2,92.6),/room/);
const before0=await play(0),before1=await play(1);
const race=await Promise.allSettled([0,1].map(n=>db.query("select public.tcw_play('mill_load','2',35.2,92.6,0,$1,$2) s",[n?before1.rev:before0.rev,players[n]])));
assert.equal(race.filter(r=>r.status==="fulfilled").length,1);
const win=race[0].status==="fulfilled"?0:1,lose=1-win;
const heldCount=count(await play(win),"wheat");
await stand(win,35.8,91.2,false);await play(win,"mill_start","1",35.8,91.2);
await db.exec("update tcw.mill_batch set touched=touched-301000,tick=tick-300000 where singleton");
const released=await play(lose);assert.equal(released.mill.owner,null);
const returned=await play(win);assert.equal(count(returned,"wheat"),heldCount);assert(count(returned,"flour")>=1);
assert.equal(count(await play(win),"flour"),count(returned,"flour"));
await db.exec("update tcw.offers set units=5,made=0 where merchant=8 and kind='wheat';update tcw.offers set units=10,made=0 where merchant=8 and kind='flour';");
await play(0);
assert.deepEqual((await db.query("select kind,units from tcw.offers where merchant=8 order by kind")).rows,[{kind:"flour",units:11},{kind:"wheat",units:3}]);
await play(1);assert.equal((await db.query("select units from tcw.offers where merchant=8 and kind='flour'")).rows[0].units,11);
assert(!(await db.query("select has_table_privilege('anon','tcw.mill_batch','select') a")).rows[0].a);
assert(!(await db.query("select has_function_privilege('anon','tcw.advance_mill(bigint,boolean)','execute') a")).rows[0].a);
console.log("Mill: real harvested wheat, floor/range gates, partial pause/resume, concurrent reservation, protected collection, bakery sale and bread, abandoned batch and private tables passed");
}
// Accounts are applied only after the legacy regression suite so we
// explicitly exercise the compatibility migration of populated worlds.
{
 const guestBefore=await play(0);
 await db.exec("reset role;alter table auth.users add column email_confirmed_at timestamptz;update auth.users set email_confirmed_at=now();insert into auth.users values ('00000000-0000-4000-8000-000000000101',now()),('00000000-0000-4000-8000-000000000102',now()),('00000000-0000-4000-8000-000000000103',null)");
 const oldCount=(await db.query("select count(*)::int n from tcw.objects")).rows[0].n;
 await db.exec(readFileSync(new URL("../db/accounts.sql",import.meta.url),"utf8"));
 assert.equal((await db.query("select count(*)::int n from tcw.objects")).rows[0].n,oldCount);
 const {DEFAULT_LOOK,makeSigner}=await import("../identity.js");
 const look=JSON.stringify(DEFAULT_LOOK),signer=await makeSigner(),jwk=JSON.stringify(signer.jwk);
 const token="1".repeat(64),second="2".repeat(64),other="3".repeat(64);
 await db.exec("create or replace function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.id',true),'')::uuid$$");
 const user=async n=>db.exec("reset role;set role authenticated;set test.id='00000000-0000-4000-8000-000000000"+n+"'");
 const rpc=async(sql,args=[])=> (await db.query(sql,args)).rows[0].state;
 await user(103);await assert.rejects(rpc("select public.tcw_character() state"),/verified email/);
 await user(101);assert.equal((await rpc("select public.tcw_character($1) state",[players[0]])).canClaim,true);
 const claimed=await rpc("select public.tcw_create_character('Alix of the Vale',$1::jsonb,$2) state",[look,players[0]]);
 assert.equal(claimed.id,guestBefore.id);assert.deepEqual(claimed.appearance,DEFAULT_LOOK);
 await db.exec("reset role;reset test.id;set role anon");
 await assert.rejects(db.query("select public.tcw_play(guest=>$1)",[players[0]]),/character account/);
 assert((await db.query("select public.tcw_play(guest=>$1) state",[players[1]])).rows[0].state.id);
 await user(101);

 await assert.rejects(rpc("select public.tcw_create_character('Another',$1::jsonb) state",[look]),/already have/);
 const lease=await rpc("select public.tcw_enter($1,$2::jsonb) state",[token,jwk]);
 const state=await rpc("select public.tcw_session_play($1) state",[token]);
 assert.equal(state.id,guestBefore.id);assert.deepEqual(state.bag,guestBefore.bag);assert.equal(state.x,guestBefore.x);assert.equal(state.z,guestBefore.z);
 await assert.rejects(rpc("select public.tcw_enter($1,$2::jsonb) state",[second,jwk]),/already in the world/);
 await assert.rejects(rpc("select public.tcw_session_play($1) state",[second]),/session ended/);
 assert(!JSON.stringify(state.directory).includes(token));
 await user(102);await assert.rejects(rpc("select public.tcw_create_character('alix of the vale',$1::jsonb) state",[look]),/already in use/);
 await assert.rejects(rpc("select public.tcw_create_character('Aldred',$1::jsonb,$2) state",[look,players[0]]),/not available/);
 await assert.rejects(rpc("select public.tcw_create_character('Aldred',$1::jsonb) state",[JSON.stringify({...DEFAULT_LOOK,skin:99})]),/Invalid appearance/);
 const fresh=await rpc("select public.tcw_create_character('Aldred',$1::jsonb) state",[look]);assert.notEqual(fresh.id,claimed.id);
 await rpc("select public.tcw_enter($1,$2::jsonb) state",[other,jwk]);
 const start=await rpc("select public.tcw_session_play($1) state",[other]);
 assert.deepEqual(start.bag,[{id:"gold",sku:"gold",count:20}]);assert(Math.abs(start.z+2.3)<.0001);
 assert(start.directory.some(d=>d.id===claimed.id&&d.name==="Alix of the Vale"&&d.generation===lease.generation));
 await assert.rejects(rpc("select public.tcw_session_play($1) state",[token]),/session ended/);
 await assert.rejects(db.query("select * from tcw.players"));
 await assert.rejects(db.query("select public.tcw_play()"));
 await user(101);
 assert(await rpc("select public.tcw_leave($1) state",[token]));
 const transfer=await rpc("select public.tcw_enter($1,$2::jsonb) state",[second,jwk]);assert.notEqual(transfer.generation,lease.generation);
 const resumed=await rpc("select public.tcw_session_play($1) state",[second]);assert.deepEqual(resumed.bag,state.bag);
 await assert.rejects(rpc("select public.tcw_session_play($1) state",[token]),/session ended/);
 await db.exec("reset role;update tcw.character_sessions set expires=0 where player=(select uid from tcw.players where account='00000000-0000-4000-8000-000000000101')");
 await user(101);const expired=await rpc("select public.tcw_enter($1,$2::jsonb) state",[token,jwk]);assert.notEqual(expired.generation,transfer.generation);
 await assert.rejects(rpc("select public.tcw_session_play($1) state",[second]),/session ended/);
 assert(await rpc("select public.tcw_depart($1,$2,$3,$4,$5) state",[token,resumed.x,resumed.z,resumed.yaw,resumed.loft?"loft":""]));
 await assert.rejects(rpc("select public.tcw_session_play($1) state",[token]),/session ended/);
 await db.exec("reset role");
 await db.exec(readFileSync(new URL("../db/account-cutover.sql",import.meta.url),"utf8"));
 // Additive vegetable garden migration in a populated, authenticated world.
 await db.exec("reset role");
 const beforeObjects=(await db.query("select count(*)::int n from tcw.objects")).rows[0].n;
 await db.exec(readFileSync(new URL("../db/vegetable-gardens.sql",import.meta.url),"utf8"));
 assert.equal((await db.query("select count(*)::int n from tcw.objects")).rows[0].n,beforeObjects);
 assert.equal((await db.query("select count(*)::int n from tcw.crop_plots")).rows[0].n,27);
 const original=(await db.query("select id,kind,planted,ready from tcw.crop_plots order by id")).rows;
 await db.exec(readFileSync(new URL("../db/relocate-vegetable-gardens.sql",import.meta.url),"utf8"));
 assert.deepEqual((await db.query("select id,kind,planted,ready from tcw.crop_plots where id<=27 order by id")).rows,original);
 assert.equal((await db.query("select count(*)::int n from tcw.crop_plots")).rows[0].n,60);
 assert.equal((await db.query("select count(*)::int n from tcw.crop_plots where planted is null")).rows[0].n,39);
 const layout=(await db.query("select id,kind,x,z from tcw.crop_plots order by id")).rows;
 const fields=[[11.1,-11.4],[11,-17.6],[9.8,-23.8]],kinds=["turnip","cabbage","leek"];
 for(let b=0;b<3;b++)for(let i=0;i<20;i++){
  const id=i<9?b*9+i+1:28+b*11+i-9,p=layout[id-1];
  assert.equal(p.kind,kinds[b]);assert(Math.abs(p.x-(fields[b][0]-2.8+i%5*1.4))<.00001);assert(Math.abs(p.z-(fields[b][1]-2.025+Math.floor(i/5)*1.35))<.00001);
 }

 const relocate=async n=>db.exec("reset role;update tcw.players set x=8.3,z=-13.425,loft=false,hand=null,started=null,stamp=0 where account='00000000-0000-4000-8000-000000000"+n+"'");
 await relocate(102);await user(102);
 let crops=await rpc("select public.tcw_session_play($1) state",[other]);
 const farming=(session,op,id,rev,x=8.3,z=-13.425)=>rpc("select public.tcw_session_play($1,$2,$3,$4,$5,0,$6) state",[session,op,String(id),x,z,rev]);
 assert(crops.crops.find(c=>c.id===1).ready<=crops.now);
 const rev0=crops.rev;
 crops=await farming(other,"crop_harvest",1,crops.rev);
 assert.equal(crops.bag.filter(i=>i.sku==="turnip").length,1);
 assert.equal(crops.bag.filter(i=>i.sku==="turnipSeed").length,2);
 await assert.rejects(farming(other,"crop_harvest",1,rev0),/Refresh inventory/);
 await assert.rejects(farming(other,"crop_harvest",1,crops.rev),/not ripe/);
 crops=await farming(other,"crop_sow",1,crops.rev);
 assert.equal(crops.bag.filter(i=>i.sku==="turnipSeed").length,1);
 assert(crops.crops.find(c=>c.id===1).ready>crops.now);
 await assert.rejects(farming(other,"crop_sow",1,crops.rev),/already planted/);
 await assert.rejects(farming(other,"crop_harvest",1,crops.rev),/not ripe/);
 // A second authenticated inhabitant may gather ripe communal produce, but
 // cannot harvest it prematurely or successfully collect the same bed twice.
 await relocate(101);await user(101);await rpc("select public.tcw_enter($1,$2::jsonb) state",[token,jwk]);
 let secondCrop=await rpc("select public.tcw_session_play($1) state",[token]);
 await assert.rejects(farming(token,"crop_harvest",1,secondCrop.rev),/not ripe/);
 await db.exec("reset role;update tcw.crop_plots set planted=planted-720000,ready=ready-720000 where id=1");
 await user(101);secondCrop=await farming(token,"crop_harvest",1,secondCrop.rev);
 assert(secondCrop.bag.filter(i=>i.sku==="turnip").length>=1);
 await user(102);crops=await rpc("select public.tcw_session_play($1) state",[other]);
 assert.equal(crops.crops.find(c=>c.id===1).planted,null);
 await assert.rejects(farming(other,"crop_harvest",1,crops.rev),/not ripe/);
 await assert.rejects(farming(other,"crop_sow",27,crops.rev),/beside the garden/);
 // Expanded slots are also valid server targets, but must be approached.
 await assert.rejects(farming(other,"crop_sow",60,crops.rev),/beside the garden/);
 await db.exec("reset role;update tcw.players set x=13.9,z=-12.075,stamp=0 where account='00000000-0000-4000-8000-000000000102'");
 await user(102);
 crops=await rpc("select public.tcw_session_play($1) state",[other]);
 crops=await farming(other,"crop_sow",28,crops.rev,13.9,-12.075);
 assert(crops.crops.find(c=>c.id===28).ready>crops.now);
 assert.equal(crops.bag.filter(i=>i.sku==="turnipSeed").length,0);
 await assert.rejects(db.query("select * from tcw.crop_plots"));
 console.log("Communal vegetables: preserved world, 60 shared spots, single vegetable yield, seed conservation, ripeness, competition, distance and private authority passed");
 await db.exec("reset role");
 const privateBefore=(await db.query("select count(*)::int n from tcw.objects")).rows[0].n;
 await db.exec(readFileSync(new URL("../db/private-housing.sql",import.meta.url),"utf8"));
 assert.equal((await db.query("select count(*)::int n from tcw.objects")).rows[0].n,privateBefore);
 assert.equal((await db.query("select count(*)::int n from tcw.housing_properties")).rows[0].n,7);
 const {PROPERTIES}=await import("../housing-spec.js");
 const definitions=(await db.query("select h.*,d.x bed_x,d.z bed_z from tcw.housing_properties h join tcw.dwellings d on d.key=h.bed")).rows;
 for(const spec of PROPERTIES.filter(p=>!p.existing)){
  const d=definitions.find(d=>d.id===spec.id);assert(d&&d.name===spec.name&&d.price===spec.price&&d.bed==="home"+spec.home);
  for(const [a,b] of [[d.door_x,spec.x],[d.door_z,spec.z],[d.cx,spec.cx],[d.cz,spec.cz],[d.hx,spec.hx],[d.hz,spec.hz]])
   assert(Math.abs(a-b)<.0001,"Housing geometry differs from SQL: "+spec.id);
  if(spec.bed){assert(Math.abs(d.bed_x-spec.bed[0])<.0001);assert(Math.abs(d.bed_z-spec.bed[1])<.0001);}
 }
 assert.equal((await db.query("select count(*)::int n from tcw.housing_properties h join tcw.dwellings d on d.key=h.bed where d.resident is not null")).rows[0].n,0);
 const auth101="00000000-0000-4000-8000-000000000101",auth102="00000000-0000-4000-8000-000000000102";
 // Fund test characters in the isolated database only; actual acquisitions
 // use the existing authenticated transaction and inventory revision.
 await db.exec("update tcw.players set gold=2500,hand=null,started=null,loft=false,stamp=0 where account in ('"+auth101+"','"+auth102+"')");
 const go=async(n,x,z,loft=false)=>{await db.exec("reset role");await db.query("update tcw.players set x=$1,z=$2,loft=$3,stamp=0 where account=$4",[x,z,loft,n===101?auth101:auth102]);await user(n);return await rpc("select public.tcw_session_play($1) state",[n===101?token:other])};
 const use=async(n,op,target,s,x=s.x,z=s.z)=>{await user(n);return await rpc("select public.tcw_session_play($1,$2,$3,$4,$5,0,$6) state",[n===101?token:other,op,typeof target==='string'?target:JSON.stringify(target),x,z,s.rev]);};
 const money=s=>s.bag.find(o=>o.sku==='gold')?.count||0;
 // Each query sets its own transaction-local authenticated identity; the
 // requests are dispatched together. PGlite serializes the local DB, so
 // verify the losing action as well as conserved quantities.
 const competing=(n,op,t,s)=>db.query(
   "select public.tcw_session_play(case when ctx.s=$1 then $2 else null end,$3,$4,$5,$6,0,$7) state from (select set_config('test.id',$1,true) s) ctx",
   [n===101?auth101:auth102,n===101?token:other,op,typeof t==='string'?t:JSON.stringify(t),s.x,s.z,s.rev]
 );
 let ha=await go(101,-6.35,5.36),hb=await go(102,-6.35,5.36);
 const pid='house-north-lane',property=ha.housing.properties.find(p=>p.id===pid);
 assert(property.available&&property.price===500&&ha.doors[pid]);
 ha=await use(101,'house_buy',pid,ha);assert.equal(money(ha),2000);assert(ha.housing.locks[pid].owner&&ha.housing.locks[pid].hasKey);
 await assert.rejects(use(102,'house_buy',pid,hb),/already owned/);
 const key=ha.bag.find(o=>o.sku==='houseKey'&&ha.housing.keys[o.id].lock===pid).id;
 assert(ha.housing.keys[key].valid);assert.notEqual(ha.hand,key);
 const purchaseRace=await Promise.allSettled([
   competing(101,'house_buy','house-eastwood',ha),
   competing(102,'house_buy','house-eastwood',hb)
 ]);
 assert.equal(purchaseRace.filter(r=>r.status==='fulfilled').length,1);
 assert.match(purchaseRace.find(r=>r.status==='rejected').reason.message,/already owned/);
 if(purchaseRace[0].status==='fulfilled')ha=purchaseRace[0].value.rows[0].state;
 if(purchaseRace[1].status==='fulfilled')hb=purchaseRace[1].value.rows[0].state;
 await assert.rejects(use(101,'lock_close',pid,ha),/beside the door/);
 // Place players outside the north-lane doorway, then enter only
 // with the real door open. Owner can lock without equipping anything.
 ha=await go(101,-3.2,40.33);hb=await go(102,-3.2,40.33);
 ha=await use(101,'lock_close',pid,ha);assert.equal(ha.housing.locks[pid].state,'closed');assert(!ha.doors[pid]);
 hb=await use(102,'lock_open',pid,hb);assert(hb.doors[pid]&&!hb.housing.locks[pid].owner);
 ha=await use(101,'lock_close',pid,ha);ha=await use(101,'lock_lock',pid,ha);
 assert.equal(ha.housing.locks[pid].state,'locked');
 await assert.rejects(use(102,'lock_open',pid,hb),/Unlock it first/);
 await assert.rejects(use(102,'open',pid,hb),/public doors/);
 await assert.rejects(use(102,'lock_unlock',pid,hb),/correct key/);
 await assert.rejects(use(102,'save','',hb,-4.35,40.33),/Open the house door/);
 // An occupant can escape without a key, but cannot re-lock it.
 hb=await go(102,-4.9,40.33);
 hb=await use(102,'lock_unlock',pid,hb);assert.equal(hb.housing.locks[pid].state,'closed');
 hb=await use(102,'lock_open',pid,hb);assert(hb.doors[pid]);
 // Smith duplication and ring transfer use physical inventory identity.
 ha=await go(101,13,42);ha=await use(101,'key_duplicate',key,ha);
 const duplicate=ha.bag.find(o=>o.sku==='houseKey'&&o.id!==key&&ha.housing.keys[o.id].lock===pid).id;
 ha=await use(101,'locksmith_buy','keyRing',ha);const ring=ha.bag.find(o=>o.sku==='keyRing').id;
 ha=await use(101,'ring_attach',[ring,duplicate],ha);assert(!ha.bag.some(o=>o.id===duplicate));assert.equal(ha.housing.rings[ring][0].id,duplicate);
 await assert.rejects(use(101,'hold',duplicate,ha),/no longer available/);
 ha=await use(101,'hold',ring,ha);
 await assert.rejects(use(101,'drop',"2|"+ring,ha),/individually/);
 ha=await use(101,'drop',ring,ha);assert(ha.floor.some(o=>o.id===ring));
 hb=await go(102,13,42);hb=await use(102,'pickup',ring,hb);
 assert.equal(hb.housing.rings[ring][0].id,duplicate);assert(hb.housing.locks[pid].hasKey);
 assert(!hb.housing.locks[pid].owner);
 await assert.rejects(use(102,'lock_replace',pid,hb),/registered owner/);
 hb=await use(102,'stow',ring,hb);
 hb=await go(102,-3.2,40.33);
 hb=await use(102,'lock_close',pid,hb);hb=await use(102,'lock_lock',pid,hb);
 assert.equal(hb.housing.locks[pid].state,'locked');assert.notEqual(hb.hand,ring);
 hb=await use(102,'lock_unlock',pid,hb);hb=await use(102,'lock_open',pid,hb);
 hb=await go(102,13,42);
 // An empty coffer is moved individually; it is not a virtual inventory.
 ha=await use(101,'locksmith_buy','smallChest',ha);
 const chest=ha.bag.find(o=>o.sku==='smallChest').id;
 const ckey=ha.bag.find(o=>o.sku==='houseKey'&&ha.housing.keys[o.id].lock===chest).id;
 assert.equal(ha.housing.chests[chest].capacity,40);
 ha=await go(101,-6.4,41);
 ha=await use(101,'hold',chest,ha);ha=await use(101,'drop',chest,ha);
 assert(ha.floor.some(o=>o.id===chest&&Math.abs(o.z-41.95)<.01));
 assert.equal(ha.housing.chests[chest].count,0);assert.equal(ha.housing.chests[chest].items,null);
 ha=await use(101,'lock_open',chest,ha);assert.deepEqual(ha.housing.chests[chest].items,[]);
 ha=await use(101,'chest_deposit',[chest,'gold',5],ha);assert.equal(ha.housing.chests[chest].items.filter(o=>o.sku==='gold').length,5);
 ha=await use(101,'chest_deposit',[chest,key,1],ha);
 assert(!ha.housing.locks[pid].hasKey);assert(!ha.bag.some(o=>o.id===key));
 hb=await go(102,-6.4,41);assert(hb.housing.chests[chest].items.some(o=>o.id===key));
 const balance=money(hb);
 hb=await use(102,'chest_withdraw',[chest,'gold',2],hb);assert.equal(money(hb),balance+2);
 assert.equal(hb.housing.chests[chest].items.filter(o=>o.sku==='gold').length,3);
 hb=await use(102,'chest_deposit',[chest,ring,1],hb);assert(!hb.housing.locks[pid].hasKey);assert(!hb.bag.some(o=>o.id===ring));
 hb=await use(102,'chest_withdraw',[chest,ring,1],hb);assert(hb.housing.locks[pid].hasKey);
 const transferRace=await Promise.allSettled([
   competing(101,'chest_withdraw',[chest,'gold',3],ha),
   competing(102,'chest_withdraw',[chest,'gold',3],hb)
 ]);
 assert.equal(transferRace.filter(r=>r.status==='fulfilled').length,1);
 if(transferRace[0].status==='fulfilled')ha=transferRace[0].value.rows[0].state;
 if(transferRace[1].status==='fulfilled')hb=transferRace[1].value.rows[0].state;
 // Leave a test item in the coffer before testing the pickup restriction.
 ha=await use(101,'chest_deposit',[chest,'gold',3],ha);
 // Two checked clients race for the exact same remaining key. PGlite
 // serializes transactions; the physical single row prevents both winning.
 hb=await use(102,'chest_withdraw',[chest,key,1],hb);
 await assert.rejects(use(101,'chest_withdraw',[chest,key,1],ha),/no longer in/);
 await assert.rejects(use(102,'pickup',chest,hb),/Only the owner/);
 ha=await use(101,'lock_close',chest,ha);
 await assert.rejects(use(101,'pickup',chest,ha),/empty/);
 ha=await use(101,'lock_lock',chest,ha);
 hb=await go(102,-6.4,41);assert.equal(hb.housing.chests[chest].items,null);
 await assert.rejects(use(102,'lock_unlock',chest,hb),/correct key/);
 ha=await use(101,'lock_unlock',chest,ha);ha=await use(101,'lock_open',chest,ha);
 // Replacing the house lock leaves the physical door unchanged and every
 // former key (single and attached) becomes invalid at the same time.
 ha=await go(101,13,42);const openBefore=ha.housing.locks[pid].state;
 ha=await use(101,'lock_replace',pid,ha);assert.equal(ha.housing.locks[pid].state,openBefore);
 assert(ha.housing.locks[pid].hasKey);
 hb=await go(102,-3.2,40.33);assert(!hb.housing.keys[key].valid&&!hb.housing.rings[ring][0].valid&&!hb.housing.locks[pid].hasKey);
 await assert.rejects(use(102,'key_duplicate',duplicate,hb),/blacksmith/);
 hb=await go(102,13,42);await assert.rejects(use(102,'key_duplicate',duplicate,hb),/no longer fits/);
 hb=await use(102,'ring_remove',[ring,duplicate],hb);assert(hb.bag.some(o=>o.id===duplicate));assert.equal(hb.housing.rings[ring].length,0);
 ha=await go(101,-3.2,40.33);ha=await use(101,'lock_close',pid,ha);ha=await use(101,'lock_lock',pid,ha);
 // No chest visibility or use through a wall, including a player's ordinary
 // dropped belongings and the legacy wooden NPC coffer.
 hb=await go(102,-3.2,40.33);assert.equal(hb.housing.chests[chest].items,null);
 await assert.rejects(use(102,'lock_open',chest,hb),/Stand beside the chest/);
 await assert.rejects(use(102,'chest_withdraw',[chest,'gold',1],hb),/Stand beside the chest/);
 await assert.rejects(use(102,'take','home5',hb),/Move closer to the chest/);
 if(hb.hand)hb=await use(102,'stow',hb.hand,hb);
 await assert.rejects(use(102,'sleep','home5',hb),/Move closer to the bed/);
 // An ordinary object inside the private house cannot be taken through
 // the surrounding wall even at the usual pickup range.
 await db.exec("reset role;insert into tcw.objects(id,sku,place,x,z,remaining) values('housing-test-floor','stone','floor',-4.9,40.33,1)");
 await assert.rejects(use(102,'pickup','housing-test-floor',hb),/Enter the house first/);
 // Private gardens add only vacant plots and independent physical rear
 // doors sharing the original house key. No existing object or plot reset.
 await db.exec("reset role");
 const keepPlots=(await db.query("select id,kind,planted,ready from tcw.crop_plots order by id")).rows;
 const keepObjects=(await db.query("select count(*)::int n from tcw.objects")).rows[0].n;
 const keepLocks=(await db.query("select id,state,generation,owner from tcw.housing_locks order by id")).rows;
 await db.exec(readFileSync(new URL("../db/private-gardens.sql",import.meta.url),"utf8"));
 assert.deepEqual((await db.query("select id,kind,planted,ready from tcw.crop_plots where id<=60 order by id")).rows,keepPlots);
 assert.equal((await db.query("select count(*)::int n from tcw.crop_plots where garden is not null and planted is null")).rows[0].n,12);
 assert.equal((await db.query("select count(*)::int n from tcw.objects")).rows[0].n,keepObjects);
 assert.deepEqual((await db.query("select id,state,generation,owner from tcw.housing_locks where id not like 'garden-%' order by id")).rows,keepLocks);
 const {PRIVATE_GARDENS,PRIVATE_CROP_PLOTS}=await import("../housing-spec.js");
 const datasets=(await db.query("select id,property,door_x,door_z,cx,cz,hx,hz from tcw.housing_gardens")).rows;
 for(const g of PRIVATE_GARDENS.filter(g=>g.first<=72)){const row=datasets.find(x=>x.id===g.id);assert.equal(row.property,g.property);for(const [a,b] of [[row.door_x,g.x],[row.door_z,g.z],[row.cx,g.cx],[row.cz,g.cz],[row.hx,g.hx],[row.hz,g.hz]])assert(Math.abs(a-b)<.0001);}
 for(const g of PRIVATE_CROP_PLOTS.filter(g=>g.id<=72)){const row=(await db.query("select kind,x,z,garden from tcw.crop_plots where id=$1",[g.id])).rows[0];assert.equal(row.kind,g.kind);assert.equal(row.garden,g.garden);assert(Math.hypot(row.x-g.x,row.z-g.z)<.0001);}
 await db.exec("update tcw.players set gold=2500,hand=null,started=null,loft=false,stamp=0 where account='"+auth101+"'");
 ha=await go(101,-6.35,5.36);
 const farm='house-farmstead',gate='garden-farmstead';
 ha=await use(101,'house_buy',farm,ha);assert(ha.housing.locks[gate].hasKey&&ha.housing.locks[farm].hasKey);assert.equal(ha.housing.locks[gate].state,'closed');
 // Lock the garden from the house, with the house key not held.
 ha=await go(101,-41.75,-42.15);ha=await use(101,'lock_lock',gate,ha);assert.equal(ha.housing.locks[gate].state,'locked');
 hb=await go(102,-41.75,-42.15);assert(!hb.housing.locks[gate].hasKey&&!hb.housing.locks[gate].canUnlock);
 await assert.rejects(use(102,'lock_unlock',gate,hb),/correct key/);
 await assert.rejects(use(102,'save','',hb,-39.9,-42.15),/Open the garden door/);
 hb=await go(102,-36.6,-43.35);
 await assert.rejects(use(102,'crop_sow','72',hb),/Enter the private garden/);
 await assert.rejects(use(102,'save','',hb,-38,-43.35),/Open the garden door/);
 // Seal the front door, then the owner can independently use the rear.
 ha=await go(101,-44,-45.9);ha=await use(101,'lock_close',farm,ha);ha=await use(101,'lock_lock',farm,ha);
 ha=await go(101,-41.75,-42.15);ha=await use(101,'lock_unlock',gate,ha);ha=await use(101,'lock_open',gate,ha);
 ha=await go(101,-41.75,-42.15);ha=await use(101,'save','',ha,-39.90,-42.15);assert(Math.abs(ha.x+39.9)<.01);
 hb=await go(102,-36.6,-43.35);await assert.rejects(use(102,'save','',hb,-38,-43.35),/Open the garden door/);
 // A real seed is consumed only by this plot. Harvest has the ordinary
 // single vegetable and two seeds; no owner-only invisible permission.
 await db.exec("reset role");
 await db.exec("insert into tcw.objects(id,sku,place,owner,remaining) select 'private-seed-test','turnipSeed','bag',uid,1 from tcw.players where account='"+auth101+"'");
 ha=await go(101,-39.6,-45.85);const seedCount=ha.bag.filter(x=>x.sku==='turnipSeed').length;ha=await use(101,'crop_sow','67',ha);assert(ha.crops.find(x=>x.id===67).ready>ha.now);
 assert.equal(ha.bag.filter(x=>x.sku==='turnipSeed').length,seedCount-1);await assert.rejects(use(101,'crop_sow','67',ha),/already planted/);
 await db.exec("reset role;update tcw.crop_plots set planted=planted-720000,ready=ready-720000 where id=67");
 ha=await go(101,-39.6,-45.85);const beforeTurnips=ha.bag.filter(x=>x.sku==='turnip').length;
 ha=await use(101,'crop_harvest','67',ha);assert.equal(ha.bag.filter(x=>x.sku==='turnip').length,beforeTurnips+1);assert.equal(ha.crops.find(x=>x.id===67).planted,null);
 // Close and lock, then a guest trapped on the garden side may escape.
 ha=await go(101,-39.65,-42.15);ha=await use(101,'lock_close',gate,ha);ha=await use(101,'lock_lock',gate,ha);
 hb=await go(102,-39.65,-42.15);assert(hb.housing.locks[gate].canUnlock&&!hb.housing.locks[gate].hasKey);
 hb=await use(102,'lock_unlock',gate,hb);hb=await use(102,'lock_open',gate,hb);
 hb=await go(102,-39.65,-42.15);hb=await use(102,'save','',hb,-41.75,-42.15);
 // A lost house key is invalidated for both physical doors.
 ha=await go(101,13,42);const oldFarmKey=ha.bag.find(x=>x.sku==='houseKey'&&ha.housing.keys[x.id].lock===farm).id;
 ha=await use(101,'lock_replace',farm,ha);assert(!ha.housing.keys[oldFarmKey].valid);assert(ha.housing.locks[gate].hasKey);
 assert.equal(ha.housing.locks[farm].state,'locked');assert.equal(ha.housing.locks[gate].state,'open');
 await assert.rejects(db.query("select * from tcw.housing_gardens"));
 console.log("Private gardens: 12 additive plots; shared key, separate doors, fence-side access, lock replacement, safe escape and crop conservation passed");
 await db.exec("reset role;update tcw.players set gold=100,hand=null,started=null,loft=false,stamp=0 where account in ('"+auth101+"','"+auth102+"')");
 const countBeforeInn=(await db.query("select count(*)::int n from tcw.objects")).rows[0].n;
 await db.exec(readFileSync(new URL("../db/inn-rooms.sql",import.meta.url),"utf8"));
 assert.equal((await db.query("select count(*)::int n from tcw.objects")).rows[0].n,countBeforeInn+2);
 ha=await go(101,4.9,15.28);hb=await go(102,4.9,15.28);
 const room='inn-west',coffer='inn-west-coffer';
 assert(ha.housing.inn.rooms.find(r=>r.id===room).available);
 const innRace=await Promise.allSettled([competing(101,'inn_rent',room,ha),competing(102,'inn_rent',room,hb)]);
 assert.equal(innRace.filter(r=>r.status==='fulfilled').length,1);
 const winnerInn=innRace[0].status==='fulfilled'?101:102,loserInn=winnerInn===101?102:101;
 let ir=await go(winnerInn,4.9,15.28),iv=await go(loserInn,4.9,15.28);
 assert.equal(money(ir),90);assert(ir.housing.locks[room].hasKey&&ir.housing.locks[coffer].hasKey);
 assert(!iv.housing.locks[room].hasKey);const roomKey=ir.bag.find(i=>i.sku==='houseKey'&&ir.housing.keys[i.id].lock===room).id;
 const until=ir.housing.inn.rooms.find(r=>r.id===room).until;assert(until-ir.now>86390000);
 ir=await use(winnerInn,'inn_rent',room,ir);assert.equal(money(ir),80);assert.equal(ir.housing.inn.rooms.find(r=>r.id===room).until,until+86400000);
 ir=await go(winnerInn,5.36,13.07,false);
 await assert.rejects(use(winnerInn,'lock_unlock',room,ir),/upstairs/);
 await assert.rejects(use(winnerInn,'save','loft',ir,5.36,14.7),/guest room door/);
 iv=await go(loserInn,5.36,13.07,true);await assert.rejects(use(loserInn,'lock_unlock',room,iv),/correct key/);
 ir=await go(winnerInn,5.36,13.07,true);ir=await use(winnerInn,'lock_unlock',room,ir);ir=await use(winnerInn,'lock_open',room,ir);
 ir=await use(winnerInn,'save','loft',ir,5.36,14.12);ir=await use(winnerInn,'lock_close',room,ir);ir=await use(winnerInn,'lock_lock',room,ir);
 await assert.rejects(use(loserInn,'save','loft',iv,5.36,14.12),/guest room door/);
 ir=await go(winnerInn,5.87,15.41,true);
 ir=await use(winnerInn,'sleep','home63',ir);assert.equal(ir.sleeping,'home63');assert(ir.loft);
 ir=await use(winnerInn,'wake','',ir);assert.equal(ir.sleeping,null);assert(ir.loft);
 iv=await go(loserInn,5.36,15.41,false);await assert.rejects(use(loserInn,'sleep','home63',iv),/Enter the guest room first/);
 ir=await go(winnerInn,5.87,15.68,true);ir=await use(winnerInn,'lock_unlock',coffer,ir);ir=await use(winnerInn,'lock_open',coffer,ir);
 ir=await use(winnerInn,'chest_deposit',[coffer,'gold',3],ir);assert.equal(money(ir),77);
 iv=await go(loserInn,6.95,15.95,true);await assert.rejects(use(loserInn,'chest_withdraw',[coffer,'gold',1],iv),/beside the chest/);
 ir=await use(winnerInn,'lock_close',coffer,ir);ir=await use(winnerInn,'lock_lock',coffer,ir);
 await db.exec("reset role;update tcw.inn_rooms set until_ms=1 where id='inn-west';insert into tcw.objects(id,sku,place,x,z,loft,remaining) values('forgotten-inn-stone','stone','floor',5.88,14.8,true,1)");
 iv=await go(loserInn,4.9,15.28);
 await assert.rejects(use(loserInn,'inn_rent',room,iv),/previous guest has not left/);
 ir=await go(winnerInn,5.36,13.07,true);
 iv=await use(loserInn,'inn_rent',room,iv);
 assert(iv.housing.locks[room].hasKey&&iv.housing.locks[coffer].hasKey);
 ir=await go(winnerInn,4.9,15.28);assert(!ir.housing.keys[roomKey].valid);assert.equal(ir.housing.inn.claim,4);
 ir=await use(winnerInn,'inn_claim','',ir);assert.equal(money(ir),80);assert.equal(ir.housing.inn.claim,0);assert(ir.bag.some(i=>i.id==='forgotten-inn-stone'));
 await assert.rejects(use(winnerInn,'inn_checkout',room,ir),/Only the renter/);
 iv=await go(loserInn,4.9,15.28);const paid=money(iv);iv=await use(loserInn,'inn_checkout',room,iv);
 assert.equal(money(iv),paid);assert(iv.housing.inn.rooms.find(r=>r.id===room).available&&!iv.housing.locks[room].hasKey);
 await assert.rejects(db.query("select * from tcw.inn_rooms"));await assert.rejects(db.query("select * from tcw.inn_claims"));
 console.log("Inn rooms: contested rental, renewal, upstairs access, shared key, fixed coffer, expiry, old keys, safekeeping and recovery passed");
 await db.exec("reset role;update tcw.players set gold=2000,hand=null,started=null,loft=false,stamp=0 where account in ('"+auth101+"','"+auth102+"')");
 const fhObjects=(await db.query("select count(*)::int n from tcw.objects")).rows[0].n;
 const fhPlots=(await db.query("select id,kind,planted,ready,garden from tcw.crop_plots order by id")).rows;
 const fhLocks=(await db.query("select id,state,generation,owner from tcw.housing_locks order by id")).rows;
 await db.exec(readFileSync(new URL("../db/ferry-housing.sql",import.meta.url),"utf8"));
 assert.equal((await db.query("select count(*)::int n from tcw.objects")).rows[0].n,fhObjects);
 assert.deepEqual((await db.query("select id,kind,planted,ready,garden from tcw.crop_plots where id<=72 order by id")).rows,fhPlots);
 assert.deepEqual((await db.query("select id,state,generation,owner from tcw.housing_locks where id not like 'house-ferry-%' and id not like 'garden-ferry-%' order by id")).rows,fhLocks);
 assert.equal((await db.query("select count(*)::int n from tcw.housing_properties")).rows[0].n,9);
 assert.equal((await db.query("select count(*)::int n from tcw.crop_plots where id>72 and planted is null")).rows[0].n,18);
 for(const p of PROPERTIES.filter(p=>p.existing)){
  const d=(await db.query("select h.*,d.x bed_x,d.z bed_z from tcw.housing_properties h join tcw.dwellings d on d.key=h.bed where h.id=$1",[p.id])).rows[0];assert(d.name===p.name&&d.price===p.price&&d.bed==="home"+p.home);
  for(const [a,b] of [[d.door_x,p.x],[d.door_z,p.z],[d.cx,p.cx],[d.cz,p.cz],[d.hx,p.hx],[d.hz,p.hz],[d.bed_x,p.bed[0]],[d.bed_z,p.bed[1]]])assert(Math.abs(a-b)<.0001);
 }
 for(const g of PRIVATE_GARDENS.filter(g=>g.first>72)){
  const d=(await db.query("select * from tcw.housing_gardens where id=$1",[g.id])).rows[0];assert(d.property===g.property);
  for(const [a,b] of [[d.door_x,g.x],[d.door_z,g.z],[d.cx,g.cx],[d.cz,g.cz],[d.hx,g.hx],[d.hz,g.hz]])assert(Math.abs(a-b)<.0001);
 }
 for(const g of PRIVATE_CROP_PLOTS.filter(g=>g.id>72)){
  const d=(await db.query("select * from tcw.crop_plots where id=$1",[g.id])).rows[0];assert(d.kind===g.kind&&d.garden===g.garden&&Math.hypot(d.x-g.x,d.z-g.z)<.0001);
 }
 const ferryHouse='house-ferry-cottage',ferryGarden='garden-ferry-cottage',lodge='house-ferry-lodge';
 ha=await go(101,-6.35,5.36);hb=await go(102,-6.35,5.36);
 ha=await use(101,'house_buy',ferryHouse,ha);assert.equal(money(ha),1400);
 await assert.rejects(use(102,'house_buy',ferryHouse,hb),/already owned/);
 hb=await use(102,'house_buy',lodge,hb);assert.equal(money(hb),1500);
 assert(ha.housing.locks[ferryHouse].hasKey&&ha.housing.locks[ferryGarden].hasKey);
 // Verify true front lock and rear door share the physical carried key.
 ha=await go(101,57,-108);if(ha.housing.locks[ferryHouse].state==='open')ha=await use(101,'lock_close',ferryHouse,ha);
 ha=await use(101,'lock_lock',ferryHouse,ha);
 hb=await go(102,57,-108);await assert.rejects(use(102,'lock_unlock',ferryHouse,hb),/correct key/);
 // Even an old public door action cannot change actual new lock.
 hb=await use(102,'open','ferry',hb);assert(!hb.doors[ferryHouse]);
 hb=await go(102,57,-107.7);await assert.rejects(use(102,'save','',hb,57,-106.7),/Open the house door/);
 ha=await use(101,'lock_unlock',ferryHouse,ha);ha=await use(101,'lock_open',ferryHouse,ha);
 ha=await go(101,57,-102);ha=await use(101,'lock_lock',ferryGarden,ha);
 hb=await go(102,57,-102);await assert.rejects(use(102,'lock_unlock',ferryGarden,hb),/correct key/);
 hb=await go(102,57,-101.6);await assert.rejects(use(102,'save','',hb,57,-100.8),/Open the garden door/);
 ha=await use(101,'lock_unlock',ferryGarden,ha);ha=await use(101,'lock_open',ferryGarden,ha);
 ha=await go(101,57,-100.35);assert(ha.crops.some(c=>c.id===73));
 await db.exec("reset role;insert into tcw.objects(id,sku,place,owner,remaining) select 'ferry-seed-test','turnipSeed','bag',uid,1 from tcw.players where account='"+auth101+"'");
 ha=await go(101,57,-99.8);ha=await use(101,'crop_sow','74',ha);assert(ha.crops.find(c=>c.id===74).ready>ha.now);
 hb=await go(102,54.1,-100.05);await assert.rejects(use(102,'crop_harvest','73',hb),/Enter the private garden/);
 await db.exec("reset role;update tcw.crop_plots set planted=planted-720000,ready=ready-720000 where id=74");
 ha=await go(101,57,-99.8);ha=await use(101,'crop_harvest','74',ha);assert.equal(ha.crops.find(c=>c.id===74).planted,null);
 ha=await go(101,57,-100.1);ha=await use(101,'lock_close',ferryGarden,ha);ha=await use(101,'lock_lock',ferryGarden,ha);
 hb=await go(102,57,-100.1);assert(hb.housing.locks[ferryGarden].canUnlock&&!hb.housing.locks[ferryGarden].hasKey);
 hb=await use(102,'lock_unlock',ferryGarden,hb);
 console.log("Ferry housing: two existing cottages registered, eighteen beds, purchase race, shared carried keys, old public latch cannot bypass, rear-door access, crop accounting and inside escape passed");
 await user(101);assert(await rpc("select public.tcw_leave($1) state",[token]));
 await rpc("select public.tcw_enter($1,$2::jsonb) state",[second,jwk]);const reconnect=await rpc("select public.tcw_session_play($1) state",[second]);
 assert(reconnect.housing.locks[pid].owner&&reconnect.housing.locks[pid].hasKey);assert.equal(reconnect.housing.locks[pid].state,'locked');
 await assert.rejects(db.query("select * from tcw.housing_keys"));await assert.rejects(db.query("select * from tcw.housing_locks"));await assert.rejects(db.query("select * from tcw.housing_properties"));
 console.log("Private housing: seven unoccupied houses; prices, physical ownership vs access, locked movement, inside escape, duplicated and lost keys, ring transfer, chest shared contents, lock replacement, reconnect and access policy passed");
 await db.exec("reset role");
 await db.exec("set role anon");await assert.rejects(rpc("select public.tcw_character() state"));
 await assert.rejects(db.query("select public.tcw_play()"));
 console.log("Accounts: verified users, unique names, validated appearance, secure guest claim, preserved IDs and inventory, new spawn gold, single lease, cross-device transfer, private identity and retired guest endpoint passed");
}
await db.close();
}
