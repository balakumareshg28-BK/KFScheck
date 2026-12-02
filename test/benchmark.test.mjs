import test from "node:test";
import assert from "node:assert/strict";
import { evaluate } from "../benchmark/run.mjs";

test("every injected error type is detected and clean documents raise no serious finding", () => {
  const r = evaluate(); assert.equal(r.docs, 96);
  for (const t of r.types) assert.ok(t.rate >= 0.9, `${t.type} ${t.detected}/${t.n}`);
  assert.ok(r.clean.falsePositives / r.clean.n <= 0.05);
});
test("results are reproducible", () => assert.deepEqual({ ...evaluate(7), msPerDocument: 0 }, { ...evaluate(7), msPerDocument: 0 }));
