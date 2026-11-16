import { eq } from "drizzle-orm";
import { db, pool, schema } from "./db/index.js";
import { storage } from "./storage.js";

export interface PageDTO {
  id: string; folderId: string; title: string; notes: string; pos: number;
  status: string; error: string | null; transcript: string; transcriptModel: string | null;
  w: number; h: number; display: string | null; thumb: string | null; createdAt: string;
}

const PAGE_SQL = `
select p.id, p.folder_id, p.title, p.notes, p.position, p.status, p.error, p.created_at,
       p.display_image_id, p.thumb_image_id, d.width, d.height,
       lt.status t_status, lt.text t_text, lt.edited_text t_edited, lt.model t_model,
       at.text a_text, at.edited_text a_edited
from pages p
left join images d on d.id = p.display_image_id
left join lateral (select * from transcriptions t where t.page_id = p.id order by t.created_at desc limit 1) lt on true
left join transcriptions at on at.id = p.active_transcription_id`;

function toDTO(r: any): PageDTO {
  const active = r.a_edited ?? r.a_text ?? "";
  const transcript = r.t_status === "done" ? (r.t_edited ?? r.t_text ?? "") : (r.t_text || active);
  return {
    id: r.id, folderId: r.folder_id, title: r.title, notes: r.notes, pos: r.position,
    status: r.status, error: r.error, transcript, transcriptModel: r.t_model ?? null,
    w: r.width ?? 1000, h: r.height ?? 1400, display: r.display_image_id, thumb: r.thumb_image_id,
    createdAt: r.created_at.toISOString(),
  };
}

export async function allPages() { return (await pool.query(PAGE_SQL + " order by p.position, p.created_at")).rows.map(toDTO); }
export async function onePage(id: string) {
  const r = (await pool.query(PAGE_SQL + " where p.id = $1", [id])).rows[0];
  return r ? toDTO(r) : null;
}

/** Ancestors of a folder, outermost first (root included). */
export async function folderPath(folderId: string) {
  const { rows } = await pool.query(
    `with recursive up as (select id, parent_id, name, notes, 0 depth from folders where id = $1
       union all select f.id, f.parent_id, f.name, f.notes, up.depth + 1 from folders f join up on f.id = up.parent_id)
     select id, parent_id, name, notes from up order by depth desc`, [folderId]);
  return rows as { id: string; parent_id: string | null; name: string; notes: string }[];
}

export async function isDescendant(candidateId: string, ancestorId: string) {
  return (await folderPath(candidateId)).some(f => f.id === ancestorId);
}

/** Image keys for everything under a folder (or one page), so storage can be cleaned after a delete. */
export async function imageKeysUnderFolder(folderId: string) {
  const { rows } = await pool.query(
    `with recursive sub as (select id from folders where id = $1 union all select f.id from folders f join sub on f.parent_id = sub.id)
     select i.key from images i join pages p on p.id = i.page_id where p.folder_id in (select id from sub)`, [folderId]);
  return rows.map(r => r.key as string);
}
export async function imageKeysForPage(pageId: string) {
  return (await db.select({ key: schema.images.key }).from(schema.images).where(eq(schema.images.pageId, pageId))).map(r => r.key);
}
export async function removeKeys(keys: string[]) {
  for (const k of keys) await storage.remove(k).catch(() => {});
}
