import Fastify from "fastify";
import cookie from "@fastify/cookie";
import multipart from "@fastify/multipart";
import fstatic from "@fastify/static";
import { timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { ZodError } from "zod";
import { config } from "./config.js";
import { migrateAndSeed } from "./db/index.js";
import { apiRoutes } from "./routes/api.js";
import { resumeTranscriptions } from "./transcription.js";
import { storageKind } from "./storage.js";

const app = Fastify({ logger: { level: config.isProd ? "info" : "warn" }, bodyLimit: 2 * 1024 * 1024, trustProxy: true });
await app.register(cookie, { secret: config.cookieSecret });
await app.register(multipart, { limits: { fileSize: 60 * 1024 * 1024, files: 1 } });

/* ---------- auth: one password → signed cookie for 30 days ---------- */
const COOKIE = "book_session";
const authOn = !!config.appPassword;
if (!authOn) console.warn("APP_PASSWORD is not set: the app is open to anyone with the URL.");
const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

app.addHook("onRequest", async (req, reply) => {
  if (!authOn || !req.url.startsWith("/api/") || req.url.startsWith("/api/login") || req.url.startsWith("/api/health") || req.url.startsWith("/api/me")) return;
  const raw = req.cookies[COOKIE];
  const v = raw ? req.unsignCookie(raw) : null;
  if (!v?.valid || v.value !== "ok") return reply.code(401).send({ error: "login" });
});
app.get("/api/health", async () => ({ ok: true }));
app.get("/api/me", async req => {
  const raw = req.cookies[COOKIE], v = raw ? req.unsignCookie(raw) : null;
  return { authRequired: authOn, loggedIn: !authOn || (!!v?.valid && v.value === "ok"), hasKey: !!(config.transcriptKey && config.chatKey) };
});
app.post("/api/login", async (req, reply) => {
  const pw = String((req.body as { password?: string } | undefined)?.password ?? "");
  if (authOn && !same(pw, config.appPassword)) return reply.code(401).send({ error: "סיסמה שגויה" });
  reply.setCookie(COOKIE, "ok", { signed: true, httpOnly: true, sameSite: "lax", secure: config.isProd, path: "/", maxAge: 60 * 60 * 24 * 30 });
  return { ok: true };
});
app.post("/api/logout", async (_req, reply) => { reply.clearCookie(COOKIE, { path: "/" }); return { ok: true }; });

app.setErrorHandler((err, _req, reply) => {
  if (err instanceof ZodError) return reply.code(400).send({ error: "בקשה לא תקינה", details: err.issues });
  app.log.error(err);
  const e = err as { statusCode?: number; message?: string };
  reply.code(e.statusCode ?? 500).send({ error: e.statusCode && e.statusCode < 500 ? e.message : "שגיאת שרת" });
});

const rootId = await migrateAndSeed();
await apiRoutes(app, rootId);

/* ---------- the web app (built by Vite) ---------- */
const clientDir = path.resolve("dist/client");
if (fs.existsSync(clientDir)) {
  await app.register(fstatic, { root: clientDir, wildcard: false });
  app.setNotFoundHandler((req, reply) => (req.url.startsWith("/api/") ? reply.code(404).send({ error: "not found" }) : reply.sendFile("index.html")));
}

await app.listen({ port: config.port, host: "0.0.0.0" });
console.log(`book-study on :${config.port} · storage=${storageKind} · transcriptKey=${config.transcriptKey ? "ok" : "MISSING"} · chatKey=${config.chatKey ? "ok" : "MISSING"}`);
resumeTranscriptions();
