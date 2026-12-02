/* Web-App: Service Worker anmelden, „App installieren“ anbieten (Android/Chrome) und auf neue Versionen hinweisen. */
"use strict";
const PWA = { prompt: null, waiting: null, standalone: matchMedia("(display-mode: standalone)").matches || navigator.standalone === true };
(function () {
  if (!("serviceWorker" in navigator)) return;
  const showUpdate = w => { PWA.waiting = w; const b = document.getElementById("updbar"); if (b) b.hidden = false; };
  window.addEventListener("load", async () => {
    let reg; try { reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" }); } catch (e) { return; }
    if (reg.waiting && navigator.serviceWorker.controller) showUpdate(reg.waiting);
    reg.addEventListener("updatefound", () => { const w = reg.installing; if (!w) return;
      w.addEventListener("statechange", () => { if (w.state === "installed") { if (navigator.serviceWorker.controller) showUpdate(w); } }); });
    // Regelmäßig und beim Zurückkehren in die App nach Updates sehen
    setInterval(() => reg.update().catch(() => {}), 15 * 60 * 1000);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") reg.update().catch(() => {}); });
  });
  let reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (reloading) return; reloading = true; location.reload(); });
})();
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); PWA.prompt = e; document.dispatchEvent(new Event("pwa-installable")); });
window.addEventListener("appinstalled", () => { PWA.prompt = null; PWA.standalone = true; document.dispatchEvent(new Event("pwa-installable")); });
PWA.install = async () => { if (!PWA.prompt) return false; PWA.prompt.prompt(); const r = await PWA.prompt.userChoice; PWA.prompt = null; document.dispatchEvent(new Event("pwa-installable")); return r.outcome === "accepted"; };
PWA.update = () => { if (PWA.waiting) PWA.waiting.postMessage("skipWaiting"); else location.reload(); };
