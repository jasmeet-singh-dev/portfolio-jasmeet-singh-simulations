import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";

import { fetchBytes, fetchJson } from "../src/lib/fetch";

const server = createServer((req, res) => {
  if (req.url === "/missing.bin") res.writeHead(404).end();
  else if (req.url === "/info.json") res.end('{"runs": 2}');
  else res.end(Buffer.alloc(100));
});
let base = "";

before(async () => {
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => server.close());

test("complete files are returned", async () => {
  assert.equal((await fetchBytes(`${base}/run.bin`, 100)).byteLength, 100);
  assert.deepEqual(await fetchJson(`${base}/info.json`), { runs: 2 });
});

test("a cut-off file is an error that names the file", async () => {
  await assert.rejects(fetchBytes(`${base}/run.bin`, 120), /run\.bin: 100 of 120 bytes/);
});

test("a missing file is an error with its status", async () => {
  await assert.rejects(fetchBytes(`${base}/missing.bin`, 100), /missing\.bin: 404/);
});

test("a server that never answers is an error", async (t) => {
  t.mock.method(AbortSignal, "timeout", () => AbortSignal.abort(new DOMException("", "TimeoutError")));
  await assert.rejects(fetchBytes(`${base}/run.bin`, 100), /run\.bin: no answer/);
});
