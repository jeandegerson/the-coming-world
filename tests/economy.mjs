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
  readFileSync(new URL("../db/geography.sql", import.meta.url), "utf8"),
);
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
async function act(id, op = "read", target = "", rev = 0, x = 24, z = 32) {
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
await db.exec(
  "reset role;update tcw.players set stamp=0 where uid='00000000-0000-4000-8000-000000000001'",
);
await act(1, "save", "", 0, 398, -205);
assert.equal((await act(1)).x, 398);
await assert.rejects(act(1, "save", "", 0, 521, -205), /Invalid position/);
await db.exec("reset role");
await db.exec(
  readFileSync(new URL("../db/editor.sql", import.meta.url), "utf8"),
);
await db.exec("set role anon");
const draft = async (key, expected = null, plan = null) =>
  (
    await db.query("select public.tcw_draft($1,$2,$3) as d", [
      key.repeat(64),
      expected,
      plan && JSON.stringify(plan),
    ])
  ).rows[0].d;
const map = { objects: [], strokes: [], light: 1.2 };
assert.equal((await draft("a", 0, map)).revision, 1);
assert.deepEqual((await draft("a")).plan, map);
assert.equal((await draft("b")).plan, null);
await assert.rejects(draft("a", 0, map), /Newer draft/);
assert.equal((await draft("a", 1, map)).revision, 2);
await assert.rejects(draft("a", 1, map), /Newer draft/);
await assert.rejects(db.query("select * from tcw.drafts"));
console.log("isolated editor drafts and concurrent save checks passed");
await db.close();
