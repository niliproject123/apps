import type Anthropic from "@anthropic-ai/sdk";
import type { FastifyReply } from "fastify";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "./db/index.js";
import { storage } from "./storage.js";
import { claude, imageBlock, type ChatTurn } from "./ai/claude.js";
import { chatSystem, userTurnText } from "./ai/prompts.he.js";
import { folderPath, onePage } from "./pages.js";
import { cropPolygon } from "./images.js";
import { errCode, heError } from "./errors.he.js";

export type Polygon = [number, number][];

/** Cut the user's freehand shape out of the original photo and store it as a crop image. */
export async function saveCrop(pageId: string, polygon: Polygon) {
  const [page] = await db.select().from(schema.pages).where(eq(schema.pages.id, pageId));
  const [orig] = await db.select().from(schema.images).where(eq(schema.images.id, page.originalImageId!));
  const c = await cropPolygon(await storage.get(orig.key), polygon);
  const [img] = await db.insert(schema.images).values({
    pageId, kind: "crop", key: "", mime: "image/jpeg", width: c.width, height: c.height, polygon, sourceImageId: orig.id,
  }).returning();
  const key = `pages/${pageId}/crop-${img.id}.jpg`;
  await storage.put(key, c.buffer, "image/jpeg");
  await db.update(schema.images).set({ key }).where(eq(schema.images.id, img.id));
  return img.id;
}

async function contextFor(pageId: string) {
  const page = (await onePage(pageId))!;
  const trail = await folderPath(page.folderId);
  const notes = trail.filter(f => f.notes).map(f => ({ label: f.parent_id ? f.name : "כללי", text: f.notes }));
  if (page.notes) notes.push({ label: `הדף (${page.title})`, text: page.notes });
  return chatSystem({
    location: [...trail.filter(f => f.parent_id).map(f => f.name), page.title].join(" › "),
    notes,
    transcript: page.transcript,
  });
}

async function turnsFor(chatId: string): Promise<ChatTurn[]> {
  const rows = await db.select().from(schema.messages).where(eq(schema.messages.chatId, chatId)).orderBy(asc(schema.messages.createdAt));
  const turns: ChatTurn[] = [];
  for (const m of rows) {
    if (m.role === "assistant") { if (m.content) turns.push({ role: "assistant", content: m.content }); continue; }
    const content: Anthropic.Beta.Messages.BetaContentBlockParam[] = [];
    if (m.imageId) {
      const [img] = await db.select().from(schema.images).where(eq(schema.images.id, m.imageId));
      if (img) content.push(imageBlock(await storage.get(img.key)));
    }
    content.push({ type: "text", text: userTurnText(m.content, m.selectionText, !!m.imageId) });
    turns.push({ role: "user", content });
  }
  return turns;
}

/** Stream Claude's answer as NDJSON lines: meta, delta…, then done or error. The answer is saved either way. */
export async function streamAnswer(reply: FastifyReply, chatId: string, pageId: string, meta: object) {
  reply.hijack();
  const res = reply.raw;
  res.writeHead(200, { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-cache", "x-accel-buffering": "no" });
  const send = (o: object) => { if (!res.writableEnded) res.write(JSON.stringify(o) + "\n"); };
  send({ type: "meta", ...meta });
  const ac = new AbortController();
  res.on("close", () => { if (!res.writableFinished) ac.abort(); });
  let sent = 0, partial = "";
  try {
    const r = await claude.chat(await contextFor(pageId), await turnsFor(chatId), soFar => {
      partial = soFar;
      send({ type: "delta", text: soFar.slice(sent) });
      sent = soFar.length;
    }, ac.signal);
    const [m] = await db.insert(schema.messages).values({ chatId, role: "assistant", content: r.text }).returning();
    send({ type: "done", message: { id: m.id, role: "assistant", content: r.text } });
  } catch (e) {
    const stopped = ac.signal.aborted;
    const error = stopped ? "נעצר" : heError(e);
    const [m] = await db.insert(schema.messages).values({ chatId, role: "assistant", content: partial, error }).returning();
    send({ type: "error", code: stopped ? "cancelled" : errCode(e), message: error, messageId: m.id, content: partial });
  }
  res.end();
}
