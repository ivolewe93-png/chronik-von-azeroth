// Tisch-API: Fraktionsruf für die Spielrunde.
// Eigenes Modul neben der Haupt-API (/api/...), gleiche Sitzungsprüfung:
// zuerst die eigene Sitzung (Cookie __Host-chronik), dann Cloudflare Access.
import { sha256, readCookie, COOKIE } from "../../src/password.js";
import { verifyAccessJwt } from "../../src/auth.js";

const dmEmails = env => String(env.DM_EMAIL || "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});

// Ruf-Liste validieren und begrenzen
function cleanList(v) {
  if (!Array.isArray(v)) return null;
  const out = [];
  for (const raw of v.slice(0, 60)) {
    const name = String(raw && raw.name || "").trim().slice(0, 60);
    if (!name) continue;
    const value = Math.max(-100, Math.min(100, Math.round(Number(raw.value) || 0)));
    const faction = ["alli", "horde", "neutral", ""].includes(raw.faction) ? raw.faction : "";
    out.push({ name, value, faction, note: String(raw.note || "").slice(0, 200) });
  }
  return out;
}

export async function onRequest(context) {
  const { request, env } = context;
  const db = env.DB;
  if (!db) return json({ error: "Datenbank nicht verbunden (Binding DB fehlt)." }, 500);

  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/tisch\/?/, "").replace(/\/+$/, "");
  const method = request.method.toUpperCase();
  if (path !== "ruf") return json({ error: "Nicht gefunden." }, 404);

  // Wer ist angemeldet? Eigene Sitzung, sonst Cloudflare Access.
  let email = null, via = null;
  const tok = readCookie(request, COOKIE);
  if (tok) {
    const sess = await db.prepare("SELECT email, expires FROM sessions WHERE id=?1").bind(await sha256(tok)).first();
    if (sess && sess.expires > Date.now()) { email = sess.email; via = "session"; }
  }
  if (!email) {
    try { email = await verifyAccessJwt(request, env); } catch (e) { email = null; }
    if (email) via = "access";
  }
  if (!email) return json({ error: "Nicht angemeldet." }, 401);
  email = email.toLowerCase();
  const isDM = dmEmails(env).includes(email);

  if (method === "GET") {
    const row = await db.prepare("SELECT value FROM settings WHERE key='tisch_ruf'").first();
    let list = [];
    try { list = JSON.parse(row && row.value || "[]"); } catch (e) { list = []; }
    if (!Array.isArray(list)) list = [];
    return json({ list, canEdit: isDM });
  }

  if (method === "PUT") {
    if (!isDM) return json({ error: "Nur die Spielleitung darf den Ruf bearbeiten." }, 403);
    // Mit Sitzungs-Cookie müssen ändernde Anfragen von dieser Seite selbst kommen.
    if (via === "session") {
      const origin = request.headers.get("origin");
      if (origin && new URL(origin).host !== url.host) return json({ error: "Fremde Herkunft." }, 403);
    }
    const body = await request.json().catch(() => ({}));
    const list = cleanList(body.list);
    if (!list) return json({ error: "Ungültige Liste." }, 400);
    await db.prepare(
      "INSERT INTO settings (key, value, updated) VALUES ('tisch_ruf', ?1, ?2)" +
      " ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated = excluded.updated"
    ).bind(JSON.stringify(list), Date.now()).run();
    return json({ ok: true, list });
  }

  return json({ error: "Methode nicht erlaubt." }, 405);
}
