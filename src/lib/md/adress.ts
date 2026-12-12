/** The AdResS runs of md-water's adress_analysis.py, in the order shown, with their names and colours. */
export const ADRESS_RUNS: Record<string, { name: string; color: string }> = {
  atomistic: { name: "full atomistic", color: "var(--fg)" },
  adress: { name: "AdResS", color: "var(--series-2)" },
  adress_pressure: { name: "AdResS, pressure-corrected beads", color: "var(--series-1)" },
  adress_thermo: { name: "AdResS + thermodynamic force", color: "var(--series-3)" },
};
