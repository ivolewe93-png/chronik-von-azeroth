/* Chronik von Azeroth – alle festen Texte der Seite, von der Spielleitung änderbar.
   Jeder Text hat einen Schlüssel und einen Standard. Eigene Fassungen kommen aus /api/texts,
   werden immer als reiner Text behandelt (kein HTML) und überschreiben den Standard. */
"use strict";

const TX = { over: {}, groups: [], defs: {} };
const txEsc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Eigener Text als HTML: Leerzeile = neuer Absatz, Zeilenumbruch = <br>
const txHTML = s => txEsc(s.trim()).split(/\n\s*\n/).map(p => p.replace(/\n/g, "<br>")).join("</p><p>");

function txGroup(title, hint, fields){ TX.groups.push({ title, hint, fields }); fields.forEach(f => TX.defs[f.k] = f); }
const F = (k, label, def, long) => ({ k, label, def, long: !!long });

/* Texte der Oberfläche */
txGroup("Anmeldung", "Die erste Seite für alle, die noch nicht angemeldet sind.", [
  F("ui.auth.kicker", "Kleine Zeile über dem Titel", "Chronik von Azeroth"),
  F("ui.auth.title", "Titel", "Azeroth"),
  F("ui.auth.signup", "Text bei „Konto anlegen“", "Lege dein Konto an, um die Chronik zu betreten. Danach bleibst du 30 Tage angemeldet.", true),
  F("ui.auth.login", "Text bei „Anmelden“", "Willkommen zurück. Melde dich mit deiner E-Mail und deinem Passwort an.", true)
]);
txGroup("Willkommen", "Die Seite nach dem Anlegen des Kontos.", [
  F("ui.welcome.kicker", "Kleine Zeile über dem Titel", "Chronik von Azeroth"),
  F("ui.welcome.title", "Titel", "Azeroth"),
  F("ui.welcome.sub", "Untertitel", "Eine Welt, geformt von Titanen, gezeichnet vom Krieg"),
  F("ui.welcome.button", "Knopf", "Willkommen in Azeroth")
]);
txGroup("Geschichte: Kopf und Übergänge", "Rahmen um die Geschichte, die alle vor der Fraktionswahl lesen.", [
  F("ui.story.kicker", "Kleine Zeile über dem Titel", "Die Geschichte der Welt"),
  F("ui.story.title", "Titel", "Höre, was man an den Feuern erzählt"),
  F("ui.story.sub", "Einleitung", "Lies, was man in ganz Azeroth über die Welt und ihre beiden großen Bündnisse weiß. Am Ende musst du wählen.", true),
  F("ui.story.between", "Zwischenzeile vor den Fraktionen", "Zwei Banner, eine Welt"),
  F("ui.choice.kicker", "Kleine Zeile über der Wahl", "Deine Entscheidung"),
  F("ui.choice.title", "Frage zur Wahl", "Wem gehört deine Treue?")
]);

/* Die Geschichte selbst kommt aus data/story.js; jede Stelle bekommt einen Schlüssel */
const ROM = ["I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII"];
txGroup("Geschichte: Kapitel", "Die nummerierten Abschnitte am Anfang der Geschichte.",
  LAND.sections.flatMap((x, i) => [F(`land.sections.${i}.0`, `${ROM[i]} · Überschrift`, x[0]), F(`land.sections.${i}.1`, `${ROM[i]} · Text`, x[1], true)]));
txGroup("Geschichte: Überblick", "Abschnitte vor und zwischen den Fraktionen.",
  LAND.overview.flatMap((x, i) => [F(`land.overview.${i}.0`, `Abschnitt ${i + 1} · Überschrift`, x[0]), F(`land.overview.${i}.1`, `Abschnitt ${i + 1} · Text`, x[1], true)])
  .concat([F("land.choice.0", "Die Wahl · Überschrift", LAND.choice[0]), F("land.choice.1", "Die Wahl · Text", LAND.choice[1], true)]));
for (const [k, n] of [["alli", "Allianz"], ["horde", "Horde"]]) {
  const x = LAND.factions[k], g = LAND[k];
  txGroup(`Fraktion: ${n}`, `Vorstellung der ${n} und Begrüßung nach der Wahl.`, [
    F(`land.factions.${k}.name`, "Name", x.name), F(`land.factions.${k}.tag`, "Leitsatz", x.tag), F(`land.factions.${k}.text`, "Beschreibung", x.text, true),
    F(`land.factions.${k}.peoples`, "Völker", x.peoples, true), F(`land.factions.${k}.lands`, "Kernlande", x.lands, true), F(`land.factions.${k}.feel`, "Spielgefühl", x.feel, true),
    F(`land.${k}.label`, "Knopf zur Wahl", g.label), F(`land.${k}.kicker`, "Kleine Zeile nach der Wahl", g.kicker),
    F(`land.${k}.greet`, "Begrüßung", g.greet), F(`land.${k}.cta`, "Frage über dem Charakter", g.cta)
  ]);
}
txGroup("Weitere Seiten", "Warten auf Freigabe, Seite „Azeroth“ und Fußzeile.", [
  F("ui.wait.kicker", "Warten · kleine Zeile", "Fast geschafft"),
  F("ui.wait.text", "Warten · Text", "Dein Konto wartet auf Freigabe durch die Spielleitung. Sobald sie dich freischaltet, siehst du hier alles, was für dich bestimmt ist.", true),
  F("ui.azeroth.title", "Seite Azeroth · Titel", "Die Geschichte der Welt"),
  F("ui.azeroth.sub", "Seite Azeroth · Untertitel", "Was man an den Feuern und in den Hallen Azeroths erzählt."),
  F("ui.footer.notice", "Fußzeile · Rechtshinweis", window.THEME ? THEME.NOTICE : "", true)
]);

// Text als HTML zum Einsetzen in die Seite
function T(k){ const o = TX.over[k]; if (o) return txHTML(o); const d = TX.defs[k]; return d ? txEsc(d.def) : ""; }
// Text als reiner Text (z. B. für Vergleiche)
function TP(k){ return TX.over[k] || TX.defs[k]?.def || ""; }

// Eigene Fassungen in LAND einsetzen, damit alle Seiten der Geschichte sie zeigen
const LAND_DEFAULT = JSON.parse(JSON.stringify(LAND));
function applyLand(){
  const set = (path, v) => { const ks = path.split("."); let o = LAND; for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]]; o[ks[ks.length - 1]] = v; };
  const get = path => path.split(".").reduce((o, k) => o?.[k], LAND_DEFAULT);
  for (const k in TX.defs) if (k.startsWith("land.")) { const p = k.slice(5), d = get(p); set(p, TX.over[k] ? txHTML(TX.over[k]) : txEsc(d)); }
}
TX.apply = over => { TX.over = over || {}; applyLand(); };
TX.load = async () => {
  try { const r = await fetch("/api/texts", { credentials: "same-origin" }); if (!r.ok) return;
    const d = await r.json(); try { localStorage.setItem("texts-cache", JSON.stringify(d.texts || {})); } catch (e) {}
    TX.apply(d.texts); } catch (e) {}
};
try { TX.apply(JSON.parse(localStorage.getItem("texts-cache") || "{}")); } catch (e) { TX.apply({}); }

/* ---------- Seite: Texte bearbeiten (Spielleitung) ---------- */
async function viewDmTexts(){
  await TX.load();
  const draft = { ...TX.over };
  const field = f => { const cur = draft[f.k] ?? f.def, changed = !!draft[f.k];
    return `<div class="txf ${changed ? "changed" : ""}" data-k="${f.k}"><div class="spread"><label for="tx-${f.k}">${txEsc(f.label)}</label>
      <span class="row"><span class="pill tx-st">${changed ? "geändert" : "Standard"}</span><button type="button" class="btn ghost small" data-reset="${f.k}" ${changed ? "" : "hidden"}>Standard wiederherstellen</button></span></div>
      ${f.long ? `<textarea id="tx-${f.k}" rows="${Math.min(10, Math.max(3, Math.ceil(cur.length / 90)))}">${txEsc(cur)}</textarea>` : `<input type="text" id="tx-${f.k}" value="${txEsc(cur)}">`}</div>`; };
  main.innerHTML = `<h1>Texte der Seite</h1>
    <p class="lead">Hier änderst du alle festen Texte: Anmeldung, Willkommen, die Geschichte, die Fraktionen und die Begrüßungen. Leerzeile im Text = neuer Absatz. Leere ein Feld oder klicke „Standard wiederherstellen“, um den ursprünglichen Text zurückzuholen.</p>
    <div class="row noprint" style="margin-bottom:12px"><a class="btn ghost small" href="#/azeroth" target="_blank" rel="noopener">Geschichte in neuem Tab ansehen</a><input type="search" id="tx-q" placeholder="Text suchen …" aria-label="Texte durchsuchen" style="flex:1;max-width:320px"></div>
    ${TX.groups.map((g, i) => `<details class="drop txg" ${i === 0 ? "open" : ""}><summary><span class="dt">${txEsc(g.title)}</span> <span class="sub">${g.fields.filter(f => draft[f.k]).length || ""}${g.fields.filter(f => draft[f.k]).length ? " geändert" : ""}</span><span class="chev" aria-hidden="true"></span></summary>
      <div class="drop-in"><p class="sub">${txEsc(g.hint)}</p>${g.fields.map(field).join("")}</div></details>`).join("")}
    <div class="spread sticky-actions"><span class="sub" id="tx-n"></span><button type="button" class="btn big" id="tx-save">Speichern</button></div>`;
  const count = () => { const n = Object.keys(draft).filter(k => draft[k] !== (TX.over[k] || undefined)).length + Object.keys(TX.over).filter(k => !(k in draft)).length;
    $("#tx-n").textContent = n ? `${n} ungespeicherte Änderung${n > 1 ? "en" : ""}` : "Alles gespeichert"; };
  const mark = k => { const box = main.querySelector(`.txf[data-k="${CSS.escape(k)}"]`), ch = !!draft[k];
    box.classList.toggle("changed", ch); box.querySelector(".tx-st").textContent = ch ? "geändert" : "Standard"; box.querySelector("[data-reset]").hidden = !ch; };
  main.querySelectorAll(".txf").forEach(box => { const k = box.dataset.k, el = box.querySelector("input,textarea");
    el.oninput = () => { const v = el.value; if (!v.trim() || v === TX.defs[k].def) delete draft[k]; else draft[k] = v; mark(k); count(); }; });
  main.querySelectorAll("[data-reset]").forEach(b => b.onclick = () => { const k = b.dataset.reset; delete draft[k];
    main.querySelector(`.txf[data-k="${CSS.escape(k)}"]`).querySelector("input,textarea").value = TX.defs[k].def; mark(k); count(); });
  $("#tx-q").oninput = () => { const q = $("#tx-q").value.trim().toLowerCase();
    main.querySelectorAll(".txg").forEach(g => { let any = false;
      g.querySelectorAll(".txf").forEach(f => { const hit = !q || (f.textContent + " " + f.querySelector("input,textarea").value).toLowerCase().includes(q); f.hidden = !hit; any ||= hit; });
      g.hidden = !any; if (q && any) g.open = true; }); };
  $("#tx-save").onclick = async () => { try { const r = await api("dm/texts", "PUT", { texts: draft });
    try { localStorage.setItem("texts-cache", JSON.stringify(r.texts)); } catch (e) {} TX.apply(r.texts); renderFooter(); toast("Texte gespeichert. Alle sehen sie beim nächsten Laden."); count(); }
    catch (e) { toast(e.message); } };
  count();
}
