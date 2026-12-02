import test from "node:test";
import assert from "node:assert/strict";
import { handle } from "../netlify/lib/extract-core.mjs";

const post = (body, headers = {}) => new Request("https://x.test/api/extract", { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });
const gemini = text => async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), { status: 200 });
const ENV = { GEMINI_API_KEY: "k" };

test("not configured, wrong method, bad input", async () => {
  assert.equal((await handle(post({ text: "x" }), {})).status, 503);
  assert.equal((await handle(new Request("https://x.test/api/extract"), ENV)).status, 405);
  assert.equal((await handle(post({ mimeType: "text/html", data: "abc" }), ENV, gemini("{}"))).status, 415);
});
test("access code is enforced when set", async () => {
  const env = { ...ENV, KFS_ACCESS_CODE: "abc" };
  assert.equal((await handle(post({ text: "x" }), env, gemini("{}"))).status, 401);
  assert.equal((await handle(post({ text: "x" }, { "x-access-code": "abc" }), env, gemini('{"fields":{}}'))).status, 200);
});
test("success parses fenced JSON, sends the key in a header, and normalises", async () => {
  let seen;
  const f = async (url, o) => { seen = { url, o }; return gemini('```json\n{"fields":{"amount":{"value":"50,000","confidence":0.9}},"schedule":[]}\n```')(); };
  const r = await handle(post({ mimeType: "image/png", data: "AAAA" }), ENV, f), j = await r.json();
  assert.equal(r.status, 200); assert.equal(j.loan.amount, 50000);
  assert.ok(!seen.url.includes("key=") && seen.o.headers["x-goog-api-key"] === "k");
  assert.ok(JSON.parse(seen.o.body).contents[0].parts.some(p => p.inline_data));
});
test("model failures are reported, not thrown", async () => {
  assert.equal((await handle(post({ text: "x" }), ENV, gemini("not json"))).status, 422);
  assert.equal((await handle(post({ text: "x" }), ENV, async () => new Response("", { status: 500 }))).status, 502);
  assert.equal((await handle(post({ text: "x" }), ENV, async () => { throw new Error("down"); })).status, 502);
});
