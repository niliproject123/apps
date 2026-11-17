import { pgTable, uuid, text, integer, timestamp, jsonb, type AnyPgColumn, index } from "drizzle-orm/pg-core";

export const folders = pgTable("folders", {
  id: uuid("id").primaryKey().defaultRandom(),
  parentId: uuid("parent_id").references((): AnyPgColumn => folders.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  notes: text("notes").notNull().default(""),
  position: integer("position").notNull().default(0),
  lastPageId: uuid("last_page_id"),
  lastOpenedAt: timestamp("last_opened_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [index("folders_parent_idx").on(t.parentId)]);

export const pages = pgTable("pages", {
  id: uuid("id").primaryKey().defaultRandom(),
  folderId: uuid("folder_id").notNull().references(() => folders.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  notes: text("notes").notNull().default(""),
  position: integer("position").notNull().default(0),
  status: text("status").notNull().default("transcribing"), // transcribing | ready | error
  error: text("error"),
  originalImageId: uuid("original_image_id"),
  displayImageId: uuid("display_image_id"),
  thumbImageId: uuid("thumb_image_id"),
  activeTranscriptionId: uuid("active_transcription_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [index("pages_folder_idx").on(t.folderId)]);

export const images = pgTable("images", {
  id: uuid("id").primaryKey().defaultRandom(),
  pageId: uuid("page_id").notNull().references(() => pages.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(), // original | display | thumb | crop
  key: text("key").notNull(),
  mime: text("mime").notNull(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  polygon: jsonb("polygon"), // crop only: [[x,y],...] normalised 0..1 on the original
  sourceImageId: uuid("source_image_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [index("images_page_idx").on(t.pageId)]);

export const transcriptions = pgTable("transcriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  pageId: uuid("page_id").notNull().references(() => pages.id, { onDelete: "cascade" }),
  imageId: uuid("image_id").notNull(),
  provider: text("provider").notNull(),
  model: text("model").notNull(),
  text: text("text").notNull().default(""),
  editedText: text("edited_text"),
  status: text("status").notNull().default("pending"), // pending | running | done | error
  error: text("error"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
}, t => [index("transcriptions_page_idx").on(t.pageId)]);

export const chats = pgTable("chats", {
  id: uuid("id").primaryKey().defaultRandom(),
  pageId: uuid("page_id").notNull().references(() => pages.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  provider: text("provider").notNull(),
  model: text("model").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [index("chats_page_idx").on(t.pageId)]);

export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  chatId: uuid("chat_id").notNull().references(() => chats.id, { onDelete: "cascade" }),
  role: text("role").notNull(), // user | assistant
  content: text("content").notNull().default(""),
  imageId: uuid("image_id"), // crop sent with a user message
  selectionText: text("selection_text"),
  error: text("error"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [index("messages_chat_idx").on(t.chatId)]);
