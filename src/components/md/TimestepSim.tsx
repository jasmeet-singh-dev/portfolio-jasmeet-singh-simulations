"use client";

import { useEffect, useRef, useState } from "react";

import { BOND_K, BOND_R0, DimerSystem, OMEGA, type Temperatures } from "@/lib/dimers";
import { fitCanvas, whileVisible } from "@/lib/canvas";
import { isLight } from "@/lib/theme";
import { useReducedMotion } from "@/lib/motion";

const MOLECULES = 144;
const BOX = 24;
const T_TARGET = 1;
const TIME_PER_FRAME = 0.04;
const INNER_STEP = 0.004; // bond step of multiple time stepping
const AVERAGE_TIME = 5; // running average of the temperatures

export default function TimestepSim() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [dt, setDt] = useState(0.02);
  const [multi, setMulti] = useState(false);
  const reduce = useReducedMotion();
  const [chosen, setRunning] = useState<boolean | null>(null);
  const running = chosen ?? !reduce;
  const [temps, setTemps] = useState<Temperatures>({ trans: 1, rot: 1, vib: 1 });
  const [blownUp, setBlownUp] = useState(false);
  const [system] = useState(() => {
    const s = new DimerSystem(MOLECULES, BOX);
    s.start(T_TARGET);
    return s;
  });
  const settings = useRef({ dt, multi, running });
  const average = useRef<Temperatures>({ trans: 1, rot: 1, vib: 1 });

  useEffect(() => {
    settings.current = { dt, multi, running };
    average.current = { ...system.temperatures() }; // new setting: start the average again
  }, [dt, multi, running, system]);

  useEffect(() => {
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    let frame = 0;
    return whileVisible(c, () => {
      const { dt, multi, running } = settings.current;
      if (running && !system.blownUp) {
        const inner = multi ? Math.max(1, Math.ceil(dt / INNER_STEP)) : 1;
        const steps = Math.max(1, Math.round(TIME_PER_FRAME / dt));
        const a = Math.min(1, dt / AVERAGE_TIME);
        for (let k = 0; k < steps; k++) {
          system.step(dt, inner, T_TARGET);
          if (system.blownUp) break;
          const t = system.temperatures();
          const avg = average.current;
          avg.trans += a * (t.trans - avg.trans);
          avg.rot += a * (t.rot - avg.rot);
          avg.vib += a * (t.vib - avg.vib);
        }
      }
      draw(c, ctx, system);
      if (++frame % 10 === 0) {
        setTemps({ ...average.current });
        setBlownUp(system.blownUp);
      }
    });
  }, [system]);

  const c = (OMEGA * dt / 2) ** 2;
  const restart = () => {
    system.start(T_TARGET);
    average.current = { ...system.temperatures() };
    setBlownUp(false);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
      <canvas ref={canvas} role="img" aria-label="144 two-atom molecules in a box, coloured by bond stretch" className="w-full rounded-xl border border-line bg-space" style={{ height: "var(--sim-h, 32rem)" }} />
      <div className="flex flex-col gap-3 text-sm">
        <label className="flex flex-col gap-1">
          <span className="text-muted">Time step Δt = {dt.toFixed(3)} (ω·Δt = {(OMEGA * dt).toFixed(2)})</span>
          <input type="range" min={0.002} max={0.03} step={0.001} value={dt} onChange={(e) => setDt(Number(e.target.value))} />
        </label>
        <div className="flex gap-2" role="group" aria-label="Integrator">
          {[false, true].map((m) => (
            <button key={String(m)} aria-pressed={multi === m}
                    className={`rounded-md px-3 py-1.5 ${multi === m ? "bg-accent/15 text-accent" : "bg-panel hover:bg-line"}`}
                    onClick={() => setMulti(m)}>
              {m ? "Multiple time stepping" : "Velocity Verlet"}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button className="rounded-md bg-accent/15 px-3 py-1.5 text-accent hover:bg-accent/25"
                  onClick={() => setRunning(!running)}>{running ? "Pause" : "Run"}</button>
          <button className="rounded-md bg-panel px-3 py-1.5 hover:bg-line" onClick={restart}>Restart</button>
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-muted">Temperature of each motion (average over the last ~{AVERAGE_TIME} time units)</span>
          {(["trans", "rot", "vib"] as const).map((k) => (
            <Bar key={k} label={{ trans: "translation", rot: "rotation", vib: "bond vibration" }[k]} value={temps[k]} />
          ))}
        </div>
        <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-muted">
          <dt>vibration / rotation</dt><dd className="font-mono text-fg">{(temps.vib / temps.rot).toFixed(2)}</dd>
          <dt>Verlet theory, 1 − 2c/3</dt><dd className="font-mono text-fg">{(1 - (2 * c) / 3).toFixed(2)}</dd>
          <dt>bond steps per Δt</dt><dd className="font-mono text-fg">{multi ? Math.max(1, Math.ceil(dt / INNER_STEP)) : 1}</dd>
        </dl>
        {blownUp ? (
          <p className="text-accent">
            The run blew up: at this step the collisions between molecules are too fast to follow, and splitting off the
            bond cannot help. Restart with a smaller Δt.
          </p>
        ) : (
          <p className="text-muted">
            The thermostat holds only the total temperature. With Verlet at large Δt the bond reads cold, so the others
            run hot; multiple time stepping moves the bond in small steps and the three agree again. c = (ω·Δt/2)².
          </p>
        )}
      </div>
    </div>
  );
}

function Bar({ label, value }: { label: string; value: number }) {
  const full = 1.5 * T_TARGET;
  return (
    <div className="flex items-center gap-2">
      <span className="w-28 shrink-0 text-muted">{label}</span>
      <div className="relative h-3 flex-1 rounded bg-panel">
        <div className="h-3 rounded bg-accent/70" style={{ width: `${Math.min(100, (100 * value) / full)}%` }} />
        <div className="absolute top-[-2px] h-4 w-px bg-fg" style={{ left: `${(100 * T_TARGET) / full}%` }} title="target" />
      </div>
      <span className="w-10 text-right font-mono text-fg">{value.toFixed(2)}</span>
    </div>
  );
}

function draw(c: HTMLCanvasElement, ctx: CanvasRenderingContext2D, s: DimerSystem) {
  fitCanvas(c);
  const light = isLight();
  ctx.fillStyle = light ? "#ece6dc" : "#0b0d17";
  ctx.fillRect(0, 0, c.width, c.height);
  const side = Math.min(c.width, c.height);
  const ox = (c.width - side) / 2;
  const oy = (c.height - side) / 2;
  const k = side / BOX;
  ctx.strokeStyle = light ? "rgba(15,23,42,0.18)" : "rgba(255,255,255,0.12)";
  ctx.strokeRect(ox, oy, side, side);
  const spread = Math.sqrt(T_TARGET / BOND_K);
  for (let m = 0; m < s.molecules; m++) {
    const a = 2 * m;
    let dx = s.x[a + 1] - s.x[a];
    let dy = s.y[a + 1] - s.y[a];
    if (dx > BOX / 2) dx -= BOX; else if (dx < -BOX / 2) dx += BOX;
    if (dy > BOX / 2) dy -= BOX; else if (dy < -BOX / 2) dy += BOX;
    // colour by bond stretch: blue compressed, red stretched
    const stretch = Math.max(-1, Math.min(1, (Math.hypot(dx, dy) - BOND_R0) / (2 * spread)));
    ctx.fillStyle = ctx.strokeStyle = `hsl(${210 - 95 * (stretch + 1)}, 80%, ${light ? 45 : 58}%)`;
    const x0 = ox + s.x[a] * k;
    const y0 = oy + (BOX - s.y[a]) * k;
    ctx.lineWidth = 0.25 * k;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + dx * k, y0 - dy * k);
    ctx.stroke();
    for (const [px, py] of [[x0, y0], [x0 + dx * k, y0 - dy * k]]) {
      ctx.beginPath();
      ctx.arc(px, py, 0.42 * k, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
}
