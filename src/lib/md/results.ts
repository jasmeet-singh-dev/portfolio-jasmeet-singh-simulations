// Written by scripts/export_web.py in the md-water repository; never edited by hand.
import results from "@/data/md-results.json";

export type Property = {
  key: string;
  mean: number;
  error: number | null;
  per_seed: number[];
  paper: number | null;
  paper_sd: number | null;
};

type Threads = { threads: number[]; ms_per_step: number[]; serial_fraction: number; load_average: number };

export type Results = {
  seeds: number;
  fit_ps: number[];
  properties: Property[];
  rdf: { r_A: number[]; g_oo: number[]; g_oh: number[] };
  msd: { lag_ps: number[]; msd_A2: number[][] };
  scaling?: { machine: string; series: { name: string; n: number[]; seconds: number[]; slope: number }[] };
  term_costs_ms?: Record<string, number>;
  diffusion_checks?: {
    window_ps: number;
    sd_one_window: number;
    window_mean: number;
    tests: Record<string, { D: number; T: number; z: number }>;
    temperature_split: Record<string, { all: number; "centre of mass": number; "rotation and vibration": number }>;
  };
  rotation?: Record<string, { mean: number; error: number | null; per_seed: number[]; paper: number }>;
  kernel_speedup?: { per_step_ms: { numpy_ms: number; compiled_ms: number } };
  thread_scaling?: Threads;
  thread_scaling_1000?: Threads;
  fine?: { dt_fs: number; properties: Record<string, { mean: number; error: number | null }> };
  timestep?: {
    dt_fs: number[];
    skip_ps: number;
    temperatures: Record<string, Record<"T_trans" | "T_rot" | "T_vib" | "gap", number[]>>;
    properties: Record<string, { mean: number[]; error: number[]; ratio: number }>;
  };
  multiscale?: { methods: string[]; properties: Record<string, { mean: number[]; error: number[] }> };
  coarse?: {
    D_atomistic: number;
    seconds_per_ps_atomistic: number;
    ibi_iterations: number;
    noise_40ps: number;
    fm_share_explained: number;
    models: Record<string, { rms_g_error: number; pressure_bar: number[]; D_cg: number; seconds_per_ps: number }>;
  };
  adress?: {
    runs: Record<string, { zones: Record<"at" | "hy" | "cg", number>; first_shell: number; g_rms_difference: number | null }>;
    profiles: {
      s_nm: number[];
      layout: { centre: number; d_at: number; d_hy: number };
      density: Record<string, number[]>;
    };
  };
};

export const RESULTS = results as Results;

export function property(key: string): Property {
  const r = RESULTS.rotation?.[key];
  if (r) return { key, mean: r.mean, error: r.error, per_seed: r.per_seed, paper: r.paper, paper_sd: null };
  const p = RESULTS.properties.find((q) => q.key === key);
  if (!p) throw new Error(`md-results.json has no "${key}"`);
  return p;
}

/** Digits so that the error has two significant figures (as liquid_analysis.py prints it). */
function digits(error: number | null, fallback = 3): number {
  if (!error) return fallback;
  return Math.max(0, 1 - Math.floor(Math.log10(error)));
}

export function fmt(value: number, error: number | null): string {
  const d = digits(error);
  return error ? `${value.toFixed(d)} ± ${error.toFixed(d)}` : value.toFixed(d);
}
