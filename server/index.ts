// One service: serves the app (public/index.html) and relays Claude calls so the API key stays on the server.
// No database, no login. All pages, notes and chats live in the phone's browser (IndexedDB).
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";

// Railway variables like "limud-chat" contain a hyphen; `sh` (used by `npm start`) silently drops such names.
// Recover them from the environment of the parent processes (PID 1 still has the original set).
function fullEnv(): NodeJS.ProcessEnv {
  const out: NodeJS.ProcessEnv = {};
  try {
    for (let pid = process.ppid, n = 0; pid > 0 && n < 8; n++) {
      for (const kv of fs.readFileSync(`/proc/${pid}/environ`, "utf8").split("\0")) {
        const i = kv.indexOf("="); if (i > 0 && !(kv.slice(0, i) in out)) out[kv.slice(0, i)] = kv.slice(i + 1);
      }
      pid = Number(fs.readFileSync(`/proc/${pid}/stat`, "utf8").replace(/^.*\)\s+\S+\s+/, "").split(" ")[0]);
    }
    for (const kv of fs.readFileSync("/proc/1/environ", "utf8").split("\0")) {
      const i = kv.indexOf("="); if (i > 0 && !(kv.slice(0, i) in out)) out[kv.slice(0, i)] = kv.slice(i + 1);
    }
  } catch { /* not Linux, or not readable */ }
  return { ...out, ...process.env };
}
const env = fullEnv();
const PORT = Number(env.PORT || 8080);
const MODEL = env.CLAUDE_MODEL || "claude-opus-5-5";
// the app may pick a cheaper model per request; only these names are accepted
const MODELS: Record<string, string> = { opus: MODEL, sonnet: "claude-sonnet-5-5", haiku: "claude-haiku-5-5" };
const RATE_PER_HOUR = Number(env.RATE_PER_HOUR || 150); // per IP, protects the key since there is no login
const MAX_BODY = 30 * 1024 * 1024;
const MAX_IMAGES = 4;

type Kind = "transcribe" | "chat";
type Effort = "low" | "medium" | "high";
// Key names are matched loosely (limud-transcript, LIMUD_TRANSCRIPT, …); each purpose falls back to the other key, then ANTHROPIC_API_KEY.
const norm = (k: string) => k.toLowerCase().replace(/[^a-z0-9]/g, "");
const pick = (...names: string[]) => {
  const want = names.map(norm);
  for (const w of want) for (const [k, v] of Object.entries(env)) if (norm(k) === w && v?.trim()) return v.trim();
  return "";
};
const general = pick("ANTHROPIC_API_KEY", "CLAUDE_API_KEY", "limud", "limud-key");
const tKey = pick("limud-transcript", "limud-transcription", "limud-transcribe");
const cKey = pick("limud-chat");
const keyOf: Record<Kind, string> = { transcribe: tKey || general || cKey, chat: cKey || general || tKey };
const effortOf: Record<Kind, Effort> = {
  transcribe: (env.TRANSCRIBE_EFFORT as Effort) || "medium",
  chat: (env.CHAT_EFFORT as Effort) || "medium",
};
const clients: Record<Kind, Anthropic | null> = {
  transcribe: keyOf.transcribe ? new Anthropic({ apiKey: keyOf.transcribe, maxRetries: 2 }) : null,
  chat: keyOf.chat ? new Anthropic({ apiKey: keyOf.chat, maxRetries: 2 }) : null,
};

const PAGE = path.resolve("public/index.html");
// public/index.html is written like a claude.ai artifact (no <head>), so the server adds the document shell a phone needs.
const SHELL_HEAD = '<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
  '<meta name="theme-color" content="#F3F5F8" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#0D121A" media="(prefers-color-scheme: dark)">' +
  '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Limud">' +
  '<style>*,*::before,*::after{box-sizing:border-box}html,body{margin:0}</style></head><body>';

/* ---------- small helpers ---------- */
const json = (res: http.ServerResponse, code: number, body: unknown) => {
  res.writeHead(code, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(body));
};
const ipOf = (req: http.IncomingMessage) => String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim() || req.socket.remoteAddress || "?";

const hits = new Map<string, number[]>();
function allowed(ip: string) {
  const now = Date.now(), recent = (hits.get(ip) ?? []).filter(t => now - t < 3600_000);
  if (recent.length >= RATE_PER_HOUR) { hits.set(ip, recent); return false; }
  recent.push(now); hits.set(ip, recent);
  return true;
}
setInterval(() => { const now = Date.now(); for (const [ip, ts] of hits) if (!ts.some(t => now - t < 3600_000)) hits.delete(ip); }, 600_000).unref();

function readBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => { size += c.length; if (size > MAX_BODY) { reject(Object.assign(new Error("too large"), { code: "prompt_too_large" })); req.destroy(); } else chunks.push(c); });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

type Turn = { role: "user" | "assistant"; content: string };
type Block = Anthropic.Beta.Messages.BetaContentBlockParam;

/** Validates the page's request and builds the Messages API turns (consecutive same-role turns merged, images on the last user turn). */
function buildMessages(body: unknown): { kind: Kind; model: string; messages: Anthropic.Beta.Messages.BetaMessageParam[] } | null {
  const b = body as { kind?: unknown; model?: unknown; messages?: unknown; images?: unknown };
  const model = MODELS[typeof b?.model === "string" ? b.model : "opus"] ?? MODEL;
  const kind = b?.kind === "transcribe" ? "transcribe" : b?.kind === "chat" ? "chat" : null;
  if (!kind || !Array.isArray(b.messages) || !b.messages.length || b.messages.length > 200) return null;
  const turns = b.messages as Turn[];
  if (!turns.every(t => (t?.role === "user" || t?.role === "assistant") && typeof t.content === "string" && t.content.length <= 400_000)) return null;
  const images = Array.isArray(b.images) ? b.images : [];
  if (images.length > MAX_IMAGES || !images.every(i => typeof i === "string" && /^[A-Za-z0-9+/=]+$/.test(i))) return null;

  const out: { role: "user" | "assistant"; content: Block[] }[] = [];
  for (const t of turns) {
    if (!t.content.trim()) continue;
    const last = out[out.length - 1];
    if (last && last.role === t.role) last.content.push({ type: "text", text: t.content });
    else out.push({ role: t.role, content: [{ type: "text", text: t.content }] });
  }
  const last = out[out.length - 1];
  if (!last || last.role !== "user") return null;
  // images go right before the newest text (the question), so the earlier blocks stay identical between turns and can be cached
  last.content.splice(last.content.length - 1, 0, ...images.map((data): Block => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: data as string } })));
  // chats resend the page context (instructions + transcript) every turn: cache it so follow-ups within 5 minutes cost ~10% for that part
  const first = out[0].content[0];
  if (kind === "chat" && out[0].content.length > 1 && first?.type === "text") (first as Anthropic.Beta.Messages.BetaTextBlockParam).cache_control = { type: "ephemeral" };
  return { kind, model, messages: out };
}

function errorCode(e: unknown): string {
  if (e instanceof Anthropic.RateLimitError) return "rate_limited";
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return "bad_key";
  if (e instanceof Anthropic.BadRequestError) return /too large|too long|exceed/i.test(e.message) ? "prompt_too_large" : /image/i.test(e.message) ? "image_rejected" : "failed";
  if (e instanceof Anthropic.APIUserAbortError) return "cancelled";
  return "failed";
}

/* ---------- POST /api/ai : streams NDJSON lines {"d":delta} … then {"done":true,"truncated":bool} or {"error":code} ---------- */
async function ai(req: http.IncomingMessage, res: http.ServerResponse) {
  if (!allowed(ipOf(req))) return json(res, 429, { error: "rate_limited" });
  let parsed;
  try { parsed = buildMessages(JSON.parse(await readBody(req))); }
  catch (e) { return json(res, 400, { error: (e as { code?: string }).code ?? "bad_request" }); }
  if (!parsed) return json(res, 400, { error: "bad_request" });
  const client = clients[parsed.kind];
  if (!client) return json(res, 503, { error: "ai_off" });

  const ctl = new AbortController();
  res.on("close", () => { if (!res.writableEnded) ctl.abort(); });
  res.writeHead(200, { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" });
  const send = (o: unknown) => res.write(JSON.stringify(o) + "\n");
  try {
    const haiku = parsed.model.startsWith("claude-haiku");
    const stream = client.beta.messages.stream({
      model: parsed.model,
      max_tokens: 32000,
      // a safety decline is retried on a fallback model inside the same call (Haiku has no server-side fallback)
      ...(haiku ? {} : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }),
      output_config: { effort: effortOf[parsed.kind] },
      messages: parsed.messages,
    }, { signal: ctl.signal });
    stream.on("text", d => send({ d }));
    const msg = await stream.finalMessage();
    if (msg.stop_reason === "refusal") send({ error: "refused" });
    else send({ done: true, truncated: msg.stop_reason === "max_tokens" });
  } catch (e) {
    if (!ctl.signal.aborted) { console.error("claude:", e instanceof Error ? e.message : e); send({ error: errorCode(e) }); }
  }
  res.end();
}

/* ---------- server ---------- */
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://x");
  try {
    if (url.pathname === "/api/health") return json(res, 200, { ok: true });
    if (url.pathname === "/api/ai" && req.method === "GET") return json(res, 200, { on: !!(clients.chat && clients.transcribe), maxImages: MAX_IMAGES, reason: clients.chat ? undefined : "no_key" });
    if (url.pathname === "/api/ai" && req.method === "POST") return await ai(req, res);
    if (url.pathname.startsWith("/api/")) return json(res, 404, { error: "not_found" });
    if (req.method !== "GET" && req.method !== "HEAD") return json(res, 405, { error: "method" });
    res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" });
    res.end(SHELL_HEAD + fs.readFileSync(PAGE, "utf8") + "</body></html>");
  } catch (e) {
    console.error(e);
    if (!res.headersSent) json(res, 500, { error: "failed" }); else res.end();
  }
});
server.requestTimeout = 0; // long transcriptions stream for minutes
server.listen(PORT, "0.0.0.0", () =>
  console.log(`book-study on :${PORT} · model=${MODEL} · transcribeKey=${keyOf.transcribe ? "ok" : "MISSING"} · chatKey=${keyOf.chat ? "ok" : "MISSING"}` +
    ` · key-like variables seen: ${Object.keys(env).filter(k => /limud|anthropic_api|api_?key/i.test(k)).join(", ") || "none"}`));
