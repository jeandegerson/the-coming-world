import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
const html = readFileSync("index.html", "utf8");
assert.match(readFileSync("version.txt", "utf8").trim(), /^\d+\.\d+$/);
assert.equal(
  JSON.parse(readFileSync("world.webmanifest", "utf8")).orientation,
  "any",
);
assert.ok(!existsSync(".nojekyll"));
assert.match(
  readFileSync("release.txt", "utf8"),
  /site\.github\.build_revision/,
);
const files = JSON.parse(
  html.match(/const assets\s*=\s*(\[[^\]]+\])/)[1].replace(/,\s*\]/, "]"),
);
assert(files.includes("main"));
for (let name of files) {
  execFileSync(process.execPath, ["--check", name + ".js"]);
  const source = readFileSync(name + ".js", "utf8");
  for (let [, dep] of source.matchAll(/from\s*["']\.\/(.*?)\.js["']/g))
    assert(files.includes(dep), dep + " missing from release map");
}
console.log("release map covers all game imports");
