// Chronik von Azeroth – Server-API (Cloudflare Pages Functions + D1)
// Alle Sichtbarkeitsregeln werden hier auf dem Server durchgesetzt.
// Spielende bekommen nie Daten, die sie nicht sehen dürfen.

import { verifyAccessJwt } from "./auth.js";
import { INBOX } from "./inbox.js";
import { hashPassword, checkPassword, newToken, sha256, readCookie, sessionCookie, tempPassword, COOKIE, SESSION_DAYS, MIN_PW } from "./password.js";

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
     email TEXT PRIMARY KEY, name TEXT NOT NULL, faction TEXT DEFAULT '',
     status TEXT NOT NULL DEFAULT 'pending', created INTEGER NOT NULL, last_seen INTEGER)`,
  `CREATE TABLE IF NOT EXISTS chapters (
     id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT DEFAULT '',
     sort INTEGER NOT NULL DEFAULT 0, unlocked INTEGER NOT NULL DEFAULT 0, unlocked_at INTEGER)`,
  `CREATE TABLE IF NOT EXISTS entries (
     id TEXT PRIMARY KEY, cat TEXT NOT NULL, title TEXT NOT NULL, body TEXT DEFAULT '',
     dm_note TEXT DEFAULT '', vis TEXT NOT NULL DEFAULT 'dm', chapter_id TEXT,
     sort INTEGER NOT NULL DEFAULT 0, updated INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS entry_players (
     entry_id TEXT NOT NULL, email TEXT NOT NULL, PRIMARY KEY (entry_id, email))`,
  `CREATE TABLE IF NOT EXISTS chars (
     email TEXT PRIMARY KEY, data TEXT DEFAULT '{}', notes TEXT DEFAULT '', updated INTEGER)`,
  `CREATE TABLE IF NOT EXISTS dmnotes (
     email TEXT PRIMARY KEY, text TEXT DEFAULT '', updated INTEGER)`,
  `CREATE TABLE IF NOT EXISTS images (
     id TEXT PRIMARY KEY, entry_id TEXT NOT NULL, mime TEXT NOT NULL, data TEXT NOT NULL,
     name TEXT DEFAULT '', w INTEGER, h INTEGER, size INTEGER, created INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS images_entry ON images(entry_id)`,
  `CREATE TABLE IF NOT EXISTS pdata (
     id TEXT PRIMARY KEY, email TEXT NOT NULL, kind TEXT NOT NULL, data TEXT NOT NULL, sort INTEGER NOT NULL DEFAULT 0, updated INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS pdata_owner ON pdata (email, kind)`,
  `CREATE TABLE IF NOT EXISTS map_spots (
     id TEXT PRIMARY KEY, map_id TEXT NOT NULL, target TEXT NOT NULL, kind TEXT NOT NULL, pts TEXT NOT NULL, sort INTEGER DEFAULT 0, created INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS map_spots_map ON map_spots (map_id)`,
  `CREATE INDEX IF NOT EXISTS map_spots_target ON map_spots (target)`,
  `CREATE TABLE IF NOT EXISTS pnotes (
     id TEXT PRIMARY KEY, email TEXT NOT NULL, entry_id TEXT, text TEXT DEFAULT '', mime TEXT, img TEXT, w INTEGER, h INTEGER, created INTEGER NOT NULL, updated INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS pnotes_owner ON pnotes (email)`,
  `CREATE INDEX IF NOT EXISTS pnotes_entry ON pnotes (entry_id)`,
  `CREATE TABLE IF NOT EXISTS play_sessions (
     id TEXT PRIMARY KEY, title TEXT NOT NULL, data TEXT, status TEXT NOT NULL DEFAULT 'geplant', sort INTEGER DEFAULT 0, updated INTEGER)`,
  `CREATE TABLE IF NOT EXISTS settings (
     key TEXT PRIMARY KEY, value TEXT NOT NULL, updated INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sessions (
     id TEXT PRIMARY KEY, email TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS login_fail (
     key TEXT PRIMARY KEY, count INTEGER NOT NULL DEFAULT 0, until INTEGER NOT NULL DEFAULT 0, first INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS imports (
     id TEXT PRIMARY KEY, version INTEGER NOT NULL, action TEXT NOT NULL, at INTEGER NOT NULL)`
];
let schemaReady = false;
async function ensureSchema(db) {
  if (schemaReady) return;
  await db.batch(SCHEMA.map(s => db.prepare(s)));
  // Spätere Ergänzungen an bestehenden Tabellen
  const { results: cols } = await db.prepare("PRAGMA table_info(entries)").all();
  if (!cols.some(c => c.name === "cover")) await db.prepare("ALTER TABLE entries ADD COLUMN cover TEXT").run();
  if (!cols.some(c => c.name === "data")) await db.prepare("ALTER TABLE entries ADD COLUMN data TEXT").run();
  if (!cols.some(c => c.name === "links")) await db.prepare("ALTER TABLE entries ADD COLUMN links TEXT").run();
  if (!cols.some(c => c.name === "sources")) await db.prepare("ALTER TABLE entries ADD COLUMN sources TEXT").run();
  if (!cols.some(c => c.name === "music")) await db.prepare("ALTER TABLE entries ADD COLUMN music TEXT").run();
  if (!cols.some(c => c.name === "cover_pos")) await db.prepare("ALTER TABLE entries ADD COLUMN cover_pos TEXT").run();
  if (!cols.some(c => c.name === "marks")) await db.prepare("ALTER TABLE entries ADD COLUMN marks TEXT").run();
  if (!cols.some(c => c.name === "autolinks")) await db.prepare("ALTER TABLE entries ADD COLUMN autolinks INTEGER NOT NULL DEFAULT 1").run();
  const { results: ucols } = await db.prepare("PRAGMA table_info(users)").all();
  if (!ucols.some(c => c.name === "pw_hash")) await db.prepare("ALTER TABLE users ADD COLUMN pw_hash TEXT").run();
  const { results: icols } = await db.prepare("PRAGMA table_info(images)").all();
  if (!icols.some(c => c.name === "credit")) await db.prepare("ALTER TABLE images ADD COLUMN credit TEXT").run();
  if (!icols.some(c => c.name === "is_map")) await db.prepare("ALTER TABLE images ADD COLUMN is_map INTEGER NOT NULL DEFAULT 0").run();
  // Charakterbogen als freischaltbarer Inhalt: ein fester Eintrag, dessen Sichtbarkeit die Spielleitung wie bei jedem Eintrag steuert
  await db.prepare(`INSERT OR IGNORE INTO entries (id,cat,title,body,dm_note,vis,chapter_id,sort,updated) VALUES (?1,'regeln','Charakterbogen',?2,?3,'dm',NULL,0,?4)`)
    .bind(FEATURE_CHAR, "## Dein Charakter\nHier legst du deinen Charakter an: Volk, Klasse, Werte und Hintergrund. Der Helfer rechnet die wichtigsten Werte für dich aus. Danach kannst du deinen fertigen Charakterbogen ausdrucken.",
      "Dieser Eintrag schaltet den Charakterbogen frei. Sichtbarkeit wie bei jedem Eintrag: Nur DM = niemand außer dir, Für alle, mit Kapitel oder für einzelne Spielende. Löschen lässt er sich nicht.", now()).run();
  schemaReady = true;
}
const FEATURE_CHAR = "feature-charakter";
function cleanMonster(m, i = 0) {
  if (!m || typeof m !== "object") return null;
  const num = (v, lo, hi, d) => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
  const c = (v, n) => typeof v === "string" ? v.replace(/\r\n/g, "\n").slice(0, n) : "";
  return { id: /^[A-Za-z0-9_-]{1,40}$/.test(m.id || "") ? m.id : "m" + i + now().toString(36),
    name: c(m.name, 80), kind: c(m.kind, 120), ac: c(m.ac, 40), hp: c(m.hp, 40), hpAvg: num(m.hpAvg, 0, 9999, 0), speed: c(m.speed, 80),
    ab: Object.fromEntries(["str", "dex", "con", "int", "wis", "cha"].map(k => [k, num(m.ab && m.ab[k], 1, 30, 10)])),
    init: c(m.init, 10), cr: c(m.cr, 20), extra: c(m.extra, 2000), traits: c(m.traits, 8000), actions: c(m.actions, 8000), notes: c(m.notes, 4000), group: c(m.group, 60) };
}
async function hasCharFeature(db, email) { return (await visibleEntries(db, email)).some(e => e.id === FEATURE_CHAR); }
export function _resetSchemaFlag() { schemaReady = false; } // nur für Tests

const CATS = ["kampagne", "npc", "ort", "fraktion", "gegenstand", "rezept", "lore", "regeln", "sonstiges"];
const VIS = ["dm", "all", "chapter", "players"];
const LIMIT = { title: 200, body: 100000, note: 50000, name: 60, image: 1900000 };
const IMAGE_TYPES = ["image/webp", "image/jpeg", "image/png", "image/gif"];
function b64ToBytes(b64) { const bin = atob(b64); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }

/* ---------- Hilfen ---------- */
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});
const err = (status, message) => json({ error: message }, status);
const now = () => Date.now();
const str = (v, max) => String(v ?? "").slice(0, max);
const newId = () => "e" + now().toString(36) + Math.random().toString(36).slice(2, 8);
function dmEmails(env) {
  return String(env.DM_EMAIL || "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
}

/* Eintrag für Spielende: DM-Notiz und Rechteinfos entfernen */
// Verknüpfte Einträge: [{id, label}] – Spielende sehen nur Ziele, die sie selbst sehen dürfen
const parseLinks = v => { try { const a = JSON.parse(v || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
function cleanLinks(a, self) {
  if (!Array.isArray(a)) return [];
  const seen = new Set(), out = [];
  for (const l of a.slice(0, 40)) {
    const id = l && typeof l.id === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(l.id) ? l.id : null;
    if (!id || id === self || seen.has(id)) continue; seen.add(id);
    out.push({ id, label: typeof l.label === "string" ? l.label.replace(/[<>]/g, "").trim().slice(0, 60) : "" });
  }
  return out;
}
// Im Text erwähnte Einträge finden (ganzes Wort, Groß-/Kleinschreibung egal)
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function mentions(e, pool, skip) {
  const out = [], text = String(e.body || "").replace(/!\[[^\]]*\]\([^)]*\)/g, " ");
  for (const t of pool) {
    if (t.id === e.id || skip.has(t.id) || String(t.title).trim().length < 3) continue;
    const re = new RegExp("(?<![\\p{L}\\p{N}])" + reEsc(String(t.title).trim()) + "(?![\\p{L}\\p{N}])", "iu");
    const m = re.exec(text); if (m) out.push([m.index, t]);
  }
  return out.sort((a, b) => a[0] - b[0]).slice(0, 40).map(x => x[1]);
}
// vis: was die Person sehen darf; all (nur Spielleitung): alle Einträge, Verborgene werden markiert
function entryLinks(e, vis, all) {
  const pool = all || vis, res = [];
  for (const l of parseLinks(e.links)) { const t = pool.get(l.id); if (t) res.push({ id: l.id, label: l.label, title: t.title, cat: t.cat, ...(vis.has(l.id) ? {} : { hidden: true }) }); }
  if (e.autolinks !== 0) for (const t of mentions(e, pool.values(), new Set(res.map(r => r.id))))
    res.push({ id: t.id, label: "", title: t.title, cat: t.cat, auto: true, ...(vis.has(t.id) ? {} : { hidden: true }) });
  return res;
}
// Textquellen eines Eintrags: [{title, url, license, note}]
function cleanSources(a) {
  if (!Array.isArray(a)) return [];
  const c = (v, n) => typeof v === "string" ? v.replace(/[<>]/g, "").trim().slice(0, n) : "";
  return a.slice(0, 20).map(x => { const u = c(x && x.url, 500);
    return { title: c(x && x.title, 160), url: /^https?:\/\/[^\s"']+$/i.test(u) ? u : "", license: c(x && x.license, 80), note: c(x && x.note, 300) }; })
    .filter(x => x.title || x.url);
}
// Musik zu einem Eintrag (nur für die Spielleitung): YouTube-Video oder -Playlist
function cleanMusic(a) {
  if (!Array.isArray(a)) return [];
  const out = [];
  for (const t of a.slice(0, 20)) {
    if (!t || typeof t !== "object") continue;
    const yt = /^[A-Za-z0-9_-]{11}$/.test(t.yt || "") ? t.yt : "";
    const list = /^[A-Za-z0-9_-]{10,64}$/.test(t.list || "") ? t.list : "";
    const title = typeof t.title === "string" ? t.title.replace(/[<>]/g, "").trim().slice(0, 80) : "";
    if (!title || (!yt && !list)) continue;
    out.push({ id: "m" + out.length, title, yt, list });
  }
  return out;
}
// Markierungen wie bei WoW-Quests: ? = offene Frage (nur DM), ! = Spielende sollen etwas tun (sichtbar für Spielende)
function cleanMarks(m) {
  m = m && typeof m === "object" ? m : {};
  const t = v => typeof v === "string" ? v.replace(/[<>]/g, "").trim().slice(0, 500) : "";
  return { q: !!m.q, qt: m.q ? t(m.qt) : "", a: !!m.a, at: m.a ? t(m.at) : "" };
}
// ---------- Interaktive Karte ----------
// Jede Karte gehört zu einem Eintrag (dessen Bild mit „Als Karte“). Auf einer Karte liegen Gebiete (Vielecke) und Orte (Punkte),
// die auf andere Einträge zeigen. Koordinaten sind Anteile 0..1 der Bildbreite/-höhe.
function cleanPts(kind, pts) {
  if (!Array.isArray(pts)) return null;
  const p = pts.slice(0, 200).map(q => Array.isArray(q) ? [Number(q[0]), Number(q[1])] : null)
    .filter(q => q && Number.isFinite(q[0]) && Number.isFinite(q[1])).map(([x, y]) => [Math.round(Math.min(1, Math.max(0, x)) * 10000) / 10000, Math.round(Math.min(1, Math.max(0, y)) * 10000) / 10000]);
  if (kind === "pin") return p.length >= 1 ? [p[0]] : null;
  if (kind === "poly") return p.length >= 3 ? p : null;
  return null;
}
async function mapData(db, id, isDM, email) {
  const all = isDM ? (await dmStates(db)) : null;
  const list = isDM ? all.list : await visibleEntries(db, email);
  const byId = new Map(list.map(e => [e.id, e]));
  const { results: spots } = await db.prepare("SELECT * FROM map_spots ORDER BY sort, created").all();
  const { results: maps } = await db.prepare("SELECT id, entry_id, w, h FROM images WHERE is_map = 1 ORDER BY created").all();
  const mapOf = new Map(); for (const m of maps) if (!mapOf.has(m.entry_id)) mapOf.set(m.entry_id, m);
  const set = await db.prepare("SELECT value FROM settings WHERE key='map'").first();
  let root = null; try { root = JSON.parse(set?.value || "{}").root || null; } catch (e) {}
  if (!root || !mapOf.has(root)) { const az = list.find(e => /^azeroth$/i.test(e.title) && mapOf.has(e.id)); root = az ? az.id : (maps[0] ? maps[0].entry_id : null); }
  id = id || root;
  if (!id || !byId.has(id)) return null;
  let mapId = id, focus = null;
  if (!mapOf.has(id)) { const sp = spots.find(s => s.target === id && byId.has(s.map_id) && mapOf.has(s.map_id)); mapId = sp ? sp.map_id : null; focus = sp ? sp.id : null; }
  const path = []; const seen = new Set();
  for (let cur = mapId; cur && !seen.has(cur) && path.length < 12;) {
    seen.add(cur); const e = byId.get(cur); if (!e) break; path.unshift({ id: e.id, title: e.title });
    const up = spots.find(s => s.target === cur && !seen.has(s.map_id) && byId.has(s.map_id)); cur = up ? up.map_id : null;
  }
  const state = e => isDM ? all.state(e) : "";
  const im = mapId ? mapOf.get(mapId) : null;
  const mapped = new Set([...spots.filter(s => byId.has(s.target) && byId.has(s.map_id)).map(s => s.target), ...[...mapOf.keys()].filter(k => byId.has(k))]);
  return {
    id, root, isRoot: mapId === root, focus,
    map: im ? { entry: mapId, title: byId.get(mapId).title, image: im.id, w: im.w || 1000, h: im.h || 700 } : null,
    path,
    spots: im ? spots.filter(s => s.map_id === mapId).map(s => {
      const t = byId.get(s.target);
      const locked = !t ? true : isDM ? !!state(t) : false;
      return { id: s.id, kind: s.kind, pts: JSON.parse(s.pts), target: t || isDM ? s.target : null, title: t ? t.title : null, cat: t ? t.cat : null, locked, hint: isDM && t ? state(t) : "", hasMap: !!(t && mapOf.has(s.target)) };
    }).filter(s => isDM || true) : [],
    mapped: [...mapped]
  };
}

// Bildausschnitt des Titelbilds: Fokuspunkt in Prozent und ob das ganze Bild gezeigt wird
function cleanCoverPos(p) {
  p = p && typeof p === "object" ? p : {};
  const n = v => { const x = Math.round(Number(v)); return Number.isFinite(x) ? Math.min(100, Math.max(0, x)) : 50; };
  return { x: n(p.x), y: n(p.y), full: !!p.full };
}
const parseCoverPos = v => { try { return v ? cleanCoverPos(JSON.parse(v)) : null; } catch (e) { return null; } };
const parseMarks = v => { try { return cleanMarks(JSON.parse(v || "{}")); } catch (e) { return cleanMarks({}); } };
const parseMusic = v => { try { return cleanMusic(JSON.parse(v || "[]")); } catch (e) { return []; } };
const parseSources = v => { try { return cleanSources(JSON.parse(v || "[]")); } catch (e) { return []; } };
function forPlayer(e, vis, all) {
  // Textquellen bleiben bei der Spielleitung (Spoilerschutz); sie werden nur in DM-Antworten ergänzt
  const o = { id: e.id, cat: e.cat, title: e.title, body: e.body, cover: e.cover || null, updated: e.updated };
  if (e.cover) { const cp = parseCoverPos(e.cover_pos); if (cp) o.cover_pos = cp; }
  if (vis) o.links = entryLinks(e, vis, all);
  if (e.cat === "rezept") o.recipe = parseRecipe(e.data);
  return o;
}

/* ---------- Rezepte und Spielerdaten ---------- */
const PROFS = ["Alchemie", "Schmiedekunst", "Verzauberkunst", "Ingenieurskunst", "Inschriftenkunde", "Juwelierskunst",
  "Lederverarbeitung", "Schneiderei", "Kräuterkunde", "Bergbau", "Kürschnerei", "Kochkunst", "Angeln", "Archäologie", "Erste Hilfe"];
const RANKS = ["Lehrling", "Geselle", "Experte", "Fachmann", "Meister", "Großmeister"];
const ITEM_TYPES = ["ausruestung", "waffe", "ruestung", "verbrauch", "material", "rezept", "quest", "wertsache", "sonstiges"];
const RELS = ["verbuendet", "freundlich", "neutral", "misstrauisch", "feindlich", "unbekannt"];
const KIND_MAX = { item: 500, contact: 300, journal: 500, prof: 8 };
const cs = (v, n) => typeof v === "string" ? v.trim().slice(0, n) : "";
const cint = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
function cleanRecipe(r) {
  r = r && typeof r === "object" ? r : {};
  const zut = Array.isArray(r.zutaten) ? r.zutaten.slice(0, 20).map(z => ({ name: cs(z && z.name, 80), qty: cint(z && z.qty, 1, 999, 1) })).filter(z => z.name) : [];
  return { beruf: PROFS.includes(r.beruf) ? r.beruf : "", ergebnis: cs(r.ergebnis, 80), menge: cint(r.menge, 1, 999, 1), rang: RANKS.includes(r.rang) ? r.rang : "", zutaten: zut };
}
const parseRecipe = v => { try { return cleanRecipe(typeof v === "string" ? JSON.parse(v) : v); } catch (e) { return cleanRecipe({}); } };
function cleanPdata(kind, d) {
  d = d && typeof d === "object" ? d : {};
  if (kind === "item") { const name = cs(d.name, 80); if (!name) return null;
    return { name, qty: cint(d.qty, 0, 99999, 1), type: ITEM_TYPES.includes(d.type) ? d.type : "sonstiges", note: cs(d.note, 500), equipped: !!d.equipped }; }
  if (kind === "contact") { const name = cs(d.name, 80); if (!name) return null;
    const entry = /^[A-Za-z0-9_-]{1,64}$/.test(d.entry || "") ? d.entry : "";
    return { name, rel: RELS.includes(d.rel) ? d.rel : "unbekannt", place: cs(d.place, 80), note: cs(d.note, 1500), entry }; }
  if (kind === "journal") { const title = cs(d.title, 120); if (!title) return null;
    return { title, day: cs(d.day, 40), place: cs(d.place, 80), text: cs(d.text, 6000) }; }
  if (kind === "prof") { if (!PROFS.includes(d.name)) return null;
    return { name: d.name, rank: RANKS.includes(d.rank) ? d.rank : "Lehrling", note: cs(d.note, 500) }; }
  return null;
}
async function loadPdata(db, email) {
  const { results } = await db.prepare("SELECT id, kind, data, updated FROM pdata WHERE email=?1 ORDER BY sort, updated").bind(email).all();
  const out = { item: [], contact: [], journal: [], prof: [] };
  for (const r of results) { if (!out[r.kind]) continue; let d; try { d = JSON.parse(r.data); } catch (e) { continue; } out[r.kind].push({ id: r.id, ...d, updated: r.updated }); }
  return out;
}

/* Alle Einträge, die eine bestimmte Person sehen darf */
async function visibleEntries(db, email) {
  const { results } = await db.prepare(
    `SELECT e.* FROM entries e
       LEFT JOIN chapters c ON c.id = e.chapter_id
      WHERE e.vis = 'all'
         OR (e.vis = 'chapter' AND c.unlocked = 1)
         OR EXISTS (SELECT 1 FROM entry_players p WHERE p.entry_id = e.id AND p.email = ?1)
      ORDER BY e.cat, e.sort, e.title`
  ).bind(email).all();
  return results;
}

// Für die Spielleitung: alle Einträge und ob sie für Spielende schon sichtbar sind.
// state(e) ist leer, wenn alle Spielenden den Eintrag sehen, sonst ein kurzer Hinweis.
async function dmStates(db) {
  const { results: list } = await db.prepare("SELECT * FROM entries WHERE id <> 'feature-charakter' ORDER BY cat, sort, title").all();
  const { results: ch } = await db.prepare("SELECT id, title, unlocked FROM chapters").all();
  const { results: pl } = await db.prepare("SELECT entry_id, COUNT(*) AS n FROM entry_players GROUP BY entry_id").all();
  const chap = new Map(ch.map(c => [c.id, c])), np = new Map(pl.map(p => [p.entry_id, p.n]));
  const state = e => {
    if (e.vis === "all") return "";
    const c = e.vis === "chapter" ? chap.get(e.chapter_id) : null;
    if (c && c.unlocked) return "";
    if (np.get(e.id)) return "nur für einzelne Spielende";
    if (e.vis === "chapter") return "Kapitel noch gesperrt" + (c ? ": " + c.title : "");
    return "nur für dich";
  };
  return { list, state };
}

/* ---------- Design ---------- */
const seg0 = p => p.split("/")[0];
// Nur bekannte Felder mit geprüften Werten gelangen in die Seite (kein freies CSS)
const HEX = v => typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v.toLowerCase() : null;
const COLOR_KEYS = ["bg", "panel", "card", "ink", "muted", "line", "accent", "accentSoft", "heroA", "heroB", "heroInk"];
const FONT_RE = /^[A-Za-z0-9 ]{2,40}$/;
function cleanTheme(t) {
  t = t && typeof t === "object" ? t : {};
  const out = { custom: !!t.custom, colors: {} };
  for (const k of COLOR_KEYS) { const v = HEX(t.colors && t.colors[k]); if (v) out.colors[k] = v; }
  for (const k of ["display", "body"]) if (typeof t[k] === "string" && FONT_RE.test(t[k])) out[k] = t[k];
  const num = (v, lo, hi) => Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : null;
  const size = num(t.size, 14, 22); if (size !== null) out.size = size;
  const radius = num(t.radius, 0, 28); if (radius !== null) out.radius = radius;
  const overlay = num(t.overlay, 0, 100); if (overlay !== null) out.overlay = overlay;
  const heroOverlay = num(t.heroOverlay, 0, 100); if (heroOverlay !== null) out.heroOverlay = heroOverlay;
  out.stars = t.stars !== false;
  if (typeof t.title === "string") out.title = t.title.replace(/[<>]/g, "").trim().slice(0, 60);
  return out;
}
const THEME_SLOTS = ["bg", "hero"];

/* ---------- Bildnachweise ---------- */
const CREDIT_TYPES = ["blizzard", "screenshot", "unsplash", "pexels", "pixabay", "cc", "own", "other"];
function cleanCredit(c) {
  if (!c || typeof c !== "object" || !CREDIT_TYPES.includes(c.type)) return null;
  const s = (v, n) => typeof v === "string" ? v.replace(/[<>]/g, "").trim().slice(0, n) : "";
  const out = { type: c.type, author: s(c.author, 120), title: s(c.title, 160), license: s(c.license, 80), note: s(c.note, 300) };
  const u = s(c.url, 500); if (/^https?:\/\/[^\s"']+$/i.test(u)) out.url = u;
  return out;
}
const parseCredit = v => { try { return v ? cleanCredit(JSON.parse(v)) : null; } catch (e) { return null; } };

/* ---------- Anmeldung mit Passwort ---------- */
const DAY = 86400000;
const normEmail = e => String(e || "").trim().toLowerCase();
const validEmail = e => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(e) && e.length <= 254;
const sameOrigin = (request, url) => { const o = request.headers.get("origin"); try { return !!o && new URL(o).host === url.host; } catch (e) { return false; } };
function withCookie(res, cookie) { const h = new Headers(res.headers); h.append("set-cookie", cookie); return new Response(res.body, { status: res.status, headers: h }); }
async function startSession(db, email) {
  const token = newToken(), id = await sha256(token), t = now();
  await db.batch([
    db.prepare("DELETE FROM sessions WHERE expires < ?1").bind(t),
    db.prepare("INSERT INTO sessions (id,email,created,expires) VALUES (?1,?2,?3,?4)").bind(id, email, t, t + SESSION_DAYS * DAY)
  ]);
  return sessionCookie(token, SESSION_DAYS * 86400);
}
// Sperre nach zu vielen Fehlversuchen: 10 Versuche, dann 15 Minuten Pause
async function isLocked(db, key) { const r = await db.prepare("SELECT until FROM login_fail WHERE key=?1").bind(key).first(); return !!r && r.until > now(); }
async function noteFail(db, key, limit = 10, windowMs = 15 * 60000) {
  const t = now(); const r = await db.prepare("SELECT count, first FROM login_fail WHERE key=?1").bind(key).first();
  let count = r && t - r.first < windowMs ? r.count + 1 : 1, first = r && t - r.first < windowMs ? r.first : t, until = 0;
  if (count >= limit) { until = t + windowMs; count = 0; first = t; }
  await db.prepare(`INSERT INTO login_fail (key,count,until,first) VALUES (?1,?2,?3,?4)
    ON CONFLICT(key) DO UPDATE SET count=excluded.count, until=excluded.until, first=excluded.first`).bind(key, count, until, first).run();
}
const DUMMY_HASH = "pbkdf2$30000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";

/* ---------- Hauptfunktion ---------- */
export async function handle(request, env, opts = {}) {
  const inbox = opts.inbox || INBOX;
  const db = env.DB;
  if (!db) return err(500, "Datenbank nicht verbunden (Binding DB fehlt).");
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/api\/?/, "").replace(/\/+$/, "");
  const method = request.method.toUpperCase();

  // Schutz gegen Anfragen von fremden Seiten
  if (method !== "GET" && method !== "HEAD") {
    const ct = request.headers.get("content-type") || "";
    // POST ist die einzige Methode, die fremde Seiten ohne Rückfrage senden können
    if (method === "POST" && !ct.includes("application/json")) return err(415, "Nur JSON-Anfragen erlaubt.");
    const origin = request.headers.get("origin");
    if (origin && new URL(origin).host !== url.host) return err(403, "Fremde Herkunft.");
  }

  await ensureSchema(db);
  const body = (method === "GET" || method === "DELETE") ? {} : await request.json().catch(() => ({}));
  const ip = request.headers.get("cf-connecting-ip") || "unbekannt";

  /* ----- Design der Seite (öffentlich, damit schon die Anmeldung so aussieht) ----- */
  if (path === "theme" && method === "GET") {
    const rows = (await db.prepare("SELECT key, updated, length(value) AS n FROM settings").all()).results;
    const t = await db.prepare("SELECT value FROM settings WHERE key='theme'").first();
    const imgs = {}; for (const r of rows) if (r.key.startsWith("img:")) imgs[r.key.slice(4)] = r.updated;
    const credits = {};
    for (const r of (await db.prepare("SELECT key, value FROM settings WHERE key LIKE 'credit:%'").all()).results) {
      const c = parseCredit(r.value); if (c && imgs[r.key.slice(7)]) credits[r.key.slice(7)] = c;
    }
    return new Response(JSON.stringify({ theme: t ? cleanTheme(JSON.parse(t.value)) : null, images: imgs, credits }), {
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
  }
  if (seg0(path) === "theme" && path.startsWith("theme/img/") && method === "GET") {
    const slot = path.slice(10);
    if (!THEME_SLOTS.includes(slot)) return err(404, "Nicht gefunden.");
    const r = await db.prepare("SELECT value FROM settings WHERE key=?1").bind("img:" + slot).first();
    if (!r) return err(404, "Nicht gefunden.");
    const { mime, data } = JSON.parse(r.value);
    if (!IMAGE_TYPES.includes(mime)) return err(404, "Nicht gefunden.");
    const bin = Uint8Array.from(atob(data), c => c.charCodeAt(0));
    return new Response(bin, { headers: { "content-type": mime, "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" } });
  }

  /* ----- Eigene Texte der Spielleitung (öffentlich, weil schon Anmeldung und Start sie zeigen) ----- */
  if (path === "texts" && method === "GET") {
    const r = await db.prepare("SELECT value FROM settings WHERE key='texts'").first();
    return new Response(JSON.stringify({ texts: r ? JSON.parse(r.value) : {} }), {
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
  }

  /* ----- Konto anlegen und anmelden (ohne Anmeldung erreichbar) ----- */
  if (path === "auth/signup" && method === "POST") {
    if (!sameOrigin(request, url)) return err(403, "Fremde Herkunft.");
    if (await isLocked(db, "signup:" + ip)) return err(429, "Zu viele neue Konten von diesem Anschluss. Bitte später erneut versuchen.");
    const em = normEmail(body.email), pw = String(body.password || ""), name = str(body.name, LIMIT.name).trim();
    if (!validEmail(em)) return err(400, "Bitte gib eine gültige E-Mail-Adresse an.");
    if (pw.length < MIN_PW || pw.length > 200) return err(400, `Das Passwort braucht mindestens ${MIN_PW} Zeichen.`);
    if (!name) return err(400, "Bitte gib einen Namen an.");
    const isDmMail = dmEmails(env).includes(em);
    const existing = await db.prepare("SELECT pw_hash FROM users WHERE email=?1").bind(em).first();
    // Die Spielleitung darf ihr Konto genau einmal selbst anlegen: solange für ihre Adresse noch kein Passwort existiert
    if (existing && (!isDmMail || existing.pw_hash)) return err(409, "Für diese E-Mail gibt es schon ein Konto. Bitte melde dich an.");
    const faction = isDmMail ? "" : (["horde", "alli", ""].includes(body.faction) ? body.faction : "");
    const status = isDmMail || env.AUTO_APPROVE === "1" ? "active" : "pending";
    if (existing) await db.prepare("UPDATE users SET pw_hash=?1, status='active' WHERE email=?2").bind(await hashPassword(pw), em).run();
    else await db.prepare("INSERT INTO users (email,name,faction,status,created,pw_hash) VALUES (?1,?2,?3,?4,?5,?6)")
      .bind(em, name, faction, status, now(), await hashPassword(pw)).run();
    await noteFail(db, "signup:" + ip, 10, 3600000);
    const res = json({ ok: true, user: { name, faction, status } });
    return withCookie(res, await startSession(db, em));
  }
  if (path === "auth/login" && method === "POST") {
    if (!sameOrigin(request, url)) return err(403, "Fremde Herkunft.");
    const em = normEmail(body.email), pw = String(body.password || "");
    if (await isLocked(db, "e:" + em) || await isLocked(db, "ip:" + ip)) return err(429, "Zu viele Fehlversuche. Bitte warte 15 Minuten.");
    const u = validEmail(em) ? await db.prepare("SELECT email, status, pw_hash FROM users WHERE email=?1").bind(em).first() : null;
    const ok = await checkPassword(pw, u && u.pw_hash ? u.pw_hash : DUMMY_HASH) && !!(u && u.pw_hash);
    if (!ok) { await noteFail(db, "e:" + em); await noteFail(db, "ip:" + ip, 30); return err(401, "E-Mail oder Passwort falsch."); }
    if (u.status === "blocked" && !dmEmails(env).includes(em)) return err(403, "Konto gesperrt.");
    await db.prepare("DELETE FROM login_fail WHERE key=?1").bind("e:" + em).run();
    return withCookie(json({ ok: true }), await startSession(db, em));
  }
  if (path === "auth/logout" && method === "POST") {
    const tok = readCookie(request, COOKIE);
    if (tok) await db.prepare("DELETE FROM sessions WHERE id=?1").bind(await sha256(tok)).run();
    return withCookie(json({ ok: true }), sessionCookie("", 0));
  }

  // Wer ist angemeldet? Zuerst die eigene Sitzung, dann (falls eingerichtet) Cloudflare Access
  let email = null, via = null, sessionId = null;
  const tok = readCookie(request, COOKIE);
  if (tok) {
    const id = await sha256(tok);
    const sess = await db.prepare("SELECT email, expires FROM sessions WHERE id=?1").bind(id).first();
    if (sess && sess.expires > now()) { email = sess.email; via = "session"; sessionId = id; }
  }
  if (!email) {
    const verify = opts.verify || verifyAccessJwt;
    try { email = await verify(request, env); } catch (e) { email = null; }
    if (email) via = "access";
  }
  if (!email) return err(401, "Nicht angemeldet.");
  email = email.toLowerCase();
  // Mit Sitzungs-Cookie müssen ändernde Anfragen von dieser Seite selbst kommen
  if (via === "session" && method !== "GET" && method !== "HEAD" && !sameOrigin(request, url)) return err(403, "Fremde Herkunft.");

  const isDM = dmEmails(env).includes(email);
  let user = await db.prepare("SELECT * FROM users WHERE email = ?1").bind(email).first();
  if (isDM && !user) {
    await db.prepare("INSERT INTO users (email,name,status,created) VALUES (?1,?2,'active',?3)")
      .bind(email, "Spielleitung", now()).run();
    user = await db.prepare("SELECT * FROM users WHERE email = ?1").bind(email).first();
  }
  if (user) db.prepare("UPDATE users SET last_seen = ?1 WHERE email = ?2").bind(now(), email).run().catch(() => {});

  const seg = path.split("/");

  /* ----- für alle Angemeldeten ----- */
  if (path === "me" && method === "GET") {
    const charCreator = isDM || (!!user && user.status === "active" && await hasCharFeature(db, email));
    return json({ email, isDM, via, hasPassword: !!(user && user.pw_hash), user: user ? { name: user.name, faction: user.faction, status: user.status } : null, features: { charCreator } });
  }
  if (path === "register" && method === "POST") {
    const name = str(body.name, LIMIT.name).trim();
    if (!name) return err(400, "Bitte gib einen Namen an.");
    const faction = ["horde", "alli", "offen", ""].includes(body.faction) ? body.faction : "";
    if (user) {
      await db.prepare("UPDATE users SET name = ?1, faction = ?2 WHERE email = ?3").bind(name, faction, email).run();
    } else {
      const status = env.AUTO_APPROVE === "1" ? "active" : "pending";
      await db.prepare("INSERT INTO users (email,name,faction,status,created) VALUES (?1,?2,?3,?4,?5)")
        .bind(email, name, faction, status, now()).run();
    }
    const u = await db.prepare("SELECT name,faction,status FROM users WHERE email = ?1").bind(email).first();
    return json({ ok: true, user: u });
  }

  if (!user) return err(403, "Bitte zuerst registrieren.");
  if (!isDM && user.status === "blocked") return err(403, "Konto gesperrt.");

  // Eigenes Passwort festlegen oder ändern
  if (path === "auth/password" && method === "POST") {
    const pw = String(body.password || "");
    if (pw.length < MIN_PW || pw.length > 200) return err(400, `Das Passwort braucht mindestens ${MIN_PW} Zeichen.`);
    if (user.pw_hash && via === "session") {
      if (await isLocked(db, "e:" + email)) return err(429, "Zu viele Fehlversuche. Bitte warte 15 Minuten.");
      if (!await checkPassword(String(body.current || ""), user.pw_hash)) { await noteFail(db, "e:" + email); return err(401, "Das bisherige Passwort stimmt nicht."); }
    }
    await db.batch([
      db.prepare("UPDATE users SET pw_hash=?1 WHERE email=?2").bind(await hashPassword(pw), email),
      db.prepare("DELETE FROM sessions WHERE email=?1 AND id <> ?2").bind(email, sessionId || "")
    ]);
    return json({ ok: true });
  }

  // Den eigenen Charakter dürfen auch Konten pflegen, die noch auf Freigabe warten
  if (path === "char" && method === "GET") {
    const c = await db.prepare("SELECT data, notes, updated FROM chars WHERE email = ?1").bind(email).first();
    return json({ char: c ? { data: JSON.parse(c.data || "{}"), notes: c.notes, updated: c.updated } : null });
  }
  if (path === "char" && method === "PUT") {
    if (!isDM && !await hasCharFeature(db, email)) return err(403, "Der Charakterbogen ist noch nicht freigeschaltet.");
    const data = JSON.stringify(body.data || {}).slice(0, LIMIT.body);
    const notes = str(body.notes, LIMIT.note);
    await db.prepare(`INSERT INTO chars (email,data,notes,updated) VALUES (?1,?2,?3,?4)
      ON CONFLICT(email) DO UPDATE SET data = excluded.data, notes = excluded.notes, updated = excluded.updated`)
      .bind(email, data, notes, now()).run();
    return json({ ok: true });
  }

  // Ab hier nur freigeschaltete Konten
  if (!isDM && user.status !== "active") return err(403, user.status === "blocked" ? "Konto gesperrt." : "Dein Konto wartet auf Freigabe durch die Spielleitung.");

  // Bilder: Spielende sehen nur Bilder von Einträgen, die sie sehen dürfen
  if (seg[0] === "images" && seg[1] && method === "GET") {
    const img = await db.prepare("SELECT id, entry_id, mime, data FROM images WHERE id = ?1").bind(seg[1]).first();
    if (!img) return err(404, "Nicht gefunden.");
    if (!isDM) {
      const list = await visibleEntries(db, email);
      if (!list.some(x => x.id === img.entry_id)) return err(404, "Nicht gefunden.");
    }
    return new Response(b64ToBytes(img.data), { headers: {
      "content-type": img.mime, "cache-control": "private, max-age=86400",
      "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" } });
  }

  if (seg[0] === "map" && method === "GET") {
    const d = await mapData(db, seg[1] || null, isDM, email);
    if (!d) return err(404, seg[1] ? "Nicht gefunden." : "Noch keine Karte angelegt.");
    return json(d);
  }

  if (path === "entries" && method === "GET") {
    if (isDM && !url.searchParams.get("as")) {
      // Spielleitung: alle Einträge wie im Wiki der Spielenden, Unveröffentlichte markiert
      const st = await dmStates(db);
      return json({ entries: st.list.filter(x => x.id !== FEATURE_CHAR).map(x => ({ ...forPlayer(x, null), marks: parseMarks(x.marks), ...(st.state(x) ? { hidden: st.state(x) } : {}) })) });
    }
    const list = isDM ? await visibleEntries(db, url.searchParams.get("as").toLowerCase()) : await visibleEntries(db, email);
    const vis = new Map(list.map(x => [x.id, x]));
    return json({ entries: list.filter(x => x.id !== FEATURE_CHAR).map(x => ({ ...forPlayer(x, vis), links: undefined })) });
  }
  if (seg[0] === "entries" && seg[1] && method === "GET") {
    const asWho = isDM && url.searchParams.get("as") ? url.searchParams.get("as").toLowerCase() : null;
    const dmAll = isDM && !asWho ? await dmStates(db) : null;
    const list = dmAll ? dmAll.list.filter(x => !dmAll.state(x)) : await visibleEntries(db, asWho || email);
    const e = seg[1] === FEATURE_CHAR ? null : dmAll ? dmAll.list.find(x => x.id === seg[1]) : list.find(x => x.id === seg[1]);
    if (!e) return err(404, "Nicht gefunden.");
    const credits = {}, maps = [];
    for (const im of (await db.prepare("SELECT id, name, w, h, credit, is_map FROM images WHERE entry_id=?1 AND (credit IS NOT NULL OR is_map=1) ORDER BY created").bind(e.id).all()).results) {
      const c = parseCredit(im.credit); if (c) credits[im.id] = c;
      if (im.is_map) maps.push({ id: im.id, name: im.name || "", w: im.w, h: im.h });
    }
    const all = isDM && !asWho ? new Map((await db.prepare("SELECT * FROM entries").all()).results.map(x => [x.id, x])) : null;
    const out = forPlayer(e, new Map(list.map(x => [x.id, x])), all);
    if (dmAll && dmAll.state(e)) out.hidden = dmAll.state(e);
    if (dmAll) { out.music = parseMusic(e.music); out.sources = parseSources(e.sources); out.marks = parseMarks(e.marks); }
    return json({ entry: out, credits, maps });
  }
  // Alle Bildnachweise der Einträge, die diese Person sehen darf
  if (path === "credits" && method === "GET") {
    const list = await visibleEntries(db, email), ids = new Map(list.map(x => [x.id, x.title]));
    const { results } = await db.prepare("SELECT id, entry_id, name, credit FROM images WHERE credit IS NOT NULL ORDER BY created").all();
    const items = results.filter(r => ids.has(r.entry_id)).map(r => ({ id: r.id, entry_id: r.entry_id, entry: ids.get(r.entry_id), name: r.name, credit: parseCredit(r.credit) })).filter(r => r.credit);
    const texts = isDM ? (await db.prepare("SELECT id, title, sources FROM entries ORDER BY title").all()).results
      .map(e => ({ entry_id: e.id, entry: e.title, sources: parseSources(e.sources) })).filter(x => x.sources.length) : [];
    return json({ items, texts });
  }
  // Notizen der Spielenden (Text und/oder Bild), zu einem Eintrag oder allgemein. Sehen nur die Person selbst und die Spielleitung.
  if (seg[0] === "notes") {
    const id = seg[1];
    const noteOut = n => ({ id: n.id, entry_id: n.entry_id || null, text: n.text || "", img: !!n.mime, w: n.w, h: n.h, created: n.created, updated: n.updated, ...(n.email ? { email: n.email } : {}), ...(n.name ? { name: n.name } : {}), ...(n.title ? { entry: n.title } : {}) });
    if (!id && method === "GET") {
      const entry = url.searchParams.get("entry");
      if (isDM && entry) { // Spielleitung: alle Notizen zu einem Eintrag
        const { results } = await db.prepare("SELECT n.id,n.email,n.entry_id,n.text,n.mime,n.w,n.h,n.created,n.updated,u.name FROM pnotes n LEFT JOIN users u ON u.email=n.email WHERE n.entry_id=?1 ORDER BY n.created").bind(entry).all();
        return json({ notes: results.map(noteOut) });
      }
      const who = isDM && url.searchParams.get("as") ? url.searchParams.get("as").toLowerCase() : email;
      const { results } = await db.prepare("SELECT n.id,n.entry_id,n.text,n.mime,n.w,n.h,n.created,n.updated,e.title FROM pnotes n LEFT JOIN entries e ON e.id=n.entry_id WHERE n.email=?1" + (entry ? " AND n.entry_id=?2" : "") + " ORDER BY n.created DESC").bind(...(entry ? [who, entry] : [who])).all();
      return json({ notes: results.map(noteOut) });
    }
    if (!id && method === "POST") {
      if (isDM) return err(400, "Notizen schreiben die Spielenden selbst.");
      let entry = body.entry ? String(body.entry) : null;
      if (entry && !(await visibleEntries(db, email)).some(x => x.id === entry)) return err(404, "Eintrag nicht gefunden.");
      const text = str(body.text, 6000).trim();
      let mime = null, img = null, w = null, h = null;
      if (body.img && typeof body.img === "object") {
        mime = /^image\/(png|jpeg|webp|gif)$/.test(body.img.mime || "") ? body.img.mime : null;
        img = typeof body.img.data === "string" && /^[A-Za-z0-9+/=]+$/.test(body.img.data) ? body.img.data : null;
        if (!mime || !img) return err(400, "Ungültiges Bild.");
        if (img.length > LIMIT.image) return err(413, "Das Bild ist zu groß.");
        w = cint(body.img.w, 1, 10000, null); h = cint(body.img.h, 1, 10000, null);
      }
      if (!text && !img) return err(400, "Bitte Text schreiben oder ein Bild wählen.");
      const n = await db.prepare("SELECT count(*) AS n, COALESCE(sum(length(img)),0) AS b FROM pnotes WHERE email=?1").bind(email).first();
      if (n.n >= 500) return err(400, "Höchstens 500 Notizen.");
      if (img && n.b + img.length > 60000000) return err(400, "Dein Speicher für Bilder ist voll. Lösche ältere Bilder.");
      const nid = "n" + newId();
      await db.prepare("INSERT INTO pnotes (id,email,entry_id,text,mime,img,w,h,created,updated) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?9)").bind(nid, email, entry, text, mime, img, w, h, now()).run();
      return json({ ok: true, id: nid });
    }
    if (!id || !/^[A-Za-z0-9_-]{1,64}$/.test(id)) return err(400, "Ungültige Adresse.");
    const n = await db.prepare("SELECT id,email,mime FROM pnotes WHERE id=?1").bind(id).first();
    if (!n || (!isDM && n.email !== email)) return err(404, "Nicht gefunden.");
    if (seg[2] === "img" && method === "GET") {
      const r = await db.prepare("SELECT mime,img FROM pnotes WHERE id=?1").bind(id).first();
      if (!r.mime || !r.img) return err(404, "Kein Bild.");
      return new Response(b64ToBytes(r.img), { headers: { "content-type": r.mime, "cache-control": "private, max-age=86400", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" } });
    }
    if (method === "PUT" && n.email === email) {
      const text = str(body.text, 6000).trim();
      if (!text && !n.mime) return err(400, "Die Notiz wäre leer. Lösche sie stattdessen.");
      await db.prepare("UPDATE pnotes SET text=?1, updated=?2 WHERE id=?3").bind(text, now(), id).run();
      return json({ ok: true });
    }
    if (method === "DELETE") { await db.prepare("DELETE FROM pnotes WHERE id=?1").bind(id).run(); return json({ ok: true }); }
    return err(405, "Nicht erlaubt.");
  }
  // Eigene Spielerdaten: Inventar, Verbindungen, Reisetagebuch, Berufe
  if (seg[0] === "my") {
    if (!seg[1] && method === "GET") return json(await loadPdata(db, email));
    const kind = seg[1], id = seg[2];
    if (!KIND_MAX[kind] || !id || !/^[A-Za-z0-9_-]{1,40}$/.test(id)) return err(400, "Ungültige Adresse.");
    if (method === "DELETE") { await db.prepare("DELETE FROM pdata WHERE id=?1 AND email=?2 AND kind=?3").bind(id, email, kind).run(); return json({ ok: true }); }
    if (method === "PUT") {
      const d = cleanPdata(kind, body.data);
      if (!d) return err(400, kind === "prof" ? "Bitte einen Beruf aus der Liste wählen." : "Bitte einen Namen bzw. Titel angeben.");
      const own = await db.prepare("SELECT email FROM pdata WHERE id=?1").bind(id).first();
      if (own && own.email !== email) return err(409, "Diese ID ist vergeben.");
      if (!own) { const n = await db.prepare("SELECT count(*) AS n FROM pdata WHERE email=?1 AND kind=?2").bind(email, kind).first();
        if (n.n >= KIND_MAX[kind]) return err(400, `Höchstens ${KIND_MAX[kind]} Einträge.`); }
      await db.prepare(`INSERT INTO pdata (id,email,kind,data,sort,updated) VALUES (?1,?2,?3,?4,?5,?6)
        ON CONFLICT(id) DO UPDATE SET data=excluded.data, sort=excluded.sort, updated=excluded.updated`)
        .bind(id, email, kind, JSON.stringify(d), cint(body.sort, 0, 1e9, 0), now()).run();
      return json({ ok: true, data: d });
    }
    return err(405, "Nicht erlaubt.");
  }

  /* ----- nur Spielleitung ----- */
  if (seg[0] !== "dm") return err(404, "Unbekannte Adresse.");
  if (!isDM) return err(403, "Nur für die Spielleitung.");

  if (path === "dm/texts" && method === "PUT") {
    const inp = body.texts && typeof body.texts === "object" ? body.texts : {};
    const out = {};
    for (const [k, v] of Object.entries(inp).slice(0, 400)) {
      if (!/^[a-z0-9_.]{1,60}$/.test(k) || typeof v !== "string") continue;
      const t = v.replace(/\r\n/g, "\n").slice(0, 6000);
      if (t.trim()) out[k] = t;
    }
    await db.prepare(`INSERT INTO settings (key,value,updated) VALUES ('texts',?1,?2)
      ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated=excluded.updated`).bind(JSON.stringify(out), now()).run();
    return json({ ok: true, texts: out });
  }
  // Charakter-Helfer freischalten: für niemanden, für alle oder für einzelne Spielende (intern über den Eintrag feature-charakter)
  if (path === "dm/charfeature") {
    if (method === "PUT") {
      const mode = ["none", "all", "some"].includes(body.mode) ? body.mode : "none";
      const players = mode === "some" ? [...new Set((Array.isArray(body.players) ? body.players : []).map(x => String(x).toLowerCase()).filter(x => /^[^\s@]{1,64}@[^\s@]{1,190}$/.test(x)))].slice(0, 100) : [];
      await db.batch([
        db.prepare("UPDATE entries SET vis=?1, chapter_id=NULL, updated=?2 WHERE id=?3").bind(mode === "all" ? "all" : mode === "some" ? "players" : "dm", now(), FEATURE_CHAR),
        db.prepare("DELETE FROM entry_players WHERE entry_id=?1").bind(FEATURE_CHAR),
        ...players.map(p => db.prepare("INSERT INTO entry_players (entry_id,email) VALUES (?1,?2)").bind(FEATURE_CHAR, p))
      ]);
    }
    const e = await db.prepare("SELECT vis FROM entries WHERE id=?1").bind(FEATURE_CHAR).first();
    const { results } = await db.prepare("SELECT email FROM entry_players WHERE entry_id=?1").bind(FEATURE_CHAR).all();
    const mode = e && e.vis === "all" ? "all" : results.length ? "some" : "none";
    return json({ mode, players: results.map(x => x.email) });
  }
  // Sessions: vorbereiten, live leiten, Events/Encounter nacheinander abarbeiten (nur Spielleitung)
  if (seg[0] === "dm" && seg[1] === "sessions") {
    const SST = ["geplant", "laeuft", "abgeschlossen"], EST = ["offen", "aktiv", "erledigt"];
    const ids = (a, max) => (Array.isArray(a) ? a : []).map(String).filter(x => /^[A-Za-z0-9_-]{1,64}$/.test(x)).slice(0, max);
    const cleanSession = (b) => {
      const d = b && typeof b === "object" ? b : {};
      const events = (Array.isArray(d.events) ? d.events : []).slice(0, 80).map((e, i) => e && typeof e === "object" ? {
        id: /^[A-Za-z0-9_-]{1,40}$/.test(e.id || "") ? e.id : "ev" + i + now().toString(36),
        kind: e.kind === "encounter" ? "encounter" : "event", title: cs(e.title, 120), notes: cs(e.notes, 20000), result: cs(e.result, 8000),
        entries: ids(e.entries, 30), status: EST.includes(e.status) ? e.status : "offen",
        monsters: (Array.isArray(e.monsters) ? e.monsters : []).slice(0, 20).map(m => ({ id: cs(m && m.id, 40), count: Math.max(1, Math.min(20, parseInt(m && m.count, 10) || 1)) })).filter(m => m.id),
        music: (Array.isArray(e.music) ? e.music : []).slice(0, 10).map(t => ({ title: cs(t && t.title, 80), yt: /^[A-Za-z0-9_-]{11}$/.test(t && t.yt || "") ? t.yt : "", list: /^[A-Za-z0-9_-]{10,64}$/.test(t && t.list || "") ? t.list : "" })).filter(t => t.title && (t.yt || t.list))
      } : null).filter(e => e && e.title);
      const active = events.some(e => e.id === d.active) ? d.active : null;
      return { title: cs(d.title, 120) || "Neue Session", date: cs(d.date, 20), prep: cs(d.prep, 30000), live: cs(d.live, 30000), recap: cs(d.recap, 20000),
        status: SST.includes(d.status) ? d.status : "geplant", events, active, startedAt: Number(d.startedAt) || null, endedAt: Number(d.endedAt) || null };
    };
    if (method === "GET" && !seg[2]) {
      const { results } = await db.prepare("SELECT id, title, data, status, sort, updated FROM play_sessions ORDER BY sort, updated DESC").all();
      return json({ sessions: results.map(r => { let d = {}; try { d = JSON.parse(r.data || "{}"); } catch (e) {}
        const ev = Array.isArray(d.events) ? d.events : [];
        return { id: r.id, title: r.title, status: r.status, date: d.date || "", updated: r.updated, sort: r.sort, events: ev.length, done: ev.filter(e => e.status === "erledigt").length,
          active: d.active ? (ev.find(e => e.id === d.active) || {}).title || "" : "" }; }) });
    }
    const id = seg[2];
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(id || "")) return err(400, "Ungültige ID.");
    if (method === "GET") {
      const r0 = await db.prepare("SELECT * FROM play_sessions WHERE id=?1").bind(id).first();
      if (!r0) return err(404, "Nicht gefunden.");
      let d = {}; try { d = JSON.parse(r0.data || "{}"); } catch (e) {}
      return json({ session: { id, ...cleanSession({ ...d, title: r0.title, status: r0.status }), sort: r0.sort } });
    }
    if (method === "PUT") {
      const d = cleanSession(body.session);
      if (JSON.stringify(d).length > 400000) return err(413, "Die Session ist zu groß.");
      const stmts = [];
      // Es läuft höchstens eine Session
      if (d.status === "laeuft") stmts.push(db.prepare("UPDATE play_sessions SET status='geplant' WHERE status='laeuft' AND id<>?1").bind(id));
      stmts.push(db.prepare(`INSERT INTO play_sessions (id,title,data,status,sort,updated) VALUES (?1,?2,?3,?4,?5,?6)
        ON CONFLICT(id) DO UPDATE SET title=excluded.title, data=excluded.data, status=excluded.status, sort=excluded.sort, updated=excluded.updated`)
        .bind(id, d.title, JSON.stringify(d), d.status, Number(body.session && body.session.sort) || 0, now()));
      await db.batch(stmts);
      return json({ ok: true, session: { id, ...d } });
    }
    if (method === "DELETE") { await db.prepare("DELETE FROM play_sessions WHERE id=?1").bind(id).run(); return json({ ok: true }); }
  }
  // Gruppe am Tisch: Zustände, aktuelle TP und eigene Werte je Spielendem (bleibt über Sessions hinweg)
  if (path === "dm/party" && method === "GET") {
    const r0 = await db.prepare("SELECT value FROM settings WHERE key='party'").first();
    let v; try { v = JSON.parse(r0?.value || "{}"); } catch (e) { v = {}; }
    return json({ party: v && typeof v === "object" ? v : {} });
  }
  if (path === "dm/party" && method === "PUT") {
    const inp = body.party && typeof body.party === "object" ? body.party : {}, out = {};
    const n = (v) => { const x = parseInt(v, 10); return Number.isFinite(x) ? Math.max(-999, Math.min(9999, x)) : null; };
    for (const [k, v] of Object.entries(inp).slice(0, 60)) {
      if (!/^[^\s@]{1,64}@[^\s@]{1,190}$/.test(k) || !v || typeof v !== "object") continue;
      out[k.toLowerCase()] = { cond: (Array.isArray(v.cond) ? v.cond : []).map(c => cs(c, 40)).filter(Boolean).slice(0, 20), exh: Math.max(0, Math.min(6, parseInt(v.exh, 10) || 0)),
        insp: !!v.insp, conc: cs(v.conc, 60), hp: n(v.hp), temp: Math.max(0, n(v.temp) || 0), ac: cs(v.ac, 10), pp: n(v.pp), pinv: n(v.pinv), pins: n(v.pins), note: cs(v.note, 500) };
    }
    await db.prepare(`INSERT INTO settings (key,value,updated) VALUES ('party',?1,?2)
      ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated=excluded.updated`).bind(JSON.stringify(out), now()).run();
    return json({ ok: true, party: out });
  }
  // Spieltisch: Monsterbögen und Initiative-Tracker (nur Spielleitung)
  if ((path === "dm/monsters" || path === "dm/tracker") && method === "GET") {
    const key = path === "dm/monsters" ? "monsters" : "tracker";
    const r0 = await db.prepare("SELECT value FROM settings WHERE key=?1").bind(key).first();
    let v; try { v = JSON.parse(r0?.value || "null"); } catch (e) { v = null; }
    return json(key === "monsters" ? { monsters: Array.isArray(v) ? v : [] } : { tracker: v && typeof v === "object" ? v : { round: 1, turn: 0, rows: [] } });
  }
  if (path === "dm/monsters" && method === "PUT") {
    const list = (Array.isArray(body.monsters) ? body.monsters : []).slice(0, 300).map((m, i) => cleanMonster(m, i)).filter(m => m && m.name);
    await db.prepare(`INSERT INTO settings (key,value,updated) VALUES ('monsters',?1,?2)
      ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated=excluded.updated`).bind(JSON.stringify(list), now()).run();
    return json({ ok: true, monsters: list });
  }
  if (path === "dm/tracker" && method === "PUT") {
    const t = body.tracker && typeof body.tracker === "object" ? body.tracker : {};
    const n = (v, lo, hi, d) => { const x = parseInt(v, 10); return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d; };
    const rows = (Array.isArray(t.rows) ? t.rows : []).slice(0, 60).map((r, i) => r && typeof r === "object" ? {
      id: /^[A-Za-z0-9_-]{1,40}$/.test(r.id || "") ? r.id : "r" + i, name: cs(r.name, 80), kind: ["pc", "npc", "monster"].includes(r.kind) ? r.kind : "monster",
      init: n(r.init, -20, 99, 0), dex: n(r.dex, -10, 20, 0), hp: n(r.hp, -999, 9999, 0), max: n(r.max, 0, 9999, 0), temp: n(r.temp, 0, 999, 0), ac: cs(String(r.ac ?? ""), 10),
      cond: cs(r.cond, 200), ref: cs(r.ref, 80), hidden: !!r.hidden } : null).filter(r => r && r.name);
    const out = { round: n(t.round, 1, 999, 1), turn: n(t.turn, 0, 59, 0), rows };
    await db.prepare(`INSERT INTO settings (key,value,updated) VALUES ('tracker',?1,?2)
      ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated=excluded.updated`).bind(JSON.stringify(out), now()).run();
    return json({ ok: true, tracker: out });
  }
  // Musik für die Sessions: Liste von YouTube-Videos oder -Playlists pro Gebiet
  if (path === "dm/music" && method === "GET") {
    const r = await db.prepare("SELECT value FROM settings WHERE key='music'").first();
    return json({ tracks: r ? JSON.parse(r.value) : [] });
  }
  if (path === "dm/music" && method === "PUT") {
    const list = Array.isArray(body.tracks) ? body.tracks.slice(0, 300) : [];
    const tracks = [];
    for (const t of list) {
      if (!t || typeof t !== "object") continue;
      const yt = /^[A-Za-z0-9_-]{11}$/.test(t.yt || "") ? t.yt : "";
      const pl = /^[A-Za-z0-9_-]{10,64}$/.test(t.list || "") ? t.list : "";
      const title = cs(t.title, 80);
      if (!title || (!yt && !pl)) continue;
      tracks.push({ id: /^[A-Za-z0-9_-]{1,40}$/.test(t.id || "") ? t.id : "t" + tracks.length + now().toString(36), title, group: cs(t.group, 60), yt, list: pl, note: cs(t.note, 200) });
    }
    await db.prepare(`INSERT INTO settings (key,value,updated) VALUES ('music',?1,?2)
      ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated=excluded.updated`).bind(JSON.stringify(tracks), now()).run();
    return json({ ok: true, tracks });
  }
  if (path === "dm/theme" && method === "PUT") {
    const t = cleanTheme(body.theme);
    await db.prepare(`INSERT INTO settings (key,value,updated) VALUES ('theme',?1,?2)
      ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated=excluded.updated`).bind(JSON.stringify(t), now()).run();
    return json({ ok: true, theme: t });
  }
  if (path === "dm/theme" && method === "DELETE") {
    await db.prepare("DELETE FROM settings WHERE key='theme' OR key LIKE 'img:%' OR key LIKE 'credit:%'").run();
    return json({ ok: true });
  }
  if (path.startsWith("dm/theme/credit/") && method === "PUT") {
    const slot = path.slice(16);
    if (!THEME_SLOTS.includes(slot)) return err(404, "Nicht gefunden.");
    const c = cleanCredit(body.credit);
    if (!c) await db.prepare("DELETE FROM settings WHERE key=?1").bind("credit:" + slot).run();
    else await db.prepare(`INSERT INTO settings (key,value,updated) VALUES (?1,?2,?3)
      ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated=excluded.updated`).bind("credit:" + slot, JSON.stringify(c), now()).run();
    return json({ ok: true, credit: c });
  }
  if (path.startsWith("dm/theme/img/") && (method === "PUT" || method === "DELETE")) {
    const slot = path.slice(13);
    if (!THEME_SLOTS.includes(slot)) return err(404, "Nicht gefunden.");
    if (method === "DELETE") { await db.prepare("DELETE FROM settings WHERE key=?1 OR key=?2").bind("img:" + slot, "credit:" + slot).run(); return json({ ok: true }); }
    const mime = IMAGE_TYPES.includes(body.mime) ? body.mime : null;
    if (!mime) return err(400, "Nur WebP, JPEG, PNG oder GIF.");
    const data = String(body.data || "");
    if (!/^[A-Za-z0-9+/=]+$/.test(data)) return err(400, "Ungültige Bilddaten.");
    if (data.length > LIMIT.image) return err(413, "Das Bild ist zu groß (höchstens etwa 1,4 MB).");
    const t = now();
    await db.prepare(`INSERT INTO settings (key,value,updated) VALUES (?1,?2,?3)
      ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated=excluded.updated`).bind("img:" + slot, JSON.stringify({ mime, data }), t).run();
    return json({ ok: true, updated: t });
  }
  const r = seg.slice(1);

  // Übersicht
  if (r[0] === "overview" && method === "GET") {
    const [users, chapters, entries, grants] = await db.batch([
      db.prepare("SELECT u.email,u.name,u.faction,u.status,u.created,u.last_seen, c.data AS char, n.text AS dmnote FROM users u LEFT JOIN chars c ON c.email=u.email LEFT JOIN dmnotes n ON n.email=u.email ORDER BY u.created"),
      db.prepare("SELECT * FROM chapters ORDER BY sort, title"),
      db.prepare(`SELECT id,cat,title,vis,chapter_id,sort,updated,cover,cover_pos, length(body) AS len, (dm_note <> '') AS has_note, music, sources, links, marks,
        (SELECT count(*) FROM images i WHERE i.entry_id = entries.id) AS imgs, (SELECT count(*) FROM images i WHERE i.entry_id = entries.id AND i.is_map = 1) AS maps,
        (SELECT count(*) FROM pnotes n WHERE n.entry_id = entries.id) AS n_pnotes
        FROM entries WHERE id <> 'feature-charakter' ORDER BY updated DESC`),
      db.prepare("SELECT entry_id,email FROM entry_players WHERE entry_id <> 'feature-charakter'")
    ]);
    return json({
      dmEmails: dmEmails(env),
      users: users.results.filter(u => !dmEmails(env).includes(u.email)).map(u => ({ ...u, char: u.char ? JSON.parse(u.char) : null })),
      chapters: chapters.results, grants: grants.results,
      entries: entries.results.map(({ music, sources, links, marks, cover_pos, ...x }) => ({ ...x, cover_pos: parseCoverPos(cover_pos), n_music: parseMusic(music).length, n_sources: parseSources(sources).length,
        n_links: (() => { try { return (JSON.parse(links || "[]") || []).length; } catch (e) { return 0; } })(), marks: parseMarks(marks) }))
    });
  }

  // Einträge
  if (r[0] === "entries") {
    if (method === "GET" && r[1]) {
      const e = await db.prepare("SELECT * FROM entries WHERE id = ?1").bind(r[1]).first();
      if (!e) return err(404, "Nicht gefunden.");
      const { results } = await db.prepare("SELECT email FROM entry_players WHERE entry_id = ?1").bind(r[1]).all();
      return json({ entry: { ...e, data: e.cat === "rezept" ? parseRecipe(e.data) : null, links: parseLinks(e.links), sources: parseSources(e.sources), music: parseMusic(e.music), marks: parseMarks(e.marks), cover_pos: parseCoverPos(e.cover_pos) }, players: results.map(x => x.email) });
    }
    if (method === "PUT" || (method === "POST" && !r[1])) {
      const id = r[1] || newId();
      if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) return err(400, "Ungültige ID.");
      const cat = CATS.includes(body.cat) ? body.cat : "sonstiges";
      const vis = VIS.includes(body.vis) ? body.vis : "dm";
      const title = str(body.title, LIMIT.title).trim() || "Ohne Titel";
      let chapter = body.chapter_id ? String(body.chapter_id) : null;
      if (chapter) { const c = await db.prepare("SELECT id FROM chapters WHERE id=?1").bind(chapter).first(); if (!c) chapter = null; }
      if (vis === "chapter" && !chapter) return err(400, "Bitte ein Kapitel wählen.");
      let cover = body.cover ? String(body.cover) : null;
      if (cover) { const im = await db.prepare("SELECT id FROM images WHERE id=?1 AND entry_id=?2").bind(cover, id).first(); if (!im) cover = null; }
      const players = Array.isArray(body.players) ? [...new Set(body.players.map(p => String(p).toLowerCase()))].slice(0, 200) : [];
      const stmts = [
        db.prepare(`INSERT INTO entries (id,cat,title,body,dm_note,vis,chapter_id,sort,updated,cover,data,links,autolinks,sources,music,marks,cover_pos) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17)
          ON CONFLICT(id) DO UPDATE SET cat=excluded.cat,title=excluded.title,body=excluded.body,dm_note=excluded.dm_note,
          vis=excluded.vis,chapter_id=excluded.chapter_id,sort=excluded.sort,updated=excluded.updated,cover=excluded.cover,data=excluded.data,links=excluded.links,autolinks=excluded.autolinks,sources=excluded.sources,music=excluded.music,marks=COALESCE(excluded.marks,entries.marks),cover_pos=COALESCE(excluded.cover_pos,entries.cover_pos)`)
          .bind(id, cat, title, str(body.body, LIMIT.body), str(body.dm_note, LIMIT.note), vis, chapter, Number(body.sort) || 0, now(), cover,
            cat === "rezept" ? JSON.stringify(cleanRecipe(body.data)) : null, JSON.stringify(cleanLinks(body.links, id)), body.autolinks === false ? 0 : 1, JSON.stringify(cleanSources(body.sources)), JSON.stringify(cleanMusic(body.music)),
            body.marks === undefined ? null : JSON.stringify(cleanMarks(body.marks)),
            body.cover_pos === undefined ? null : JSON.stringify(cleanCoverPos(body.cover_pos))),
        db.prepare("DELETE FROM entry_players WHERE entry_id = ?1").bind(id),
        ...players.map(p => db.prepare("INSERT INTO entry_players (entry_id,email) VALUES (?1,?2)").bind(id, p))
      ];
      await db.batch(stmts);
      return json({ ok: true, id });
    }
    if (method === "PATCH" && r[1] && body.marks !== undefined) { // ? und ! direkt in der Liste umschalten
      const e = await db.prepare("SELECT marks FROM entries WHERE id=?1").bind(r[1]).first();
      if (!e) return err(404, "Nicht gefunden.");
      const mk = cleanMarks({ ...parseMarks(e.marks), ...(body.marks && typeof body.marks === "object" ? body.marks : {}) });
      await db.prepare("UPDATE entries SET marks=?1 WHERE id=?2").bind(JSON.stringify(mk), r[1]).run();
      return json({ ok: true, marks: mk });
    }
    if (method === "PATCH" && r[1]) { // schnelles Umschalten der Sichtbarkeit
      const vis = VIS.includes(body.vis) ? body.vis : null;
      if (!vis) return err(400, "Ungültige Sichtbarkeit.");
      const e = await db.prepare("SELECT chapter_id FROM entries WHERE id=?1").bind(r[1]).first();
      if (!e) return err(404, "Nicht gefunden.");
      if (vis === "chapter" && !e.chapter_id) return err(400, "Eintrag hat kein Kapitel.");
      await db.prepare("UPDATE entries SET vis=?1, updated=?2 WHERE id=?3").bind(vis, now(), r[1]).run();
      return json({ ok: true });
    }
    if (method === "DELETE" && r[1]) {
      if (r[1] === FEATURE_CHAR) return err(400, "Den Eintrag „Charakterbogen“ kannst du nicht löschen, nur verbergen oder freigeben.");
      await db.batch([
        db.prepare("DELETE FROM entries WHERE id = ?1").bind(r[1]),
        db.prepare("DELETE FROM entry_players WHERE entry_id = ?1").bind(r[1]),
        db.prepare("DELETE FROM images WHERE entry_id = ?1").bind(r[1]),
        db.prepare("UPDATE pnotes SET entry_id = NULL WHERE entry_id = ?1").bind(r[1]), // Notizen der Spielenden bleiben als allgemeine Notizen
        db.prepare("DELETE FROM map_spots WHERE map_id = ?1 OR target = ?1").bind(r[1])
      ]);
      return json({ ok: true });
    }
  }

  // Posteingang: von Claude vorbereitete Einträge
  if (r[0] === "map") {
    if (r[1] === "root" && method === "PUT") {
      const id = str(body.id, 64); if (!(await db.prepare("SELECT 1 FROM images WHERE entry_id=?1 AND is_map=1").bind(id).first())) return err(400, "Dieser Eintrag hat noch kein Kartenbild.");
      await db.prepare(`INSERT INTO settings (key,value,updated) VALUES ('map',?1,?2) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated=excluded.updated`).bind(JSON.stringify({ root: id }), now()).run();
      return json({ ok: true });
    }
    if (r[1] === "spots") {
      const sid = r[2];
      if (!sid && method === "POST") {
        const kind = body.kind === "pin" ? "pin" : "poly", pts = cleanPts(kind, body.pts);
        if (!pts) return err(400, kind === "pin" ? "Bitte einen Punkt setzen." : "Ein Gebiet braucht mindestens drei Punkte.");
        const mapId = str(body.map_id, 64), target = str(body.target, 64);
        if (!(await db.prepare("SELECT 1 FROM entries WHERE id=?1").bind(mapId).first()) || !(await db.prepare("SELECT 1 FROM entries WHERE id=?1").bind(target).first())) return err(400, "Eintrag nicht gefunden.");
        if (mapId === target) return err(400, "Ein Gebiet kann nicht auf seine eigene Karte zeigen.");
        const n = await db.prepare("SELECT count(*) AS n FROM map_spots").first(); if (n.n >= 3000) return err(400, "Zu viele Gebiete.");
        const nid = "s" + newId();
        await db.prepare("INSERT INTO map_spots (id,map_id,target,kind,pts,sort,created) VALUES (?1,?2,?3,?4,?5,?6,?7)").bind(nid, mapId, target, kind, JSON.stringify(pts), kind === "pin" ? 1 : 0, now()).run();
        return json({ ok: true, id: nid });
      }
      if (!sid) return err(405, "Nicht erlaubt.");
      const sp = await db.prepare("SELECT * FROM map_spots WHERE id=?1").bind(sid).first(); if (!sp) return err(404, "Nicht gefunden.");
      if (method === "PUT") {
        const target = body.target ? str(body.target, 64) : sp.target, pts = body.pts ? cleanPts(sp.kind, body.pts) : JSON.parse(sp.pts);
        if (!pts) return err(400, "Ungültige Form.");
        if (!(await db.prepare("SELECT 1 FROM entries WHERE id=?1").bind(target).first())) return err(400, "Eintrag nicht gefunden.");
        await db.prepare("UPDATE map_spots SET target=?1, pts=?2 WHERE id=?3").bind(target, JSON.stringify(pts), sid).run();
        return json({ ok: true });
      }
      if (method === "DELETE") { await db.prepare("DELETE FROM map_spots WHERE id=?1").bind(sid).run(); return json({ ok: true }); }
    }
    return err(405, "Nicht erlaubt.");
  }
  if (r[0] === "inbox") {
    const valid = inbox.filter(x => x && /^[A-Za-z0-9_-]{1,64}$/.test(String(x.id || "")));
    const { results: done } = await db.prepare("SELECT id, version, action, at FROM imports").all();
    const state = x => {
      const d = done.find(y => y.id === x.id), v = Number(x.version) || 1;
      if (!d) return "neu";
      if (d.version < v) return "aktualisiert";
      return d.action === "dismissed" ? "verworfen" : "übernommen";
    };
    if (method === "GET" && !r[1]) {
      const { results: existing } = await db.prepare("SELECT id FROM entries").all();
      const monRow = await db.prepare("SELECT value FROM settings WHERE key='monsters'").first();
      let mons = []; try { mons = JSON.parse(monRow?.value || "[]"); } catch (e) {}
      return json({ items: valid.map(x => x.type === "monster" ? ({ id: x.id, type: "monster", version: Number(x.version) || 1, prepared: x.prepared || "", cat: "monster",
        title: str(x.title, LIMIT.title), body: "", dm_note: "", note: str(x.note, 2000), sources: cleanSources(x.sources), monster: cleanMonster(x.monster),
        state: state(x), exists: Array.isArray(mons) && mons.some(m => m.id === (x.monster && x.monster.id)) }) : ({ id: x.id, version: Number(x.version) || 1, prepared: x.prepared || "", cat: CATS.includes(x.cat) ? x.cat : "sonstiges",
        title: str(x.title, LIMIT.title), body: str(x.body, LIMIT.body), dm_note: str(x.dm_note, LIMIT.note), note: str(x.note, 2000), sources: cleanSources(x.sources),
        state: state(x), exists: existing.some(e => e.id === x.id) })) });
    }
    const item = valid.find(x => x.id === r[1]);
    if (!item) return err(404, "Nicht im Posteingang.");
    const v = Number(item.version) || 1;
    if (method === "POST" && r[2] === "import" && item.type === "monster") {
      // Monsterbogen in die Monsterliste der Spielleitung (gleiche ID wird ersetzt, eigene Notizen bleiben)
      const mon = cleanMonster(item.monster); if (!mon || !mon.name) return err(400, "Ungültiger Monsterbogen.");
      const row = await db.prepare("SELECT value FROM settings WHERE key='monsters'").first();
      let list = []; try { list = JSON.parse(row?.value || "[]"); } catch (e) {} if (!Array.isArray(list)) list = [];
      const i = list.findIndex(m => m.id === mon.id);
      if (i >= 0) { if (list[i].notes && !mon.notes) mon.notes = list[i].notes; list[i] = mon; } else list.push(mon);
      await db.batch([
        db.prepare(`INSERT INTO settings (key,value,updated) VALUES ('monsters',?1,?2) ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated=excluded.updated`).bind(JSON.stringify(list), now()),
        db.prepare(`INSERT INTO imports (id,version,action,at) VALUES (?1,?2,'imported',?3)
          ON CONFLICT(id) DO UPDATE SET version=excluded.version, action=excluded.action, at=excluded.at`).bind(item.id, v, now())
      ]);
      return json({ ok: true, id: item.id, monster: mon.id });
    }
    if (method === "POST" && r[2] === "import") {
      const cat = CATS.includes(item.cat) ? item.cat : "sonstiges";
      // Sichtbarkeit, Kapitel, Freigaben und Titelbild bleiben bei bestehenden Einträgen unverändert
      await db.batch([
        db.prepare(`INSERT INTO entries (id,cat,title,body,dm_note,vis,chapter_id,sort,updated,sources,music) VALUES (?1,?2,?3,?4,?5,'dm',NULL,0,?6,?7,?8)
          ON CONFLICT(id) DO UPDATE SET cat=excluded.cat, title=excluded.title, body=excluded.body, dm_note=excluded.dm_note, updated=excluded.updated, sources=excluded.sources,
            music=COALESCE(excluded.music, entries.music)`)
          .bind(item.id, cat, str(item.title, LIMIT.title) || "Ohne Titel", str(item.body, LIMIT.body), str(item.dm_note, LIMIT.note), now(), JSON.stringify(cleanSources(item.sources)),
            cleanMusic(item.music).length ? JSON.stringify(cleanMusic(item.music)) : null),
        db.prepare(`INSERT INTO imports (id,version,action,at) VALUES (?1,?2,'imported',?3)
          ON CONFLICT(id) DO UPDATE SET version=excluded.version, action=excluded.action, at=excluded.at`).bind(item.id, v, now())
      ]);
      return json({ ok: true, id: item.id });
    }
    if (method === "POST" && r[2] === "dismiss") {
      await db.prepare(`INSERT INTO imports (id,version,action,at) VALUES (?1,?2,'dismissed',?3)
        ON CONFLICT(id) DO UPDATE SET version=excluded.version, action=excluded.action, at=excluded.at`).bind(item.id, v, now()).run();
      return json({ ok: true });
    }
  }

  // Bilder verwalten
  if (r[0] === "images") {
    if (method === "GET" && !r[1]) {
      const entry = url.searchParams.get("entry") || "";
      const { results } = await db.prepare("SELECT id, entry_id, mime, name, w, h, size, created, credit, is_map FROM images WHERE entry_id = ?1 ORDER BY created").bind(entry).all();
      return json({ images: results.map(x => ({ ...x, credit: parseCredit(x.credit), is_map: !!x.is_map })) });
    }
    if (method === "POST" && !r[1]) {
      const entry = String(body.entry_id || "");
      if (!/^[A-Za-z0-9_-]{1,64}$/.test(entry)) return err(400, "Ungültiger Eintrag.");
      const mime = IMAGE_TYPES.includes(body.mime) ? body.mime : null;
      if (!mime) return err(400, "Nur WebP, JPEG, PNG oder GIF.");
      const data = String(body.data || "").replace(/^data:[^,]*,/, "");
      if (!data || !/^[A-Za-z0-9+/=]+$/.test(data)) return err(400, "Bilddaten fehlen.");
      if (data.length > LIMIT.image) return err(413, "Das Bild ist zu groß (höchstens etwa 1,4 MB).");
      const id = "i" + now().toString(36) + Math.random().toString(36).slice(2, 8);
      const size = Math.floor(data.length * 3 / 4);
      await db.prepare("INSERT INTO images (id,entry_id,mime,data,name,w,h,size,created) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)")
        .bind(id, entry, mime, data, str(body.name, 120), Number(body.w) || null, Number(body.h) || null, size, now()).run();
      return json({ ok: true, id, size });
    }
    if (method === "PATCH" && r[1]) {
      if (!await db.prepare("SELECT 1 FROM images WHERE id=?1").bind(r[1]).first()) return err(404, "Nicht gefunden.");
      const out = { ok: true };
      if ("credit" in body) {
        const c = cleanCredit(body.credit);
        await db.prepare("UPDATE images SET credit=?1 WHERE id=?2").bind(c ? JSON.stringify(c) : null, r[1]).run();
        out.credit = c;
      }
      if ("map" in body) {
        await db.prepare("UPDATE images SET is_map=?1 WHERE id=?2").bind(body.map ? 1 : 0, r[1]).run();
        out.map = !!body.map;
      }
      return json(out);
    }
    if (method === "DELETE" && r[1]) {
      await db.batch([
        db.prepare("UPDATE entries SET cover = NULL WHERE cover = ?1").bind(r[1]),
        db.prepare("DELETE FROM images WHERE id = ?1").bind(r[1])
      ]);
      return json({ ok: true });
    }
  }

  // Kapitel (Kampagnenfortschritt)
  if (r[0] === "chapters") {
    if ((method === "POST" && !r[1]) || (method === "PUT" && r[1] && !r[2])) {
      const id = r[1] || ("k" + now().toString(36) + Math.random().toString(36).slice(2, 5));
      if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) return err(400, "Ungültige ID.");
      const title = str(body.title, LIMIT.title).trim() || "Neues Kapitel";
      await db.prepare(`INSERT INTO chapters (id,title,description,sort,unlocked) VALUES (?1,?2,?3,?4,0)
        ON CONFLICT(id) DO UPDATE SET title=excluded.title, description=excluded.description, sort=excluded.sort`)
        .bind(id, title, str(body.description, LIMIT.note), Number(body.sort) || 0).run();
      return json({ ok: true, id });
    }
    if (method === "POST" && r[1] && r[2] === "unlock") {
      const on = body.unlocked ? 1 : 0;
      await db.prepare("UPDATE chapters SET unlocked=?1, unlocked_at=?2 WHERE id=?3").bind(on, on ? now() : null, r[1]).run();
      return json({ ok: true });
    }
    if (method === "DELETE" && r[1]) {
      await db.batch([
        db.prepare("UPDATE entries SET chapter_id=NULL, vis=CASE WHEN vis='chapter' THEN 'dm' ELSE vis END WHERE chapter_id=?1").bind(r[1]),
        db.prepare("DELETE FROM chapters WHERE id=?1").bind(r[1])
      ]);
      return json({ ok: true });
    }
  }

  // Spielende
  if (r[0] === "users" && r[1]) {
    const target = decodeURIComponent(r[1]).toLowerCase();
    if (dmEmails(env).includes(target)) return err(400, "Das Konto der Spielleitung lässt sich hier nicht ändern.");
    if (method === "GET") {
      const [u, c, n, g] = await db.batch([
        db.prepare("SELECT email,name,faction,status,created,last_seen FROM users WHERE email=?1").bind(target),
        db.prepare("SELECT data,notes,updated FROM chars WHERE email=?1").bind(target),
        db.prepare("SELECT text,updated FROM dmnotes WHERE email=?1").bind(target),
        db.prepare("SELECT e.id,e.title,e.cat FROM entry_players p JOIN entries e ON e.id=p.entry_id WHERE p.email=?1 AND e.id <> 'feature-charakter' ORDER BY e.title").bind(target)
      ]);
      if (!u.results[0]) return err(404, "Nicht gefunden.");
      const ch = c.results[0];
      return json({ user: u.results[0], char: ch ? { data: JSON.parse(ch.data || "{}"), notes: ch.notes, updated: ch.updated } : null,
        dmnote: n.results[0] || { text: "" }, grants: g.results, my: await loadPdata(db, target) });
    }
    if (method === "PATCH") {
      const status = ["pending", "active", "blocked"].includes(body.status) ? body.status : null;
      if (status) await db.prepare("UPDATE users SET status=?1 WHERE email=?2").bind(status, target).run();
      if (status === "blocked") await db.prepare("DELETE FROM sessions WHERE email=?1").bind(target).run();
      if (typeof body.name === "string" && body.name.trim()) await db.prepare("UPDATE users SET name=?1 WHERE email=?2").bind(str(body.name, LIMIT.name).trim(), target).run();
      if (["horde", "alli", "offen"].includes(body.faction)) await db.prepare("UPDATE users SET faction=?1 WHERE email=?2").bind(body.faction, target).run();
      return json({ ok: true });
    }
    if (method === "POST" && r[2] === "password") {
      if (!await db.prepare("SELECT 1 FROM users WHERE email=?1").bind(target).first()) return err(404, "Nicht gefunden.");
      const pw = tempPassword();
      await db.batch([
        db.prepare("UPDATE users SET pw_hash=?1 WHERE email=?2").bind(await hashPassword(pw), target),
        db.prepare("DELETE FROM sessions WHERE email=?1").bind(target),
        db.prepare("DELETE FROM login_fail WHERE key=?1").bind("e:" + target)
      ]);
      return json({ ok: true, password: pw });
    }
    if (method === "PUT" && r[2] === "note") {
      await db.prepare(`INSERT INTO dmnotes (email,text,updated) VALUES (?1,?2,?3)
        ON CONFLICT(email) DO UPDATE SET text=excluded.text, updated=excluded.updated`).bind(target, str(body.text, LIMIT.note), now()).run();
      return json({ ok: true });
    }
    if (method === "DELETE") {
      await db.batch([
        db.prepare("DELETE FROM users WHERE email=?1").bind(target),
        db.prepare("DELETE FROM chars WHERE email=?1").bind(target),
        db.prepare("DELETE FROM dmnotes WHERE email=?1").bind(target),
        db.prepare("DELETE FROM pdata WHERE email=?1").bind(target),
        db.prepare("DELETE FROM pnotes WHERE email=?1").bind(target),
        db.prepare("DELETE FROM entry_players WHERE email=?1").bind(target),
        db.prepare("DELETE FROM sessions WHERE email=?1").bind(target)
      ]);
      return json({ ok: true });
    }
  }

  // Sicherung: alles als JSON
  if (r[0] === "export" && method === "GET") {
    const tables = ["users", "chapters", "entries", "entry_players", "chars", "dmnotes", "pdata", "map_spots"];
    const res = await db.batch([...tables.map(t => db.prepare(t === "users" ? "SELECT email,name,faction,status,created,last_seen FROM users" : `SELECT * FROM ${t}`)),
      db.prepare(url.searchParams.get("images") === "1" ? "SELECT * FROM images" : "SELECT id,entry_id,mime,name,w,h,size,created FROM images"),
      db.prepare(url.searchParams.get("images") === "1" ? "SELECT * FROM pnotes" : "SELECT id,email,entry_id,text,mime,w,h,created,updated FROM pnotes")]);
    return json({ ...Object.fromEntries(tables.map((t, i) => [t, res[i].results])), images: res[tables.length].results, pnotes: res[tables.length + 1].results });
  }

  return err(404, "Unbekannte Adresse.");
}
