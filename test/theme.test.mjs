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
