import engine from "../../web/assets/engine.js";
import X from "../../web/assets/extract.js";

const { normalizeExtraction } = engine;
const MAX_BYTES = 6_000_000;
export const PROMPT = X.PROMPT;


export async function handle(req, env, fetchFn = fetch) {
  const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  if (!env.GEMINI_API_KEY) return json({ error: "AI extraction is not set up on this site. Enter the numbers manually or try a sample." }, 503);
  if (env.KFS_ACCESS_CODE && req.headers.get("x-access-code") !== env.KFS_ACCESS_CODE) return json({ error: "access code required" }, 401);
  if (+(req.headers.get("content-length") || 0) > MAX_BYTES) return json({ error: "file too large (6 MB max)" }, 413);
  let body; try { body = await req.json(); } catch { return json({ error: "invalid JSON" }, 400); }
  const parts = X.buildParts(body);
  if (!parts || (typeof body.data === "string" && body.data.length > MAX_BYTES * 1.4)) return json({ error: "send text, or an image/PDF as base64 with a supported mimeType" }, 415);
  const model = env.GEMINI_MODEL || X.DEFAULT_MODEL;
  let r;
  try {
    r = await fetchFn(X.url(model), { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
      body: JSON.stringify(X.buildBody(parts)) });
  } catch { return json({ error: "could not reach the extraction service" }, 502); }
  if (!r.ok) return json({ error: "extraction service error (" + r.status + ")" }, 502);
  const raw = X.parseText(await r.json());
  if (!raw) return json({ error: "could not read the document. Try a clearer photo or enter the numbers manually." }, 422);
  return json(normalizeExtraction(raw));
}
