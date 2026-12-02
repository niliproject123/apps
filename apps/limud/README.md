# Limud

**Study any book page with AI.** Photograph a page, circle a passage with your finger, and ask: the answer is about exactly what you marked.

Works with **Claude**, **ChatGPT** or **Gemini**, using your own API key.

<p align="center"><img src="docs/demo.gif" width="300" alt="Marking a passage and asking about it"></p>

## Features

- **Photo → text.** Each page is transcribed by the AI. You can read and select the text, or work directly on the image.
- **Mark and ask.** Circle a passage on the photo, or select text, then tap a question button or type your own.
- **Your own question buttons.** Add, edit and reorder the predefined prompts (⚙ next to the buttons).
- **Follow-up chat** per page, with the page and your notes as context.
- **Projects and folders** for books, chapters and courses, with notes that guide every answer.
- **Private by design.** Pages, notes and chats stay in your browser (IndexedDB). There is no account and no database.
- **Installable** on a phone home screen (PWA).

## Your API key

Open **Settings → AI provider**, pick a provider and paste a key:

| Provider | Get a key |
|---|---|
| Claude (Anthropic) | https://console.anthropic.com/settings/keys |
| ChatGPT (OpenAI) | https://platform.openai.com/api-keys |
| Gemini (Google) | https://aistudio.google.com/app/apikey |

**Test** checks the key and lists the models it can use.

The key is stored only on your device. It is sent with each request to the Limud server, which passes it to the provider and does not store or log it. If you self-host, that server is yours.

## Run it

Requires Node.js 22 or later.

```bash
git clone <this repo>
cd limud
npm install
npm run build
npm start          # http://localhost:8080
```

To use it on your phone, deploy it anywhere that runs Node (Railway, Render, Fly.io, a VPS) and open the URL. `railway.json` is included, so Railway works with no configuration. No environment variables are required. Optional settings are listed in `.env.example`.

## How it works

| Part | What it does |
|---|---|
| `public/index.html` | The whole app in one file: UI, storage, image marking and chat. No build step. |
| `server/index.ts` | Serves the app and relays AI requests (streaming) with the official SDKs: `@anthropic-ai/sdk`, `openai` and `@google/genai`. |
| `GET /api/models` | Checks a key and lists its models. |
| `POST /api/ai` | Sends a transcription or question request and streams back the answer. |

## License

MIT
