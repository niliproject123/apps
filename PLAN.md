# Book Study App — Plan & Research (v1)

Mobile-first web app (opened in the phone browser, nothing to install) for studying Hebrew book pages (incl. Gemara) with AI.
Single user. Simplest working solution; extend later.

## Features (v1)
1. **Folders** (one level) with background notes.
2. **Pages**: take a photo (camera) or pick from gallery (screenshots too) → auto-transcribe → editable text. Page notes.
3. **Ask from the photo**: pinch-zoom/pan, switch to Draw mode, draw a freehand shape (lasso) → only the inside is cropped and sent. Undo / Clear.
4. **Ask from the text**: select text → "Ask" button.
5. **Chat**: answer + follow-ups, saved per page.
6. **Settings**: model provider (Claude / ChatGPT), password.

## Stack
| Part | Choice | Why |
|---|---|---|
| Frontend | React + TypeScript + Vite, RTL | User's stack |
| Backend | Vercel Functions (Node, TS) in `/api` | Hides API keys, free on Hobby |
| Images | Vercel Blob (client upload) | 1 GB free, bypasses 4.5 MB function limit |
| Data (folders/pages/chats JSON) | Upstash Redis via Vercel Marketplace | Free 256 MB / 500K cmds/month, env vars auto-injected |
| Auth | Single `APP_PASSWORD` env var, checked by every function | Single user |

## Research findings (knots → solutions)

### 1. API keys — any standard key supports images
- **Claude**: API key from console.anthropic.com (prepaid credits). **Separate from a Claude.ai subscription.**
- **OpenAI**: API key from platform.openai.com (separate billing). **A ChatGPT Plus subscription does not include API access.**
- No special "vision" key needed; all current models accept images.
- Models (configurable via env):
  - Claude: `claude-opus-5-5` ($4 / $20 per 1M tokens) — default.
  - OpenAI: `gpt-6.1-sol` ($2 / $10) or flagship `gpt-6-astra` ($10 / $50). Responses API, `input_image` with base64 data URL.

### 2. Camera from a website — yes
- `<input type="file" accept="image/*" capture="environment">` opens the rear camera. HTTPS required (Vercel provides it).
- Second button without `capture` → gallery/screenshots.
- iPhone may give HEIC → we always re-encode in the browser via canvas to JPEG (also fixes rotation and size).

### 3. Image size limits
- Phone photos are 3–12 MB; **Vercel function body limit is 4.5 MB** (413 error).
- Claude: max 10 MB/image, long edge >2576 px is downscaled anyway (Opus 5.5 high-res tier, ~4,784 tokens).
- **Solution**: browser resizes before upload:
  - Stored page image: long edge 4000 px JPEG q0.9 (keeps detail for zoomed crops), uploaded directly to Blob.
  - Sent for transcription: long edge 2576 px JPEG q0.85 (~0.5–1.5 MB).
  - Crops: cut from the 4000 px image, then capped at 2576 px → small text gets *more* detail when you zoom in.

### 4. Storage — browser-only is NOT safe on iPhone
- Safari may evict site data after inactivity; `navigator.storage.persist()` is granted mainly to Home Screen apps.
- **Solution**: cloud storage (Blob + Redis). Data survives, works on any device.
- Supabase rejected: free projects pause after inactivity.

### 5. Vercel limits
- Hobby: free, personal/non-commercial use — OK.
- Max function duration 300 s (transcription ~20–90 s — OK).
- Response limit doesn't apply to streamed responses → stream AI answers.

### 6. Costs (estimate, Claude Opus 5.5)
- Transcribe a page: ~$0.03–0.10.
- A question: ~$0.01–0.05.

### 7. Mobile drawing UX
- Pointer events on a canvas; **Move/Zoom vs Draw** mode toggle (one finger can't both pan and draw).
- Lasso closes on finger lift; crop = bounding box of the shape, outside filled white.
- Text selection: native selection on RTL text + our own "Ask" button in a bottom bar (avoids the iOS selection menu).

### 8. Hebrew / Gemara
- RTL layout, Hebrew font with nikud support (Noto Serif Hebrew).
- Gemara/Rashi handled by the transcription prompt (main text, Rashi, Tosafot as labeled sections).
- Risk: OCR on Rashi script may be imperfect → editable text + photo-crop ask still work.

### 9. Context sent with every question
Folder notes + page notes + full transcription + selection (crop image or text) + chat history.

## Data model
```
Folder { id, name, notes, createdAt }
Page   { id, folderId, imageUrl, transcription, notes, createdAt }
Chat   { id, pageId, selection: { type: 'image', url } | { type: 'text', text }, messages: [{ role, content }] }
```

## API (Vercel Functions)
- `POST /api/upload` — Blob client-upload token
- `GET/POST/PUT/DELETE /api/folders`, `/api/pages`, `/api/chats`
- `POST /api/transcribe` — page image → Hebrew text
- `POST /api/ask` — streamed answer

## Setup (user, one time)
1. Import the GitHub repo in Vercel.
2. Storage tab → create **Blob** store and **Upstash Redis** (Marketplace) → connect to project (env vars auto-added).
3. Add env vars: `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `APP_PASSWORD`.
4. Old `geonic-timeline` Vercel project: set Root Directory to `geonic-timeline`.

## Build order
1. Scaffold + password + deploy skeleton.
2. Folders & pages (CRUD).
3. Camera/gallery + resize + Blob upload.
4. Transcription.
5. Zoom + lasso crop + ask.
6. Text selection + ask.
7. Chat with streaming.
