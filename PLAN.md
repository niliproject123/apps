# Book Study App — Plan (v1)

Mobile web app (phone browser, nothing to install), Hebrew UI, single user.
Photograph a Hebrew page (incl. Gemara) → transcribe → draw on the photo or select text → ask → chat.
Visual version: https://claude.ai/artifact/7ySoBrXRvyFddMnMXsAPDT
Clickable mock (Hebrew, mocked AI): https://claude.ai/artifact/8Zkb5cTQrMRLb3rKTi3zEZ

## Hosting: Railway
- **app**: Node 22 + Fastify (TypeScript), serves the React build and `/api`, runs transcription jobs in-process.
- **Postgres**: all data.
- **Bucket** (S3-compatible, private, signed URLs): originals, display copies, crops.
- No request-size limit or timeout → full-resolution photos. Hobby plan $5/month.

## Repo
```
client/   React + Vite, RTL Hebrew
  screens/      Login, Folder (also root), Page, Chat, Settings
  capture/      camera/gallery, HEIC→JPEG, cap 16 MP
  viewer/       pinch zoom, pan, lasso, Move/Draw toggle
  transcript/   RTL text, edit, select → Ask
  chat/         streaming, follow-ups, extra crops
  api/, i18n/he.ts
server/
  auth/ routes/ db/ (Drizzle)
  services/ storage.ts images.ts (sharp) transcription.ts ask.ts
  services/ai/ provider.ts claude.ts openai.ts prompts.he.ts
shared/   zod types used by both
```

## Data model
- `folders` id, **parent_id → folders | null** (user-controlled nesting, any depth), name, notes, position, last_page_id, last_opened_at
- `pages` id, folder_id, title, notes, position, active_transcription_id
- `images` id, page_id, kind (original|display|crop), key, width, height, polygon, source_image_id
- `transcriptions` id, page_id, image_id, provider, model, text, edited_text, status, error (history kept)
- `chats` id, page_id, title, provider
- `messages` id, chat_id, role, content, image_id (crop), selection_text

Context for every question: notes of all ancestor folders + page notes + active transcription + selection + history.

## AI
- Interface `AIProvider { transcribe(tiles, ctx); chat(system, messages) }`, adapters for Claude and OpenAI.
- Claude `claude-opus-5-5`: page sent as 2–4 overlapping tiles ≤ 2576 px (Claude downsizes larger).
- OpenAI `gpt-6.1-sol` / `gpt-6-astra`: one image, `detail: "original"`.
- Crops cut on the server from the original. Prompts and answers in Hebrew.
- API keys from console.anthropic.com and platform.openai.com (separate from Claude.ai / ChatGPT Plus subscriptions).

## UX principles
- Images first: a page opens as a full-screen photo reader. Swipe to the next/previous page in the same folder, page strip at the bottom, "page 3 of 12" in the header.
- Home = "continue learning": each book/chapter you studied, with its last page, sorted by last opened. One tap returns to that exact page.
- Shoot many pages in a row; when done, the reader opens on the first new page.
- Camera button on every folder screen; shoot several pages in a row.
- Draw/select → one tap on **הסבר** (chips: הסבר, תרגם, פשט, מקורות, or type).
- Answer opens as a sheet over the page; home shows "continue where you stopped".
- Delete = toast with Undo; Move = one sheet with the folder tree.

## You provide
Railway account (Hobby), Anthropic key + credits, OpenAI key + credits, app password, 2–3 sample photos (one Gemara), phone type.

## Build order
1. Transcription test on sample pages (tiles vs whole, Claude vs OpenAI).
2. Scaffold, auth, Railway deploy (Postgres + Bucket).
3. Folders (nested) & pages.
4. Capture + upload + background transcription.
5. Viewer: zoom + lasso + ask.
6. Text selection + ask.
7. Chat streaming + follow-up crops.

## Status (built)
- Working end to end with Claude: login, nested folders, camera/gallery upload, background transcription (overlapping strips), page reader (zoom, freehand mark, page strip), text selection, quick questions (הקשר / ראשי תיבות / מונח קבלי), streamed answers, follow-ups with extra crops, notes as context, move/rename/delete with undo.
- Changes from the plan: the client is the mock's plain-TypeScript UI (no React); photos are served through `/api/images/:id` behind the login cookie instead of signed URLs; ChatGPT is not wired yet (needs an OpenAI key to test).

## Run locally
```
npm install
# Postgres: postgres://book:book@localhost:5432/book (or set DATABASE_URL)
npm run build && APP_PASSWORD=... env "limud-transcript=..." "limud-chat=..." npm start   # http://localhost:8080
# dev: npm run dev:server  +  npm run dev:client (Vite proxies /api)
```

## Deploy on Railway
1. New project → Deploy from GitHub repo (this repo/branch). Add a **Postgres** database and a **Bucket**.
2. Service variables: `APP_PASSWORD`, `COOKIE_SECRET` (random, 32+ chars), `limud-transcript` (transcription key), `limud-chat` (chat key), `DATABASE_URL=${{Postgres.DATABASE_URL}}`, and the bucket's values as `S3_BUCKET`, `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `NODE_ENV=production`.
3. Build `npm run build`, start `npm start`, health check `/api/health` (in `railway.json`). Migrations run on start.
