/* Chronik von Azeroth – alle festen Texte der Seite, von der Spielleitung änderbar.
   Jeder Text hat einen Schlüssel und einen Standard. Eigene Fassungen kommen aus /api/texts,
   werden immer als reiner Text behandelt (kein HTML) und überschreiben den Standard. */
"use strict";

const TX = { over: {}, groups: [], defs: {} };
const txEsc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Eine Seite = ein Block mit wenigen Feldern: kurze Zeilen (Überschrift, Frage, Knopf) und ein Fließtext
function txGroup(title, hint, fields){ TX.groups.push({ title, hint, fields }); fields.forEach(f => TX.defs[f.k] = f); }
const L = (k, label, def) => ({ k, label, def, long: false });
const P = (k, label, def, rows) => ({ k, label, def, long: true, rows: rows || 6 });
const chapters = list => list.map(x => `## ${x[0]}\n\n${x[1]}`).join("\n\n");

txGroup("Anmeldung", "Die erste Seite für alle, die noch nicht angemeldet sind.", [
  L("auth.title", "Überschrift", "Azeroth"),
  P("auth.text", "Text", "Lege dein Konto an, um die Chronik zu betreten. Danach bleibst du 30 Tage angemeldet. Hast du schon ein Konto, wähle „Anmelden“.", 3)
]);
txGroup("Willkommen", "Die Seite nach dem Anlegen des Kontos.", [
  L("welcome.title", "Überschrift", "Azeroth"),
  P("welcome.text", "Text", "Eine Welt, geformt von Titanen, gezeichnet vom Krieg", 3),
  L("welcome.button", "Knopf", "Willkommen in Azeroth")
]);
txGroup("Geschichte", "Der Text, den alle vor der Fraktionswahl lesen. Alles vor der ersten Überschrift ist die Einleitung oben im Kopfbild. Jede Zeile mit ## beginnt ein neues, nummeriertes Kapitel.", [
  L("story.title", "Überschrift", "Höre, was man an den Feuern erzählt"),
  P("story.text", "Fließtext", "Lies, was man in ganz Azeroth über die Welt und ihre beiden großen Bündnisse weiß. Am Ende musst du wählen.\n\n" + chapters(LAND.sections), 24)
]);
txGroup("Vor den Fraktionen", "Steht nach der Geschichte und vor der Vorstellung von Allianz und Horde. ## beginnt einen neuen Abschnitt.", [
  P("world.text", "Fließtext", chapters(LAND.overview.slice(1)), 12)
]);
for (const [k, n] of [["alli", "Allianz"], ["horde", "Horde"]]) {
  const x = LAND.factions[k], g = LAND[k];
  txGroup(`Fraktion: ${n}`, `Vorstellung der ${n} und Begrüßung nach der Wahl.`, [
    L(`fac.${k}.name`, "Name", x.name), L(`fac.${k}.tag`, "Leitsatz", x.tag),
    P(`fac.${k}.text`, "Fließtext", `${x.text}\n\n**Völker:** ${x.peoples}.\n**Kernlande:** ${x.lands}.\n**Spielgefühl:** ${x.feel}.`, 10),
    L(`fac.${k}.button`, "Knopf zur Wahl", g.label), L(`fac.${k}.greet`, "Begrüßung nach der Wahl", g.greet), L(`fac.${k}.question`, "Frage über dem Charakter", g.cta)
  ]);
}
txGroup("Die Wahl", "Steht nach den beiden Fraktionen, direkt vor den Knöpfen.", [
  P("choice.text", "Fließtext", chapters([LAND.choice]), 6),
  L("choice.question", "Frage", "Wem gehört deine Treue?")
]);
txGroup("Weitere Seiten", "Warten auf Freigabe, Seite „Azeroth“ und Fußzeile.", [
  P("wait.text", "Warteseite", "Dein Konto wartet auf Freigabe durch die Spielleitung. Sobald sie dich freischaltet, siehst du hier alles, was für dich bestimmt ist.", 3),
  L("azeroth.title", "Seite Azeroth · Überschrift", "Die Geschichte der Welt"),
  P("azeroth.text", "Seite Azeroth · Text", "Was man an den Feuern und in den Hallen Azeroths erzählt.", 2),
  P("footer.text", "Fußzeile · Rechtshinweis", window.THEME ? THEME.NOTICE : "", 4)
]);

const TP = k => TX.over[k] ?? TX.defs[k]?.def ?? "";          // reiner Text
const T = k => txEsc(TP(k).trim());                            // eine Zeile, sicher eingesetzt
const TM = k => md(TP(k));                                     // Fließtext mit Absätzen, **fett**, *kursiv*, Listen
// Fließtext in Abschnitte teilen: Text vor der ersten ##-Zeile ist die Einleitung
function TS(k){
  const out = { intro: "", parts: [] }; let cur = null, buf = [];
  const flush = () => { const t = buf.join("\n").trim(); if (cur) out.parts.push({ h: txEsc(cur), html: md(t) }); else out.intro = t; buf = []; };
  for (const line of TP(k).split("\n")) { const m = line.match(/^\s*##\s+(.+?)\s*$/); if (m) { flush(); cur = m[1]; } else buf.push(line); }
  flush(); return out;
}
TX.apply = over => { TX.over = over || {}; };
TX.load = async () => {
  try { const r = await fetch("/api/texts", { credentials: "same-origin" }); if (!r.ok) return;
    const d = await r.json(); try { localStorage.setItem("texts-cache", JSON.stringify(d.texts || {})); } catch (e) {}
    TX.apply(d.texts); } catch (e) {}
};
try { TX.apply(JSON.parse(localStorage.getItem("texts-cache") || "{}")); } catch (e) { TX.apply({}); }

/* ---------- Seite: Texte bearbeiten (Spielleitung) ---------- */
async function viewDmTexts(){
  await TX.load();
  const draft = {}; for (const k in TX.over) if (TX.defs[k]) draft[k] = TX.over[k];
  const field = f => { const cur = draft[f.k] ?? f.def, changed = draft[f.k] !== undefined;
    return `<div class="txf ${changed ? "changed" : ""}" data-k="${f.k}"><div class="spread"><label for="tx-${f.k}">${txEsc(f.label)}</label>
      <span class="row"><span class="pill tx-st">${changed ? "geändert" : "Standard"}</span>${f.long ? `<button type="button" class="btn ghost small" data-prev="${f.k}">Vorschau</button>` : ""}<button type="button" class="btn ghost small" data-reset="${f.k}" ${changed ? "" : "hidden"}>Standard wiederherstellen</button></span></div>
      ${f.long ? `<textarea id="tx-${f.k}" rows="${f.rows}">${txEsc(cur)}</textarea><div class="preview prose txprev" hidden></div>` : `<input type="text" id="tx-${f.k}" value="${txEsc(cur)}">`}</div>`; };
  main.innerHTML = `<h1>Texte der Seite</h1>
    <p class="lead">Jede Seite hat einen Fließtext und nur wenige kurze Felder für Überschriften, Fragen und Knöpfe. Du kannst ganze Texte, etwa deine eigene Geschichte, einfach hineinkopieren.</p>
    <div class="card txhelp"><b>So formatierst du:</b> <code>## Überschrift</code> beginnt einen neuen Abschnitt · Leerzeile = neuer Absatz · <code>**fett**</code> · <code>*kursiv*</code> · <code>- Aufzählung</code> · <code>&gt; Zitat</code>. „Standard wiederherstellen“ holt den ursprünglichen Text zurück.</div>
    <div class="row noprint" style="margin-bottom:12px"><a class="btn ghost small" href="#/azeroth" target="_blank" rel="noopener">Geschichte in neuem Tab ansehen</a><input type="search" id="tx-q" placeholder="Text suchen …" aria-label="Texte durchsuchen" style="flex:1;max-width:320px"></div>
    ${TX.groups.map((g, i) => `<details class="drop txg" ${i === 0 ? "open" : ""}><summary><span class="dt">${txEsc(g.title)}</span> <span class="sub">${g.fields.some(f => draft[f.k] !== undefined) ? "geändert" : ""}</span><span class="chev" aria-hidden="true"></span></summary>
      <div class="drop-in"><p class="sub">${txEsc(g.hint)}</p>${g.fields.map(field).join("")}</div></details>`).join("")}
    <div class="spread sticky-actions"><span class="sub" id="tx-n"></span><button type="button" class="btn big" id="tx-save">Speichern</button></div>`;
  const count = () => { const n = Object.keys(draft).filter(k => draft[k] !== TX.over[k]).length + Object.keys(TX.over).filter(k => TX.defs[k] && !(k in draft)).length;
    $("#tx-n").textContent = n ? `${n} ungespeicherte Änderung${n > 1 ? "en" : ""}` : "Alles gespeichert"; };
  const mark = k => { const box = main.querySelector(`.txf[data-k="${CSS.escape(k)}"]`), ch = draft[k] !== undefined;
    box.classList.toggle("changed", ch); box.querySelector(".tx-st").textContent = ch ? "geändert" : "Standard"; box.querySelector("[data-reset]").hidden = !ch; };
  main.querySelectorAll(".txf").forEach(box => { const k = box.dataset.k, el = box.querySelector("input,textarea");
    el.oninput = () => { const v = el.value; if (!v.trim() || v === TX.defs[k].def) delete draft[k]; else draft[k] = v; mark(k); count();
      const pv = box.querySelector(".txprev"); if (pv && !pv.hidden) pv.innerHTML = md(el.value); }; });
  main.querySelectorAll("[data-prev]").forEach(b => b.onclick = () => { const box = b.closest(".txf"), pv = box.querySelector(".txprev");
    pv.hidden = !pv.hidden; b.textContent = pv.hidden ? "Vorschau" : "Vorschau ausblenden"; if (!pv.hidden) pv.innerHTML = md(box.querySelector("textarea").value); });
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
