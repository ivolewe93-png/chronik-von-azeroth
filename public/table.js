/* Chronik von Azeroth – Spieltisch der Spielleitung:
   Charakterbögen der Gruppe, Initiative-Tracker, Monsterbögen und Fraktionsruf. Alles nur für die Spielleitung. */
"use strict";

const TBL = { tab: "init", tracker: null, monsters: null, ov: null, editId: null, saveT: null };
const MON_ABS = [["str","STÄ"],["dex","GES"],["con","KON"],["int","INT"],["wis","WEI"],["cha","CHA"]];
const amod = n => Math.floor((n - 10) / 2);
const sgn = n => (n >= 0 ? "+" : "") + n;
const newRowId = () => "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

async function viewDmTable(tab){
  if (tab) TBL.tab = tab;
  const [t, m, ov] = await Promise.all([api("dm/tracker"), api("dm/monsters"), api("dm/overview")]);
  TBL.tracker = t.tracker; TBL.monsters = m.monsters; TBL.ov = ov;
  drawTable();
}
function drawTable(){
  const tabs = [["init","Initiative"],["chars","Charaktere"],["mon","Monster"],["ruf","Fraktionsruf"]];
  main.innerHTML = `<p class="crumb">Spielleitung</p><h1>Spieltisch</h1>
    <div class="tabs noprint" role="tablist">${tabs.map(([k,l])=>`<a role="tab" href="#/dm/tisch/${k}" aria-selected="${TBL.tab===k}" class="${TBL.tab===k?"on":""}">${l}</a>`).join("")}</div>
    <div id="tbl"></div>`;
  ({ init: drawInit, chars: drawChars, mon: drawMonsters, ruf: drawRuf })[TBL.tab]();
}

/* ---------- Charaktere ---------- */
function partyChars(){
  return (TBL.ov.users || []).filter(u => u.status === "active").map(u => {
    let d = u.char; if (typeof d === "string") { try { d = JSON.parse(d); } catch (e) { d = null; } }
    return { u, d: d || {} };
  });
}
function charStats(d){
  if (!(d.race || d.cls)) return null;
  const n = normChar(d), x = calc(n);
  return { x, hp: x.hp, init: amod(x.tot.dex), pp: 10 + amod(x.tot.wis), line: charLine(n) };
}
function drawChars(){
  const list = partyChars();
  $("#tbl").innerHTML = `<p class="lead">Die Charaktere deiner freigeschalteten Spielenden. Rüstungsklasse und Übungen tragen sie auf ihrem Papierbogen ein; hier siehst du, was der Helfer kennt.</p>
    <div class="row noprint" style="margin-bottom:12px"><button class="btn" id="allinit">Alle zur Initiative hinzufügen</button></div>
    ${list.length ? `<div class="pcgrid">${list.map(({u,d})=>{ const s = charStats(d);
      return `<div class="card pc"><div class="spread"><div><b>${esc(d.name || u.name)}</b><div class="sub">${esc(u.name)}${u.faction?` · ${factionLabel(u.faction)}`:""}</div></div>
        ${s?`<span class="pill">Stufe ${s.x.lvl}</span>`:""}</div>
        ${s ? `<p>${esc(s.line)}</p><div class="pcstats"><div><span>TP</span><b>${s.hp ?? "–"}</b></div><div><span>Initiative</span><b>${sgn(s.init)}</b></div><div><span>Pass. Wahrn.</span><b>${s.pp}</b></div><div><span>Übung</span><b>+${s.x.prof}</b></div></div>
          <div class="pcabil">${MON_ABS.map(([k,l])=>`<span>${l} <b>${s.x.tot[k]}</b> (${sgn(amod(s.x.tot[k]))})</span>`).join("")}</div>`
          : '<p class="sub">Noch kein Charakter eingetragen.</p>'}
        ${(u.dmnote || d.pers || d.story) ? `<details class="drop pcdoss"><summary><span class="dt">Hintergrund &amp; Motivation</span></summary><div class="drop-in prose">${d.pers?`<h4>Persönlichkeit</h4>${md(d.pers)}`:""}${d.story?`<h4>Hintergrundgeschichte</h4>${md(d.story)}`:""}${u.dmnote?`${(d.pers||d.story)?`<h4>Deine Notizen</h4>`:""}${md(u.dmnote)}`:""}</div></details>` : ""}
        <div class="row noprint"><a class="btn ghost small" href="#/dm/spieler/${encodeURIComponent(u.email)}/bogen">Charakterbogen</a><a class="btn ghost small" href="#/dm/spieler/${encodeURIComponent(u.email)}">Profil</a>
          <button class="btn ghost small" data-addpc="${esc(u.email)}">Zur Initiative</button></div></div>`; }).join("")}</div>`
      : '<p class="sub">Noch keine freigeschalteten Spielenden.</p>'}`;
  const addPc = ({u,d}) => { const s = charStats(d); if (TBL.tracker.rows.some(r => r.ref === u.email)) return false;
    TBL.tracker.rows.push({ id:newRowId(), name: d.name || u.name, kind:"pc", init:0, dex: s ? s.init : 0, hp: s?.hp ?? 0, max: s?.hp ?? 0, temp:0, ac:"", cond:"", ref:u.email }); return true; };
  main.querySelectorAll("[data-addpc]").forEach(b => b.onclick = async () => { const c = list.find(x => x.u.email === b.dataset.addpc);
    if (!addPc(c)) { toast("Ist schon in der Initiative."); return; } await saveTracker(); toast("Hinzugefügt."); });
  $("#allinit").onclick = async () => { const n = list.filter(addPc).length; await saveTracker(); toast(n ? n + " hinzugefügt." : "Alle sind schon dabei."); };
}

/* ---------- Initiative ---------- */
function sortRows(rows){ return rows.sort((a,b) => b.init - a.init || b.dex - a.dex || a.name.localeCompare(b.name, "de")); }
async function saveTracker(){ const r = await api("dm/tracker", "PUT", { tracker: TBL.tracker }); TBL.tracker = r.tracker; }
function saveSoon(){ clearTimeout(TBL.saveT); TBL.saveT = setTimeout(() => saveTracker().catch(e => toast(e.message)), 500); }
function drawInit(){
  const t = TBL.tracker, rows = t.rows; if (t.turn >= rows.length) t.turn = 0;
  const kindL = { pc:"SC", npc:"NSC", monster:"Monster" };
  $("#tbl").innerHTML = `<div class="initbar noprint"><div class="round">Runde <b>${t.round}</b>${rows.length?` · am Zug: <b>${esc(rows[t.turn]?.name || "")}</b>`:""}</div>
      <div class="row"><button class="btn ghost" id="prev">◀ Zurück</button><button class="btn" id="next">Nächster Zug ▶</button><button class="btn ghost" id="sort">Sortieren</button><button class="btn ghost" id="roll">Monster würfeln</button>
      <span class="confirm" id="endbox"><button class="btn ghost" id="end">Kampf beenden</button></span></div></div>
    ${rows.length ? `<div class="tbl"><table class="itab"><thead><tr><th></th><th>Init.</th><th>Name</th><th>RK</th><th>TP</th><th>Schaden / Heilung</th><th>Zustände</th><th></th></tr></thead><tbody>
      ${rows.map((r,i)=>`<tr class="${i===t.turn?"now":""} ${r.hp<=0&&r.max>0?"down":""} k-${r.kind}">
        <td>${i===t.turn?"▶":""}</td>
        <td><input type="number" class="ini" value="${r.init}" data-f="init" data-i="${i}" aria-label="Initiative ${esc(r.name)}"></td>
        <td><b>${esc(r.name)}</b> <span class="pill">${kindL[r.kind]}</span>${r.ref&&r.kind==="monster"?` <a href="#/dm/tisch/mon" data-showmon="${esc(r.ref)}" class="sub">Bogen</a>`:""}</td>
        <td><input type="text" class="ac" value="${esc(r.ac)}" data-f="ac" data-i="${i}" aria-label="Rüstungsklasse"></td>
        <td class="hpcell"><b>${r.hp}</b>${r.temp?` <span class="sub">+${r.temp}</span>`:""} / <input type="number" class="hpmax" value="${r.max}" data-f="max" data-i="${i}" aria-label="Maximale TP">${r.max>0?`<div class="hpbar"><i style="width:${Math.max(0,Math.min(100,r.hp/r.max*100))}%"></i></div>`:""}</td>
        <td class="dmg"><input type="number" min="0" placeholder="0" data-amt="${i}" aria-label="Betrag"><button class="btn small" data-dmg="${i}" title="Schaden">−</button><button class="btn ghost small" data-heal="${i}" title="Heilung">+</button><button class="btn ghost small" data-tmp="${i}" title="Temporäre TP">T</button></td>
        <td><input type="text" value="${esc(r.cond)}" data-f="cond" data-i="${i}" placeholder="z. B. vergiftet" aria-label="Zustände"></td>
        <td><button class="btn ghost small" data-del="${i}" aria-label="Entfernen">✕</button></td></tr>`).join("")}</tbody></table></div>`
      : '<p class="sub">Noch niemand in der Initiative. Füge unten Teilnehmende hinzu, unter „Charaktere“ deine Gruppe oder unter „Monster“ Gegner.</p>'}
    <form id="addrow" class="card noprint" style="margin-top:14px"><h3>Teilnehmende hinzufügen</h3>
      ${(() => { const pcs = TBL.ov ? partyChars().filter(({u}) => !rows.some(r => r.ref === u.email)) : [];
        return TBL.ov ? `<div class="row" style="margin-bottom:10px"><select id="a-pc" aria-label="Charakter der Spielenden wählen" style="flex:1"><option value="">${pcs.length ? "Charakter der Spielenden wählen …" : "Alle Charaktere sind schon in der Initiative"}</option>${pcs.map(({u,d})=>`<option value="${esc(u.email)}">${esc(d.name || u.name)}${d.name?` (${esc(u.name)})`:""}${(d.race||d.cls)?" · "+esc([raceName(d.race), className(d.cls)].filter(Boolean).join(" ")):""}</option>`).join("")}</select>
          <label class="inl">Initiative <input type="number" id="a-pcinit" placeholder="Wurf" style="width:80px"></label><button type="button" class="btn" id="a-pcadd" ${pcs.length?"":"disabled"}>Charakter hinzufügen</button>
          ${pcs.length>1?`<button type="button" class="btn ghost" id="a-pcall">Alle Charaktere</button>`:""}</div><p class="sub" style="margin-top:-4px">Oder frei eintragen, zum Beispiel für NSC und Monster ohne Bogen:</p>` : ""; })()}
      <div class="addgrid">
      <div><label for="a-name">Name</label><input type="text" id="a-name" maxlength="80" required></div>
      <div><label for="a-kind">Art</label><select id="a-kind"><option value="monster">Monster</option><option value="npc">NSC</option><option value="pc">SC</option></select></div>
      <div><label for="a-init">Initiative</label><input type="number" id="a-init" value="10"></div>
      <div><label for="a-hp">TP</label><input type="number" id="a-hp" value="10" min="0"></div>
      <div><label for="a-ac">RK</label><input type="text" id="a-ac" maxlength="10"></div>
      <div class="end"><button class="btn" type="submit">Hinzufügen</button></div></div></form>
    <p class="sub">Initiative mit Enter oder Klick auf „Sortieren“ neu ordnen. Bei Gleichstand entscheidet Geschicklichkeit.</p>`;
  const redraw = () => { drawInit(); saveSoon(); };
  $("#next").onclick = () => { if (!rows.length) return; t.turn++; if (t.turn >= rows.length) { t.turn = 0; t.round++; } redraw(); };
  $("#prev").onclick = () => { if (!rows.length) return; t.turn--; if (t.turn < 0) { if (t.round > 1) { t.round--; t.turn = rows.length - 1; } else t.turn = 0; } redraw(); };
  $("#sort").onclick = () => { const cur = rows[t.turn]; sortRows(rows); t.turn = Math.max(0, rows.indexOf(cur)); redraw(); };
  $("#roll").onclick = () => { rows.filter(r => r.kind !== "pc").forEach(r => r.init = 1 + Math.floor(Math.random() * 20) + r.dex); sortRows(rows); t.turn = 0; redraw(); toast("Initiative für Monster und NSC gewürfelt."); };
  $("#end").onclick = () => confirmInline($("#endbox"), "Monster entfernen, Runde zurücksetzen?", () => { t.rows = rows.filter(r => r.kind === "pc"); t.rows.forEach(r => { r.init = 0; r.cond = ""; }); t.round = 1; t.turn = 0; redraw(); });
  main.querySelectorAll("[data-f]").forEach(inp => inp.onchange = () => { const r = rows[+inp.dataset.i], f = inp.dataset.f;
    r[f] = ["init","max"].includes(f) ? (parseInt(inp.value, 10) || 0) : inp.value;
    if (f === "max" && r.hp > r.max) r.hp = r.max;
    if (f === "init") { const cur = rows[t.turn]; sortRows(rows); t.turn = Math.max(0, rows.indexOf(cur)); redraw(); } else saveSoon(); });
  const amt = i => Math.max(0, parseInt(main.querySelector(`[data-amt="${i}"]`).value, 10) || 0);
  main.querySelectorAll("[data-dmg]").forEach(b => b.onclick = () => { const r = rows[+b.dataset.dmg]; let a = amt(b.dataset.dmg); const fromTemp = Math.min(r.temp, a); r.temp -= fromTemp; r.hp -= a - fromTemp; redraw(); });
  main.querySelectorAll("[data-heal]").forEach(b => b.onclick = () => { const r = rows[+b.dataset.heal]; r.hp = Math.min(r.max || Infinity, Math.max(0, r.hp) + amt(b.dataset.heal)); redraw(); });
  main.querySelectorAll("[data-tmp]").forEach(b => b.onclick = () => { const r = rows[+b.dataset.tmp]; r.temp = Math.max(r.temp, amt(b.dataset.tmp)); redraw(); });
  main.querySelectorAll("[data-del]").forEach(b => b.onclick = () => { const i = +b.dataset.del; rows.splice(i, 1); if (t.turn > i) t.turn--; redraw(); });
  main.querySelectorAll("[data-showmon]").forEach(a => a.onclick = ev => { ev.preventDefault(); TBL.editId = null; TBL.showId = a.dataset.showmon; location.hash = "#/dm/tisch/mon"; });
  const pcRow = (email, init) => { const c = partyChars().find(x => x.u.email === email); if (!c) return null; const st = charStats(c.d), pt = (typeof SES !== "undefined" && SES.party && SES.party[email]) || {};
    const max = st?.hp ?? 0, hp = pt.hp ?? max;
    return { id:newRowId(), name: c.d.name || c.u.name, kind:"pc", init: init, dex: st ? st.init : 0, hp, max, temp: pt.temp || 0, ac: pt.ac || "", cond: (pt.cond||[]).join(", "), ref: email }; };
  const placePc = list => { const cur = rows[t.turn]; list.filter(Boolean).forEach(r => rows.push(r)); sortRows(rows); t.turn = Math.max(0, rows.indexOf(cur)); redraw(); };
  if ($("#a-pcadd")) $("#a-pcadd").onclick = () => { const e = $("#a-pc").value; if (!e) { toast("Bitte einen Charakter wählen."); return; }
    const v = $("#a-pcinit").value.trim(); placePc([pcRow(e, v === "" ? 0 : parseInt(v, 10) || 0)]); };
  if ($("#a-pcall")) $("#a-pcall").onclick = () => placePc(partyChars().filter(({u}) => !rows.some(r => r.ref === u.email)).map(({u}) => pcRow(u.email, 0)));
  $("#addrow").onsubmit = ev => { ev.preventDefault(); const hp = parseInt($("#a-hp").value, 10) || 0;
    rows.push({ id:newRowId(), name:$("#a-name").value.trim(), kind:$("#a-kind").value, init:parseInt($("#a-init").value, 10) || 0, dex:0, hp, max:hp, temp:0, ac:$("#a-ac").value.trim(), cond:"", ref:"" });
    const cur = rows[t.turn]; sortRows(rows); t.turn = Math.max(0, rows.indexOf(cur)); redraw(); $("#a-name").focus(); };
}

/* ---------- Monster ---------- */
function statblockHTML(m){
  return `<article class="statblock"><h2 class="ugc">${esc(m.name)}</h2><p class="sb-kind ugc">${esc(m.kind || "")}</p><hr>
    <p><b>Rüstungsklasse</b> ${esc(m.ac || "–")}${m.init?` · <b>Initiative</b> ${esc(m.init)}`:""}</p>
    <p><b>Trefferpunkte</b> ${esc(m.hp || (m.hpAvg ? String(m.hpAvg) : "–"))}</p>
    <p><b>Bewegung</b> ${esc(m.speed || "–")}</p><hr>
    <div class="sb-ab">${MON_ABS.map(([k,l])=>`<div><b>${l}</b><span>${m.ab[k]} (${sgn(amod(m.ab[k]))})</span></div>`).join("")}</div><hr>
    ${m.extra?`<div class="sb-extra ugc">${md(m.extra)}</div>`:""}
    ${m.cr?`<p><b>Herausforderungsgrad</b> ${esc(m.cr)}</p>`:""}
    ${m.traits?`<h3>Merkmale</h3><div class="ugc">${md(m.traits)}</div>`:""}
    ${m.actions?`<h3>Aktionen</h3><div class="ugc">${md(m.actions)}</div>`:""}
    ${m.notes?`<div class="sb-notes noprint"><b>Notizen:</b> ${md(m.notes)}</div>`:""}</article>`;
}
async function saveMonsters(){ const r = await api("dm/monsters", "PUT", { monsters: TBL.monsters }); TBL.monsters = r.monsters; }
function drawMonsters(){
  const list = TBL.monsters, cur = TBL.editId === "neu" ? { id:"", name:"", kind:"", ac:"", hp:"", hpAvg:0, speed:"9 m", ab:{str:10,dex:10,con:10,int:10,wis:10,cha:10}, init:"", cr:"", extra:"", traits:"", actions:"", notes:"", group:"" }
    : list.find(m => m.id === TBL.editId);
  const show = !cur && (list.find(m => m.id === TBL.showId) || null);
  const groups = [...new Set(list.map(m => m.group || "Ohne Gruppe"))].sort((a,b)=>a.localeCompare(b,"de"));
  $("#tbl").innerHTML = `<div class="monwrap"><aside class="monlist noprint">
      <div class="row"><button class="btn" id="mnew">+ Neues Monster</button></div>
      <input type="search" id="mq" placeholder="Monster suchen …" aria-label="Monster suchen" style="margin:10px 0">
      <div id="mlist">${groups.map(g=>`<h4>${esc(g)}</h4>${list.filter(m=>(m.group||"Ohne Gruppe")===g).sort((a,b)=>a.name.localeCompare(b.name,"de")).map(m=>`<a href="#" class="mitem ${show&&show.id===m.id?"on":""}" data-mshow="${esc(m.id)}"><b class="ugc">${esc(m.name)}</b><span class="sub">${esc(m.cr?"HG "+m.cr:"")}</span></a>`).join("")}`).join("") || '<p class="sub">Noch keine Monster. Lege dein erstes an, die Werte findest du im Buch oder du erfindest eigene.</p>'}</div>
    </aside><div class="monmain">${cur ? monsterForm(cur) : show ? `<div class="row noprint" style="margin-bottom:10px">
        <label class="inl">Anzahl <input type="number" id="mcount" value="1" min="1" max="20" style="width:70px"></label><button class="btn" id="madd">Zur Initiative</button>
        <button class="btn ghost" id="medit">Bearbeiten</button><button class="btn ghost" id="mprint">Drucken</button><button class="btn ghost" id="mdup">Kopieren</button>
        <span class="confirm" id="mdelbox"><button class="btn ghost" id="mdel">Löschen</button></span></div>${statblockHTML(show)}`
      : '<p class="sub">Wähle links ein Monster oder lege ein neues an. Die Monsterbögen sehen nur du.</p>'}</div></div>`;
  $("#mnew").onclick = () => { TBL.editId = "neu"; drawMonsters(); };
  $("#mq").oninput = () => { const q = $("#mq").value.toLowerCase(); main.querySelectorAll(".mitem").forEach(a => a.hidden = !a.textContent.toLowerCase().includes(q)); };
  main.querySelectorAll("[data-mshow]").forEach(a => a.onclick = ev => { ev.preventDefault(); TBL.editId = null; TBL.showId = a.dataset.mshow; drawMonsters(); });
  if (cur) return bindMonsterForm(cur);
  if (!show) return;
  $("#medit").onclick = () => { TBL.editId = show.id; drawMonsters(); };
  $("#mprint").onclick = () => { document.body.classList.add("print-statblock"); print(); setTimeout(() => document.body.classList.remove("print-statblock"), 500); };
  $("#mdup").onclick = async () => { const c = { ...show, ab:{...show.ab}, id:"m" + Date.now().toString(36), name: show.name + " (Kopie)" }; TBL.monsters.push(c); await saveMonsters(); TBL.showId = c.id; drawMonsters(); };
  $("#mdel").onclick = () => confirmInline($("#mdelbox"), "Monster löschen?", async () => { TBL.monsters = TBL.monsters.filter(m => m.id !== show.id); await saveMonsters(); TBL.showId = null; toast("Gelöscht."); drawMonsters(); });
  $("#madd").onclick = async () => { const n = Math.max(1, Math.min(20, parseInt($("#mcount").value, 10) || 1)), rows = TBL.tracker.rows;
    const same = rows.filter(r => r.ref === show.id).length, hp = show.hpAvg || parseInt(show.hp, 10) || 0, dex = amod(show.ab.dex);
    for (let i = 1; i <= n; i++) rows.push({ id:newRowId(), name: n + same > 1 ? `${show.name} ${same + i}` : show.name, kind:"monster", init: 1 + Math.floor(Math.random()*20) + dex, dex, hp, max:hp, temp:0, ac: String(show.ac||"").split(/[ (]/)[0], cond:"", ref: show.id });
    sortRows(rows); TBL.tracker.turn = 0; await saveTracker(); toast(`${n}× ${show.name} in der Initiative (gewürfelt).`); };
}
function monsterForm(m){
  const f = (k, label, ph="", type="text") => `<div><label for="mf-${k}">${label}</label><input type="${type}" id="mf-${k}" value="${esc(m[k] ?? "")}" placeholder="${esc(ph)}"></div>`;
  const ta = (k, label, rows, ph) => `<div class="full"><label for="mf-${k}">${label}</label><textarea id="mf-${k}" rows="${rows}" placeholder="${esc(ph)}">${esc(m[k] || "")}</textarea></div>`;
  return `<form id="mform" class="card"><h2>${m.id ? "Monster bearbeiten" : "Neues Monster"}</h2><div class="cgrid">
    ${f("name","Name *","z. B. Kobold-Tunnelgräber")}${f("group","Gruppe","z. B. Westfall, Todesminen")}
    <div class="full"><label for="mf-kind">Größe, Typ, Gesinnung</label><input type="text" id="mf-kind" value="${esc(m.kind)}" placeholder="z. B. Kleiner Humanoide, neutral böse"></div>
    ${f("ac","Rüstungsklasse","z. B. 13 (Lederrüstung)")}${f("hp","Trefferpunkte","z. B. 11 (2W8 + 2)")}
    ${f("hpAvg","TP für die Initiative","11","number")}${f("init","Initiative","+2")}
    ${f("speed","Bewegung","9 m")}${f("cr","Herausforderungsgrad","1/4")}
    <div class="full"><label>Attribute</label><div class="mfab">${MON_ABS.map(([k,l])=>`<label>${l}<input type="number" min="1" max="30" data-ab="${k}" value="${m.ab[k]}"></label>`).join("")}</div></div>
    ${ta("extra","Rettungswürfe, Fertigkeiten, Sinne, Sprachen, Resistenzen",3,"Fertigkeiten Heimlichkeit +4\nSinne Dunkelsicht 18 m, Passive Wahrnehmung 10\nSprachen Gemeinsprache")}
    ${ta("traits","Merkmale",4,"**Rudeltaktik.** Vorteil bei Angriffen, wenn ein Verbündeter neben dem Ziel steht.")}
    ${ta("actions","Aktionen",5,"**Dolch.** *Nahkampfangriff:* +4, Reichweite 1,5 m. *Treffer:* 4 (1W4 + 2) Stichschaden.")}
    ${ta("notes","Eigene Notizen (nicht auf dem Ausdruck)",2,"Taktik, Beute, Fundort …")}
  </div><p class="sub">Text mit **fett** und *kursiv* wie im Eintrags-Editor. Werte aus dem Buch bitte selbst übertragen.</p>
  <p class="err" id="mf-err" role="alert"></p><div class="row"><button class="btn" type="submit">Speichern</button><button class="btn ghost" type="button" id="mf-cancel">Abbrechen</button></div></form>`;
}
function bindMonsterForm(m){
  $("#mf-cancel").onclick = () => { TBL.editId = null; drawMonsters(); };
  $("#mform").onsubmit = async ev => { ev.preventDefault();
    const g = k => $("#mf-" + k).value.trim();
    const o = { id: m.id || "m" + Date.now().toString(36), name:g("name"), group:g("group"), kind:g("kind"), ac:g("ac"), hp:g("hp"), hpAvg: parseInt(g("hpAvg"),10) || 0, init:g("init"), speed:g("speed"), cr:g("cr"),
      ab: Object.fromEntries(MON_ABS.map(([k]) => [k, parseInt(main.querySelector(`[data-ab="${k}"]`).value, 10) || 10])), extra:g("extra"), traits:g("traits"), actions:g("actions"), notes:g("notes") };
    if (!o.name) { $("#mf-err").textContent = "Bitte einen Namen angeben."; return; }
    if (!o.hpAvg) o.hpAvg = parseInt(o.hp, 10) || 0;
    const i = TBL.monsters.findIndex(x => x.id === o.id); if (i >= 0) TBL.monsters[i] = o; else TBL.monsters.push(o);
    try { await saveMonsters(); toast("Gespeichert."); TBL.editId = null; TBL.showId = o.id; drawMonsters(); } catch (e) { $("#mf-err").textContent = e.message; } };
}

/* ---------- Fraktionsruf ---------- */
const RUF_TIERS = [[50,"Ehrfürchtig"],[25,"Respektvoll"],[10,"Wohlwollend"],[3,"Freundlich"],[0,"Neutral"]];
const RUF_FAC = { alli: "Allianz", horde: "Horde", neutral: "Neutral" };
const RUF = { list: [] };

async function rufApi(method, body){
  const res = await fetch("/tisch/ruf", { method: method || "GET", credentials: "same-origin",
    headers: method ? { "content-type": "application/json" } : {}, body: method ? JSON.stringify(body) : undefined });
  let data = {}; try { data = await res.json(); } catch (e) {}
  if (!res.ok) throw new Error(data.error || ("Fehler " + res.status));
  return data;
}
async function rufSave(){
  const d = await rufApi("PUT", { list: RUF.list });
  if (Array.isArray(d.list)) RUF.list = d.list;
}
function rufTier(v){
  v = Number(v) || 0;
  if (v < 0) return { name: "Feindselig", next: [0, "Neutral"], pct: Math.max(0, 100 + v) };
  for (let i = 0; i < RUF_TIERS.length; i++) {
    const [t, name] = RUF_TIERS[i];
    if (v >= t) {
      const next = RUF_TIERS[i - 1] || null;
      const pct = next ? Math.min(100, Math.round((v - t) / (next[0] - t) * 100)) : 100;
      return { name, next, pct };
    }
  }
  return { name: "Feindselig", next: [0, "Neutral"], pct: 0 };
}
async function drawRuf(){
  $("#tbl").innerHTML = '<p class="sub">Fraktionsruf wird geladen …</p>';
  try { const d = await rufApi(); RUF.list = Array.isArray(d.list) ? d.list : []; }
  catch (e) { $("#tbl").innerHTML = `<div class="banner warn">${esc(e.message)}</div>`; return; }
  rufDrawList();
}
function rufDrawList(){
  const cards = RUF.list.map((f, i) => { const t = rufTier(f.value);
    return `<div class="card"><div class="spread"><div><b>${esc(f.name)}</b>
        ${f.faction && RUF_FAC[f.faction] ? ` <span class="pill ${esc(f.faction)}">${RUF_FAC[f.faction]}</span>` : ""}</div>
        <span class="pill">${Number(f.value) || 0}</span></div>
      <p class="sub" style="margin:6px 0 8px">${esc(t.name)}${t.next ? ` · noch ${t.next[0] - (Number(f.value) || 0)} bis ${esc(t.next[1])}` : ""}</p>
      <div class="hpbar" style="display:block"><i style="width:${t.pct}%"></i></div>
      ${f.note ? `<p class="sub" style="margin:8px 0 0">${esc(f.note)}</p>` : ""}
      <div class="row noprint" style="margin-top:10px">
        <button class="btn ghost small" data-ruf="d5" data-i="${i}">−5</button>
        <button class="btn ghost small" data-ruf="d1" data-i="${i}">−1</button>
        <button class="btn small" data-ruf="i1" data-i="${i}">+1</button>
        <button class="btn small" data-ruf="i5" data-i="${i}">+5</button>
        <button class="btn ghost small" data-ruf="note" data-i="${i}">Notiz</button>
        <span class="confirm" id="rufdel-${i}"><button class="btn ghost small" data-ruf="del" data-i="${i}">Entfernen</button></span>
      </div></div>`; }).join("");
  $("#tbl").innerHTML = `<p class="lead">Wie die Gruppe bei den Fraktionen Azeroths dasteht. Die Stufen: Neutral ab 0, Freundlich ab 3, Wohlwollend ab 10, Respektvoll ab 25, Ehrfürchtig ab 50. Unter 0 wird es feindselig.</p>
    <div class="row noprint" style="margin:12px 0"><button class="btn" id="rufnew">+ Fraktion / Einheit hinzufügen</button></div>
    ${cards ? `<div class="pcgrid">${cards}</div>` : '<p class="sub">Noch keine Ruf-Einträge. Lege die erste Fraktion an, zum Beispiel „Abenteurergilde Sturmwind“.</p>'}`;
  $("#rufnew").onclick = rufAdd;
  main.querySelectorAll("[data-ruf]").forEach(b => b.onclick = () => rufAction(b.dataset.ruf, +b.dataset.i, b));
}
async function rufAction(a, i, btn){
  const f = RUF.list[i]; if (!f) return;
  if (["d5","d1","i1","i5"].includes(a)) {
    const d = { d5: -5, d1: -1, i1: 1, i5: 5 }[a];
    f.value = Math.max(-100, Math.min(100, (Number(f.value) || 0) + d));
  } else if (a === "note") {
    const n = prompt("Notiz für „" + f.name + "“:", f.note || "");
    if (n === null) return;
    f.note = n.slice(0, 200);
  } else if (a === "del") {
    confirmInline(btn.closest(".confirm"), "„" + f.name + "“ entfernen?", async () => {
      RUF.list.splice(i, 1);
      try { await rufSave(); toast("Entfernt."); rufDrawList(); } catch (e) { toast(e.message); }
    });
    return;
  }
  try { await rufSave(); rufDrawList(); } catch (e) { toast(e.message); }
}
async function rufAdd(){
  const name = prompt("Name der Fraktion / Einheit:"); if (!name) return;
  const fac = (prompt("Fraktion: alli (Allianz), horde (Horde) oder neutral:", "neutral") || "").trim();
  const faction = ["alli","horde","neutral"].includes(fac) ? fac : "";
  const val = Number(prompt("Startwert (z. B. 0):", "0")) || 0;
  RUF.list.push({ name: name.slice(0, 60), faction, value: Math.max(-100, Math.min(100, Math.round(val))), note: "" });
  try { await rufSave(); rufDrawList(); toast("Hinzugefügt."); } catch (e) { toast(e.message); }
}
