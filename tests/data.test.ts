import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { test } from "node:test";

test("every N-body file has the size its manifest entry gives", () => {
  const dir = "public/data/nbody";
  const { runs } = JSON.parse(readFileSync(`${dir}/manifest.json`, "utf8"));
  for (const r of runs) {
    assert.equal(statSync(`${dir}/${r.file}`).size, r.frames * r.bodies * 3 * (r.dtype === "float32" ? 4 : 2), r.file);
  }
});

test("the water files have the size the manifest gives", () => {
  const dir = "public/data/md";
  const info = JSON.parse(readFileSync(`${dir}/manifest.json`, "utf8"));
  const bonds = info.hbond_counts.reduce((a: number, b: number) => a + b, 0);
  assert.equal(statSync(`${dir}/liquid.bin`).size, info.frames * info.atoms * 3 * 2);
  assert.equal(statSync(`${dir}/hbonds.bin`).size, bonds * 2 * 2);
});
