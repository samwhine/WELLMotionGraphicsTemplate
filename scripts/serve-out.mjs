// Static file server for the exported `out/` directory (used by `npm run start` and E2E).
// Next.js 16 `next start` refuses to run with `output: "export"`, so the E2E server
// needs to serve the static export itself. No dependencies beyond Node built-ins.

import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";

const root = resolve(process.cwd(), "out");
const port = Number(process.env.PORT) || 4871;
const host = process.env.HOST || "127.0.0.1";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".wasm": "application/wasm",
};

function resolveFile(urlPath) {
  let pathname;
  try {
    pathname = decodeURIComponent(urlPath.split("?")[0] ?? "/");
  } catch {
    return null;
  }
  if (pathname.endsWith("/")) pathname += "index.html";
  const target = normalize(join(root, pathname));
  if (target !== root && !target.startsWith(root + sep)) return null;
  if (existsSync(target) && statSync(target).isFile()) return target;
  // Next 16 static export writes segment prefetch payloads to `<seg>/__next.<seg>/__PAGE__.txt`,
  // but the client router requests `<seg>/__next.<seg>.__PAGE__.txt` (dot instead of slash).
  if (target.endsWith(".__PAGE__.txt")) {
    const stem = target.slice(0, -".__PAGE__.txt".length);
    const candidates = [join(stem, "__PAGE__.txt")];
    // Dynamic routes (`[id]`): client asks for `__next.template.$d$id.__PAGE__.txt`,
    // the export stores it under `__next.template/$d$id/__PAGE__.txt`.
    const cut = stem.lastIndexOf(sep);
    const base = stem.slice(cut + 1);
    const dot = base.lastIndexOf(".");
    if (dot > 0) candidates.push(join(stem.slice(0, cut + 1), base.slice(0, dot), base.slice(dot + 1), "__PAGE__.txt"));
    for (const nested of candidates) {
      if (nested.startsWith(root + sep) && existsSync(nested) && statSync(nested).isFile()) return nested;
    }
  }
  if (!extname(target)) {
    const html = `${target}.html`;
    if (html.startsWith(root + sep) && existsSync(html) && statSync(html).isFile()) return html;
    const index = join(target, "index.html");
    if (index.startsWith(root + sep) && existsSync(index) && statSync(index).isFile()) return index;
  }
  return null;
}

if (!existsSync(join(root, "index.html"))) {
  console.error('Folder "out/" belum berisi hasil build. Jalankan "npm run build" dulu.');
  process.exit(1);
}

const server = createServer((req, res) => {
  const method = req.method ?? "GET";
  if (method !== "GET" && method !== "HEAD") {
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8", Allow: "GET, HEAD" });
    res.end("Method Not Allowed");
    return;
  }
  const file = resolveFile(req.url ?? "/");
  if (!file) {
    const notFound = join(root, "404.html");
    const type = "text/html; charset=utf-8";
    if (existsSync(notFound)) {
      res.writeHead(404, { "Content-Type": type, "Cache-Control": "no-store" });
      if (method === "HEAD") res.end();
      else createReadStream(notFound).pipe(res);
      return;
    }
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
    return;
  }
  const ext = extname(file).toLowerCase();
  const type = MIME[ext] ?? "application/octet-stream";
  const isHtml = ext === ".html";
  res.writeHead(200, {
    "Content-Type": type,
    "Content-Length": statSync(file).size,
    "Cache-Control": isHtml ? "no-store" : ext === ".txt" ? "no-store" : "public, max-age=31536000, immutable",
  });
  if (method === "HEAD") {
    res.end();
    return;
  }
  createReadStream(file).pipe(res);
});

server.listen(port, host, () => {
  console.log(`Static export server: http://${host}:${port} (root: ${root})`);
});
