// Tests für das selbst gestaltbare Design.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { handle, _resetSchemaFlag } from "../src/api.js";

function makeD1() {
  const sql = new DatabaseSync(":memory:");
  const stmt = (q, params = []) => ({
    bind: (...p) => stmt(q, p),
    all: async () => ({ results: sql.prepare(q).all(...params) }),
    first: async () => sql.prepare(q).get(...params) ?? null,
    run: async () => { sql.prepare(q).run(...params); return { success: true }; },
    _exec: () => /^\s*(select|with)/i.test(q) ? { results: sql.prepare(q).all(...params) } : (sql.prepare(q).run(...params), { results: [] })
  });
  return { prepare: q => stmt(q), batch: async l => { sql.exec("BEGIN"); try { const r = l.map(s => s._exec()); sql.exec("COMMIT"); return r; } catch (e) { sql.exec("ROLLBACK"); throw e; } } };
}
const O = "https://wiki.example.com";
const as = email => ({ verify: async () => email });
async function call(env, who, method, path, body) {
  const res = await handle(new Request(O + "/api/" + path, { method, headers: { origin: O, ...(body !== undefined ? { "content-type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined }), env, as(who));
  const ct = res.headers.get("content-type") || "";
  return { status: res.status, data: ct.includes("json") ? await res.json() : await res.arrayBuffer(), ct, cache: res.headers.get("cache-control") };
}

test("Design speichern, säubern und öffentlich lesen", async () => {
  _resetSchemaFlag();
  const env = { DB: makeD1(), DM_EMAIL: "dm@example.com" };
  let r = await call(env, null, "GET", "theme");
  assert.equal(r.status, 200); assert.equal(r.data.theme, null);
  r = await call(env, "spieler@example.com", "PUT", "dm/theme", { theme: { custom: true } });
  assert.equal(r.status, 403);
  await call(env, "spieler@example.com", "POST", "register", { name: "S" });
  r = await call(env, "spieler@example.com", "PUT", "dm/theme", { theme: { custom: true } });
  assert.equal(r.status, 403);
  r = await call(env, "dm@example.com", "PUT", "dm/theme", { theme: {
    custom: true, colors: { bg: "#112233", ink: "red;}body{display:none", accent: "#ABCDEF" },
    display: "Cinzel Decorative", body: "x');@import url(evil)", size: 99, radius: 6, overlay: 40, title: "<b>Meine</b> Chronik" } });
  assert.equal(r.status, 200);
  r = await call(env, null, "GET", "theme");
  const t = r.data.theme;
  assert.deepEqual(t.colors, { bg: "#112233", accent: "#abcdef" });
  assert.equal(t.display, "Cinzel Decorative"); assert.equal(t.body, undefined);
  assert.equal(t.size, 22); assert.equal(t.title, "bMeine/b Chronik");
  // Hintergrundbild
  const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  r = await call(env, "dm@example.com", "PUT", "dm/theme/img/bg", { mime: "text/html", data: png }); assert.equal(r.status, 400);
  r = await call(env, "dm@example.com", "PUT", "dm/theme/img/evil", { mime: "image/png", data: png }); assert.equal(r.status, 404);
  r = await call(env, "dm@example.com", "PUT", "dm/theme/img/bg", { mime: "image/png", data: png }); assert.equal(r.status, 200);
  r = await call(env, null, "GET", "theme"); assert.ok(r.data.images.bg);
  r = await call(env, null, "GET", "theme/img/bg"); assert.equal(r.status, 200); assert.equal(r.ct, "image/png"); assert.ok(r.data.byteLength > 50);
  // Zurücksetzen
  r = await call(env, "dm@example.com", "DELETE", "dm/theme"); assert.equal(r.status, 200);
  r = await call(env, null, "GET", "theme"); assert.equal(r.data.theme, null); assert.deepEqual(r.data.images, {});
});

test("Bildnachweise für Hintergrund und Eintragsbilder", async () => {
  _resetSchemaFlag();
  const env = { DB: makeD1(), DM_EMAIL: "dm@example.com" };
  const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  await call(env, "dm@example.com", "PUT", "dm/theme/img/bg", { mime: "image/png", data: png });
  let r = await call(env, "dm@example.com", "PUT", "dm/theme/credit/bg", { credit: { type: "unsplash", author: "<script>Max</script>", url: "javascript:alert(1)" } });
  assert.equal(r.status, 200); assert.equal(r.data.credit.author, "scriptMax/script"); assert.equal(r.data.credit.url, undefined);
  r = await call(env, "dm@example.com", "PUT", "dm/theme/credit/bg", { credit: { type: "erfunden" } });
  assert.equal(r.data.credit, null);
  await call(env, "dm@example.com", "PUT", "dm/theme/credit/bg", { credit: { type: "blizzard", title: "Sturmwind", url: "https://worldofwarcraft.blizzard.com/" } });
  r = await call(env, null, "GET", "theme"); assert.equal(r.data.credits.bg.type, "blizzard"); assert.equal(r.data.credits.bg.url, "https://worldofwarcraft.blizzard.com/");
  // Bild löschen entfernt auch den Nachweis
  await call(env, "dm@example.com", "DELETE", "dm/theme/img/bg");
  r = await call(env, null, "GET", "theme"); assert.deepEqual(r.data.credits, {});
  // Eintragsbild mit Nachweis, sichtbar nur mit dem Eintrag
  await call(env, "dm@example.com", "PUT", "dm/entries/e1", { cat: "orte", title: "Orgrimmar", body: "x", vis: "dm" });
  r = await call(env, "dm@example.com", "POST", "dm/images", { entry_id: "e1", mime: "image/png", data: png, name: "o.png" });
  const id = r.data.id;
  r = await call(env, "dm@example.com", "PATCH", "dm/images/" + id, { credit: { type: "screenshot", author: "Ivo" } }); assert.equal(r.status, 200);
  r = await call(env, "dm@example.com", "GET", "dm/images?entry=e1"); assert.equal(r.data.images[0].credit.author, "Ivo");
  await call(env, "anna@example.com", "POST", "register", { name: "Anna" });
  await call(env, "dm@example.com", "PATCH", "dm/users/anna@example.com", { status: "active" });
  r = await call(env, "anna@example.com", "GET", "credits"); assert.equal(r.data.items.length, 0);
  await call(env, "dm@example.com", "PATCH", "dm/entries/e1", { vis: "all" });
  r = await call(env, "anna@example.com", "GET", "credits"); assert.equal(r.data.items.length, 1); assert.equal(r.data.items[0].entry, "Orgrimmar");
  r = await call(env, "anna@example.com", "GET", "entries/e1"); assert.equal(r.data.credits[id].type, "screenshot");
  assert.deepEqual(r.data.maps, []);
  // Als Karte markieren: Spielende bekommen die Karte zum Eintrag
  r = await call(env, "dm@example.com", "PATCH", "dm/images/" + id, { map: true }); assert.equal(r.data.map, true);
  r = await call(env, "dm@example.com", "GET", "dm/images?entry=e1"); assert.equal(r.data.images[0].is_map, true); assert.equal(r.data.images[0].credit.author, "Ivo");
  r = await call(env, "anna@example.com", "GET", "entries/e1"); assert.equal(r.data.maps.length, 1); assert.equal(r.data.maps[0].id, id);
  r = await call(env, "anna@example.com", "PATCH", "dm/images/" + id, { map: false }); assert.equal(r.status, 403);
  // Eintrag wieder verbergen: Karte nicht mehr abrufbar
  await call(env, "dm@example.com", "PATCH", "dm/entries/e1", { vis: "dm" });
  r = await call(env, "anna@example.com", "GET", "images/" + id); assert.equal(r.status, 404);
});

test("Musikliste der Spielleitung", async () => {
  _resetSchemaFlag();
  const env = { DB: makeD1(), DM_EMAIL: "dm@example.com" };
  let r = await call(env, "dm@example.com", "GET", "dm/music"); assert.deepEqual(r.data.tracks, []);
  r = await call(env, "dm@example.com", "PUT", "dm/music", { tracks: [
    { id: "w1", title: "Westfall", group: "Östliche Königreiche", yt: "dQw4w9WgXcQ" },
    { id: "x", title: "Böse", yt: "javascript:alert(1)" },
    { id: "p1", title: "Dungeons", list: "PLabcdefghij123" },
    { title: "", yt: "dQw4w9WgXcQ" } ] });
  assert.equal(r.data.tracks.length, 2); assert.equal(r.data.tracks[1].list, "PLabcdefghij123");
  r = await call(env, null, "GET", "theme"); assert.ok(!JSON.stringify(r.data).includes("Westfall"));
  await call(env, "anna@example.com", "POST", "register", { name: "Anna" });
  r = await call(env, "anna@example.com", "GET", "dm/music"); assert.equal(r.status, 403);
});

test("Eigene Texte speichern und öffentlich lesen", async () => {
  _resetSchemaFlag();
  const env = { DB: makeD1(), DM_EMAIL: "dm@example.com" };
  let r = await call(env, null, "GET", "texts"); assert.deepEqual(r.data.texts, {});
  r = await call(env, "dm@example.com", "PUT", "dm/texts", { texts: { "land.sections.0.1": "Neuer <b>Text</b>", "ui.welcome.sub": "  ", "BÖSE KEY": "x", "ui.x": 5 } });
  assert.deepEqual(r.data.texts, { "land.sections.0.1": "Neuer <b>Text</b>" });
  r = await call(env, null, "GET", "texts"); assert.equal(r.data.texts["land.sections.0.1"], "Neuer <b>Text</b>");
  await call(env, "anna@example.com", "POST", "register", { name: "Anna" });
  r = await call(env, "anna@example.com", "PUT", "dm/texts", { texts: {} }); assert.equal(r.status, 403);
});
