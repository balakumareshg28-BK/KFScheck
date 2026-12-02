import { mkdirSync, writeFileSync } from "node:fs";
import { generate } from "./generate.mjs";

const docs = generate(2026), by = t => docs.filter(d => d.type === t), picked = [...by("clean").slice(0, 8)];
const types = [...new Set(docs.map(d => d.type))].filter(t => t !== "clean");
for (const t of types) picked.push(by(t)[0]);
for (const t of ["apr_underreport", "hidden_charge", "flat_rate_emi", "gst_error", "emi_altered"]) picked.push(by(t)[1]);
const LEVELS = ["clean", "medium", "rough"];
const set = picked.map((d, i) => ({ ...d, id: d.id, level: LEVELS[i % 3], style: i % 2 ? "B" : "A", file: `${d.id}.pdf` }));
mkdirSync(new URL("./extraction-set/", import.meta.url), { recursive: true });
writeFileSync(new URL("./extraction-set/docs.json", import.meta.url), JSON.stringify(set));
console.log(set.length + " documents in the extraction set");
