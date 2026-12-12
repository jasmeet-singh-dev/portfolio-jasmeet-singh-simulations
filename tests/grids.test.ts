import assert from "node:assert/strict";
import { test } from "node:test";

import { Fluid } from "../src/lib/fluid";
import { GrayScott, PATTERNS } from "../src/lib/turing";

/** largest v after 3000 steps from one spot of the given strength */
function spot(pattern: string, strength: number) {
  const s = new GrayScott(48, 48);
  s.u.fill(1);
  s.v.fill(0);
  for (let y = 18; y < 30; y++) for (let x = 18; x < 30; x++) s.v[y * 48 + x] = strength;
  const { F, k } = PATTERNS[pattern];
  for (let n = 0; n < 3000; n++) s.step(F, k);
  return Math.max(...s.v);
}

test("a weak spot of v dies out, a strong one grows into a pattern", () => {
  for (const pattern of Object.keys(PATTERNS)) {
    assert.ok(spot(pattern, 0.01) < 1e-6, pattern);
    assert.ok(spot(pattern, 0.5) > 0.1, pattern);
  }
});

test("the projection leaves a nearly divergence-free velocity", () => {
  const f = new Fluid(48);
  for (let k = 0; k < 50; k++) {
    f.stir(24, 8, 0.02, 0.1, 0.3);
    f.step(0.02, { buoyancy: 0, kappa: 2e-4, dyeFade: 0.999 });
  }
  assert.ok(f.relativeDivergence() < 0.05, String(f.relativeDivergence()));
});
