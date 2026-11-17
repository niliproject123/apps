// @ts-nocheck — a small DOM app; data shapes come from server/routes/api.ts
import "./styles.css";

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
const count = (n, one, many) => (n === 1 ? one : `${n} ${many}`);
const ICONS = {
  camera: '<path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h2l1.5-2h6l1.5 2h2A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/><circle cx="12" cy="13" r="3.5"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="9.5" r="1.8"/><path d="M21 16l-5-5-9 9"/>',
  folder: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2.5h6.5A2.5 2.5 0 0 1 21 10v7.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/>',
  folderPlus: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2.5h6.5A2.5 2.5 0 0 1 21 10v7.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/><path d="M12 11v6M9 14h6"/>',
  back: '<path d="M9 5l7 7-7 7"/>', chev: '<path d="M15 5l-7 7 7 7"/>',
  more: '<circle cx="5" cy="12" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="19" cy="12" r="1.5" fill="currentColor"/>',
  lasso: '<path d="M12 4c5 0 8 2.5 8 5.5S16.5 15 12 15 4 12.5 4 9.5 7 4 12 4z"/><path d="M7.5 14.5c-1 2 0 3.5 1.8 3.5s1.7 1.8.7 3"/>',
  undo: '<path d="M9 8h6a5 5 0 0 1 0 10H8"/><path d="M12 5L9 8l3 3"/>',
  fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  send: '<path d="M19 12H5m6-6l-6 6 6 6"/>',
  scissors: '<circle cx="6" cy="7" r="2.5"/><circle cx="6" cy="17" r="2.5"/><path d="M8.2 8.4L20 18M8.2 15.6L20 6"/>',
  chat: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V17A2.5 2.5 0 0 1 4 14.5z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  note: '<path d="M6 3.5h9l3.5 3.5v13.5H6z"/><path d="M9 11h6M9 15h6"/>',
  pencil: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  trash: '<path d="M4 7h16M10 7V4.5h4V7M6.5 7l1 13h9l1-13"/>',
  move: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2.5h6.5A2.5 2.5 0 0 1 21 10v7.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/><path d="M14.5 13.5h-6m2.5-2.5l-2.5 2.5 2.5 2.5"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6"/>',
  stop: '<rect x="7" y="7" width="10" height="10" rx="1.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  pages: '<rect x="8" y="3" width="12" height="15" rx="2"/><path d="M5 7v12a2 2 0 0 0 2 2h9"/>',
  logout: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M9 8l-4 4 4 4M5 12h11"/>'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

/* ---------- API ---------- */
class LoginNeeded extends Error {}
async function api(method, url, body?) {
  const opt: RequestInit = { method, headers: {} };
  if (body instanceof FormData) opt.body = body;
  else if (body !== undefined) { opt.headers = { "content-type": "application/json" }; opt.body = JSON.stringify(body); }
  const r = await fetch(url, opt);
  if (r.status === 401) { showLogin(); throw new LoginNeeded("login"); }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || "משהו השתבש. נסה שוב.");
  return data;
}
const GET = u => api("GET", u), POST = (u, b = {}) => api("POST", u, b), PATCH = (u, b) => api("PATCH", u, b), DEL = u => api("DELETE", u);

/** POST that answers with NDJSON lines (Claude's answer as it is written). */
async function streamPost(url, body, onLine, signal) {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal });
  if (r.status === 401) { showLogin(); throw new LoginNeeded("login"); }
  if (!r.ok || !r.body) throw new Error((await r.json().catch(() => ({}))).error || "משהו השתבש");
  const reader = r.body.getReader(), dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf("\n")) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); if (line.trim()) onLine(JSON.parse(line)); }
  }
}

/* ---------- state (a client copy of the server data) ---------- */
let db = { rootId: "", model: "", folders: {}, pages: {}, chats: {}, messages: {} };
async function loadState() {
  const s = await GET("/api/state");
  db = {
    rootId: s.rootId, model: s.model, messages: db.messages,
    folders: Object.fromEntries(s.folders.map(f => [f.id, f])),
    pages: Object.fromEntries(s.pages.map(p => [p.id, p])),
    chats: Object.fromEntries(s.chats.map(c => [c.id, c])),
  };
}
const S = { view: { name: "folder", id: "" }, attach: null, drafts: {}, running: {}, vs: {}, lastSel: "", stripOpen: false, uploadTo: "", opened: "" };
const isRoot = id => id === db.rootId;
const kids = id => Object.values(db.folders).filter(f => f.parentId === id).sort((a, b) => a.pos - b.pos);
const pagesIn = id => Object.values(db.pages).filter(p => p.folderId === id).sort((a, b) => a.pos - b.pos || a.createdAt.localeCompare(b.createdAt));
const chatsOf = id => Object.values(db.chats).filter(c => c.pageId === id).sort((a, b) => b.createdAt - a.createdAt);
function path(fid) { const out = []; let f = db.folders[fid]; while (f) { out.unshift(f); f = db.folders[f.parentId]; } return out; }
function isUnder(fid, ancestorId) { let f = db.folders[fid]; while (f) { if (f.id === ancestorId) return true; f = db.folders[f.parentId]; } return false; }
const imgURL = p => (p?.display ? `/api/images/${p.display}` : "");
const thumbURL = p => (p?.thumb ? `/api/images/${p.thumb}` : "");
const cropURL = id => `/api/images/${id}`;
const startOfDay = t => { const x = new Date(t); x.setHours(0, 0, 0, 0); return x.getTime(); };
function ago(t) { const d = Math.round((startOfDay(Date.now()) - startOfDay(t)) / 864e5); return d <= 0 ? "היום" : d === 1 ? "אתמול" : d < 7 ? `לפני ${d} ימים` : new Date(t).toLocaleDateString("he-IL"); }

const CHIPS = [
  { label: "הקשר", q: "תן לי את ההקשר: איפה אנחנו, מה בא לפני ומה אחרי, ולמה זה כתוב כאן." },
  { label: "ראשי תיבות", q: "פענח את ראשי התיבות והקיצורים בקטע, והסבר כל אחד בקצרה." },
  { label: "מונח קבלי", q: "יש כאן מונח קבלי? הסבר אותו בפשטות ומה משמעותו בהקשר הזה." }
];

/* ---------- uploads: camera or gallery → original-quality JPEG → server ---------- */
function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
async function prepare(file) {
  // Keep the original bytes when we can (best for transcription); convert HEIC/huge photos to JPEG ≤ 16 MP (iPhone canvas limit).
  let img;
  try { img = await loadImg(URL.createObjectURL(file)); } catch { if (/jpe?g|png|webp/.test(file.type)) return file; throw new Error("לא הצלחתי לפתוח את התמונה. נסה לבחור קובץ JPEG."); }
  const W = img.naturalWidth, H = img.naturalHeight, k = Math.min(1, Math.sqrt(16e6 / (W * H)));
  if (k === 1 && /jpe?g/.test(file.type)) return file;
  const c = document.createElement("canvas"); c.width = Math.round(W * k); c.height = Math.round(H * k);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return await new Promise(r => c.toBlob(r, "image/jpeg", 0.95));
}
async function upload(files, folderId) {
  let first = null;
  for (let i = 0; i < files.length; i++) {
    toast(files.length > 1 ? `מעלה דף ${i + 1} מתוך ${files.length}…` : "מעלה את הדף…", null, 60000);
    try {
      const fd = new FormData();
      fd.append("folderId", folderId);
      fd.append("file", await prepare(files[i]), "page.jpg");
      const p = await api("POST", "/api/pages", fd);
      db.pages[p.id] = p;
      if (!first) { first = p; go({ name: "page", id: p.id, tab: "image" }); }
      else livePage(p.id);
    } catch (e) { if (!(e instanceof LoginNeeded)) toast(e.message); return; }
  }
  toast(files.length > 1 ? `נוספו ${files.length} דפים. התמלול רץ ברקע.` : "הדף נשמר. התמלול רץ ברקע.");
}
$("#camIn").onchange = e => { const f = [...e.target.files]; e.target.value = ""; if (f.length) upload(f, S.uploadTo || db.rootId); };
$("#galIn").onchange = e => { const f = [...e.target.files]; e.target.value = ""; if (f.length) upload(f, S.uploadTo || db.rootId); };

/* transcription runs on the server; poll pages that are still being transcribed */
setInterval(async () => {
  for (const p of Object.values(db.pages).filter(p => p.status === "transcribing")) {
    try {
      const np = await GET(`/api/pages/${p.id}`);
      const statusChanged = np.status !== p.status, textChanged = np.transcript !== p.transcript;
      Object.assign(p, np);
      if (statusChanged || textChanged) livePage(p.id, !statusChanged);
    } catch {}
  }
}, 2500);

/* ---------- rendering ---------- */
const screen = $("#screen");
function go(v) { S.view = v; closeSheet(); render(); }
function render() {
  const v = S.view;
  if (!db.rootId) return;
  if (v.name === "folder" && !db.folders[v.id]) v.id = db.rootId;
  if (v.name === "page" && !db.pages[v.id]) return go({ name: "folder", id: db.rootId });
  if (v.name === "chat" && !db.chats[v.id]) return go({ name: "folder", id: db.rootId });
  if (v.name === "folder") renderFolder(v.id);
  else if (v.name === "page") renderPage(v.id, v.tab || "image");
  else renderChat(v.id);
}

function pageBadge(p) {
  if (p.status === "transcribing") return '<span class="badge busy">מתמלל…</span>';
  if (p.status === "error") return '<span class="badge err">התמלול נכשל</span>';
  const n = chatsOf(p.id).length;
  return n ? `<span class="badge">${count(n, "שיחה אחת", "שיחות")}</span>` : '<span class="badge">מוכן</span>';
}
function renderFolder(id) {
  const f = db.folders[id], subs = kids(id), pages = pagesIn(id), root = isRoot(id);
  S.uploadTo = id;
  let h = root
    ? `<header class="bar"><h1 class="brand">הלימוד שלי</h1><button class="icon-btn" data-act="settings" aria-label="הגדרות">${ic("gear")}</button></header>`
    : `<header class="bar"><button class="icon-btn" data-act="open-folder" data-id="${f.parentId}" aria-label="חזרה">${ic("back")}</button><h1>${esc(f.name)}</h1><button class="icon-btn" data-act="folder-menu" data-id="${id}" aria-label="אפשרויות לתיקייה">${ic("more")}</button></header>
       <nav class="crumbs" aria-label="מיקום">${path(id).map((x, i, a) => i === a.length - 1 ? `<span class="here">${esc(x.name)}</span>` : `<button data-act="open-folder" data-id="${x.id}">${esc(x.name)}</button><span>›</span>`).join("")}</nav>`;
  h += `<main class="scroll">`;
  if (root) {
    const recent = Object.values(db.folders).filter(x => x.lastAt && db.pages[x.lastPageId]?.folderId === x.id).sort((a, b) => b.lastAt - a.lastAt).slice(0, 6);
    if (recent.length) h += `<section><h2 class="sec-label">ממשיכים ללמוד</h2><div class="list">${recent.map(x => {
      const p = db.pages[x.lastPageId], ps = pagesIn(x.id), i = ps.indexOf(p) + 1;
      const trail = path(x.id).filter(y => !isRoot(y.id) && y.id !== x.id).map(y => y.name).join(" › ");
      return `<button class="row cont" data-act="open-page" data-id="${p.id}"><span class="ct">${thumbURL(p) ? `<img src="${thumbURL(p)}" alt="">` : ""}</span><span class="tx"><div class="n">${esc(x.name)}</div>${trail ? `<div class="m">${esc(trail)}</div>` : ""}<div class="m"><b>${esc(p.title)}</b> · דף ${i} מתוך ${ps.length} · ${ago(x.lastAt)}</div></span><span class="chev">${ic("chev")}</span></button>`;
    }).join("")}</div></section>`;
  } else {
    if (db.pages[f.lastPageId]?.folderId === id) {
      const lp = db.pages[f.lastPageId];
      h += `<button class="btn" style="justify-content:flex-start" data-act="open-page" data-id="${lp.id}">${ic("image")}<span>המשך מ״${esc(lp.title)}״ · דף ${pages.indexOf(lp) + 1} מתוך ${pages.length}</span></button>`;
    }
    h += f.notes
      ? `<section class="notes"><div class="h"><b>רקע לתיקייה</b><button data-act="edit-notes" data-kind="folder" data-id="${id}">ערוך</button></div><p>${esc(f.notes)}</p></section>`
      : `<button class="notes empty" data-act="edit-notes" data-kind="folder" data-id="${id}">+ הוסף רקע לתיקייה. Claude יקבל אותו בכל שאלה על הדפים כאן.</button>`;
  }
  if (subs.length) h += `<section><h2 class="sec-label">${root ? "הספרים שלי" : "תיקיות"}</h2><div class="list">${subs.map(s => {
    const n1 = kids(s.id).length, n2 = pagesIn(s.id).length;
    const meta = [n1 ? count(n1, "תיקייה אחת", "תיקיות") : "", n2 ? count(n2, "דף אחד", "דפים") : ""].filter(Boolean).join(" · ") || "ריקה";
    return `<button class="row" data-act="open-folder" data-id="${s.id}"><span class="fi">${ic("folder")}</span><span class="tx"><div class="n">${esc(s.name)}</div><div class="m">${meta}</div></span><span class="chev">${ic("chev")}</span></button>`;
  }).join("")}</div></section>`;
  if (pages.length) h += `<section><h2 class="sec-label">דפים</h2><div class="grid">${pages.map(p => `
    <div class="card"><button data-act="open-page" data-id="${p.id}" style="display:flex;flex-direction:column;gap:6px;text-align:start">
      <div class="thumb">${thumbURL(p) ? `<img src="${thumbURL(p)}" alt="" loading="lazy">` : ""}</div>
      <div class="t">${esc(p.title)}</div><div class="m">${pageBadge(p)}</div></button>
      <button class="more" data-act="page-menu" data-id="${p.id}" aria-label="אפשרויות לדף">${ic("more")}</button></div>`).join("")}</div></section>`;
  if (!subs.length && !pages.length) h += root
    ? `<div class="empty-state">עוד אין כאן כלום.<br>צור תיקייה לספר שאתה לומד (״+ תיקייה״), ובתוכה צלם דפים.</div>`
    : `<div class="empty-state">התיקייה ריקה.<br>צלם דף, או צור תת־תיקייה (למשל פרק).</div>`;
  h += `</main><footer class="dock">
    <button class="btn" data-act="new-folder" data-id="${id}" aria-label="תיקייה חדשה">${ic("folderPlus")}<span>תיקייה</span></button>
    <button class="btn" data-act="gallery" aria-label="בחר מהגלריה">${ic("image")}</button>
    <button class="btn primary" data-act="camera">${ic("camera")}צלם דף</button></footer>`;
  screen.innerHTML = h;
}

function md(s) {
  return esc(s).split(/\n{2,}/).map(b => {
    const lines = b.split("\n").filter(l => l.trim() !== "");
    if (!lines.length) return "";
    const inl = x => x.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    let head = "";
    if (/^#{1,4} /.test(lines[0])) head = `<h4>${inl(lines.shift().replace(/^#+ /, ""))}</h4>`;
    if (!lines.length) return head;
    if (lines.every(l => /^\s*[-•*] /.test(l))) return head + "<ul>" + lines.map(l => `<li>${inl(l.replace(/^\s*[-•*] /, ""))}</li>`).join("") + "</ul>";
    if (lines.every(l => /^\s*\d+[.)] /.test(l))) return head + "<ol>" + lines.map(l => `<li>${inl(l.replace(/^\s*\d+[.)] /, ""))}</li>`).join("") + "</ol>";
    return head + `<p>${lines.map(inl).join("<br>")}</p>`;
  }).join("");
}

function statusPill(p) {
  if (p.status === "transcribing") return '<span class="pill busy">מתמלל את הדף · אפשר כבר לסמן ולשאול</span>';
  if (p.status === "error") return `<span class="pill">התמלול נכשל · <button data-act="retranscribe" data-id="${p.id}">נסה שוב</button></span>`;
  return "";
}
function hintPill(p) {
  const vs = S.vs[p.id], st = statusPill(p);
  if (st || vs.poly) return st;
  return vs.mode === "draw" ? '<span class="pill">סמן באצבע אחת · שתי אצבעות לזום</span>' : "";
}
function renderPage(id, tab) {
  const p = db.pages[id], vs = (S.vs[id] ||= { mode: "move", poly: null, s: 0 });
  const fo = db.folders[p.folderId];
  if (fo) { fo.lastPageId = id; fo.lastAt = Date.now(); }
  if (S.opened !== id) { S.opened = id; POST(`/api/pages/${id}/opened`).catch(() => {}); }
  S.uploadTo = p.folderId;
  const nChats = chatsOf(id).length, ps = pagesIn(p.folderId), idx = ps.indexOf(p);
  const strip = !S.stripOpen ? "" : `<nav class="strip" aria-label="הדפים בתיקייה">${ps.map((q, i) => `<button class="sth${q.id === id ? " on" : ""}" data-act="open-page" data-keep-tab="1" data-id="${q.id}" aria-label="${esc(q.title)}"><img src="${thumbURL(q)}" alt="" loading="lazy"><span>${i + 1}</span></button>`).join("")}<button class="sth add" data-act="camera" aria-label="צלם עוד דפים לתיקייה">${ic("camera")}</button></nav>`;
  let h = `<header class="bar"><button class="icon-btn" data-act="open-folder" data-id="${p.folderId}" aria-label="חזרה לתיקייה">${ic("back")}</button><h1>${esc(p.title)}</h1><button class="cnt" data-act="toggle-strip" aria-pressed="${!!S.stripOpen}" aria-label="הצג את כל הדפים">${ic("pages")}<span>${idx + 1} מתוך ${ps.length}</span></button><button class="icon-btn" data-act="page-menu" data-id="${id}" aria-label="אפשרויות לדף">${ic("more")}</button></header>`;
  if (S.attach) h += `<div class="banner"><span>סמן קטע בדף כדי להוסיף אותו לשיחה</span><button data-act="cancel-attach">ביטול</button></div>`;
  h += `<div class="tabs" role="tablist">
    <button role="tab" aria-selected="${tab === "image"}" data-act="tab" data-tab="image">תמונה</button>
    <button role="tab" aria-selected="${tab === "text"}" data-act="tab" data-tab="text">טקסט</button>
    <button role="tab" aria-selected="${tab === "chats"}" data-act="tab" data-tab="chats">שיחות${nChats ? ` · ${nChats}` : ""}</button></div>`;
  if (tab === "image") {
    h += `<div class="pane"><div class="vwrap"><div class="viewer" id="viewer"><div class="stage" id="stage" style="width:${p.w}px;height:${p.h}px">
        <img id="pageImg" src="${imgURL(p)}" width="${p.w}" height="${p.h}" alt="צילום הדף">
        <svg viewBox="0 0 ${p.w} ${p.h}" width="${p.w}" height="${p.h}"><path id="shade" class="shade" fill-rule="evenodd"/><path id="lassoPath" class="lasso" vector-effect="non-scaling-stroke"/></svg></div></div>
      <div class="float-top" id="topPill">${hintPill(p)}</div>
      <div class="askbar" id="askbar" hidden></div>
      <div class="tools">
        <button class="mark-btn" data-act="toggle-strip" aria-pressed="${!!S.stripOpen}" aria-label="הצג את כל הדפים">${ic("pages")}<span dir="ltr">${idx + 1}/${ps.length}</span></button>
        <button class="mark-btn" data-act="toggle-draw" aria-pressed="${vs.mode === "draw"}">${ic("lasso")}סמן</button>
        <button class="round" data-act="clear-lasso" aria-label="נקה סימון">${ic("undo")}</button>
        <button class="round" data-act="fit" aria-label="הצג דף שלם">${ic("fit")}</button></div></div>${strip}</div>`;
  } else if (tab === "text") {
    h += `<div class="pane"><main class="scroll" style="padding-bottom:140px">
      ${p.notes ? `<section class="notes"><div class="h"><b>רקע לדף</b><button data-act="edit-notes" data-kind="page" data-id="${id}">ערוך</button></div><p>${esc(p.notes)}</p></section>` : `<button class="notes empty" data-act="edit-notes" data-kind="page" data-id="${id}">+ הוסף רקע לדף</button>`}
      <section class="doc" id="docBox">${docInner(p)}</section></main>
      <div class="askbar selbar" id="selbar" hidden><div class="top"><span class="q" id="selq"></span></div><div class="chips">${chipBtns("sel")}<button class="chip" data-act="ask-more" data-src="sel">שאלה אחרת…</button></div></div>${strip}</div>`;
  } else {
    const cs = chatsOf(id);
    h += `<div class="pane"><main class="scroll">
      ${cs.length ? `<div class="list">${cs.map(c => `<button class="row chatrow" data-act="open-chat" data-id="${c.id}"><span class="fi">${ic("chat")}</span><span class="tx"><div class="n">${esc(c.title)}</div><div class="prev">${esc((c.lastAnswer || "").replace(/\*\*/g, ""))}</div></span></button>`).join("")}</div>`
        : `<div class="empty-state">עוד אין שיחות על הדף הזה.<br>סמן קטע בתמונה או בטקסט ובחר שאלה.</div>`}
      <button class="btn" data-act="ask-more" data-src="none">${ic("plus")}שאלה כללית על הדף</button></main></div>`;
  }
  screen.innerHTML = h;
  if (tab === "image") mountViewer(p);
  if (tab === "text") $("#selbar").addEventListener("mousedown", e => e.preventDefault());
  screen.querySelector(".sth.on")?.scrollIntoView({ inline: "center", block: "nearest" });
}
function docInner(p) {
  if (S.editing === p.id) return `<textarea class="field edit" id="editArea" aria-label="עריכת התמלול">${esc(p.transcript)}</textarea><div class="row-end" style="margin-top:10px"><button class="btn small" data-act="cancel-edit">ביטול</button><button class="btn small primary" style="flex:none" data-act="save-edit" data-id="${p.id}">שמור</button></div>`;
  const meta = p.status === "transcribing" ? "מתמלל…" : p.transcript ? "תומלל ע״י Claude" : "";
  return `<div class="tools-row"><span class="meta">${meta}${p.transcript ? " · סמן טקסט כדי לשאול" : ""}</span>${p.status === "ready" ? `<button class="btn small" data-act="edit-text" data-id="${p.id}">${ic("pencil")}ערוך</button>` : ""}</div>
    ${p.status === "error" ? `<div class="errbox"><span>${esc(p.error || "התמלול נכשל.")}</span><button class="btn small" data-act="retranscribe" data-id="${p.id}">נסה שוב</button></div>` : ""}
    <div class="transcript" id="transcript">${p.transcript ? md(p.transcript) : ""}${p.status === "transcribing" ? '<span class="caret"></span>' : ""}</div>`;
}
const chipBtns = src => CHIPS.map((c, i) => `<button class="chip${i === 0 ? " main" : ""}" data-act="quick-ask" data-src="${src}" data-i="${i}">${c.label}</button>`).join("");

function livePage(id, light?) {
  const v = S.view;
  if (v.name === "folder") { if (!light) renderFolder(v.id); return; }
  if (v.name !== "page" || v.id !== id) return;
  const p = db.pages[id];
  const h1 = screen.querySelector(".bar h1"); if (h1) h1.textContent = p.title;
  const tp = $("#topPill"); if (tp) tp.innerHTML = hintPill(p);
  const d = $("#docBox"); if (d && S.editing !== id) d.innerHTML = docInner(p);
}

/* ---------- viewer: pinch zoom, pan, freehand lasso ---------- */
let VW = null;
function mountViewer(p) {
  const vp = $("#viewer"), stage = $("#stage"), img = $("#pageImg"), vs = S.vs[p.id];
  const W = p.w, H = p.h;
  const apply = () => { stage.style.transform = `translate(${vs.tx}px,${vs.ty}px) scale(${vs.s})`; };
  const fit = () => { const r = vp.getBoundingClientRect(); vs.s = vs.fitS = Math.min(r.width / W, (r.height - 70) / H) * 0.96; vs.tx = (r.width - W * vs.s) / 2; vs.ty = Math.max(8, (r.height - 70 - H * vs.s) / 2); vs.fitted = true; apply(); };
  if (!vs.s || vs.fitted) fit(); else apply();
  const pts = new Map(); let draw = null, pinch = null, pan = null;
  const local = e => { const r = vp.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const toImg = q => ({ x: (q.x - vs.tx) / vs.s, y: (q.y - vs.ty) / vs.s });
  const dpath = a => a.map((q, i) => `${i ? "L" : "M"}${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join("");
  function paint() {
    const lp = $("#lassoPath"), sh = $("#shade");
    const a = draw || vs.poly;
    lp.setAttribute("d", a ? dpath(a) + (vs.poly && !draw ? "Z" : "") : "");
    sh.setAttribute("d", vs.poly && !draw ? `M0 0H${W}V${H}H0Z` + dpath(vs.poly) + "Z" : "");
    showAskbar(p);
  }
  paint();
  vp.onpointerdown = e => {
    e.preventDefault(); // no text-selection drag: it made the browser cancel the next mark
    if (e.isPrimary) { pts.clear(); draw = null; pinch = null; pan = null; try { getSelection().removeAllRanges(); } catch {} }
    try { vp.setPointerCapture(e.pointerId); } catch {}
    pts.set(e.pointerId, local(e));
    if (pts.size === 2) {
      draw = null; pan = null; paint();
      const [a, b] = [...pts.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: vs.s, mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, tx: vs.tx, ty: vs.ty };
    } else if (pts.size === 1) {
      if (vs.mode === "draw") { draw = [toImg(local(e))]; vs.poly = null; $("#topPill").innerHTML = statusPill(p); }
      else pan = local(e);
    }
  };
  vp.onpointermove = e => {
    if (!pts.has(e.pointerId)) return;
    const q = local(e); pts.set(e.pointerId, q);
    if (pinch && pts.size >= 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y), mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const s = Math.min(10, Math.max(0.05, pinch.s * d / pinch.d));
      const ix = (pinch.mid.x - pinch.tx) / pinch.s, iy = (pinch.mid.y - pinch.ty) / pinch.s;
      vs.s = s; vs.tx = mid.x - ix * s; vs.ty = mid.y - iy * s; vs.fitted = false; apply();
    } else if (draw) {
      const ip = toImg(q), l = draw[draw.length - 1];
      if (Math.hypot(ip.x - l.x, ip.y - l.y) > 2.5 / vs.s) { draw.push(ip); paint(); }
    } else if (pan) {
      vs.tx += q.x - pan.x; vs.ty += q.y - pan.y; pan = q; vs.fitted = false; apply();
    }
  };
  const up = e => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (pts.size === 0) {
      pan = null;
      if (draw) {
        const xs = draw.map(q => q.x), ys = draw.map(q => q.y);
        const big = Math.max(...xs) - Math.min(...xs) > W * 0.015 && Math.max(...ys) - Math.min(...ys) > H * 0.01;
        vs.poly = draw.length > 5 && big ? draw.map(q => ({ x: Math.max(0, Math.min(W, q.x)), y: Math.max(0, Math.min(H, q.y)) })) : null;
        draw = null; paint();
      }
    } else if (pts.size === 1 && vs.mode === "move") pan = [...pts.values()][0];
  };
  vp.onpointerup = up; vp.onpointercancel = up; vp.onlostpointercapture = up; vp.ondragstart = e => e.preventDefault();
  vp.onwheel = e => {
    e.preventDefault(); const q = local(e), k = Math.exp(-e.deltaY * 0.0015), s = Math.min(10, Math.max(0.05, vs.s * k));
    vs.tx = q.x - (q.x - vs.tx) * s / vs.s; vs.ty = q.y - (q.y - vs.ty) * s / vs.s; vs.s = s; vs.fitted = false; apply();
  };
  VW = { fit, paint, img, p };
}
function showAskbar(p) {
  const bar = $("#askbar"), vs = S.vs[p.id]; if (!bar) return;
  if (!vs.poly) { bar.hidden = true; return; }
  bar.hidden = false;
  bar.innerHTML = S.attach
    ? `<div class="top"><span class="q">הקטע המסומן יתווסף לשיחה</span></div><button class="btn primary" data-act="attach-crop">${ic("plus")}הוסף לשיחה</button>`
    : `<div class="top"><span class="q">שאל על הקטע שסימנת</span></div><div class="chips">${chipBtns("crop")}<button class="chip" data-act="ask-more" data-src="crop">שאלה אחרת…</button></div>`;
}
/** The marked shape: normalised points for the server (which cuts it from the full-resolution original) + a quick preview. */
async function cropNow() {
  const { img, p } = VW, poly = S.vs[p.id].poly;
  if (!img.complete) await new Promise(r => (img.onload = r));
  const step = Math.max(1, Math.ceil(poly.length / 600));
  const norm = poly.filter((_, i) => i % step === 0).map(q => [+(q.x / p.w).toFixed(5), +(q.y / p.h).toFixed(5)]);
  const xs = poly.map(q => q.x), ys = poly.map(q => q.y), pad = 10;
  const x0 = Math.max(0, Math.floor(Math.min(...xs) - pad)), y0 = Math.max(0, Math.floor(Math.min(...ys) - pad));
  const x1 = Math.min(p.w, Math.ceil(Math.max(...xs) + pad)), y1 = Math.min(p.h, Math.ceil(Math.max(...ys) + pad));
  const k = Math.min(1, 900 / Math.max(x1 - x0, y1 - y0));
  const c = document.createElement("canvas"); c.width = Math.round((x1 - x0) * k); c.height = Math.round((y1 - y0) * k);
  const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  g.scale(k, k); g.beginPath(); poly.forEach((q, i) => (i ? g.lineTo : g.moveTo).call(g, q.x - x0, q.y - y0)); g.closePath(); g.clip();
  g.drawImage(img, x0, y0, x1 - x0, y1 - y0, 0, 0, x1 - x0, y1 - y0);
  return { poly: norm, preview: c.toDataURL("image/jpeg", 0.85) };
}
addEventListener("resize", () => { const v = S.view; if (VW && v.name === "page" && S.vs[v.id]?.fitted && $("#viewer")) VW.fit(); });

/* text selection → ask */
let selT = null;
document.addEventListener("selectionchange", () => {
  const bar = $("#selbar"); if (!bar) return;
  const sel = getSelection(), t = sel.toString().trim(), tr = $("#transcript");
  if (t.length > 1 && tr && sel.rangeCount && tr.contains(sel.anchorNode)) {
    clearTimeout(selT); S.lastSel = t; bar.hidden = false; $("#selq").textContent = "״" + clip(t.replace(/\s+/g, " "), 60) + "״";
  } else { clearTimeout(selT); selT = setTimeout(() => { bar.hidden = true; }, 450); }
});

/* ---------- chat ---------- */
function bubble(chatId, m, i) {
  if (m.role === "user") {
    const crop = m.crop ? cropURL(m.crop) : m.cropPreview;
    return `<div class="msg user">${crop ? `<img class="crop" src="${crop}" alt="הקטע שסומן בדף">` : ""}${m.sel ? `<blockquote>${esc(clip(m.sel, 400))}</blockquote>` : ""}<p>${esc(m.content)}</p></div>`;
  }
  const body = m.pending && !m.content ? '<div class="thinking"><i></i><i></i><i></i><span>חושב…</span></div>' : `<div class="md">${md(m.content)}</div>`;
  let foot = "";
  if (m.pending) foot = `<div class="foot"><button data-act="stop" data-id="${chatId}">${ic("stop")}עצור</button></div>`;
  else if (m.error) foot = `<div class="foot"><span class="e">${esc(m.error)}</span><button data-act="retry" data-id="${chatId}">${ic("refresh")}נסה שוב</button></div>`;
  return `<div class="msg ai" data-i="${i}">${body}${foot}</div>`;
}
async function openChat(id) {
  if (!db.messages[id]) {
    screen.innerHTML = '<div class="loading">טוען…</div>';
    try { db.messages[id] = (await GET(`/api/chats/${id}`)).messages; } catch (e) { if (!(e instanceof LoginNeeded)) toast(e.message); return; }
  }
  if (S.view.name === "chat" && S.view.id === id) renderChat(id);
}
function renderChat(id) {
  const c = db.chats[id], msgs = db.messages[id], d = S.drafts[id] || {};
  if (!msgs) return openChat(id);
  screen.innerHTML = `<header class="bar"><button class="icon-btn" data-act="back-to-page" data-id="${c.pageId}" aria-label="חזרה לדף">${ic("back")}</button><h1>${esc(c.title)}</h1><span class="model-chip">Claude</span></header>
    <main class="scroll msgs" id="msgs">${msgs.map((m, i) => bubble(id, m, i)).join("")}</main>
    <form class="composer" id="composer">
      ${d.crop ? `<div class="att"><img src="${d.crop.preview}" alt="קטע מצורף"><span style="flex:1">קטע מהדף מצורף</span><button type="button" class="icon-btn" data-act="drop-att" data-id="${id}" aria-label="הסר קטע">${ic("x")}</button></div>` : ""}
      <div class="r"><button type="button" class="icon-btn" data-act="chat-mark" data-id="${id}" aria-label="סמן קטע נוסף בדף">${ic("scissors")}</button>
      <textarea class="field" id="chatIn" rows="1" placeholder="המשך לשאול…" aria-label="שאלת המשך">${esc(d.text || "")}</textarea>
      <button type="submit" class="send" aria-label="שלח">${ic("send")}</button></div></form>`;
  const ta = $("#chatIn"), list = $("#msgs");
  const grow = () => { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, 130) + "px"; };
  ta.oninput = () => { (S.drafts[id] ||= {}).text = ta.value; grow(); }; grow();
  ta.onkeydown = e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); $("#composer").requestSubmit(); } };
  $("#composer").onsubmit = async e => {
    e.preventDefault();
    const t = ta.value.trim(), dd = S.drafts[id] || {};
    if (!t && !dd.crop) return;
    if (S.running[id]) return toast("מחכה לסוף התשובה הקודמת…");
    const q = t || "הסבר לי את הקטע הזה.";
    S.drafts[id] = {};
    const local = { role: "user", content: q, cropPreview: dd.crop?.preview };
    db.messages[id].push(local); renderChat(id);
    try { const r = await POST(`/api/chats/${id}/messages`, { question: q, polygon: dd.crop?.poly }); Object.assign(local, r.message); }
    catch (err) { db.messages[id].pop(); S.drafts[id] = { text: t, crop: dd.crop }; renderChat(id); if (!(err instanceof LoginNeeded)) toast(err.message); return; }
    streamAnswer(id);
  };
  list.scrollTop = list.scrollHeight;
}
function refreshChat(id) { if (S.view.name === "chat" && S.view.id === id) renderChat(id); }
function updateBubble(id, i) {
  if (S.view.name !== "chat" || S.view.id !== id) return;
  const list = $("#msgs"), el = list?.querySelector(`[data-i="${i}"]`); if (!el) return;
  const near = list.scrollHeight - list.scrollTop - list.clientHeight < 120;
  el.outerHTML = bubble(id, db.messages[id][i], i);
  if (near) list.scrollTop = list.scrollHeight;
}
async function streamAnswer(chatId, retry = false) {
  const msgs = db.messages[chatId];
  const a = { role: "assistant", content: "", pending: true };
  msgs.push(a);
  const idx = msgs.length - 1, ctl = new AbortController();
  S.running[chatId] = ctl;
  refreshChat(chatId);
  try {
    await streamPost(`/api/chats/${chatId}/answer`, { retry }, line => {
      if (line.type === "delta") { a.content += line.text; updateBubble(chatId, idx); }
      else if (line.type === "done") { a.id = line.message.id; a.content = line.message.content; }
      else if (line.type === "error") { a.id = line.messageId; a.content = line.content || a.content; if (line.code !== "cancelled") a.error = line.message; }
    }, ctl.signal);
  } catch (e) {
    if (e?.name !== "AbortError" && !(e instanceof LoginNeeded)) a.error = "החיבור נקטע. נסה שוב.";
  }
  if (ctl.signal.aborted && !a.content) a.content = "(נעצר)";
  a.pending = false; delete S.running[chatId];
  if (db.chats[chatId] && a.content) db.chats[chatId].lastAnswer = a.content.slice(0, 240);
  refreshChat(chatId);
}
async function startChat(pageId, q, att, label) {
  const what = att.sel ? "״" + clip(att.sel.replace(/\s+/g, " "), 28) + "״" : att.poly ? "קטע מהתמונה" : clip(q, 34);
  const title = (label ? label + " · " : "") + what;
  closeSheet();
  toast("שולח…", null, 15000);
  try {
    const r = await POST("/api/chats", { pageId, title, question: q, selection: att.sel, polygon: att.poly });
    $("#toast").hidden = true;
    db.chats[r.chat.id] = { ...r.chat, lastAnswer: "" };
    db.messages[r.chat.id] = [{ ...r.message, cropPreview: att.preview }];
    go({ name: "chat", id: r.chat.id });
    streamAnswer(r.chat.id);
  } catch (e) { if (!(e instanceof LoginNeeded)) toast(e.message); }
}

/* ---------- sheets & toast ---------- */
function openSheet(html, mount?) { $("#sheetBody").innerHTML = html; $("#sheetWrap").hidden = false; mount && mount(); }
function closeSheet() { $("#sheetWrap").hidden = true; $("#sheetBody").innerHTML = ""; }
addEventListener("keydown", e => { if (e.key === "Escape" && !$("#sheetWrap").hidden) closeSheet(); });
let toastT = null;
function toast(msg, undo?, ms?) {
  const t = $("#toast"); t.innerHTML = `<div><span>${esc(msg)}</span>${undo ? '<button id="undoBtn">בטל</button>' : ""}</div>`; t.hidden = false;
  if (undo) $("#undoBtn").onclick = () => { undo(); t.hidden = true; };
  clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), ms || (undo ? 6000 : 3500));
}
function nameSheet(title, value, btn, onOk) {
  openSheet(`<h2>${title}</h2><form id="nameForm" style="display:flex;flex-direction:column;gap:12px"><input class="field" id="nameIn" maxlength="120" autocomplete="off" value="${esc(value)}" aria-label="שם"><div class="row-end"><button type="submit" class="btn primary" style="flex:none">${btn}</button></div></form>`, () => {
    const i = $("#nameIn"); setTimeout(() => { i.focus(); i.select(); }, 60);
    $("#nameForm").onsubmit = e => { e.preventDefault(); const v = i.value.trim(); if (v) { closeSheet(); onOk(v); } };
  });
}
function moveSheet(kind, id) {
  const cur = kind === "folder" ? db.folders[id].parentId : db.pages[id].folderId;
  const rows = [];
  (function walk(fid, depth) {
    const f = db.folders[fid], bad = kind === "folder" && isUnder(fid, id);
    rows.push(`<button data-act="move-to" data-kind="${kind}" data-id="${id}" data-to="${fid}" ${bad || fid === cur ? "disabled" : ""} style="padding-inline-start:${8 + depth * 22}px">${ic("folder")}<span>${esc(f.name)}</span>${fid === cur ? '<span class="cur">כאן עכשיו</span>' : ""}</button>`);
    if (!(kind === "folder" && fid === id)) kids(fid).forEach(k => walk(k.id, depth + 1));
  })(db.rootId, 0);
  openSheet(`<h2>להעביר לאן?</h2><div class="tree">${rows.join("")}</div>`);
}
function askSheet(pageId, att) {
  S.pendingAsk = { pageId, att };
  openSheet(`<h2>${att.poly || att.sel ? "שאלה על הקטע" : "שאלה על הדף"}</h2>
    ${att.preview ? `<img class="preview-img" src="${att.preview}" alt="הקטע שסימנת">` : ""}
    ${att.sel ? `<blockquote style="margin:0;padding:4px 12px;border-inline-start:3px solid var(--mark);font-family:var(--f-text);font-size:18px">${esc(clip(att.sel, 300))}</blockquote>` : ""}
    <div class="chips">${CHIPS.map((c, i) => `<button class="chip${i === 0 ? " main" : ""}" data-act="sheet-chip" data-i="${i}">${c.label}</button>`).join("")}</div>
    <form id="askForm" style="display:flex;flex-direction:column;gap:10px"><textarea class="field" id="askIn" rows="3" placeholder="או כתוב שאלה משלך…" aria-label="שאלה"></textarea>
    <div class="row-end"><button type="submit" class="btn primary" style="flex:none">${ic("send")}שאל</button></div>
    <p class="hint">Claude יקבל גם את הרקע של התיקיות ושל הדף, ואת התמלול.</p></form>`, () => {
    $("#askForm").onsubmit = e => { e.preventDefault(); const q = $("#askIn").value.trim(); if (q) startChat(pageId, q, att); };
  });
}
function settingsSheet() {
  openSheet(`<h2>הגדרות</h2>
    <div><div class="sec-label">מודל לתמלול ולשאלות</div><div class="opt"><button aria-pressed="true">Claude</button><button disabled>ChatGPT · בקרוב</button></div>
    <p class="hint" style="margin-top:8px">${esc(db.model)}. התמונות והטקסטים נשמרים בשרת שלך, וזמינים מכל טלפון שנכנס עם הסיסמה.</p></div>
    <button class="btn" data-act="logout">${ic("logout")}התנתק</button>`);
}

/* ---------- actions ---------- */
function removeLocalPage(id) { delete db.pages[id]; Object.values(db.chats).filter(c => c.pageId === id).forEach(c => { delete db.chats[c.id]; delete db.messages[c.id]; }); }
const A = {
  "close-sheet": () => closeSheet(),
  "open-folder": el => go({ name: "folder", id: el.dataset.id }),
  "open-page": el => { const v = S.view; go({ name: "page", id: el.dataset.id, tab: v.name === "page" && el.dataset.keepTab ? v.tab || "image" : "image" }); },
  "open-chat": el => go({ name: "chat", id: el.dataset.id }),
  "back-to-page": el => go({ name: "page", id: el.dataset.id, tab: "chats" }),
  tab: el => { S.editing = null; go({ ...S.view, tab: el.dataset.tab }); },
  settings: () => settingsSheet(),
  logout: async () => { await POST("/api/logout").catch(() => {}); closeSheet(); showLogin(); },
  camera: () => $("#camIn").click(),
  gallery: () => $("#galIn").click(),
  "toggle-strip": () => { S.stripOpen = !S.stripOpen; render(); },
  "toggle-draw": el => { const vs = S.vs[S.view.id]; vs.mode = vs.mode === "draw" ? "move" : "draw"; el.setAttribute("aria-pressed", vs.mode === "draw"); const tp = $("#topPill"); if (tp) tp.innerHTML = hintPill(db.pages[S.view.id]); },
  "new-folder": el => nameSheet("תיקייה חדשה", "", "צור", async name => {
    try { const f = await POST("/api/folders", { parentId: el.dataset.id, name }); db.folders[f.id] = f; render(); toast(`נוצרה ״${name}״`); }
    catch (e) { if (!(e instanceof LoginNeeded)) toast(e.message); }
  }),
  "folder-menu": el => {
    const f = db.folders[el.dataset.id];
    openSheet(`<h2>${esc(f.name)}</h2><div class="menu">
      <button data-act="edit-notes" data-kind="folder" data-id="${f.id}">${ic("note")}רקע לתיקייה</button>
      <button data-act="rename" data-kind="folder" data-id="${f.id}">${ic("pencil")}שנה שם</button>
      <button data-act="move" data-kind="folder" data-id="${f.id}">${ic("move")}העבר לתיקייה אחרת</button>
      <button class="danger" data-act="delete" data-kind="folder" data-id="${f.id}">${ic("trash")}מחק תיקייה</button></div>`);
  },
  "page-menu": el => {
    const p = db.pages[el.dataset.id];
    openSheet(`<h2>${esc(p.title)}</h2><div class="menu">
      <button data-act="edit-notes" data-kind="page" data-id="${p.id}">${ic("note")}רקע לדף</button>
      <button data-act="rename" data-kind="page" data-id="${p.id}">${ic("pencil")}שנה שם</button>
      <button data-act="move" data-kind="page" data-id="${p.id}">${ic("move")}העבר לתיקייה אחרת</button>
      <button data-act="retranscribe" data-id="${p.id}">${ic("refresh")}תמלל מחדש</button>
      <button class="danger" data-act="delete" data-kind="page" data-id="${p.id}">${ic("trash")}מחק דף</button></div>`);
  },
  rename: el => {
    const isF = el.dataset.kind === "folder", o = isF ? db.folders[el.dataset.id] : db.pages[el.dataset.id], key = isF ? "name" : "title";
    nameSheet("שינוי שם", o[key], "שמור", async v => {
      const old = o[key]; o[key] = v; render();
      try { await PATCH(`/api/${isF ? "folders" : "pages"}/${o.id}`, { [key]: v }); } catch (e) { o[key] = old; render(); if (!(e instanceof LoginNeeded)) toast(e.message); }
    });
  },
  "edit-notes": el => {
    const isF = el.dataset.kind === "folder", o = isF ? db.folders[el.dataset.id] : db.pages[el.dataset.id];
    openSheet(`<h2>${isF ? "רקע לתיקייה" : "רקע לדף"} · ${esc(isF ? o.name : o.title)}</h2>
      <p class="hint">${isF ? "Claude יקבל את הרקע הזה בכל שאלה על דפים בתיקייה הזו ובכל התיקיות שבתוכה." : "Claude יקבל את הרקע הזה בכל שאלה על הדף."}</p>
      <form id="notesForm" style="display:flex;flex-direction:column;gap:10px"><textarea class="field" id="notesIn" rows="6" placeholder="למשל: מה אני כבר יודע, מה מעניין אותי, באיזו שיטה אני לומד">${esc(o.notes)}</textarea>
      <div class="row-end"><button type="submit" class="btn primary" style="flex:none">שמור</button></div></form>`, () => {
      $("#notesForm").onsubmit = async e => {
        e.preventDefault(); const v = $("#notesIn").value.trim();
        try { await PATCH(`/api/${isF ? "folders" : "pages"}/${o.id}`, { notes: v }); o.notes = v; closeSheet(); render(); toast("הרקע נשמר"); }
        catch (err) { if (!(err instanceof LoginNeeded)) toast(err.message); }
      };
    });
  },
  move: el => moveSheet(el.dataset.kind, el.dataset.id),
  "move-to": async el => {
    const { kind, id, to } = el.dataset;
    try {
      if (kind === "folder") db.folders[id] = await PATCH(`/api/folders/${id}`, { parentId: to });
      else db.pages[id] = await PATCH(`/api/pages/${id}`, { folderId: to });
      closeSheet(); render(); toast(`הועבר אל ״${db.folders[to].name}״`);
    } catch (e) { if (!(e instanceof LoginNeeded)) toast(e.message); }
  },
  delete: el => {
    // Removed from the screen at once; deleted on the server only after the Undo window.
    const { kind, id } = el.dataset, snap = structuredClone(db), view = { ...S.view };
    let name, undone = false;
    if (kind === "page") { name = db.pages[id].title; removeLocalPage(id); }
    else {
      name = db.folders[id].name; const parent = db.folders[id].parentId;
      Object.keys(db.folders).filter(f => isUnder(f, id)).forEach(fid => { pagesIn(fid).forEach(p => removeLocalPage(p.id)); delete db.folders[fid]; });
      if (S.view.name === "folder" && !db.folders[S.view.id]) S.view = { name: "folder", id: parent };
    }
    if (S.view.name === "page" && !db.pages[S.view.id]) S.view = { name: "folder", id: snap.pages[id]?.folderId || db.rootId };
    closeSheet(); render();
    toast(`״${name}״ נמחק`, () => { undone = true; db = snap; S.view = view; render(); });
    setTimeout(() => { if (!undone) DEL(`/api/${kind === "page" ? "pages" : "folders"}/${id}`).catch(() => toast("המחיקה נכשלה")); }, 6500);
  },
  retranscribe: async el => {
    closeSheet();
    try { db.pages[el.dataset.id] = await POST(`/api/pages/${el.dataset.id}/retranscribe`); if (S.view.name === "page") go({ ...S.view, tab: "text" }); else render(); }
    catch (e) { if (!(e instanceof LoginNeeded)) toast(e.message); }
  },
  "clear-lasso": () => { S.vs[S.view.id].poly = null; VW?.paint(); },
  fit: () => VW?.fit(),
  "quick-ask": async el => {
    const c = CHIPS[+el.dataset.i], pid = S.view.id;
    if (el.dataset.src === "sel") { getSelection().removeAllRanges(); startChat(pid, c.q, { sel: S.lastSel }, c.label); }
    else startChat(pid, c.q, await cropNow(), c.label);
  },
  "ask-more": async el => {
    const src = el.dataset.src, pid = S.view.id;
    askSheet(pid, src === "sel" ? { sel: S.lastSel } : src === "crop" ? await cropNow() : {});
  },
  "sheet-chip": el => { const c = CHIPS[+el.dataset.i], { pageId, att } = S.pendingAsk; startChat(pageId, c.q, att, c.label); },
  "edit-text": el => { S.editing = el.dataset.id; $("#docBox").innerHTML = docInner(db.pages[el.dataset.id]); },
  "cancel-edit": () => { const id = S.editing; S.editing = null; $("#docBox").innerHTML = docInner(db.pages[id]); },
  "save-edit": async el => {
    const p = db.pages[el.dataset.id], v = $("#editArea").value;
    try { Object.assign(p, await PATCH(`/api/pages/${p.id}`, { transcript: v })); S.editing = null; $("#docBox").innerHTML = docInner(p); toast("התמלול עודכן"); }
    catch (e) { if (!(e instanceof LoginNeeded)) toast(e.message); }
  },
  stop: el => S.running[el.dataset.id]?.abort(),
  retry: el => { const ms = db.messages[el.dataset.id]; if (ms[ms.length - 1]?.role === "assistant") ms.pop(); streamAnswer(el.dataset.id, true); },
  "chat-mark": el => { const c = db.chats[el.dataset.id]; S.attach = { chatId: c.id }; const vs = (S.vs[c.pageId] ||= { mode: "draw", poly: null, s: 0 }); vs.mode = "draw"; vs.poly = null; go({ name: "page", id: c.pageId, tab: "image" }); },
  "cancel-attach": () => { const id = S.attach.chatId; S.attach = null; go({ name: "chat", id }); },
  "attach-crop": async () => { const id = S.attach.chatId, crop = await cropNow(); (S.drafts[id] ||= {}).crop = crop; S.attach = null; S.vs[S.view.id].poly = null; go({ name: "chat", id }); },
  "drop-att": el => { S.drafts[el.dataset.id].crop = null; renderChat(el.dataset.id); }
};
document.addEventListener("click", e => {
  const el = e.target.closest("[data-act]"); if (!el || el.disabled) return;
  const f = A[el.dataset.act]; if (f) { e.preventDefault(); f(el, e); }
});

/* ---------- login & boot ---------- */
function showLogin() {
  closeSheet();
  screen.innerHTML = `<div class="login"><h1>הלימוד שלי</h1><form id="loginForm"><input class="field" type="password" id="pw" placeholder="סיסמה" autocomplete="current-password" aria-label="סיסמה"><button class="btn primary" type="submit">כניסה</button><p class="err" id="loginErr"></p></form></div>`;
  $("#pw").focus();
  $("#loginForm").onsubmit = async e => {
    e.preventDefault();
    const r = await fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: $("#pw").value }) });
    if (r.ok) boot(); else $("#loginErr").textContent = "סיסמה שגויה";
  };
}
async function boot() {
  try {
    const me = await (await fetch("/api/me")).json();
    if (!me.loggedIn) return showLogin();
    await loadState();
    if (!S.view.id) S.view = { name: "folder", id: db.rootId };
    render();
  } catch (e) {
    if (!(e instanceof LoginNeeded)) screen.innerHTML = `<div class="loading">אין חיבור לשרת. <button class="btn small" onclick="location.reload()">נסה שוב</button></div>`;
  }
}
document.addEventListener("visibilitychange", async () => {
  if (document.visibilityState !== "visible" || !db.rootId) return;
  try { await loadState(); if (S.view.name === "folder") render(); } catch {}
});
boot();
