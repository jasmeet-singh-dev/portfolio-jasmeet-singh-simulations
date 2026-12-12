/**
 * 2D liquid of dimers: two atoms (mass 1) on a stiff harmonic bond, Lennard-Jones between atoms of different
 * molecules (sigma = epsilon = 1, cut at 2.5 and shifted). Units sigma = epsilon = m = k_B = 1.
 * The bond is the fast motion: omega = sqrt(2 k / m) = 40, period 0.157, against about 1 for the liquid.
 * Stiffer bonds (omega >= 60) hardly trade energy with the liquid, so their temperature would stay at its
 * random start; the Lennard-Jones collisions limit any step to about 0.025.
 *
 * step() is reversible RESPA (multiple time stepping): half kick with the Lennard-Jones force, nInner velocity
 * Verlet steps of dt / nInner with the bond force, half kick with the new Lennard-Jones force. nInner = 1 is
 * plain velocity Verlet. A Berendsen thermostat holds the total kinetic temperature, as in the water runs'
 * Bussi thermostat it sees only the total.
 */
const RC = 2.5;
const RC2 = RC * RC;
export const BOND_K = 800;
export const BOND_R0 = 1.0;
export const OMEGA = Math.sqrt(2 * BOND_K);

export type Temperatures = { trans: number; rot: number; vib: number };

export class DimerSystem {
  x: Float64Array;
  y: Float64Array;
  vx: Float64Array;
  vy: Float64Array;
  private sx: Float64Array; // slow (Lennard-Jones) force
  private sy: Float64Array;
  private bx: Float64Array; // fast (bond) force
  private by: Float64Array;
  private cells: Int32Array;
  private next: Int32Array;
  private nc: number;
  n: number;
  blownUp = false;

  constructor(public molecules: number, public box: number) {
    const n = (this.n = 2 * molecules);
    this.x = new Float64Array(n);
    this.y = new Float64Array(n);
    this.vx = new Float64Array(n);
    this.vy = new Float64Array(n);
    this.sx = new Float64Array(n);
    this.sy = new Float64Array(n);
    this.bx = new Float64Array(n);
    this.by = new Float64Array(n);
    if (box < 3 * RC) throw new Error(`box ${box} is smaller than 3 r_c`);
    this.nc = Math.floor(box / RC);
    this.cells = new Int32Array(this.nc * this.nc);
    this.next = new Int32Array(n);
  }

  /** Molecules on a square grid with random orientations, thermal bond lengths and velocities. */
  start(T: number) {
    const side = Math.ceil(Math.sqrt(this.molecules));
    const a = this.box / side;
    for (let m = 0; m < this.molecules; m++) {
      const cx = (m % side + 0.5) * a;
      const cy = (Math.floor(m / side) + 0.5) * a;
      const phi = Math.random() * Math.PI;
      // bond length from its Boltzmann distribution: a stiff bond barely trades energy with the liquid, so a
      // bond started at rest length would keep reading half the temperature for a very long time
      const r = BOND_R0 + gaussian() * Math.sqrt(T / BOND_K);
      const dx = 0.5 * r * Math.cos(phi);
      const dy = 0.5 * r * Math.sin(phi);
      this.x[2 * m] = cx - dx;
      this.y[2 * m] = cy - dy;
      this.x[2 * m + 1] = cx + dx;
      this.y[2 * m + 1] = cy + dy;
    }
    let px = 0, py = 0;
    for (let k = 0; k < this.n; k++) {
      this.vx[k] = gaussian() * Math.sqrt(T);
      this.vy[k] = gaussian() * Math.sqrt(T);
      px += this.vx[k];
      py += this.vy[k];
    }
    for (let k = 0; k < this.n; k++) {
      this.vx[k] -= px / this.n;
      this.vy[k] -= py / this.n;
    }
    this.blownUp = false;
    this.bondForces();
    this.ljForces();
  }

  private wrapDelta(d: number) {
    const h = this.box / 2;
    return d > h ? d - this.box : d < -h ? d + this.box : d;
  }

  private bondForces() {
    const { x, y, bx, by } = this;
    for (let m = 0; m < this.molecules; m++) {
      const a = 2 * m, b = a + 1;
      const dx = this.wrapDelta(x[b] - x[a]);
      const dy = this.wrapDelta(y[b] - y[a]);
      const r = Math.hypot(dx, dy);
      const f = -BOND_K * (r - BOND_R0) / r; // force on b along (dx, dy)
      bx[b] = f * dx;
      by[b] = f * dy;
      bx[a] = -f * dx;
      by[a] = -f * dy;
    }
  }

  private ljForces() {
    const { n, box, nc, cells, next, x, y, sx, sy } = this;
    cells.fill(-1);
    for (let k = 0; k < n; k++) {
      const cx = Math.min(nc - 1, Math.floor((x[k] / box) * nc));
      const cy = Math.min(nc - 1, Math.floor((y[k] / box) * nc));
      const c = cy * nc + cx;
      next[k] = cells[c];
      cells[c] = k;
    }
    sx.fill(0);
    sy.fill(0);
    for (let cy = 0; cy < nc; cy++) {
      for (let cx = 0; cx < nc; cx++) {
        for (let i = cells[cy * nc + cx]; i >= 0; i = next[i]) {
          for (const [ox, oy] of NEIGHBOURS) {
            const c = ((cy + oy + nc) % nc) * nc + ((cx + ox + nc) % nc);
            for (let j = ox === 0 && oy === 0 ? next[i] : cells[c]; j >= 0; j = next[j]) {
              if (i >> 1 === j >> 1) continue; // same molecule: only the bond acts
              const dx = this.wrapDelta(x[j] - x[i]);
              const dy = this.wrapDelta(y[j] - y[i]);
              const r2 = dx * dx + dy * dy;
              if (r2 >= RC2) continue;
              const ir2 = 1 / r2;
              const ir6 = ir2 * ir2 * ir2;
              const f = 24 * ir6 * (2 * ir6 - 1) * ir2;
              sx[i] -= f * dx;
              sy[i] -= f * dy;
              sx[j] += f * dx;
              sy[j] += f * dy;
            }
          }
        }
      }
    }
  }

  /** One outer step dt: RESPA with nInner bond steps (nInner = 1: velocity Verlet), then the thermostat. */
  step(dt: number, nInner: number, targetT: number, tau = 0.5) {
    if (this.blownUp) return;
    const { n, box, x, y, vx, vy, sx, sy, bx, by } = this;
    const h = dt / nInner;
    for (let k = 0; k < n; k++) {
      vx[k] += 0.5 * dt * sx[k];
      vy[k] += 0.5 * dt * sy[k];
    }
    for (let s = 0; s < nInner; s++) {
      for (let k = 0; k < n; k++) {
        vx[k] += 0.5 * h * bx[k];
        vy[k] += 0.5 * h * by[k];
        x[k] = (((x[k] + h * vx[k]) % box) + box) % box;
        y[k] = (((y[k] + h * vy[k]) % box) + box) % box;
      }
      this.bondForces();
      for (let k = 0; k < n; k++) {
        vx[k] += 0.5 * h * bx[k];
        vy[k] += 0.5 * h * by[k];
      }
    }
    this.ljForces();
    for (let k = 0; k < n; k++) {
      vx[k] += 0.5 * dt * sx[k];
      vy[k] += 0.5 * dt * sy[k];
    }
    const t = this.temperatures();
    const total = (2 * t.trans + t.rot + t.vib) / 4;
    if (!Number.isFinite(total) || total > 100 * targetT + 100) {
      this.blownUp = true;
      return;
    }
    const lambda = Math.sqrt(1 + (dt / tau) * (targetT / Math.max(total, 1e-12) - 1));
    for (let k = 0; k < n; k++) {
      vx[k] *= lambda;
      vy[k] *= lambda;
    }
  }

  /** Kinetic temperature of molecular translation (2 dof), rotation (1) and bond vibration (1). */
  temperatures(): Temperatures {
    const { x, y, vx, vy } = this;
    let kt = 0, kr = 0, kv = 0;
    for (let m = 0; m < this.molecules; m++) {
      const a = 2 * m, b = a + 1;
      const Vx = 0.5 * (vx[a] + vx[b]);
      const Vy = 0.5 * (vy[a] + vy[b]);
      kt += Vx * Vx + Vy * Vy; // (m_a + m_b) / 2 |V|^2 with unit masses
      const dx = this.wrapDelta(x[b] - x[a]);
      const dy = this.wrapDelta(y[b] - y[a]);
      const r = Math.hypot(dx, dy);
      const ux = vx[b] - vx[a];
      const uy = vy[b] - vy[a];
      const along = (ux * dx + uy * dy) / r;
      const across = (uy * dx - ux * dy) / r;
      kv += 0.25 * along * along; // reduced mass 1/2: K = (1/2)(1/2) u^2
      kr += 0.25 * across * across;
    }
    const m = this.molecules;
    return { trans: kt / m, rot: (2 * kr) / m, vib: (2 * kv) / m };
  }
}

function gaussian() {
  let u = 0;
  while (u === 0) u = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
}

const NEIGHBOURS: [number, number][] = [[0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
