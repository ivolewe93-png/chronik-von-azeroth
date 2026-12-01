// Tests der Passwort-Anmeldung mit Sitzungs-Cookie.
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
const ORIGIN = "https://wiki.example.com";
const noAccess = { verify: async () => null };
async function call(env, method, path, body, { cookie, origin = ORIGIN, opts = noAccess } = {}) {
  const headers = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (cookie) headers.cookie = cookie;
  if (origin) headers.origin = origin;
  const res = await handle(new Request(ORIGIN + "/api/" + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined }), env, opts);
  const set = res.headers.get("set-cookie");
  return { status: res.status, data: await res.json(), cookie: set ? set.split(";")[0] : null, rawCookie: set };
}

test("Konto anlegen, Sitzung, abmelden, wieder anmelden", async () => {
  _resetSchemaFlag();
  const env = { DB: makeD1(), DM_EMAIL: "dm@example.com" };
  let r = await call(env, "POST", "auth/signup", { email: "Anna@Example.com", password: "kurz", name: "Anna" });
  assert.equal(r.status, 400);
  r = await call(env, "POST", "auth/signup", { email: "Anna@Example.com", password: "lok-tar-ogar!", name: "Anna", faction: "horde" });
  assert.equal(r.status, 200); assert.equal(r.data.user.status, "pending");
  assert.match(r.rawCookie, /^__Host-chronik=.+; Path=\/; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax$/);
  const c = r.cookie;
  r = await call(env, "GET", "me", undefined, { cookie: c });
  assert.equal(r.data.email, "anna@example.com"); assert.equal(r.data.via, "session"); assert.equal(r.data.hasPassword, true);
  // Charakter speichern geht mit Sitzung
  await env.DB.prepare("UPDATE entries SET vis='all' WHERE id='feature-charakter'").run(); // Charakterbogen freigeben
  r = await call(env, "PUT", "char", { data: { race: "orc" } }, { cookie: c }); assert.equal(r.status, 200);
  // ohne passende Herkunft wird eine ändernde Anfrage abgelehnt
  r = await call(env, "PUT", "char", { data: {} }, { cookie: c, origin: null }); assert.equal(r.status, 403);
  // Doppelt anlegen geht nicht
  r = await call(env, "POST", "auth/signup", { email: "anna@example.com", password: "noch-ein-passwort", name: "X" }); assert.equal(r.status, 409);
  // Abmelden beendet die Sitzung
  r = await call(env, "POST", "auth/logout", {}, { cookie: c }); assert.match(r.rawCookie, /Max-Age=0/);
  r = await call(env, "GET", "me", undefined, { cookie: c }); assert.equal(r.status, 401);
  // Falsches Passwort, dann richtiges
  r = await call(env, "POST", "auth/login", { email: "anna@example.com", password: "falsch-falsch" }); assert.equal(r.status, 401);
  r = await call(env, "POST", "auth/login", { email: "niemand@example.com", password: "falsch-falsch" }); assert.equal(r.status, 401);
  assert.equal(r.data.error, "E-Mail oder Passwort falsch.");
  r = await call(env, "POST", "auth/login", { email: " ANNA@example.com ", password: "lok-tar-ogar!" }); assert.equal(r.status, 200);
  r = await call(env, "GET", "me", undefined, { cookie: r.cookie }); assert.equal(r.data.user.name, "Anna");
  // Anmeldung von fremder Seite abgelehnt
  r = await call(env, "POST", "auth/login", { email: "anna@example.com", password: "lok-tar-ogar!" }, { origin: "https://boese.example" }); assert.equal(r.status, 403);
});

test("Sperre nach Fehlversuchen und geschützte DM-Adresse", async () => {
  _resetSchemaFlag();
  const env = { DB: makeD1(), DM_EMAIL: "dm@example.com" };
  // DM legt sein Konto einmal selbst an, danach ist die Adresse vergeben
  let r = await call(env, "POST", "auth/signup", { email: "dm@example.com", password: "ich-bin-der-dm", name: "Ivo" });
  assert.equal(r.status, 200); assert.equal(r.data.user.status, "active");
  r = await call(env, "GET", "me", undefined, { cookie: r.cookie }); assert.equal(r.data.isDM, true);
  r = await call(env, "POST", "auth/signup", { email: "dm@example.com", password: "uebernahme-versuch", name: "Fake" });
  assert.equal(r.status, 409);
  await call(env, "POST", "auth/signup", { email: "ben@example.com", password: "fuer-die-allianz", name: "Ben" });
  for (let i = 0; i < 10; i++) await call(env, "POST", "auth/login", { email: "ben@example.com", password: "falsch" + i });
  r = await call(env, "POST", "auth/login", { email: "ben@example.com", password: "fuer-die-allianz" });
  assert.equal(r.status, 429);
});

test("DM legt eigenes Passwort fest und erzeugt Ersatzpasswort", async () => {
  _resetSchemaFlag();
  const env = { DB: makeD1(), DM_EMAIL: "dm@example.com" };
  const viaAccess = { verify: async () => "dm@example.com" };
  // DM ist noch über Access angemeldet und setzt ein Passwort ohne altes
  let r = await call(env, "POST", "auth/password", { password: "spielleitung-123" }, { opts: viaAccess });
  assert.equal(r.status, 200);
  r = await call(env, "POST", "auth/login", { email: "dm@example.com", password: "spielleitung-123" });
  assert.equal(r.status, 200);
  const dm = r.cookie;
  r = await call(env, "GET", "me", undefined, { cookie: dm }); assert.equal(r.data.isDM, true);
  // Spielerin legt Konto an und vergisst ihr Passwort
  const s = await call(env, "POST", "auth/signup", { email: "cora@example.com", password: "vergessen-xyz", name: "Cora" });
  r = await call(env, "POST", "dm/users/cora@example.com/password", {}, { cookie: dm });
  assert.equal(r.status, 200); const tmp = r.data.password; assert.match(tmp, /^\w{4}-\w{5}-\w{5}$/);
  // alte Sitzung beendet
  r = await call(env, "GET", "me", undefined, { cookie: s.cookie }); assert.equal(r.status, 401);
  r = await call(env, "POST", "auth/login", { email: "cora@example.com", password: tmp }); assert.equal(r.status, 200);
  const cora = r.cookie;
  // Passwort ändern verlangt das bisherige
  r = await call(env, "POST", "auth/password", { current: "falsch", password: "mein-neues-pw" }, { cookie: cora }); assert.equal(r.status, 401);
  r = await call(env, "POST", "auth/password", { current: tmp, password: "mein-neues-pw" }, { cookie: cora }); assert.equal(r.status, 200);
  r = await call(env, "POST", "auth/login", { email: "cora@example.com", password: "mein-neues-pw" }); assert.equal(r.status, 200);
  // Spielende dürfen kein Ersatzpasswort erzeugen
  r = await call(env, "POST", "dm/users/dm@example.com/password", {}, { cookie: cora }); assert.equal(r.status, 403);
  // Export enthält keine Passwort-Hashes
  r = await call(env, "GET", "dm/export", undefined, { cookie: dm });
  assert.ok(!JSON.stringify(r.data).includes("pbkdf2"));
});
