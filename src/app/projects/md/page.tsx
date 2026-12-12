import type { Metadata } from "next";

import Explainer from "@/components/Explainer";
import { MsdChart, RdfChart, ScalingCharts } from "@/components/md/Charts";
import Methods from "@/components/md/Methods";
import ProjectHeader from "@/components/ProjectHeader";
import SimFrame from "@/components/SimFrame";
import { MDSim, TimestepSim, WaterReplay } from "@/components/Sims";
import { fmt, property, RESULTS } from "@/lib/md/results";

export const metadata: Metadata = {
  title: "Molecular dynamics of liquid water",
  description: "Flexible water with particle-mesh Ewald electrostatics, written from scratch and checked against the published SPC/Fw model.",
};

// label, unit, what to say about the comparison (no numbers here: they come from md-results.json)
const ROWS: [string, string, string, string][] = [
  ["T (K)", "Temperature", "K", "thermostat target 298.16 K"],
  ["r_OH (A)", "O–H bond length", "Å", ""],
  ["theta (deg)", "H–O–H angle", "°", ""],
  ["mu (D)", "Dipole moment", "D", ""],
  ["g_OO first peak (A)", "First peak of g_OO", "Å", "the paper gives 2.70–2.76 Å in its figure, not a table value"],
  ["n_c 3.3 A", "Neighbours within 3.3 Å", "", "slightly high; possibly because we run at the paper's mean density and the paper at constant pressure (not yet checked)"],
  ["n_c 5.5 A", "Neighbours within 5.5 Å", "", "as above"],
  ["D (1e-5 cm^2/s)", "Self-diffusion, 10⁻⁵ cm²/s", "", "agrees at 1 fs, the paper's step; at 0.25 fs, where all motions share one temperature, it is lower; see below"],
  ["dH_vap (kcal/mol)", "Heat of vaporisation", "kcal/mol", "approximate: the paper does not say how it treats the intramolecular energy"],
  ["tau_1 H-H (ps)", "Rotation time τ₁, H–H", "ps", "slower than in the paper by more than both errors (the paper's is about 0.1 ps); cause not found. Slower still at 0.25 fs, see below"],
  ["tau_1 dipole (ps)", "Rotation time τ₁, dipole", "ps", ""],
  ["tau_2 H-H (ps)", "Rotation time τ₂, H–H", "ps", ""],
  ["tau_2 dipole (ps)", "Rotation time τ₂, dipole", "ps", "faster than in the paper by more than both errors; cause not found"],
  ["conserved drift (kJ/mol per molecule per ns)", "Energy drift (with thermostat heat)", "kJ/mol per molecule per ns", ""],
];

function ResultsTable() {
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full min-w-[40rem] text-sm">
        <thead className="bg-panel/60 text-left text-xs text-faint">
          <tr>
            <th className="px-4 py-2 font-normal">Property</th>
            <th className="px-4 py-2 text-right font-normal">1 fs</th>
            <th className="px-4 py-2 text-right font-normal">0.25 fs</th>
            <th className="px-4 py-2 text-right font-normal">Paper (sd)</th>
            <th className="px-4 py-2 text-right font-normal">1 fs vs paper</th>
            <th className="px-4 py-2 font-normal">Note</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map(([key, label, unit, note]) => {
            const p = property(key);
            const f = RESULTS.fine?.properties[key];
            const diff = p.paper !== null && key !== "T (K)" ? (100 * (p.mean - p.paper)) / p.paper : null;
            return (
              <tr key={key} className="border-t border-line align-top">
                <td className="px-4 py-2 text-fg">{label}{unit && !label.includes(unit) && <span className="text-faint"> ({unit})</span>}</td>
                <td className="whitespace-nowrap px-4 py-2 text-right font-mono tabular-nums text-fg">{fmt(p.mean, p.error)}</td>
                <td className="whitespace-nowrap px-4 py-2 text-right font-mono tabular-nums text-fg">{f ? fmt(f.mean, f.error) : "–"}</td>
                <td className="whitespace-nowrap px-4 py-2 text-right font-mono tabular-nums text-fg-2">
                  {p.paper === null ? "–" : `${p.paper}${p.paper_sd !== null ? ` (${p.paper_sd})` : ""}`}
                </td>
                <td className="whitespace-nowrap px-4 py-2 text-right font-mono tabular-nums text-fg-2">
                  {diff === null ? "" : `${diff >= 0 ? "+" : "−"}${Math.abs(diff).toFixed(Math.abs(diff) < 1 ? 2 : 1)} %`}
                </td>
                <td className="px-4 py-2 text-muted">{note}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const built: [string, React.ReactNode][] = [
  ["Model", "Flexible SPC/Fw water (Wu, Tepper & Voth 2006): harmonic O–H bonds and H–O–H angle, Lennard-Jones between oxygens, point charges on every atom. Every force is checked against numerical derivatives of the energy."],
  ["Long-range electrostatics", "The Coulomb sum over a periodic lattice only converges conditionally, so it cannot be cut off. Ewald summation (checked on the Madelung constant of NaCl to 10⁻¹²) and particle-mesh Ewald with B-splines and FFTs, which reaches Ewald's accuracy at N log N cost."],
  ["Dynamics", "Velocity Verlet with a Bussi stochastic thermostat (checked: the kinetic energy has the canonical distribution), SHAKE/RATTLE constraints, Verlet and cell neighbour lists, resumable runs written atomically."],
  ["Performance and tests", "The hot loops (real-space Coulomb, Lennard-Jones, PME spreading and gathering) compiled with Numba; the NumPy versions are kept and the tests compare both. Over a hundred tests, one set for each stage."],
];

const STEP_ROWS: [string, string][] = [
  ["T_rot - T_vib (K)", "Rotation − vibration temperature (K)"],
  ["D (1e-5 cm^2/s)", "Self-diffusion, 10⁻⁵ cm²/s"],
  ["tau_1 H-H (ps)", "Rotation time τ₁, H–H (ps)"],
  ["tau_2 dipole (ps)", "Rotation time τ₂, dipole (ps)"],
  ["g_OO first peak height", "Height of the first g_OO peak"],
  ["dH_vap (kcal/mol)", "Heat of vaporisation (kcal/mol)"],
];

function TimestepTable() {
  const t = RESULTS.timestep!;
  return (
    <div className="mt-4 overflow-x-auto rounded-xl border border-line">
      <table className="w-full min-w-[36rem] text-sm">
        <thead className="bg-panel/60 text-left text-xs text-faint">
          <tr>
            <th className="px-4 py-2 font-normal">Time step</th>
            {t.dt_fs.map((dt) => <th key={dt} className="px-4 py-2 text-right font-normal">{dt} fs</th>)}
            <th className="px-4 py-2 text-right font-normal">ratio</th>
          </tr>
        </thead>
        <tbody>
          {STEP_ROWS.map(([key, label]) => {
            const p = t.properties[key];
            if (!p) return null;
            return (
              <tr key={key} className="border-t border-line">
                <td className="px-4 py-2 text-fg">{label}</td>
                {p.mean.map((m, k) => (
                  <td key={k} className="whitespace-nowrap px-4 py-2 text-right font-mono tabular-nums text-fg">{fmt(m, p.error[k])}</td>
                ))}
                <td className="px-4 py-2 text-right font-mono tabular-nums text-fg-2">{p.ratio.toFixed(2)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function ThreadNote() {
  const runs = [RESULTS.thread_scaling, RESULTS.thread_scaling_1000].filter((r) => r !== undefined);
  if (!runs.length) return null;
  const best = (r: (typeof runs)[number]) => Math.min(...r.ms_per_step);
  return (
    <p className="max-w-3xl text-muted">
      On several threads:{" "}
      {runs.map((r, k) => (
        <span key={k}>
          {k > 0 && "; "}
          {r === RESULTS.thread_scaling ? 216 : 1000} molecules go from {r.ms_per_step[0].toFixed(1)} to{" "}
          {best(r).toFixed(1)} ms per step, {(r.ms_per_step[0] / best(r)).toFixed(1)}× (serial fraction{" "}
          {r.serial_fraction.toFixed(2)})
        </span>
      ))}
      . The FFTs, bonds, angles and the integrator run on one thread, so by Amdahl&apos;s law no number of threads
      can give more than about five times.
    </p>
  );
}

function DiffusionStory() {
  const d = property("D (1e-5 cm^2/s)");
  const c = RESULTS.diffusion_checks;
  if (!c) return null;
  const t = RESULTS.timestep;
  const f = RESULTS.fine?.properties["D (1e-5 cm^2/s)"];
  return (
    <div className="grid max-w-3xl grid-cols-1 gap-4">
      <div>
        <h3 className="font-medium">Diffusion: a gap that was statistics</h3>
        <p className="mt-2 text-muted">
          After 250 ps per run, D was 5 % below the paper. Every cause that could be a bug was tested first (analysis,
          momentum conservation, PME accuracy, neighbour list, box size) and ruled out. Extended to 1 ns, D
          = {d.mean.toFixed(2)} ± {d.error?.toFixed(2)} against {d.paper}: within one standard error. Windows of
          {" "}{c.window_ps} ps scatter by ±{c.sd_one_window.toFixed(2)}, so the short runs were simply too short.
        </p>
      </div>
      <div>
        <h3 className="font-medium">The time step heats the molecules</h3>
        <p className="mt-2 text-muted">
          A shorter step gave a lower D, far outside that scatter. So three runs of 1 ns each were made at 1, 0.5 and
          0.25 fs, and the kinetic energy was split by kind of motion: translation of the molecules, their rotation, and
          the vibration inside them. Velocity Verlet under-reports the kinetic energy of the fast O–H stretch by a
          factor 1 − (ωΔt/2)², 11 % at 1 fs (checked exactly on a single oscillator); the thermostat holds the total
          at 298 K, so it hands the difference to the other motions. Warmer molecules diffuse and turn faster.
        </p>
        {t && <TimestepTable />}
        {t && f && (
          <p className="mt-3 text-muted">
            At 0.25 fs every motion is at the same temperature, so D = {f.mean.toFixed(2)} ± {f.error?.toFixed(2)} is the
            model&apos;s diffusion at a true 298 K: {Math.abs(100 * (f.mean / (d.paper ?? 1) - 1)).toFixed(0)} % below the
            paper. The changes do not shrink fourfold when the step is halved (the &quot;ratio&quot; column; 0.25 would
            mean the error goes as Δt²), so the numbers are not extrapolated to zero step.
          </p>
        )}
        <p className="mt-2 text-muted">
          The paper also used 1 fs, but with a leapfrog integrator whose half-step velocities have no such bias, and
          it does not say which velocities its thermostat used. So the 1 fs agreement may be like with like, or a
          coincidence; it cannot be decided from the paper.
        </p>
      </div>
    </div>
  );
}

export default function MDPage() {
  const costs = RESULTS.term_costs_ms ?? {};
  const call = Object.entries(costs).filter(([k]) => !k.includes("build")).reduce((s, [, v]) => s + v, 0);
  const real = costs["Coulomb real space, atom list"] ?? 0;
  const pme = costs["Coulomb reciprocal (PME)"] ?? 0;
  const production = property("production (ps)").mean;

  return (
    <div className="flex flex-col gap-16 pt-6">
      <ProjectHeader slug="md"
        lead="Molecular dynamics of liquid water, written from scratch: flexible molecules, long-range electrostatics with particle-mesh Ewald, and a thermostat. The liquid's structure and motion are then compared, property by property, with the published model." />

      <section className="flex flex-col gap-3">
        <h2 className="text-3xl">The liquid</h2>
        <p className="max-w-3xl text-muted">
          A stretch of one production run, computed in Python and replayed here. Each molecule is drawn whole even
          where it crosses the edge of the periodic box. Hydrogen bonds keep breaking and
          forming while the network as a whole stays.
        </p>
        <SimFrame title="Liquid water">
          <WaterReplay />
        </SimFrame>
      </section>

      <section className="flex flex-col gap-5">
        <div className="max-w-3xl">
          <h2 className="text-3xl">Results against the published model</h2>
          <p className="mt-3 text-muted">
            {RESULTS.seeds} independent runs of {production.toFixed(0)} ps each at the paper&apos;s 1 fs step, and three more
            at 0.25 fs, the smallest step tested; compared with Table II of Wu, Tepper and Voth,
            J. Chem. Phys. 124, 024503 (2006). Errors are standard errors from the spread of the runs; the
            paper&apos;s brackets are standard deviations. The paper is the check, not the target: nothing was tuned
            to match it. This is the first version of the results.
          </p>
        </div>
        <ResultsTable />
        <div className="grid gap-8 md:grid-cols-2">
          <div>
            <h3 className="mb-1 font-medium">Structure: radial distribution functions</h3>
            <RdfChart />
            <p className="mt-2 text-sm text-muted">
              The O–O peak at {property("g_OO first peak (A)").mean.toFixed(2)} Å is the first shell of neighbours;
              the O–H peak below 2 Å is the hydrogen bond.
            </p>
          </div>
          <div>
            <h3 className="mb-1 font-medium">Motion: mean squared displacement</h3>
            <MsdChart />
            <p className="mt-2 text-sm text-muted">
              Thin lines: the single runs. D is the slope over 6, fitted from {RESULTS.fit_ps[0]} to {RESULTS.fit_ps[1]} ps.
            </p>
          </div>
        </div>
        <DiffusionStory />
      </section>

      <section className="flex flex-col gap-5">
        <div className="max-w-3xl">
          <h2 className="text-3xl">Where the time goes</h2>
          <p className="mt-3 text-muted">
            One force call for 216 molecules takes {call.toFixed(1)} ms of CPU time; {(100 * real / call).toFixed(0)} %
            of it is the real-space Coulomb sum and {(100 * pme / call).toFixed(0)} % the reciprocal part (PME). Bonds,
            angles and Lennard-Jones together are under {Math.ceil((100 * (call - real - pme)) / call)} %.
            Below, how each method grows with the number of molecules: fitted slopes on log-log axes, against 2 for
            all pairs, 1.5 for Ewald with balanced α and 1 (times log N) for PME.
          </p>
        </div>
        <ScalingCharts />
        <ThreadNote />
        <p className="max-w-3xl text-sm text-faint">
          Compiled loops on one thread, on an idle machine; the balanced-α Ewald slope rests on three points. PME
          grows more slowly than N here because a fixed cost per call is still a large share at small sizes.
        </p>
      </section>

      <Methods />

      <section>
        <h2 className="text-3xl">What is inside</h2>
        <dl className="mt-5 grid gap-5 sm:grid-cols-2">
          {built.map(([title, text]) => (
            <div key={title} className="lift rounded-xl border border-line bg-surface/40 p-5 hover:border-accent/40">
              <dt className="font-medium">{title}</dt>
              <dd className="mt-2 text-sm text-muted">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-3xl">Try it yourself</h2>
        <p className="max-w-3xl text-muted">
          The same method in its simplest form, running live: 400 Lennard-Jones particles in 2D. Melting and
          evaporation are not put in; they come out of the forces and the temperature.
        </p>
        <SimFrame title="Molecular dynamics">
          <MDSim />
        </SimFrame>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-3xl">Try it yourself: the time step</h2>
        <p className="max-w-3xl text-muted">
          The water runs found that a 1 fs step lets the O–H vibration read colder than the rest. The same effect in
          2D: molecules of two atoms on a stiff bond. Raise the time step and watch the bond&apos;s temperature fall
          below the others; then switch to multiple time stepping, which moves the bond in small steps and the rest
          in large ones.
        </p>
        <SimFrame title="Time step and multiple time stepping">
          <TimestepSim />
        </SimFrame>
      </section>

      <Explainer blocks={[
        {
          title: "How the demo works",
          body: (
            <>
              <p>Lennard-Jones potential U(r) = 4ε[(σ/r)¹² − (σ/r)⁶], cut off at 2.5σ, velocity Verlet, a periodic
                box with the minimum-image convention and a cell list, so the cost grows like N.</p>
              <p>A Berendsen thermostat relaxes the temperature to the target; it gives the right mean but not the
                right fluctuations, which is why the water runs use the Bussi thermostat instead.</p>
            </>
          ),
        },
        {
          title: "Why water is harder",
          body: (
            <>
              <p>Charges: the Coulomb force falls off too slowly to cut off, hence Ewald and PME, which take most
                of the time.</p>
              <p>Fast vibrations: the O–H stretch has a period of about 9 fs. At a 1 fs step velocity Verlet lets it
                read about 15 K colder than the rotation; only at 0.25 fs do all motions share one temperature.
                Constraining the bonds (SHAKE/RATTLE) removes the stretch altogether.</p>
            </>
          ),
        },
        {
          title: "How it was checked",
          body: (
            <>
              <p>Each stage against something known: exact derivatives, the Madelung constant, normal-mode
                frequencies, NIST reference data for the Lennard-Jones fluid, and finally the published water model.</p>
              <p>Every number on this page is written by a script from saved runs.</p>
            </>
          ),
        },
      ]} />
    </div>
  );
}
