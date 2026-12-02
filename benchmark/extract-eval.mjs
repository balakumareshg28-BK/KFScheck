import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { aggregate, scoreDoc } from "./score.mjs";
const require = createRequire(import.meta.url), K = require("../web/assets/engine.js"), X = require("../web/assets/extract.js");
const DIR = new URL("./extraction-set/", import.meta.url);

/* Runs an extractor over the documents and scores it. extractor(doc) -> { loan, conf, ms } (or throws). */
export async function runEval(docs, extractor, meta = {}) {
  const scores = [], t = []; let failed = 0;
  for (const d of docs) {
    try { const r = await extractor(d); t.push(r.ms || 0); scores.push(scoreDoc(d, r.loan, r.conf)); }
    catch { failed++; scores.push(scoreDoc(d, { schedule: [] }, {})); }
  }
  return { ...aggregate(scores, meta), failed, msPerDoc: t.length ? Math.round(t.reduce((a, b) => a + b, 0) / t.length) : null };
}
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
/* Simulated reader with random digit errors. Only for testing this harness; it says nothing about any real model. */
export function mockExtractor(seed = 1) {
  const r = rng(seed), p = { clean: 0.01, medium: 0.06, rough: 0.18 };
  return async d => {
    const fields = {}; for (const [k, v] of Object.entries(d.loan)) { if (k === "schedule") continue; let val = v, c = 0.92;
      if (r() < p[d.level]) { val = typeof v === "number" ? (r() < 0.2 ? null : v + (r() < 0.5 ? 1 : -1) * Math.max(1, Math.round(Math.abs(v) * 0.1))) : v; c = r() < 0.7 ? 0.4 : 0.95; }
      fields[k] = { value: val, confidence: c }; }
    const schedule = (d.loan.schedule || []).map(x => r() < p[d.level] / 3 ? { ...x, interest: x.interest + 17 } : x);
    return { ...K.normalizeExtraction({ fields, schedule }), ms: 1 };
  };
}
function geminiExtractor(key, model) {
  return async d => {
    const data = readFileSync(new URL(d.file, DIR)).toString("base64"), t0 = Date.now();
    const r = await fetch(X.url(model), { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, body: JSON.stringify(X.buildBody(X.buildParts({ mimeType: "application/pdf", data }))) });
    if (!r.ok) throw new Error("HTTP " + r.status); const raw = X.parseText(await r.json()); if (!raw) throw new Error("unreadable");
    await new Promise(res => setTimeout(res, +process.env.EVAL_DELAY_MS || 1500));
    return { ...K.normalizeExtraction(raw), ms: Date.now() - t0 };
  };
}
if (process.argv[1].endsWith("extract-eval.mjs")) {
  const docs = JSON.parse(readFileSync(new URL("docs.json", DIR), "utf8")), mock = process.argv.includes("--mock");
  if (!mock && !process.env.GEMINI_API_KEY) { console.error("Set GEMINI_API_KEY to run against the model, or pass --mock to test the harness only."); process.exit(1); }
  const model = process.env.GEMINI_MODEL || X.DEFAULT_MODEL;
  const res = await runEval(docs, mock ? mockExtractor() : geminiExtractor(process.env.GEMINI_API_KEY, model), { mode: mock ? "mock" : "gemini", model: mock ? "simulated" : model });
  writeFileSync(new URL(mock ? "./mock-extraction.json" : "../web/extraction-benchmark.json", import.meta.url), JSON.stringify(res, null, 1));
  console.log(JSON.stringify({ mode: res.mode, docs: res.docs, failed: res.failed, byLevel: res.byLevel, calibration: res.calibration }, null, 1));
}
