import type { FastifyInstance } from "fastify";
import { asc, desc, eq, max, sql } from "drizzle-orm";
import { z } from "zod";
import { db, pool, schema } from "../db/index.js";
import { storage } from "../storage.js";
import { normalizeOriginal, resized } from "../images.js";
import { startTranscription } from "../transcription.js";
import { allPages, imageKeysForPage, imageKeysUnderFolder, isDescendant, onePage, removeKeys } from "../pages.js";
import { saveCrop, streamAnswer } from "../chat.js";
import { claude } from "../ai/claude.js";

const F = schema.folders, P = schema.pages, C = schema.chats, M = schema.messages, I = schema.images;
const uuid = z.string().uuid();
const polygon = z.array(z.tuple([z.number().min(-0.1).max(1.1), z.number().min(-0.1).max(1.1)])).min(3).max(4000);

const folderDTO = (f: typeof F.$inferSelect) => ({
  id: f.id, parentId: f.parentId, name: f.name, notes: f.notes, pos: f.position,
  lastPageId: f.lastPageId, lastAt: f.lastOpenedAt ? f.lastOpenedAt.getTime() : null,
});

export async function apiRoutes(app: FastifyInstance, rootId: string) {
  app.get("/api/state", async () => {
    const folders = (await db.select().from(F)).map(folderDTO);
    const pages = await allPages();
    const { rows: chats } = await pool.query(`
      select c.id, c.page_id, c.title, c.created_at,
        (select content from messages m where m.chat_id = c.id and m.role = 'assistant' and m.content <> '' order by m.created_at desc limit 1) last_answer
      from chats c order by c.created_at desc`);
    return {
      rootId, model: claude.model, folders, pages,
      chats: chats.map(c => ({ id: c.id, pageId: c.page_id, title: c.title, createdAt: c.created_at.getTime(), lastAnswer: (c.last_answer ?? "").slice(0, 240) })),
    };
  });

  /* ---------- folders ---------- */
  app.post("/api/folders", async req => {
    const b = z.object({ parentId: uuid, name: z.string().trim().min(1).max(120) }).parse(req.body);
    const [{ m }] = await db.select({ m: max(F.position) }).from(F).where(eq(F.parentId, b.parentId));
    const [f] = await db.insert(F).values({ parentId: b.parentId, name: b.name, position: (m ?? 0) + 1 }).returning();
    return folderDTO(f);
  });
  app.patch<{ Params: { id: string } }>("/api/folders/:id", async (req, reply) => {
    const id = uuid.parse(req.params.id);
    const b = z.object({ name: z.string().trim().min(1).max(120).optional(), notes: z.string().max(20000).optional(), parentId: uuid.optional() }).parse(req.body);
    if (b.parentId) {
      if (id === rootId || await isDescendant(b.parentId, id)) return reply.code(400).send({ error: "אי אפשר להעביר תיקייה לתוך עצמה" });
      const [{ m }] = await db.select({ m: max(F.position) }).from(F).where(eq(F.parentId, b.parentId));
      await db.update(F).set({ parentId: b.parentId, position: (m ?? 0) + 1 }).where(eq(F.id, id));
    }
    const set: Partial<typeof F.$inferInsert> = {};
    if (b.name !== undefined) set.name = b.name;
    if (b.notes !== undefined) set.notes = b.notes;
    if (Object.keys(set).length) await db.update(F).set(set).where(eq(F.id, id));
    const [f] = await db.select().from(F).where(eq(F.id, id));
    return folderDTO(f);
  });
  app.delete<{ Params: { id: string } }>("/api/folders/:id", async (req, reply) => {
    const id = uuid.parse(req.params.id);
    if (id === rootId) return reply.code(400).send({ error: "root" });
    const keys = await imageKeysUnderFolder(id);
    await db.delete(F).where(eq(F.id, id));
    removeKeys(keys);
    return { ok: true };
  });

  /* ---------- pages ---------- */
  app.post("/api/pages", async (req, reply) => {
    let folderId = "", file: Buffer | null = null;
    for await (const part of req.parts()) {
      if (part.type === "file") file = await part.toBuffer();
      else if (part.fieldname === "folderId") folderId = String(part.value);
    }
    folderId = uuid.parse(folderId);
    if (!file) return reply.code(400).send({ error: "חסרה תמונה" });
    let orig;
    try { orig = await normalizeOriginal(file); } catch { return reply.code(400).send({ error: "לא הצלחתי לקרוא את התמונה. נסה JPEG." }); }
    const display = await resized(orig.buffer, 2800, 86);
    const thumb = await resized(orig.buffer, 520, 75);
    const [{ n, m }] = await db.select({ n: sql<number>`count(*)::int`, m: max(P.position) }).from(P).where(eq(P.folderId, folderId));
    const [page] = await db.insert(P).values({ folderId, title: `דף ${n + 1}`, position: (m ?? 0) + 1 }).returning();
    const ids: Record<string, string> = {};
    for (const [kind, im] of [["original", orig], ["display", display], ["thumb", thumb]] as const) {
      const [row] = await db.insert(I).values({ pageId: page.id, kind, key: "", mime: "image/jpeg", width: im.width, height: im.height }).returning();
      const key = `pages/${page.id}/${kind}-${row.id}.jpg`;
      await storage.put(key, im.buffer, "image/jpeg");
      await db.update(I).set({ key }).where(eq(I.id, row.id));
      ids[kind] = row.id;
    }
    await db.update(P).set({ originalImageId: ids.original, displayImageId: ids.display, thumbImageId: ids.thumb }).where(eq(P.id, page.id));
    await startTranscription(page.id, ids.original);
    return onePage(page.id);
  });
  app.get<{ Params: { id: string } }>("/api/pages/:id", async (req, reply) => {
    const p = await onePage(uuid.parse(req.params.id));
    return p ?? reply.code(404).send({ error: "not found" });
  });
  app.patch<{ Params: { id: string } }>("/api/pages/:id", async req => {
    const id = uuid.parse(req.params.id);
    const b = z.object({ title: z.string().trim().min(1).max(160).optional(), notes: z.string().max(20000).optional(), folderId: uuid.optional(), transcript: z.string().max(400000).optional() }).parse(req.body);
    const set: Partial<typeof P.$inferInsert> = {};
    if (b.title !== undefined) set.title = b.title;
    if (b.notes !== undefined) set.notes = b.notes;
    if (b.folderId) { const [{ m }] = await db.select({ m: max(P.position) }).from(P).where(eq(P.folderId, b.folderId)); set.folderId = b.folderId; set.position = (m ?? 0) + 1; }
    if (Object.keys(set).length) await db.update(P).set(set).where(eq(P.id, id));
    if (b.transcript !== undefined) {
      const [p] = await db.select().from(P).where(eq(P.id, id));
      if (p.activeTranscriptionId) await db.update(schema.transcriptions).set({ editedText: b.transcript }).where(eq(schema.transcriptions.id, p.activeTranscriptionId));
    }
    return onePage(id);
  });
  app.delete<{ Params: { id: string } }>("/api/pages/:id", async req => {
    const id = uuid.parse(req.params.id);
    const keys = await imageKeysForPage(id);
    await db.update(F).set({ lastPageId: null }).where(eq(F.lastPageId, id));
    await db.delete(P).where(eq(P.id, id));
    removeKeys(keys);
    return { ok: true };
  });
  app.post<{ Params: { id: string } }>("/api/pages/:id/retranscribe", async req => {
    const id = uuid.parse(req.params.id);
    const [p] = await db.select().from(P).where(eq(P.id, id));
    await startTranscription(id, p.originalImageId!);
    return onePage(id);
  });
  app.post<{ Params: { id: string } }>("/api/pages/:id/opened", async req => {
    const id = uuid.parse(req.params.id);
    const [p] = await db.select().from(P).where(eq(P.id, id));
    if (p) await db.update(F).set({ lastPageId: id, lastOpenedAt: new Date() }).where(eq(F.id, p.folderId));
    return { ok: true };
  });

  /* ---------- images (private; streamed through the app so the cookie protects them) ---------- */
  app.get<{ Params: { id: string } }>("/api/images/:id", async (req, reply) => {
    const [img] = await db.select().from(I).where(eq(I.id, uuid.parse(req.params.id)));
    if (!img || !img.key) return reply.code(404).send();
    const buf = await storage.get(img.key);
    return reply.type(img.mime).header("cache-control", "private, max-age=31536000, immutable").send(buf);
  });

  /* ---------- chats ---------- */
  app.get<{ Params: { id: string } }>("/api/chats/:id", async (req, reply) => {
    const id = uuid.parse(req.params.id);
    const [chat] = await db.select().from(C).where(eq(C.id, id));
    if (!chat) return reply.code(404).send();
    const msgs = await db.select().from(M).where(eq(M.chatId, id)).orderBy(asc(M.createdAt));
    return { id: chat.id, pageId: chat.pageId, title: chat.title, messages: msgs.map(m => ({ id: m.id, role: m.role, content: m.content, crop: m.imageId, sel: m.selectionText, error: m.error })) };
  });
  const askBody = z.object({ question: z.string().trim().min(1).max(8000), selection: z.string().max(20000).optional(), polygon: polygon.optional() });
  const msgDTO = (m: typeof M.$inferSelect) => ({ id: m.id, role: m.role, content: m.content, crop: m.imageId, sel: m.selectionText, error: m.error });
  // 1) create the chat with its first question (crop cut from the original here), 2) stream the answer from /answer
  app.post("/api/chats", async req => {
    const b = askBody.extend({ pageId: uuid, title: z.string().max(200) }).parse(req.body);
    const crop = b.polygon ? await saveCrop(b.pageId, b.polygon) : null;
    const [chat] = await db.insert(C).values({ pageId: b.pageId, title: b.title, provider: claude.name, model: claude.model }).returning();
    const [um] = await db.insert(M).values({ chatId: chat.id, role: "user", content: b.question, imageId: crop, selectionText: b.selection }).returning();
    return { chat: { id: chat.id, pageId: chat.pageId, title: chat.title, createdAt: chat.createdAt.getTime() }, message: msgDTO(um) };
  });
  app.post<{ Params: { id: string } }>("/api/chats/:id/messages", async (req, reply) => {
    const id = uuid.parse(req.params.id);
    const b = askBody.parse(req.body);
    const [chat] = await db.select().from(C).where(eq(C.id, id));
    if (!chat) return reply.code(404).send({ error: "not found" });
    const crop = b.polygon ? await saveCrop(chat.pageId, b.polygon) : null;
    const [um] = await db.insert(M).values({ chatId: id, role: "user", content: b.question, imageId: crop, selectionText: b.selection }).returning();
    return { message: msgDTO(um) };
  });
  app.post<{ Params: { id: string } }>("/api/chats/:id/answer", async (req, reply) => {
    const id = uuid.parse(req.params.id);
    const b = z.object({ retry: z.boolean().optional() }).parse(req.body ?? {});
    const [chat] = await db.select().from(C).where(eq(C.id, id));
    if (!chat) return reply.code(404).send({ error: "not found" });
    const [last] = await db.select().from(M).where(eq(M.chatId, id)).orderBy(desc(M.createdAt)).limit(1);
    if (last?.role === "assistant") {
      if (!b.retry) return reply.code(409).send({ error: "already answered" });
      await db.delete(M).where(eq(M.id, last.id)); // drop the failed or stopped answer, then answer again
    }
    await streamAnswer(reply, id, chat.pageId, {});
  });
  app.delete<{ Params: { id: string } }>("/api/chats/:id", async req => {
    await db.delete(C).where(eq(C.id, uuid.parse(req.params.id)));
    return { ok: true };
  });
}
