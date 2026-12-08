// Service Worker der Web-App. Wird von functions/sw.js.js ausgeliefert; die Version ist der Git-Commit des Deployments,
// darum erkennt jedes installierte Gerät automatisch, dass es eine neue Version gibt.
export const SHELL = ["/", "/style.css", "/manifest.webmanifest", "/theme.js", "/i18n.js", "/i18n-en.js", "/pwa.js",
  "/data/levels.js", "/data/rules.js", "/data/names.js", "/data/story.js", "/char.js", "/texts.js", "/player.js",
  "/music.js", "/table.js", "/session.js", "/map.js", "/app.js", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/apple-touch-icon.png"];

export function swSource(version) {
  return `"use strict";
const VERSION = ${JSON.stringify(version)};
const CACHE = "chronik-" + VERSION;
const SHELL = ${JSON.stringify(SHELL)};
// Neue Version: Dateien vorab laden, dann warten, bis die Person „Aktualisieren“ tippt
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" }))))); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("chronik-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("message", e => { if (e.data === "skipWaiting") self.skipWaiting(); if (e.data === "version" && e.source) e.source.postMessage({ version: VERSION }); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/") || u.pathname === "/sw.js") return; // Daten immer live
  // Seite selbst: immer die Version dieses Service Workers (index.html aus dem Cache)
  // Antworten nach Weiterleitung (z. B. /index.html → /) darf Chrome für Seitenaufrufe nicht verwenden: sauber neu verpacken.
  const clean = r => (r && r.redirected) ? r.blob().then(b => new Response(b, { status: 200, headers: r.headers })) : r;
  if (e.request.mode === "navigate") { e.respondWith(caches.match("/", { cacheName: CACHE }).then(clean).then(r => r || fetch(e.request)).catch(() => fetch(e.request))); return; }
  e.respondWith(caches.match(e.request, { cacheName: CACHE, ignoreSearch: true }).then(clean).then(r => r || fetch(e.request)).catch(() => fetch(e.request)));
});
`;
}
