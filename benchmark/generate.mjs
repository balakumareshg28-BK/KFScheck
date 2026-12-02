import { createRequire } from "node:module";
const K = createRequire(import.meta.url)("../web/assets/engine.js");

const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const TYPES = {
  apr_underreport: "APR_MISMATCH", hidden_charge: "NET_MISMATCH", gst_error: "GST_CHECK", emi_altered: "RATE_EMI_INCONSISTENT", flat_rate_emi: "RATE_EMI_INCONSISTENT",
  schedule_row_tampered: "SCHEDULE_ROW_MISMATCH", schedule_missing: "SCHEDULE_MISSING", validity_short: "VALIDITY_SHORT", proposal_missing: "PROPOSAL_NO_MISSING", cooling_off_missing: "COOLING_OFF_MISSING", apr_missing: "APR_MISSING"
};
export function generate(seed = 2026, clean = 30, perType = 6) {
  const r = rng(seed), pick = (a, b) => a + r() * (b - a), int = (a, b) => Math.round(pick(a, b));
  const base = o => K.makeLoan({ amount: int(50, 2000) * 1000, rate: Math.round(pick(9, 24) * 2) / 2, n: [6, 12, 18, 24, 36, 48, 60][int(0, 6)], feePct: Math.round(pick(0.5, 3) * 2) / 2,
    insurance: r() < 0.3 ? int(1, 8) * 500 : 0, convention: r() < 0.5 ? "nominal" : "effective", digital: r() < 0.4, ...o });
  const docs = [];
  for (let i = 0; i < clean; i++) docs.push({ id: `clean-${i}`, type: "clean", expect: null, loan: base() });
  for (const [type, flag] of Object.entries(TYPES)) for (let i = 0; i < perType; i++) {
    const l = base(type === "cooling_off_missing" ? { digital: true } : {}), A = l.amount, n = l.tenureMonths;
    const a = K.aprFrom(l.netDisbursed, l.emi, n), low = Math.min(a.nominal, a.effective);
    if (type === "apr_underreport") l.statedApr = K.R2(low - pick(2, 5));
    if (type === "hidden_charge") l.netDisbursed = K.R2(l.netDisbursed - A * pick(0.005, 0.02));
    if (type === "gst_error") { l.gst = K.R2(l.processingFee * pick(0.26, 0.3)); l.netDisbursed = K.R2(A - l.processingFee - l.gst - l.insurance); }
    if (type === "emi_altered") l.emi = Math.round(l.emi * pick(1.04, 1.1));
    if (type === "flat_rate_emi") l.emi = Math.round((A + A * l.interestRate / 100 * n / 12) / n);
    if (type === "schedule_row_tampered") { const k = int(1, n - 2); l.schedule[k].interest = K.R2(l.schedule[k].interest * pick(1.15, 1.4) + 50); l.schedule[k].closing = K.R2(l.schedule[k].closing + A * 0.01); }
    if (type === "schedule_missing") l.schedule = [];
    if (type === "validity_short") l.validityWorkingDays = 1;
    if (type === "proposal_missing") l.proposalNo = "";
    if (type === "cooling_off_missing") l.coolingOffDays = 0;
    if (type === "apr_missing") l.statedApr = null;
    docs.push({ id: `${type}-${i}`, type, expect: flag, loan: l });
  }
  return docs;
}
