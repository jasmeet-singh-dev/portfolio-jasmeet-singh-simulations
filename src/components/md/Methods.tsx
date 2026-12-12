import { AdressChart } from "@/components/md/Charts";
import { ADRESS_RUNS } from "@/lib/md/adress";
import { fmt, RESULTS } from "@/lib/md/results";

const TH = "px-4 py-2 font-normal";
const TD = "whitespace-nowrap px-4 py-2 text-right font-mono tabular-nums text-fg";

function Table({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full min-w-[36rem] text-sm">
        <thead className="bg-panel/60 text-left text-xs text-faint">
          <tr>{head.map((h, k) => <th key={k} className={`${TH} ${k ? "text-right" : ""}`}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-line">
              {r.map((c, k) => k ? <td key={k} className={TD}>{c}</td> : <td key={k} className="px-4 py-2 text-fg">{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const MULTI_ROWS: [string, string][] = [
  ["T_rot - T_vib (K)", "Rotation − vibration temperature (K)"],
  ["g_OO first peak height", "Height of the first g_OO peak"],
  ["dH_vap (kcal/mol)", "Heat of vaporisation (kcal/mol)"],
  ["D (1e-5 cm^2/s)", "Self-diffusion, 10⁻⁵ cm²/s"],
  ["tau_1 H-H (ps)", "Rotation time τ₁, H–H (ps)"],
];

function Multiscale() {
  const m = RESULTS.multiscale;
  if (!m) return null;
  const change = (key: string, k: number) => {
    const v = m.properties[key].mean;
    return `${v[k] > v[0] ? "+" : "−"}${Math.abs(100 * (v[k] / v[0] - 1)).toFixed(0)} %`;
  };
  return (
    <section className="flex flex-col gap-4">
      <div className="max-w-3xl">
        <h2 className="text-3xl">Longer steps without the error</h2>
        <p className="mt-3 text-muted">
          The 0.25 fs step is right but costs four times the 1 fs step. Two standard ways back to 1 fs, each run for
          three times 1 ns. Hydrogen mass repartitioning moves mass from the oxygen to the hydrogens, which slows the
          fast vibration; the potential does not see masses, so structure and energies stay. Multiple time stepping
          (RESPA) keeps the true masses and moves only the bonds and angle in 0.25 fs sub-steps, the forces between
          molecules every 1 fs.
        </p>
      </div>
      <Table head={["", ...m.methods]} rows={MULTI_ROWS.map(([key, label]) => [
        label, ...m.properties[key].mean.map((v, k) => fmt(v, m.properties[key].error[k])),
      ])} />
      <p className="max-w-3xl text-muted">
        Both bring every motion back to one temperature and the structure back to the 0.25 fs values. They differ in
        the dynamics: heavier hydrogens change how fast the molecules turn (τ₁ {change("tau_1 H-H (ps)", 2)}) and
        diffuse (D {change("D (1e-5 cm^2/s)", 2)}), while RESPA stays within about 1.5 standard errors. One
        thing is not yet explained: RESPA shortens the mean O–H bond by 0.07 %, far outside its error.
      </p>
    </section>
  );
}

function Coarse() {
  const c = RESULTS.coarse;
  if (!c) return null;
  const ibi = c.models["IBI"];
  return (
    <section className="flex flex-col gap-4">
      <div className="max-w-3xl">
        <h2 className="text-3xl">Coarser water</h2>
        <p className="mt-3 text-muted">
          One bead per molecule and a single pair potential between beads, fitted in two ways. Iterative Boltzmann
          inversion corrects the potential until the beads have the liquid&apos;s structure ({c.ibi_iterations}{" "}
          iterations, down to the noise of the samples). Force matching fits the pair force to the real forces on the
          molecules; it explains {(100 * c.fm_share_explained).toFixed(0)} % of them, also on a run it was not fitted
          to, and misses the second shell of neighbours.
        </p>
      </div>
      <Table head={["", "g(r) error (rms)", "pressure (bar)", "D, 10⁻⁵ cm²/s", "seconds per ps"]} rows={[
        ["all atoms, 0.25 fs", "", "", c.D_atomistic.toFixed(2), c.seconds_per_ps_atomistic.toFixed(1)],
        ...Object.entries(c.models).map(([name, m]) => [
          name, m.rms_g_error.toFixed(3), `${m.pressure_bar[0].toFixed(0)} ± ${m.pressure_bar[1].toFixed(0)}`,
          m.D_cg.toFixed(1), m.seconds_per_ps.toFixed(2),
        ]),
      ]} />
      <p className="max-w-3xl text-muted">
        The beads run {(c.seconds_per_ps_atomistic / ibi.seconds_per_ps).toFixed(0)} times faster, but no pair
        potential gets both the structure and the pressure: the one with the right structure sits at about{" "}
        {Math.round(ibi.pressure_bar[0] / 100) * 100} bar, and correcting the pressure costs structure. They also diffuse{" "}
        {(ibi.D_cg / c.D_atomistic).toFixed(0)} times too fast, because the smooth potential lets them slide past each
        other: time for beads is not real time.
      </p>
    </section>
  );
}

function Adress() {
  const a = RESULTS.adress;
  if (!a) return null;
  const runs = Object.entries(ADRESS_RUNS).filter(([k]) => a.runs[k]);
  const thermo = a.runs.adress_thermo;
  return (
    <section className="flex flex-col gap-4">
      <div className="max-w-3xl">
        <h2 className="text-3xl">Two resolutions at once</h2>
        <p className="mt-3 text-muted">
          Adaptive resolution (AdResS): full molecules in a slab in the middle, beads further out, and a hybrid zone
          where each molecule&apos;s forces are blended from one to the other as it moves through. The blended force has
          no energy, so a thermostat on every atom takes out the heat. Particle-mesh Ewald cannot be blended pair by
          pair, so these runs use a reaction field instead, and their reference is a full-atom run of the same code.
        </p>
      </div>
      <div className="max-w-3xl">
        <AdressChart />
      </div>
      <Table head={["", "slab", "hybrid", "beads", "neighbours in the slab"]} rows={runs.map(([k, r]) => [
        r.name, ...(["at", "hy", "cg"] as const).map((z) => a.runs[k].zones[z].toFixed(3)), a.runs[k].first_shell.toFixed(2),
      ])} />
      <p className="max-w-3xl text-muted">
        Density per zone relative to the mean. With the beads that have the right structure, the slab is overfilled
        and its water compressed: the beads are at thousands of bar and push molecules in. Beads with corrected
        pressure remove most of it; what is left are a dip and a spike where the slab meets the hybrid zone. A
        thermodynamic force in the hybrid zone, found by iteration, flattens those. A first try made the density
        ripple at the spacing of the molecules, because a liquid responds far more strongly at that wavelength;
        smoothing the profile over 0.15 nm fixed it.
        {thermo && ` With the force the slab ends at ${thermo.zones.at.toFixed(3)} of the mean density and
        ${thermo.first_shell.toFixed(2)} neighbours against ${a.runs.atomistic.first_shell.toFixed(2)}: the same as
        with corrected beads alone, so that small excess does not come from the edges, and is not explained yet.`}
      </p>
    </section>
  );
}

export default function Methods() {
  return (
    <>
      <Multiscale />
      <Coarse />
      <Adress />
    </>
  );
}
