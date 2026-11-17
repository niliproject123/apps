import { eq, inArray } from "drizzle-orm";
import { db, schema } from "./db/index.js";
import { storage } from "./storage.js";
import { strips } from "./images.js";
import { claude } from "./ai/claude.js";
import { heError } from "./errors.he.js";

/** In-process background queue: survives the phone locking (runs on the server), resumed after a restart. */
const queue: string[] = [];
let running = 0;
const MAX_PARALLEL = 2;

export function enqueue(transcriptionId: string) { queue.push(transcriptionId); pump(); }
function pump() {
  while (running < MAX_PARALLEL && queue.length) {
    const id = queue.shift()!;
    running++;
    runOne(id).catch(e => console.error("transcription", id, e)).finally(() => { running--; pump(); });
  }
}

export async function startTranscription(pageId: string, imageId: string) {
  const [t] = await db.insert(schema.transcriptions).values({ pageId, imageId, provider: claude.name, model: claude.model }).returning();
  await db.update(schema.pages).set({ status: "transcribing", error: null }).where(eq(schema.pages.id, pageId));
  enqueue(t.id);
  return t;
}

async function runOne(id: string) {
  const [t] = await db.select().from(schema.transcriptions).where(eq(schema.transcriptions.id, id));
  if (!t) return;
  const [img] = await db.select().from(schema.images).where(eq(schema.images.id, t.imageId));
  const T = schema.transcriptions;
  try {
    if (!img) throw new Error("image missing");
    await db.update(T).set({ status: "running", text: "" }).where(eq(T.id, id));
    const parts = await strips(await storage.get(img.key));
    let lastSave = 0;
    const r = await claude.transcribe(parts, soFar => {
      if (Date.now() - lastSave < 1500) return;
      lastSave = Date.now();
      db.update(T).set({ text: soFar }).where(eq(T.id, id)).catch(() => {});
    });
    await db.update(T).set({ status: "done", text: r.text, model: r.model, finishedAt: new Date() }).where(eq(T.id, id));
    await db.update(schema.pages).set({ status: "ready", error: null, activeTranscriptionId: id }).where(eq(schema.pages.id, t.pageId));
  } catch (e) {
    console.error("transcription failed", id, e);
    await db.update(T).set({ status: "error", error: String(e), finishedAt: new Date() }).where(eq(T.id, id));
    await db.update(schema.pages).set({ status: "error", error: heError(e) }).where(eq(schema.pages.id, t.pageId));
  }
}

export async function resumeTranscriptions() {
  const rows = await db.select({ id: schema.transcriptions.id }).from(schema.transcriptions)
    .where(inArray(schema.transcriptions.status, ["pending", "running"]));
  rows.forEach(r => enqueue(r.id));
  if (rows.length) console.log(`resumed ${rows.length} transcription(s)`);
}
