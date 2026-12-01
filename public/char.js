/* Charakter-Helfer: Pflichtangaben (Volk, Klasse, Stufe) und optionaler ausführlicher Helfer.
   Braucht data/levels.js, data/rules.js, data/names.js. */
"use strict";

const AB = [["str","STÄ"],["dex","GES"],["con","KON"],["int","INT"],["wis","WEI"],["cha","CHA"]];
const STD = [15,14,13,12,10,8];
const PB = {8:0,9:1,10:2,11:3,12:4,13:5,14:7,15:9};
const ALIGN = ["","Rechtschaffen gut","Neutral gut","Chaotisch gut","Rechtschaffen neutral","Neutral","Chaotisch neutral","Rechtschaffen böse","Neutral böse","Chaotisch böse"];
const raceName = id => (RACES.find(r=>r[0]===id)||[,""])[1];
const className = id => (CLASS_LIST.find(k=>k[0]===id)||[,""])[1];

function blankChar(){ return { name:"", level:1, race:"", raceOpt:"", cls:"", spec:"", background:"", alignment:"", faction:"",
  method:"std", base:{str:15,dex:14,con:13,int:12,wis:10,cha:8}, bonus:{str:0,dex:0,con:0,int:0,wis:0,cha:0}, lang1:"", lang2:"", look:"", pers:"", story:"" }; }
function normChar(d){ const b=blankChar(); d=d||{}; return {...b,...d, base:{...b.base,...(d.base||{})}, bonus:{...b.bonus,...(d.bonus||{})}}; }
const mod = n => { const m=Math.floor((n-10)/2); return (m>=0?"+":"")+m; };

function charLine(d){
  if(!d) return "";
  d = normChar(d);
  return [d.name, raceName(d.race), className(d.cls)&&(className(d.cls)+(d.level?" "+d.level:"")), specName(d)].filter(Boolean).join(" · ");
}
function specName(d){ const c=CLASSES[d.cls]; return c&&d.spec!==""&&c.specs[+d.spec] ? c.specs[+d.spec][0] : ""; }
function factionOf(d, fallback){
  const f = d.faction || fallback || "";
  if(f==="horde"||f==="Horde") return "Horde"; if(f==="alli"||f==="Allianz") return "Allianz";
  const fx = FACTION_OF[d.race]; return fx && fx!=="wahl" ? fx : "";
}
/* Völker nach Banner: eigene Völker der Fraktion plus die, die sich frei entscheiden können */
const SUB_FACTION = { "Blutelf":"Horde", "Nachtgeborener":"Horde", "Nachtelf":"Allianz", "Leerenelf":"Allianz", "Hochelf":"Allianz", "Huojin":"Horde", "Tushui":"Allianz" };
const subFactionOf = o => { const k = Object.keys(SUB_FACTION).find(k => o.startsWith(k)); return k ? SUB_FACTION[k] : ""; };
function racesFor(fac){ return fac ? RACES.filter(r => FACTION_OF[r[0]]===fac || FACTION_OF[r[0]]==="wahl") : RACES; }
function raceOptionsFor(race, fac){
  const sp = SPECIES[race]; if(!sp) return [];
  let o = sp.options.flatMap(x=>x.includes(":")&&x.includes(",")&&!x.includes("(")?x.split(":")[1].split(",").map(y=>y.trim()):[x]);
  if(race==="pandaren") o = ["Huojin (Horde)","Tushui (Allianz)"];
  return fac ? o.filter(x => { const f = subFactionOf(x); return !f || f===fac; }) : o;
}
function raceFits(race, fac){ return !race || !fac || FACTION_OF[race]===fac || FACTION_OF[race]==="wahl"; }
function calc(d){
  const sp=SPECIES[d.race], c=CLASSES[d.cls], spec=c&&d.spec!==""?c.specs[+d.spec]:null, b=c?BASE[c.base]:null, lvl=Math.max(1,Math.min(20,+d.level||1));
  const tot={}; AB.forEach(([k])=>tot[k]=(+d.base[k]||8)+(+d.bonus[k]||0));
  const prof=2+Math.floor((lvl-1)/4);
  let hp=null; if(b){ const hd=+b.hd.slice(1), cm=Math.floor((tot.con-10)/2); hp=hd+cm+(lvl-1)*(hd/2+1+cm); }
  const feats=c?(LEVELS[d.cls]||[]).filter(r=>r[0]<=lvl):[];
  return {sp,c,spec,b,lvl,tot,prof,hp,feats};
}

/* ---------- Formular ---------- */
function opt(v,label,sel){ return `<option value="${esc(v)}" ${String(v)===String(sel)?"selected":""}>${esc(label)}</option>`; }
function charForm(d, {withHelper=true, open=false, faction=""}={}){
  d = normChar(d);
  const c = CLASSES[d.cls];
  const fac = faction==="horde"||faction==="Horde" ? "Horde" : faction==="alli"||faction==="Allianz" ? "Allianz" : "";
  const own = racesFor(fac).filter(r=>FACTION_OF[r[0]]===fac), free = racesFor(fac).filter(r=>!fac || FACTION_OF[r[0]]!==fac);
  const fits = raceFits(d.race, fac);
  const raceSel = fac
    ? `${!fits?opt(d.race, raceName(d.race)+" (passt nicht zum Banner)", d.race):""}<optgroup label="${fac}">${own.map(r=>opt(r[0],r[1],d.race)).join("")}</optgroup><optgroup label="Beide Fraktionen">${free.map(r=>opt(r[0],r[1],d.race)).join("")}</optgroup>`
    : RACES.map(r=>opt(r[0],r[1],d.race)).join("");
  const ropts = raceOptionsFor(d.race, fac);
  return `<div class="cgrid">
   <div><label for="c-name">Name des Charakters <span class="sub">(optional)</span></label><input type="text" id="c-name" data-k="name" value="${esc(d.name)}" maxlength="80"></div>
   <div><label for="c-level">Stufe *</label><input type="number" id="c-level" data-k="level" min="1" max="20" value="${esc(d.level||1)}" required></div>
   <div><label for="c-race">Volk *</label><select id="c-race" data-k="race" required>${opt("","– Volk wählen –",d.race)}${raceSel}</select>${fac?`<p class="sub" style="margin:4px 0 0">Zur Wahl stehen die Völker der ${fac} und die, die sich frei einer Seite anschließen.</p>`:""}</div>
   <div><label for="c-cls">Klasse *</label><select id="c-cls" data-k="cls" required>${opt("","– Klasse wählen –",d.cls)}${CLASS_LIST.map(k=>opt(k[0],k[1],d.cls)).join("")}</select></div>
   <div><label for="c-spec">Spezialisierung</label><select id="c-spec" data-k="spec">${opt("","– offen –",d.spec)}${c?c.specs.map((s,i)=>opt(i,s[0],d.spec)).join(""):""}</select></div>
   ${ropts.length?`<div><label for="c-ropt">Linie / Herkunft</label><select id="c-ropt" data-k="raceOpt">${opt("","– offen –",d.raceOpt)}${ropts.map(o=>opt(o,o,d.raceOpt)).join("")}</select></div>`:"<div></div>"}
  </div>
  ${!fits?`<p class="hint warn">${esc(raceName(d.race))} gehört nicht zur ${fac}. Bitte wähle ein anderes Volk oder sprich das mit der Spielleitung ab.</p>`:""}
  ${c&&c.hero&&(+d.level||1)<3?`<p class="hint warn">${esc(className(d.cls))} ist eine Heldenklasse und startet normalerweise erst ab Stufe 3. Sprich das mit der Spielleitung ab.</p>`:""}
  ${c&&c.restrict?`<p class="hint">${c.restrict}</p>`:""}
  ${withHelper?`<details class="drop" id="helper" ${open?"open":""}><summary><span class="dt">Ausführlicher Charakter-Helfer</span><span class="sub">optional · Werte, Hintergrund, Sprachen, Geschichte</span><span class="chev" aria-hidden="true"></span></summary>
   <div class="drop-in"><div class="builder"><div class="stack">
    <fieldset><legend>Hintergrund</legend><div class="cgrid">
      <div><label for="c-bg">Hintergrund (Player's Handbook)</label><input type="text" id="c-bg" data-k="background" value="${esc(d.background)}" placeholder="z. B. Soldat, Gelehrter"></div>
      <div><label for="c-al">Gesinnung</label><select id="c-al" data-k="alignment">${ALIGN.map(a=>opt(a,a||"– offen –",d.alignment)).join("")}</select></div></div></fieldset>
    <fieldset><legend>Attributswerte</legend>
      <label for="c-method">Methode</label><select id="c-method" data-k="method">${[["std","Standardreihe (15, 14, 13, 12, 10, 8)"],["pb","Punktekauf (27 Punkte)"],["roll","Gewürfelt / frei eintragen"]].map(m=>opt(m[0],m[1],d.method)).join("")}</select>
      <div class="stats">${AB.map(([k,l])=>`<div class="stat"><b>${l}</b>${
        d.method==="std"?`<select data-base="${k}" aria-label="${l} Grundwert">${STD.map(n=>opt(n,n,d.base[k])).join("")}</select>`:
        d.method==="pb"?`<select data-base="${k}" aria-label="${l} Grundwert">${Object.keys(PB).map(n=>opt(n,n,d.base[k])).join("")}</select>`:
        `<input type="number" min="3" max="20" data-base="${k}" value="${esc(d.base[k])}" aria-label="${l} Grundwert">`}
        <select data-bonus="${k}" aria-label="${l} Bonus aus dem Hintergrund">${[0,1,2].map(n=>opt(n,"+"+n,d.bonus[k])).join("")}</select></div>`).join("")}</div>
      <p class="sub" id="statmsg"></p><p class="sub">Bonus aus dem Hintergrund: +2 und +1 oder dreimal +1.</p></fieldset>
    <fieldset><legend>Sprachen</legend><div class="cgrid">${["lang1","lang2"].map((n,i)=>{ const f=factionOf(d); const L=LANGS[f]||[...new Set([...LANGS.Allianz,...LANGS.Horde])];
      return `<div><label for="c-${n}">Zusätzliche Sprache ${i+1}</label><select id="c-${n}" data-k="${n}">${opt("","– wählen –",d[n])}${L.map(x=>opt(x,x,d[n])).join("")}</select></div>`;}).join("")}</div></fieldset>
    <fieldset><legend>Persönlichkeit</legend>
      <label for="c-look">Aussehen</label><textarea id="c-look" data-k="look" rows="2">${esc(d.look)}</textarea>
      <label for="c-pers">Persönlichkeit, Ideale, Bindungen, Makel</label><textarea id="c-pers" data-k="pers" rows="3">${esc(d.pers)}</textarea>
      <label for="c-story">Hintergrundgeschichte</label><textarea id="c-story" data-k="story" rows="6">${esc(d.story)}</textarea></fieldset>
   </div><aside class="summary" id="summary" aria-live="polite"></aside></div></div></details>`:""}`;
}
function summaryHTML(d, fallbackFaction){
  d = normChar(d); const x = calc(d); const fac = factionOf(d, fallbackFaction);
  let msg="";
  if(d.method==="std"){ const used=AB.map(([k])=>+d.base[k]).sort((a,b)=>b-a).join(); if(used!==STD.join()) msg="Jeder Wert der Standardreihe nur einmal."; }
  if(d.method==="pb"){ const cost=AB.reduce((s,[k])=>s+(PB[d.base[k]]??0),0); msg=`Punktekauf: ${cost} von 27${cost>27?" – zu viele!":""}`; }
  if(AB.reduce((s,[k])=>s+(+d.bonus[k]||0),0)>3) msg+=" Hintergrund-Bonus: höchstens +3.";
  return {msg, html:`<h3>Für deinen Bogen</h3>
   <dl class="kv"><dt>Volk</dt><dd>${esc(raceName(d.race))||"–"}${d.raceOpt?" · "+esc(d.raceOpt):""}</dd>
   <dt>Klasse</dt><dd>${x.c?esc(className(d.cls))+" "+x.lvl:"–"}${x.spec?" · "+esc(x.spec[0]):""}</dd>
   ${x.c?`<dt>Im PHB</dt><dd>${BASE_DE[x.c.base]}${x.spec?(x.lvl>=3?" · ":" · ab Stufe 3: ")+esc(x.spec[1]):""}</dd>`:""}
   <dt>Fraktion</dt><dd>${fac||"–"}</dd></dl>
   <div class="abil">${AB.map(([k,l])=>`<div><span>${l}</span><b>${x.tot[k]}</b><i>${mod(x.tot[k])}</i></div>`).join("")}</div>
   <dl class="kv">${x.b?`<dt>Trefferpunkte</dt><dd>${x.hp} <span class="sub">(Ø)</span></dd><dt>Trefferwürfel</dt><dd>${x.lvl}${x.b.hd}</dd><dt>Rettungswürfe</dt><dd>${x.b.saves}</dd><dt>Rüstung</dt><dd>${x.b.armor}</dd>`:""}
   <dt>Übungsbonus</dt><dd>+${x.prof}</dd>${x.sp?`<dt>Größe</dt><dd>${x.sp.size}</dd><dt>Bewegung</dt><dd>${x.sp.speed}</dd><dt>Start-Ruf</dt><dd>${x.sp.renown}</dd>`:""}
   ${x.c&&x.c.renown?`<dt>Ruf-Bonus</dt><dd>${x.c.renown}</dd>`:""}
   <dt>Sprachen</dt><dd>${fac==="Horde"?"Orcisch":fac==="Allianz"?"Gemeinsprache":"Grundsprache"}${d.lang1?", "+esc(d.lang1):""}${d.lang2?", "+esc(d.lang2):""}</dd></dl>
   ${x.sp?`<h4>Volksmerkmale</h4><ul class="tight">${x.sp.traits.map(t=>`<li><b>${t[0]}</b>: ${t[1]}</li>`).join("")}</ul>`:""}
   ${x.spec?`<h4>Empfehlung ${esc(x.spec[0])}</h4><p class="sub">${x.spec[2]}${x.spec[3]?"<br>"+x.spec[3]:""}<br>Talente: ${x.spec[4]}</p>`:""}
   ${x.feats.length?`<h4>Klassenmerkmale bis Stufe ${x.lvl}</h4><ul class="tight">${x.feats.map(r=>`<li>${r[0]}: ${r[1]}${x.c.notes[r[1]]||r[2]?' <span class="pill wow">WoW</span>':""}</li>`).join("")}</ul>`:""}
   <p class="sub">Regeltexte: WoW-Buch Kap. 1–2 und Player's Handbook.</p>`};
}
/* Formular verdrahten: hält d aktuell und zeichnet bei Bedarf neu */
function bindCharForm(root, d, fallbackFaction, onChange){
  d = normChar(d);
  const fac = () => factionOf(d, fallbackFaction);
  const redraw = () => { const open = root.querySelector("#helper")?.open; root.innerHTML = charForm(d, {open, faction: fac()}); fill(); };
  const fill = () => { const s=root.querySelector("#summary"); if(s){ const r=summaryHTML(d, fallbackFaction); s.innerHTML=r.html; const m=root.querySelector("#statmsg"); if(m) m.textContent=r.msg; } };
  root.addEventListener("input", ev => {
    const t = ev.target;
    if(t.dataset.k){ d[t.dataset.k] = t.dataset.k==="level" ? Math.max(1,Math.min(20,parseInt(t.value)||1)) : t.value; }
    if(t.dataset.base){ d.base[t.dataset.base] = parseInt(t.value)||8; }
    if(t.dataset.bonus){ d.bonus[t.dataset.bonus] = parseInt(t.value)||0; }
    if(t.dataset.k==="cls") d.spec="";
    if(t.dataset.k==="race") d.raceOpt="";
    if(t.dataset.k==="method") d.base = d.method==="pb" ? {str:8,dex:8,con:8,int:8,wis:8,cha:8} : d.method==="std" ? {str:15,dex:14,con:13,int:12,wis:10,cha:8} : d.base;
    if(["race","cls","method"].includes(t.dataset.k) || (t.dataset.k==="level" && CLASSES[d.cls]?.hero)) { const f=document.activeElement?.id; redraw(); if(f) root.querySelector("#"+f)?.focus(); }
    else fill();
    onChange && onChange(d);
  });
  // Ein gespeichertes Linien-Detail, das nicht mehr zum Banner passt, wird verworfen
  if(d.raceOpt && !raceOptionsFor(d.race, fac()).includes(d.raceOpt)) d.raceOpt = "";
  root.innerHTML = charForm(d, {faction: fac()}); fill();
  return { get: () => d, fits: () => raceFits(d.race, fac()) };
}

/* ---------- Druckbarer Charakterbogen ----------
   Eigene Gestaltung nach dem Aufbau des D&D-Charakterbogens 2024 (Fertigkeiten unter den Attributen,
   Heldenhafte Inspiration, Einstimmung, Münzen, Zauberliste). Werte, die der Helfer kennt, sind vorausgefüllt,
   alles andere bleibt zum Ausfüllen mit dem Stift frei. */
const SKILLS = { str:["Athletik"], dex:["Akrobatik","Fingerfertigkeit","Heimlichkeit"], con:[],
  int:["Arkane Kunde","Geschichte","Nachforschungen","Naturkunde","Religion"],
  wis:["Heilkunde","Mit Tieren umgehen","Motiv erkennen","Überlebenskunst","Wahrnehmung"],
  cha:["Auftreten","Einschüchtern","Täuschen","Überzeugen"] };
const AB_LONG = { str:"Stärke", dex:"Geschicklichkeit", con:"Konstitution", int:"Intelligenz", wis:"Weisheit", cha:"Charisma" };
function sheetHTML(d, { player="", faction="", notes="", items=[] } = {}){
  d = normChar(d); const x = calc(d); const fac = factionOf(d, faction) || (faction==="offen" ? "offen" : "");
  const m = k => Math.floor((x.tot[k]-10)/2), sg = n => (n>=0?"+":"")+n;
  const saves = x.b ? x.b.saves.split(",").map(s=>s.trim()) : [];
  const f = (label, val="", cls="") => `<div class="sf ${cls}"><div class="sv">${val?esc(String(val)):"&nbsp;"}</div><div class="sl">${label}</div></div>`;
  const box = (label, val="", cls="") => `<div class="sbox ${cls}"><div class="sl">${label}</div><div class="sv">${val?esc(String(val)):"&nbsp;"}</div></div>`;
  const lines = n => Array.from({length:n},()=>'<div class="sline"></div>').join("");
  const abil = AB.map(([k])=>{ const sv = saves.includes(AB_LONG[k]);
    return `<div class="sab"><div class="sab-h"><b>${AB_LONG[k]}</b><span class="sab-mod">${sg(m(k))}</span><span class="sab-sc">${x.tot[k]}</span></div>
      <div class="srow"><span class="sck ${sv?"on":""}"></span>Rettungswurf<span class="sn">${sg(m(k)+(sv?x.prof:0))}</span></div>
      ${SKILLS[k].map(s=>`<div class="srow"><span class="sck"></span>${s}<span class="sn">${sg(m(k))}</span></div>`).join("")}</div>`; }).join("");
  const traits = x.sp ? x.sp.traits.map(t=>`<li><b>${esc(t[0])}</b>: ${t[1]}</li>`).join("") : "";
  const feats = x.feats.map(r=>`<li><b>${r[0]}</b> ${esc(r[1])}</li>`).join("");
  const lang = [fac==="Horde"?"Orcisch":fac==="Allianz"?"Gemeinsprache":"", d.lang1, d.lang2].filter(Boolean).map(esc).join(", ");
  const inv = items.length ? `<ul class="tight">${items.map(i=>`<li>${i.qty>1?i.qty+"× ":""}${esc(i.name)}${i.equipped?" (angelegt)":""}</li>`).join("")}</ul>${lines(4)}` : lines(9);
  return `<div class="csheet">
  <section class="spage">
    <header class="shead">
      <div class="sname">${f("Name des Charakters", d.name, "big")}${f("Spieler/in", player)}</div>
      <div class="sgrid4">${f("Volk", [raceName(d.race), d.raceOpt].filter(Boolean).join(" · "))}${f("Klasse", className(d.cls))}${f("Spezialisierung", x.spec?x.spec[0]:"")}${f("Stufe", x.lvl)}
        ${f("Hintergrund", d.background)}${f("Gesinnung", d.alignment)}${f("Banner", fac==="offen"?"noch offen":fac)}${f("Erfahrungspunkte")}</div>
    </header>
    <div class="scombat">${box("Rüstungsklasse","","shield")}${box("Initiative", sg(m("dex")))}${box("Bewegung", x.sp?x.sp.speed.replace(/ \(.*\)/,""):"")}${box("Größe", x.sp?x.sp.size.replace(/ \(.*\)/,""):"")}${box("Übungsbonus", "+"+x.prof)}${box("Passive Wahrnehmung", 10+m("wis"))}${box("Heldenhafte Inspiration","","insp")}</div>
    <div class="shp">${box("Trefferpunkte (max.)", x.hp!==null?x.hp:"")}${box("Aktuelle TP")}${box("Temporäre TP")}${box("Trefferwürfel", x.b?x.lvl+x.b.hd:"")}${box("Todesrettungswürfe","✓ ○○○  ✗ ○○○")}</div>
    <div class="scols">
      <div class="sabil">${abil}<p class="shint">Kästchen ankreuzen, wenn du geübt bist, und dann den Übungsbonus (+${x.prof}) dazurechnen.</p></div>
      <div class="sright">
        <div class="sblock"><h3>Waffen und Schadenszauber</h3><table class="stab"><thead><tr><th>Name</th><th>Angriff / SG</th><th>Schaden und Art</th><th>Notizen</th></tr></thead><tbody>${"<tr><td></td><td></td><td></td><td></td></tr>".repeat(6)}</tbody></table></div>
        <div class="sblock"><h3>Klassenmerkmale</h3>${feats?`<ul class="tight">${feats}</ul>`:lines(6)}</div>
        <div class="sblock"><h3>Volksmerkmale</h3>${traits?`<ul class="tight">${traits}</ul>`:lines(4)}</div>
        <div class="sblock two"><div><h3>Übung mit Rüstung und Waffen</h3><p>${x.b?esc(x.b.armor):""}</p>${lines(2)}</div><div><h3>Sprachen und Werkzeuge</h3><p>${lang}</p>${lines(2)}</div></div>
        <div class="sblock"><h3>Talente</h3>${lines(3)}</div>
      </div>
    </div>
  </section>
  <section class="spage">
    <div class="scols even">
      <div>
        <div class="sblock"><h3>Aussehen</h3>${d.look?md(d.look):lines(4)}</div>
        <div class="sblock"><h3>Persönlichkeit</h3>${d.pers?md(d.pers):lines(4)}</div>
        <div class="sblock"><h3>Hintergrundgeschichte</h3>${d.story?md(d.story):lines(7)}</div>
        <div class="sblock"><h3>Notizen</h3>${notes?md(notes):lines(5)}</div>
      </div>
      <div>
        <div class="sblock"><h3>Ausrüstung</h3>${inv}</div>
        <div class="sblock"><h3>Einstimmung auf magische Gegenstände</h3><div class="sline">1.</div><div class="sline">2.</div><div class="sline">3.</div></div>
        <div class="sblock"><h3>Münzen</h3><div class="scoins">${["KM","SM","EM","GM","PM"].map(c=>box(c)).join("")}</div></div>
        <div class="sblock"><h3>Zauberwirken</h3><div class="scoins">${box("Attribut")}${box("Modifikator")}${box("Zauber-SG")}${box("Zauberangriff")}</div>
          <p class="shint">Zauberplätze je Grad: 1 ☐☐☐☐ · 2 ☐☐☐ · 3 ☐☐☐ · 4 ☐☐☐ · 5 ☐☐☐ · 6 ☐☐ · 7 ☐☐ · 8 ☐ · 9 ☐</p>
          <table class="stab spells"><thead><tr><th>Grad</th><th>Zaubertrick / Zauber</th><th>K / R / M</th><th>Notizen</th></tr></thead><tbody>${"<tr><td></td><td></td><td></td><td></td></tr>".repeat(12)}</tbody></table></div>
      </div>
    </div>
    <p class="sfoot">Chronik von Azeroth · Charakterbogen für D&amp;D World of Warcraft und das Player's Handbook (2024). Eigene Gestaltung nach dem Aufbau des offiziellen Bogens.</p>
  </section></div>`;
}
