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

## Status (built) — v2: one service, no database, no login
- **One service**: `server/index.ts` (plain Node `http`, only dependency `@anthropic-ai/sdk`) serves `public/index.html` and relays Claude calls at `POST /api/ai` so the API key stays on the server. `GET /api/ai` tells the page whether Claude is configured.
- **Everything is stored on the phone**: folders, pages (photos as blobs), transcripts, notes and chats live in the browser's IndexedDB. Nothing is kept on the server. Clearing the site's data deletes them.
- **No login**: a per-IP limit (`RATE_PER_HOUR`, default 150 Claude calls) protects the key.
- **The same page runs in two places**: inside claude.ai as an artifact (Claude through the viewer's own account) and on Railway (Claude through the server). If Claude is off or unavailable, it shows demo transcripts and answers.
- **Capture flow**: "צלם דף" opens the camera; each photo lands in a tray where you can shoot the next page, add from the gallery, or open any page right away while transcription runs in the background.
- Not built: ChatGPT (needs an OpenAI key), export/backup of the local data.

## Run locally
```
npm install
npm run build && env "limud-transcript=..." "limud-chat=..." npm start   # http://localhost:8080
```

## Deploy on Railway
1. One service from this GitHub repo (branch `master`). No database or bucket is needed; remove the old Postgres/Bucket services.
2. Variables: `limud-transcript` (transcription key) and `limud-chat` (chat key), or a single `ANTHROPIC_API_KEY`. Optional: `CLAUDE_MODEL`, `TRANSCRIBE_EFFORT`, `CHAT_EFFORT`, `RATE_PER_HOUR`.
3. Build `npm run build`, start `npm start`, health check `/api/health` (in `railway.json`).
