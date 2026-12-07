import assert from "node:assert/strict";
import { test } from "node:test";
import { localOptions, parseTemperatureSetting, runLocation } from "../src/runs.ts";

test("parseTemperatureSetting: unset, empty or 0 is the headline setting", () => {
  assert.equal(parseTemperatureSetting(undefined), "0");
  assert.equal(parseTemperatureSetting(""), "0");
  assert.equal(parseTemperatureSetting("0"), "0");
  assert.equal(parseTemperatureSetting("default"), "default");
});

test("parseTemperatureSetting: any other value is refused, not guessed", () => {
  for (const v of ["1", "0.7", "Default", "auto", "0.0"]) assert.throws(() => parseTemperatureSetting(v), /LOCAL_TEMPERATURE/, v);
});

test("localOptions: temperature 0 is sent explicitly, default sends no temperature", () => {
  assert.deepEqual(localOptions("0", 16_384), { num_ctx: 16_384, temperature: 0, seed: 7 });
  const d = localOptions("default", 16_384);
  assert.deepEqual(d, { num_ctx: 16_384, seed: 7 });
  assert.equal("temperature" in d, false);
});

test("runLocation: headline runs keep their existing folders and README blocks", () => {
  assert.deepEqual(
    [runLocation("answer", "0").dir, runLocation("answer", "0").start, runLocation("answer", "0").end],
    ["results", "<!-- results:start -->", "<!-- results:end -->"],
  );
  assert.deepEqual(
    [runLocation("evidence", "0").dir, runLocation("evidence", "0").start, runLocation("evidence", "0").end],
    ["results/evidence", "<!-- evidence:start -->", "<!-- evidence:end -->"],
  );
  assert.equal(runLocation("answer", "0").onlyProviders, null);
});

test("runLocation: default temperature runs never share a folder or README block with the headline runs", () => {
  const all = (["answer", "evidence"] as const).flatMap((k) => (["0", "default"] as const).map((s) => runLocation(k, s)));
  const dirs = all.map((l) => l.dir);
  const markers = all.flatMap((l) => [l.start, l.end]);
  assert.equal(new Set(dirs).size, 4);
  assert.equal(new Set(markers).size, 8);
  // No marker may contain another, or the README splice could hit the wrong block.
  for (const a of markers) for (const b of markers) if (a !== b) assert.equal(a.includes(b), false, `${a} contains ${b}`);
  for (const k of ["answer", "evidence"] as const) {
    const loc = runLocation(k, "default");
    assert.match(loc.dir, /^results\/default-temperature/);
    assert.match(loc.title, /default temperature/);
    assert.deepEqual(loc.onlyProviders, ["local"]);
  }
});
