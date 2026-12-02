import { createRequire } from "node:module";
const K = createRequire(import.meta.url)("../web/assets/engine.js");

const AMT = ["amount", "emi", "netDisbursed", "processingFee", "gst", "insurance", "totalInterest"], PCT = ["interestRate", "statedApr"], INT = ["tenureMonths", "validityWorkingDays", "coolingOffDays"];
export const KEY_FIELDS = [...AMT, ...PCT, "tenureMonths", "proposalNo", "validityWorkingDays"];
export const ALL_FIELDS = [...KEY_FIELDS, "coolingOffDays", "isDigital", "foreclosure", "penal"];
const norm = v => String(v ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
const empty = v => v == null || v === "" || v === 0 || v === false;
export function fieldOk(k, truth, got) {
  if (k === "isDigital") return !!truth === !!got;
  if (empty(truth) && empty(got)) return true; if (empty(truth) || empty(got)) return false;
  if (AMT.includes(k)) return Math.abs(truth - got) <= 1; if (PCT.includes(k)) return Math.abs(truth - got) <= 0.005; if (INT.includes(k)) return truth === got;
  if (k === "foreclosure" || k === "penal") { const a = new Set(String(truth).toLowerCase().match(/[a-z0-9%]+/g)), b = new Set(String(got).toLowerCase().match(/[a-z0-9%]+/g)); return [...a].filter(x => b.has(x)).length / new Set([...a, ...b]).size >= 0.8; }
  return norm(truth) === norm(got);
}
/* The same rule the app uses to highlight a field for the user. */
const flagged = (loan, conf, k) => loan[k] == null || loan[k] === "" || (conf[k] ?? 0) < 0.8;
export function scheduleScore(truth, got) {
  const g = new Map((got || []).map(r => [r.n, r])); let ok = 0;
  for (const t of truth || []) { const r = g.get(t.n); if (r && Math.abs(r.interest - t.interest) <= 1 && Math.abs(r.closing - t.closing) <= 1) ok++; }
  return { rows: (truth || []).length, ok };
}
const serious = loan => K.check(loan).flags.filter(f => f.severity !== "info").map(f => f.id);
export function scoreDoc(doc, loan, conf) {
  const fields = {}; for (const k of ALL_FIELDS) fields[k] = { ok: fieldOk(k, doc.loan[k], loan[k]), flagged: flagged(loan, conf, k) };
  const got = new Set(serious({ ...loan })), injected = doc.expect != null;
  return { id: doc.id, level: doc.level, fields, allKeyOk: KEY_FIELDS.every(k => fields[k].ok), sched: scheduleScore(doc.loan.schedule, loan.schedule), injected, detected: injected ? got.has(doc.expect) : null, falseAlarm: injected ? null : got.size > 0 };
}
export function aggregate(scores, meta = {}) {
  const byLevel = {}, fields = {}, cal = { wrong: 0, wrongFlagged: 0, right: 0, rightFlagged: 0 };
  for (const s of scores) {
    const v = byLevel[s.level] ??= { n: 0, allKeyOk: 0, rows: 0, rowsOk: 0, expected: 0, detected: 0, clean: 0, falseAlarms: 0 };
    v.n++; v.allKeyOk += s.allKeyOk; v.rows += s.sched.rows; v.rowsOk += s.sched.ok;
    if (s.injected) { v.expected++; v.detected += s.detected; } else { v.clean++; v.falseAlarms += s.falseAlarm; }
    for (const [k, f] of Object.entries(s.fields)) { const x = fields[k] ??= { n: 0, correct: 0 }; x.n++; x.correct += f.ok; if (f.ok) { cal.right++; cal.rightFlagged += f.flagged; } else { cal.wrong++; cal.wrongFlagged += f.flagged; } }
  }
  return { ...meta, docs: scores.length, byLevel, fields, calibration: cal };
}
