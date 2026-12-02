/* KFSCheck engine: pure functions, shared by the browser, the Netlify function, tests and the benchmark. */
(function (root, factory) { if (typeof module === "object" && module.exports) module.exports = factory(); else root.KFS = factory(); })(this, function () {
const R2 = x => Math.round(x * 100) / 100;
const num = v => { if (v == null || v === "") return null; const n = typeof v === "number" ? v : parseFloat(String(v).replace(/[₹,%\s]|Rs\.?/gi, "")); return Number.isFinite(n) ? n : null; };
const sum = a => a.reduce((s, x) => s + x, 0);

/* Standard reducing-balance EMI. rate is % per year, n months. */
function emiFor(P, rate, n) { const r = rate / 1200; return r === 0 ? P / n : P * r / (1 - Math.pow(1 + r, -n)); }
/* The yearly rate (nominal, monthly compounding) at which a reducing-balance EMI on P over n months equals emi. */
function impliedRate(P, emi, n) {
  if (!(P > 0 && emi > 0 && n > 0) || emi * n < P) return null;
  let lo = 0, hi = 1;
  for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; (m === 0 ? P / n : P * m / (1 - Math.pow(1 + m, -n))) < emi ? lo = m : hi = m; }
  return (lo + hi) / 2 * 1200;
}
/* APR = the IRR of the borrower's cash flows: receive `net` at t=0, pay `emi` at t = firstGap, firstGap+1, ... (months).
   Returned as nominal (monthly IRR x 12) and effective ((1+IRR)^12 - 1). */
function aprFrom(net, emi, n, firstGap = 1) {
  const f = r => { let s = net; for (let k = 0; k < n; k++) s -= emi / Math.pow(1 + r, firstGap + k); return s; };
  if (!(net > 0 && emi > 0 && n > 0) || f(0) >= 0) return null;
  let lo = 0, hi = 0.5; while (f(hi) < 0 && hi < 100) hi *= 2;
  for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; f(m) < 0 ? lo = m : hi = m; }
  const m = (lo + hi) / 2; return { nominal: m * 1200, effective: (Math.pow(1 + m, 12) - 1) * 100 };
}
function buildSchedule(P, rate, n, emi) {
  const r = rate / 1200, rows = []; let open = P;
  for (let i = 1; i <= n; i++) {
    const interest = R2(open * r), principal = i === n ? R2(open) : R2(emi - interest), closing = i === n ? 0 : R2(open - principal);
    rows.push({ n: i, opening: R2(open), principal, interest, closing }); open = closing;
  }
  return rows;
}

const TOL_APR = 0.25; // percentage points
const FEE_KEYS = ["processingFee", "gst", "otherCharges"];

function check(loan, o = {}) {
  const gstRate = o.gstRate ?? 18, flags = [], add = (id, severity, p = {}) => flags.push({ id, severity, p });
  const L = loan || {}, A = num(L.amount), n = num(L.tenureMonths), rate = num(L.interestRate), emi = num(L.emi), apr = num(L.statedApr);
  const itemised = sum(FEE_KEYS.map(k => num(L[k]) || 0)) + (L.insuranceFinanced ? 0 : num(L.insurance) || 0);
  const statedNet = num(L.netDisbursed), net = statedNet ?? (A != null ? A - itemised : null);
  const out = { recomputed: null, impliedRate: null, itemised: R2(itemised), net: net == null ? null : R2(net) };

  const equated = !L.emiType || L.emiType === "equated";
  if (!equated) add("UNSUPPORTED_STRUCTURE", "info");
  else if (A && n && emi && net) {
    const r = aprFrom(net, emi, n, num(L.firstGapMonths) || 1);
    if (r) out.recomputed = { nominal: R2(r.nominal), effective: R2(r.effective) };
  }
  if (equated && !(A && n && emi && net)) add("LOW_DATA", "info");

  if (apr == null) add("APR_MISSING", "high");
  else if (out.recomputed) {
    const { nominal, effective } = out.recomputed, lowest = Math.min(nominal, effective);
    if (Math.min(Math.abs(apr - nominal), Math.abs(apr - effective)) > TOL_APR) add("APR_MISMATCH", apr < lowest ? "high" : "medium", { stated: apr, nominal, effective });
  }
  if (equated && A && n && emi && rate != null) {
    const imp = impliedRate(A, emi, n); out.impliedRate = imp == null ? null : R2(imp);
    if (imp != null && Math.abs(imp - rate) > TOL_APR) add("RATE_EMI_INCONSISTENT", "medium", { stated: rate, implied: R2(imp) });
  }
  if (out.recomputed && rate != null && out.recomputed.nominal - rate >= 1) add("HEADLINE_GAP", "info", { rate, apr: out.recomputed.nominal });
  if (A != null && statedNet != null) {
    const gap = A - statedNet - itemised;
    if (Math.abs(gap) > Math.max(1, 0.0005 * A)) add("NET_MISMATCH", gap > 0 ? "high" : "medium", { gap: R2(Math.abs(gap)) });
  }
  const fee = num(L.processingFee), gst = num(L.gst);
  if (fee > 0 && gst != null) { const exp = R2(fee * gstRate / 100); if (Math.abs(gst - exp) > Math.max(1, 0.01 * exp)) add("GST_CHECK", "medium", { gst, expected: exp, rate: gstRate }); }
  const ti = num(L.totalInterest);
  if (equated && ti != null && emi && n && A) { const exp = R2(emi * n - A); if (Math.abs(ti - exp) > Math.max(5, 0.005 * A)) add("TOTAL_INTEREST_MISMATCH", "medium", { stated: ti, expected: exp }); }

  const rows = Array.isArray(L.schedule) ? L.schedule : [];
  if (!rows.length) add("SCHEDULE_MISSING", "medium");
  else if (equated && A && n && emi && (rate != null || out.impliedRate != null)) {
    if (rows.length !== n) add("SCHEDULE_LENGTH_MISMATCH", "medium", { rows: rows.length, tenure: n });
    const ref = buildSchedule(A, out.impliedRate ?? rate, n, emi), tol = Math.max(10, 0.002 * A);
    let bad = 0;
    for (let i = 0; i < Math.min(rows.length, ref.length); i++) if (Math.abs(num(rows[i].interest) - ref[i].interest) > tol || Math.abs(num(rows[i].closing) - ref[i].closing) > tol) { bad = i + 1; break; }
    if (!bad && rows.length === n && Math.abs(num(rows[n - 1].closing)) > tol) bad = n;
    if (bad) add("SCHEDULE_ROW_MISMATCH", "medium", { row: bad });
  }

  const items = [], item = (id, ok, source) => items.push({ id, ok, source });
  const circ = "RBI circular, 15 Apr 2024", validity = num(L.validityWorkingDays), cool = num(L.coolingOffDays), ins = num(L.insurance) || 0;
  item("proposal", !!L.proposalNo, circ + ", para 5"); if (!L.proposalNo) add("PROPOSAL_NO_MISSING", "medium");
  if (validity != null) { item("validity", validity >= 3, circ + ", para 5"); if (validity < 3) add("VALIDITY_SHORT", "medium", { days: validity }); }
  item("apr", apr != null, circ + ", para 6"); item("schedule", rows.length > 0, circ + ", para 6");
  if (ins > 0) { const ok = L.insuranceSeparate !== false; item("thirdParty", ok, circ + ", para 7"); if (!ok) add("THIRD_PARTY_NOT_SEPARATE", "medium"); }
  if (L.isDigital) { const ok = cool != null && cool >= 1; item("cooling", ok, circ + ", footnote 1"); if (!ok) add("COOLING_OFF_MISSING", "medium"); }
  const rank = { high: 0, medium: 1, info: 2 }; flags.sort((a, b) => rank[a.severity] - rank[b.severity]);
  return { ...out, flags, compliance: { items, passed: items.filter(i => i.ok).length, total: items.length } };
}

/* Builds a complete, internally consistent loan as a lender would print it. Used for samples and the benchmark. */
function makeLoan(o) {
  const A = o.amount, n = o.n, rate = o.rate, fee = R2(A * (o.feePct || 0) / 100), gst = R2(fee * 0.18), ins = o.insurance || 0;
  const emi = Math.round(emiFor(A, rate, n)), net = R2(A - fee - gst - ins), a = aprFrom(net, emi, n, 1);
  return { amount: A, tenureMonths: n, interestRate: rate, emi, netDisbursed: net, processingFee: fee, gst, insurance: ins, otherCharges: 0, statedApr: R2(o.convention === "effective" ? a.effective : a.nominal),
    totalInterest: R2(emi * n - A), proposalNo: o.proposalNo ?? "KFS/2026/" + Math.round(A % 9973), foreclosure: "2% of principal outstanding", penal: "24% a year on overdue amount", validityWorkingDays: 3, isDigital: !!o.digital, coolingOffDays: o.digital ? 3 : null, insuranceSeparate: true,
    schedule: buildSchedule(A, rate, n, emi).map(({ n, principal, interest, closing }) => ({ n, principal, interest, closing })) };
}
const SAMPLES = {
  honest: { title: "A clean offer", note: "Numbers are consistent. Expect no problems.", loan: () => makeLoan({ amount: 300000, rate: 14, n: 36, feePct: 1 }) },
  hidden: { title: "A hidden deduction", note: "The amount you receive is lower than the listed charges explain, and the APR ignores the gap.", loan: () => { const l = makeLoan({ amount: 300000, rate: 14, n: 36, feePct: 1 }); l.netDisbursed = R2(l.netDisbursed - 4500); return l; } },
  flat: { title: "A flat-rate EMI", note: "The EMI is higher than the stated rate allows, as when interest is charged on the original amount.", loan: () => { const l = makeLoan({ amount: 200000, rate: 11, n: 24, feePct: 2 }); l.emi = Math.round((200000 + 200000 * 0.11 * 2) / 24); l.totalInterest = R2(l.emi * 24 - 200000); l.statedApr = 12.5; return l; } }
};
/* Side-by-side comparison of checked offers. APR is the fair comparator; total cost only when amounts and tenures are similar. */
function compare(offers) {
  const rows = offers.map(o => { const L = o.loan || {}, r = o.result || check(L), n = num(L.tenureMonths), emi = num(L.emi), repaid = emi && n ? R2(emi * n) : null;
    return { name: o.name, amount: num(L.amount), tenure: n, emi, net: r.net, rate: num(L.interestRate), statedApr: num(L.statedApr), apr: r.recomputed ? r.recomputed.nominal : null, effective: r.recomputed ? r.recomputed.effective : null,
      repaid, cost: repaid != null && r.net != null ? R2(repaid - r.net) : null, high: r.flags.filter(f => f.severity === "high").length, medium: r.flags.filter(f => f.severity === "medium").length, foreclosure: L.foreclosure || "", penal: L.penal || "" }; });
  const best = {}; for (const k of ["apr", "cost", "emi"]) { const v = rows.map((r, i) => [r[k], i]).filter(x => x[0] != null); best[k] = v.length >= 2 ? v.reduce((a, b) => b[0] < a[0] ? b : a)[1] : null; }
  const similar = rows.every(r => r.amount && rows[0].amount && Math.abs(r.amount / rows[0].amount - 1) <= 0.1 && r.tenure === rows[0].tenure);
  return { rows, best, similar };
}
const redact = t => { let c = 0; const m = (re, tag) => { t = t.replace(re, () => (c++, tag)); };
  m(/\b[A-Z]{5}\d{4}[A-Z]\b/g, "[PAN]"); m(/\b\d{4}\s?\d{4}\s?\d{4}\b/g, "[AADHAAR]"); m(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[EMAIL]");
  m(/(?:\+91[\s-]?)?\b[6-9]\d{9}\b/g, "[PHONE]"); m(/\b\d{9,18}\b/g, "[ACCOUNT]"); return { text: t, count: c }; };

const NUM_KEYS = ["amount", "tenureMonths", "interestRate", "emi", "netDisbursed", "processingFee", "gst", "insurance", "otherCharges", "statedApr", "totalInterest", "validityWorkingDays", "coolingOffDays"];
const BOOL_KEYS = ["isDigital", "insuranceFinanced", "insuranceSeparate"];
/* Turns the model's JSON ({fields:{key:{value,confidence}}, schedule:[...]}) into a loan plus per-field confidence. */
function normalizeExtraction(raw) {
  const f = (raw && raw.fields) || {}, loan = {}, conf = {};
  for (const k of [...NUM_KEYS, ...BOOL_KEYS, "proposalNo", "emiType", "foreclosure", "penal"]) {
    const e = f[k], v = e && typeof e === "object" && "value" in e ? e.value : e, c = e && typeof e === "object" && typeof e.confidence === "number" ? Math.min(1, Math.max(0, e.confidence)) : 0.5;
    if (v == null || v === "") { loan[k] = null; conf[k] = 0; continue; }
    loan[k] = NUM_KEYS.includes(k) ? num(v) : BOOL_KEYS.includes(k) ? (v === true || /^(true|yes)$/i.test(String(v))) : String(v);
    conf[k] = loan[k] == null ? 0 : c;
  }
  loan.schedule = (Array.isArray(raw && raw.schedule) ? raw.schedule : []).map((r, i) => ({ n: num(r.n) ?? i + 1, principal: num(r.principal), interest: num(r.interest), closing: num(r.closing) })).filter(r => r.interest != null && r.closing != null);
  const A = loan.amount, r = loan.interestRate, n = loan.tenureMonths, e = loan.emi;
  if (A && r != null && n && e && Math.abs(emiFor(A, r, n) - e) <= 0.01 * e) for (const k of ["amount", "interestRate", "tenureMonths", "emi"]) conf[k] = Math.max(conf[k], 0.9);
  if (A && loan.netDisbursed != null && Math.abs(A - loan.netDisbursed - sum(FEE_KEYS.map(k => loan[k] || 0)) - (loan.insuranceFinanced ? 0 : loan.insurance || 0)) <= 1) for (const k of ["netDisbursed", "processingFee", "gst"]) conf[k] = Math.max(conf[k], 0.9);
  return { loan, conf };
}
return { compare, R2, num, emiFor, impliedRate, aprFrom, buildSchedule, check, makeLoan, SAMPLES, redact, normalizeExtraction, TOL_APR };
});
