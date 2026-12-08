/* Chronik von Azeroth – persönlicher Bereich der Spielenden:
   Startseite mit Symbolen, Charakter, Inventar, Berufe mit Rezepten, Reisetagebuch, Verbindungen.
   Nutzt die Hilfen aus app.js ($, esc, api, md, toast, confirmInline, entryCard, catName). */
"use strict";

const PROFS = { haupt: ["Alchemie","Schmiedekunst","Verzauberkunst","Ingenieurskunst","Inschriftenkunde","Juwelierskunst","Lederverarbeitung","Schneiderei","Kräuterkunde","Bergbau","Kürschnerei"],
  neben: ["Kochkunst","Angeln","Archäologie","Erste Hilfe"] };
const ALL_PROFS = [...PROFS.haupt, ...PROFS.neben];
const RANKS = ["Lehrling","Geselle","Experte","Fachmann","Meister","Großmeister"];
const ITEM_TYPES = [["ausruestung","Ausrüstung"],["waffe","Waffe"],["ruestung","Rüstung"],["verbrauch","Verbrauchsgut"],["material","Material"],["rezept","Rezept/Bauplan"],["quest","Questgegenstand"],["wertsache","Wertsache & Gold"],["sonstiges","Sonstiges"]];
const RELS = [["verbuendet","Verbündet"],["freundlich","Freundlich"],["neutral","Neutral"],["misstrauisch","Misstrauisch"],["feindlich","Feindlich"],["unbekannt","Unklar"]];
const label = (list, k) => (list.find(x => x[0] === k) || [k, k])[1];
const newPid = k => k[0] + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const norm = s => String(s || "").trim().toLowerCase();

/* Einfache Strich-Symbole (24×24), passen sich der Textfarbe an */
const ICON = {
  char: '<path d="M12 3l7 3v5c0 5-3.2 8.6-7 10-3.8-1.4-7-5-7-10V6z"/><path d="M9 11.5l2 2 4-4"/>',
  inv: '<path d="M6 8h12l-1 12H7z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><path d="M9 13h6"/>',
  prof: '<path d="M14 4l6 6-3 3-6-6z"/><path d="M11 7l-7 7 3 3 7-7"/><path d="M4 20h9"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/><path d="M9 7h6M9 11h6"/>',
  people: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.3c3 .3 5.5 2.6 5.5 5.7"/>',
  wiki: '<path d="M5 4h4v16H5zM10 4h4v16h-4z"/><path d="M15.5 4.8l3.8-1 3.2 15.5-3.8 1z"/>',
  notes: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 11h6M9 15h4"/><path d="M16.5 13.5l2 2-4 4h-2v-2z"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 2.6 4 5.6 4 9s-1.2 6.4-4 9c-2.8-2.6-4-5.6-4-9s1.2-6.4 4-9z"/>'
};
const icon = (k, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;
const HUB_ALL = [["#/charakter","char","Charakter"],["#/inventar","inv","Inventar"],["#/berufe","prof","Berufe"],["#/tagebuch","book","Reisetagebuch"],["#/notizen","notes","Notizen"],["#/verbindungen","people","Verbindungen"],["#/wiki","wiki","Wiki"],["#/karte","map","Karte"],["#/azeroth","globe","Azeroth"]];
// Ohne Charaktererstellung (FEATURES in app.js) fehlt die Kachel „Charakter“
const hubItems = () => HUB_ALL.filter(x => x[0] !== "#/charakter" || FEATURES.charCreator);
function hubBar(active){
  return `<nav class="hubbar noprint" aria-label="Mein Abenteuer"><a href="#/" class="hb-home">← Mein Abenteuer</a>${hubItems().filter(x=>!["#/wiki","#/azeroth"].includes(x[0])).map(([h,i,l])=>`<a href="${h}" class="${h===active?"on":""}" ${h===active?'aria-current="page"':""}>${icon(i)}<span>${l}</span></a>`).join("")}</nav>`;
}
async function loadMy(){ S.my = await api("my"); return S.my; }
async function saveMy(kind, id, data){ const r = await api(`my/${kind}/${id}`, "PUT", { data }); const list = S.my[kind]; const i = list.findIndex(x => x.id === id);
  const v = { id, ...r.data, updated: Date.now() }; if(i >= 0) list[i] = v; else list.push(v); return v; }
async function delMy(kind, id){ await api(`my/${kind}/${id}`, "DELETE"); S.my[kind] = S.my[kind].filter(x => x.id !== id); }

/* Kleines Formular aus einer Feldliste */
function fieldHTML(f, v, pre){
  const id = pre + f.k, val = v[f.k] ?? f.def ?? "";
  const lab = `<label for="${id}">${f.label}${f.req?" *":""}${f.hint?` <span class="sub">${f.hint}</span>`:""}</label>`;
  if(f.type==="select") return `<div class="${f.wide?"full":""}">${lab}<select id="${id}">${f.options.map(o=>`<option value="${esc(o[0])}" ${String(o[0])===String(val)?"selected":""}>${esc(o[1])}</option>`).join("")}</select></div>`;
  if(f.type==="textarea") return `<div class="full">${lab}<textarea id="${id}" rows="${f.rows||4}" maxlength="${f.max||2000}">${esc(val)}</textarea></div>`;
  if(f.type==="check") return `<div class="${f.wide?"full":""}"><label class="check"><input type="checkbox" id="${id}" ${val?"checked":""}> ${f.label}</label></div>`;
  return `<div class="${f.wide?"full":""}">${lab}<input type="${f.type||"text"}" id="${id}" ${f.type==="number"?`min="${f.min??0}" max="${f.maxn??99999}"`:`maxlength="${f.max||80}"`} value="${esc(val)}" ${f.ph?`placeholder="${esc(f.ph)}"`:""} ${f.list?`list="${f.list}"`:""}></div>`;
}
function readFields(fields, pre){ const o = {}; for(const f of fields){ const el = $("#"+pre+f.k); if(!el) continue;
  o[f.k] = f.type==="check" ? el.checked : f.type==="number" ? Number(el.value) : el.value.trim(); } return o; }

/* Ein Bereich mit Liste und Formular zum Anlegen/Bearbeiten */
function listManager({ root, kind, fields, title, empty, render, sort, filter, onChange }){
  let editId = null;
  const pre = "f-"+kind+"-";
  const draw = () => {
    const all = S.my[kind].slice(); if(sort) all.sort(sort);
    const list = filter ? all.filter(filter) : all;
    const cur = editId ? S.my[kind].find(x=>x.id===editId) || {} : {};
    root.innerHTML = `<details class="drop addbox" ${editId?"open":""}><summary><span class="dt">${editId?"Bearbeiten":title}</span><span class="chev" aria-hidden="true"></span></summary>
      <div class="drop-in"><form class="pform" novalidate><div class="cgrid">${fields.map(f=>fieldHTML(f,cur,pre)).join("")}</div>
      <p class="err" role="alert"></p><div class="row"><button class="btn" type="submit">${editId?"Speichern":"Hinzufügen"}</button>${editId?'<button type="button" class="btn ghost" data-cancel>Abbrechen</button>':""}</div></form></div></details>
      <div class="plist">${list.length ? list.map(x=>`<div class="pitem" data-id="${x.id}">${render(x)}<div class="pact"><button type="button" class="btn ghost small" data-edit="${x.id}">Bearbeiten</button><span class="confirm" data-box="${x.id}"><button type="button" class="btn ghost small" data-del="${x.id}">Löschen</button></span></div></div>`).join("") : `<p class="sub">${empty}</p>`}</div>`;
    const form = root.querySelector("form");
    form.onsubmit = async ev => { ev.preventDefault(); const d = readFields(fields, pre);
      const req = fields.find(f=>f.req && !d[f.k]); if(req){ form.querySelector(".err").textContent = `Bitte „${req.label}“ ausfüllen.`; return; }
      try{ await saveMy(kind, editId || newPid(kind), d); toast(editId?"Gespeichert.":"Hinzugefügt."); editId = null; draw(); onChange && onChange(); }
      catch(e){ form.querySelector(".err").textContent = e.message; } };
    const c = root.querySelector("[data-cancel]"); if(c) c.onclick = () => { editId = null; draw(); };
    root.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>{ editId=b.dataset.edit; draw(); root.querySelector("form input,form select")?.focus(); root.scrollIntoView({behavior:"smooth",block:"start"}); });
    root.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>confirmInline(root.querySelector(`[data-box="${b.dataset.del}"]`),"Löschen?",async()=>{ await delMy(kind,b.dataset.del); toast("Gelöscht."); draw(); onChange && onChange(); }));
    root.querySelectorAll("[data-qty]").forEach(b=>b.onclick=async()=>{ const it=S.my[kind].find(x=>x.id===b.dataset.qty); const q=Math.max(0,(it.qty||0)+Number(b.dataset.d));
      const {id,updated,...rest}=it; await saveMy(kind,id,{...rest,qty:q}); draw(); onChange && onChange(); });
  };
  draw();
  return { edit: id => { editId = id; draw(); }, redraw: draw };
}

/* ---------- Startseite: Mein Abenteuer ---------- */
async function viewHub(){
  const [{ entries }, my, ch, nt] = await Promise.all([api("entries"), loadMy(), api("char"), api("notes").catch(()=>({notes:[]}))]);
  const d = ch.char?.data || {};
  const recent = [...entries].sort((a,b)=>b.updated-a.updated).slice(0,4);
  const cnt = { "#/charakter": d.race||d.cls ? charLine(d) : "noch leer", "#/inventar": my.item.length+" Gegenstände", "#/berufe": my.prof.length ? my.prof.map(p=>p.name).join(", ") : "noch kein Beruf",
    "#/tagebuch": entries.filter(e=>e.cat==="ort").length+" Orte · "+my.journal.length+" Notizen", "#/verbindungen": my.contact.length+" Personen",
    "#/notizen": nt.notes.length ? nt.notes.length+(nt.notes.length===1?" Notiz":" Notizen")+(nt.notes.some(n=>n.img)?" · mit Bildern":"") : "Text oder Bild hochladen",
    "#/wiki": entries.length+" Einträge", "#/azeroth": "Die Welt und ihre Fraktionen", "#/karte": "Die Welt erkunden" };
  const f = S.me.user?.faction;
  main.innerHTML = `<section class="hero"><canvas id="stars" aria-hidden="true"></canvas><div class="hero-in"><p class="kicker">${f==="horde"?LAND.horde.kicker:f==="alli"?LAND.alli.kicker:"Chronik von Azeroth"}</p>
     <h1>Willkommen, ${esc(S.me.user?.name||"")}</h1><p>${esc(charLine(d)) || "Dein Abenteuer beginnt."}</p></div></section>
    <div class="hub">${hubItems().map(([h,i,l])=>`<a class="hubtile" href="${h}">${icon(i,"big")}<b>${l}</b><span>${esc(cnt[h]||"")}</span></a>`).join("")}</div>
    ${recent.length?`<h2>Zuletzt freigegeben</h2><div class="cards">${recent.map(e=>entryCard(e)).join("")}</div>`:""}`;
  drawStars();
}

/* ---------- Charakter: erst ansehen, darunter bearbeiten ---------- */
async function viewCharSheet(){
  const { char } = await api("char"); const d = char?.data || {};
  const has = d.race || d.cls;
  main.innerHTML = hubBar("#/charakter") + `<h1>${esc(d.name || "Mein Charakter")}</h1>
   ${has?`<p class="lead">${esc(charLine(d))}</p><div class="card sheet"><div class="summary flat">${summaryHTML(d, S.me.user?.faction).html}</div>
     ${d.look?`<h3>Aussehen</h3>${md(d.look)}`:""}${d.pers?`<h3>Persönlichkeit</h3>${md(d.pers)}`:""}${d.story?`<h3>Hintergrundgeschichte</h3>${md(d.story)}`:""}</div>`:'<p class="sub">Noch kein Charakter eingetragen.</p>'}
   ${S.me.user?.faction==="offen"?`<div class="card banner-open"><h2>Dein Banner: noch offen</h2><p class="sub">Ihr entscheidet euch in der ersten Session. Danach wählst du hier Horde oder Allianz; erst dann richten sich die wählbaren Völker danach.</p>
     <div class="row"><span class="confirm" id="fbox"><button type="button" class="btn small" data-fac="horde">Für die Horde</button><button type="button" class="btn small" data-fac="alli">Für die Allianz</button></span><a class="btn ghost small" href="#/azeroth">Die Geschichte lesen</a></div></div>`:""}
   <h2>Informationen</h2><div class="card prose">${char?.notes?md(char.notes):'<p class="sub">Hier kannst du alles festhalten, was dein Charakter weiß, will oder verbirgt. Klicke dazu auf „Charakter bearbeiten“.</p>'}</div>
   <div class="row noprint" style="margin:14px 0"><button class="btn" id="edit">Charakter bearbeiten</button><a class="btn ghost" href="#/charakter/bogen">Charakterbogen drucken</a><span class="sub">${char?.updated?"Zuletzt gespeichert: "+when(char.updated):""}</span></div>
   <div id="editbox" hidden></div>`;
  main.querySelectorAll("[data-fac]").forEach(b => b.onclick = () => confirmInline($("#fbox"), `${b.dataset.fac==="horde"?"Horde":"Allianz"} wählen? Ändern kann es danach nur die Spielleitung.`, async () => {
    const r = await api("register","POST",{ name: S.me.user.name, faction: b.dataset.fac }); S.me.user = r.user; toast("Banner gewählt."); viewCharSheet(); }));
  $("#edit").onclick = () => { $("#editbox").hidden = false; $("#edit").hidden = true; viewCharEdit($("#editbox"), char); $("#editbox").scrollIntoView({behavior:"smooth"}); };
  if(location.hash.includes("bearbeiten")) $("#edit").click();
}
function viewCharEdit(box, char){
  box.innerHTML = `<h2>Charakter bearbeiten</h2><form id="cf"><div class="card" id="cform"></div>
    <div class="card" style="margin-top:14px"><label for="c-notes">Informationen und Notizen <span class="sub">(siehst nur du und die Spielleitung)</span></label><textarea id="c-notes" rows="8">${esc(char?.notes||"")}</textarea></div>
    <div class="row noprint" style="margin-top:14px"><button class="btn" type="submit">Speichern</button><button class="btn ghost" type="button" id="cancel">Abbrechen</button></div>
    <p class="err" id="c-err" role="alert"></p></form>`;
  const cf = bindCharForm($("#cform"), char?.data || {}, S.me.user?.faction);
  $("#cancel").onclick = () => viewCharSheet();
  $("#cf").onsubmit = async ev => { ev.preventDefault(); const d = cf.get();
    if(!d.race||!d.cls){ $("#c-err").textContent="Bitte wähle mindestens Volk und Klasse."; return; }
    if(!cf.fits()){ $("#c-err").textContent="Dieses Volk gehört nicht zu deinem Banner. Bitte wähle ein anderes oder sprich mit der Spielleitung."; return; }
    try { await api("char","PUT",{data:d, notes:$("#c-notes").value}); toast("Gespeichert."); viewCharSheet(); } catch(e){ $("#c-err").textContent=e.message; } };
}

/* ---------- Inventar ---------- */
const ITEM_FIELDS = [
  { k:"name", label:"Gegenstand", req:true, ph:"z. B. Friedensblume", list:"itemnames" },
  { k:"qty", label:"Anzahl", type:"number", def:1, min:0 },
  { k:"type", label:"Art", type:"select", options:ITEM_TYPES, def:"sonstiges" },
  { k:"equipped", label:"Angelegt / ausgerüstet", type:"check" },
  { k:"note", label:"Notiz", type:"textarea", rows:2, max:500 }
];
function itemRow(x){
  return `<div class="pmain"><span class="qty"><button type="button" class="qb" data-qty="${x.id}" data-d="-1" aria-label="Eins weniger">−</button><b>${x.qty}</b><button type="button" class="qb" data-qty="${x.id}" data-d="1" aria-label="Eins mehr">+</button></span>
    <div><b>${esc(x.name)}</b>${x.equipped?' <span class="pill ok">angelegt</span>':""} <span class="sub">${label(ITEM_TYPES,x.type)}</span>${x.note?`<div class="sub">${esc(x.note)}</div>`:""}</div></div>`;
}
async function viewInventory(){
  await loadMy();
  main.innerHTML = hubBar("#/inventar") + `<h1>Inventar</h1><p class="lead">Alles, was dein Charakter bei sich trägt. Materialien zählen auch für die Rezepte unter „Berufe“.</p>
    <div class="filters noprint"><input type="search" id="q" placeholder="Im Inventar suchen …" aria-label="Inventar durchsuchen">
     <select id="t" aria-label="Art"><option value="">Alle Arten</option>${ITEM_TYPES.map(t=>`<option value="${t[0]}">${t[1]}</option>`).join("")}</select></div>
    <datalist id="itemnames"></datalist><div id="inv"></div>`;
  const names = () => { $("#itemnames").innerHTML = [...new Set(S.my.item.map(i=>i.name))].map(n=>`<option value="${esc(n)}">`).join(""); };
  const lm = listManager({ root: $("#inv"), kind:"item", fields:ITEM_FIELDS, title:"Gegenstand hinzufügen", empty:"Noch nichts im Inventar.",
    render:itemRow, sort:(a,b)=>ITEM_TYPES.findIndex(t=>t[0]===a.type)-ITEM_TYPES.findIndex(t=>t[0]===b.type)||a.name.localeCompare(b.name,"de"),
    filter:x=>(!$("#t").value||x.type===$("#t").value)&&(!$("#q").value||norm(x.name+" "+x.note).includes(norm($("#q").value))), onChange:names });
  $("#q").oninput = lm.redraw; $("#t").onchange = lm.redraw; names();
}

/* ---------- Verbindungen ---------- */
async function viewContacts(){
  const [{ entries }] = await Promise.all([api("entries"), loadMy()]);
  const npcs = entries.filter(e=>e.cat==="npc");
  const fields = [
    { k:"name", label:"Name", req:true, ph:"Wer ist es?" },
    { k:"rel", label:"Beziehung", type:"select", options:RELS, def:"unbekannt" },
    { k:"place", label:"Wo getroffen / zu finden", ph:"z. B. Orgrimmar, Tal der Stärke" },
    { k:"entry", label:"Im Wiki verknüpfen", type:"select", options:[["","– keine Verknüpfung –"],...npcs.map(e=>[e.id,e.title])], hint:"(nur freigegebene Persönlichkeiten)" },
    { k:"note", label:"Was ist passiert?", type:"textarea", rows:4, max:1500 }
  ];
  main.innerHTML = hubBar("#/verbindungen") + `<h1>Verbindungen</h1><p class="lead">Personen, mit denen dein Charakter besondere Begegnungen hatte: Verbündete, Schuldner, Rivalen.</p><div id="con"></div>`;
  const lm = listManager({ root:$("#con"), kind:"contact", fields, title:"Person hinzufügen", empty:"Noch keine Verbindungen.",
    sort:(a,b)=>a.name.localeCompare(b.name,"de"),
    render:x=>{ const e=npcs.find(n=>n.id===x.entry); return `<div class="pmain"><span class="rel rel-${x.rel}">${label(RELS,x.rel)}</span><div><b>${esc(x.name)}</b>${x.place?` <span class="sub">· ${esc(x.place)}</span>`:""}
      ${e?` · <a href="#/eintrag/${e.id}">im Wiki</a>`:""}${x.note?`<div class="prose small">${md(x.note)}</div>`:""}</div></div>`; } });
  const pre = new URLSearchParams(location.hash.split("?")[1]||"").get("neu");
  if(pre){ const e=npcs.find(n=>n.id===pre); if(e){ const ex=S.my.contact.find(c=>c.entry===e.id); if(ex) lm.edit(ex.id); else { $("#con details").open=true; $("#f-contact-name").value=e.title; $("#f-contact-entry").value=e.id; } } }
}

/* ---------- Reisetagebuch ---------- */
async function viewJournal(tab){
  const [{ entries }] = await Promise.all([api("entries"), loadMy()]);
  tab = ["orte","personen","notizen"].includes(tab) ? tab : "orte";
  const orte = entries.filter(e=>e.cat==="ort"), npcs = entries.filter(e=>e.cat==="npc");
  const tabs = [["orte","Entdeckte Orte",orte.length],["personen","Begegnungen",npcs.length+S.my.contact.filter(c=>!c.entry).length],["notizen","Meine Einträge",S.my.journal.length]];
  main.innerHTML = hubBar("#/tagebuch") + `<h1>Reisetagebuch</h1>
    <div class="tabs pt" role="tablist">${tabs.map(t=>`<a role="tab" href="#/tagebuch/${t[0]}" class="${t[0]===tab?"on":""}" aria-selected="${t[0]===tab}">${t[1]} <span class="sub">${t[2]}</span></a>`).join("")}</div><div id="tb"></div>`;
  const box = $("#tb");
  if(tab==="orte"){
    box.innerHTML = orte.length ? `<p class="sub">Orte, die die Spielleitung für dich freigegeben hat.</p><div class="cards">${orte.map(e=>entryCard(e)).join("")}</div>` : '<p class="sub">Noch keine Orte entdeckt.</p>';
  } else if(tab==="personen"){
    const linked = new Set(S.my.contact.map(c=>c.entry).filter(Boolean)), own = S.my.contact.filter(c=>!c.entry);
    box.innerHTML = (npcs.length ? `<h2>Aus der Chronik</h2><div class="cards">${npcs.map(e=>entryCard(e).replace("</a>", linked.has(e.id)?'<span class="pill ok">in deinen Verbindungen</span></a>':"</a>")).join("")}</div>` : '<p class="sub">Die Spielleitung hat noch keine Persönlichkeiten freigegeben.</p>')
      + (own.length ? `<h2>Selbst notiert</h2><div class="cards">${own.map(c=>`<a class="card" href="#/verbindungen"><b>${esc(c.name)}</b><span>${label(RELS,c.rel)}${c.place?" · "+esc(c.place):""}</span></a>`).join("")}</div>` : "")
      + `<p class="row" style="margin-top:14px"><a class="btn ghost" href="#/verbindungen">Verbindungen verwalten</a></p>`;
  } else {
    listManager({ root:box, kind:"journal", title:"Tagebucheintrag schreiben", empty:"Noch keine Einträge. Halte fest, was ihr erlebt habt.",
      fields:[{ k:"title", label:"Überschrift", req:true, max:120, ph:"z. B. Die Schlacht am Hügel" },{ k:"day", label:"Wann", max:40, ph:"z. B. Session 3 oder Tag 12" },
        { k:"place", label:"Wo", ph:"z. B. Brachland", list:"orte" },{ k:"text", label:"Was ist passiert?", type:"textarea", rows:8, max:6000 }],
      sort:(a,b)=>b.updated-a.updated,
      render:x=>`<div class="journal"><b>${esc(x.title)}</b><div class="sub">${[x.day,x.place].filter(Boolean).map(esc).join(" · ")}</div>${x.text?`<div class="prose">${md(x.text)}</div>`:""}</div>` });
    box.insertAdjacentHTML("beforeend", `<datalist id="orte">${orte.map(o=>`<option value="${esc(o.title)}">`).join("")}</datalist>`);
  }
}

/* ---------- Notizen: eigene Texte und Bilder (z. B. Fotos der Mitschrift) ---------- */
async function viewNotes(){
  main.innerHTML = hubBar("#/notizen") + `<h1>Notizen</h1><p class="lead">Halte fest, was du dir merken willst, als Text oder als Bild, etwa ein Foto deiner handschriftlichen Mitschrift oder eine Skizze.</p><section class="pnotes plain" id="pn-all"></section>`;
  notesBox($("#pn-all"), null, { showEntry:true, title:"Meine Notizen" });
}

/* ---------- Berufe und Rezepte ---------- */
function haveQty(name){ return S.my.item.filter(i=>norm(i.name)===norm(name)).reduce((s,i)=>s+(i.qty||0),0); }
function recipeHTML(e, {craft=false}={}){
  const r = e.recipe || {}; const ok = r.zutaten?.length && r.zutaten.every(z=>haveQty(z.name)>=z.qty);
  const knows = !r.beruf || S.my?.prof?.some(p=>p.name===r.beruf);
  return `<div class="recipe ${ok?"can":""}"><div class="spread"><div><b><a href="#/eintrag/${e.id}">${esc(e.title)}</a></b><div class="sub">${[r.beruf,r.rang].filter(Boolean).map(esc).join(" · ")}${r.ergebnis?` → ${r.menge>1?r.menge+"× ":""}${esc(r.ergebnis)}`:""}</div></div>
    ${ok?'<span class="pill ok">herstellbar</span>':'<span class="pill">Zutaten fehlen</span>'}</div>
    ${r.zutaten?.length?`<ul class="zut">${r.zutaten.map(z=>{ const h=haveQty(z.name); return `<li class="${h>=z.qty?"ok":"miss"}"><span>${esc(z.name)}</span><b>${Math.min(h,999)}/${z.qty}</b></li>`; }).join("")}</ul>`:'<p class="sub">Keine Zutaten angegeben.</p>'}
    ${!knows?`<p class="hint">Dafür brauchst du den Beruf ${esc(r.beruf)}.</p>`:""}
    ${craft&&ok&&r.ergebnis?`<div class="row"><span class="confirm" data-cbox="${e.id}"><button type="button" class="btn small" data-craft="${e.id}">Herstellen</button></span><span class="sub">zieht die Zutaten vom Inventar ab und legt ${esc(r.ergebnis)} hinein</span></div>`:""}</div>`;
}
async function craft(e){
  const r = e.recipe;
  for(const z of r.zutaten){ let need = z.qty;
    for(const it of S.my.item.filter(i=>norm(i.name)===norm(z.name)).sort((a,b)=>(a.type==="material"?0:1)-(b.type==="material"?0:1))){
      if(!need) break; const take = Math.min(need, it.qty||0); if(!take) continue; need -= take;
      const { id, updated, ...rest } = it; await saveMy("item", id, { ...rest, qty:(it.qty||0)-take }); } }
  const res = S.my.item.find(i=>norm(i.name)===norm(r.ergebnis));
  if(res){ const { id, updated, ...rest } = res; await saveMy("item", id, { ...rest, qty:(res.qty||0)+(r.menge||1) }); }
  else await saveMy("item", newPid("item"), { name:r.ergebnis, qty:r.menge||1, type:/trank|elixier|fläschchen|essen|braten|suppe/i.test(r.ergebnis)?"verbrauch":"sonstiges", note:"Hergestellt nach „"+e.title+"“" });
}
async function viewProfessions(){
  const [{ entries }] = await Promise.all([api("entries"), loadMy()]);
  const recipes = entries.filter(e=>e.cat==="rezept");
  main.innerHTML = hubBar("#/berufe") + `<h1>Berufe</h1><p class="lead">Deine Berufe, die Rezepte, die du gefunden hast, und was dir an Materialien noch fehlt.</p>
    <div class="cols"><section><h2>Meine Berufe</h2><div id="pf"></div></section>
      <section><h2>Materialien</h2><div class="card" id="mat"></div></section></div>
    <h2>Rezepte</h2><div id="rc"></div>`;
  const drawMat = () => { const m = S.my.item.filter(i=>i.type==="material").sort((a,b)=>a.name.localeCompare(b.name,"de"));
    $("#mat").innerHTML = m.length ? `<ul class="zut">${m.map(i=>`<li><span>${esc(i.name)}</span><b>${i.qty}</b></li>`).join("")}</ul><p class="sub"><a href="#/inventar">Im Inventar bearbeiten</a></p>` : '<p class="sub">Noch keine Materialien. Lege sie im Inventar mit der Art „Material“ an.</p>'; };
  const drawRec = () => {
    if(!recipes.length){ $("#rc").innerHTML = '<p class="sub">Noch keine Rezepte. Die Spielleitung gibt sie frei, sobald dein Charakter eines findet oder lernt.</p>'; return; }
    const mine = new Set(S.my.prof.map(p=>p.name)), groups = {};
    recipes.forEach(e=>{ const b = e.recipe?.beruf || "Ohne Beruf"; (groups[b] ||= []).push(e); });
    const order = Object.keys(groups).sort((a,b)=>(mine.has(b)-mine.has(a))||a.localeCompare(b,"de"));
    $("#rc").innerHTML = order.map(b=>`<h3>${esc(b)}${mine.has(b)?' <span class="pill ok">dein Beruf</span>':""}</h3><div class="recipes">${groups[b].map(e=>recipeHTML(e,{craft:true})).join("")}</div>`).join("");
    $("#rc").querySelectorAll("[data-craft]").forEach(btn=>btn.onclick=()=>{ const e=recipes.find(x=>x.id===btn.dataset.craft);
      confirmInline($("#rc").querySelector(`[data-cbox="${e.id}"]`), "Jetzt herstellen?", async()=>{ await craft(e); toast(`${e.recipe.ergebnis} hergestellt.`); drawMat(); drawRec(); }); });
  };
  listManager({ root:$("#pf"), kind:"prof", title:"Beruf hinzufügen", empty:"Noch kein Beruf gewählt.",
    fields:[{ k:"name", label:"Beruf", type:"select", options:[...PROFS.haupt.map(p=>[p,p]), ...PROFS.neben.map(p=>[p,p+" (Nebenberuf)"])] },
      { k:"rank", label:"Rang", type:"select", options:RANKS.map(r=>[r,r]), def:"Lehrling" },{ k:"note", label:"Notiz", type:"textarea", rows:2, max:500, ph:"z. B. Lehrmeister, Spezialisierung" }],
    render:x=>`<div class="pmain">${icon("prof")}<div><b>${esc(x.name)}</b> <span class="sub">${esc(x.rank)}</span>${x.note?`<div class="sub">${esc(x.note)}</div>`:""}</div></div>`,
    onChange:drawRec });
  drawMat(); drawRec();
}
