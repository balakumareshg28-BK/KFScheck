import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs";

const src = f => fs.readFileSync(new URL("../web/assets/" + f, import.meta.url), "utf8");
const bench = fs.readFileSync(new URL("../web/benchmark.json", import.meta.url), "utf8");
async function boot(hash = "") {
  const el = { innerHTML: "" }, on = {}, win = {};
  const ctx = { console, URL, Date, Math, JSON, Array, Object, Number, String, Promise, setTimeout: () => 0, navigator: {}, location: { hash },
    fetch: async u => String(u).includes("extraction") ? ({ ok: false }) : ({ ok: true, json: async () => JSON.parse(bench) }), addEventListener: (t, f) => win[t] = f,
    document: { querySelector: s => s === "#app" ? el : null, addEventListener: (t, f) => on[t] = f, title: "" } };
  vm.createContext(ctx); for (const f of ["engine.js", "messages.js", "extract.js", "app.js"]) vm.runInContext(src(f), ctx);
  const tick = () => new Promise(r => setImmediate(r));
  const click = async (act, extra = {}) => { await on.click({ target: { closest: () => ({ dataset: { act, ...extra.dataset }, checked: extra.checked }) } }); await tick(); };
  await tick(); return { el, click, goto: async h => { ctx.location.hash = h; await win.hashchange(); await tick(); } };
}
test("check page renders sources and the form", async () => {
  const { el } = await boot(); for (const s of ["Try a sample", "Upload a photo or PDF", "Amount you receive", "Run checks"]) assert.ok(el.innerHTML.includes(s), s);
});
test("a sample must be confirmed before checks run, then the report appears in English and Tamil", async () => {
  const { el, click } = await boot();
  await click("sample", { dataset: { id: "hidden" } }); await click("run"); assert.ok(!el.innerHTML.includes('id="report"'));
  await click("verify", { checked: true }); await click("run");
  for (const s of ["serious issue", "is not explained", "Questions to ask the lender", "RBI KFS checklist"]) assert.ok(el.innerHTML.includes(s), s);
  await click("lang", { dataset: { id: "ta" } }); assert.ok(el.innerHTML.includes("வேறுபாடு") && el.innerHTML.includes("கடன் வழங்குநரிடம்"));
});
test("a clean sample reports no issues", async () => {
  const { el, click } = await boot(); await click("sample", { dataset: { id: "honest" } }); await click("verify", { checked: true }); await click("run");
  assert.ok(el.innerHTML.includes("No issues found"));
});
test("benchmark and method pages render", async () => {
  const { el, goto } = await boot(); await goto("#/benchmark"); assert.ok(el.innerHTML.includes("Confusion matrix") && el.innerHTML.includes("Read this first"));
  await goto("#/method"); assert.ok(el.innerHTML.includes("The formula") && el.innerHTML.includes("Limits"));
});
test("three offers can be compared side by side, in Tamil too", async () => {
  const { el, click } = await boot(); await click("sample-all");
  for (const s of ["Compare offers", "has the lowest calculated APR", "APR we calculate", "Cost of borrowing", "Best"]) assert.ok(el.innerHTML.includes(s), s);
  await click("lang", { dataset: { id: "ta" } }); assert.ok(el.innerHTML.includes("சலுகைகளின் ஒப்பீடு"));
  await click("back"); assert.ok(el.innerHTML.includes("Lender or offer name"));
});
test("offers can be added, switched and compared after running checks", async () => {
  const { el, click } = await boot();
  await click("sample", { dataset: { id: "honest" } }); await click("verify", { checked: true }); await click("run");
  await click("addoffer"); assert.ok(el.innerHTML.includes("Offer B") && !el.innerHTML.includes('id="report"'));
  await click("sample", { dataset: { id: "flat" } }); await click("verify", { checked: true }); await click("run");
  await click("compare"); assert.ok(el.innerHTML.includes("Compare offers") && el.innerHTML.includes("Offer A") && el.innerHTML.includes("Offer B"));
});
test("benchmark page explains that the extraction benchmark has not been run", async () => {
  const { el, goto } = await boot(); await goto("#/benchmark"); assert.ok(el.innerHTML.includes("Extraction benchmark") && el.innerHTML.includes("Not run yet"));
});

test("header shows the logo and glass tab bar", async () => {
  const { el } = await boot(); assert.ok(el.innerHTML.includes('class="logo"') && el.innerHTML.includes("tabs glassbar") && el.innerHTML.includes("seg glassbar"));
});
