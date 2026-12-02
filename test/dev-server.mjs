// Lokaler Testserver: liefert public/ aus und leitet /api an die echte API mit nachgebildeter D1 weiter.
// Anmeldung wird im Test über das Cookie test_email simuliert. Nicht für den Betrieb gedacht.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import { handle } from "../src/api.js";
import { swSource } from "../src/sw.js";

function makeD1() {
  const sql = new DatabaseSync(":memory:");
  const stmt = (q, params = []) => ({
    bind: (...p) => stmt(q, p),
    all: async () => ({ results: sql.prepare(q).all(...params) }),
    first: async () => sql.prepare(q).get(...params) ?? null,
    run: async () => { sql.prepare(q).run(...params); return { success: true }; },
    _exec: () => /^\s*(select|with)/i.test(q) ? { results: sql.prepare(q).all(...params) } : (sql.prepare(q).run(...params), { results: [] })
  });
  return { prepare: q => stmt(q), batch: async list => { sql.exec("BEGIN"); try { const r = list.map(s => s._exec()); sql.exec("COMMIT"); return r; } catch (e) { sql.exec("ROLLBACK"); throw e; } } };
}
const env = { DB: makeD1(), DM_EMAIL: "dm@example.com" };
const verify = async req => { const m = (req.headers.get("cookie") || "").match(/test_email=([^;]+)/); return m ? decodeURIComponent(m[1]) : null; };
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".webmanifest": "application/manifest+json" };
http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost:8788");
  if (url.pathname.startsWith("/api/")) {
    const chunks = []; for await (const c of req) chunks.push(c);
    const r = new Request(url, { method: req.method, headers: req.headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks) });
    const out = await handle(r, env, { verify, ...(process.env.TEST_INBOX ? { inbox: JSON.parse(process.env.TEST_INBOX) } : {}) });
    res.writeHead(out.status, Object.fromEntries(out.headers)); res.end(Buffer.from(await out.arrayBuffer())); return;
  }
  if (url.pathname === "/sw.js") { res.writeHead(200, { "content-type": "text/javascript", "cache-control": "no-cache" }); res.end(swSource(process.env.SW_VERSION || "dev")); return; }
  const file = url.pathname === "/" ? "/index.html" : url.pathname;
  try { const b = await readFile(new URL("../public" + file, import.meta.url)); res.writeHead(200, { "content-type": types[file.slice(file.lastIndexOf("."))] || "application/octet-stream" }); res.end(b); }
  catch { res.writeHead(404); res.end("not found"); }
}).listen(8788, () => console.log("http://localhost:8788"));
