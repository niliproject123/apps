import sharp from "sharp";

/** Claude downsizes images whose long edge is over this, so strips are cut to fit within it. */
export const MAX_EDGE = 2576;

export async function normalizeOriginal(buf: Buffer) {
  // Apply EXIF rotation once; keep full resolution and high quality.
  const out = await sharp(buf, { failOn: "none" }).rotate().jpeg({ quality: 92, mozjpeg: true }).toBuffer({ resolveWithObject: true });
  return { buffer: out.data, width: out.info.width, height: out.info.height };
}

export async function resized(buf: Buffer, longEdge: number, quality: number) {
  const out = await sharp(buf).resize({ width: longEdge, height: longEdge, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality, mozjpeg: true }).toBuffer({ resolveWithObject: true });
  return { buffer: out.data, width: out.info.width, height: out.info.height };
}

/** Overlapping horizontal strips (top → bottom), each within MAX_EDGE, so small print keeps its detail. */
export async function strips(buf: Buffer): Promise<Buffer[]> {
  const meta = await sharp(buf).metadata();
  let W = meta.width!, H = meta.height!;
  let src = buf;
  if (W > MAX_EDGE) { // scale width to the limit; height follows
    const r = await resized(buf, Math.max(MAX_EDGE, Math.round((H * MAX_EDGE) / W)), 92);
    src = r.buffer; W = r.width; H = r.height;
  }
  const n = Math.max(1, Math.ceil(H / (MAX_EDGE * 0.8)));
  if (n === 1) return [src];
  const overlap = Math.round(H * 0.05), step = H / n, out: Buffer[] = [];
  for (let i = 0; i < n; i++) {
    const top = Math.max(0, Math.round(i * step - overlap));
    const bottom = Math.min(H, Math.round((i + 1) * step + overlap));
    out.push(await sharp(src).extract({ left: 0, top, width: W, height: bottom - top }).jpeg({ quality: 92 }).toBuffer());
  }
  return out;
}

/** Cut a freehand shape (points normalised 0..1) out of the original; outside the shape becomes white. */
export async function cropPolygon(buf: Buffer, poly: [number, number][]) {
  const meta = await sharp(buf).metadata();
  const W = meta.width!, H = meta.height!;
  const pts = poly.map(([x, y]) => [Math.min(W, Math.max(0, x * W)), Math.min(H, Math.max(0, y * H))]);
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), pad = Math.round(Math.max(W, H) * 0.008);
  const left = Math.max(0, Math.floor(Math.min(...xs) - pad)), top = Math.max(0, Math.floor(Math.min(...ys) - pad));
  const width = Math.max(8, Math.min(W, Math.ceil(Math.max(...xs) + pad)) - left);
  const height = Math.max(8, Math.min(H, Math.ceil(Math.max(...ys) + pad)) - top);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${(x - left).toFixed(1)} ${(y - top).toFixed(1)}`).join("") + "Z";
  const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><path d="${d}" fill="#fff"/></svg>`);
  const cut = await sharp(buf).extract({ left, top, width, height }).ensureAlpha()
    .composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
  let img = sharp(cut).flatten({ background: "#ffffff" });
  if (Math.max(width, height) > MAX_EDGE) img = img.resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside" });
  const out = await img.jpeg({ quality: 92 }).toBuffer({ resolveWithObject: true });
  return { buffer: out.data, width: out.info.width, height: out.info.height };
}
