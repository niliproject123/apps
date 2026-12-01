// One service: serves the app (public/index.html) and relays AI calls to Claude, ChatGPT or Gemini.
// Each person brings their own API key: the app keeps it on the device and sends it with every request.
// The server uses it for that request only and never stores or logs it.
// No database, no login. All pages, notes and chats live in the phone's browser (IndexedDB).
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { GoogleGenAI, type Content, type Part } from "@google/genai";

const env = process.env;
const PORT = Number(env.PORT || 8080);
const RATE_PER_HOUR = Number(env.RATE_PER_HOUR || 300); // per IP
const MAX_BODY = 30 * 1024 * 1024;
const MAX_IMAGES = 4, MAX_IMAGES_TOTAL = 16; // per turn / per request (a chat resends its earlier crops)

type Provider = "anthropic" | "openai" | "google";
type Kind = "transcribe" | "chat";
const PROVIDERS: Provider[] = ["anthropic", "openai", "google"];
const DEFAULT_MODEL: Record<Provider, string> = { anthropic: "claude-opus-5-5", openai: "gpt-5", google: "gemini-pro-latest" };

const PAGE = path.resolve("public/index.html");
// the app's version: a counter in /VERSION, raised with every push; the open app compares it with the server's to know it is out of date
const APP_VERSION = (() => { try { return fs.readFileSync(path.resolve("VERSION"), "utf8").trim() || "0"; } catch { return "0"; } })();
const VSCRIPT = `<script>window.__V=${JSON.stringify(APP_VERSION)}</script>`;
// public/index.html is written like a claude.ai artifact (no <head>), so the server adds the document shell a phone needs.
const SHELL_HEAD = '<!doctype html><html lang="en" dir="ltr"><head><meta charset="utf-8"><title>Limud</title>' +
  '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
  '<meta name="theme-color" content="#F3F5F8" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#0D121A" media="(prefers-color-scheme: dark)">' +
  '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Limud">' +
  '<link rel="manifest" href="/manifest.webmanifest?v=3"><link rel="icon" type="image/png" href="/icons/icon-192.png"><link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">' +
  '<script>if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}))</script>' +
  '<style>*,*::before,*::after{box-sizing:border-box}html,body{margin:0}</style></head><body>';

// installable app (PWA): manifest, service worker and icons, served from public/
const STATIC: Record<string, string> = {
  "/manifest.webmanifest": "application/manifest+json", "/sw.js": "text/javascript; charset=utf-8",
  "/icons/icon-192.png": "image/png", "/icons/icon-512.png": "image/png", "/icons/maskable-512.png": "image/png", "/icons/apple-touch-icon.png": "image/png",
};

/* ---------- small helpers ---------- */
const json = (res: http.ServerResponse, code: number, body: unknown) => {
  res.writeHead(code, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(body));
};
const ipOf = (req: http.IncomingMessage) => String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim() || req.socket.remoteAddress || "?";
const header = (req: http.IncomingMessage, name: string) => String(req.headers[name] ?? "").trim();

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

/** The caller's provider, key and model, from the request headers. */
function credentials(req: http.IncomingMessage): { provider: Provider; key: string; model: string } | { error: string } {
  const provider = header(req, "x-ai-provider") as Provider;
  if (!PROVIDERS.includes(provider)) return { error: "bad_request" };
  const key = header(req, "x-ai-key");
  if (!key) return { error: "no_key" };
  if (key.length > 400 || !/^[\x21-\x7e]+$/.test(key)) return { error: "bad_key" };
  const model = header(req, "x-ai-model");
  if (model && !/^[\w.:\-/]{1,120}$/.test(model)) return { error: "bad_request" };
  return { provider, key, model: model || DEFAULT_MODEL[provider] };
}

/* ---------- the app's request, in a provider-neutral form ---------- */
type Turn = { role: "user" | "assistant"; text: string; images: string[] };
type Req = { kind: Kind; turns: Turn[] };

/** Validates the page's request: consecutive same-role turns merged, the last turn is the user's.
 *  Images ride on the user turn they belong to (a chat resends every earlier crop: the APIs keep no memory between calls);
 *  the top-level `images` go on the last user turn, right before its text. */
function parseRequest(body: unknown): Req | null {
  const b = body as { kind?: unknown; messages?: unknown; images?: unknown };
  const kind = b?.kind === "transcribe" ? "transcribe" : b?.kind === "chat" ? "chat" : null;
  if (!kind || !Array.isArray(b.messages) || !b.messages.length || b.messages.length > 200) return null;
  type In = { role: "user" | "assistant"; content: string; images?: unknown };
  const msgs = b.messages as In[];
  if (!msgs.every(t => (t?.role === "user" || t?.role === "assistant") && typeof t.content === "string" && t.content.length <= 400_000)) return null;
  const okImgs = (a: unknown): a is string[] => Array.isArray(a) && a.length <= MAX_IMAGES && a.every(i => typeof i === "string" && /^[A-Za-z0-9+/=]+$/.test(i));
  const images = b.images == null ? [] : b.images;
  if (!okImgs(images) || !msgs.every(t => t.images == null || (t.role === "user" && okImgs(t.images)))) return null;
  if (images.length + msgs.reduce((n, t) => n + ((t.images as string[] | undefined)?.length ?? 0), 0) > MAX_IMAGES_TOTAL) return null;

  const turns: Turn[] = [];
  for (const m of msgs) {
    const imgs = (m.images as string[] | undefined) ?? [];
    if (!m.content.trim() && !imgs.length) continue;
    const last = turns[turns.length - 1];
    if (last && last.role === m.role) { last.images.push(...imgs); last.text = [last.text, m.content].filter(s => s.trim()).join("\n\n"); }
    else turns.push({ role: m.role, text: m.content.trim() ? m.content : "", images: [...imgs] });
  }
  const last = turns[turns.length - 1];
  if (!last || last.role !== "user") return null;
  last.images.push(...images);
  return { kind, turns };
}

/* ---------- errors, the same codes for every provider ---------- */
function errorCode(e: unknown): string {
  const status = (e as { status?: number })?.status;
  const msg = e instanceof Error ? e.message : String(e);
  if ((e as { name?: string })?.name === "AbortError" || e instanceof Anthropic.APIUserAbortError || e instanceof OpenAI.APIUserAbortError) return "cancelled";
  if (status === 401 || status === 403) return "bad_key";
  if (status === 429) return /quota|billing|credit/i.test(msg) ? "no_credit" : "rate_limited";
  if (status === 404) return "bad_model";
  if (status === 400 || status === 413) {
    if (/api[_ ]?key|credential/i.test(msg)) return "bad_key";
    if (/credit balance|billing/i.test(msg)) return "no_credit";
    return /too large|too long|exceed|context length|maximum context/i.test(msg) ? "prompt_too_large" : /image/i.test(msg) ? "image_rejected" : "failed";
  }
  return "failed";
}

type Out = { send: (o: unknown) => void; text: (d: string) => void; signal: AbortSignal };
type Result = { truncated: boolean; refused: boolean; sources: Map<string, string> };

/* ---------- Claude ---------- */
// newer Claude models: web tools with dynamic filtering, effort, refusal fallbacks; anything older is retried plain on a 400
const CLAUDE_NEW = /^claude-(fable|mythos|opus-5|sonnet-5|opus-4-[6-9]|sonnet-4-6)/;
const CLAUDE_FALLBACK = /^claude-(fable-5-[12]|opus-5-5|opus-5$|sonnet-5-5)/;
async function viaClaude(key: string, model: string, r: Req, out: Out): Promise<Result> {
  const client = new Anthropic({ apiKey: key, maxRetries: 2 });
  type Block = Anthropic.Beta.Messages.BetaContentBlockParam;
  const img = (data: string): Block => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data } });
  const messages: Anthropic.Beta.Messages.BetaMessageParam[] = r.turns.map(t => ({
    role: t.role,
    content: [...t.images.map(img), ...(t.text ? [{ type: "text", text: t.text } as Block] : [])],
  }));
  // chats resend the page context every turn: cache the first block and the conversation so far
  if (r.kind === "chat") {
    const first = messages[0].content as Block[], last = messages[messages.length - 1].content as Block[];
    if (first.length > 1 && first[0].type === "text") (first[0] as Anthropic.Beta.Messages.BetaTextBlockParam).cache_control = { type: "ephemeral" };
    const end = last[last.length - 1];
    if (messages.length > 1 && end && (end.type === "text" || end.type === "image")) (end as Anthropic.Beta.Messages.BetaTextBlockParam).cache_control = { type: "ephemeral" };
  }
  const isNew = CLAUDE_NEW.test(model);
  const tools: Anthropic.Beta.Messages.BetaToolUnion[] | undefined = r.kind === "chat" ? [
    isNew ? { type: "web_search_20260209", name: "web_search", max_uses: 5 } : { type: "web_search_20250305", name: "web_search", max_uses: 5 },
    isNew ? { type: "web_fetch_20260209", name: "web_fetch", max_uses: 5, max_content_tokens: 60000 } : { type: "web_fetch_20250910", name: "web_fetch", max_uses: 5, max_content_tokens: 60000 },
  ] : undefined;
  const sources = new Map<string, string>();
  let msg!: Anthropic.Beta.Messages.BetaMessage, sent = false, prev = "", plain = false;
  for (let round = 0; round < 4; round++) { // a long search can pause the turn; we resume it with what it has so far
    const stream = client.beta.messages.stream({
      model,
      max_tokens: 32000,
      ...(plain ? {} : {
        ...(CLAUDE_FALLBACK.test(model) ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
        ...(isNew ? { output_config: { effort: "medium" as const } } : {}),
        ...(tools ? { tools } : {}),
      }),
      messages,
    }, { signal: out.signal });
    stream.on("streamEvent", ev => {
      if (ev.type !== "content_block_start") return;
      if (ev.content_block.type === "text" && sent && prev !== "text") out.text("\n\n"); // text after a search starts a new paragraph
      prev = ev.content_block.type;
    });
    stream.on("text", d => { sent = true; out.text(d); });
    try { msg = await stream.finalMessage(); }
    catch (e) { // an older model, or web tools turned off for the organization: answer with a plain request rather than fail
      if (!plain && round === 0 && !sent && e instanceof Anthropic.BadRequestError && errorCode(e) === "failed") { plain = true; round--; continue; }
      throw e;
    }
    for (const b of msg.content) {
      if (b.type === "text") for (const c of b.citations ?? []) if ("url" in c && c.url) sources.set(c.url, ("title" in c && c.title) || c.url);
      if (b.type === "web_fetch_tool_result" && b.content.type === "web_fetch_result") sources.set(b.content.url, b.content.content.title || b.content.url);
    }
    if (msg.stop_reason !== "pause_turn") break;
    messages.push({ role: "assistant", content: msg.content as Anthropic.Beta.Messages.BetaContentBlockParam[] });
  }
  return { truncated: msg.stop_reason === "max_tokens", refused: msg.stop_reason === "refusal", sources };
}

/* ---------- ChatGPT ---------- */
async function viaOpenAI(key: string, model: string, r: Req, out: Out): Promise<Result> {
  const client = new OpenAI({ apiKey: key, maxRetries: 2 });
  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = r.turns.map(t => t.role === "assistant"
    ? { role: "assistant", content: t.text }
    : { role: "user", content: [
        ...t.images.map(d => ({ type: "image_url" as const, image_url: { url: `data:image/jpeg;base64,${d}`, detail: "high" as const } })),
        ...(t.text ? [{ type: "text" as const, text: t.text }] : []),
      ] });
  const stream = await client.chat.completions.create({ model, messages, stream: true }, { signal: out.signal });
  let finish: string | null = null;
  for await (const chunk of stream) {
    const c = chunk.choices[0];
    if (c?.delta?.content) out.text(c.delta.content);
    if (c?.finish_reason) finish = c.finish_reason;
  }
  return { truncated: finish === "length", refused: finish === "content_filter", sources: new Map() };
}

/* ---------- Gemini ---------- */
async function viaGemini(key: string, model: string, r: Req, out: Out): Promise<Result> {
  const ai = new GoogleGenAI({ apiKey: key });
  const contents: Content[] = r.turns.map(t => ({
    role: t.role === "assistant" ? "model" : "user",
    parts: [...t.images.map((data): Part => ({ inlineData: { mimeType: "image/jpeg", data } })), ...(t.text ? [{ text: t.text }] : [])],
  }));
  const sources = new Map<string, string>();
  let finish = "", sent = false;
  for (const search of r.kind === "chat" ? [true, false] : [false]) { // questions may search Google; retried without it if the model can't
    try {
      const stream = await ai.models.generateContentStream({
        model, contents,
        config: { abortSignal: out.signal, ...(search ? { tools: [{ googleSearch: {} }] } : {}) },
      });
      for await (const chunk of stream) {
        const t = chunk.text; if (t) { sent = true; out.text(t); }
        const c = chunk.candidates?.[0];
        if (c?.finishReason) finish = String(c.finishReason);
        for (const g of c?.groundingMetadata?.groundingChunks ?? []) if (g.web?.uri) sources.set(g.web.uri, g.web.title || g.web.uri);
      }
      break;
    } catch (e) {
      if (search && !sent && (e as { status?: number }).status === 400 && errorCode(e) === "failed") continue;
      throw e;
    }
  }
  return { truncated: finish === "MAX_TOKENS", refused: /SAFETY|PROHIBITED|BLOCKLIST|RECITATION/.test(finish), sources };
}

/* ---------- POST /api/ai : streams NDJSON lines {"d":delta} … then {"done":true,"truncated":bool} or {"error":code} ---------- */
async function ai(req: http.IncomingMessage, res: http.ServerResponse) {
  if (!allowed(ipOf(req))) return json(res, 429, { error: "rate_limited" });
  const who = credentials(req);
  if ("error" in who) return json(res, who.error === "no_key" ? 401 : 400, { error: who.error });
  let parsed;
  try { parsed = parseRequest(JSON.parse(await readBody(req))); }
  catch (e) { return json(res, 400, { error: (e as { code?: string }).code ?? "bad_request" }); }
  if (!parsed) return json(res, 400, { error: "bad_request" });

  const ctl = new AbortController();
  res.on("close", () => { if (!res.writableEnded) ctl.abort(); });
  res.writeHead(200, { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" });
  const send = (o: unknown) => res.write(JSON.stringify(o) + "\n");
  const out: Out = { send, text: d => send({ d }), signal: ctl.signal };
  try {
    const run = who.provider === "anthropic" ? viaClaude : who.provider === "openai" ? viaOpenAI : viaGemini;
    const r = await run(who.key, who.model, parsed, out);
    if (r.sources.size && !r.refused) send({ d: "\n\n**Sources:**\n\n" + [...r.sources].slice(0, 8).map(([u, t]) => `- ${t.replace(/\s+/g, " ").slice(0, 120)} ${u}`).join("\n") });
    if (r.refused) send({ error: "refused" });
    else send({ done: true, truncated: r.truncated });
  } catch (e) {
    if (!ctl.signal.aborted) { // the key never goes to the log, nor the provider's message about it
      const code = errorCode(e);
      console.error(`${who.provider}/${who.model}: ${code}`, code === "bad_key" ? "" : (e instanceof Error ? e.message : String(e)).split(who.key).join("***").slice(0, 300));
      send({ error: code });
    }
  }
  res.end();
}

/* ---------- GET /api/models : checks the key and lists the models it can use ---------- */
async function models(req: http.IncomingMessage, res: http.ServerResponse) {
  if (!allowed(ipOf(req))) return json(res, 429, { error: "rate_limited" });
  const who = credentials(req);
  if ("error" in who) return json(res, who.error === "no_key" ? 401 : 400, { error: who.error });
  try {
    let list: { id: string; name: string; t: number }[] = [];
    if (who.provider === "anthropic") {
      for await (const m of new Anthropic({ apiKey: who.key, maxRetries: 1 }).models.list()) list.push({ id: m.id, name: m.display_name || m.id, t: Date.parse(m.created_at) || 0 });
    } else if (who.provider === "openai") {
      for await (const m of new OpenAI({ apiKey: who.key, maxRetries: 1 }).models.list()) {
        if (/^(gpt-|o\d|chatgpt-)/.test(m.id) && !/audio|realtime|tts|transcribe|image|search|embed|instruct|codex|moderation|dall|\d{4}-\d\d-\d\d/.test(m.id))
          list.push({ id: m.id, name: m.id, t: m.created || 0 });
      }
    } else {
      for await (const m of await new GoogleGenAI({ apiKey: who.key }).models.list()) {
        const id = (m.name || "").replace(/^models\//, "");
        if (/^gemini/.test(id) && (m.supportedActions ?? []).includes("generateContent") && !/tts|image|embed|live|audio|robotics|computer|native/.test(id))
          list.push({ id, name: m.displayName || id, t: 0 });
      }
    }
    list.sort((a, b) => b.t - a.t || b.id.localeCompare(a.id, "en", { numeric: true }));
    const ids = list.map(m => m.id);
    const pick = who.provider === "anthropic" ? [DEFAULT_MODEL.anthropic, ...ids]
      : who.provider === "openai" ? [...ids.filter(i => /^gpt-\d/.test(i) && !/mini|nano|chat/.test(i)), ...ids]
      : ["gemini-pro-latest", "gemini-flash-latest", ...ids];
    return json(res, 200, { models: list.map(({ id, name }) => ({ id, name })), default: pick.find(i => ids.includes(i)) ?? ids[0] ?? DEFAULT_MODEL[who.provider] });
  } catch (e) {
    return json(res, 200, { error: errorCode(e) });
  }
}

/* ---------- server ---------- */
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://x");
  try {
    if (url.pathname === "/api/health") return json(res, 200, { ok: true, v: APP_VERSION });
    if (url.pathname === "/api/version") { res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" }); return res.end(JSON.stringify({ v: APP_VERSION })); }
    if (url.pathname === "/api/ai" && req.method === "GET") return json(res, 200, { on: true, maxImages: MAX_IMAGES });
    if (url.pathname === "/api/ai" && req.method === "POST") return await ai(req, res);
    if (url.pathname === "/api/models" && req.method === "GET") return await models(req, res);
    if (url.pathname.startsWith("/api/")) return json(res, 404, { error: "not_found" });
    if (url.pathname === "/import" && req.method === "POST") { // the "send to Limud" bookmark posts a page's text here; it goes straight back into the app, nothing is kept
      const f = new URLSearchParams(await readBody(req)), cut = (k: string, n: number) => String(f.get(k) ?? "").slice(0, n);
      const data = JSON.stringify({ t: cut("t", 3_000_000), n: cut("n", 300), u: cut("u", 2000) }).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" });
      return res.end(SHELL_HEAD + VSCRIPT + `<script>window.__IMPORT=${data}</script>` + fs.readFileSync(PAGE, "utf8") + "</body></html>");
    }
    if (req.method !== "GET" && req.method !== "HEAD") return json(res, 405, { error: "method" });
    const type = STATIC[url.pathname];
    if (type) {
      res.writeHead(200, { "content-type": type, "cache-control": url.pathname === "/sw.js" || url.pathname === "/manifest.webmanifest" ? "no-cache" : "public, max-age=86400", "x-content-type-options": "nosniff" });
      return res.end(fs.readFileSync(path.resolve("public" + url.pathname)));
    }
    res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" });
    res.end(SHELL_HEAD + VSCRIPT + fs.readFileSync(PAGE, "utf8") + "</body></html>");
  } catch (e) {
    console.error(e);
    if (!res.headersSent) json(res, 500, { error: "failed" }); else res.end();
  }
});
server.requestTimeout = 0; // long transcriptions stream for minutes
server.listen(PORT, "0.0.0.0", () => console.log(`limud on :${PORT} · version ${APP_VERSION} · keys come from the app (Claude, ChatGPT, Gemini)`));
