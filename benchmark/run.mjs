import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { generate, TYPES } from "./generate.mjs";
const K = createRequire(import.meta.url)("../web/assets/engine.js");

export function evaluate(seed = 2026) {
  const docs = generate(seed), matrix = {}, flagSet = new Set(), t0 = performance.now();
  const by = {}; let fp = 0, cleanN = 0;
  for (const d of docs) {
    const flags = K.check(d.loan).flags, ids = new Set(flags.map(f => f.id)), serious = flags.filter(f => f.severity !== "info");
    ids.forEach(i => flagSet.add(i)); const row = matrix[d.type] ??= {}; ids.forEach(i => row[i] = (row[i] || 0) + 1);
    if (d.type === "clean") { cleanN++; if (serious.length) fp++; } else { const t = by[d.type] ??= { type: d.type, expected: d.expect, n: 0, detected: 0 }; t.n++; if (ids.has(d.expect)) t.detected++; }
  }
  const ms = (performance.now() - t0) / docs.length;
  return { seed, docs: docs.length, clean: { n: cleanN, falsePositives: fp }, types: Object.values(by).map(t => ({ ...t, rate: t.detected / t.n })), matrix, flags: [...flagSet].sort(), msPerDocument: Math.round(ms * 100) / 100 };
}
if (process.argv[1].endsWith("run.mjs")) {
  const r = evaluate();
  writeFileSync(new URL("../web/benchmark.json", import.meta.url), JSON.stringify(r, null, 1));
  const lines = [`# KFSCheck benchmark (seed ${r.seed})`, "", `${r.docs} synthetic structured documents: ${r.clean.n} clean and ${r.docs - r.clean.n} with one injected error.`, "",
    `False alarms on clean documents: ${r.clean.falsePositives} of ${r.clean.n}. Average check time: ${r.msPerDocument} ms.`, "", "| Injected error | Expected finding | Detected |", "|---|---|---|",
    ...r.types.map(t => `| ${t.type} | ${t.expected} | ${t.detected}/${t.n} |`), "", "Scope: this tests the checker on structured fields. It does not measure document reading (OCR/extraction) accuracy."];
  writeFileSync(new URL("./REPORT.md", import.meta.url), lines.join("\n") + "\n");
  console.log(lines.join("\n"));
}
