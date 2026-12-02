/* Chronik von Azeroth – Sessions der Spielleitung.
   Vorbereiten (Ablauf aus Events und Encountern), live leiten (Gruppe mit passiven Werten und Zuständen,
   ein Event/Encounter nach dem anderen starten und abschließen). Der Stand liegt auf dem Server,
   darum kann die Spielleitung jederzeit in andere Bereiche wechseln und über „Session läuft“ zurückkehren. */
"use strict";

const CONDITIONS = ["Bezaubert","Betäubt","Bewusstlos","Blind","Festgesetzt","Gelähmt","Gepackt","Kampfunfähig","Liegend","Taub","Unsichtbar","Verängstigt","Vergiftet","Versteinert"];
const SES = { s: null, party: {}, ov: null, monsters: [], music: [], saveT: null, partyT: null };
const evId = () => "ev" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const sesStatus = { geplant: "geplant", laeuft: "läuft", abgeschlossen: "abgeschlossen" };

/* Laufende Session für die obere Leiste merken */
async function loadLive(){
  try { const { sessions } = await api("dm/sessions"); const l = sessions.find(x => x.status === "laeuft");
    S.live = l ? { id: l.id, title: l.title, active: l.active } : null; } catch (e) { S.live = null; }
}
function setLive(s){ S.live = s && s.status === "laeuft" ? { id: s.id, title: s.title, active: (s.events.find(e => e.id === s.active) || {}).title || "" } : (S.live && s && S.live.id === s.id ? null : S.live); setNav(); }

/* ---------- Liste ---------- */
async function viewDmSessions(){
  const { sessions } = await api("dm/sessions");
  main.innerHTML = `<div class="spread"><div><p class="crumb">Spielleitung</p><h1>Sessions</h1></div><button class="btn" id="snew">Neue Session</button></div>
    <p class="lead">Bereite eine Session mit Events und Encountern vor und starte sie am Spieltag. Während sie läuft, kommst du über „● Session läuft“ in der oberen Leiste jederzeit zurück.</p>
    ${sessions.length ? `<div class="stack">${sessions.map(x=>`<div class="card spread"><div><b class="ugc">${esc(x.title)}</b> <span class="pill ${x.status==="laeuft"?"ok":""}">${sesStatus[x.status]}</span>
        <div class="sub">${x.date?esc(x.date)+" · ":""}${x.done} von ${x.events} erledigt${x.active?` · aktiv: ${esc(x.active)}`:""}</div></div>
        <div class="row"><a class="btn ghost small" href="#/dm/session/${esc(x.id)}">Vorbereitung</a><a class="btn small" href="#/dm/session/${esc(x.id)}/live">${x.status==="laeuft"?"Zur laufenden Session":x.status==="abgeschlossen"?"Ansehen":"Starten"}</a>
        <span class="confirm" data-sbox="${esc(x.id)}"><button class="btn ghost small" data-sdel="${esc(x.id)}">Löschen</button></span></div></div>`).join("")}</div>`
      : '<div class="card"><p>Noch keine Sessions. Lege deine erste an, zum Beispiel „Session 1: Ankunft in Durotar“.</p></div>'}`;
  $("#snew").onclick = async () => { const id = "s" + Date.now().toString(36);
    await api("dm/sessions/" + id, "PUT", { session: { title: "Session " + (sessions.length + 1), date: new Date().toISOString().slice(0,10), events: [], status: "geplant" } });
    location.hash = "#/dm/session/" + id; };
  main.querySelectorAll("[data-sdel]").forEach(b => b.onclick = () => confirmInline(main.querySelector(`[data-sbox="${b.dataset.sdel}"]`), "Session löschen?", async () => {
    await api("dm/sessions/" + b.dataset.sdel, "DELETE"); if (S.live?.id === b.dataset.sdel) { S.live = null; setNav(); } toast("Gelöscht."); viewDmSessions(); }));
}

/* ---------- Vorbereitung ---------- */
async function loadSessionCtx(id){
  const [r, ov, mons, mus] = await Promise.all([api("dm/sessions/" + encodeURIComponent(id)), api("dm/overview"), api("dm/monsters"), api("dm/music")]);
  SES.s = r.session; SES.ov = ov; SES.monsters = mons.monsters; SES.music = mus.tracks || [];
}
async function saveSession(){ const r = await api("dm/sessions/" + SES.s.id, "PUT", { session: SES.s }); SES.s = { ...SES.s, ...r.session }; setLive(SES.s); }
function saveSessionSoon(){ clearTimeout(SES.saveT); SES.saveT = setTimeout(() => saveSession().catch(e => toast(e.message)), 700); }
async function viewDmSession(id){
  await loadSessionCtx(id);
  const s = SES.s, entries = SES.ov.entries.filter(e => e.id !== "feature-charakter");
  const entryOpts = CATS.map(([c,n]) => { const l = entries.filter(e => e.cat === c).sort((a,b)=>a.title.localeCompare(b.title,"de"));
    return l.length ? `<optgroup label="${esc(n)}">${l.map(e=>`<option value="${esc(e.id)}">${esc(e.title)}</option>`).join("")}</optgroup>` : ""; }).join("");
  const evCard = (e, i) => `<details class="card evcard" ${e._open?"open":""} data-ev="${i}"><summary><span class="evkind ${e.kind}">${e.kind==="encounter"?"⚔ Encounter":"✦ Event"}</span> <b class="ugc">${esc(e.title)}</b> <span class="pill">${e.status}</span></summary>
      <div class="cgrid" style="margin-top:10px">
        <div><label>Titel</label><input type="text" maxlength="120" value="${esc(e.title)}" data-ef="title" data-i="${i}"></div>
        <div><label>Art</label><select data-ef="kind" data-i="${i}"><option value="event" ${e.kind==="event"?"selected":""}>Event (Szene, Gespräch, Rätsel …)</option><option value="encounter" ${e.kind==="encounter"?"selected":""}>Encounter (Kampf)</option></select></div>
        <div class="full"><label>Notizen für dich</label><textarea rows="5" data-ef="notes" data-i="${i}" placeholder="Was passiert, was die Gruppe herausfinden kann, Vorlesetext …">${esc(e.notes)}</textarea></div>
        <div class="full"><label>Verknüpfte Wiki-Einträge</label><div class="chips">${e.entries.map((x,j)=>{ const en = entries.find(y=>y.id===x); return `<span class="chip">${esc(en?en.title:x)}<button type="button" data-unent="${i}:${j}" aria-label="Entfernen">✕</button></span>`; }).join("") || '<span class="sub">keine</span>'}</div>
          <select data-addent="${i}" aria-label="Eintrag verknüpfen"><option value="">+ Eintrag verknüpfen</option>${entryOpts}</select></div>
        ${e.kind==="encounter"?`<div class="full"><label>Monster</label><div class="chips">${e.monsters.map((m,j)=>{ const mo = SES.monsters.find(y=>y.id===m.id); return `<span class="chip">${m.count}× ${esc(mo?mo.name:"(gelöscht)")}<button type="button" data-unmon="${i}:${j}" aria-label="Entfernen">✕</button></span>`; }).join("") || '<span class="sub">keine</span>'}</div>
          <div class="row"><select data-addmon="${i}" aria-label="Monster wählen"><option value="">+ Monster wählen</option>${SES.monsters.map(m=>`<option value="${esc(m.id)}">${esc(m.name)}</option>`).join("")}</select><input type="number" min="1" max="20" value="1" data-moncount="${i}" style="width:70px" aria-label="Anzahl"></div>
          ${SES.monsters.length?"":'<p class="sub">Monster legst du unter Spieltisch → Monster an.</p>'}</div>`:""}
        <div class="full"><label>Musik</label><div class="chips">${e.music.map((m,j)=>`<span class="chip">♪ ${esc(m.title)}<button type="button" data-unmus="${i}:${j}" aria-label="Entfernen">✕</button></span>`).join("") || '<span class="sub">keine</span>'}</div>
          ${SES.music.length?`<select data-addmus="${i}" aria-label="Musik wählen"><option value="">+ aus deiner Musikliste</option>${SES.music.map((t,k)=>`<option value="${k}">${esc((t.group?t.group+": ":"")+t.title)}</option>`).join("")}</select>`:'<p class="sub">Stücke legst du in der Musikliste an.</p>'}</div>
      </div>
      <div class="row" style="margin-top:8px"><button type="button" class="btn ghost small" data-evup="${i}" ${i?"":"disabled"}>↑</button><button type="button" class="btn ghost small" data-evdown="${i}" ${i<s.events.length-1?"":"disabled"}>↓</button>
        ${e.status!=="offen"?`<button type="button" class="btn ghost small" data-evreset="${i}">Wieder öffnen</button>`:""}
        <span class="confirm" data-evbox="${i}"><button type="button" class="btn ghost small" data-evdel="${i}">Entfernen</button></span></div></details>`;
  const draw = () => {
    main.innerHTML = `<p class="crumb"><a href="#/dm/sessions">Sessions</a></p><div class="spread"><h1 class="ugc">${esc(s.title)}</h1>
        <div class="row"><a class="btn big" href="#/dm/session/${esc(s.id)}/live" id="golive">${s.status==="laeuft"?"Zur laufenden Session":"Session starten"}</a></div></div>
      <div class="cgrid"><div><label for="s-title">Titel</label><input type="text" id="s-title" maxlength="120" value="${esc(s.title)}"></div>
        <div><label for="s-date">Datum</label><input type="date" id="s-date" value="${esc(s.date)}"></div>
        <div class="full"><label for="s-prep">Vorbereitung und Überblick</label><textarea id="s-prep" rows="5" placeholder="Ziel der Session, offene Fäden, wichtige NSC …">${esc(s.prep)}</textarea></div></div>
      <h2>Ablauf</h2><p class="sub">Events und Encounter in der geplanten Reihenfolge. Am Spieltag startest du sie einzeln und schließt sie ab.</p>
      <div class="stack" id="evs">${s.events.map(evCard).join("") || '<p class="sub">Noch nichts geplant.</p>'}</div>
      <div class="row" style="margin-top:10px"><button class="btn ghost" id="addev">+ Event</button><button class="btn ghost" id="addenc">+ Encounter</button><span class="sub" id="savestate"></span></div>
      ${s.recap?`<h2>Rückblick</h2><div class="card prose">${md(s.recap)}</div>`:""}`;
    const mark = () => { $("#savestate").textContent = "Wird gespeichert …"; saveSessionSoon(); setTimeout(()=>{ const el=$("#savestate"); if(el) el.textContent="Gespeichert."; }, 1200); };
    $("#s-title").oninput = () => { s.title = $("#s-title").value; mark(); };
    $("#s-date").onchange = () => { s.date = $("#s-date").value; mark(); };
    $("#s-prep").oninput = () => { s.prep = $("#s-prep").value; mark(); };
    const keepOpen = () => main.querySelectorAll("details.evcard").forEach(d => { s.events[+d.dataset.ev]._open = d.open; });
    const redraw = () => { keepOpen(); draw(); mark(); };
    $("#addev").onclick = () => { keepOpen(); s.events.push({ id: evId(), kind: "event", title: "Neues Event", notes: "", result: "", entries: [], monsters: [], music: [], status: "offen", _open: true }); draw(); mark(); };
    $("#addenc").onclick = () => { keepOpen(); s.events.push({ id: evId(), kind: "encounter", title: "Neuer Encounter", notes: "", result: "", entries: [], monsters: [], music: [], status: "offen", _open: true }); draw(); mark(); };
    main.querySelectorAll("[data-ef]").forEach(inp => { const h = () => { const e = s.events[+inp.dataset.i]; e[inp.dataset.ef] = inp.value; if (inp.dataset.ef === "kind") redraw(); else mark(); };
      inp.oninput = inp.tagName === "SELECT" ? null : h; inp.onchange = inp.tagName === "SELECT" ? h : null; });
    const pair = v => v.split(":").map(Number);
    main.querySelectorAll("[data-addent]").forEach(sel => sel.onchange = () => { const e = s.events[+sel.dataset.addent]; if (sel.value && !e.entries.includes(sel.value)) e.entries.push(sel.value); redraw(); });
    main.querySelectorAll("[data-unent]").forEach(b => b.onclick = () => { const [i,j] = pair(b.dataset.unent); s.events[i].entries.splice(j,1); redraw(); });
    main.querySelectorAll("[data-addmon]").forEach(sel => sel.onchange = () => { const i = +sel.dataset.addmon; if (sel.value) s.events[i].monsters.push({ id: sel.value, count: parseInt(main.querySelector(`[data-moncount="${i}"]`).value,10)||1 }); redraw(); });
    main.querySelectorAll("[data-unmon]").forEach(b => b.onclick = () => { const [i,j] = pair(b.dataset.unmon); s.events[i].monsters.splice(j,1); redraw(); });
    main.querySelectorAll("[data-addmus]").forEach(sel => sel.onchange = () => { const t = SES.music[+sel.value]; if (t) s.events[+sel.dataset.addmus].music.push({ title: t.title, yt: t.yt, list: t.list }); redraw(); });
    main.querySelectorAll("[data-unmus]").forEach(b => b.onclick = () => { const [i,j] = pair(b.dataset.unmus); s.events[i].music.splice(j,1); redraw(); });
    main.querySelectorAll("[data-evup]").forEach(b => b.onclick = () => { const i = +b.dataset.evup; keepOpen(); [s.events[i-1], s.events[i]] = [s.events[i], s.events[i-1]]; draw(); mark(); });
    main.querySelectorAll("[data-evdown]").forEach(b => b.onclick = () => { const i = +b.dataset.evdown; keepOpen(); [s.events[i+1], s.events[i]] = [s.events[i], s.events[i+1]]; draw(); mark(); });
    main.querySelectorAll("[data-evreset]").forEach(b => b.onclick = () => { const e = s.events[+b.dataset.evreset]; e.status = "offen"; if (s.active === e.id) s.active = null; redraw(); });
    main.querySelectorAll("[data-evdel]").forEach(b => b.onclick = () => confirmInline(main.querySelector(`[data-evbox="${b.dataset.evdel}"]`), "Entfernen?", async () => { keepOpen(); const [e] = s.events.splice(+b.dataset.evdel, 1); if (s.active === e.id) s.active = null; draw(); mark(); }));
    $("#golive").onclick = async ev => { ev.preventDefault(); clearTimeout(SES.saveT); await saveSession(); location.hash = "#/dm/session/" + s.id + "/live"; };
  };
  draw();
}

/* ---------- Live ---------- */
function partyList(){
  return (SES.ov.users || []).filter(u => u.status === "active").map(u => {
    let d = u.char; if (typeof d === "string") { try { d = JSON.parse(d); } catch (e) { d = null; } }
    d = d || {}; const has = d.race || d.cls; const x = has ? calc(normChar(d)) : null;
    const p = SES.party[u.email] || (SES.party[u.email] = { cond: [], exh: 0, insp: false, conc: "", hp: null, temp: 0, ac: "", pp: null, pinv: null, pins: null, note: "" });
    const base = x ? { pp: 10 + amod(x.tot.wis), pinv: 10 + amod(x.tot.int), pins: 10 + amod(x.tot.wis), max: x.hp } : { pp: null, pinv: null, pins: null, max: null };
    return { u, d, x, p, base };
  });
}
function savePartySoon(){ clearTimeout(SES.partyT); SES.partyT = setTimeout(() => api("dm/party", "PUT", { party: SES.party }).then(r => { SES.party = r.party; }).catch(e => toast(e.message)), 500); }
function partyHTML(){
  const list = partyList();
  if (!list.length) return '<p class="sub">Noch keine freigeschalteten Spielenden.</p>';
  const pv = (label, key, it) => { const own = it.p[key] !== null && it.p[key] !== undefined, v = own ? it.p[key] : it.base[key];
    return `<button type="button" class="pval ${own?"own":""}" data-pval="${esc(it.u.email)}:${key}" title="${own?"Eigener Wert (angepasst)":"Berechnet aus dem Charakter, ohne Übung. Klicken zum Anpassen."}"><span>${label}</span><b>${v ?? "–"}</b></button>`; };
  return list.map(it => { const p = it.p, max = it.base.max, hp = p.hp ?? max;
    return `<div class="pcard ${p.cond.length||p.exh?"has-cond":""}" data-pc="${esc(it.u.email)}">
      <div class="spread"><div><b>${esc(it.d.name || it.u.name)}</b><div class="sub">${esc(it.u.name)}${it.x?` · ${esc(className(it.d.cls))} ${it.x.lvl}`:""}</div></div>
        <button type="button" class="insp ${p.insp?"on":""}" data-insp="${esc(it.u.email)}" title="Heldenhafte Inspiration">★</button></div>
      <div class="prow"><div class="php"><span>TP</span><button type="button" data-hpm="${esc(it.u.email)}" aria-label="TP −1">−</button><b>${hp ?? "–"}</b>${max?`<small>/${max}</small>`:""}<button type="button" data-hpp="${esc(it.u.email)}" aria-label="TP +1">+</button></div>
        <label class="pac">RK <input type="text" maxlength="10" value="${esc(p.ac)}" data-pac="${esc(it.u.email)}" aria-label="Rüstungsklasse"></label></div>
      <div class="pvals">${pv("Pass. Wahrn.","pp",it)}${pv("Pass. Nachf.","pinv",it)}${pv("Pass. Motiv","pins",it)}</div>
      <div class="chips">${p.cond.map((c,j)=>`<span class="chip cond">${esc(c)}<button type="button" data-uncond="${esc(it.u.email)}:${j}" aria-label="${esc(c)} entfernen">✕</button></span>`).join("")}
        ${p.exh?`<span class="chip cond">Erschöpfung ${p.exh}<button type="button" data-exh="${esc(it.u.email)}:-1" aria-label="Erschöpfung verringern">−</button><button type="button" data-exh="${esc(it.u.email)}:1" aria-label="Erschöpfung erhöhen">+</button></span>`:""}
        ${p.conc?`<span class="chip conc">Konzentration: ${esc(p.conc)}<button type="button" data-unconc="${esc(it.u.email)}" aria-label="Konzentration beenden">✕</button></span>`:""}</div>
      <select class="addcond" data-addcond="${esc(it.u.email)}" aria-label="Zustand hinzufügen"><option value="">+ Zustand</option>${CONDITIONS.filter(c=>!p.cond.includes(c)).map(c=>`<option>${c}</option>`).join("")}<option value="__exh">Erschöpfung +1</option><option value="__conc">Konzentration …</option></select>
    </div>`; }).join("");
}
function bindParty(root){
  const P = e => SES.party[e];
  const rerender = () => { root.innerHTML = partyHTML(); bindParty(root); savePartySoon(); };
  const list = partyList();
  root.querySelectorAll("[data-insp]").forEach(b => b.onclick = () => { P(b.dataset.insp).insp = !P(b.dataset.insp).insp; rerender(); });
  const hp = (e, d) => { const it = list.find(x => x.u.email === e), p = P(e), max = it.base.max; p.hp = Math.max(-99, Math.min(max || 9999, (p.hp ?? max ?? 0) + d)); rerender(); };
  root.querySelectorAll("[data-hpm]").forEach(b => b.onclick = () => hp(b.dataset.hpm, -1));
  root.querySelectorAll("[data-hpp]").forEach(b => b.onclick = () => hp(b.dataset.hpp, 1));
  root.querySelectorAll("[data-pac]").forEach(i => i.onchange = () => { P(i.dataset.pac).ac = i.value; savePartySoon(); });
  root.querySelectorAll("[data-uncond]").forEach(b => b.onclick = () => { const [e, j] = b.dataset.uncond.split(":"); P(e).cond.splice(+j, 1); rerender(); });
  root.querySelectorAll("[data-exh]").forEach(b => b.onclick = () => { const [e, d] = b.dataset.exh.split(":"); P(e).exh = Math.max(0, Math.min(6, P(e).exh + +d)); rerender(); });
  root.querySelectorAll("[data-unconc]").forEach(b => b.onclick = () => { P(b.dataset.unconc).conc = ""; rerender(); });
  root.querySelectorAll("[data-addcond]").forEach(sel => sel.onchange = () => { const p = P(sel.dataset.addcond), v = sel.value;
    if (v === "__exh") p.exh = Math.min(6, p.exh + 1); else if (v === "__conc") { const z = prompt("Auf welchen Zauber konzentriert sich der Charakter?"); if (z) p.conc = z.slice(0, 60); } else if (v) p.cond.push(v);
    rerender(); });
  root.querySelectorAll("[data-pval]").forEach(b => b.onclick = () => { const [e, k] = b.dataset.pval.split(":"); const cur = P(e)[k];
    const v = prompt("Eigener Wert (leer lassen = berechnen aus dem Charakter):", cur ?? ""); if (v === null) return;
    P(e)[k] = v.trim() === "" ? null : (parseInt(v, 10) || 0); rerender(); });
}
async function viewDmLive(id){
  await loadSessionCtx(id);
  const [pr, tr] = await Promise.all([api("dm/party"), api("dm/tracker")]); SES.party = pr.party; TBL.tracker = tr.tracker; TBL.monsters = SES.monsters; TBL.ov = SES.ov;
  const s = SES.s;
  if (s.status !== "laeuft" && s.status !== "abgeschlossen") { s.status = "laeuft"; s.startedAt = Date.now(); await saveSession(); toast("Session gestartet."); }
  setLive(s);
  drawLive();
}
function drawLive(){
  const s = SES.s, ev = s.events.find(e => e.id === s.active), done = s.events.filter(e => e.status === "erledigt").length;
  const entryTitle = id => (SES.ov.entries.find(e => e.id === id) || {}).title || id;
  main.innerHTML = `<div class="livehead"><div><p class="crumb"><a href="#/dm/sessions">Sessions</a> · ${s.status==="laeuft"?'<span class="pill ok">● läuft</span>':'<span class="pill">abgeschlossen</span>'}</p><h1 class="ugc">${esc(s.title)}</h1>
      <div class="sub">${done} von ${s.events.length} erledigt${s.startedAt?` · gestartet ${when(s.startedAt)}`:""}</div></div>
      <div class="row noprint"><a class="btn ghost" href="#/dm/session/${esc(s.id)}">Vorbereitung</a>${s.status==="laeuft"?`<span class="confirm" id="endsbox"><button class="btn ghost" id="ends">Session beenden</button></span>`:`<button class="btn ghost" id="reopen">Wieder starten</button>`}</div></div>
    <div class="livegrid"><aside class="party" aria-label="Gruppe"><h2>Gruppe</h2><div id="party">${partyHTML()}</div>
      <p class="sub">Passive Werte sind 10 + Attributsmodifikator. Ist ein Charakter in Wahrnehmung, Nachforschungen oder Motiv erkennen geübt, klicke auf den Wert und trage den richtigen ein.</p></aside>
    <section class="livemain">${ev ? `<div class="evlive ${ev.kind}"><div class="spread"><div><span class="evkind ${ev.kind}">${ev.kind==="encounter"?"⚔ Encounter":"✦ Event"}</span><h2 class="ugc">${esc(ev.title)}</h2></div>
          <div class="row"><button class="btn ghost" id="evback" title="Event bleibt offen, du kannst ihn später fortsetzen">Pausieren</button><button class="btn" id="evdone">Abschließen</button></div></div>
        ${ev.notes?`<div class="card prose">${md(ev.notes)}</div>`:""}
        ${ev.entries.length?`<div class="row evlinks">${ev.entries.map(x=>`<a class="btn ghost small" href="#/eintrag/${esc(x)}">📖 ${esc(entryTitle(x))}</a>`).join("")}</div>`:""}
        ${ev.music.length?`<div class="row evlinks">${ev.music.map((t,i)=>`<button type="button" class="btn ghost small" data-evmus="${i}">♪ ${esc(t.title)}</button>`).join("")}</div>`:""}
        ${ev.kind==="encounter"?`<div class="row" style="margin:10px 0"><span class="confirm" id="prepbox"><button class="btn" id="prepfight">Kampf vorbereiten</button></span><span class="sub">Setzt die Gruppe und die Monster dieses Encounters in die Initiative und würfelt für die Monster.</span></div><div id="tbl"></div>`:""}
        <div id="donebox" hidden class="card"><label for="ev-result">Was ist passiert? <span class="sub">(optional, erscheint im Ablauf)</span></label><textarea id="ev-result" rows="3">${esc(ev.result)}</textarea>
          <div class="row" style="margin-top:8px"><button class="btn" id="evdone2">Abschließen und zurück zur Session</button><button class="btn ghost" id="evcancel">Abbrechen</button></div></div></div>`
      : `<h2>Ablauf</h2>${s.events.length?`<ol class="evflow">${s.events.map(e=>`<li class="st-${e.status}"><div class="spread"><div><span class="evkind ${e.kind}">${e.kind==="encounter"?"⚔":"✦"}</span> <b class="ugc">${esc(e.title)}</b> <span class="pill">${e.status}</span>
            ${e.result?`<div class="sub">${esc(e.result)}</div>`:""}</div>${s.status==="laeuft"?`<button class="btn ${e.status==="erledigt"?"ghost":""} small" data-evstart="${esc(e.id)}">${e.status==="erledigt"?"Nochmal öffnen":"Starten"}</button>`:""}</div></li>`).join("")}</ol>`
          : `<p class="sub">Kein Ablauf geplant. In der <a href="#/dm/session/${esc(s.id)}">Vorbereitung</a> legst du Events und Encounter an.</p>`}
        ${s.status==="laeuft"?`<div class="row"><button class="btn ghost small" id="quickenc">+ Spontaner Encounter</button><button class="btn ghost small" id="quickev">+ Spontanes Event</button></div>`:""}
        ${s.prep?`<details class="card" style="margin-top:14px"><summary><b>Vorbereitung</b></summary><div class="prose">${md(s.prep)}</div></details>`:""}`}
      <h2>Notizen während der Session</h2><textarea id="s-live" rows="6" placeholder="Was die Gruppe entscheidet, Namen, Beute, offene Fäden …">${esc(s.live)}</textarea>
      ${s.status==="abgeschlossen"?`<h2>Rückblick</h2><textarea id="s-recap" rows="5" placeholder="Zusammenfassung für die nächste Session …">${esc(s.recap)}</textarea>`:""}
    </section></div>`;
  bindParty($("#party"));
  $("#s-live").oninput = () => { s.live = $("#s-live").value; saveSessionSoon(); };
  if ($("#s-recap")) $("#s-recap").oninput = () => { s.recap = $("#s-recap").value; saveSessionSoon(); };
  if ($("#ends")) $("#ends").onclick = () => confirmInline($("#endsbox"), "Session beenden?", async () => { s.status = "abgeschlossen"; s.endedAt = Date.now(); s.active = null; await saveSession(); toast("Session beendet."); drawLive(); });
  if ($("#reopen")) $("#reopen").onclick = async () => { s.status = "laeuft"; await saveSession(); drawLive(); };
  main.querySelectorAll("[data-evstart]").forEach(b => b.onclick = async () => { const e = s.events.find(x => x.id === b.dataset.evstart); e.status = "aktiv"; s.active = e.id; await saveSession(); drawLive(); window.scrollTo(0,0); });
  const quick = async kind => { const e = { id: evId(), kind, title: kind === "encounter" ? "Spontaner Encounter" : "Spontanes Event", notes: "", result: "", entries: [], monsters: [], music: [], status: "aktiv" };
    const t = prompt("Titel:", e.title); if (t === null) return; e.title = t.trim() || e.title; s.events.push(e); s.active = e.id; await saveSession(); drawLive(); };
  if ($("#quickenc")) $("#quickenc").onclick = () => quick("encounter");
  if ($("#quickev")) $("#quickev").onclick = () => quick("event");
  if (!ev) return;
  main.querySelectorAll("[data-evmus]").forEach(b => b.onclick = () => { MUSIC.tracks = ev.music.map((t,i) => ({ ...t, id: ev.id + "-" + i, group: ev.title })); playTrack(+b.dataset.evmus); });
  $("#evback").onclick = async () => { s.active = null; await saveSession(); drawLive(); };
  $("#evdone").onclick = () => { $("#donebox").hidden = false; $("#ev-result").focus(); };
  $("#evcancel").onclick = () => { $("#donebox").hidden = true; };
  $("#evdone2").onclick = async () => { ev.result = $("#ev-result").value.trim(); ev.status = "erledigt"; s.active = null;
    if (ev.kind === "encounter") await endFight();
    await saveSession(); toast("Abgeschlossen."); drawLive(); window.scrollTo(0,0); };
  if (ev.kind === "encounter") {
    drawInit();
    $("#prepfight").onclick = () => { const go = async () => { await prepareFight(ev); drawLive(); };
      if (TBL.tracker.rows.some(r => r.kind !== "pc")) confirmInline($("#prepbox"), "Die aktuelle Initiative enthält schon Gegner. Ersetzen?", go); else go(); };
  }
}
/* Kampf vorbereiten: Gruppe (mit aktuellen TP) und Monster des Encounters in die Initiative */
async function prepareFight(ev){
  const rows = [];
  for (const it of partyList()) { const hp = it.p.hp ?? it.base.max ?? 0;
    rows.push({ id: newRowId(), name: it.d.name || it.u.name, kind: "pc", init: 0, dex: it.x ? amod(it.x.tot.dex) : 0, hp, max: it.base.max ?? hp, temp: it.p.temp || 0, ac: it.p.ac || "", cond: it.p.cond.join(", "), ref: it.u.email }); }
  for (const m of ev.monsters) { const mo = SES.monsters.find(x => x.id === m.id); if (!mo) continue;
    const hp = mo.hpAvg || parseInt(mo.hp, 10) || 0, dex = amod(mo.ab.dex);
    for (let i = 1; i <= m.count; i++) rows.push({ id: newRowId(), name: m.count > 1 ? `${mo.name} ${i}` : mo.name, kind: "monster", init: 1 + Math.floor(Math.random()*20) + dex, dex, hp, max: hp, temp: 0, ac: String(mo.ac||"").split(/[ (]/)[0], cond: "", ref: mo.id }); }
  TBL.tracker = { round: 1, turn: 0, rows: sortRows(rows) };
  await saveTracker(); toast("Initiative steht. Trage noch die Würfe der Spielenden ein.");
}
/* Kampf beenden: TP der Gruppe zurück in die Gruppenübersicht, Monster raus */
async function endFight(){
  for (const r of TBL.tracker.rows) if (r.kind === "pc" && r.ref && SES.party[r.ref]) { SES.party[r.ref].hp = r.hp; SES.party[r.ref].temp = r.temp; }
  TBL.tracker = { round: 1, turn: 0, rows: TBL.tracker.rows.filter(r => r.kind === "pc").map(r => ({ ...r, init: 0 })) };
  await Promise.all([saveTracker(), api("dm/party", "PUT", { party: SES.party }).then(r => { SES.party = r.party; })]);
}
