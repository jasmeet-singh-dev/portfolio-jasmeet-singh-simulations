const TIMEOUT = 60_000;  // ms, for the whole download (the largest file has 5 MB)

async function get<T>(url: string, read: (res: Response) => Promise<T>): Promise<T> {
  const file = url.slice(url.lastIndexOf("/") + 1);
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT) });
    if (!res.ok) throw new Error(`${file}: ${res.status}`);
    return await read(res);
  } catch (e) {
    if (e instanceof Error && e.name === "TimeoutError") throw new Error(`${file}: no answer after ${TIMEOUT / 1000} s`);
    throw e;
  }
}

export function fetchJson<T>(url: string): Promise<T> {
  return get(url, (res) => res.json());
}

/** A binary file that must have exactly this many bytes: a cut-off download would otherwise play with missing frames. */
export async function fetchBytes(url: string, bytes: number): Promise<ArrayBuffer> {
  const buffer = await get(url, (res) => res.arrayBuffer());
  if (buffer.byteLength !== bytes) {
    throw new Error(`${url.slice(url.lastIndexOf("/") + 1)}: ${buffer.byteLength} of ${bytes} bytes`);
  }
  return buffer;
}
