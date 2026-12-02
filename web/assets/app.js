(() => {
const $ = s => document.querySelector(s), K = KFS, T = KFSMSG;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const FIELDS = [["amount", "Sanctioned loan amount", "₹"], ["tenureMonths", "Tenure", "months"], ["interestRate", "Interest rate", "% a year"], ["emi", "EMI", "₹"], ["netDisbursed", "Amount you receive", "₹"], ["processingFee", "Processing fee", "₹"],
  ["gst", "GST on fees", "₹"], ["insurance", "Insurance", "₹"], ["otherCharges", "Other upfront charges", "₹"], ["statedApr", "APR shown", "%"], ["totalInterest", "Total interest shown", "₹"], ["proposalNo", "Proposal number", "", "text"],
  ["validityWorkingDays", "KFS validity", "working days"], ["coolingOffDays", "Cooling-off period", "days"], ["foreclosure", "Foreclosure charges (as written)", "", "text"], ["penal", "Penal charges (as written)", "", "text"]];
const S = { src: "sample", loan: {}, conf: {}, sched: "", verified: false, lang: "en", result: null, msg: "", busy: false, code: "", needCode: false, extracted: false, paste: "", bench: null, name: "Offer A", offers: [], cur: 0, compare: false, key: "", sampleNote: "", xbench: undefined };
const KEYS = ["name", "loan", "conf", "sched", "verified", "result", "extracted", "sampleNote"];
const fresh = i => ({ name: `Offer ${"ABC"[i]}`, loan: {}, conf: {}, sched: "", verified: false, result: null, extracted: false, sampleNote: "" });
const saveCur = () => { const o = {}; KEYS.forEach(k => o[k] = S[k]); S.offers[S.cur] = o; };
const loadCur = i => { S.cur = i; Object.assign(S, S.offers[i]); };
S.offers = [fresh(0)];
try { S.key = localStorage.getItem("kfs-key") || sessionStorage.getItem("kfs-key") || ""; } catch {}
const rowsToText = r => (r || []).map(x => [x.n, x.principal, x.interest, x.closing].join(", ")).join("\n");
const parseSched = t => t.split("\n").map(l => l.split(/[,\s\t]+/).filter(Boolean).map(K.num)).filter(r => r.length >= 4 && r.slice(0, 4).every(x => x != null)).map(r => ({ n: r[0], principal: r[1], interest: r[2], closing: r[3] }));
const LOGO = '<svg class="logo" viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><rect x="1" y="1" width="30" height="30" rx="9" fill="url(#kg)"/><path d="M11 7h7l5 5v11a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z" fill="rgba(255,255,255,.22)" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><path d="M12.5 17.5l2.8 2.8 5-5.6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const POS = {};
/* The glass "thumb" under the active item springs from where it was to where it is now, even though the page re-renders. */
function morph() {
  const bars = document.querySelectorAll ? document.querySelectorAll(".glassbar") : [];
  bars.forEach(bar => {
    const act = bar.querySelector("[aria-current=page],[aria-pressed=true]"); if (!act) return;
    const key = bar.getAttribute("aria-label"), t = document.createElement("i"); t.className = "thumb"; bar.prepend(t);
    const to = { l: act.offsetLeft, t: act.offsetTop, w: act.offsetWidth, h: act.offsetHeight }, from = POS[key] || to, set = q => { t.style.left = q.l + "px"; t.style.top = q.t + "px"; t.style.width = q.w + "px"; t.style.height = q.h + "px"; };
    t.style.transition = "none"; set(from); void t.offsetWidth; t.style.transition = ""; requestAnimationFrame(() => set(to)); POS[key] = to;
  });
}
const route = () => { const h = location.hash.slice(1); return h === "/benchmark" ? "b" : h === "/method" ? "m" : "c"; };
const toast = t => { const e = $("#toast"); if (!e) return; e.textContent = t; e.classList.add("show"); setTimeout(() => e.classList.remove("show"), 2200); };

function sync() {
  if (!$("#kform")) return;
  const L = {}; for (const [k, , , t] of FIELDS) { const el = $(`[data-k="${k}"]`); if (el) L[k] = t === "text" ? el.value.trim() : K.num(el.value); }
  L.isDigital = $("#isDigital").checked; L.insuranceFinanced = $("#insFin").checked; const v = $("#insSep").value; L.insuranceSeparate = v === "yes" ? true : v === "no" ? false : null;
  S.sched = $("#sched").value; S.loan = { ...S.loan, ...L }; const nm = $("#oname"); if (nm) S.name = nm.value.trim() || S.name;
}
function field([k, label, unit, type]) {
  const v = S.loan[k], c = S.conf[k], tag = S.extracted ? (v == null || v === "" ? '<b class="chk">Not found</b>' : c != null && c < 0.8 ? '<b class="chk">Check this</b>' : "") : "";
  return `<label class="f"><span>${label}${tag}</span><div class="inp"><input type="text" data-k="${k}" value="${esc(v ?? "")}" ${type === "text" ? "" : 'inputmode="decimal"'} autocomplete="off"><em>${unit}</em></div></label>`;
}
const sel = v => (x) => v === x ? "selected" : "";
function source() {
  const tabs = [["sample", "Try a sample"], ["upload", "Upload a photo or PDF"], ["paste", "Paste text"], ["manual", "Enter manually"]];
  let p = "";
  if (S.src === "sample") p = `<p class="mute">Three built-in examples, no upload needed.</p><div class="seg">${Object.entries(K.SAMPLES).map(([id, s]) => `<button class="btn" data-act="sample" data-id="${id}" title="${esc(s.note)}">${s.title}</button>`).join("")}<button class="btn" data-act="sample-all">Compare all three</button></div><p class="mute" id="sample-note">${esc(S.sampleNote || "")}</p>`;
  if (S.src === "upload") p = `<p class="mute">The image or PDF is sent to Google's Gemini API ${S.key ? "directly from your browser" : "through this site"} to read the numbers. Cover personal details first, or use manual entry to upload nothing.</p><input type="file" id="file" accept="image/png,image/jpeg,image/webp,application/pdf" aria-label="KFS photo or PDF">${byok()}`;
  if (S.src === "paste") p = `<p class="mute">Personal details (PAN, Aadhaar, phone, email, account numbers) are masked in your browser before sending. Names cannot be detected automatically.</p><textarea id="paste" rows="6" aria-label="KFS text" placeholder="Paste the KFS text here">${esc(S.paste)}</textarea><p><button class="btn pri" data-act="extract-text">Mask and read</button></p>${byok()}`;
  if (S.src === "manual") p = '<p class="mute">Type the numbers from your KFS below. Nothing leaves your browser.</p>';
  const code = S.needCode ? `<p><label class="f"><span>Access code</span><input type="text" id="code" value="${esc(S.code)}" autocomplete="off"></label></p>` : "";
  return `<div class="card"><div class="card-b"><h2>1. Add your KFS</h2><div class="seg glassbar" role="group" aria-label="Source">${tabs.map(([k, t]) => `<button class="btn" data-act="src" data-id="${k}" aria-pressed="${S.src === k}">${t}</button>`).join("")}</div>${p}${code}${S.busy ? '<p class="mute">Reading the document…</p>' : ""}${S.msg ? `<p class="note" role="status">${esc(S.msg)}</p>` : ""}</div></div>`;
}
function form() {
  const L = S.loan;
  return `<div class="card" id="kform"><div class="card-b"><h2>2. Check the details</h2><label class="f" style="max-width:320px;margin-bottom:16px"><span>Lender or offer name</span><input type="text" id="oname" value="${esc(S.name)}" autocomplete="off"></label><p>Compare each value with your document. Fields marked "Check this" were hard to read. Fix anything that is wrong.</p>
<div class="grid">${FIELDS.map(field).join("")}</div>
<div class="opts"><label><input type="checkbox" id="isDigital" ${L.isDigital ? "checked" : ""}> Digital loan (app or online lender)</label><label><input type="checkbox" id="insFin" ${L.insuranceFinanced ? "checked" : ""}> Insurance is added to the loan amount</label>
<label>Insurance shown separately <select id="insSep" style="width:auto"><option value="unknown" ${L.insuranceSeparate == null ? "selected" : ""}>Not sure</option><option value="yes" ${L.insuranceSeparate === true ? "selected" : ""}>Yes</option><option value="no" ${L.insuranceSeparate === false ? "selected" : ""}>No</option></select></label></div>
<h3 style="margin-top:24px">Repayment schedule (optional)</h3><p class="mute" style="margin:0 0 8px">One row per instalment: number, principal, interest, balance after payment.</p><textarea id="sched" rows="5" aria-label="Repayment schedule">${esc(S.sched)}</textarea></div>
<div class="card-f"><label><input type="checkbox" data-act="verify" ${S.verified ? "checked" : ""}> I have checked these values against my document</label><button class="btn pri" data-act="run" ${S.verified ? "" : "disabled"}>Run checks</button></div></div>`;
}
const SEV = { high: ["Serious", "bad"], medium: ["Check", "warn"], info: ["Note", "idle"] };
function report() {
  const R = S.result; if (!R) return ""; const ta = S.lang === "ta", lang = S.lang, L = S.loan, hi = R.flags.filter(f => f.severity === "high").length, me = R.flags.filter(f => f.severity === "medium").length;
  const cls = hi ? "high" : me ? "medium" : "none", title = hi ? `${hi} serious issue${hi > 1 ? "s" : ""} found` : me ? `${me} thing${me > 1 ? "s" : ""} to question` : "No issues found in the checks we ran";
  const rc = R.recomputed, pct = x => x == null ? "n/a" : x + "%", qs = R.flags.map(f => T.describe(f, lang).question).filter(Boolean);
  return `<div id="report"><div class="seg glassbar" role="group" aria-label="Language"><button class="btn sm" data-act="lang" data-id="en" aria-pressed="${!ta}">English</button><button class="btn sm" data-act="lang" data-id="ta" aria-pressed="${ta}">தமிழ்</button></div>
<div class="verdict ${cls}" role="status"><h2>${title}</h2><p class="mute" style="margin:0">${ta ? "இது கடன் நல்லதா என்று கூறாது; ஆவணத்திலுள்ள எண்கள் பொருந்துகின்றனவா என்பதை மட்டும் சொல்கிறது." : "This says whether the numbers on the document add up. It does not say whether the loan is a good deal."}</p></div>
<div class="metrics"><div class="metric"><div class="m-l">${ta ? "காட்டப்பட்ட APR" : "APR shown"}</div><div class="m-v">${pct(K.num(L.statedApr))}</div><div class="m-s">${ta ? "ஆவணத்தில்" : "On the document"}</div></div>
<div class="metric"><div class="m-l">${ta ? "கணக்கிட்ட APR" : "APR we calculate"}</div><div class="m-v">${rc ? rc.nominal + "%" : "n/a"}</div><div class="m-s">${rc ? (ta ? "Effective: " : "Effective: ") + rc.effective + "%" : ""}</div></div>
<div class="metric"><div class="m-l">${ta ? "அறிவிக்கப்பட்ட வட்டி" : "Headline interest rate"}</div><div class="m-v">${pct(K.num(L.interestRate))}</div><div class="m-s">${R.impliedRate != null ? (ta ? "EMI-யின்படி: " : "EMI implies: ") + R.impliedRate + "%" : ""}</div></div></div>
<div class="box"><ul class="list">${R.flags.length ? R.flags.map(f => { const d = T.describe(f, lang), [lbl, tone] = SEV[f.severity]; return `<li><span class="st ${tone}"><i></i>${lbl}</span><p>${esc(d.text)}</p></li>`; }).join("") : `<li class="mute">${ta ? "கண்டுபிடிப்புகள் எதுவும் இல்லை." : "Nothing to report."}</li>`}</ul></div>
${qs.length ? `<div class="card"><div class="card-b"><h2>${ta ? "கடன் வழங்குநரிடம் கேட்க வேண்டியவை" : "Questions to ask the lender"}</h2><ul>${qs.map(q => `<li>${esc(q)}</li>`).join("")}</ul></div><div class="card-f"><span></span><button class="btn pri sm" data-act="copy">${ta ? "அறிக்கையை நகலெடு" : "Copy report"}</button></div></div>` : ""}
<div class="card"><div class="card-b"><h2>${ta ? "RBI KFS சரிபார்ப்புப் பட்டியல்" : "RBI KFS checklist"}</h2><p>${R.compliance.passed} / ${R.compliance.total}</p><ul class="list" style="margin:0 -24px -24px">${R.compliance.items.map(i => `<li><span class="st ${i.ok ? "ok" : "bad"}"><i></i>${i.ok ? (ta ? "உள்ளது" : "Present") : (ta ? "இல்லை" : "Missing")}</span> ${T.CHECKS[i.id][ta ? 1 : 0]} <span class="mute">(${esc(i.source)})</span></li>`).join("")}</ul></div></div>
<p class="mute">${T.DISCLAIMER[lang]}</p></div>`;
}
const byok = () => `<details style="margin-top:16px"><summary>${S.key ? "Using your own Gemini key" : "Use your own Gemini key (optional)"}</summary><p class="mute">Paste a key from <a href="https://aistudio.google.com/apikey" rel="noopener">Google AI Studio</a>. It stays in this browser and goes only to Google, never to this site's server. Anyone using this device can read a remembered key.</p><div class="inp"><input type="password" id="byok" value="${esc(S.key)}" aria-label="Gemini API key" autocomplete="off"><button class="btn" data-act="byok-save">Save</button>${S.key ? '<button class="btn" data-act="byok-clear">Remove</button>' : ""}</div><label style="display:flex;gap:8px;margin-top:8px"><input type="checkbox" id="byokRemember"> Remember on this device</label></details>`;
function offerBar() {
  const st = i => i === S.cur ? S : S.offers[i], ready = S.offers.filter((o, i) => st(i).result).length >= 2;
  return `<div class="seg" role="group" aria-label="Offers">${S.offers.map((o, i) => `<button class="btn" data-act="offer" data-id="${i}" aria-pressed="${i === S.cur && !S.compare}">${esc((i === S.cur ? S.name : o.name) || "Offer")}${st(i).result ? " ✓" : ""}</button>`).join("")}${S.offers.length < 3 ? '<button class="btn" data-act="addoffer">+ Add offer</button>' : ""}${S.offers.length > 1 && !S.compare ? '<button class="btn" data-act="rmoffer">Remove this offer</button>' : ""}<button class="btn pri" data-act="compare" ${ready ? "" : "disabled"}>Compare offers</button></div>`;
}
function compareView() {
  const ta = S.lang === "ta", offers = S.offers.map((o, i) => i === S.cur ? { name: S.name, loan: S.loan, result: S.result } : o).filter(o => o.result);
  if (offers.length < 2) return '<p class="note">Run the checks on at least two offers to compare them.</p>';
  const C = K.compare(offers), R = C.rows, best = (k, i) => C.best[k] === i ? ' <b class="chk" style="color:var(--ok);border-color:var(--ok)">Best</b>' : "";
  const m = v => v == null ? "n/a" : "₹" + T.inr(v), p = v => v == null ? "n/a" : v + "%", row = (label, fn) => `<tr><th scope="row">${label}</th>${R.map((r, i) => `<td class="num">${fn(r, i)}</td>`).join("")}</tr>`;
  return `<div class="seg glassbar" role="group" aria-label="Language"><button class="btn sm" data-act="lang" data-id="en" aria-pressed="${!ta}">English</button><button class="btn sm" data-act="lang" data-id="ta" aria-pressed="${ta}">தமிழ்</button></div>
<h2>${ta ? "சலுகைகளின் ஒப்பீடு" : "Compare offers"}</h2><div class="card"><div class="card-b"><ul>${T.compareText(C, S.lang).map(t => `<li>${esc(t)}</li>`).join("")}</ul></div></div>
<div class="box scroll"><table><thead><tr><th></th>${R.map(r => `<th>${esc(r.name)}</th>`).join("")}</tr></thead><tbody>
${row("Amount you receive", r => m(r.net))}${row("Sanctioned amount", r => m(r.amount))}${row("EMI", (r, i) => m(r.emi) + best("emi", i))}${row("Tenure", r => r.tenure ? r.tenure + " months" : "n/a")}${row("Headline interest rate", r => p(r.rate))}${row("APR shown", r => p(r.statedApr))}
${row("APR we calculate", (r, i) => p(r.apr) + best("apr", i))}${row("Effective APR", r => p(r.effective))}${row("Total repaid", r => m(r.repaid))}${row("Cost of borrowing" + (C.similar ? "" : " (not comparable)"), (r, i) => m(r.cost) + (C.similar ? best("cost", i) : ""))}
${row("Serious issues", r => r.high)}${row("Items to question", r => r.medium)}${row("Foreclosure charges", r => esc(r.foreclosure) || "n/a")}${row("Penal charges", r => esc(r.penal) || "n/a")}</tbody></table></div>
<p class="mute">${ta ? "செலவு = மொத்தத் திருப்பிச் செலுத்தல் − நீங்கள் பெறும் தொகை." : "Cost of borrowing = total repaid minus the amount you receive. Foreclosure and penal charges are shown as written and are not compared."}</p><p><button class="btn" data-act="back">Back to edit offers</button></p><p class="mute">${T.DISCLAIMER[S.lang]}</p>`;
}
function checkView() {
  return `<h1>Check your loan offer</h1><p class="lede">Compare the APR on a loan's Key Facts Statement with what the numbers really add up to, and see what to ask the lender.</p>${offerBar()}${S.compare ? compareView() : source() + form() + report()}`;
}
async function benchView() {
  if (!S.bench) { try { S.bench = await (await fetch("/benchmark.json")).json(); } catch { S.bench = { error: true }; } if (route() === "b") render(); }
  const b = S.bench; if (!b) return '<p class="mute">Loading…</p>'; if (b.error) return '<p class="note">Could not load the benchmark results.</p>';
  if (S.xbench === undefined) { try { const r = await fetch("/extraction-benchmark.json"); S.xbench = r.ok ? await r.json() : null; } catch { S.xbench = null; } }
  const rows = [...b.types.map(t => t.type), "clean"];
  const top = `<h1>Benchmark</h1><p class="lede">${b.docs} synthetic documents (${b.clean.n} clean, ${b.docs - b.clean.n} with one injected error), checked in about ${b.msPerDocument} ms each.</p>
<p class="note"><strong>Read this first.</strong> The documents and the checker come from the same author and the same assumptions, so near-perfect scores are expected. This is a regression test and an error taxonomy, not proof of real-world accuracy. It tests the numbers checks only, not document reading (OCR).</p>
<div class="box scroll"><table><thead><tr><th>Injected error</th><th>Expected finding</th><th>Detected</th><th></th></tr></thead><tbody>${b.types.map(t => `<tr><td>${t.type}</td><td><code>${t.expected}</code></td><td class="num">${t.detected} / ${t.n}</td><td><div class="bar"><i style="width:${t.rate * 100}%"></i></div></td></tr>`).join("")}<tr><td>clean (no error)</td><td>no serious finding</td><td class="num">${b.clean.n - b.clean.falsePositives} / ${b.clean.n} correct</td><td><div class="bar"><i style="width:${(1 - b.clean.falsePositives / b.clean.n) * 100}%"></i></div></td></tr></tbody></table></div>
<h2>Confusion matrix</h2><p class="mute">How many documents of each kind raised each finding.</p><div class="box scroll"><table><thead><tr><th>Document</th>${b.flags.map(f => `<th class="num">${f}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr><td>${r}</td>${b.flags.map(f => `<td class="num">${b.matrix[r]?.[f] || ""}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  return top + xbenchHtml();
}
const pc = (a, n) => n ? Math.round(a / n * 100) + "%" : "n/a";
function xbenchHtml() {
  const x = S.xbench;
  if (!x) return `<h2>Extraction benchmark</h2><p class="note">Not run yet. It measures how accurately the model reads document photos and PDFs, and how often reading errors change the final findings. Run <code>npm run bench:extract</code> with your Gemini key, then redeploy to publish the results here.</p>`;
  return `<h2>Extraction benchmark</h2>${x.mode === "mock" ? '<p class="note">Pipeline test with simulated noise. These are not model results.</p>' : `<p class="mute">Model ${esc(x.model)}, ${x.docs} rendered documents at three quality levels.</p>`}
<div class="box scroll"><table><thead><tr><th>Quality</th><th>Documents</th><th>All key fields right</th><th>Schedule rows right</th><th>Injected errors still found</th><th>False alarms</th></tr></thead><tbody>${Object.entries(x.byLevel).map(([l, v]) => `<tr><td>${l}</td><td class="num">${v.n}</td><td class="num">${pc(v.allKeyOk, v.n)}</td><td class="num">${pc(v.rowsOk, v.rows)}</td><td class="num">${v.detected} / ${v.expected}</td><td class="num">${v.falseAlarms} / ${v.clean}</td></tr>`).join("")}</tbody></table></div>
<div class="box scroll"><table><thead><tr><th>Field</th><th>Correct</th></tr></thead><tbody>${Object.entries(x.fields).map(([k, v]) => `<tr><td>${k}</td><td class="num">${v.correct} / ${v.n} (${pc(v.correct, v.n)})</td></tr>`).join("")}</tbody></table></div>
<p class="mute">Wrong values highlighted as "Check this" or "Not found": ${x.calibration.wrongFlagged} of ${x.calibration.wrong}. Correct values highlighted unnecessarily: ${x.calibration.rightFlagged} of ${x.calibration.right}.</p>`;
}
const methodView = () => `<div class="prose"><h1>Method and limits</h1><p class="lede">Exactly what is calculated, and what is not.</p>
<h2>The formula</h2><p>The borrower receives the <em>net amount</em> at time 0 (sanctioned amount minus fees, GST and upfront insurance) and pays the EMI every month. The monthly rate <code>r</code> that makes the present value of the EMIs equal the net amount is the internal rate of return. We show it two ways: nominal (<code>r × 12</code>) and effective (<code>(1 + r)^12 − 1</code>). A stated APR is accepted if it is within 0.25 percentage points of either.</p>
<h2>Other checks</h2><ul><li>EMI against the stated rate (reducing balance). A gap usually means interest charged on the original amount (flat rate).</li><li>Amount received plus listed charges against the sanctioned amount. A gap is an unexplained deduction.</li><li>GST on fees (assumes 18%), total interest, and the repayment schedule row by row.</li><li>Items from the RBI circular on Key Facts Statements dated 15 April 2024: proposal number, validity of at least 3 working days, APR and schedule shown, third-party charges shown separately, and a cooling-off period of at least one day for digital loans.</li></ul>
<h2>Limits</h2><ul><li>Equal monthly instalments only. Step-up or step-down EMIs, moratoriums and part-payments are skipped.</li><li>Floating-rate loans are checked at the rate on the document.</li><li>A broken first period (first EMI not exactly one month later) is not modelled.</li><li>Document reading can misread numbers. That is why you confirm every value before the checks run.</li><li>We could not open the RBI illustrative APR annex, so the exact RBI convention is unverified. Both common conventions are accepted instead.</li></ul>
<h2>Source</h2><p><a href="https://www.rbi.org.in/scripts/FS_Notification.aspx?Id=12663" rel="noopener">RBI, Key Facts Statement for Loans and Advances, 15 April 2024</a></p><p class="mute">${T.DISCLAIMER.en}</p></div>`;

async function render() {
  const r = route(), app = $("#app"); sync();
  const body = r === "b" ? await benchView() : r === "m" ? methodView() : checkView();
  app.innerHTML = `<header class="top"><a class="brand" href="#/" aria-label="KFSCheck home">${LOGO}<span>KFSCheck</span></a><nav class="tabs glassbar" aria-label="Main"><a href="#/" ${r === "c" ? 'aria-current="page"' : ""}>Check</a><a href="#/benchmark" ${r === "b" ? 'aria-current="page"' : ""}>Benchmark</a><a href="#/method" ${r === "m" ? 'aria-current="page"' : ""}>Method</a></nav></header><main class="page">${body}</main><div id="toast" role="status" aria-live="polite"></div>`;
  morph(); document.title = (r === "b" ? "Benchmark | " : r === "m" ? "Method | " : "") + "KFSCheck";
}
async function extract(payload) {
  sync(); S.busy = true; S.msg = ""; await render();
  try {
    let r, j;
    if (S.key) {
      const parts = KFSX.buildParts(payload); if (!parts) throw new Error("bad input");
      r = await fetch(KFSX.url(), { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": S.key }, body: JSON.stringify(KFSX.buildBody(parts)) });
      const g = await r.json().catch(() => ({})), raw = r.ok ? KFSX.parseText(g) : null;
      j = raw ? K.normalizeExtraction(raw) : { error: r.ok ? "Could not read the document. Try a clearer photo or enter the numbers manually." : r.status === 400 || r.status === 403 ? "Google rejected the key. Check it and try again." : "Google returned an error (" + r.status + ")." };
      if (r.ok && !raw) r = { ok: false, status: 422 };
    } else { r = await fetch("/api/extract", { method: "POST", headers: { "content-type": "application/json", ...(S.code ? { "x-access-code": S.code } : {}) }, body: JSON.stringify(payload) }); j = await r.json().catch(() => ({})); }
    if (!r.ok) { S.needCode = r.status === 401; S.msg = r.status === 401 ? "This site needs an access code." : j.error || "Reading failed. Enter the numbers manually."; }
    else { S.loan = j.loan; S.conf = j.conf; S.sched = rowsToText(j.loan.schedule); S.extracted = true; S.verified = false; S.result = null; S.msg = "Review the values below, fix any errors, then confirm and run the checks."; }
  } catch { S.msg = "Could not reach the server. Enter the numbers manually or try a sample."; }
  S.busy = false; render();
}
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act; sync();
  if (a === "src") { S.src = b.dataset.id; if (S.src === "manual" && !S.extracted && !Object.keys(S.loan).length) S.loan = {}; render(); }
  else if (a === "sample") { const s = K.SAMPLES[b.dataset.id]; S.loan = s.loan(); S.conf = {}; S.extracted = false; S.sched = rowsToText(S.loan.schedule); S.verified = false; S.result = null; S.sampleNote = s.note; render(); }
  else if (a === "verify") { S.verified = !!b.checked; render(); }
  else if (a === "run") { if (!S.verified) return; S.loan.schedule = parseSched(S.sched); S.result = K.check(S.loan); await render(); $("#report")?.scrollIntoView?.({ behavior: "smooth" }); }
  else if (a === "lang") { S.lang = b.dataset.id; render(); }
  else if (a === "offer") { saveCur(); loadCur(+b.dataset.id); S.compare = false; render(); }
  else if (a === "addoffer") { if (S.offers.length < 3) { saveCur(); S.offers.push(fresh(S.offers.length)); loadCur(S.offers.length - 1); S.compare = false; render(); } }
  else if (a === "rmoffer") { if (S.offers.length > 1) { S.offers.splice(S.cur, 1); loadCur(Math.max(0, S.cur - 1)); S.compare = false; render(); } }
  else if (a === "compare") { saveCur(); S.compare = S.offers.filter(o => o.result).length >= 2; render(); }
  else if (a === "back") { S.compare = false; render(); }
  else if (a === "sample-all") { S.offers = Object.values(K.SAMPLES).map(x => { const loan = x.loan(); return { ...fresh(0), name: x.title, loan, sched: rowsToText(loan.schedule), verified: true, result: K.check(loan), sampleNote: x.note }; }); loadCur(0); S.compare = true; render(); }
  else if (a === "byok-save") { const v = ($("#byok") ? $("#byok").value : "").trim(); S.key = v; try { localStorage.removeItem("kfs-key"); sessionStorage.removeItem("kfs-key"); if (v) ($("#byokRemember") && $("#byokRemember").checked ? localStorage : sessionStorage).setItem("kfs-key", v); } catch {} S.msg = v ? "Key saved in this browser." : ""; render(); }
  else if (a === "byok-clear") { S.key = ""; try { localStorage.removeItem("kfs-key"); sessionStorage.removeItem("kfs-key"); } catch {} S.msg = "Key removed."; render(); }
  else if (a === "extract-text") { const t = $("#paste")?.value || ""; S.paste = t; if (!t.trim()) return; const m = K.redact(t); S.msg = m.count ? `Masked ${m.count} personal detail${m.count > 1 ? "s" : ""} before sending.` : ""; await extract({ text: m.text }); }
  else if (a === "copy") {
    const R = S.result, lang = S.lang, text = [R.flags.map(f => "- " + T.describe(f, lang).text).join("\n"), "", "Questions:", ...R.flags.map(f => T.describe(f, lang).question).filter(Boolean).map(q => "- " + q), "", T.DISCLAIMER[lang]].join("\n");
    try { await navigator.clipboard.writeText(text); toast("Copied"); } catch { toast("Copy failed. Select the text manually."); }
  }
});
document.addEventListener("change", e => {
  if (e.target.id === "code") S.code = e.target.value.trim();
  if (e.target.id === "file") {
    const f = e.target.files && e.target.files[0]; if (!f) return; if (f.size > 4.5e6) { S.msg = "That file is too large. Use one under 4 MB."; render(); return; }
    const rd = new FileReader(); rd.onload = () => extract({ mimeType: f.type, data: String(rd.result).split(",")[1] }); rd.readAsDataURL(f);
  }
});
document.addEventListener("pointermove", e => { const b = e.target && e.target.closest && e.target.closest(".btn"); if (b) { const r = b.getBoundingClientRect(); b.style.setProperty("--mx", e.clientX - r.left + "px"); b.style.setProperty("--my", e.clientY - r.top + "px"); } });
addEventListener("hashchange", render);
render();
})();
