import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const K = require("../web/assets/engine.js"), T = require("../web/assets/messages.js");
const ids = r => r.flags.map(f => f.id);
const near = (a, b, d = 0.02) => assert.ok(Math.abs(a - b) <= d, `${a} vs ${b}`);

test("EMI, APR and implied rate match an independent Python calculation", () => {
  near(K.emiFor(100000, 12, 12), 8884.88);
  const a = K.aprFrom(97640, 8884.88, 12); near(a.nominal, 16.56); near(a.effective, 17.88);
  near(K.impliedRate(100000, 9333.33, 12), 21.46);
  assert.equal(K.aprFrom(100000, 8000, 12), null);
});
test("samples behave as described", () => {
  assert.deepEqual(K.check(K.SAMPLES.honest.loan()).flags.filter(f => f.severity !== "info"), []);
  const h = ids(K.check(K.SAMPLES.hidden.loan())); assert.ok(h.includes("NET_MISMATCH") && h.includes("APR_MISMATCH"));
  assert.ok(ids(K.check(K.SAMPLES.flat.loan())).includes("RATE_EMI_INCONSISTENT"));
});
test("an APR quoted on either convention is accepted", () => {
  for (const convention of ["nominal", "effective"]) assert.ok(!ids(K.check(K.makeLoan({ amount: 250000, rate: 18, n: 24, feePct: 2, convention }))).includes("APR_MISMATCH"));
});
test("missing data does not crash", () => {
  const r = K.check({}); assert.ok(ids(r).includes("APR_MISSING") && ids(r).includes("LOW_DATA"));
  assert.ok(ids(K.check({ ...K.makeLoan({ amount: 100000, rate: 12, n: 12 }), emiType: "step-up" })).includes("UNSUPPORTED_STRUCTURE"));
});
test("compliance checks follow the circular", () => {
  const l = K.makeLoan({ amount: 100000, rate: 12, n: 12, digital: true }); l.validityWorkingDays = 2; l.coolingOffDays = 0; l.proposalNo = "";
  const r = ids(K.check(l)); for (const x of ["VALIDITY_SHORT", "COOLING_OFF_MISSING", "PROPOSAL_NO_MISSING"]) assert.ok(r.includes(x), x);
});
test("every finding has English and Tamil text", () => {
  const all = ["APR_MISSING", "APR_MISMATCH", "RATE_EMI_INCONSISTENT", "HEADLINE_GAP", "NET_MISMATCH", "GST_CHECK", "TOTAL_INTEREST_MISMATCH", "SCHEDULE_ROW_MISMATCH", "SCHEDULE_LENGTH_MISMATCH", "SCHEDULE_MISSING", "PROPOSAL_NO_MISSING", "VALIDITY_SHORT", "COOLING_OFF_MISSING", "THIRD_PARTY_NOT_SEPARATE", "UNSUPPORTED_STRUCTURE", "LOW_DATA"];
  for (const id of all) for (const lang of ["en", "ta"]) { const d = T.describe({ id, p: { stated: 1, nominal: 2, effective: 3, implied: 4, rate: 5, apr: 6, gap: 7, gst: 8, expected: 9, row: 3, rows: 5, tenure: 6, days: 1 } }, lang); assert.ok(d.text.length > 10 && !d.text.includes("undefined"), id + lang); }
});
test("redaction masks identifiers", () => {
  const r = K.redact("PAN ABCDE1234F, Aadhaar 1234 5678 9012, call 9876543210, a@b.com, acct 123456789012");
  assert.equal(r.count, 5); assert.ok(!/ABCDE1234F|9876543210|a@b\.com/.test(r.text));
});
test("extraction output is normalised and confidence is cross-checked", () => {
  const l = K.makeLoan({ amount: 100000, rate: 12, n: 12 });
  const { loan, conf } = K.normalizeExtraction({ fields: { amount: { value: "₹1,00,000", confidence: 0.4 }, interestRate: { value: "12 %", confidence: 0.5 }, tenureMonths: { value: 12, confidence: 0.5 }, emi: { value: l.emi, confidence: 0.5 }, statedApr: { value: null, confidence: 0.9 }, isDigital: { value: "yes" } },
    schedule: [{ n: 1, principal: 7000, interest: 1000, closing: 93000 }, { bad: true }] });
  assert.equal(loan.amount, 100000); assert.equal(loan.interestRate, 12); assert.equal(loan.statedApr, null); assert.equal(loan.isDigital, true); assert.equal(loan.schedule.length, 1);
  assert.ok(conf.amount >= 0.9 && conf.emi >= 0.9 && conf.statedApr === 0);
});
