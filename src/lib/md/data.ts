import { fetchBytes, fetchJson } from "@/lib/fetch";
import { BASE_PATH } from "@/lib/site";

// Trajectory written by scripts/export_web.py in the md-water repository.
export type Liquid = {
  run: string;
  atoms: number;
  molecules: number;
  frames: number;
  box_nm: number;
  scale: number;
  t0_ps: number;
  dt_ps: number;
  temperature_target: number;
  density_g_cm3: number;
  /** hydrogen bonds in each frame; their (H, acceptor O) pairs follow each other in hbonds.bin */
  hbond_counts: number[];
  temperature: number[];
};

export type Trajectory = Liquid & {
  /** positions in nm, (frame, atom, xyz) flattened; atoms O, H, H per molecule, molecules whole */
  positions: Float32Array;
  /** start of each frame's pairs in hbonds */
  hbondStart: Int32Array;
  hbonds: Uint16Array;
};

const BASE = `${BASE_PATH}/data/md`;

export async function loadLiquid(): Promise<Trajectory> {
  const info = await fetchJson<Liquid>(`${BASE}/manifest.json`);
  const bonds = info.hbond_counts.reduce((a, b) => a + b, 0);
  const [pos, hb] = await Promise.all([
    fetchBytes(`${BASE}/liquid.bin`, info.frames * info.atoms * 3 * 2),
    fetchBytes(`${BASE}/hbonds.bin`, bonds * 2 * 2),
  ]);
  // little endian, x / box * scale
  const raw = new Int16Array(pos);
  const positions = new Float32Array(raw.length);
  const unit = info.box_nm / info.scale;
  for (let i = 0; i < raw.length; i++) positions[i] = raw[i] * unit;
  const hbondStart = new Int32Array(info.frames + 1);
  info.hbond_counts.forEach((n, f) => { hbondStart[f + 1] = hbondStart[f] + 2 * n; });
  return { ...info, positions, hbondStart, hbonds: new Uint16Array(hb) };
}
