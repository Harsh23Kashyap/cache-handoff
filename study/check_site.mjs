import fs from "node:fs";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import { verify } from "../website/engine.mjs";
const index = JSON.parse(fs.readFileSync("website/index.json"));
let events = 0;
for (const c of index.cases) {
  const body = fs.readFileSync(`website/${c.file}`);
  assert.equal(
    crypto.createHash("sha256").update(body).digest("hex"),
    c.sha256,
  );
  const d = JSON.parse(body);
  verify(d);
  for (const arm of ["retain", "reset", "lru"]) {
    const lines = fs
      .readFileSync(`results/first/${d.case.arms[arm].file}`, "utf8")
      .trim()
      .split("\n");
    const header = lines.shift().split(",");
    const actual = lines.map((line) => {
      const row = line.split(",").map(Number);
      return d.columns.map((k) => row[header.indexOf(k)]);
    });
    assert.deepEqual(d.arms[arm].events, actual);
    events += actual.length;
  }
}
console.log(
  JSON.stringify({
    cases: index.cases.length,
    native_event_projections: events,
    passed: true,
  }),
);
