# Limud

Vite (plain HTML/JS) + zero-dependency Node API. Old project lives on branch `book`.

- `npm run dev` – Vite on :5173, API on :8080 (proxied at `/api`)
- `npm run build && npm start` – production, serves `dist/` + API on `$PORT` (default 8080)
- Add API routes in `server.js` → `api` map.

Deploy: Railway auto-deploys from git (`railway.json`). https://limud.up.railway.app
