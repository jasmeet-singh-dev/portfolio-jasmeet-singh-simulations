import assert from "node:assert/strict";
import { test } from "node:test";

import { PRESETS, System } from "../src/lib/nbody/sandbox";

function build(preset: string) {
  const s = new System();
  PRESETS[preset].build(s);
  s.centre();
  s.resetError();
  return s;
}

test("a planet added exactly in the origin gets a finite velocity", () => {
  const s = build("planets");
  assert.deepEqual(s.circularVelocity(0, 0), [0, 0]);
  const [vx, vy] = s.circularVelocity(1, 0);
  assert.ok(vx === 0 || Object.is(vx, -0));
  assert.ok(Math.abs(vy - Math.sqrt(1.004)) < 1e-12);
});

test("after adding a planet the error of each run starts at zero", () => {
  const a = build("eccentric");
  const b = build("eccentric");
  for (let k = 0; k < 5000; k++) {
    a.step(0.002, "velocity-verlet");
    b.step(0.002, "explicit-euler");
  }
  assert.ok(b.energyError() > 0.01);
  for (const s of [a, b]) {
    s.add(0.5, 0.5, 0, 1, 1e-3);
    s.resetError();
    assert.equal(s.energyError(), 0);
  }
});

test("Verlet keeps the energy error of the eccentric orbit below 0.2 %, explicit Euler does not", () => {
  const largest = (method: "velocity-verlet" | "explicit-euler") => {
    const s = build("eccentric");
    let e = 0;
    for (let k = 0; k < 20000; k++) {
      s.step(0.002, method);
      e = Math.max(e, s.energyError());
    }
    return e;
  };
  assert.ok(largest("velocity-verlet") < 2e-3);
  assert.ok(largest("explicit-euler") > 0.1);
});
