import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("./public/", import.meta.url));
const version = (await readFile(new URL("./VERSION", import.meta.url), "utf8")).trim();
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml" };

http.createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (path === "/api/health") {
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(JSON.stringify({ ok: true, v: version }));
  }
  const file = normalize(join(root, path === "/" ? "index.html" : path === "/eng" || path === "/eng/" ? "eng/index.html" : path));
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  try {
    let body = await readFile(file);
    if (file.endsWith("index.html")) body = body.toString().replaceAll("__VERSION__", version);
    res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream", "cache-control": "no-cache" });
    res.end(body);
  } catch {
    res.writeHead(404); res.end("Not found");
  }
}).listen(process.env.PORT ?? 8080);
