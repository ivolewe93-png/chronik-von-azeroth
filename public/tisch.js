/* Tisch-Chronik: kompakte Übersicht für die Spielrunde.
   Wird in index.html nach app.js geladen und nutzt deren Hilfen (S, esc, md, toast).
   Einstieg: Knopf unten rechts (sobald angemeldet) oder direkt über #tisch. */
(function () {
  "use strict";
  if (window.TW) return;
  window.TW = true;

  const TIERS = [[50, "Ehrfürchtig"], [25, "Respektvoll"], [10, "Wohlwollend"], [3, "Freundlich"], [0, "Neutral"]];
  const TABS = [["ruf", "Fraktionsruf"], ["geschichte", "Geschichte"], ["npcs", "NPCs"], ["orte", "Orte"], ["fraktionen", "Fraktionen"]];
  const CATS_OF = { geschichte: ["kampagne", "lore"], npcs: ["npc"], orte: ["ort"], fraktionen: ["fraktion"] };
  const FAC = { alli: "Allianz", horde: "Horde", neutral: "Neutral" };

  const st = { open: false, tab: "ruf", q: "", ruf: [], canEdit: false, entries: [], loaded: false };

  const $ = (s, el) => (el || document).querySelector(s);
  const esc = window.esc || (s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])));
  const md = window.md || esc;
  const toast = window.toast || function (m) { console.log(m); };

  async function getJSON(url, opts) {
    const res = await fetch(url, Object.assign({ credentials: "same-origin" }, opts));
    let data = {}; try { data = await res.json(); } catch (e) {}
    if (!res.ok) throw Object.assign(new Error(data.error || ("Fehler " + res.status)), { status: res.status });
    return data;
  }

  /* ---------- Daten laden ---------- */
  async function loadRuf() {
    const d = await getJSON("/tisch/ruf");
    st.ruf = Array.isArray(d.list) ? d.list : [];
    st.canEdit = !!d.canEdit;
  }
  async function loadEntries() {
    const d = await getJSON("/api/entries");
    st.entries = (d.entries || []).filter(e => e.vis === "all");
  }
  async function saveRuf() {
    const d = await getJSON("/tisch/ruf", {
      method: "PUT", headers: { "content-type": "application/json" },
      body: JSON.stringify({ list: st.ruf })
    });
    st.ruf = d.list || st.ruf;
  }

  /* ---------- Ansicht ---------- */
  function tier(v) {
    v = Number(v) || 0;
    if (v < 0) return { name: "Feindselig", next: [0, "Neutral"], pct: Math.min(100, Math.round((100 + v) / 100 * 100)) };
    for (let i = 0; i < TIERS.length; i++) {
      const [t, name] = TIERS[i];
      if (v >= t) {
        const next = TIERS[i - 1] || null;
        const pct = next ? Math.min(100, Math.round((v - t) / (next[0] - t) * 100)) : 100;
        return { name, next, pct };
      }
    }
    return { name: "Feindselig", next: [0, "Neutral"], pct: 0 };
  }

  function rufCard(f, i) {
    const t = tier(f.value);
    const fac = FAC[f.faction] ? `<span class="tw-pill ${esc(f.faction)}">${FAC[f.faction]}</span>` : "";
    const dm = st.canEdit ? `<span class="tw-btns">
      <button class="tw-mini" data-a="d5" data-i="${i}" title="−5">−5</button>
      <button class="tw-mini" data-a="d1" data-i="${i}" title="−1">−1</button>
      <button class="tw-mini" data-a="i1" data-i="${i}" title="+1">+1</button>
      <button class="tw-mini" data-a="i5" data-i="${i}" title="+5">+5</button>
      <button class="tw-mini" data-a="note" data-i="${i}" title="Notiz">✎</button>
      <button class="tw-mini" data-a="del" data-i="${i}" title="Entfernen">✕</button></span>` : "";
    return `<div class="tw-card">
      <div class="tw-row"><b>${esc(f.name)}</b> ${fac} ${dm}<span class="tw-val">${Number(f.value) || 0}</span></div>
      <div class="tw-tier">${esc(t.name)}${t.next ? ` · noch ${t.next[0] - (Number(f.value) || 0)} bis ${esc(t.next[1])}` : ""}</div>
      <div class="tw-bar"><i style="width:${t.pct}%"></i></div>
      ${f.note ? `<div class="tw-note">${esc(f.note)}</div>` : ""}
    </div>`;
  }

  function entryCards(cats) {
    const q = st.q.toLowerCase();
    const list = st.entries.filter(e => cats.includes(e.cat) && (!q || String(e.title || "").toLowerCase().includes(q)));
    if (!list.length) return `<div class="tw-empty">Noch keine Einträge.</div>`;
    return list.map(e => `<div class="tw-card">
      <div class="tw-row"><b>${esc(e.title)}</b></div>
      <div class="tw-body md">${e.body ? md(e.body) : ""}</div>
    </div>`).join("");
  }

  function addBar() {
    if (!st.canEdit || st.tab !== "ruf") return "";
    return `<div class="tw-add"><button class="tw-addbtn" id="tw-add">+ Fraktion/Einheit hinzufügen</button></div>`;
  }

  function render() {
    const ov = $("#tw-ov"); if (!ov) return;
    $("#tw-tabs", ov).innerHTML = TABS.map(([k, label]) =>
      `<button class="tw-tab${st.tab === k ? " on" : ""}" data-tab="${k}">${label}</button>`).join("");
    $("#tw-q", ov).value = st.q;
    $("#tw-q", ov).style.display = st.tab === "ruf" ? "none" : "";
    let html = "";
    if (st.tab === "ruf") html = st.ruf.map(rufCard).join("") || `<div class="tw-empty">Noch keine Ruf-Einträge.</div>`;
    else html = entryCards(CATS_OF[st.tab] || []);
    $("#tw-body", ov).innerHTML = html + addBar();
    const add = $("#tw-add", ov);
    if (add) add.addEventListener("click", onAdd);
  }

  function refresh() { return (st.tab === "ruf" ? loadRuf().catch(() => {}) : loadEntries().catch(() => {})).then(render); }

  /* ---------- DM-Bearbeitung ---------- */
  async function onRufAction(a, i) {
    const f = st.ruf[i]; if (!f) return;
    if (a === "d5" || a === "d1" || a === "i1" || a === "i5") {
      const d = { d5: -5, d1: -1, i1: 1, i5: 5 }[a];
      f.value = Math.max(-100, Math.min(100, (Number(f.value) || 0) + d));
    } else if (a === "note") {
      const n = prompt("Notiz für " + f.name + ":", f.note || "");
      if (n === null) return;
      f.note = n.slice(0, 200);
    } else if (a === "del") {
      if (!confirm(f.name + " entfernen?")) return;
      st.ruf.splice(i, 1);
    }
    try { await saveRuf(); render(); } catch (e) { toast(e.message); }
  }

  async function onAdd() {
    const name = prompt("Name der Fraktion / Einheit:"); if (!name) return;
    const fac = prompt("Fraktion: alli, horde, neutral oder leer:", "neutral");
    const val = prompt("Startwert (z. B. 0):", "0");
    const faction = ["alli", "horde", "neutral", ""].includes(fac) ? fac : "";
    st.ruf.push({ name: name.slice(0, 60), faction, value: Math.max(-100, Math.min(100, Math.round(Number(val) || 0))), note: "" });
    try { await saveRuf(); render(); } catch (e) { toast(e.message); }
  }

  /* ---------- Öffnen / Schließen ---------- */
  function openTisch() {
    if (st.open) return;
    st.open = true;
    if (!$("#tw-ov")) buildUI();
    const ov = $("#tw-ov");
    ov.hidden = false;
    document.body.classList.add("tw");
    ov.classList.toggle("tw-flip", localStorage.getItem("tw-flip") === "1");
    refresh();
  }
  function closeTisch() {
    st.open = false;
    const ov = $("#tw-ov"); if (ov) ov.hidden = true;
    document.body.classList.remove("tw");
    if ((location.hash || "") === "#tisch") {
      st.suppress = true;
      location.hash = "#/";
      setTimeout(() => { st.suppress = false; }, 50);
    }
  }

  function buildUI() {
    const style = document.createElement("style");
    style.id = "tw-style";
    style.textContent = `
body.tw > header, body.tw > main, body.tw > footer, body.tw > #updbar { display: none; }
#tw-open { position: fixed; right: 16px; bottom: 16px; z-index: 90; border: 1px solid #d9b45c88; border-radius: 999px;
  background: #2a2438ee; color: #f6ecd2; font: 500 14px/1 Alegreya Sans, sans-serif; padding: 10px 16px; cursor: pointer; }
#tw-open:hover { background: #3a3350; }
#tw-ov { position: fixed; inset: 0; z-index: 80; background: #14172b; color: #e9e2d0; overflow: auto; padding: 12px 14px 40px; }
#tw-ov.tw-flip { transform: rotate(180deg); }
#tw-ov[hidden] { display: none; }
.tw-head { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; max-width: 900px; margin: 0 auto 10px; }
.tw-head b { font-family: Cinzel, serif; color: #d9b45c; }
.tw-spacer { flex: 1; }
#tw-q { background: #23274122; border: 1px solid #d9b45c44; border-radius: 6px; color: inherit; padding: 6px 10px; min-width: 140px; }
.tw-btn { background: #2a2438; color: #f6ecd2; border: 1px solid #d9b45c55; border-radius: 6px; padding: 6px 12px; cursor: pointer; }
.tw-btn:hover { background: #3a3350; }
.tw-tabs { display: flex; gap: 6px; flex-wrap: wrap; max-width: 900px; margin: 0 auto 12px; }
.tw-tab { border: 1px solid transparent; background: none; color: #b9b19a; padding: 6px 12px; border-radius: 999px; cursor: pointer; font: 500 14px Alegreya Sans, sans-serif; }
.tw-tab.on { color: #d9b45c; border-color: #d9b45c66; background: #23274155; }
#tw-body { max-width: 900px; margin: 0 auto; display: grid; gap: 10px; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); align-items: start; }
.tw-card { background: #1d2140; border: 1px solid #d9b45c33; border-radius: 10px; padding: 10px 12px; }
.tw-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.tw-val { margin-left: auto; font-size: 18px; color: #d9b45c; font-weight: 700; }
.tw-tier { font-size: 13px; color: #b9b19a; margin: 4px 0 6px; }
.tw-bar { height: 6px; background: #14172b; border-radius: 99px; overflow: hidden; }
.tw-bar i { display: block; height: 100%; background: linear-gradient(90deg, #7a8b3d, #d9b45c); }
.tw-note { font-size: 13px; color: #cfc7b0; margin-top: 6px; }
.tw-pill { font-size: 12px; border: 1px solid currentColor; border-radius: 999px; padding: 0 8px; }
.tw-pill.alli { color: #7fa9d9; } .tw-pill.horde { color: #d97f7f; } .tw-pill.neutral { color: #b9b19a; }
.tw-btns { display: inline-flex; gap: 4px; }
.tw-mini { background: #2a2438; color: #f6ecd2; border: 1px solid #d9b45c33; border-radius: 5px; cursor: pointer; padding: 2px 7px; font-size: 12px; }
.tw-mini:hover { background: #3a3350; }
.tw-body { font-size: 14px; margin-top: 6px; max-height: 320px; overflow: auto; }
.tw-body img { max-width: 100%; }
.tw-empty { grid-column: 1 / -1; text-align: center; color: #b9b19a; padding: 30px 0; }
.tw-add { grid-column: 1 / -1; }
.tw-addbtn { width: 100%; background: none; color: #d9b45c; border: 1px dashed #d9b45c55; border-radius: 8px; padding: 8px; cursor: pointer; }
@media print { #tw-open { display: none; } }
`;
    document.head.appendChild(style);

    const btn = document.createElement("button");
    btn.id = "tw-open"; btn.type = "button"; btn.hidden = true; btn.textContent = "Tisch-Chronik";
    btn.addEventListener("click", () => { location.hash = "tisch"; openTisch(); });
    document.body.appendChild(btn);

    const ov = document.createElement("div");
    ov.id = "tw-ov"; ov.hidden = true;
    ov.innerHTML = `
      <div class="tw-head">
        <b>Tisch-Chronik</b><span class="tw-spacer"></span>
        <input id="tw-q" placeholder="Suchen …" aria-label="Suchen">
        <button class="tw-btn" id="tw-flip" type="button">Drehen</button>
        <button class="tw-btn" id="tw-close" type="button">Schließen</button>
      </div>
      <div class="tw-tabs" id="tw-tabs" role="tablist"></div>
      <div id="tw-body"></div>`;
    document.body.appendChild(ov);

    $("#tw-close", ov).addEventListener("click", closeTisch);
    $("#tw-flip", ov).addEventListener("click", () => {
      const on = ov.classList.toggle("tw-flip");
      localStorage.setItem("tw-flip", on ? "1" : "0");
    });
    ov.addEventListener("click", e => {
      const t = e.target.closest ? e.target.closest("[data-tab], [data-a]") : null;
      if (!t) return;
      if (t.dataset.tab) { st.tab = t.dataset.tab; st.q = ""; refresh(); return; }
      if (t.dataset.a) onRufAction(t.dataset.a, Number(t.dataset.i));
    });
    $("#tw-q", ov).addEventListener("input", e => { st.q = e.target.value; render(); });
    ov.addEventListener("keydown", e => { if (e.key === "Escape") closeTisch(); });
  }

  /* ---------- Start ---------- */
  window.addEventListener("hashchange", () => {
    if (st.suppress) return;
    if ((location.hash || "") === "#tisch") openTisch();
  });
  if ((location.hash || "") === "#tisch") setTimeout(openTisch, 200);
  // Einstiegs-Knopf zeigen, sobald jemand angemeldet ist (S kommt aus app.js).
  setInterval(() => {
    const b = $("#tw-open");
    if (b) b.hidden = !(window.S && S.me);
  }, 1500);
})();
