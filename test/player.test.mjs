// Tests für Inventar, Verbindungen, Tagebuch, Berufe und Rezepte.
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
async function call(env, who, method, path, body) {
  const res = await handle(new Request(O + "/api/" + path, { method, headers: { origin: O, ...(body !== undefined ? { "content-type": "application/json" } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined }), env, { verify: async () => who });
  return { status: res.status, data: await res.json() };
}
async function setup() {
  _resetSchemaFlag();
  const env = { DB: makeD1(), DM_EMAIL: "dm@example.com" };
  for (const [m, n] of [["anna@example.com", "Anna"], ["ben@example.com", "Ben"]]) {
    await call(env, m, "POST", "register", { name: n, faction: "horde" });
    await call(env, "dm@example.com", "PATCH", "dm/users/" + m, { status: "active" });
  }
  return env;
}

test("Eigene Spielerdaten anlegen, prüfen, löschen", async () => {
  const env = await setup();
  let r = await call(env, "anna@example.com", "PUT", "my/item/i1", { data: { name: "Friedensblume", qty: 3, type: "material", note: "aus Durotar" } });
  assert.equal(r.status, 200);
  r = await call(env, "anna@example.com", "PUT", "my/item/i2", { data: { name: "", qty: 1 } }); assert.equal(r.status, 400);
  r = await call(env, "anna@example.com", "PUT", "my/item/i3", { data: { name: "Trank", qty: -5, type: "<script>" } });
  assert.equal(r.data.data.qty, 0); assert.equal(r.data.data.type, "sonstiges");
  await call(env, "anna@example.com", "PUT", "my/contact/c1", { data: { name: "Thrall", rel: "verbuendet", place: "Orgrimmar" } });
  await call(env, "anna@example.com", "PUT", "my/journal/j1", { data: { title: "Ankunft", text: "Wir kamen an." } });
  r = await call(env, "anna@example.com", "PUT", "my/prof/p1", { data: { name: "Hexerei" } }); assert.equal(r.status, 400);
  await call(env, "anna@example.com", "PUT", "my/prof/p1", { data: { name: "Alchemie", rank: "Geselle" } });
  r = await call(env, "anna@example.com", "PUT", "my/schatz/x1", { data: { name: "x" } }); assert.equal(r.status, 400);
  r = await call(env, "anna@example.com", "GET", "my");
  assert.equal(r.data.item.length, 2); assert.equal(r.data.contact[0].name, "Thrall"); assert.equal(r.data.prof[0].rank, "Geselle"); assert.equal(r.data.journal.length, 1);
  // Fremde Daten: Ben sieht nichts von Anna und kann Annas IDs nicht überschreiben
  r = await call(env, "ben@example.com", "GET", "my"); assert.equal(r.data.item.length, 0);
  r = await call(env, "ben@example.com", "PUT", "my/item/i1", { data: { name: "Geklaut" } }); assert.equal(r.status, 409);
  await call(env, "ben@example.com", "DELETE", "my/item/i1");
  r = await call(env, "anna@example.com", "GET", "my"); assert.equal(r.data.item.find(i => i.id === "i1").name, "Friedensblume");
  // DM sieht die Daten im Spielerprofil
  r = await call(env, "dm@example.com", "GET", "dm/users/anna@example.com"); assert.equal(r.data.my.item.length, 2);
  // Löschen
  await call(env, "anna@example.com", "DELETE", "my/item/i3");
  r = await call(env, "anna@example.com", "GET", "my"); assert.equal(r.data.item.length, 1);
  // Wartende Konten haben keinen Zugriff
  await call(env, "neu@example.com", "POST", "register", { name: "Neu" });
  r = await call(env, "neu@example.com", "PUT", "my/item/n1", { data: { name: "x" } }); assert.equal(r.status, 403);
});

test("Rezepte mit Zutaten als Eintrag", async () => {
  const env = await setup();
  let r = await call(env, "dm@example.com", "PUT", "dm/entries/r1", { cat: "rezept", title: "Heiltrank", body: "Ein einfacher Trank.", vis: "players", players: ["anna@example.com"],
    data: { beruf: "Alchemie", ergebnis: "Kleiner Heiltrank", menge: 2, rang: "Lehrling", zutaten: [{ name: "Friedensblume", qty: 2 }, { name: "Silberblatt", qty: 1 }, { name: "", qty: 3 }] } });
  assert.equal(r.status, 200);
  r = await call(env, "dm@example.com", "GET", "dm/entries/r1"); assert.equal(r.data.entry.data.zutaten.length, 2); assert.equal(r.data.entry.data.menge, 2);
  r = await call(env, "anna@example.com", "GET", "entries"); const e = r.data.entries.find(x => x.id === "r1");
  assert.equal(e.recipe.beruf, "Alchemie"); assert.equal(e.recipe.zutaten[0].name, "Friedensblume");
  r = await call(env, "ben@example.com", "GET", "entries"); assert.ok(!r.data.entries.some(x => x.id === "r1"));
});

test("Verknüpfte Einträge nur zu sichtbaren Zielen", async () => {
  const env = await setup();
  await call(env, "dm@example.com", "PUT", "dm/entries/thrall", { cat: "npc", title: "Thrall", body: "x", vis: "all" });
  await call(env, "dm@example.com", "PUT", "dm/entries/geheim", { cat: "ort", title: "Geheimversteck", body: "x", vis: "dm" });
  let r = await call(env, "dm@example.com", "PUT", "dm/entries/org", { cat: "ort", title: "Orgrimmar", body: "x", vis: "all",
    links: [{ id: "thrall", label: "Kriegshäuptling" }, { id: "geheim" }, { id: "org" }, { id: "thrall" }, { id: "../x" }] });
  assert.equal(r.status, 200);
  r = await call(env, "dm@example.com", "GET", "dm/entries/org"); assert.deepEqual(r.data.entry.links.map(l => l.id), ["thrall", "geheim"]);
  r = await call(env, "anna@example.com", "GET", "entries/org");
  assert.deepEqual(r.data.entry.links, [{ id: "thrall", label: "Kriegshäuptling", title: "Thrall", cat: "npc" }]);
  await call(env, "dm@example.com", "PATCH", "dm/entries/geheim", { vis: "all" });
  r = await call(env, "anna@example.com", "GET", "entries/org"); assert.equal(r.data.entry.links.length, 2);
  // Spielleitung sieht auch verborgene Ziele, markiert
  await call(env, "dm@example.com", "PATCH", "dm/entries/geheim", { vis: "dm" });
  r = await call(env, "dm@example.com", "GET", "entries/org"); assert.equal(r.data.entry.links.find(l => l.id === "geheim").hidden, true);
  r = await call(env, "dm@example.com", "GET", "entries/org?as=anna@example.com"); assert.equal(r.data.entry.links.length, 1);
});

test("Im Text erwähnte Einträge werden automatisch verlinkt", async () => {
  const env = await setup();
  await call(env, "dm@example.com", "PUT", "dm/entries/thrall", { cat: "npc", title: "Thrall", body: "x", vis: "all" });
  await call(env, "dm@example.com", "PUT", "dm/entries/org", { cat: "ort", title: "Orgrimmar", body: "x", vis: "all" });
  await call(env, "dm@example.com", "PUT", "dm/entries/sen", { cat: "ort", title: "Sen'jin", body: "x", vis: "dm" });
  await call(env, "dm@example.com", "PUT", "dm/entries/dur", { cat: "ort", title: "Durotar", vis: "all",
    body: "Benannt von Thrall. Hauptstadt ist **Orgrimmar**; das Dorf Sen'jin. Thrallmar ist kein Treffer.", links: [{ id: "org", label: "Hauptstadt" }] });
  let r = await call(env, "anna@example.com", "GET", "entries/dur");
  assert.deepEqual(r.data.entry.links.map(l => [l.id, !!l.auto]), [["org", false], ["thrall", true]]);
  r = await call(env, "dm@example.com", "GET", "entries/dur"); assert.equal(r.data.entry.links.find(l => l.id === "sen").hidden, true);
  await call(env, "dm@example.com", "PUT", "dm/entries/dur", { cat: "ort", title: "Durotar", vis: "all", body: "Thrall", autolinks: false });
  r = await call(env, "anna@example.com", "GET", "entries/dur"); assert.equal(r.data.entry.links.length, 0);
});

test("Quellen am Eintrag und im Quellenverzeichnis", async () => {
  const env = await setup();
  let r = await call(env, "dm@example.com", "PUT", "dm/entries/thrall", { cat: "npc", title: "Thrall", body: "x", vis: "all",
    sources: [{ title: "WoWWiki: Thrall", url: "https://wowwiki.fandom.com/de/wiki/Thrall", license: "CC BY-SA" }, { title: "Böse", url: "javascript:alert(1)" }, { title: "" }] });
  r = await call(env, "dm@example.com", "GET", "dm/entries/thrall"); assert.equal(r.data.entry.sources.length, 2); assert.equal(r.data.entry.sources[1].url, "");
  // Spoilerschutz: Spielende sehen keine Textquellen, die Spielleitung schon
  r = await call(env, "anna@example.com", "GET", "entries/thrall"); assert.equal(r.data.entry.sources, undefined);
  r = await call(env, "anna@example.com", "GET", "entries"); assert.equal(r.data.entries[0].sources, undefined);
  r = await call(env, "anna@example.com", "GET", "credits"); assert.equal(r.data.texts.length, 0);
  r = await call(env, "dm@example.com", "GET", "entries/thrall"); assert.equal(r.data.entry.sources[0].license, "CC BY-SA");
  r = await call(env, "dm@example.com", "GET", "credits"); assert.equal(r.data.texts[0].entry, "Thrall");
  r = await call(env, "dm@example.com", "GET", "entries/thrall?as=anna@example.com"); assert.equal(r.data.entry.sources, undefined);
});

test("Spieltisch: Monster und Initiative nur für die Spielleitung", async () => {
  const env = await setup();
  let r = await call(env, "anna@example.com", "GET", "dm/monsters"); assert.equal(r.status, 403);
  r = await call(env, "dm@example.com", "PUT", "dm/monsters", { monsters: [{ name: "Kobold", ab: { dex: 14, str: 99 }, hpAvg: 7 }, { name: "" }] });
  assert.equal(r.data.monsters.length, 1); assert.equal(r.data.monsters[0].ab.str, 30); assert.equal(r.data.monsters[0].ab.dex, 14);
  r = await call(env, "dm@example.com", "PUT", "dm/tracker", { tracker: { round: 2, turn: 1, rows: [{ name: "Kobold 1", kind: "monster", init: 12, hp: 7, max: 7 }, { name: "Thrall", kind: "pc", init: 18 }] } });
  assert.equal(r.data.tracker.rows.length, 2); assert.equal(r.data.tracker.round, 2);
  r = await call(env, "dm@example.com", "GET", "dm/tracker"); assert.equal(r.data.tracker.rows[1].name, "Thrall");
  r = await call(env, "anna@example.com", "PUT", "dm/tracker", { tracker: {} }); assert.equal(r.status, 403);
});

test("Sessions: anlegen, starten, nur eine läuft, Gruppe", async () => {
  const env = await setup();
  let r = await call(env, "anna@example.com", "GET", "dm/sessions"); assert.equal(r.status, 403);
  r = await call(env, "dm@example.com", "PUT", "dm/sessions/s1", { session: { title: "Session 1", status: "laeuft", events: [{ id: "e1", kind: "encounter", title: "Kobolde", monsters: [{ id: "kob", count: 3 }], entries: ["x", "<bad>"] }, { title: "" }], active: "e1" } });
  assert.equal(r.status, 200); assert.equal(r.data.session.events.length, 1); assert.deepEqual(r.data.session.events[0].entries, ["x"]); assert.equal(r.data.session.active, "e1");
  await call(env, "dm@example.com", "PUT", "dm/sessions/s2", { session: { title: "Session 2", status: "laeuft" } });
  r = await call(env, "dm@example.com", "GET", "dm/sessions");
  assert.deepEqual(r.data.sessions.filter(x => x.status === "laeuft").map(x => x.id), ["s2"]);
  r = await call(env, "dm@example.com", "PUT", "dm/party", { party: { "anna@example.com": { cond: ["Vergiftet"], exh: 9, insp: true, pp: 15 }, "kein-mail": {} } });
  assert.equal(r.data.party["anna@example.com"].exh, 6); assert.equal(Object.keys(r.data.party).length, 1);
  r = await call(env, "anna@example.com", "GET", "dm/party"); assert.equal(r.status, 403);
});

test("Charakter-Helfer pro Spielendem freischalten, nicht im Wiki", async () => {
  const env = await setup();
  let r = await call(env, "dm@example.com", "GET", "dm/charfeature"); assert.equal(r.data.mode, "none");
  r = await call(env, "dm@example.com", "PUT", "dm/charfeature", { mode: "some", players: ["Anna@example.com"] }); assert.deepEqual(r.data.players, ["anna@example.com"]);
  assert.equal((await call(env, "anna@example.com", "GET", "me")).data.features.charCreator, true);
  r = await call(env, "anna@example.com", "GET", "entries"); assert.ok(!r.data.entries.some(e => e.id === "feature-charakter"));
  assert.equal((await call(env, "anna@example.com", "GET", "entries/feature-charakter")).status, 404);
  r = await call(env, "dm@example.com", "GET", "dm/overview"); assert.ok(!r.data.entries.some(e => e.id === "feature-charakter"));
  r = await call(env, "dm@example.com", "PUT", "dm/charfeature", { mode: "none" });
  assert.equal((await call(env, "anna@example.com", "GET", "me")).data.features.charCreator, false);
});
