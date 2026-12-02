import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { fieldOk, scheduleScore } from "../benchmark/score.mjs";
import { runEval, mockExtractor } from "../benchmark/extract-eval.mjs";
const K = createRequire(import.meta.url)("../web/assets/engine.js");
const docs = JSON.parse(readFileSync(new URL("../benchmark/extraction-set/docs.json", import.meta.url), "utf8"));

test("the extraction set has 24 rendered PDFs at three quality levels", () => {
  assert.equal(docs.length, 24); assert.deepEqual([...new Set(docs.map(d => d.level))].sort(), ["clean", "medium", "rough"]);
  for (const d of docs) assert.ok(existsSync(new URL("../benchmark/extraction-set/" + d.file, import.meta.url)), d.file);
});
test("field comparison rules", () => {
  assert.ok(fieldOk("emi", 10253, 10253.4) && !fieldOk("emi", 10253, 10254.5));
  assert.ok(fieldOk("statedApr", 14.84, 14.844) && !fieldOk("statedApr", 14.84, 14.5));
  assert.ok(fieldOk("insurance", 0, null) && !fieldOk("insurance", 500, null));
  assert.ok(fieldOk("proposalNo", "KFS/2026/12", "kfs 2026 12") && !fieldOk("proposalNo", "KFS/2026/12", "KFS/2026/13"));
  assert.ok(fieldOk("penal", "24% a year on overdue amount", "24% a year on the overdue amount") && fieldOk("isDigital", false, null));
});
test("schedule scoring counts matching rows", () => {
  const t = [{ n: 1, interest: 100, closing: 900 }, { n: 2, interest: 90, closing: 800 }];
  assert.deepEqual(scheduleScore(t, [{ n: 1, interest: 100, closing: 900 }, { n: 2, interest: 120, closing: 800 }]), { rows: 2, ok: 1 });
});
test("a perfect reader scores 100% and a failing reader scores badly", async () => {
  const perfect = await runEval(docs, async d => ({ loan: d.loan, conf: Object.fromEntries(Object.keys(d.loan).map(k => [k, 1])), ms: 1 }));
  for (const v of Object.values(perfect.byLevel)) { assert.equal(v.allKeyOk, v.n); assert.equal(v.rowsOk, v.rows); assert.equal(v.detected, v.expected); assert.equal(v.falseAlarms, 0); }
  assert.equal(perfect.calibration.wrong, 0);
  const broken = await runEval(docs, async () => { throw new Error("x"); }); assert.equal(broken.failed, 24);
  assert.equal(Object.values(broken.byLevel).reduce((a, v) => a + v.allKeyOk, 0), 0);
});
test("the noisy mock reader exercises the whole pipeline and is worse on rough scans", async () => {
  const r = await runEval(docs, mockExtractor(3), { mode: "mock" }); assert.equal(r.mode, "mock");
  assert.ok(r.byLevel.rough.allKeyOk <= r.byLevel.clean.allKeyOk);
  assert.ok(r.calibration.wrong > 0 && r.calibration.wrongFlagged / r.calibration.wrong > 0.4);
});
