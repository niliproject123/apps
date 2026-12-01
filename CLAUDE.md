# Limud — notes for Claude

- **Version counter:** `VERSION` holds the app version (an integer). Raise it by 1 in every release commit. The app shows it ("Version N") and reloads itself when the server's version differs.
- `public/index.html` is the whole app (one file, no build step). `server/index.ts` serves it and relays AI calls with the key the user entered in the app.
