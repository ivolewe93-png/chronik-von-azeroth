// Tests der Server-API mit nachgebildeter D1-Datenbank (node:sqlite) und echten RS256-Tokens.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { generateKeyPairSync, createSign } from "node:crypto";
import { handle, _resetSchemaFlag } from "../src/api.js";
import { verifyAccessJwt } from "../src/auth.js";

/* --- D1-Nachbau --- */
function makeD1() {
  const sql = new DatabaseSync(":memory:");
  const stmt = (q, params = []) => ({
    bind: (...p) => stmt(q, p),
    all: async () => ({ results: sql.prepare(q).all(...params) }),
    first: async () => sql.prepare(q).get(...params) ?? null,
    run: async () => { sql.prepare(q).run(...params); return { success: true }; },
    _exec: () => /^\s*(select|with)/i.test(q) ? { results: sql.prepare(q).all(...params) } : (sql.prepare(q).run(...params), { results: [] })
  });
  return {
    prepare: q => stmt(q),
    batch: async list => { sql.exec("BEGIN"); try { const r = list.map(s => s._exec()); sql.exec("COMMIT"); return r; } catch (e) { sql.exec("ROLLBACK"); throw e; } }
  };
}

const ENV = () => ({ DB: makeD1(), DM_EMAIL: "dm@example.com" });
const asUser = email => ({ verify: async () => email });
function req(method, path, body, headers = {}) {
  return new Request("https://wiki.example.com/api/" + path, {
    method, headers: { ...(body !== undefined ? { "content-type": "application/json" } : {}), ...headers },
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
}
async function call(env, who, method, path, body, headers) {
  const res = await handle(req(method, path, body, headers), env, asUser(who));
  return { status: res.status, data: await res.json() };
}

test("Registrierung, Freigabe und Sichtbarkeit", async () => {
  _resetSchemaFlag();
  const env = ENV();
  const DM = "dm@example.com", A = "anna@example.com", B = "ben@example.com";

  // DM bekommt automatisch ein aktives Konto
  let r = await call(env, DM, "GET", "me");
  assert.equal(r.data.isDM, true); assert.equal(r.data.user.status, "active");

  // Spielende registrieren sich und warten auf Freigabe
  r = await call(env, A, "GET", "me"); assert.equal(r.data.user, null);
  r = await call(env, A, "POST", "register", { name: "Anna", faction: "horde" });
  assert.equal(r.data.user.status, "pending");
  await call(env, B, "POST", "register", { name: "Ben", faction: "alli" });
  r = await call(env, A, "GET", "entries"); assert.equal(r.status, 403);
  // Charakterbogen ist ein freischaltbarer Inhalt: erst gesperrt, nach Freigabe auch vor der Kontofreigabe nutzbar
  r = await call(env, A, "PUT", "char", { data: { race: "orc" } }); assert.equal(r.status, 403);
  r = await call(env, A, "GET", "me"); assert.equal(r.data.features.charCreator, false);
  assert.equal((await call(env, "dm@example.com", "DELETE", "dm/entries/feature-charakter")).status, 400);
  await call(env, "dm@example.com", "PATCH", "dm/entries/feature-charakter", { vis: "all" });
  r = await call(env, A, "PUT", "char", { data: { race: "orc", cls: "schamane", level: 1 } }); assert.equal(r.status, 200);
  await call(env, "dm@example.com", "PATCH", "dm/entries/feature-charakter", { vis: "dm" });
  r = await call(env, A, "GET", "char"); assert.equal(r.data.char.data.cls, "schamane");

  // Spielende kommen nicht in den DM-Bereich
  r = await call(env, A, "GET", "dm/overview"); assert.equal(r.status, 403);

  // DM gibt frei
  r = await call(env, DM, "PATCH", "dm/users/" + encodeURIComponent(A), { status: "active" }); assert.equal(r.status, 200);
  await call(env, DM, "PATCH", "dm/users/" + encodeURIComponent(B), { status: "active" });
  r = await call(env, A, "GET", "entries"); assert.equal(r.status, 200); assert.equal(r.data.entries.length, 0);
  r = await call(env, A, "GET", "dm/overview"); assert.equal(r.status, 403);

  // Kapitel und Einträge anlegen
  r = await call(env, DM, "POST", "dm/chapters", { title: "Kapitel 1: Ankunft", sort: 1 });
  const k1 = r.data.id;
  const mk = async (title, extra) => (await call(env, DM, "POST", "dm/entries", { title, cat: "npc", body: "Text " + title, dm_note: "GEHEIM " + title, ...extra })).data.id;
  const eDm = await mk("Nur DM", { vis: "dm" });
  const eAll = await mk("Für alle", { vis: "all" });
  const eCh = await mk("Mit Kapitel 1", { vis: "chapter", chapter_id: k1 });
  const eA = await mk("Nur für Anna", { vis: "players", players: [A] });
  const eDmPlusB = await mk("DM, aber Ben vorab", { vis: "dm", players: [B] });

  const titles = async who => (await call(env, who, "GET", "entries")).data.entries.map(e => e.title).sort();
  assert.deepEqual(await titles(A), ["Für alle", "Nur für Anna"]);
  assert.deepEqual(await titles(B), ["DM, aber Ben vorab", "Für alle"]);

  // DM-Notizen erreichen Spielende nie
  r = await call(env, A, "GET", "entries");
  assert.ok(!JSON.stringify(r.data).includes("GEHEIM"));
  assert.ok(!JSON.stringify(r.data).includes("vis"));

  // Einzelabruf eines verborgenen Eintrags scheitert
  r = await call(env, A, "GET", "entries/" + eDm); assert.equal(r.status, 404);
  r = await call(env, A, "GET", "entries/" + eA); assert.equal(r.status, 200);
  r = await call(env, B, "GET", "entries/" + eA); assert.equal(r.status, 404);

  // Kapitel freischalten
  await call(env, DM, "POST", "dm/chapters/" + k1 + "/unlock", { unlocked: true });
  assert.deepEqual(await titles(A), ["Für alle", "Mit Kapitel 1", "Nur für Anna"]);
  await call(env, DM, "POST", "dm/chapters/" + k1 + "/unlock", { unlocked: false });
  assert.deepEqual(await titles(A), ["Für alle", "Nur für Anna"]);

  // Schnelles Umschalten
  await call(env, DM, "PATCH", "dm/entries/" + eDm, { vis: "all" });
  assert.ok((await titles(B)).includes("Nur DM"));

  // Vorschau als Spieler
  r = await call(env, DM, "GET", "entries?as=" + encodeURIComponent(A));
  assert.ok(r.data.entries.some(e => e.title === "Nur für Anna"));

  // Kapitel löschen: Einträge fallen auf "nur DM" zurück
  await call(env, DM, "DELETE", "dm/chapters/" + k1);
  r = await call(env, DM, "GET", "dm/entries/" + eCh);
  assert.equal(r.data.entry.vis, "dm"); assert.equal(r.data.entry.chapter_id, null);

  // Sperren
  await call(env, DM, "PATCH", "dm/users/" + encodeURIComponent(B), { status: "blocked" });
  r = await call(env, B, "GET", "entries"); assert.equal(r.status, 403);
  r = await call(env, B, "PUT", "char", { data: {} }); assert.equal(r.status, 403);
});

test("Charakterbereich und DM-Notizen", async () => {
  _resetSchemaFlag();
  const env = ENV(); const DM = "dm@example.com", A = "anna@example.com";
  await call(env, A, "POST", "register", { name: "Anna" });
  await call(env, DM, "PATCH", "dm/users/" + encodeURIComponent(A), { status: "active" });
  await call(env, DM, "PATCH", "dm/entries/feature-charakter", { vis: "all" });
  assert.equal((await call(env, A, "GET", "me")).data.features.charCreator, true);
  let r = await call(env, A, "PUT", "char", { data: { name: "Grommash Jr.", race: "Orc" }, notes: "Mein Ziel" });
  assert.equal(r.status, 200);
  r = await call(env, A, "GET", "char"); assert.equal(r.data.char.data.race, "Orc");
  await call(env, DM, "PUT", "dm/users/" + encodeURIComponent(A) + "/note", { text: "Plant Verrat" });
  r = await call(env, DM, "GET", "dm/users/" + encodeURIComponent(A));
  assert.equal(r.data.dmnote.text, "Plant Verrat"); assert.equal(r.data.char.notes, "Mein Ziel");
  // Spielerin sieht DM-Notiz nirgends
  r = await call(env, A, "GET", "char"); assert.ok(!JSON.stringify(r.data).includes("Verrat"));
  r = await call(env, A, "GET", "dm/users/" + encodeURIComponent(A)); assert.equal(r.status, 403);
  r = await call(env, A, "PUT", "dm/users/" + encodeURIComponent(A) + "/note", { text: "x" }); assert.equal(r.status, 403);
});

test("Schutz gegen fremde Seiten und fehlende Anmeldung", async () => {
  _resetSchemaFlag();
  const env = ENV();
  let r = await call(env, "dm@example.com", "POST", "dm/chapters", { title: "x" }, { origin: "https://boese.example.org" });
  assert.equal(r.status, 403);
  const res = await handle(new Request("https://wiki.example.com/api/dm/chapters", { method: "POST", body: "title=x", headers: { "content-type": "application/x-www-form-urlencoded" } }), env, asUser("dm@example.com"));
  assert.equal(res.status, 415);
  const res2 = await handle(req("GET", "me"), env, { verify: async () => null });
  assert.equal(res2.status, 401);
});

test("Access-Token wird kryptografisch geprüft", async () => {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const jwk = { ...publicKey.export({ format: "jwk" }), kid: "k1", alg: "RS256", use: "sig" };
  const team = "https://meinteam.cloudflareaccess.com";
  globalThis.fetch = async url => { assert.equal(String(url), team + "/cdn-cgi/access/certs"); return new Response(JSON.stringify({ keys: [jwk] })); };
  const b64 = o => Buffer.from(JSON.stringify(o)).toString("base64url");
  const sign = (payload, key = privateKey) => {
    const h = b64({ alg: "RS256", kid: "k1", typ: "JWT" }), p = b64(payload);
    const s = createSign("RSA-SHA256").update(h + "." + p).sign(key).toString("base64url");
    return h + "." + p + "." + s;
  };
  const env = { ACCESS_TEAM_DOMAIN: "meinteam", ACCESS_AUD: "aud123" };
  const t = Math.floor(Date.now() / 1000);
  const good = { iss: team, aud: ["aud123"], email: "Anna@Example.com", exp: t + 600 };
  const r = tok => new Request("https://x/api/me", { headers: { "cf-access-jwt-assertion": tok } });
  assert.equal(await verifyAccessJwt(r(sign(good)), env), "Anna@Example.com");
  assert.equal(await verifyAccessJwt(r(sign({ ...good, aud: ["andere"] })), env), null);
  assert.equal(await verifyAccessJwt(r(sign({ ...good, exp: t - 3600 })), env), null);
  assert.equal(await verifyAccessJwt(r(sign({ ...good, iss: "https://boese.cloudflareaccess.com" })), env), null);
  const other = generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey;
  assert.equal(await verifyAccessJwt(r(sign(good, other)), env), null);
  const forged = sign(good).split("."); forged[1] = b64({ ...good, email: "dm@example.com" });
  assert.equal(await verifyAccessJwt(r(forged.join(".")), env), null);
  // auch per Cookie
  const viaCookie = new Request("https://x/api/me", { headers: { cookie: "foo=1; CF_Authorization=" + sign(good) } });
  assert.equal(await verifyAccessJwt(viaCookie, env), "Anna@Example.com");
});

test("Bilder: Hochladen, Rechte, Titelbild, Löschen", async () => {
  _resetSchemaFlag();
  const env = ENV(); const DM = "dm@example.com", A = "anna@example.com";
  await call(env, A, "POST", "register", { name: "Anna" });
  await call(env, DM, "PATCH", "dm/users/" + encodeURIComponent(A), { status: "active" });
  const png = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex").toString("base64");
  // Eintrag zuerst nur für DM
  await call(env, DM, "PUT", "dm/entries/npc1", { title: "Varok", cat: "npc", vis: "dm", body: "" });
  let r = await call(env, DM, "POST", "dm/images", { entry_id: "npc1", mime: "image/png", data: png, name: "varok.png", w: 10, h: 10 });
  assert.equal(r.status, 200); const img = r.data.id;
  // falsche Typen und zu große Dateien werden abgelehnt
  r = await call(env, DM, "POST", "dm/images", { entry_id: "npc1", mime: "text/html", data: png }); assert.equal(r.status, 400);
  r = await call(env, DM, "POST", "dm/images", { entry_id: "npc1", mime: "image/png", data: "A".repeat(1900004) }); assert.equal(r.status, 413);
  // Spielende kommen nicht an Bildverwaltung
  r = await call(env, A, "POST", "dm/images", { entry_id: "npc1", mime: "image/png", data: png }); assert.equal(r.status, 403);
  // Bild eines verborgenen Eintrags: nicht abrufbar
  let res = await handle(req("GET", "images/" + img), env, asUser(A)); assert.equal(res.status, 404);
  res = await handle(req("GET", "images/" + img), env, asUser(DM)); assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "image/png");
  assert.equal(Buffer.from(await res.arrayBuffer()).toString("hex"), "89504e470d0a1a0a0000000d49484452");
  // Freigeben mit Titelbild
  await call(env, DM, "PUT", "dm/entries/npc1", { title: "Varok", cat: "npc", vis: "all", body: "![Varok](bild:" + img + ")", cover: img });
  r = await call(env, A, "GET", "entries/npc1"); assert.equal(r.data.entry.cover, img);
  res = await handle(req("GET", "images/" + img), env, asUser(A)); assert.equal(res.status, 200);
  // fremdes Bild als Titelbild wird verworfen
  await call(env, DM, "PUT", "dm/entries/ort1", { title: "Orgrimmar", cat: "ort", vis: "all", cover: img });
  r = await call(env, A, "GET", "entries/ort1"); assert.equal(r.data.entry.cover, null);
  // Liste für DM
  r = await call(env, DM, "GET", "dm/images?entry=npc1"); assert.equal(r.data.images.length, 1); assert.ok(!("data" in r.data.images[0]));
  // Bild löschen entfernt auch das Titelbild
  await call(env, DM, "DELETE", "dm/images/" + img);
  r = await call(env, A, "GET", "entries/npc1"); assert.equal(r.data.entry.cover, null);
  // Eintrag löschen entfernt seine Bilder
  r = await call(env, DM, "POST", "dm/images", { entry_id: "npc1", mime: "image/png", data: png });
  await call(env, DM, "DELETE", "dm/entries/npc1");
  res = await handle(req("GET", "images/" + r.data.id), env, asUser(DM)); assert.equal(res.status, 404);
});

test("Posteingang: nur DM, übernehmen, aktualisieren, verwerfen", async () => {
  _resetSchemaFlag();
  const env = ENV(); const DM = "dm@example.com", A = "anna@example.com";
  const inbox = [
    { id: "claude-s1", version: 1, cat: "kampagne", title: "Session 1", body: "Text 1", dm_note: "Geheim 1", note: "Vorbereitung" },
    { id: "claude-npc", version: 1, cat: "npc", title: "Garrosh", body: "NPC", dm_note: "" }
  ];
  const c = async (who, m, p, b) => { const res = await handle(req(m, p, b), env, { verify: async () => who, inbox }); return { status: res.status, data: await res.json() }; };
  await c(A, "POST", "register", { name: "Anna" });
  await c(DM, "PATCH", "dm/users/" + encodeURIComponent(A), { status: "active" });
  let r = await c(A, "GET", "dm/inbox"); assert.equal(r.status, 403);
  r = await c(DM, "GET", "dm/inbox"); assert.deepEqual(r.data.items.map(i => i.state), ["neu", "neu"]);
  // übernehmen: Eintrag nur für DM
  r = await c(DM, "POST", "dm/inbox/claude-s1/import", {}); assert.equal(r.status, 200);
  r = await c(DM, "GET", "dm/entries/claude-s1"); assert.equal(r.data.entry.vis, "dm"); assert.equal(r.data.entry.dm_note, "Geheim 1");
  r = await c(A, "GET", "entries"); assert.equal(r.data.entries.length, 0);
  // DM gibt frei, Claude überarbeitet: Freigabe bleibt erhalten
  await c(DM, "PATCH", "dm/entries/claude-s1", { vis: "all" });
  inbox[0] = { ...inbox[0], version: 2, body: "Text 1, überarbeitet" };
  r = await c(DM, "GET", "dm/inbox"); assert.equal(r.data.items[0].state, "aktualisiert");
  await c(DM, "POST", "dm/inbox/claude-s1/import", {});
  r = await c(A, "GET", "entries/claude-s1"); assert.equal(r.data.entry.body, "Text 1, überarbeitet");
  assert.ok(!JSON.stringify(r.data).includes("Geheim"));
  r = await c(DM, "GET", "dm/inbox"); assert.equal(r.data.items[0].state, "übernommen");
  // verwerfen
  await c(DM, "POST", "dm/inbox/claude-npc/dismiss", {});
  r = await c(DM, "GET", "dm/inbox"); assert.equal(r.data.items[1].state, "verworfen");
  r = await c(DM, "GET", "dm/entries/claude-npc"); assert.equal(r.status, 404);
  r = await c(DM, "POST", "dm/inbox/gibtsnicht/import", {}); assert.equal(r.status, 404);
});
