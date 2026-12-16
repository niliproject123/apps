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
const MAX_IMAGES = 4, MAX_IMAGES_TOTAL = 16; // per turn / per request (a chat resends its earlier crops)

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
// the app's version: a counter in /VERSION, raised with every push; the open app compares it with the server's to know it is out of date
const APP_VERSION = (() => { try { return fs.readFileSync(path.resolve("VERSION"), "utf8").trim() || "0"; } catch { return "0"; } })();
const VSCRIPT = `<script>window.__V=${JSON.stringify(APP_VERSION)}</script>`;
// public/index.html is written like a claude.ai artifact (no <head>), so the server adds the document shell a phone needs.
const SHELL_HEAD = '<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
  '<meta name="theme-color" content="#F3F5F8" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#0D121A" media="(prefers-color-scheme: dark)">' +
  '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Limud">' +
  '<link rel="manifest" href="/manifest.webmanifest?v=2"><link rel="icon" type="image/png" href="/icons/icon-192.png"><link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">' +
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

/* ---------- usage stats: anonymous counts per day, kept on the Railway volume ---------- */
// Visitors are counted by a random id the app keeps in the browser (no names, no IPs stored).
const STATS_DIR = env.STATS_DIR || env.RAILWAY_VOLUME_MOUNT_PATH || "/data";
const STATS_FILE = path.join(STATS_DIR, "stats.json");
const STATS_KEY = env.STATS_KEY || "";
type Tok = { n: number; i: number; o: number; cr: number; cw: number; w: number }; // requests, input, output, cache-read, cache-write tokens, web searches
type Day = { visitors: string[]; loads: number; ai: Record<string, number>; errors: number; tok?: Record<string, Tok>; users?: Record<string, Record<string, Tok>> };
type Stats = { since: string; visitors: string[]; days: Record<string, Day> };
let stats: Stats = { since: new Date().toISOString(), visitors: [], days: {} };
let statsOk = false, statsDirty = false;
try { stats = JSON.parse(fs.readFileSync(STATS_FILE, "utf8")); statsOk = true; }
catch (e) { statsOk = fs.existsSync(STATS_DIR); if ((e as NodeJS.ErrnoException).code !== "ENOENT") console.error("stats: can't read", STATS_FILE, e); }
const dayKey = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date()); // 2026-11-18
const today = () => (stats.days[dayKey()] ||= { visitors: [], loads: 0, ai: {}, errors: 0 });
const visitorSets = new Map<string, Set<string>>(); // fast lookups; the arrays are what's saved
const setOf = (key: string, arr: string[]) => { let s = visitorSets.get(key); if (!s) visitorSets.set(key, s = new Set(arr)); return s; };
function countVisit(id: string) {
  const d = today(); d.loads++;
  if (/^[a-z0-9]{6,32}$/.test(id)) {
    const day = setOf("day:" + dayKey(), d.visitors); if (!day.has(id)) { day.add(id); d.visitors.push(id); }
    const all = setOf("all", stats.visitors); if (!all.has(id)) { all.add(id); stats.visitors.push(id); }
  }
  statsDirty = true;
}
const newTok = (): Tok => ({ n: 0, i: 0, o: 0, cr: 0, cw: 0, w: 0 });
const addTok = (t: Tok, u: Tok) => { t.n += u.n; t.i += u.i; t.o += u.o; t.cr += u.cr; t.cw += u.cw; t.w += u.w; };
const tokTotal = (t: Tok) => t.i + t.o + t.cr + t.cw;
/** Counts one request. `u` = tokens used (summed over the call's rounds), `vid` = the browser's random id (anonymous). */
function countAI(kind: string, model: string, ok: boolean, u?: Tok, vid = "") {
  const d = today(), k = `${kind}:${model.replace(/^claude-/, "")}`;
  d.ai[k] = (d.ai[k] || 0) + 1; if (!ok) d.errors++;
  if (u) {
    addTok((d.tok ||= {})[k] ||= newTok(), u);
    if (/^[a-z0-9]{6,32}$/.test(vid)) addTok(((d.users ||= {})[vid] ||= {})[k] ||= newTok(), u); // per "kind:model", so each user's cost can be priced
  }
  statsDirty = true;
}
/* ---------- price estimate (USD per million tokens; web searches per 1000). Estimate only: Haiku's long-prompt (>100K) rate is not applied. ---------- */
const WEB_PER_1000 = Number(env.WEB_SEARCH_PER_1000 || 10);
const PRICE: Record<string, { i: number; o: number }> = { opus: { i: 4, o: 20 }, sonnet: { i: 2, o: 10 }, haiku: { i: 0.1, o: 0.5 } };
/** Estimated dollars for tokens used on a "kind:model" key (cache read = 0.1x input, 5-minute cache write = 1.25x input). */
function costOf(key: string, t: Tok): number {
  const p = PRICE[key.split(":")[1]?.split("-")[0] ?? "opus"] ?? PRICE.opus;
  return (t.i * p.i + t.o * p.o + t.cr * p.i * 0.1 + t.cw * p.i * 1.25) / 1e6 + t.w * WEB_PER_1000 / 1000;
}
const dayCost = (d: Day) => Object.entries(d.tok ?? {}).reduce((n, [k, t]) => n + costOf(k, t), 0);
function saveStats() {
  if (!statsDirty) return; statsDirty = false;
  try { fs.mkdirSync(STATS_DIR, { recursive: true }); fs.writeFileSync(STATS_FILE + ".tmp", JSON.stringify(stats)); fs.renameSync(STATS_FILE + ".tmp", STATS_FILE); statsOk = true; }
  catch (e) { statsOk = false; console.error("stats: can't write", STATS_FILE, (e as Error).message); }
}
setInterval(saveStats, 15_000).unref();
for (const sig of ["SIGTERM", "SIGINT"] as const) process.on(sig, () => { saveStats(); process.exit(0); });

/** Everything the stats page and /stats.json show: tokens and estimated cost per type+model, and per anonymous visitor (the random browser id, shown only as a rank). */
function analyze() {
  const byKey: Record<string, Tok> = {}, byUser: Record<string, Record<string, Tok>> = {}, userDays: Record<string, number> = {};
  for (const d of Object.values(stats.days)) {
    for (const [k, t] of Object.entries(d.tok ?? {})) addTok(byKey[k] ||= newTok(), t);
    for (const [v, keys] of Object.entries(d.users ?? {})) { userDays[v] = (userDays[v] || 0) + 1; for (const [k, t] of Object.entries(keys)) addTok((byUser[v] ||= {})[k] ||= newTok(), t); }
  }
  const grand = newTok(); for (const t of Object.values(byKey)) addTok(grand, t);
  const users = Object.entries(byUser).map(([v, keys]) => {
    const all = newTok(), k: Record<string, Tok> = {}; let cost = 0;
    for (const [key, t] of Object.entries(keys)) { addTok(all, t); addTok(k[key.split(":")[0]] ||= newTok(), t); cost += costOf(key, t); }
    return { v, k, all, cost, total: tokTotal(all) };
  }).sort((a, b) => b.cost - a.cost);
  const grandTotal = users.reduce((n, u) => n + u.total, 0) || 1, costAll = Object.entries(byKey).reduce((n, [k, t]) => n + costOf(k, t), 0) || 0;
  const topN = Math.max(1, Math.ceil(users.length / 10)), topShare = users.slice(0, topN).reduce((n, u) => n + u.cost, 0) / (users.reduce((n, u) => n + u.cost, 0) || 1);
  const sorted = users.map(u => u.cost).sort((a, b) => a - b), median = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0; // median cost per user
  const buckets: [string, number, number][] = [["בקשה אחת", 1, 1], ["2–5", 2, 5], ["6–20", 6, 20], ["21+", 21, 1e9]];
  const tokToday = Object.values(today().tok ?? {}).reduce((n, t) => n + tokTotal(t), 0);
  return { byKey, users, userDays, grand, grandTotal, topN, topShare, median, buckets, tokToday, costAll, costToday: dayCost(today()) };
}

function statsPage(): string {
  const days = Object.keys(stats.days).sort().reverse().slice(0, 60);
  const sum = (d: Day) => Object.values(d.ai).reduce((a, b) => a + b, 0);
  const tot = Object.values(stats.days).reduce((t, d) => ({ loads: t.loads + d.loads, ai: t.ai + sum(d) }), { loads: 0, ai: 0 });
  const cell = (d: Day) => Object.entries(d.ai).sort().map(([k, n]) => `${k.replace("transcribe", "תמלול").replace("chat", "שאלה")} ${n}`).join("<br>") || "–";
  const fmt = (n: number) => n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e3 ? (n / 1e3).toFixed(1) + "K" : String(n);
  const heb = (k: string) => k.replace("transcribe", "תמלול").replace("chat", "שאלה");
  const { byKey, users, userDays, grand, grandTotal, topN, topShare, median, buckets, tokToday, costAll, costToday } = analyze();
  const usd = (n: number) => "$" + (n >= 100 ? n.toFixed(0) : n >= 1 ? n.toFixed(2) : n.toFixed(3));
  const esc = (x: string) => x.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
  return `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Limud · סטטיסטיקה</title>
<style>:root{--bg:#F3F5F8;--s:#fff;--ink:#131A25;--mut:#5B6576;--line:#D7DDE6;--acc:#1C4D9E}
@media (prefers-color-scheme:dark){:root{--bg:#0D121A;--s:#161D28;--ink:#E7ECF3;--mut:#97A2B3;--line:#2A3443;--acc:#86ABEE}}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.45 system-ui,sans-serif;padding:16px}
.k{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:12px 0 18px}
.k div{background:var(--s);border:1px solid var(--line);border-radius:14px;padding:12px}.k b{display:block;font-size:28px;color:var(--acc)}
h2{font-size:17px;margin:20px 0 8px}table{width:100%;border-collapse:collapse;background:var(--s);border:1px solid var(--line);border-radius:14px;overflow:hidden;font-size:14px}
th,td{padding:8px 10px;border-bottom:1px solid var(--line);text-align:start;vertical-align:top}th{color:var(--mut);font-weight:600}
td.n{font-variant-numeric:tabular-nums}p{color:var(--mut);font-size:13px}</style></head><body>
<h1 style="margin:0">Limud · סטטיסטיקה</h1>
${statsOk ? "" : `<p style="color:#B3261E"><b>לא נשמר לדיסק:</b> התיקייה ${esc(STATS_DIR)} לא זמינה, הספירה תתאפס בפריסה הבאה. בדוק שה-Volume מחובר בנתיב הזה.</p>`}
<div class="k"><div><b>${stats.visitors.length}</b>מבקרים (סה״כ)</div><div><b>${tot.loads}</b>טעינות של האפליקציה</div><div><b>${tot.ai}</b>בקשות ל-Claude</div><div><b>${today().visitors.length}</b>מבקרים היום</div><div><b>${fmt(tokTotal(grand))}</b>טוקנים (סה״כ)</div><div><b>${fmt(tokToday)}</b>טוקנים היום</div><div><b>${usd(costAll)}</b>עלות משוערת (סה״כ)</div><div><b>${usd(costToday)}</b>עלות משוערת היום</div><div><b>${users.length}</b>משתמשים ב-AI</div></div>
<h2>טוקנים לפי סוג</h2>
<table><tr><th>סוג · מודל</th><th>בקשות</th><th>קלט</th><th>פלט</th><th>מטמון (קריאה)</th><th>מטמון (כתיבה)</th><th>חיפושי רשת</th><th>עלות</th></tr>
${Object.entries(byKey).sort().map(([k, t]) => `<tr><td>${heb(k)}</td><td class="n">${t.n}</td><td class="n">${fmt(t.i)}</td><td class="n">${fmt(t.o)}</td><td class="n">${fmt(t.cr)}</td><td class="n">${fmt(t.cw)}</td><td class="n">${t.w}</td><td class="n">${usd(costOf(k, t))}</td></tr>`).join("") || `<tr><td colspan="8">עדיין אין נתונים</td></tr>`}
</table>
<h2>פילוח לפי משתמש (אנונימי)</h2>
<p>חציון: ${usd(median)} למשתמש · ${topN} המשתמשים הכבדים (10%) אחראים ל-${(topShare * 100).toFixed(0)}% מהעלות.</p>
<table><tr><th>כמות בקשות למשתמש</th><th>משתמשים</th><th>טוקנים</th><th>עלות</th></tr>
${buckets.map(([name, lo, hi]) => { const g = users.filter(u => u.all.n >= lo && u.all.n <= hi); return `<tr><td>${name}</td><td class="n">${g.length}</td><td class="n">${fmt(g.reduce((n, u) => n + u.total, 0))}</td><td class="n">${usd(g.reduce((n, u) => n + u.cost, 0))}</td></tr>`; }).join("")}
</table>
<h2>המשתמשים הכבדים</h2>
<table><tr><th>#</th><th>תמלולים</th><th>שאלות</th><th>טוקנים</th><th>עלות</th><th>חלק</th><th>ימים</th></tr>
${users.slice(0, 20).map((u, i) => `<tr><td>${i + 1}</td><td class="n">${u.k.transcribe?.n ?? 0}<br><span style="color:var(--mut)">${fmt(u.k.transcribe ? tokTotal(u.k.transcribe) : 0)}</span></td><td class="n">${u.k.chat?.n ?? 0}<br><span style="color:var(--mut)">${fmt(u.k.chat ? tokTotal(u.k.chat) : 0)}</span></td><td class="n">${fmt(u.total)}</td><td class="n">${usd(u.cost)}</td><td class="n">${(u.cost / (costAll || 1) * 100).toFixed(0)}%</td><td class="n">${userDays[u.v]}</td></tr>`).join("") || `<tr><td colspan="7">עדיין אין נתונים</td></tr>`}
</table>
<h2>לפי יום</h2>
<table><tr><th>יום</th><th>מבקרים</th><th>טעינות</th><th>בקשות ל-Claude</th><th>טוקנים</th><th>עלות</th><th>שגיאות</th></tr>
${days.map(k => { const d = stats.days[k]; return `<tr><td>${k}</td><td class="n">${d.visitors.length}</td><td class="n">${d.loads}</td><td class="n">${sum(d)}<br><span style="color:var(--mut)">${cell(d)}</span></td><td class="n">${fmt(Object.values(d.tok ?? {}).reduce((n, t) => n + tokTotal(t), 0))}</td><td class="n">${usd(dayCost(d))}</td><td class="n">${d.errors}</td></tr>`; }).join("")}
</table><p>סופר מאז ${esc(stats.since.slice(0, 10))} (טוקנים: מאז הוספת המעקב; בקשה שבוטלה באמצע לא נספרת בטוקנים). טוקנים = קלט + פלט + מטמון. העלות היא הערכה לפי מחירון ציבורי (קלט/פלט/מטמון/חיפוש רשת), לא חשבונית. מבקר = דפדפן אחד (מזהה אקראי בטלפון, בלי שם ובלי כתובת). ימים לפי שעון ישראל.</p></body></html>`;
}

type Turn = { role: "user" | "assistant"; content: string; images?: unknown };
type Block = Anthropic.Beta.Messages.BetaContentBlockParam;

/** Validates the page's request and builds the Messages API turns (consecutive same-role turns merged).
 *  Images ride on the user turn they belong to (a chat resends every earlier crop: the API keeps no memory between calls);
 *  the old top-level `images` still lands on the last user turn. */
function buildMessages(body: unknown): { kind: Kind; model: string; messages: Anthropic.Beta.Messages.BetaMessageParam[] } | null {
  const b = body as { kind?: unknown; model?: unknown; messages?: unknown; images?: unknown };
  const model = MODELS[typeof b?.model === "string" ? b.model : "opus"] ?? MODEL;
  const kind = b?.kind === "transcribe" ? "transcribe" : b?.kind === "chat" ? "chat" : null;
  if (!kind || !Array.isArray(b.messages) || !b.messages.length || b.messages.length > 200) return null;
  const turns = b.messages as Turn[];
  if (!turns.every(t => (t?.role === "user" || t?.role === "assistant") && typeof t.content === "string" && t.content.length <= 400_000)) return null;
  const okImgs = (a: unknown): a is string[] => Array.isArray(a) && a.length <= MAX_IMAGES && a.every(i => typeof i === "string" && /^[A-Za-z0-9+/=]+$/.test(i));
  const images = b.images == null ? [] : b.images;
  if (!okImgs(images) || !turns.every(t => t.images == null || (t.role === "user" && okImgs(t.images)))) return null;
  if (images.length + turns.reduce((n, t) => n + ((t.images as string[] | undefined)?.length ?? 0), 0) > MAX_IMAGES_TOTAL) return null;
  const img = (data: string): Block => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data } });

  const out: { role: "user" | "assistant"; content: Block[] }[] = [];
  for (const t of turns) {
    const imgs = ((t.images as string[] | undefined) ?? []).map(img);
    if (!t.content.trim() && !imgs.length) continue;
    const blocks: Block[] = [...imgs, ...(t.content.trim() ? [{ type: "text", text: t.content } as Block] : [])];
    const last = out[out.length - 1];
    if (last && last.role === t.role) last.content.push(...blocks);
    else out.push({ role: t.role, content: blocks });
  }
  const last = out[out.length - 1];
  if (!last || last.role !== "user") return null;
  // images go right before the newest text (the question), so the earlier blocks stay identical between turns and can be cached
  last.content.splice(last.content.length - 1, 0, ...images.map(img));
  // chats resend the page context (instructions + transcript) every turn: cache it so follow-ups within 5 minutes cost ~10% for that part
  const first = out[0].content[0];
  if (kind === "chat" && out[0].content.length > 1 && first?.type === "text") (first as Anthropic.Beta.Messages.BetaTextBlockParam).cache_control = { type: "ephemeral" };
  // and cache the whole conversation so far: the next follow-up resends all of it (earlier images included) and reads it back at ~10%
  const end = last.content[last.content.length - 1];
  if (kind === "chat" && out.length > 1 && end && end !== first && (end.type === "text" || end.type === "image")) (end as Anthropic.Beta.Messages.BetaTextBlockParam).cache_control = { type: "ephemeral" };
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
  const vid = String(req.headers["x-vid"] ?? ""), used: Tok = { ...newTok(), n: 1 }; // tokens of this call, all rounds
  try {
    const haiku = parsed.model.startsWith("claude-haiku");
    // questions may search the web and open pages (Anthropic runs both tools); transcription stays offline
    const tools: Anthropic.Beta.Messages.BetaToolUnion[] | undefined = parsed.kind === "chat" ? [
      haiku ? { type: "web_search_20250305", name: "web_search", max_uses: 5 } : { type: "web_search_20260209", name: "web_search", max_uses: 5 },
      haiku ? { type: "web_fetch_20250910", name: "web_fetch", max_uses: 5, max_content_tokens: 60000 } : { type: "web_fetch_20260209", name: "web_fetch", max_uses: 5, max_content_tokens: 60000 },
    ] : undefined; // Haiku gets the basic variants (no dynamic filtering)
    const messages = parsed.messages, sources = new Map<string, string>();
    let msg!: Anthropic.Beta.Messages.BetaMessage, sent = false, prev = "", useTools = !!tools;
    for (let round = 0; round < 4; round++) { // a long search can pause the turn; we resume it with what it has so far
      const stream = client.beta.messages.stream({
        model: parsed.model,
        max_tokens: 32000,
        // a safety decline is retried on a fallback model inside the same call (Haiku has no server-side fallback)
        ...(haiku ? {} : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }),
        output_config: { effort: effortOf[parsed.kind] },
        ...(useTools ? { tools } : {}),
        messages,
      }, { signal: ctl.signal });
      stream.on("streamEvent", ev => {
        if (ev.type !== "content_block_start") return;
        if (ev.content_block.type === "text" && sent && prev !== "text") send({ d: "\n\n" }); // text after a search starts a new paragraph
        prev = ev.content_block.type;
      });
      stream.on("text", d => { sent = true; send({ d }); });
      try {
        msg = await stream.finalMessage();
        const us = msg.usage; // what the API billed for this round
        used.i += us.input_tokens || 0; used.o += us.output_tokens || 0; used.cr += us.cache_read_input_tokens || 0; used.cw += us.cache_creation_input_tokens || 0;
        used.w += us.server_tool_use?.web_search_requests || 0;
      }
      catch (e) { // web tools turned off for the organization (Console > Privacy): answer without them rather than fail
        if (useTools && round === 0 && !sent && e instanceof Anthropic.BadRequestError) { console.error("web tools rejected, answering without:", e.message); useTools = false; round--; continue; }
        throw e;
      }
      for (const b of msg.content) {
        if (b.type === "text") for (const c of b.citations ?? []) if ("url" in c && c.url) sources.set(c.url, ("title" in c && c.title) || c.url);
        if (b.type === "web_fetch_tool_result" && b.content.type === "web_fetch_result") sources.set(b.content.url, b.content.content.title || b.content.url);
      }
      if (msg.stop_reason !== "pause_turn") break;
      messages.push({ role: "assistant", content: msg.content as Anthropic.Beta.Messages.BetaContentBlockParam[] });
    }
    if (sources.size && msg.stop_reason !== "refusal") send({ d: "\n\n**מקורות:**\n\n" + [...sources].slice(0, 8).map(([u, t]) => `- ${t.replace(/\s+/g, " ").slice(0, 120)} ${u}`).join("\n") });
    if (msg.stop_reason === "refusal") send({ error: "refused" });
    else send({ done: true, truncated: msg.stop_reason === "max_tokens" });
    countAI(parsed.kind, parsed.model, msg.stop_reason !== "refusal", used, vid);
  } catch (e) {
    countAI(parsed.kind, parsed.model, false, used, vid);
    if (!ctl.signal.aborted) { console.error("claude:", e instanceof Error ? e.message : e); send({ error: errorCode(e) }); }
  }
  res.end();
}

/* ---------- server ---------- */
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://x");
  try {
    if (url.pathname === "/api/health") return json(res, 200, { ok: true, v: APP_VERSION });
    if (url.pathname === "/api/version") { res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" }); return res.end(JSON.stringify({ v: APP_VERSION })); }
    if (url.pathname === "/api/hit") { countVisit(String(url.searchParams.get("v") ?? "")); res.writeHead(204, { "cache-control": "no-store" }); return res.end(); }
    if (url.pathname === "/stats.json") { // the daily check reads this: tokens, estimated cost and the per-user distribution, nothing personal
      if (STATS_KEY && url.searchParams.get("key") !== STATS_KEY) return json(res, 404, { error: "not_found" });
      const a = analyze(), keys = Object.keys(stats.days).sort(), r2 = (n: number) => Math.round(n * 1000) / 1000;
      const cost = (pred: (k: string) => boolean) => r2(keys.filter(pred).reduce((n, k) => n + dayCost(stats.days[k]), 0));
      const now = dayKey(), y = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date(Date.now() - 86400_000));
      const week = new Set(Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date(Date.now() - i * 86400_000))));
      return json(res, 200, {
        version: APP_VERSION, since: stats.since, statsSaved: statsOk, today: now,
        cost_usd: { today: r2(a.costToday), yesterday: cost(k => k === y), last7days: cost(k => week.has(k)), month_to_date: cost(k => k.startsWith(now.slice(0, 7))), all_time: r2(a.costAll) },
        tokens: { all_time: tokTotal(a.grand), today: a.tokToday },
        by_type_model: Object.fromEntries(Object.entries(a.byKey).map(([k, t]) => [k, { ...t, cost_usd: r2(costOf(k, t)) }])),
        visitors: { total: stats.visitors.length, today: today().visitors.length, loads_today: today().loads, errors_today: today().errors },
        ai_users: { count: a.users.length, median_cost_usd: r2(a.median), top10pct_share_of_cost: r2(a.topShare), top5_cost_usd: a.users.slice(0, 5).map(u => r2(u.cost)),
          by_requests: Object.fromEntries(a.buckets.map(([n, lo, hi]) => { const g = a.users.filter(u => u.all.n >= lo && u.all.n <= hi); return [n, { users: g.length, cost_usd: r2(g.reduce((s, u) => s + u.cost, 0)) }]; })) },
        per_day: Object.fromEntries(keys.slice(-35).map(k => [k, { cost_usd: r2(dayCost(stats.days[k])), visitors: stats.days[k].visitors.length, requests: Object.values(stats.days[k].ai).reduce((a, b) => a + b, 0) }])),
      });
    }
    if (url.pathname === "/stats") {
      if (STATS_KEY && url.searchParams.get("key") !== STATS_KEY) return json(res, 404, { error: "not_found" });
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" });
      return res.end(statsPage());
    }
    if (url.pathname === "/api/ai" && req.method === "GET") return json(res, 200, { on: !!(clients.chat && clients.transcribe), maxImages: MAX_IMAGES, reason: clients.chat ? undefined : "no_key" });
    if (url.pathname === "/api/ai" && req.method === "POST") return await ai(req, res);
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
server.listen(PORT, "0.0.0.0", () =>
  console.log(`book-study on :${PORT} · model=${MODEL} · transcribeKey=${keyOf.transcribe ? "ok" : "MISSING"} · chatKey=${keyOf.chat ? "ok" : "MISSING"}` +
    ` · stats → ${STATS_FILE} (${statsOk ? "ok" : "NOT WRITABLE"})${STATS_KEY ? " · /stats needs ?key=" : " · /stats is open (set STATS_KEY to lock it)"}` +
    ` · key-like variables seen: ${Object.keys(env).filter(k => /limud|anthropic_api|api_?key/i.test(k)).join(", ") || "none"}`));
