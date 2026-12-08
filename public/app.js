/* Chronik von Azeroth – Oberfläche für Spielleitung und Spielende */
"use strict";

const CATS = [
  ["kampagne","Kampagne & Sessions"],["npc","Persönlichkeiten"],["ort","Orte"],["fraktion","Fraktionen"],
  ["gegenstand","Gegenstände"],["rezept","Rezepte"],["lore","Geschichte & Lore"],["regeln","Regeln"],["sonstiges","Sonstiges"]
];
// Kampagne & Sessions ist Material der Spielleitung und erscheint nicht im Wiki der Spielenden
const wikiCats = asEmail => S.me?.isDM && !asEmail ? CATS : CATS.filter(c => c[0] !== "kampagne");
// Abschaltbare Funktionen. Charaktererstellung ist stillgelegt; auf true setzen, um sie wieder einzuschalten.
// Der Charakterbogen ist ein freischaltbarer Inhalt (Eintrag „Charakterbogen“, ID feature-charakter); der Server meldet, ob er freigegeben ist.
const FEATURES = { get charCreator(){ return !!S.me?.features?.charCreator; }, onboarding: false };
const PLAYER_START = () => "#/wiki";
const catName = c => (CATS.find(x => x[0] === c) || [c, c])[1];
const $ = s => document.querySelector(s);
const main = $("#main");
const S = { me: null, ov: null };

/* ---------- Hilfen ---------- */
function esc(s){return String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function toast(msg){const t=$("#toast"); t.textContent=msg; t.classList.add("on"); clearTimeout(toast.t); toast.t=setTimeout(()=>t.classList.remove("on"),3800);}
function when(ts){ if(!ts) return "–"; const d=new Date(ts); return d.toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit",year:"numeric"})+", "+d.toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"}); }
async function api(path, method="GET", body){
  const res = await fetch("/api/"+path, { method, headers: body!==undefined ? {"content-type":"application/json"} : {}, body: body!==undefined ? JSON.stringify(body) : undefined, credentials:"same-origin" });
  let data = {}; try { data = await res.json(); } catch(e) {}
  if(!res.ok){ const e = new Error(data.error || ("Fehler "+res.status)); e.status=res.status; throw e; }
  return data;
}
function md(src){ // kleiner, sicherer Markdown-Leser: zuerst alles maskieren
  const inline = t => t.replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/(^|[^*])\*(?!\s)(.+?)\*/g,"$1<i>$2</i>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,'<a href="$2" rel="noopener noreferrer" target="_blank">$1</a>');
  const IMG = /!\[([^\]]*)\]\(bild:([A-Za-z0-9_-]{1,64})\)/g, IMGLINE = /^!\[[^\]]*\]\(bild:[A-Za-z0-9_-]{1,64}\)\s*$/;
  const imgTag = (alt,id) => `<img src="/api/images/${id}" alt="${alt}" loading="lazy">`;
  const block = b => {
    const L = b.split("\n").filter((l,i,a)=>l.trim()!==""||(i>0&&i<a.length-1));
    if(!L.length) return "";
    const h = L[0].match(/^(#{2,3})\s+(.*)$/);
    if(h) return `<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`+(L.length>1?block(L.slice(1).join("\n")):"");
    if(L.every(l=>IMGLINE.test(l))) return L.map(l=>l.replace(IMG,(m,alt,id)=>`<figure class="img">${imgTag(alt,id)}${alt?`<figcaption>${alt}</figcaption>`:""}</figure>`)).join("");
    const withImg = t => inline(t.replace(IMG,(m,alt,id)=>imgTag(alt,id)));
    if(L.every(l=>/^\s*-\s/.test(l))) return "<ul>"+L.map(l=>`<li>${withImg(l.replace(/^\s*-\s/,""))}</li>`).join("")+"</ul>";
    if(L.length>1&&L.every(l=>/^\s*\|.*\|\s*$/.test(l))){ // einfache Tabelle: | a | b |, zweite Zeile |---|---|
      const cells = l => l.trim().slice(1,-1).split("|").map(c=>c.trim());
      const rows = L.filter(l=>!/^\s*\|[\s:|-]+\|\s*$/.test(l)).map(cells), head = /^\s*\|[\s:|-]+\|\s*$/.test(L[1]||"") ? rows.shift() : null;
      return `<div class="tbl"><table>${head?`<thead><tr>${head.map(c=>`<th>${inline(c)}</th>`).join("")}</tr></thead>`:""}<tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${withImg(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`; }
    if(L.every(l=>/^&gt;\s?/.test(l))) return `<blockquote>${withImg(L.map(l=>l.replace(/^&gt;\s?/,"")).join("<br>"))}</blockquote>`;
    // gemischte Blöcke: Liste, Bild und Text nacheinander
    const i = L.findIndex(l=>/^\s*-\s/.test(l)||IMGLINE.test(l)||/^#{2,3}\s/.test(l));
    if(i>0) return block(L.slice(0,i).join("\n"))+block(L.slice(i).join("\n"));
    if(i===0){ const j=L.findIndex((l,k)=>k>0&&!(IMGLINE.test(L[0])?IMGLINE.test(l):/^\s*-\s/.test(l))); if(j>0) return block(L.slice(0,j).join("\n"))+block(L.slice(j).join("\n")); }
    return `<p>${withImg(L.join("<br>"))}</p>`;
  };
  return esc(src||"").replace(/\r/g,"").split(/\n\s*\n/).map(block).join("");
}
function visPill(e, chapters){
  if(e.vis==="all") return `<span class="pill all">Für alle</span>`;
  if(e.vis==="chapter"){ const c=(chapters||[]).find(x=>x.id===e.chapter_id); return c&&c.unlocked?`<span class="pill ch-on">${esc(c.title)} · frei</span>`:`<span class="pill ch-off">${esc(c?c.title:"Kapitel")} · gesperrt</span>`; }
  if(e.vis==="players") return `<span class="pill pl">Ausgewählte</span>`;
  return `<span class="pill dm">Nur DM</span>`;
}
const statusPill = s => `<span class="pill ${s}">${({pending:"wartet",active:"aktiv",blocked:"gesperrt"})[s]||s}</span>`;
function setNav(){
  const h = location.hash || "#/";
  const items = [];
  if(S.me?.user?.status==="active" || S.me?.isDM){
    // Spielende navigieren über das Logo (→ Mein Abenteuer) und die Kacheln dort; die Spielleitung behält das Wiki-Menü
    if(S.me?.isDM) items.push(["wiki"],["#/karte","Karte"]);
  }
  if(S.me?.isDM && S.live) items.push([`#/dm/session/${S.live.id}/live`, `● Live${S.live.active?": "+esc(S.live.active.length>18?S.live.active.slice(0,17)+"…":S.live.active):""}`, "live"]);
  if(S.me?.isDM){ items.push(["sep"],["#/dm/sessions","Sessions","dm"],["#/dm/tisch","Spieltisch"],["#/dm/eintraege","Einträge"],["#/dm/kapitel","Kapitel"],["#/dm/spieler","Spielende"],["#/dm/posteingang","Posteingang"+(S.inboxNew?` (${S.inboxNew})`:"")],["#/dm/texte","Texte"],["#/dm/design","Design"]); }
  const br=document.querySelector(".brand"); if(br){ br.setAttribute("href", S.me?.isDM ? "#/dm" : "#/"); br.title = S.me?.isDM ? "DM-Übersicht" : S.me ? "Mein Abenteuer" : ""; }
  const wikiOn = h.startsWith("#/wiki") || h.startsWith("#/eintrag/");
  const wikiDD = `<div class="navdd"><button type="button" class="ddbtn ${wikiOn?"on":""}" id="wikibtn" aria-expanded="false" aria-controls="wikimenu">Wiki <span aria-hidden="true">▾</span></button>
    <div class="ddmenu" id="wikimenu" hidden><a href="#/wiki" class="${h==="#/wiki"?"on":""}">Alle Einträge</a>${wikiCats().map(c=>`<a href="#/wiki/${c[0]}" class="${h.startsWith("#/wiki/"+c[0])?"on":""}">${c[1]}</a>`).join("")}</div></div>`;
  $("#topnav").innerHTML = items.map(i=> i[0]==="sep" ? '<span class="sep" aria-hidden="true"></span>' : i[0]==="wiki" ? wikiDD :
    `<a href="${i[0]}" class="${(i[2]==="live"?h===i[0]:(h===i[0]||(i[0]!=="#/"&&i[0]!=="#/dm"&&h.startsWith(i[0]))||(i[0]==="#/dm/sessions"&&h.startsWith("#/dm/session/")&&!h.endsWith("/live"))))?"on":""} ${i[2]||""}">${i[1]}</a>`).join("");
  document.body.classList.remove("navopen"); $("#menubtn").setAttribute("aria-expanded","false");
  const wb=$("#wikibtn"); if(wb){ const wm=$("#wikimenu");
    const setDD = open => { wm.hidden=!open; wb.setAttribute("aria-expanded", open?"true":"false"); };
    wb.onclick = ev => { ev.stopPropagation(); setDD(wm.hidden); };
    wm.onclick = () => setDD(false);
    if(!S.ddBound){ S.ddBound=true;
      document.addEventListener("click", ev=>{ const m=$("#wikimenu"); if(m && !m.hidden && !ev.target.closest(".navdd")){ m.hidden=true; $("#wikibtn")?.setAttribute("aria-expanded","false"); } });
      document.addEventListener("keydown", ev=>{ if(ev.key==="Escape"){ const m=$("#wikimenu"); if(m && !m.hidden){ m.hidden=true; $("#wikibtn")?.setAttribute("aria-expanded","false"); $("#wikibtn")?.focus(); } } }); } }
  const langBtn = `<button type="button" class="langbtn" id="langbtn" title="${I18N.lang==="en"?"Auf Deutsch umstellen":"Switch to English"}" aria-label="${I18N.lang==="en"?"Auf Deutsch umstellen":"Switch to English"}"><span aria-hidden="true">🌐</span> ${I18N.lang==="en"?"DE":"EN"}</button>`;
  const appBtn = (typeof PWA!=="undefined" && PWA.prompt && !PWA.standalone) ? `<button type="button" class="langbtn appbtn" id="appbtn" title="Als App auf diesem Gerät installieren">📲 App installieren</button>` : "";
  $("#who").innerHTML = appBtn + langBtn + (S.me ? `<a href="#/konto" class="${h==="#/konto"?"on":""}" title="Konto und Passwort">${S.me.isDM?"Spielleitung":esc(S.me.user?.name||S.me.email)}</a><a href="#" id="logout">Abmelden</a>`
    : (h==="#/anmelden" ? "" : `<a href="#/anmelden">Anmelden</a>`));
  $("#langbtn").onclick = () => I18N.toggle();
  if($("#appbtn")) $("#appbtn").onclick = async () => { if(await PWA.install()) toast("Die Chronik ist jetzt als App installiert."); };
  if(!setNav.pwaBound){ setNav.pwaBound = true; document.addEventListener("pwa-installable", () => setNav()); }
  const lo=$("#logout"); if(lo) lo.onclick = ev => { ev.preventDefault(); logout(); };
  $("#menubtn").hidden = !items.length && !$("#who").innerHTML;
}

/* ---------- Start & Registrierung ---------- */
async function boot(){
  const txLoad = TX.load();
  try { S.me = await api("me"); }
  catch(e){
    if(e.status!==401){ main.innerHTML = `<div class="banner warn"><b>Die Chronik ist nicht erreichbar.</b><br>${esc(e.message)}</div>`; return; }
    S.me = null; // nicht angemeldet: Einstieg oder Anmeldung
  }
  await txLoad;
  window.addEventListener("hashchange", route);
  if(S.me?.isDM && (!location.hash || location.hash==="#/")) { location.hash="#/dm"; return; }
  if(S.me && !S.me.isDM && !location.hash) { location.hash=PLAYER_START(); return; }
  route();
}
async function logout(){
  if(typeof stopMusic==="function") stopMusic();
  if(S.me?.via==="access"){ location.href="/cdn-cgi/access/logout"; return; }
  try{ await api("auth/logout","POST",{}); }catch(e){}
  S.me=null; location.hash="#/anmelden"; route();
}
async function afterLogin(){
  S.me = await api("me"); S.ov=null;
  try{ sessionStorage.removeItem("ob"); }catch(e){}
  document.body.classList.remove("onboarding");
  if(!S.me.isDM && !S.me.user?.faction){ OB.stage = "welcome"; OB.faction = ""; obSave(); }
  const target = S.me.isDM ? "#/dm" : PLAYER_START();
  if(location.hash===target) route(); else location.hash = target;
}
/* ---------- Anmelden und Konto ---------- */
function viewAuth(mode){
  document.body.classList.add("onboarding");
  const signup = mode!=="login";
  main.innerHTML = `<section class="hero"><canvas id="stars" aria-hidden="true"></canvas><div class="hero-in"><p class="kicker">Chronik von Azeroth</p>
     <h1 class="big">${T("auth.title")}</h1>
     <div class="hero-text">${TM("auth.text")}</div></div></section>
   <div class="tabs narrow" role="tablist"><a role="tab" href="#/registrieren" aria-selected="${signup}" class="${signup?"on":""}">Konto anlegen</a><a role="tab" href="#/anmelden" aria-selected="${!signup}" class="${signup?"":"on"}">Anmelden</a></div>
   <form id="auth" class="card regform narrow" novalidate>
    ${signup?`<label for="a-name">Spielername *</label><input type="text" id="a-name" required autocomplete="given-name" maxlength="60">`:""}
    <label for="a-mail">E-Mail *</label><input type="email" id="a-mail" required autocomplete="username" maxlength="254">
    <label for="a-pw">Passwort *${signup?' <span class="sub">(mindestens 10 Zeichen)</span>':""}</label><input type="password" id="a-pw" required autocomplete="${signup?"new-password":"current-password"}" maxlength="200">
    ${signup?`<label for="a-pw2">Passwort wiederholen *</label><input type="password" id="a-pw2" required autocomplete="new-password" maxlength="200">`:""}
    <p class="err" id="a-err" role="alert"></p>
    <div class="spread"><span></span><button class="btn big" type="submit">${signup?"Konto anlegen":"Anmelden"}</button></div>
    ${signup?"":`<p class="sub">Passwort vergessen? Sag der Spielleitung Bescheid. Sie kann dir ein neues erzeugen.</p>`}
   </form>`;
  drawStars();
  $("#auth").onsubmit = async ev => { ev.preventDefault();
    const email=$("#a-mail").value.trim(), password=$("#a-pw").value, err=$("#a-err");
    const btn=$("#auth button[type=submit]");
    if(signup){
      const name=$("#a-name").value.trim();
      if(!name||!email){ err.textContent="Bitte gib deinen Spielernamen und deine E-Mail an."; return; }
      if(password.length<10){ err.textContent="Das Passwort braucht mindestens 10 Zeichen."; return; }
      if(password!==$("#a-pw2").value){ err.textContent="Die beiden Passwörter stimmen nicht überein."; return; }
      btn.disabled=true;
      try{ await api("auth/signup","POST",{email,password,name}); toast("Konto angelegt."); await afterLogin(); }
      catch(e){ err.textContent=e.message; btn.disabled=false; }
    } else {
      if(!email||!password){ err.textContent="Bitte gib E-Mail und Passwort ein."; return; }
      btn.disabled=true;
      try{ await api("auth/login","POST",{email,password}); await afterLogin(); }
      catch(e){ err.textContent=e.message; btn.disabled=false; $("#a-pw").select(); }
    }
  };
  (signup?$("#a-name"):$("#a-mail")).focus();
}
function viewDmSetup(){
  document.body.classList.add("onboarding");
  main.innerHTML = `<section class="hero"><canvas id="stars" aria-hidden="true"></canvas><div class="hero-in"><p class="kicker">Chronik von Azeroth</p><h1>Zugang der Spielleitung</h1><p>Lege einmalig das Passwort für deine DM-Adresse fest.</p></div></section>
   <form id="setup" class="card regform narrow" novalidate>
    <label for="s-mail">DM-E-Mail</label><input type="email" id="s-mail" required autocomplete="username" maxlength="254">
    <label for="s-pw">Passwort (mindestens 10 Zeichen)</label><input type="password" id="s-pw" required autocomplete="new-password" maxlength="200">
    <label for="s-pw2">Passwort wiederholen</label><input type="password" id="s-pw2" required autocomplete="new-password" maxlength="200">
    <p class="err" id="s-err" role="alert"></p>
    <div class="spread"><a href="#/anmelden">Zur Anmeldung</a><button class="btn big" type="submit">Zugang anlegen</button></div>
    <p class="sub">Das geht nur für die hinterlegte DM-Adresse und nur, solange dafür noch kein Passwort existiert.</p>
   </form>`;
  drawStars();
  $("#setup").onsubmit = async ev => { ev.preventDefault();
    const email=$("#s-mail").value.trim(), pw=$("#s-pw").value;
    if(pw.length<10){ $("#s-err").textContent="Das Passwort braucht mindestens 10 Zeichen."; return; }
    if(pw!==$("#s-pw2").value){ $("#s-err").textContent="Die beiden Passwörter stimmen nicht überein."; return; }
    try{ await api("auth/signup","POST",{email, password:pw, name:"Spielleitung"}); toast("Zugang angelegt."); await afterLogin(); }
    catch(e){ $("#s-err").textContent=e.message; }
  };
}
function viewAccount(){
  const needCurrent = S.me.hasPassword && S.me.via==="session";
  main.innerHTML = `<h1>Dein Konto</h1><p class="sub">Angemeldet als <b>${esc(S.me.email)}</b>${S.me.user?.name?` · ${esc(S.me.user.name)}`:""}</p>
   <form id="pwf" class="card narrow" novalidate><h2>${S.me.hasPassword?"Passwort ändern":"Passwort festlegen"}</h2>
    ${S.me.hasPassword?"":`<p class="sub">Mit einem Passwort meldest du dich künftig direkt mit E-Mail und Passwort an und bleibst 30 Tage angemeldet.</p>`}
    ${needCurrent?`<label for="p-old">Bisheriges Passwort</label><input type="password" id="p-old" autocomplete="current-password" maxlength="200">`:""}
    <input type="email" value="${esc(S.me.email)}" autocomplete="username" hidden readonly>
    <label for="p-new">Neues Passwort (mindestens 10 Zeichen)</label><input type="password" id="p-new" autocomplete="new-password" minlength="10" maxlength="200">
    <label for="p-new2">Neues Passwort wiederholen</label><input type="password" id="p-new2" autocomplete="new-password" maxlength="200">
    <p class="err" id="p-err" role="alert"></p>
    <div class="spread"><span class="sub">Andere Geräte werden dabei abgemeldet.</span><button class="btn" type="submit">Speichern</button></div>
   </form>
   <div class="row" style="margin-top:14px"><button class="btn ghost" id="lo2">Abmelden</button></div>`;
  $("#lo2").onclick = logout;
  $("#pwf").onsubmit = async ev => { ev.preventDefault();
    const pw=$("#p-new").value, pw2=$("#p-new2").value;
    if(pw.length<10){ $("#p-err").textContent="Das Passwort braucht mindestens 10 Zeichen."; return; }
    if(pw!==pw2){ $("#p-err").textContent="Die beiden Passwörter stimmen nicht überein."; return; }
    try{ await api("auth/password","POST",{password:pw, current: needCurrent?$("#p-old").value:undefined});
      S.me.hasPassword=true; toast("Passwort gespeichert."); viewAccount(); }
    catch(e){ $("#p-err").textContent=e.message; }
  };
}
/* ---------- Einstieg: Willkommen → Story → Banner → Charakter ---------- */
const OB = { stage: "welcome", faction: "" };
// Text überspringen: Banner bleibt offen und wird in der ersten Session gewählt
async function skipIntro(){
  try { const r = await api("register","POST",{ name: S.me.user?.name || "", faction: "offen" }); S.me.user = r.user; }
  catch(e){ toast(e.message); return; }
  try{ sessionStorage.removeItem("ob"); }catch(e){}
  document.body.classList.remove("onboarding"); location.hash = "#/"; route();
}
const skipBtn = (id, cls="skipbtn") => S.me ? `<button type="button" class="${cls}" id="${id}">Text überspringen – Banner in der ersten Session wählen</button>` : "";
const factionLabel = f => f==="horde"?"Horde":f==="alli"?"Allianz":f==="offen"?"Banner offen":"";
try { const o = JSON.parse(sessionStorage.getItem("ob")||"null"); if(o) Object.assign(OB,o); } catch(e) {}
function obSave(){ try{ sessionStorage.setItem("ob", JSON.stringify(OB)); }catch(e){} }
function obGo(stage){ OB.stage = stage; obSave(); viewOnboarding(); window.scrollTo(0,0); }
const ROMAN = ["I","II","III","IV","V","VI","VII","VIII","IX"];
function storyHTML(){
  return `<div class="story">${TS("story.text").parts.map((x,i)=>`<section class="lsec"><span class="ln">${ROMAN[i]||i+1}</span><div><h2>${x.h}</h2>${x.html}</div></section>`).join("")}</div>`;
}
function factionsHTML(withChoice){
  const f = k => `<section class="fsec ${k}"><h2>${T(`fac.${k}.name`)}</h2><p class="ftag">${T(`fac.${k}.tag`)}</p>${TM(`fac.${k}.text`)}</section>`;
  const sec = key => { const t = TS(key); return (t.intro?`<section class="lsec plain"><div>${md(t.intro)}</div></section>`:"") + t.parts.map(o=>`<section class="lsec plain"><div><h2>${o.h}</h2>${o.html}</div></section>`).join(""); };
  return `<div class="story"><p class="kicker center">Zwei Banner, eine Welt</p>
   ${sec("world.text")}
   <div class="fpair">${f("alli")}${f("horde")}</div>
   ${sec("choice.text")}</div>
   ${withChoice?`<div class="choose-end"><p class="kicker">Deine Entscheidung</p><h2>${T("choice.question")}</h2>
     <div class="choose"><button type="button" class="fbtn horde" data-f="horde" aria-pressed="${OB.faction==="horde"}">${T("fac.horde.button")}</button><button type="button" class="fbtn alli" data-f="alli" aria-pressed="${OB.faction==="alli"}">${T("fac.alli.button")}</button></div></div>`:""}`;
}
function viewOnboarding(){
  document.body.classList.add("onboarding");
  const st = OB.stage;
  if(st==="welcome"){
    main.innerHTML = `<section class="hero tall"><canvas id="stars" aria-hidden="true"></canvas><div class="hero-in"><p class="kicker">Chronik von Azeroth</p><h1 class="big">${T("welcome.title")}</h1>
      <div class="hero-text">${TM("welcome.text")}</div><button type="button" class="bigbtn" id="go">${T("welcome.button")}</button>${skipBtn("skip1")}</div></section>`;
    $("#go").onclick = () => { if(S.me) obGo("story"); else location.hash = "#/registrieren"; };
    if($("#skip1")) $("#skip1").onclick = skipIntro; drawStars(); return;
  }
  if(st==="story"){
    main.innerHTML = `<section class="hero"><canvas id="stars" aria-hidden="true"></canvas><div class="hero-in"><p class="kicker">Die Geschichte der Welt</p><h1>${T("story.title")}</h1>
      <div class="hero-text">${md(TS("story.text").intro)}</div>${skipBtn("skip2")}</div></section>
      ${storyHTML()}${factionsHTML(true)}
      <div class="center" style="margin:-10px 0 30px">${skipBtn("skip3","btn ghost")}</div>`;
    main.querySelectorAll(".fbtn").forEach(b => b.onclick = () => { OB.faction = b.dataset.f; obGo("char"); });
    ["#skip2","#skip3"].forEach(id => { if($(id)) $(id).onclick = skipIntro; });
    drawStars(); return;
  }
  // Charakter
  if(!OB.faction){ return obGo("story"); }
  const F = LAND[OB.faction];
  const draft = (()=>{ try{ return JSON.parse(localStorage.getItem("char-draft")||"null"); }catch(e){ return null; } })() || {};
  main.innerHTML = `<section class="hero ${OB.faction}"><canvas id="stars" aria-hidden="true"></canvas><div class="hero-in"><p class="kicker">${F.kicker}</p><h1>${T(`fac.${OB.faction}.greet`)}</h1><p>${T(`fac.${OB.faction}.question`)}</p></div></section>
   <form id="reg" class="card regform" novalidate>
    <h2>Dein Spielerprofil</h2>
    <label for="r-name">Spielername *</label><input type="text" id="r-name" maxlength="60" required value="${esc(S.me?.user?.name||draft._player||"")}" autocomplete="given-name">
    ${S.me?"":`<label for="r-mail">E-Mail *</label><input type="email" id="r-mail" maxlength="254" required autocomplete="username">`}
    ${S.me?.hasPassword?"":`<div class="two"><div><label for="r-pw">Passwort * <span class="sub">(mindestens 10 Zeichen)</span></label><input type="password" id="r-pw" maxlength="200" minlength="10" required autocomplete="new-password"></div>
      <div><label for="r-pw2">Passwort wiederholen *</label><input type="password" id="r-pw2" maxlength="200" required autocomplete="new-password"></div></div>
      <p class="sub">Damit meldest du dich später an und bleibst 30 Tage angemeldet.</p>`}
    <h2>Dein Charakter</h2><p class="sub">Volk, Klasse und Stufe brauchen wir mindestens. Alles andere kannst du jetzt im Helfer oder später unter „Mein Charakter“ ergänzen. Gespielt wird mit eurem Papierbogen.</p>
    <div id="cform"></div>
    <p class="err" id="r-err" role="alert"></p>
    <div class="spread"><button type="button" class="btn ghost" id="back">Zurück zur Wahl</button><div class="row">${S.me?'<button type="button" class="btn ghost" id="skipchar">Charakter später erstellen</button>':""}<button class="btn big" type="submit">Charakter speichern</button></div></div>
    ${S.me?'<p class="sub">Du kannst deinen Charakter auch später unter „Mein Abenteuer“ → „Charakter“ anlegen, zum Beispiel gemeinsam in der ersten Session.</p>':""}
    <p class="sub">${S.me?`Angemeldet als ${esc(S.me.email)} · `:`<a href="#/anmelden">Ich habe schon ein Konto</a> · `}Banner: ${OB.faction==="horde"?"Horde":"Allianz"}</p>
   </form>`;
  drawStars();
  const cf = bindCharForm($("#cform"), {...draft, faction: OB.faction==="horde"?"Horde":"Allianz"}, OB.faction, d => { try{ localStorage.setItem("char-draft", JSON.stringify({...d,_player:$("#r-name").value})); }catch(e){} });
  $("#back").onclick = () => obGo("story");
  if($("#skipchar")) $("#skipchar").onclick = async () => {
    const name = $("#r-name").value.trim(), pw = $("#r-pw") ? $("#r-pw").value : "";
    if(!name){ $("#r-err").textContent = "Bitte gib noch deinen Namen an."; return; }
    if(pw && pw.length<10){ $("#r-err").textContent = "Das Passwort braucht mindestens 10 Zeichen."; return; }
    if(pw && pw!==$("#r-pw2").value){ $("#r-err").textContent = "Die beiden Passwörter stimmen nicht überein."; return; }
    $("#r-err").textContent = ""; $("#skipchar").disabled = true;
    try { await api("register","POST",{name, faction:OB.faction}); if(pw) await api("auth/password","POST",{password:pw});
      toast("Gespeichert. Deinen Charakter kannst du später anlegen."); await afterLogin(); }
    catch(err){ $("#r-err").textContent = err.message; $("#skipchar").disabled = false; }
  };
  $("#reg").onsubmit = async ev => { ev.preventDefault();
    const d = cf.get(), name = $("#r-name").value.trim(), e = [];
    const mail = $("#r-mail") ? $("#r-mail").value.trim() : "", pw = $("#r-pw") ? $("#r-pw").value : null;
    if(!name) e.push("deinen Namen"); if(!S.me && !mail) e.push("deine E-Mail"); if(!d.race) e.push("ein Volk"); if(!d.cls) e.push("eine Klasse");
    if(e.length){ $("#r-err").textContent = "Bitte gib noch "+e.join(", ").replace(/, ([^,]*)$/," und $1")+" an."; return; }
    if(!cf.fits()){ $("#r-err").textContent = "Dieses Volk gehört nicht zu deinem Banner. Bitte wähle ein anderes."; return; }
    if(pw!==null && pw.length<10){ $("#r-err").textContent = "Das Passwort braucht mindestens 10 Zeichen."; return; }
    if(pw!==null && pw!==$("#r-pw2").value){ $("#r-err").textContent = "Die beiden Passwörter stimmen nicht überein."; return; }
    $("#r-err").textContent = "";
    const btn = $("#reg button[type=submit]"); btn.disabled = true;
    try {
      if(!S.me){ await api("auth/signup","POST",{email:mail, password:pw, name, faction:OB.faction}); }
      else { await api("register","POST",{name, faction:OB.faction}); if(pw!==null) await api("auth/password","POST",{password:pw}); }
      await api("char","PUT",{ data: d, notes: "" });
      try{ localStorage.removeItem("char-draft"); }catch(x){}
      toast("Charakter gespeichert."); await afterLogin();
    } catch(err){ $("#r-err").textContent = err.message; btn.disabled = false; }
  };
}
function drawStars(){
  const c=$("#stars"); if(!c) return; const r=c.getBoundingClientRect(), dpr=window.devicePixelRatio||1;
  c.width=r.width*dpr; c.height=r.height*dpr; const g=c.getContext("2d"); g.scale(dpr,dpr);
  let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  for(let i=0;i<Math.round(r.width*r.height/1800);i++){ g.globalAlpha=.25+rnd()*.6; g.fillStyle="#f3e7c8"; g.beginPath(); g.arc(rnd()*r.width,rnd()*r.height,rnd()*1.3+.2,0,7); g.fill(); }
  g.globalAlpha=1; const cx=r.width*.5, R=Math.max(r.width,500)*.75, cy=r.height+R*.72;
  const grd=g.createRadialGradient(cx,cy-R*.2,R*.6,cx,cy,R); grd.addColorStop(0,"rgba(40,70,110,0)"); grd.addColorStop(.92,"rgba(90,140,190,.28)"); grd.addColorStop(1,"rgba(200,220,255,0)");
  g.fillStyle=grd; g.beginPath(); g.arc(cx,cy,R,0,7); g.fill();
}
async function viewWaiting(){
  const blocked = S.me.user.status==="blocked";
  let line=""; if(!blocked){ try{ const {char}=await api("char"); line=charLine(char?.data); }catch(e){} }
  main.innerHTML = `<section class="hero"><canvas id="stars" aria-hidden="true"></canvas><div class="hero-in"><p class="kicker">${blocked?"Zugang gesperrt":"Fast geschafft"}</p><h1>${blocked?"Die Tore bleiben verschlossen":"Willkommen, "+esc(S.me.user.name)}</h1>
   <div class="hero-text">${blocked?"<p>Die Spielleitung hat dein Konto gesperrt. Sprich sie direkt an.</p>":TM("wait.text")}</div></div></section>
   ${blocked?"":`${line?`<div class="card center"><p class="sub">Dein Charakter</p><p><b>${esc(line)}</b></p></div>`:""}
   <div class="row center" style="margin-top:14px"><button class="btn ghost" id="again">Erneut prüfen</button>${FEATURES.charCreator?'<a class="btn ghost" href="#/charakter">Charakter bearbeiten</a>':""}<a class="btn ghost" href="#/azeroth">Die Geschichte lesen</a></div>`}`;
  drawStars();
  if(!blocked) $("#again").onclick=async()=>{ S.me=await api("me"); route(); };
}
function viewAzeroth(){
  main.innerHTML = `<section class="hero"><canvas id="stars" aria-hidden="true"></canvas><div class="hero-in"><p class="kicker">Chronik von Azeroth</p><h1>${T("azeroth.title")}</h1><div class="hero-text">${TM("azeroth.text")}</div></div></section>${storyHTML()}${factionsHTML(false)}`;
  drawStars();
}

/* ---------- Spieleransicht ---------- */
async function viewPlayerHome(asEmail){
  const q = asEmail ? "entries?as="+encodeURIComponent(asEmail) : "entries";
  const cats = wikiCats(asEmail), entries = (await api(q)).entries.filter(e=>cats.some(c=>c[0]===e.cat));
  const recent = [...entries].filter(e=>!e.hidden).sort((a,b)=>b.updated-a.updated).slice(0,6);
  const counts = cats.map(c=>[c, entries.filter(e=>e.cat===c[0]).length]).filter(x=>x[1]);
  const pre = asEmail ? `<div class="banner preview noprint"><b>Vorschau:</b> So sieht ${esc(asEmail)} die Chronik. <a href="#/dm/spieler/${encodeURIComponent(asEmail)}">Zurück zum Spielerprofil</a></div>` : "";
  main.innerHTML = pre+`<section class="hero"><p class="kicker">${S.me.user?.faction==="horde"&&!asEmail?LAND.horde.kicker:S.me.user?.faction==="alli"&&!asEmail?LAND.alli.kicker:"Chronik von Azeroth"}</p>
    <h1>${asEmail?"Spieleransicht":"Willkommen, "+esc(S.me.user?.name||"")}</h1><p>${entries.length?`Hier steht alles, was die Spielleitung für ${asEmail?"diese Person":"dich"} freigegeben hat.`:"Noch ist die Chronik leer. Die Spielleitung schaltet nach und nach frei, was ihr erfahrt."}</p>${S.me.isDM&&!asEmail?`<p class="noprint"><a class="btn" href="#/dm">DM-Übersicht</a> <a class="btn ghost" href="#/wiki">Wiki mit allen Einträgen</a></p>`:""}</section>
    ${recent.length?`<h2>Zuletzt freigegeben</h2><div class="cards">${recent.map(e=>entryCard(e,asEmail)).join("")}</div>`:""}
    ${counts.length?`<h2>Kategorien</h2><div class="cards">${counts.map(([c,n])=>`<a class="card" href="#/wiki/${c[0]}${asEmail?"?as="+encodeURIComponent(asEmail):""}"><b>${c[1]}</b><span>${n} ${n===1?"Eintrag":"Einträge"}</span></a>`).join("")}</div>`:""}`;
}
// Titelbild mit gewähltem Ausschnitt (Fokuspunkt) oder ganz gezeigt
function coverImg(id, cp, cls, alt){
  const st = cp && !cp.full ? ` style="object-position:${cp.x}% ${cp.y}%"` : "";
  return `<img class="${cls}${cp?.full?" full":""}" src="/api/images/${id}" alt="${esc(alt||"")}"${st} loading="lazy">`;
}
// Spielleitung: Knopf zum Freigeben/Verbergen direkt an der Kachel
function dmCard(e, hidden, extra){
  return `<div class="cardwrap">${entryCard({...e, hidden, icons:extra||e.icons})}<button type="button" class="btn small cardrel ${hidden?"":"ghost"}" data-rel="${e.id}" data-to="${hidden?"all":"dm"}" title="${hidden?"Für alle Spielenden sichtbar machen":"Wieder nur für dich"}">${hidden?"Freigeben":"Verbergen"}</button></div>`;
}
function bindCardRel(root, onDone){
  root.querySelectorAll("[data-rel]").forEach(b=>b.onclick=async ev=>{ ev.preventDefault(); b.disabled=true;
    try{ await api("dm/entries/"+b.dataset.rel,"PATCH",{vis:b.dataset.to}); S.ov=null; toast(b.dataset.to==="all"?"Für alle freigegeben.":"Verborgen."); onDone(b.dataset.rel, b.dataset.to); }
    catch(err){ toast(err.message); b.disabled=false; } });
}
function entryCard(e, asEmail){
  return `<a class="card ${e.cover?"has-img":""} ${e.hidden?"hid":""}" href="#/eintrag/${e.id}${asEmail?"?as="+encodeURIComponent(asEmail):""}">${e.cover?coverImg(e.cover, e.cover_pos, "card-img", ""):""}${S.me?.isDM&&(e.marks?.q||e.marks?.a)?`<span class="card-marks" aria-label="Markierungen (nur für dich)">${e.marks.q?`<span class="wowmark q on static" title="${esc(e.marks.qt||"Offene Frage")}">?</span>`:""}${e.marks.a?`<span class="wowmark a on static" title="${esc(e.marks.at||"Spielende sollen etwas tun")}">!</span>`:""}</span>`:""}<b class="ugc">${esc(e.title)}</b><span>${catName(e.cat)}${e.hidden?` <span class="lock" title="Noch nicht freigegeben: ${esc(e.hidden)}" aria-label="Noch nicht freigegeben: ${esc(e.hidden)}">🔒</span>`:""}</span>${e.icons||""}</a>`;
}
async function viewWiki(cat, asEmail){
  const cats = wikiCats(asEmail), entries = (await api(asEmail ? "entries?as="+encodeURIComponent(asEmail) : "entries")).entries.filter(e=>cats.some(c=>c[0]===e.cat));
  if(cat && !cats.some(c=>c[0]===cat)) cat = "";
  main.innerHTML = `${asEmail?`<div class="banner preview noprint"><b>Vorschau</b> als ${esc(asEmail)}</div>`:""}<p class="crumb">${S.me.isDM?"Wiki":`<a href="#/">Mein Abenteuer</a> · <a href="#/wiki">Wiki</a>`}</p><h1>${cat?catName(cat):"Alle Einträge"}</h1>
   ${!S.me.isDM?`<nav class="catnav noprint" aria-label="Kategorien"><a href="#/wiki" class="${!cat?"on":""}">Alle</a>${cats.filter(c=>entries.some(e=>e.cat===c[0])).map(c=>`<a href="#/wiki/${c[0]}" class="${cat===c[0]?"on":""}">${c[1]}</a>`).join("")}</nav>`:""}${S.me.isDM&&!asEmail?`<p class="sub noprint">Du siehst das Wiki wie deine Spielenden. Einträge mit 🔒 sind noch nicht für alle freigegeben und nur für dich sichtbar.</p>`:""}
   <div class="filters noprint"><input type="search" id="q" placeholder="Durchsuchen …" aria-label="Wiki durchsuchen">
   <select id="c" aria-label="Kategorie"><option value="">Alle Kategorien</option>${cats.map(c=>`<option value="${c[0]}" ${c[0]===cat?"selected":""}>${c[1]}</option>`).join("")}</select></div>
   <div class="cards" id="list"></div>`;
  const draw = () => { const t=$("#q").value.toLowerCase(), c=$("#c").value;
    const l = entries.filter(e=>(!c||e.cat===c)&&(!t||(e.title+" "+e.body).toLowerCase().includes(t)));
    $("#list").innerHTML = l.length ? l.map(e=>S.me.isDM&&!asEmail ? dmCard(e, e.hidden||"") : entryCard(e,asEmail)).join("") : `<p class="sub">Nichts gefunden.</p>`;
    if(S.me.isDM&&!asEmail) bindCardRel($("#list"), (id,to)=>{ const x=entries.find(y=>y.id===id); if(x){ if(to==="all") delete x.hidden; else x.hidden="nur für dich"; } draw(); }); };
  $("#q").oninput=draw; $("#c").onchange=draw; draw();
}
/* Notizen der Spielenden: Text und/oder Bild, zu einem Eintrag (entryId) oder allgemein (entryId = null).
   Spielende sehen nur ihre eigenen, die Spielleitung sieht beim Eintrag alle. */
function noteHTML(n, {own, showEntry}={}){
  return `<div class="pnote" data-nid="${n.id}">${n.img?`<a href="/api/notes/${n.id}/img" target="_blank" rel="noopener" class="pnote-img"><img src="/api/notes/${n.id}/img" alt="Bild zur Notiz" loading="lazy"${n.w&&n.h?` width="${n.w}" height="${n.h}"`:""}></a>`:""}
    <div class="pnote-body">${n.name||n.email?`<b>${esc(n.name||n.email)}</b> `:""}<span class="sub">${when(n.updated)}${showEntry&&n.entry_id?` · zu <a href="#/eintrag/${encodeURIComponent(n.entry_id)}">${esc(n.entry||"Eintrag")}</a>`:""}</span>
    ${n.text?`<div class="prose small ugc">${md(n.text)}</div>`:""}
    <div class="row">${own?`<button type="button" class="btn ghost small" data-nedit>Text bearbeiten</button>`:""}<button type="button" class="btn ghost small" data-ndel>Löschen</button></div></div></div>`;
}
async function notesBox(box, entryId, {showEntry=false, title}={}){
  const dm = S.me?.isDM;
  const load = async () => (await api("notes"+(entryId?"?entry="+encodeURIComponent(entryId):""))).notes.filter(n=>entryId||!dm);
  let notes = [];
  const draw = () => {
    box.innerHTML = `<h2>${title || (dm?"Notizen der Spielenden":"Meine Notizen")} <span class="sub">${dm?"(von den Spielenden hochgeladen)":"(siehst nur du und die Spielleitung)"}</span></h2>
      ${dm?"":`<form class="card pnote-form"><label for="pn-text" class="sr">Notiz</label><textarea id="pn-text" rows="3" maxlength="6000" placeholder="${entryId?"Was weißt du darüber? Was willst du dir merken?":"Notiz, Skizze, Mitschrift …"}"></textarea>
        <div class="row"><label class="btn ghost small filebtn">📷 Bild wählen<input type="file" id="pn-img" accept="image/*" hidden></label><span class="sub" id="pn-name"></span><span style="flex:1"></span><button class="btn small" type="submit">Notiz speichern</button></div>
        <p class="sub">Z. B. ein Foto deiner handschriftlichen Notizen oder einer Skizze. Große Bilder werden automatisch verkleinert.</p></form>`}
      <div class="pnote-list">${notes.length?notes.map(n=>noteHTML(n,{own:!dm,showEntry})).join(""):`<p class="sub">${dm?"Noch keine Notizen der Spielenden.":"Noch keine Notizen."}</p>`}</div>`;
    const f = box.querySelector("form");
    if(f){ let file=null; const inp=box.querySelector("#pn-img");
      inp.onchange=()=>{ file=inp.files[0]||null; box.querySelector("#pn-name").textContent=file?file.name:""; };
      f.onsubmit=async ev=>{ ev.preventDefault(); const text=box.querySelector("#pn-text").value.trim();
        if(!text&&!file){ toast("Bitte Text schreiben oder ein Bild wählen."); return; }
        const btn=f.querySelector("button[type=submit]"); btn.disabled=true;
        try{ let img=null; if(file){ toast("Bild wird vorbereitet …"); const sm=await shrinkImage(file,1800); img={mime:sm.mime,data:sm.data,w:sm.w,h:sm.h}; }
          await api("notes","POST",{entry:entryId,text,img}); toast("Notiz gespeichert."); notes=await load(); draw(); }
        catch(err){ toast(err.message); btn.disabled=false; } }; }
    box.querySelectorAll("[data-ndel]").forEach(b=>b.onclick=()=>{ const id=b.closest(".pnote").dataset.nid;
      confirmInline(b.closest(".row"),"Notiz löschen?",async()=>{ await api("notes/"+id,"DELETE"); notes=notes.filter(x=>x.id!==id); toast("Gelöscht."); draw(); }); });
    box.querySelectorAll("[data-nedit]").forEach(b=>b.onclick=()=>{ const el=b.closest(".pnote"), n=notes.find(x=>x.id===el.dataset.nid), body=el.querySelector(".pnote-body");
      body.innerHTML=`<textarea rows="4" maxlength="6000" aria-label="Notiz bearbeiten">${esc(n.text)}</textarea><div class="row"><button type="button" class="btn small" data-s>Speichern</button><button type="button" class="btn ghost small" data-c>Abbrechen</button></div>`;
      body.querySelector("[data-c]").onclick=draw;
      body.querySelector("[data-s]").onclick=async()=>{ try{ const t=body.querySelector("textarea").value; await api("notes/"+n.id,"PUT",{text:t}); n.text=t.trim(); n.updated=Date.now(); toast("Gespeichert."); draw(); }catch(err){ toast(err.message); } }; });
  };
  try{ notes = await load(); } catch(err){ box.innerHTML=""; return; }
  draw();
}
async function viewEntry(id, asEmail){
  let e;
  if(asEmail){ try{ const r=await api("entries/"+encodeURIComponent(id)+"?as="+encodeURIComponent(asEmail)); e=r.entry; } catch(x){ main.innerHTML=`<div class="banner warn">Diesen Eintrag sieht ${esc(asEmail)} nicht.</div>`; return; } }
  let credits = {}, maps = [];
  if(!asEmail){ try { const r=await api("entries/"+encodeURIComponent(id)); e=r.entry; credits=r.credits||{}; maps=r.maps||[]; } catch(err){ main.innerHTML=`<div class="banner warn">Dieser Eintrag ist (noch) nicht für dich freigegeben.</div>`; return; } }
  main.innerHTML = `${asEmail?`<div class="banner preview noprint"><b>Vorschau</b> als ${esc(asEmail)}</div>`:""}${e.hidden?`<div class="banner warn noprint">🔒 Noch nicht freigegeben (${esc(e.hidden)}). Deine Spielenden sehen diesen Eintrag nicht. <a href="#/dm/eintrag/${e.id}">Freigabe ändern</a></div>`:""}<p class="crumb">${S.me.isDM?catName(e.cat):`<a href="#/">Mein Abenteuer</a> · <a href="#/wiki/${e.cat}">${catName(e.cat)}</a>`}</p><h1 class="ugc">${esc(e.title)}</h1>${S.me.isDM&&!asEmail?["q","a"].filter(k=>e.marks?.[k]).map(k=>`<div class="banner action noprint"><span class="wowmark ${k} on static">${k==="q"?"?":"!"}</span><div><b>${k==="q"?"Offene Frage":"Spielende sollen etwas tun"}</b> <span class="sub">(nur für dich)</span>${e.marks[k+"t"]?`<div class="ugc">${esc(e.marks[k+"t"])}</div>`:""}</div></div>`).join(""):""}
   <div class="row noprint" style="margin:4px 0 16px">${maps.length?`<button class="btn" id="mapbtn">🗺 ${maps.length>1?`Karten ansehen (${maps.length})`:"Karte ansehen"}</button>`:""}<button class="btn ghost small" onclick="print()">Drucken</button>${S.me.isDM?`<a class="btn ghost small" href="#/dm/eintrag/${e.id}">Bearbeiten</a>`:""}</div>
   ${e.cover?`<figure class="img cover">${coverImg(e.cover, e.cover_pos, "", e.title)}</figure>`:""}
   <div class="${e.links?.length?"entry-cols":""}"><div class="entry-main">
   ${e.music?.length?`<section class="entry-music noprint" aria-label="Musik"><span class="sub">♪ Musik</span>${e.music.map((t,i)=>`<button type="button" class="btn ghost small" data-emu="${i}">▶ ${esc(t.title)}</button>`).join("")}</section>`:""}
   <article class="prose">${md(e.body)}</article>
   ${e.sources?.length?`<section class="entry-src noprint"><h2>Quellen <span class="sub">(nur für dich sichtbar)</span></h2>${sourcesHTML(e.sources)}<p class="sub">Spielende sehen keine Quellen, damit sie sich nicht vorab spoilern. Alle Quellen auch unter <a href="#/bildnachweise">Quellen &amp; Bildnachweise</a>.</p></section>`:""}
   <p class="sub">Zuletzt geändert: ${when(e.updated)}</p>
</div>
   ${e.links?.length?`<aside class="entry-links noprint" aria-label="Verknüpfte Einträge"><h2>Siehe auch</h2>${e.links.map(l=>`<a class="lkbtn ${l.hidden?"hid":""}" href="#/eintrag/${encodeURIComponent(l.id)}${asEmail?"?as="+encodeURIComponent(asEmail):""}"><span class="sub">${esc(l.label||catName(l.cat))}</span><b>${esc(l.title)}</b>${l.hidden?'<span class="lk-note">für Spielende noch verborgen</span>':""}</a>`).join("")}</aside>`:""}</div>`;
  if(maps.length) $("#mapbtn").onclick = () => openMap(maps, credits, e.title);
  if(e.id==="feature-charakter"){ main.querySelector("article.prose").insertAdjacentHTML("afterend", S.me.isDM && !asEmail
      ? `<div class="card noprint"><p><b>Freischaltung:</b> Über die Sichtbarkeit dieses Eintrags bestimmst du, wer den Charakterbogen nutzen kann (für alle, mit einem Kapitel oder für einzelne Spielende).</p><div class="row"><a class="btn" href="#/dm/eintrag/feature-charakter">Freigabe ändern</a><a class="btn ghost" href="#/charakter">Charaktererstellung ansehen</a></div></div>`
      : !asEmail ? `<div class="row noprint" style="margin:14px 0"><a class="btn big" href="#/charakter">Zu meinem Charakter</a><a class="btn ghost" href="#/charakter/bogen">Charakterbogen drucken</a></div>` : ""); }
  main.querySelectorAll("[data-emu]").forEach(b=>b.onclick=()=>{ MUSIC.tracks=e.music.map(t=>({...t, id:e.id+"-"+t.id, group:e.title})); playTrack(+b.dataset.emu); });
  if(!asEmail && !S.me.isDM){
    const row = main.querySelector(".row.noprint");
    if(e.cat==="npc"){ row.insertAdjacentHTML("afterbegin", `<a class="btn ghost small" href="#/verbindungen?neu=${encodeURIComponent(e.id)}">${icon("people")} Als Verbindung merken</a>`); }
    if(e.cat==="ort"){ row.insertAdjacentHTML("afterbegin", `<a class="btn ghost small" href="#/tagebuch/notizen">${icon("book")} Ins Reisetagebuch schreiben</a>`); }
  }
  if(e.cat==="rezept" && e.recipe){ if(!S.me.isDM && !asEmail){ try{ await loadMy(); }catch(x){} } else S.my = S.my || { item:[], prof:[] };
    main.querySelector("article.prose").insertAdjacentHTML("beforebegin", `<div class="recipes one">${recipeHTML(e)}</div>`); }
  main.querySelectorAll('figure.img img[src^="/api/images/"]').forEach(img=>{
    const c = credits[img.getAttribute("src").slice(12)]; if(!c) return;
    const fig = img.closest("figure"); let cap = fig.querySelector("figcaption");
    if(!cap){ cap=document.createElement("figcaption"); fig.appendChild(cap); }
    const sm=document.createElement("small"); sm.className="credit"; sm.innerHTML=creditHTML(c); cap.appendChild(sm);
  });
}
/* Druckansicht des Charakterbogens: eigene Seite, beim Drucken nur der Bogen */
async function viewPrintSheet(dmEmail){
  let d, notes="", player="", faction="", items=[], back;
  if(dmEmail){ const r=await api("dm/users/"+encodeURIComponent(dmEmail)); d=r.char?.data||{}; notes=r.char?.notes||""; player=r.user?.name||""; faction=r.user?.faction||""; back=`#/dm/spieler/${encodeURIComponent(dmEmail)}`; }
  else { const { char } = await api("char"); d=char?.data||{}; notes=char?.notes||""; player=S.me.user?.name||""; faction=S.me.user?.faction||""; back="#/charakter";
    try{ const my=await api("my"); items=(my.item||[]); }catch(e){} }
  document.body.classList.add("print-sheet");
  main.innerHTML = `<div class="sheet-tools noprint"><a class="btn ghost" href="${back}">← Zurück</a><button class="btn" id="pr">Drucken / als PDF speichern</button>
    <span class="sub">Tipp: Im Druckdialog „Hintergrundgrafiken“ aus und A4 wählen. Leere Felder füllst du am Tisch mit dem Stift aus.</span></div>
    ${!(d.race||d.cls)?'<div class="banner warn noprint">Noch kein Charakter eingetragen. Du bekommst einen leeren Bogen zum Ausfüllen.</div>':""}
    ${sheetHTML(d,{player, faction, notes, items})}`;
  $("#pr").onclick = () => print();
}
async function viewChar(){
  const { char } = await api("char");
  main.innerHTML = `<p class="crumb">Mein Bereich</p><h1>Mein Charakter</h1><p class="lead">Gespielt wird mit eurem Papierbogen. Hier hältst du fest, was die Spielleitung über deinen Charakter wissen soll. Die Stufe änderst du einfach hier.</p>
   <form id="cf"><div class="card" id="cform"></div>
    <div class="card" style="margin-top:14px"><label for="c-notes">Meine Notizen <span class="sub">(siehst nur du und die Spielleitung)</span></label><textarea id="c-notes" rows="8">${esc(char?.notes||"")}</textarea></div>
    <div class="row noprint" style="margin-top:14px"><button class="btn" type="submit">Speichern</button><button class="btn ghost" type="button" id="pr">Drucken</button><span class="sub">${char?.updated?"Gespeichert: "+when(char.updated):"Noch nicht gespeichert."}</span></div>
    <p class="err" id="c-err" role="alert"></p></form>`;
  const cf = bindCharForm($("#cform"), char?.data || {}, S.me.user?.faction);
  $("#pr").onclick = () => { const h=$("#helper"); if(h) h.open=true; print(); };
  $("#cf").onsubmit = async ev => { ev.preventDefault(); const d=cf.get();
    if(!d.race||!d.cls){ $("#c-err").textContent="Bitte wähle mindestens Volk und Klasse."; return; }
    if(!S.me.isDM && !cf.fits()){ $("#c-err").textContent="Dieses Volk gehört nicht zu deinem Banner. Bitte wähle ein anderes oder sprich mit der Spielleitung."; return; } $("#c-err").textContent="";
    try { await api("char","PUT",{data:d, notes:$("#c-notes").value}); toast("Gespeichert."); } catch(e){ toast(e.message); } };
}

/* ---------- DM: Übersicht ---------- */
async function loadOv(){ S.ov = await api("dm/overview"); return S.ov; }
async function viewDmHome(){
  const ov = await loadOv();
  try { await loadInbox(); setNav(); } catch(e) {}
  const pending = ov.users.filter(u=>u.status==="pending"), active = ov.users.filter(u=>u.status==="active");
  const visibleAll = ov.entries.filter(e=>e.vis==="all"||(e.vis==="chapter"&&ov.chapters.find(c=>c.id===e.chapter_id)?.unlocked)).length;
  const nextCh = ov.chapters.find(c=>!c.unlocked), lastCh=[...ov.chapters].filter(c=>c.unlocked).pop();
  const inNext = nextCh ? ov.entries.filter(e=>e.chapter_id===nextCh.id&&e.vis==="chapter").length : 0;
  main.innerHTML = `<p class="crumb">Spielleitung</p><div class="spread"><h1>DM-Übersicht</h1><div class="row noprint"><a class="btn ghost small" href="#/">Spieleransicht</a><a class="btn ghost small" href="#/dm/musik">♪ Musikliste</a></div></div>
   ${S.inboxNew?`<a class="banner inbox-banner" href="#/dm/posteingang"><b>Von Claude vorbereitet:</b> ${S.inboxNew} ${S.inboxNew===1?"Eintrag wartet":"Einträge warten"} im Posteingang. Ansehen und übernehmen →</a>`:""}
   <div class="tiles">
    <div class="tile ${pending.length?"attn":""}"><b>${pending.length}</b><span>${pending.length===1?"Konto wartet":"Konten warten"} auf Freigabe</span></div>
    <div class="tile"><b>${active.length}</b><span>aktive Spielende</span></div>
    <div class="tile"><b>${visibleAll}<small class="sub"> / ${ov.entries.length}</small></b><span>Einträge für alle sichtbar</span></div>
    <div class="tile"><b>${ov.chapters.filter(c=>c.unlocked).length}<small class="sub"> / ${ov.chapters.length}</small></b><span>Kapitel freigeschaltet</span></div>
   </div>
   <div class="cols">
    <section><h2>Kampagnenfortschritt</h2><div class="card">
      ${ov.chapters.length?`<p>Zuletzt freigeschaltet: <b>${lastCh?esc(lastCh.title):"noch keins"}</b></p>
      ${nextCh?`<p>Als Nächstes: <b>${esc(nextCh.title)}</b> <span class="sub">· ${inNext} ${inNext===1?"Eintrag wird":"Einträge werden"} sichtbar</span></p>
        <div class="confirm" id="unl"><button class="btn" data-id="${nextCh.id}" id="unlock-next">Kapitel freischalten</button></div>`:`<p class="sub">Alle Kapitel sind freigeschaltet.</p>`}`
      :`<p class="sub">Noch keine Kapitel. Lege unter <a href="#/dm/kapitel">Kapitel</a> den Ablauf deiner Kampagne an.</p>`}
    </div></section>
    <section><h2>Wartende Konten</h2>${pending.length?`<div class="stack">${pending.map(u=>`<div class="card spread"><div><b>${esc(u.name)}</b> ${u.faction?`<span class="pill ${u.faction}">${factionLabel(u.faction)}</span>`:""}<br><span class="sub">${esc(u.email)} · seit ${when(u.created)}</span></div>
      <div class="row"><button class="btn small" data-approve="${esc(u.email)}">Freigeben</button><a class="btn ghost small" href="#/dm/spieler/${encodeURIComponent(u.email)}">Ansehen</a></div></div>`).join("")}</div>`:`<p class="sub">Niemand wartet.</p>`}</section>
   </div>
   <h2>Zuletzt bearbeitet</h2>${ov.entries.length?`<div class="tbl"><table><thead><tr><th>Eintrag</th><th>Kategorie</th><th>Sichtbar für</th><th>Geändert</th></tr></thead><tbody>
     ${ov.entries.slice(0,8).map(e=>`<tr><td><a href="#/dm/eintrag/${e.id}">${esc(e.title)}</a></td><td>${catName(e.cat)}</td><td>${visPill(e,ov.chapters)}${grantCount(e)}</td><td class="num">${when(e.updated)}</td></tr>`).join("")}</tbody></table></div>`
     :`<div class="card"><p>Noch keine Einträge. <a class="btn small" href="#/dm/eintrag/neu">Ersten Eintrag anlegen</a></p></div>`}
   <div class="row" style="margin-top:22px"><a class="btn ghost" href="#/dm/eintrag/neu">Neuer Eintrag</a><button class="btn ghost" id="exp">Sicherung herunterladen</button></div>`;
  main.querySelectorAll("[data-approve]").forEach(b=>b.onclick=async()=>{ await api("dm/users/"+encodeURIComponent(b.dataset.approve),"PATCH",{status:"active"}); toast("Freigegeben."); viewDmHome(); });
  const un=$("#unlock-next"); if(un) un.onclick=()=>confirmInline($("#unl"),`${inNext} ${inNext===1?"Eintrag":"Einträge"} für alle sichtbar machen?`,async()=>{ await api("dm/chapters/"+un.dataset.id+"/unlock","POST",{unlocked:true}); toast("Kapitel freigeschaltet."); viewDmHome(); });
  $("#exp").onclick=exportAll;
}
function grantCount(e){ const n=(S.ov?.grants||[]).filter(g=>g.entry_id===e.id).length; return n&&e.vis!=="players"?` <span class="pill pl">+${n} vorab</span>`:(n&&e.vis==="players"?` <span class="sub">${n}</span>`:""); }
function confirmInline(box, text, fn){
  const old=box.innerHTML;
  box.innerHTML=`<span>${esc(text)}</span><button class="btn small" id="cy">Ja</button><button class="btn ghost small" id="cn">Abbrechen</button>`;
  box.querySelector("#cy").onclick=async()=>{ try{ await fn(); }catch(e){ toast(e.message); box.innerHTML=old; } };
  box.querySelector("#cn").onclick=()=>{ box.innerHTML=old; route(); };
}
async function exportAll(){
  const data = await api("dm/export");
  const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
  a.download="chronik-sicherung-"+new Date().toISOString().slice(0,10)+".json"; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}

/* ---------- DM: Einträge ---------- */
// Kleine Piktogramme: was steckt schon im Eintrag?
const ICO = {
  bild: '<path d="M3 5h18v14H3z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8.5" cy="9.5" r="1.8" fill="currentColor"/><path d="M4 18l5-5 3 3 3-4 5 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  karte: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 4v14M15 6v14" stroke="currentColor" stroke-width="2"/>',
  musik: '<path d="M9 18V5l11-2v13" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="6.5" cy="18" r="2.6" fill="currentColor"/><circle cx="17.5" cy="16" r="2.6" fill="currentColor"/>',
  notiz: '<path d="M5 3h10l4 4v14H5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 11h8M8 15h8M8 7h4" stroke="currentColor" stroke-width="2"/>',
  quellen: '<path d="M4 4h6a3 3 0 0 1 2 1 3 3 0 0 1 2-1h6v15h-6a2 2 0 0 0-2 1 2 2 0 0 0-2-1H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 5v15" stroke="currentColor" stroke-width="2"/>',
  pnotes: '<path d="M4 4h16v12H9l-5 4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="8.5" r="1.6" fill="currentColor"/><path d="M9 13c.8-1.4 1.8-2 3-2s2.2.6 3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  links: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
};
const ico = (k, on, title) => `<span class="ico ${on?"on":""}" title="${esc(title)}" aria-label="${esc(title)}" role="img"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">${ICO[k]}</svg></span>`;
function entryIcons(e){
  const n=(x,one,many,none)=>x?(x===1?one:x+" "+many):none;
  return `<span class="icos">${ico("bild", e.cover||e.imgs, e.imgs?n(e.imgs,"1 Bild","Bilder")+(e.cover?", mit Titelbild":""):"kein Bild")}${ico("karte", e.maps, e.maps?n(e.maps,"1 Karte","Karten"):"keine Karte")}${ico("musik", e.n_music, n(e.n_music,"1 Musikstück","Musikstücke","keine Musik"))}${ico("notiz", e.has_note, e.has_note?"DM-Notiz vorhanden":"keine DM-Notiz")}${ico("quellen", e.n_sources, n(e.n_sources,"1 Quelle","Quellen","keine Quellen"))}${ico("links", e.n_links, n(e.n_links,"1 feste Verknüpfung","feste Verknüpfungen","keine festen Verknüpfungen"))}</span>`;
}
// WoW-Markierungen: ? = offene Frage (nur du), ! = Spielende sollen etwas tun (sehen sie im Eintrag)
const markHTML = (k, on, text) => `<button type="button" class="wowmark ${k==="q"?"q":"a"} ${on?"on":""}" data-mk="${k}" title="${esc(on?(text|| (k==="q"?"Offene Frage":"Aufgabe für Spielende")):(k==="q"?"Offene Frage markieren":"Aufgabe für Spielende markieren"))}" aria-pressed="${on?"true":"false"}">${k==="q"?"?":"!"}</button>`;
async function viewDmEntries(){
  const ov = await loadOv();
  let mode = (()=>{ try{ return localStorage.getItem("dmEntriesView")||"kacheln"; }catch(x){ return "kacheln"; } })();
  main.innerHTML = `<div class="spread"><div><p class="crumb">Spielleitung</p><h1>Einträge</h1></div><div class="row"><div class="seg noprint" role="group" aria-label="Ansicht"><button type="button" class="btn ghost small" data-mode="kacheln">Kacheln</button><button type="button" class="btn ghost small" data-mode="liste">Liste</button></div><a class="btn" href="#/dm/eintrag/neu">Neuer Eintrag</a></div></div>
   <div class="filters"><input type="search" id="q" placeholder="Titel suchen …" aria-label="Einträge durchsuchen">
    <select id="c" aria-label="Kategorie"><option value="">Alle Kategorien</option>${CATS.map(c=>`<option value="${c[0]}">${c[1]}</option>`).join("")}</select>
    <select id="v" aria-label="Sichtbarkeit"><option value="">Jede Sichtbarkeit</option><option value="dm">Nur DM</option><option value="all">Für alle</option><option value="chapter">Mit Kapitel</option><option value="players">Ausgewählte</option></select>
    <select id="m" aria-label="Markierung und Inhalt"><option value="">Alle Markierungen</option><option value="q">? Offene Fragen</option><option value="a">! Aufgabe für Spielende</option><option value="nobild">ohne Bild</option><option value="nomusik">ohne Musik</option><option value="nonotiz">ohne DM-Notiz</option></select></div>
   <p class="sub legend noprint">Alles hier siehst nur du. <span class="wowmark q on static">?</span> offene Frage · <span class="wowmark a on static">!</span> Spielende sollen noch etwas mit dem Eintrag tun · Piktogramme: Bild, Karte, Musik, DM-Notiz, Quellen, Verknüpfungen. Blasse Symbole = fehlt noch.</p>
   <div class="cards" id="ecards"></div>
   <div class="tbl" id="etbl"><table class="entries"><thead><tr><th class="mkcol"><span class="sr">Markierung</span></th><th>Eintrag</th><th>Inhalt</th><th>Kategorie</th><th>Sichtbar für</th><th>Geändert</th><th class="noprint">Schnell</th></tr></thead><tbody id="rows"></tbody></table></div>`;
  const chap = new Map(ov.chapters.map(c=>[c.id,c]));
  const hiddenOf = e => { if(e.vis==="all") return ""; const c=e.vis==="chapter"?chap.get(e.chapter_id):null; if(c&&c.unlocked) return "";
    if((ov.grants||[]).some(g=>g.entry_id===e.id)) return "nur für einzelne Spielende"; return e.vis==="chapter" ? "Kapitel noch gesperrt"+(c?": "+c.title:"") : "nur für dich"; };
  const mOK=(e,m)=>!m||(m==="q"?e.marks?.q:m==="a"?e.marks?.a:m==="nobild"?!(e.cover||e.imgs):m==="nomusik"?!e.n_music:m==="nonotiz"?!e.has_note:m==="pnotes"?e.n_pnotes>0:true);
  const draw=()=>{ const t=$("#q").value.toLowerCase(), c=$("#c").value, v=$("#v").value, m=$("#m").value;
    const l=ov.entries.filter(e=>(!c||e.cat===c)&&(!v||e.vis===v)&&mOK(e,m)&&(!t||e.title.toLowerCase().includes(t)));
    $("#ecards").hidden = mode!=="kacheln"; $("#etbl").hidden = mode==="kacheln";
    main.querySelectorAll("[data-mode]").forEach(b=>{ b.classList.toggle("on", b.dataset.mode===mode); b.setAttribute("aria-pressed", b.dataset.mode===mode); });
    if(mode==="kacheln"){ const sorted=[...l].sort((a,b)=>CATS.findIndex(x=>x[0]===a.cat)-CATS.findIndex(x=>x[0]===b.cat)||a.title.localeCompare(b.title,"de"));
      $("#ecards").innerHTML = sorted.length ? sorted.map(e=>dmCard(e, hiddenOf(e), `<span class="card-icos">${entryIcons(e)}</span>`)).join("") : `<p class="sub">${ov.entries.length?"Keine Treffer.":"Noch keine Einträge."}</p>`;
      bindCardRel($("#ecards"), (id,to)=>{ const x=ov.entries.find(y=>y.id===id); if(x) x.vis=to; draw(); });
      return; }
    $("#rows").innerHTML = l.length ? l.map(e=>`<tr data-id="${e.id}"><td class="mkcol">${markHTML("q",e.marks?.q,e.marks?.qt)}${markHTML("a",e.marks?.a,e.marks?.at)}</td><td><a href="#/dm/eintrag/${e.id}">${esc(e.title)}</a>${e.marks?.q&&e.marks.qt?`<div class="mknote q">? ${esc(e.marks.qt)}</div>`:""}${e.marks?.a&&e.marks.at?`<div class="mknote a">! ${esc(e.marks.at)}</div>`:""}</td><td>${entryIcons(e)}</td><td>${catName(e.cat)}</td><td>${visPill(e,ov.chapters)}${grantCount(e)}</td><td class="num">${when(e.updated)}</td>
      <td class="noprint">${e.vis==="all"?`<button class="btn ghost small" data-q="${e.id}" data-vis="dm">Verbergen</button>`:`<button class="btn ghost small" data-q="${e.id}" data-vis="all">Für alle freigeben</button>`}</td></tr>`).join("")
      : `<tr><td colspan="7" class="sub">${ov.entries.length?"Keine Treffer.":"Noch keine Einträge."}</td></tr>`;
    $("#rows").querySelectorAll("[data-mk]").forEach(b=>b.onclick=()=>{ // ? oder ! setzen: kleine Zeile darunter mit optionalem Text
      const tr=b.closest("tr"), e=ov.entries.find(x=>x.id===tr.dataset.id), k=b.dataset.mk, on=e.marks?.[k];
      $("#rows").querySelectorAll(".mkedit").forEach(x=>x.remove());
      const row=document.createElement("tr"); row.className="mkedit";
      row.innerHTML=`<td></td><td colspan="6"><div class="row"><span class="wowmark ${k} on static">${k==="q"?"?":"!"}</span><input type="text" maxlength="500" style="flex:1" value="${esc(e.marks?.[k+"t"]||"")}" placeholder="${k==="q"?"Was ist noch offen?":"Was sollen die Spielenden noch tun?"}" aria-label="Text zur Markierung">
        <button type="button" class="btn small" data-s>${on?"Speichern":"Markieren"}</button>${on?'<button type="button" class="btn ghost small" data-r>Entfernen</button>':""}<button type="button" class="btn ghost small" data-c>Abbrechen</button></div></td>`;
      tr.after(row); const inp=row.querySelector("input"); inp.focus();
      const save=async(val)=>{ try{ const r=await api("dm/entries/"+e.id,"PATCH",{marks: k==="q"?{q:val,qt:inp.value}:{a:val,at:inp.value}}); e.marks=r.marks; toast(val?"Markiert.":"Markierung entfernt."); draw(); }catch(err){ toast(err.message); } };
      row.querySelector("[data-s]").onclick=()=>save(true); inp.onkeydown=ev=>{ if(ev.key==="Enter"){ ev.preventDefault(); save(true); } if(ev.key==="Escape") row.remove(); };
      const rm=row.querySelector("[data-r]"); if(rm) rm.onclick=()=>save(false); row.querySelector("[data-c]").onclick=()=>row.remove(); });
    $("#rows").querySelectorAll("[data-q]").forEach(b=>b.onclick=async()=>{ await api("dm/entries/"+b.dataset.q,"PATCH",{vis:b.dataset.vis}); const e=ov.entries.find(x=>x.id===b.dataset.q); e.vis=b.dataset.vis; toast(b.dataset.vis==="all"?"Für alle freigegeben.":"Verborgen."); draw(); });
  };
  $("#q").oninput=draw; $("#c").onchange=draw; $("#v").onchange=draw; $("#m").onchange=draw;
  main.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{ mode=b.dataset.mode; try{ localStorage.setItem("dmEntriesView",mode); }catch(x){} draw(); });
  draw();
}
const TEMPLATES = {
  rezept: "Kurze Beschreibung: Wo wurde das Rezept gefunden, was bewirkt das Ergebnis?\n\n## Wirkung\n- \n\n## Hinweise\n- ",
  npc: "## Auf einen Blick\n- **Rolle:** \n- **Volk:** \n- **Zugehörigkeit:** \n- **Anzutreffen:** \n\n## Erscheinung\n\n\n## Was die Gruppe über sie oder ihn weiß\n",
  ort: "## Auf einen Blick\n- **Region:** \n- **Kontrolle:** \n- **Bekannt für:** \n\n## Beschreibung\n\n\n## Wichtige Personen\n- \n",
  gegenstand: "## Auf einen Blick\n- **Art:** \n- **Seltenheit:** \n- **Einstimmung:** \n\n## Beschreibung\n\n\n## Eigenschaften\n- \n",
  lore: "## Überblick\n\n\n## Was man erzählt\n> \n\n## Was die Gruppe herausgefunden hat\n",
  kampagne: "## Was geschah\n\n\n## Wichtige Begegnungen\n- \n\n## Offene Fragen\n- \n",
  fraktion: "## Auf einen Blick\n- **Anführung:** \n- **Sitz:** \n- **Ziele:** \n\n## Beschreibung\n"
};
/* Bild im Browser verkleinern: längste Seite höchstens 1600 px, WebP oder JPEG */
async function shrinkImage(file, maxSide=2400){
  if(file.type==="image/gif" && file.size < 1300000) return { mime:"image/gif", data: await fileToB64(file), w:null, h:null };
  const bmp = await createImageBitmap(file);
  let max = maxSide, q = 0.85, out = null;
  for(let i=0;i<6;i++){
    const s = Math.min(1, max/Math.max(bmp.width,bmp.height)), w=Math.round(bmp.width*s), h=Math.round(bmp.height*s);
    const cv = document.createElement("canvas"); cv.width=w; cv.height=h; cv.getContext("2d").drawImage(bmp,0,0,w,h);
    let blob = await new Promise(r=>cv.toBlob(r,"image/webp",q));
    if(!blob || blob.type!=="image/webp") blob = await new Promise(r=>cv.toBlob(r,"image/jpeg",q));
    out = { blob, w, h };
    if(blob.size < 1350000) break;
    max = Math.round(max*0.8); q = Math.max(0.6, q-0.08);
  }
  return { mime: out.blob.type, data: await fileToB64(out.blob), w: out.w, h: out.h };
}
function fileToB64(blob){ return new Promise((res,rej)=>{ const fr=new FileReader(); fr.onload=()=>res(String(fr.result).split(",")[1]); fr.onerror=rej; fr.readAsDataURL(blob); }); }
function newEntryId(){ return "e"+Date.now().toString(36)+Math.random().toString(36).slice(2,8); }

async function viewDmEditor(id){
  const ov = S.ov || await loadOv();
  const isNew = id==="neu";
  let e = { id:newEntryId(), title:"", cat:"kampagne", body:"", dm_note:"", vis:"dm", chapter_id:"", sort:0, cover:null }, players=[];
  if(!isNew){ try{ const r=await api("dm/entries/"+encodeURIComponent(id)); e=r.entry; players=r.players; } catch(err){ main.innerHTML=`<div class="banner warn">Eintrag nicht gefunden.</div>`; return; } }
  let images = isNew ? [] : (await api("dm/images?entry="+encodeURIComponent(e.id))).images;
  let cover = e.cover || null, coverPos = e.cover_pos || { x:50, y:50, full:false };
  const people = ov.users.filter(u=>u.status!=="blocked");
  main.innerHTML = `<div class="edhead"><p class="crumb"><a href="#/dm/eintraege">Einträge</a></p>
   <div class="spread"><h1 id="ed-h">${isNew?"Neuer Eintrag":esc(e.title)}</h1><div class="row"><span class="savestate" id="ss" role="status" aria-live="polite">${isNew?"Gib einen Titel ein, dann wird automatisch gespeichert.":"✓ Alles gespeichert"}</span>
    <a class="btn ghost small" id="ed-view" href="#/ansicht/${e.id}" ${isNew?"hidden":""}>Ansicht &amp; Musik</a></div></div></div>
  <form id="ef" novalidate>
   <div class="cols wide"><div><label for="e-title">Titel</label><input type="text" id="e-title" maxlength="200" required value="${esc(e.title)}"></div>
   <div><label for="e-cat">Kategorie</label><select id="e-cat">${CATS.map(c=>`<option value="${c[0]}" ${c[0]===e.cat?"selected":""}>${c[1]}</option>`).join("")}</select></div></div>
   <fieldset class="marks"><legend>Markierungen <span class="sub">(nur für dich)</span></legend>
    <div class="mkrow"><label class="check"><input type="checkbox" id="mk-q" ${e.marks?.q?"checked":""}> <span class="wowmark q on static">?</span> Offene Frage</label><input type="text" id="mk-qt" maxlength="500" value="${esc(e.marks?.qt||"")}" placeholder="Was ist noch offen? Nur für dich sichtbar." aria-label="Offene Frage"></div>
    <div class="mkrow"><label class="check"><input type="checkbox" id="mk-a" ${e.marks?.a?"checked":""}> <span class="wowmark a on static">!</span> Aufgabe für Spielende</label><input type="text" id="mk-at" maxlength="500" value="${esc(e.marks?.at||"")}" placeholder="Was sollen die Spielenden noch tun? Nur für dich sichtbar." aria-label="Aufgabe für Spielende"></div>
   </fieldset>
   <fieldset><legend>Verknüpfte Einträge</legend>
    <p class="sub">Erscheinen als Buttons in einer Spalte neben dem Eintrag. Spielende sehen einen Button erst, wenn sie den Ziel-Eintrag selbst sehen dürfen.</p>
    <label class="check"><input type="checkbox" id="lk-auto" ${e.autolinks===0?"":"checked"}> Im Text erwähnte Einträge automatisch verlinken <span class="sub">(z. B. steht „Thrall“ im Text, erscheint der Eintrag Thrall in der Spalte)</span></label>
    <div id="lk-list"></div>
    <div class="row" style="margin-top:8px"><select id="lk-add" aria-label="Eintrag verknüpfen" style="flex:1"></select><button type="button" class="btn ghost small" id="lk-btn">Verknüpfen</button></div>
   </fieldset>
   <fieldset><legend>Quellen</legend>
    <p class="sub">Woher die Informationen stammen. Nur für dich sichtbar (unten im Eintrag und unter „Quellen &amp; Bildnachweise“); Spielende sehen keine Quellen.</p>
    <div id="src-list"></div><button type="button" class="btn ghost small" id="src-add">+ Quelle</button>
   </fieldset>
   <fieldset><legend>Musik</legend>
    <p class="sub">Nur für dich: Im Eintrag erscheinen Knöpfe, mit denen du die Musik am Spieltisch abspielst. Spielende sehen und hören davon nichts.</p>
    <div id="mu-list"></div>
    <div class="row" style="margin-top:8px"><button type="button" class="btn ghost small" id="mu-add">+ YouTube-Link</button><select id="mu-lib" aria-label="Aus der Musikliste übernehmen" style="flex:1" hidden></select></div>
   </fieldset>
   <fieldset id="recbox" ${e.cat==="rezept"?"":"hidden"}><legend>Rezept</legend>
    <div class="cgrid">
     <div><label for="r-beruf">Beruf</label><select id="r-beruf"><option value="">– kein Beruf –</option>${ALL_PROFS.map(p=>`<option ${e.data?.beruf===p?"selected":""}>${p}</option>`).join("")}</select></div>
     <div><label for="r-rang">Nötiger Rang</label><select id="r-rang"><option value="">– egal –</option>${RANKS.map(p=>`<option ${e.data?.rang===p?"selected":""}>${p}</option>`).join("")}</select></div>
     <div><label for="r-erg">Ergebnis</label><input type="text" id="r-erg" maxlength="80" value="${esc(e.data?.ergebnis||"")}" placeholder="z. B. Kleiner Heiltrank"></div>
     <div><label for="r-menge">Menge</label><input type="number" id="r-menge" min="1" max="999" value="${esc(e.data?.menge||1)}"></div>
    </div>
    <label>Zutaten</label><div id="r-zut"></div><button type="button" class="btn ghost small" id="r-add">+ Zutat</button>
    <p class="sub">Die Namen der Zutaten werden mit dem Inventar der Spielenden abgeglichen (Groß-/Kleinschreibung egal). Wer das Rezept sieht, bestimmst du unten bei „Wer sieht den Eintrag?“.</p>
   </fieldset>
   <section class="lockable locked" id="tb">
    <div class="spread lockhead"><h2>Text &amp; Bilder</h2><button type="button" class="lockswitch" id="tb-lock" role="switch" aria-checked="false" aria-label="Text und Bilder entsperren" title="Zum Bearbeiten entsperren"><span class="ls-knob"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path class="ls-shackle" d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><rect x="5" y="11" width="14" height="10" rx="2.5" fill="currentColor"/><circle cx="12" cy="16" r="1.6" fill="#fff"/></svg></span></button></div>
   <fieldset id="imgfs"><legend>Bilder</legend>
    <div class="drop-zone" id="dz"><input type="file" id="e-files" accept="image/*" multiple hidden>
     <p><b>Bilder hierher ziehen</b> oder <button type="button" class="btn ghost small" id="pick">Bilder auswählen</button></p>
     <p class="sub">Porträts, Karten, Gegenstände. Große Bilder werden automatisch verkleinert (Karten bis 2400 Pixel). Ein Bild aus der Zwischenablage kannst du auch direkt in den Text einfügen (Strg+V).</p></div>
    <div class="thumbs" id="thumbs"></div>
    <div id="cropbox" class="cropbox" hidden></div>
   </fieldset>
   <div class="editor"><div><div class="spread"><label for="e-body">Text für Spielende</label><button type="button" class="btn ghost small" id="tpl">Vorlage einfügen</button></div><textarea id="e-body" rows="18">${esc(e.body)}</textarea>
     <p class="sub">Leerzeile = Absatz · <code>## Überschrift</code> · <code>- Liste</code> · <code>**fett**</code> · <code>*kursiv*</code> · <code>&gt; Zitat</code> · <code>[Text](https://…)</code> · Bilder über „In Text“</p></div>
     <div><label>Vorschau</label><div class="preview prose" id="e-prev"></div></div></div>
   </section>
   <fieldset class="secret"><legend>Nur für dich: DM-Notiz</legend><textarea id="e-note" rows="5" aria-label="DM-Notiz">${esc(e.dm_note)}</textarea><p class="sub">Geheimnisse, Werte, Pläne. Wird niemals an Spielende gesendet.</p></fieldset>
   <fieldset><legend>Wer sieht den Eintrag?</legend>
    <label class="opt"><input type="radio" name="vis" value="dm" ${e.vis==="dm"?"checked":""}><span>Nur ich (DM)<small>Entwurf, später freischalten</small></span></label>
    <label class="opt"><input type="radio" name="vis" value="all" ${e.vis==="all"?"checked":""}><span>Alle Spielenden<small>sofort sichtbar</small></span></label>
    <label class="opt"><input type="radio" name="vis" value="chapter" ${e.vis==="chapter"?"checked":""} ${ov.chapters.length?"":"disabled"}><span>Mit einem Kapitel freischalten<small>${ov.chapters.length?"wird sichtbar, sobald du das Kapitel freischaltest":"lege zuerst unter Kapitel einen Ablauf an"}</small></span></label>
    <div style="padding-left:26px;max-width:420px"><select id="e-ch" aria-label="Kapitel"><option value="">– Kapitel wählen –</option>${ov.chapters.map(c=>`<option value="${c.id}" ${c.id===e.chapter_id?"selected":""}>${esc(c.title)}${c.unlocked?" (frei)":""}</option>`).join("")}</select></div>
    <label class="opt"><input type="radio" name="vis" value="players" ${e.vis==="players"?"checked":""}><span>Nur ausgewählte Spielende</span></label>
    <h3 id="pl-h">${e.vis==="players"?"Wer darf ihn sehen?":"Zusätzlich vorab sehen dürfen"}</h3>
    <div class="checks">${people.length?people.map(u=>`<label class="opt"><input type="checkbox" value="${esc(u.email)}" ${players.includes(u.email)?"checked":""}><span>${esc(u.name)} ${u.status==="pending"?'<small>wartet auf Freigabe</small>':""}</span></label>`).join(""):'<p class="sub">Noch keine Spielenden registriert.</p>'}</div>
   </fieldset>
   <div class="spread"><div class="row"><a class="btn ghost" href="#/dm/eintraege">Zur Übersicht</a><a class="btn ghost" id="ed-view2" href="#/ansicht/${e.id}" ${isNew?"hidden":""}>Ansicht &amp; Musik</a></div>
    ${!isNew?`<div class="confirm" id="delbox"><button type="button" class="btn danger" id="del">Löschen</button></div>`:""}</div>
  </form>`;
  const body = $("#e-body");
  const drawCrop = () => { const box=$("#cropbox"); box.hidden=!cover; if(!cover){ box.innerHTML=""; return; }
    box.innerHTML = `<h3>Bildausschnitt des Titelbilds</h3><p class="sub">Ziehe den hellen Rahmen auf die Stelle, die sichtbar sein soll (z. B. das Gesicht), oder klicke dorthin. Rechts siehst du das Ergebnis im Eintrag und auf der Kachel.</p>
      <label class="check"><input type="checkbox" id="cp-full" ${coverPos.full?"checked":""}> Ganzes Bild zeigen, nichts abschneiden <span class="sub">(gut für Hochformat-Porträts und Wappen)</span></label>
      <div class="crop-prev"><div class="crop-src ${coverPos.full?"off":""}" id="cp-src"><img src="/api/images/${cover}" alt="Ganzes Titelbild"><span class="crop-frame" id="cp-frame"></span></div>
       <div class="crop-outs"><span class="sub">Im Eintrag</span><div class="crop-a">${coverImg(cover, coverPos, "", "Ausschnitt im Eintrag")}</div><span class="sub">Auf der Kachel</span><div class="crop-b">${coverImg(cover, coverPos, "", "Ausschnitt auf der Kachel")}</div></div></div>`;
    $("#cp-full").onchange=ev=>{ coverPos={...coverPos, full:ev.target.checked}; drawCrop(); prev(); };
    const src=$("#cp-src"), img=src.querySelector("img"), frame=$("#cp-frame"), A=1080/420;
    // Sichtbarer Anteil im Eintrag (Seitenverhältnis 1080:420) und Lage des Rahmens aus dem Fokuspunkt
    const geo = () => { const ia=(img.naturalWidth||1)/(img.naturalHeight||1); return ia<A ? { fw:1, fh:ia/A } : { fw:A/ia, fh:1 }; };
    const place = () => { if(coverPos.full){ frame.hidden=true; return; } frame.hidden=false; const g=geo();
      frame.style.width=g.fw*100+"%"; frame.style.height=g.fh*100+"%"; frame.style.left=(1-g.fw)*coverPos.x+"%"; frame.style.top=(1-g.fh)*coverPos.y+"%"; };
    const set = ev => { if(coverPos.full) return; const r=img.getBoundingClientRect(), g=geo();
      const cx=(ev.clientX-r.left)/r.width, cy=(ev.clientY-r.top)/r.height;
      const pct=(c,f)=> f>=1 ? 50 : Math.round(Math.min(1,Math.max(0,(c-f/2)/(1-f)))*100);
      coverPos={ x:pct(cx,g.fw), y:pct(cy,g.fh), full:false }; place();
      box.querySelectorAll(".crop-a img,.crop-b img").forEach(i=>i.style.objectPosition=`${coverPos.x}% ${coverPos.y}%`); };
    if(img.complete) place(); else img.onload=place;
    let down=false; src.onpointerdown=ev=>{ down=true; src.setPointerCapture(ev.pointerId); set(ev); }; src.onpointermove=ev=>{ if(down) set(ev); }; src.onpointerup=()=>{ down=false; prev(); }; };
  const prev=()=>{$("#e-prev").innerHTML=(cover?`<figure class="img cover">${coverImg(cover, coverPos, "", "")}</figure>`:"")+(md(body.value)||'<p class="sub">Noch kein Text.</p>');};
  body.oninput=prev;
  const insertAt = text => { const s=body.selectionStart??body.value.length, en=body.selectionEnd??s; const before=body.value.slice(0,s), after=body.value.slice(en);
    const pre = before && !before.endsWith("\n\n") ? (before.endsWith("\n")?"\n":"\n\n") : ""; const post = after && !after.startsWith("\n") ? "\n\n" : "";
    body.value = before+pre+text+post+after; const pos=(before+pre+text).length; body.focus(); body.setSelectionRange(pos,pos); prev(); };
  const drawThumbs = () => {
    $("#thumbs").innerHTML = images.length ? images.map(im=>`<div class="thumb ${im.id===cover?"is-cover":""}"><img src="/api/images/${im.id}" alt="${esc(im.name||"")}" loading="lazy">
      <div class="thumb-act"><button type="button" class="btn small" data-ins="${im.id}">In Text</button><button type="button" class="btn ghost small" data-cov="${im.id}">${im.id===cover?"Titelbild ✓":"Als Titelbild"}</button>
      <button type="button" class="btn ghost small" data-map="${im.id}" title="Spielende bekommen einen Knopf „Karte ansehen“">${im.is_map?"Karte ✓":"Als Karte"}</button>
      <button type="button" class="btn ghost small ${im.credit?"":"warnbtn"}" data-cr="${im.id}">${im.credit?"Nachweis ✓":"Nachweis fehlt"}</button>
      <span class="confirm" data-box="${im.id}"><button type="button" class="btn danger small" data-del="${im.id}" aria-label="Bild löschen">Löschen</button></span></div>
      <div class="thumb-credit" data-crbox="${im.id}" hidden></div></div>`).join("")
      : '<p class="sub">Noch keine Bilder.</p>';
    $("#thumbs").querySelectorAll("[data-ins]").forEach(b=>b.onclick=()=>{ const im=images.find(x=>x.id===b.dataset.ins); insertAt(`![${(im.name||"Bild").replace(/\.[a-z0-9]+$/i,"").replace(/[\[\]]/g,"")}](bild:${im.id})`); });
    $("#thumbs").querySelectorAll("[data-cov]").forEach(b=>b.onclick=()=>{ cover = cover===b.dataset.cov ? null : b.dataset.cov; coverPos={x:50,y:50,full:false}; drawThumbs(); prev(); });
    drawCrop();
    $("#thumbs").querySelectorAll("[data-map]").forEach(b=>b.onclick=async()=>{
      const im=images.find(x=>x.id===b.dataset.map);
      try{ const r=await api("dm/images/"+im.id,"PATCH",{map:!im.is_map}); im.is_map=r.map; b.textContent=im.is_map?"Karte ✓":"Als Karte";
        toast(im.is_map?"Als Karte markiert. Spielende sehen beim Eintrag den Knopf „Karte ansehen“.":"Keine Karte mehr."); }
      catch(e){ toast(e.message); }
    });
    $("#thumbs").querySelectorAll("[data-cr]").forEach(b=>b.onclick=()=>{
      const box=$("#thumbs").querySelector(`[data-crbox="${b.dataset.cr}"]`), im=images.find(x=>x.id===b.dataset.cr);
      if(!box.hidden){ box.hidden=true; box.closest(".thumb").classList.remove("editing"); return; }
      box.hidden=false; box.closest(".thumb").classList.add("editing"); creditForm(box, im.credit, async c=>{ const r=await api("dm/images/"+im.id,"PATCH",{credit:c}); im.credit=r.credit;
        b.textContent = im.credit?"Nachweis ✓":"Nachweis fehlt"; b.classList.toggle("warnbtn", !im.credit); });
    });
    $("#thumbs").querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>confirmInline($("#thumbs").querySelector(`[data-box="${b.dataset.del}"]`),"Löschen?",async()=>{
      await api("dm/images/"+b.dataset.del,"DELETE"); images=images.filter(x=>x.id!==b.dataset.del); if(cover===b.dataset.del) cover=null;
      body.value = body.value.replace(new RegExp("\\n?!\\[[^\\]]*\\]\\(bild:"+b.dataset.del+"\\)\\n?","g"),"\n"); drawThumbs(); prev(); toast("Bild gelöscht."); }));
  };
  const upload = async (files, insert) => {
    for(const f of files){
      if(!f.type.startsWith("image/")) { toast(f.name+" ist kein Bild."); continue; }
      toast("Lade "+(f.name||"Bild")+" hoch …");
      try{
        const sm = await shrinkImage(f);
        const r = await api("dm/images","POST",{ entry_id:e.id, mime:sm.mime, data:sm.data, name:f.name||"Bild", w:sm.w, h:sm.h });
        images.push({ id:r.id, name:f.name||"Bild", size:r.size }); if(!cover && images.length===1 && ["npc","ort","gegenstand"].includes($("#e-cat").value)) cover=r.id;
        if(insert) insertAt(`![${(f.name||"Bild").replace(/\.[a-z0-9]+$/i,"")}](bild:${r.id})`);
      }catch(err){ toast(err.message); }
    }
    drawThumbs(); prev(); toast("Bild hochgeladen."); if(window.__edFlush){ ef.dispatchEvent(new Event("change")); }
  };
  $("#pick").onclick=()=>$("#e-files").click();
  $("#e-files").onchange=ev=>{ upload([...ev.target.files], false); ev.target.value=""; };
  const dz=$("#dz");
  dz.ondragover=ev=>{ ev.preventDefault(); dz.classList.add("over"); }; dz.ondragleave=()=>dz.classList.remove("over");
  dz.ondrop=ev=>{ ev.preventDefault(); dz.classList.remove("over"); if(body.readOnly){ toast("Text & Bilder sind gesperrt. Erst mit dem Schloss entsperren."); return; } upload([...ev.dataTransfer.files], false); };
  body.addEventListener("paste", ev=>{ if(body.readOnly) return; const fs=[...(ev.clipboardData?.files||[])].filter(f=>f.type.startsWith("image/")); if(fs.length){ ev.preventDefault(); upload(fs, true); } });
  $("#tpl").onclick=()=>{ const t=TEMPLATES[$("#e-cat").value]; if(!t){ toast("Für diese Kategorie gibt es keine Vorlage."); return; } if(!body.value.trim()) { body.value=t; prev(); body.focus(); } else insertAt(t); };
  drawThumbs(); prev();
  let links = (e.links||[]).filter(l=>ov.entries.some(x=>x.id===l.id)).map(l=>({...l}));
  const visTxt = x => x.vis==="all"?"für alle":x.vis==="chapter"?(ov.chapters.find(c=>c.id===x.chapter_id)?.unlocked?"Kapitel frei":"Kapitel gesperrt"):x.vis==="players"?"einzelne Spielende":"nur DM";
  const drawLinks = () => {
    $("#lk-list").innerHTML = links.length ? links.map((l,i)=>{ const x=ov.entries.find(y=>y.id===l.id);
      return `<div class="lkrow"><div class="lk-t"><b>${esc(x.title)}</b> <span class="sub">${catName(x.cat)} · ${visTxt(x)}</span></div>
        <input type="text" maxlength="60" value="${esc(l.label)}" data-ll="${i}" placeholder="Beschriftung (optional)" aria-label="Beschriftung für ${esc(x.title)}">
        <button type="button" class="btn ghost small" data-lu="${i}" aria-label="Nach oben" ${i?"":"disabled"}>↑</button><button type="button" class="btn ghost small" data-ld="${i}" aria-label="Nach unten" ${i<links.length-1?"":"disabled"}>↓</button><button type="button" class="btn ghost small" data-lx="${i}" aria-label="Verknüpfung entfernen">✕</button></div>`; }).join("")
      : '<p class="sub">Noch keine Verknüpfungen.</p>';
    const used = new Set([e.id, ...links.map(l=>l.id)]);
    $("#lk-add").innerHTML = `<option value="">– Eintrag wählen –</option>` + CATS.map(([c,n])=>{ const list=ov.entries.filter(x=>x.cat===c&&!used.has(x.id)).sort((a,b)=>a.title.localeCompare(b.title,"de"));
      return list.length?`<optgroup label="${esc(n)}">${list.map(x=>`<option value="${esc(x.id)}">${esc(x.title)}</option>`).join("")}</optgroup>`:""; }).join("");
    $("#lk-list").querySelectorAll("[data-ll]").forEach(i=>i.oninput=()=>links[i.dataset.ll].label=i.value);
    $("#lk-list").querySelectorAll("[data-lx]").forEach(b=>b.onclick=()=>{ links.splice(+b.dataset.lx,1); drawLinks(); });
    const mv=(i,d)=>{ const [x]=links.splice(i,1); links.splice(i+d,0,x); drawLinks(); };
    $("#lk-list").querySelectorAll("[data-lu]").forEach(b=>b.onclick=()=>mv(+b.dataset.lu,-1));
    $("#lk-list").querySelectorAll("[data-ld]").forEach(b=>b.onclick=()=>mv(+b.dataset.ld,1));
  };
  let srcs = (e.sources||[]).map(x=>({...x}));
  const drawSrc = () => { $("#src-list").innerHTML = srcs.map((x,i)=>`<div class="srcrow">
      <input type="text" maxlength="160" value="${esc(x.title)}" data-st="${i}" data-f="title" placeholder="Titel, z. B. WoWWiki: Thrall" aria-label="Titel der Quelle">
      <input type="url" maxlength="500" value="${esc(x.url)}" data-st="${i}" data-f="url" placeholder="https://…" aria-label="Link">
      <input type="text" maxlength="80" value="${esc(x.license)}" data-st="${i}" data-f="license" placeholder="Lizenz (optional)" aria-label="Lizenz">
      <button type="button" class="btn ghost small" data-sx="${i}" aria-label="Quelle entfernen">✕</button></div>`).join("") || '<p class="sub">Keine Quellen.</p>';
    $("#src-list").querySelectorAll("[data-st]").forEach(i=>i.oninput=()=>srcs[i.dataset.st][i.dataset.f]=i.value);
    $("#src-list").querySelectorAll("[data-sx]").forEach(b=>b.onclick=()=>{ srcs.splice(+b.dataset.sx,1); drawSrc(); }); };
  $("#src-add").onclick = () => { srcs.push({title:"",url:"",license:"",note:""}); drawSrc(); $("#src-list").querySelector(`[data-st="${srcs.length-1}"]`).focus(); };
  drawSrc();
  const ytUrl = t => t.yt ? "https://www.youtube.com/watch?v="+t.yt+(t.list?"&list="+t.list:"") : t.list ? "https://www.youtube.com/playlist?list="+t.list : "";
  let mus = (e.music||[]).map(t=>({title:t.title,url:ytUrl(t)}));
  const drawMu = () => { $("#mu-list").innerHTML = mus.map((x,i)=>`<div class="srcrow mu">
      <input type="text" maxlength="80" value="${esc(x.title)}" data-mu="${i}" data-f="title" placeholder="Titel, z. B. Durotar" aria-label="Titel der Musik">
      <input type="url" maxlength="300" value="${esc(x.url)}" data-mu="${i}" data-f="url" placeholder="https://www.youtube.com/watch?v=…" aria-label="YouTube-Link">
      ${parseYouTube(x.url)?`<button type="button" class="btn small" data-mplay="${i}" aria-label="Abspielen">▶</button>`:""}<a class="btn ghost small" href="${ytSearch(x.title||$("#e-title").value||"World of Warcraft")}" target="_blank" rel="noopener noreferrer">Suchen</a>
      <button type="button" class="btn ghost small" data-mx="${i}" aria-label="Musik entfernen">✕</button></div>`).join("") || '<p class="sub">Keine Musik.</p>';
    $("#mu-list").querySelectorAll("[data-mu]").forEach(i=>i.oninput=()=>mus[i.dataset.mu][i.dataset.f]=i.value);
    $("#mu-list").querySelectorAll("[data-mx]").forEach(b=>b.onclick=()=>{ mus.splice(+b.dataset.mx,1); drawMu(); });
    $("#mu-list").querySelectorAll("[data-mplay]").forEach(b=>b.onclick=()=>{ const list=mus.map((x,i)=>({title:x.title||"Musik", ...(parseYouTube(x.url)||{}), id:e.id+"-m"+i, group:$("#e-title").value})).filter(x=>x.yt||x.list);
      const k=list.findIndex(t=>t.id===e.id+"-m"+b.dataset.mplay); MUSIC.tracks=list; playTrack(Math.max(0,k)); }); };
  $("#mu-add").onclick = () => { mus.push({title:$("#e-title").value.trim(),url:""}); drawMu(); $("#mu-list").querySelector(`[data-mu="${mus.length-1}"][data-f=url]`).focus(); };
  drawMu();
  api("dm/music").then(r=>{ const lib=r.tracks||[]; if(!lib.length) return; const sel=$("#mu-lib"); sel.hidden=false;
    sel.innerHTML=`<option value="">– aus deiner Musikliste übernehmen –</option>`+lib.map((t,i)=>`<option value="${i}">${esc((t.group?t.group+": ":"")+t.title)}</option>`).join("");
    sel.onchange=()=>{ const t=lib[sel.value]; if(t){ mus.push({title:t.title,url:ytUrl(t)}); drawMu(); } sel.value=""; }; }).catch(()=>{});
  $("#lk-btn").onclick = () => { const v=$("#lk-add").value; if(!v) return; links.push({id:v,label:""}); drawLinks(); };
  $("#lk-add").ondblclick = () => $("#lk-btn").click();
  drawLinks();
  let zut = (e.data?.zutaten||[]).map(z=>({...z}));
  const drawZut = () => { $("#r-zut").innerHTML = zut.map((z,i)=>`<div class="zrow"><input type="text" maxlength="80" value="${esc(z.name)}" data-zn="${i}" aria-label="Zutat ${i+1}" placeholder="Zutat"><input type="number" min="1" max="999" value="${z.qty}" data-zq="${i}" aria-label="Anzahl"><button type="button" class="btn ghost small" data-zd="${i}" aria-label="Zutat entfernen">✕</button></div>`).join("") || '<p class="sub">Noch keine Zutaten.</p>';
    $("#r-zut").querySelectorAll("[data-zn]").forEach(i=>i.oninput=()=>zut[i.dataset.zn].name=i.value);
    $("#r-zut").querySelectorAll("[data-zq]").forEach(i=>i.oninput=()=>zut[i.dataset.zq].qty=Number(i.value)||1);
    $("#r-zut").querySelectorAll("[data-zd]").forEach(b=>b.onclick=()=>{ zut.splice(Number(b.dataset.zd),1); drawZut(); }); };
  $("#r-add").onclick = () => { zut.push({name:"",qty:1}); drawZut(); $("#r-zut").querySelector(`[data-zn="${zut.length-1}"]`).focus(); };
  $("#e-cat").addEventListener("change", () => { $("#recbox").hidden = $("#e-cat").value!=="rezept"; });
  drawZut();
  main.querySelectorAll("input[name=vis]").forEach(r=>r.onchange=()=>{ $("#pl-h").textContent = r.value==="players"?"Wer darf ihn sehen?":"Zusätzlich vorab sehen dürfen"; });
  $("#e-ch").onchange=()=>{ if($("#e-ch").value) main.querySelector("input[name=vis][value=chapter]").checked=true; };
  // ---- Automatisch speichern: jede Änderung wird nach kurzer Pause übernommen ----
  const ss=$("#ss"); let timer=null, saving=false, again=false, lastJSON=null, created=!isNew, pendingPl=null;
  const state=(t,cls)=>{ ss.textContent=t; ss.className="savestate "+(cls||""); };
  const buildPayload=()=>{ const vis=main.querySelector("input[name=vis]:checked").value;
    return { title:$("#e-title").value, cat:$("#e-cat").value, body:body.value, dm_note:$("#e-note").value, vis, chapter_id:$("#e-ch").value||null, sort:e.sort||0, cover,
      players:[...main.querySelectorAll(".checks input:checked")].map(i=>i.value),
      links: links.map(l=>({id:l.id,label:l.label.trim()})), autolinks: $("#lk-auto").checked,
      cover_pos: coverPos,
      marks: { q:$("#mk-q").checked, qt:$("#mk-qt").value, a:$("#mk-a").checked, at:$("#mk-at").value },
      music: mus.map(x=>({title:x.title.trim(), ...(parseYouTube(x.url)||{})})).filter(x=>x.title&&(x.yt||x.list)),
      sources: srcs.map(x=>({title:x.title.trim(),url:x.url.trim(),license:x.license.trim(),note:x.note||""})).filter(x=>x.title||x.url),
      data: $("#e-cat").value==="rezept" ? { beruf:$("#r-beruf").value, rang:$("#r-rang").value, ergebnis:$("#r-erg").value, menge:Number($("#r-menge").value)||1, zutaten:zut.filter(z=>z.name.trim()) } : null }; };
  const problem=pl=>{ if(!pl.title.trim()) return "Titel fehlt";
    const badMu=mus.find(x=>x.url.trim()&&!parseYouTube(x.url)); if(badMu) return "kein gültiger YouTube-Link";
    if(mus.some(x=>x.url.trim()&&!x.title.trim())) return "Musik ohne Titel";
    if(pl.vis==="players"&&!pl.players.length) return "bitte mindestens eine Person auswählen";
    return ""; };
  const saveNow=async()=>{ clearTimeout(timer); timer=null;
    if(saving){ again=true; return; }
    const alive=document.body.contains($("#ef")&&ef), pl=alive?buildPayload():pendingPl; if(!pl) return; const why=problem(pl);
    if(why){ state("Nicht gespeichert: "+why, "warn"); return; }
    const js=JSON.stringify(pl); if(js===lastJSON){ state("✓ Alles gespeichert","ok"); return; }
    saving=true; state("Speichert …");
    try{ await api("dm/entries/"+e.id,"PUT",pl); lastJSON=js; S.ov=null; state("✓ Alles gespeichert","ok");
      $("#ed-h").textContent=pl.title;
      if(!created){ created=true; history.replaceState(null,"","#/dm/eintrag/"+e.id); ["#ed-view","#ed-view2"].forEach(x=>{ const el=$(x); if(el) el.hidden=false; }); } }
    catch(err){ state("Nicht gespeichert: "+err.message, "warn"); }
    saving=false; if(again){ again=false; saveNow(); } };
  const schedule=()=>{ if(!document.body.contains(ef)) return; pendingPl=buildPayload(); clearTimeout(timer); state("Änderungen …"); timer=setTimeout(saveNow, 800); };
  lastJSON = created ? JSON.stringify(buildPayload()) : null;
  const ef=$("#ef");
  ef.onsubmit=ev=>{ ev.preventDefault(); saveNow(); };
  ef.addEventListener("input", ev=>{ if(ev.target.closest("#cropbox")) return; schedule(); });
  ef.addEventListener("change", schedule);
  ef.addEventListener("click", ev=>{ if(ev.target.closest("button:not(#tb-lock):not([data-mplay]):not(#del)")) setTimeout(schedule,0); });
  ef.addEventListener("pointerup", ev=>{ if(ev.target.closest("#cropbox")) schedule(); });
  window.__edFlush = () => { if(timer) saveNow(); };
  const leave=()=>{ if(timer) saveNow(); window.removeEventListener("hashchange", leave); };
  window.addEventListener("hashchange", leave);
  window.addEventListener("beforeunload", ev=>{ if(timer||saving){ saveNow(); ev.preventDefault(); ev.returnValue=""; } });
  // ---- Schloss für Text & Bilder ----
  const tb=$("#tb"), lockBtn=$("#tb-lock");
  const setLock=locked=>{ tb.classList.toggle("locked",locked); body.readOnly=locked; $("#imgfs").disabled=locked; const t=$("#tpl"); if(t) t.disabled=locked;
    lockBtn.setAttribute("aria-checked", locked?"false":"true"); lockBtn.classList.toggle("open", !locked);
    lockBtn.title=locked?"Zum Bearbeiten entsperren":"Wieder sperren"; lockBtn.setAttribute("aria-label", locked?"Text und Bilder entsperren":"Text und Bilder sperren"); };
  lockBtn.onclick=()=>{ const nowLocked=!tb.classList.contains("locked"); if(nowLocked && timer) saveNow(); setLock(nowLocked); if(!nowLocked) body.focus(); };
  setLock(!isNew);
  const del=$("#del"); if(del) del.onclick=()=>confirmInline($("#delbox"),"Eintrag und seine Bilder endgültig löschen?",async()=>{ await api("dm/entries/"+e.id,"DELETE"); S.ov=null; toast("Gelöscht."); location.hash="#/dm/eintraege"; });
}

/* ---------- DM: Posteingang ---------- */
async function loadInbox(){ const { items } = await api("dm/inbox"); S.inboxNew = items.filter(i=>i.state==="neu"||i.state==="aktualisiert").length; return items; }
async function viewDmInbox(){
  const items = await loadInbox(); setNav();
  const open = items.filter(i=>i.state==="neu"||i.state==="aktualisiert"), rest = items.filter(i=>!open.includes(i));
  const card = (i, act) => `<div class="card inbox-item" id="ib-${i.id}">
     <div class="spread"><div><span class="pill ${i.state==="neu"?"ch-off":i.state==="aktualisiert"?"pl":i.state==="übernommen"?"all":"dm"}">${i.state}</span> <span class="sub">${i.type==="monster"?"Monster":catName(i.cat)}${i.prepared?" · vorbereitet "+esc(i.prepared):""}</span><h3>${esc(i.title)}</h3></div>
      ${act?`<div class="row confirm" data-box="${i.id}"><button class="btn small" data-imp="${i.id}">${i.state==="aktualisiert"?"Aktualisieren":"Übernehmen"}</button><button class="btn ghost small" data-dis="${i.id}">Verwerfen</button></div>`
        :(i.exists?(i.type==="monster"?`<a class="btn ghost small" href="#/dm/tisch/mon" data-openmon="${esc(i.monster.id)}">Monsterbogen öffnen</a>`:`<a class="btn ghost small" href="#/dm/eintrag/${i.id}">Eintrag öffnen</a>`):"")}</div>
     ${i.note?`<p class="sub">${esc(i.note)}</p>`:""}
     ${act?`<details class="drop"><summary><span class="dt">Inhalt ansehen</span><span class="chev" aria-hidden="true"></span></summary><div class="drop-in">
        ${i.type==="monster"?statblockHTML(i.monster):`<div class="prose">${md(i.body)||'<p class="sub">Kein Text für Spielende.</p>'}</div>`}
        ${i.sources?.length?`<h4>Quellen</h4>${sourcesHTML(i.sources)}`:""}
        ${i.dm_note?`<fieldset class="secret"><legend>DM-Notiz</legend><div class="prose">${md(i.dm_note)}</div></fieldset>`:""}</div></details>`:""}
   </div>`;
  main.innerHTML = `<p class="crumb">Spielleitung</p><h1>Posteingang</h1>
   <p class="lead">Hier landet, was du mit Claude vorbereitet oder nachbereitet hast: Sessions, NPCs, Orte, Gegenstände. Übernommene Einträge sind zuerst nur für dich sichtbar. Freigeben kannst du sie danach wie gewohnt im Eintrag. Wird ein bereits übernommener Eintrag überarbeitet, erscheint er hier als „aktualisiert“. Sichtbarkeit, Freigaben und Bilder bleiben dabei erhalten.</p>
   ${open.length?`<div class="row" style="margin-bottom:12px"><button class="btn" id="all">Alle ${open.length} übernehmen</button></div><div class="stack">${open.map(i=>card(i,true)).join("")}</div>`:`<div class="card"><p>Keine neuen Einträge. Bereite im Chat mit Claude eine Session vor, dann erscheint sie hier.</p></div>`}
   ${rest.length?`<h2>Erledigt</h2><div class="stack">${rest.map(i=>card(i,false)).join("")}</div>`:""}`;
  main.querySelectorAll("[data-imp]").forEach(b=>b.onclick=async()=>{ const it=items.find(x=>x.id===b.dataset.imp); await api("dm/inbox/"+b.dataset.imp+"/import","POST",{}); S.ov=null; toast(it?.type==="monster"?"Monsterbogen übernommen (Spieltisch → Monster).":"Übernommen, nur für dich sichtbar."); viewDmInbox(); });
  main.querySelectorAll("[data-openmon]").forEach(a=>a.onclick=()=>{ TBL.showId=a.dataset.openmon; TBL.editId=null; });
  main.querySelectorAll("[data-dis]").forEach(b=>b.onclick=()=>confirmInline(main.querySelector(`[data-box="${b.dataset.dis}"]`),"Verwerfen?",async()=>{ await api("dm/inbox/"+b.dataset.dis+"/dismiss","POST",{}); toast("Verworfen."); viewDmInbox(); }));
  const all=$("#all"); if(all) all.onclick=async()=>{ all.disabled=true; for(const i of open) await api("dm/inbox/"+i.id+"/import","POST",{}); S.ov=null; toast(open.length+" Einträge übernommen."); viewDmInbox(); };
}

/* ---------- DM: Kapitel ---------- */



/* ---------- Kartenansicht: Vollbild mit Zoomen und Verschieben ---------- */
function openMap(maps, credits, title, start=0){
  const prevFocus = document.activeElement;
  const ov = document.createElement("div");
  ov.className = "mapview"; ov.setAttribute("role","dialog"); ov.setAttribute("aria-modal","true"); ov.setAttribute("aria-label","Karte: "+title);
  ov.innerHTML = `<div class="mv-top"><b class="mv-title"></b>
     ${maps.length>1?`<div class="mv-tabs">${maps.map((m,i)=>`<button type="button" data-i="${i}">${esc((m.name||"Karte "+(i+1)).replace(/\.[a-z0-9]+$/i,""))}</button>`).join("")}</div>`:""}
     <div class="mv-tools"><button type="button" data-z="in" aria-label="Hineinzoomen">+</button><button type="button" data-z="out" aria-label="Herauszoomen">−</button><button type="button" data-z="fit">Einpassen</button><button type="button" class="mv-close" aria-label="Schließen">✕</button></div></div>
   <div class="mv-stage"><img alt="" draggable="false"></div>
   <div class="mv-foot"><span class="mv-credit"></span><span class="sub">Ziehen zum Verschieben · Mausrad oder zwei Finger zum Zoomen · Doppelklick vergrößert</span></div>`;
  document.body.appendChild(ov); document.body.classList.add("mv-open");
  const stage = ov.querySelector(".mv-stage"), img = ov.querySelector("img");
  let s=1, x=0, y=0, minS=0.1, idx=start;
  const show = () => { img.style.transform = `translate(${x}px,${y}px) scale(${s})`; };
  const fit = () => { const W=stage.clientWidth, H=stage.clientHeight, w=img.naturalWidth||1, h=img.naturalHeight||1;
    s = Math.min(W/w, H/h, 1.5); minS = Math.min(s, 1)*0.5; x=(W-w*s)/2; y=(H-h*s)/2; show(); };
  const zoomAt = (f, cx, cy) => { const ns=Math.max(minS, Math.min(8, s*f)); x = cx-(cx-x)*(ns/s); y = cy-(cy-y)*(ns/s); s=ns; show(); };
  const load = i => { idx=i; const m=maps[i];
    ov.querySelector(".mv-title").textContent = maps.length>1 ? title : (m.name ? title : title);
    ov.querySelectorAll(".mv-tabs button").forEach(b=>b.classList.toggle("on", Number(b.dataset.i)===i));
    ov.querySelector(".mv-credit").innerHTML = credits[m.id] ? creditHTML(credits[m.id]) : "";
    img.onload = fit; img.src = "/api/images/"+m.id; };
  ov.querySelectorAll(".mv-tabs button").forEach(b=>b.onclick=()=>load(Number(b.dataset.i)));
  const center = () => [stage.clientWidth/2, stage.clientHeight/2];
  ov.querySelector('[data-z="in"]').onclick = () => zoomAt(1.4, ...center());
  ov.querySelector('[data-z="out"]').onclick = () => zoomAt(1/1.4, ...center());
  ov.querySelector('[data-z="fit"]').onclick = fit;
  stage.addEventListener("wheel", ev => { ev.preventDefault(); const r=stage.getBoundingClientRect(); zoomAt(ev.deltaY<0?1.15:1/1.15, ev.clientX-r.left, ev.clientY-r.top); }, { passive:false });
  stage.addEventListener("dblclick", ev => { const r=stage.getBoundingClientRect(); zoomAt(2, ev.clientX-r.left, ev.clientY-r.top); });
  // Ziehen und Zwei-Finger-Zoom
  const pts = new Map(); let last=null, pinch=null;
  stage.addEventListener("pointerdown", ev => { stage.setPointerCapture(ev.pointerId); pts.set(ev.pointerId,[ev.clientX,ev.clientY]); last=[ev.clientX,ev.clientY]; stage.classList.add("drag"); });
  stage.addEventListener("pointermove", ev => {
    if(!pts.has(ev.pointerId)) return; pts.set(ev.pointerId,[ev.clientX,ev.clientY]);
    const r=stage.getBoundingClientRect();
    if(pts.size===2){ const [a,b]=[...pts.values()], d=Math.hypot(a[0]-b[0],a[1]-b[1]), mx=(a[0]+b[0])/2-r.left, my=(a[1]+b[1])/2-r.top;
      if(pinch){ zoomAt(d/pinch.d, mx, my); x+=mx-pinch.mx; y+=my-pinch.my; show(); } pinch={d,mx,my}; return; }
    if(last){ x+=ev.clientX-last[0]; y+=ev.clientY-last[1]; last=[ev.clientX,ev.clientY]; show(); }
  });
  const up = ev => { pts.delete(ev.pointerId); pinch=null; last = pts.size ? [...pts.values()][0] : null; if(!pts.size) stage.classList.remove("drag"); };
  stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
  const close = () => { ov.remove(); document.body.classList.remove("mv-open"); window.removeEventListener("keydown", key); window.removeEventListener("resize", fit); window.removeEventListener("hashchange", close); prevFocus?.focus?.(); };
  const key = ev => { if(ev.key==="Escape") close(); else if(ev.key==="+"||ev.key==="=") zoomAt(1.25,...center()); else if(ev.key==="-") zoomAt(0.8,...center());
    else if(ev.key==="ArrowLeft"){ x+=60; show(); } else if(ev.key==="ArrowRight"){ x-=60; show(); } else if(ev.key==="ArrowUp"){ y+=60; show(); } else if(ev.key==="ArrowDown"){ y-=60; show(); } };
  ov.querySelector(".mv-close").onclick = close;
  window.addEventListener("keydown", key); window.addEventListener("resize", fit); window.addEventListener("hashchange", close);
  load(idx); ov.querySelector(".mv-close").focus();
}

/* Textquellen eines Eintrags */
function sourcesHTML(list){
  if(!list?.length) return "";
  return `<ul class="srclist">${list.map(x=>`<li>${x.url?`<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer nofollow">${esc(x.title||x.url)}</a>`:esc(x.title)}${x.license?` <span class="sub">· Lizenz: ${esc(x.license)}</span>`:""}${x.note?` <span class="sub">· ${esc(x.note)}</span>`:""}</li>`).join("")}</ul>`;
}
/* ---------- Bildnachweise ---------- */
function creditHTML(c){
  if(!c) return "";
  const t = esc(THEME.creditText(c));
  return c.url ? `${t} · <a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer nofollow">Quelle</a>` : t;
}
// Formular für einen Nachweis; onSave bekommt das Objekt (oder null zum Entfernen)
function creditForm(box, c, onSave){
  c = c || {};
  const id = "cr"+Math.random().toString(36).slice(2,7);
  box.innerHTML = `<div class="creditform">
    <label for="${id}-t">Herkunft des Bildes</label>
    <select id="${id}-t"><option value="">– noch kein Nachweis –</option>${THEME.CREDIT_TYPES.map(([v,l])=>`<option value="${v}" ${c.type===v?"selected":""}>${l}</option>`).join("")}</select>
    <div class="two"><div><label for="${id}-a">Urheber / Name</label><input type="text" id="${id}-a" maxlength="120" value="${esc(c.author||"")}" placeholder="z. B. Fotograf oder dein Name"></div>
     <div><label for="${id}-ti">Titel des Bildes <span class="sub">(optional)</span></label><input type="text" id="${id}-ti" maxlength="160" value="${esc(c.title||"")}"></div></div>
    <div class="two"><div><label for="${id}-u">Link zur Quelle <span class="sub">(optional)</span></label><input id="${id}-u" type="url" maxlength="500" value="${esc(c.url||"")}" placeholder="https://…"></div>
     <div><label for="${id}-l">Lizenz <span class="sub">(bei Creative Commons nötig)</span></label><input type="text" id="${id}-l" maxlength="80" value="${esc(c.license||"")}" placeholder="z. B. CC BY-SA 4.0"></div></div>
    <label for="${id}-n">Zusatz <span class="sub">(optional)</span></label><input type="text" id="${id}-n" maxlength="300" value="${esc(c.note||"")}" placeholder="z. B. Ausschnitt, bearbeitet">
    <p class="credit-prev" id="${id}-p"></p>
    <div class="row"><button type="button" class="btn small" id="${id}-s">Nachweis speichern</button><span class="sub" id="${id}-m"></span></div></div>`;
  const read = () => { const t=$("#"+id+"-t").value; if(!t) return null;
    return { type:t, author:$("#"+id+"-a").value.trim(), title:$("#"+id+"-ti").value.trim(), url:$("#"+id+"-u").value.trim(), license:$("#"+id+"-l").value.trim(), note:$("#"+id+"-n").value.trim() }; };
  const upd = () => { const x=read(); $("#"+id+"-p").innerHTML = x ? "So erscheint es: <i>"+creditHTML(x)+"</i>" : '<span class="sub">Ohne Nachweis wird das Bild in den Bildnachweisen nicht aufgeführt.</span>'; };
  box.querySelectorAll("input,select").forEach(el=>el.addEventListener("input",upd));
  $("#"+id+"-s").onclick = async () => { const x=read(); if(x && x.url && !/^https?:\/\//i.test(x.url)){ $("#"+id+"-m").textContent="Der Link muss mit https:// beginnen."; return; }
    try{ await onSave(x); $("#"+id+"-m").textContent="Gespeichert."; }catch(e){ $("#"+id+"-m").textContent=e.message; } };
  upd();
}
function renderFooter(){
  const f=$("#foot"); if(!f) return;
  f.innerHTML = `${TM("footer.text")}<p><a href="#/bildnachweise">${S.me?.isDM?"Quellen &amp; Bildnachweise":"Bildnachweise"}</a></p>`;
}
async function viewCredits(){
  await THEME.load();
  const tc = THEME.credits||{}, ti = THEME.images||{};
  const slot = (k,label) => ti[k] ? `<li><img class="cthumb" src="/api/theme/img/${k}?v=${Number(ti[k])}" alt=""><div><b>${label}</b><br>${tc[k]?creditHTML(tc[k]):'<span class="sub">Kein Nachweis hinterlegt.</span>'}</div></li>` : "";
  let items = [], texts = [];
  if(S.me && (S.me.isDM || S.me.user?.status==="active")){ try{ const r = await api("credits"); items = r.items; texts = r.texts||[]; }catch(e){} }
  const byEntry = {}; items.forEach(it=>{ (byEntry[it.entry_id] ||= { title: it.entry, list: [] }).list.push(it); });
  const design = slot("bg","Seitenhintergrund") + slot("hero","Kopfbild");
  main.innerHTML = `<h1>${S.me?.isDM?"Quellen &amp; Bildnachweise":"Bildnachweise"}</h1>
   ${texts.length?`<h2>Textquellen</h2>${texts.map(t=>`<h3><a href="#/eintrag/${esc(t.entry_id)}">${esc(t.entry)}</a></h3>${sourcesHTML(t.sources)}`).join("")}<p class="sub">Die Einträge fassen diese Quellen in eigenen Worten zusammen.</p>`:""}
   <div class="card"><h2>Rechtlicher Hinweis</h2>${TM("footer.text")}</div>
   ${design?`<h2>Gestaltung der Seite</h2><ul class="credits">${design}</ul>`:""}
   ${Object.keys(byEntry).length?`<h2>Bilder in der Chronik</h2>${Object.entries(byEntry).map(([id,g])=>`<h3><a href="#/eintrag/${esc(id)}">${esc(g.title)}</a></h3><ul class="credits">${g.list.map(it=>`<li><img class="cthumb" src="/api/images/${esc(it.id)}" alt="" loading="lazy"><div>${creditHTML(it.credit)}</div></li>`).join("")}</ul>`).join("")}`:""}
   ${!design && !Object.keys(byEntry).length && !texts.length?'<p class="sub">Bisher sind keine Quellen oder Bilder mit Nachweis hinterlegt.</p>':""}
   ${S.me?.isDM?'<p class="sub">Nachweise trägst du beim Bild ein: im Eintrags-Editor unter jedem Bild („Nachweis“) und unter Design bei den Hintergründen.</p>':""}`;
}
/* ---------- Design selbst gestalten ---------- */
const DESIGN_PRESETS = {
  "Standard": null,
  "Pergament": { bg:"#efe6d2", panel:"#e3d6b8", card:"#f7f0df", ink:"#2b2118", muted:"#6b5a45", line:"#cdbb94", accent:"#7a3e12", accentSoft:"#ead7b0", heroA:"#5a3a1c", heroB:"#1e130a", heroInk:"#f6ecd2" },
  "Nachtwache": { bg:"#12141a", panel:"#1a1d25", card:"#1f232d", ink:"#e9e4d8", muted:"#9b9eab", line:"#313644", accent:"#d9a648", accentSoft:"#2c2618", heroA:"#1d2740", heroB:"#0c0f18", heroInk:"#f6ecd2" },
  "Horde": { bg:"#1a0f0d", panel:"#24130f", card:"#2a1814", ink:"#f1e4d6", muted:"#b79d8a", line:"#4a2a22", accent:"#d4492f", accentSoft:"#3a1a13", heroA:"#4a1612", heroB:"#140a0a", heroInk:"#f6e2cf" },
  "Allianz": { bg:"#0f1522", panel:"#152036", card:"#1a2640", ink:"#e8edf7", muted:"#9fb0cc", line:"#2b3b5c", accent:"#d8b25a", accentSoft:"#22314f", heroA:"#15305e", heroB:"#0a0e1a", heroInk:"#f3ead2" },
  "Smaragdtraum": { bg:"#0e1813", panel:"#13221b", card:"#182a21", ink:"#e4efe6", muted:"#97b2a1", line:"#2a4235", accent:"#7fd19b", accentSoft:"#1d3528", heroA:"#1c4a33", heroB:"#08120d", heroInk:"#eaf7ee" }
};
const COLOR_LABELS = [["bg","Hintergrund"],["panel","Obere Leiste"],["card","Karten und Felder"],["ink","Text"],["muted","Nebentext"],["line","Linien"],["accent","Akzentfarbe"],["accentSoft","Akzent hell"],["heroA","Kopfbild oben"],["heroB","Kopfbild unten"],["heroInk","Text im Kopfbild"]];
function currentColors(){
  const cs = getComputedStyle(document.documentElement), get = v => (cs.getPropertyValue(v).trim()||"#000000");
  const toHex = v => { if(/^#[0-9a-f]{6}$/i.test(v)) return v.toLowerCase(); if(/^#[0-9a-f]{3}$/i.test(v)) return "#"+[...v.slice(1)].map(x=>x+x).join("").toLowerCase(); return "#000000"; };
  return { bg:toHex(get("--bg")), panel:toHex(get("--panel")), card:toHex(get("--card")), ink:toHex(get("--ink")), muted:toHex(get("--muted")), line:toHex(get("--line")), accent:toHex(get("--accent")), accentSoft:toHex(get("--accent-soft")), heroA:"#1d2740", heroB:"#0c0f18", heroInk:"#f6ecd2" };
}
async function viewDmDesign(){
  await THEME.load();
  const saved = THEME.saved || {};
  const D = JSON.parse(JSON.stringify({ custom:false, colors:{}, display:THEME.DEFAULT.display, body:THEME.DEFAULT.body, size:17, radius:14, overlay:60, heroOverlay:45, stars:true, title:"Chronik von Azeroth", ...saved }));
  if(!D.custom || !Object.keys(D.colors||{}).length) D.colors = { ...currentColors(), ...(D.colors||{}) };
  let imgs = { ...THEME.images };
  const fontOpts = (list, cur) => list.map(f=>`<option value="${f}" ${f===cur?"selected":""} style="font-family:'${f}'">${f}</option>`).join("");
  const imgBox = (slot, label, hint) => `<div class="imgslot"><b>${label}</b><p class="sub">${hint}</p>
     <div class="row"><label class="btn ghost small">Bild wählen<input type="file" accept="image/*" data-up="${slot}" hidden></label>
     <button type="button" class="btn ghost small" data-rm="${slot}" ${imgs[slot]?"":"hidden"}>Entfernen</button>
     <span class="sub" data-st="${slot}">${imgs[slot]?"Bild hinterlegt":"Kein Bild"}</span></div>
     <details class="drop credit-d" data-cd="${slot}" ${imgs[slot]?"":"hidden"}><summary><span class="dt">Bildnachweis</span> <span class="sub" data-cs="${slot}">${THEME.credits?.[slot]?"hinterlegt":"fehlt noch"}</span></summary><div data-cf="${slot}"></div></details></div>`;
  main.innerHTML = `<h1>Design der Seite</h1>
   <p class="sub">Was du hier änderst, siehst du sofort auf dieser Seite. Für alle anderen gilt es erst nach „Speichern“. Bilder werden gleich beim Hochladen gespeichert.</p>
   <div class="card design">
    <h2>Vorlagen</h2><div class="row wrap">${Object.keys(DESIGN_PRESETS).map(n=>`<button type="button" class="btn ghost small" data-preset="${n}">${n}</button>`).join("")}</div>

    <h2>Name der Seite</h2><input type="text" id="d-title" maxlength="60" value="${esc(D.title||"")}">

    <h2>Schrift</h2>
    <div class="two"><div><label for="d-display">Überschriften</label><select id="d-display">${fontOpts(THEME.FONTS.display, D.display)}</select></div>
     <div><label for="d-body">Fließtext</label><select id="d-body">${fontOpts(THEME.FONTS.body, D.body)}</select></div></div>
    <label for="d-size">Textgröße: <span id="d-size-v">${D.size}</span> px</label><input type="range" id="d-size" min="14" max="22" step="0.5" value="${D.size}">
    <p class="fontprev" id="d-prev"><span class="fp-h">Für die Horde! Für die Allianz!</span><br>Die Flammen von Feralas erhellen den Himmel über dem Mondlichtungstal.</p>

    <h2>Farben</h2>
    <label class="check"><input type="checkbox" id="d-custom" ${D.custom?"checked":""}> Eigene Farben verwenden <span class="sub">(aus: die Seite folgt dem hellen oder dunklen Modus des Geräts)</span></label>
    <div class="colors" id="d-colors">${COLOR_LABELS.map(([k,l])=>`<label class="color"><input type="color" data-c="${k}" value="${D.colors[k]||"#000000"}"><span>${l}</span></label>`).join("")}</div>

    <h2>Form</h2>
    <label for="d-radius">Eckenrundung: <span id="d-radius-v">${D.radius}</span> px</label><input type="range" id="d-radius" min="0" max="28" step="1" value="${D.radius}">

    <h2>Hintergründe</h2>
    <div class="two">${imgBox("bg","Seitenhintergrund","Liegt hinter der ganzen Seite. Am besten ein ruhiges, breites Bild.")}
      ${imgBox("hero","Kopfbild","Ersetzt den Sternenhimmel oben auf Start-, Anmelde- und Geschichtsseiten.")}</div>
    <div class="two"><div><label for="d-ov">Seitenhintergrund abdunkeln/aufhellen: <span id="d-ov-v">${D.overlay}</span> %</label><input type="range" id="d-ov" min="0" max="100" value="${D.overlay}"></div>
      <div><label for="d-hov">Kopfbild abdunkeln: <span id="d-hov-v">${D.heroOverlay}</span> %</label><input type="range" id="d-hov" min="0" max="100" value="${D.heroOverlay}"></div></div>
    <label class="check"><input type="checkbox" id="d-stars" ${D.stars!==false?"checked":""}> Sterne im Kopfbereich zeigen</label>

    <h2>Vorschau Kopfbereich</h2>
    <section class="hero"><canvas id="stars" aria-hidden="true"></canvas><div class="hero-in"><p class="kicker">Chronik von Azeroth</p><h1>Willkommen in Azeroth</h1><p>So sehen die großen Kopfbereiche aus.</p><button type="button" class="bigbtn" tabindex="-1">Beispielknopf</button></div></section>
    <div class="row"><button class="btn">Beispiel-Button</button><button class="btn ghost">Zweiter Button</button><a href="#/dm/design" onclick="return false">Ein Link</a></div>

    <p class="err" id="d-err" role="alert"></p>
    <div class="spread sticky-actions"><div class="row"><button type="button" class="btn danger small" id="d-reset">Alles zurücksetzen</button><button type="button" class="btn ghost small" id="d-undo">Änderungen verwerfen</button></div><button type="button" class="btn big" id="d-save">Speichern</button></div>
   </div>`;
  drawStars();
  const bindCredit = slot => creditForm(main.querySelector(`[data-cf="${slot}"]`), THEME.credits?.[slot], async c => {
    await api("dm/theme/credit/"+slot, "PUT", { credit: c }); THEME.credits = { ...(THEME.credits||{}) };
    if(c) THEME.credits[slot]=c; else delete THEME.credits[slot];
    main.querySelector(`[data-cs="${slot}"]`).textContent = c ? "hinterlegt" : "fehlt noch"; });
  ["bg","hero"].forEach(bindCredit);
  const draft = () => ({ ...D, colors: D.custom ? D.colors : {} });
  const preview = () => {
    THEME.apply(draft(), imgs);
    $("#d-prev").style.fontFamily = `'${D.body}'`; $("#d-prev .fp-h").style.fontFamily = `'${D.display}'`; $("#d-prev").style.fontSize = D.size+"px";
    $("#d-colors").classList.toggle("off", !D.custom);
  };
  const bindRange = (id, key) => { $(id).oninput = e => { D[key] = Number(e.target.value); $(id+"-v").textContent = D[key]; preview(); }; };
  bindRange("#d-size","size"); bindRange("#d-radius","radius"); bindRange("#d-ov","overlay"); bindRange("#d-hov","heroOverlay");
  $("#d-title").oninput = e => { D.title = e.target.value; preview(); };
  $("#d-display").onchange = e => { D.display = e.target.value; preview(); };
  $("#d-body").onchange = e => { D.body = e.target.value; preview(); };
  $("#d-custom").onchange = e => { D.custom = e.target.checked; preview(); };
  $("#d-stars").onchange = e => { D.stars = e.target.checked; preview(); };
  main.querySelectorAll("[data-c]").forEach(i => i.oninput = () => { D.colors[i.dataset.c] = i.value; if(!D.custom){ D.custom = true; $("#d-custom").checked = true; } preview(); });
  main.querySelectorAll("[data-preset]").forEach(b => b.onclick = () => {
    const pr = DESIGN_PRESETS[b.dataset.preset];
    if(!pr){ D.custom = false; THEME.apply({ ...draft(), custom:false }, imgs); D.colors = currentColors(); }
    else { D.custom = true; D.colors = { ...pr }; }
    $("#d-custom").checked = D.custom;
    main.querySelectorAll("[data-c]").forEach(i => i.value = D.colors[i.dataset.c] || "#000000");
    preview();
  });
  main.querySelectorAll("[data-up]").forEach(inp => inp.onchange = async () => {
    const f = inp.files[0]; if(!f) return; const slot = inp.dataset.up, st = main.querySelector(`[data-st="${slot}"]`);
    st.textContent = "Wird hochgeladen …";
    try { const im = await shrinkImage(f, 1920); const r = await api("dm/theme/img/"+slot, "PUT", { mime: im.mime, data: im.data });
      imgs[slot] = r.updated; THEME.images[slot] = r.updated; st.textContent = "Bild hinterlegt"; main.querySelector(`[data-rm="${slot}"]`).hidden = false;
      const cd = main.querySelector(`[data-cd="${slot}"]`); cd.hidden = false; cd.open = true; preview(); }
    catch(e){ st.textContent = e.message; }
    inp.value = "";
  });
  main.querySelectorAll("[data-rm]").forEach(b => b.onclick = async () => {
    const slot = b.dataset.rm; await api("dm/theme/img/"+slot, "DELETE"); delete imgs[slot]; delete THEME.images[slot];
    b.hidden = true; main.querySelector(`[data-st="${slot}"]`).textContent = "Kein Bild";
    if(THEME.credits) delete THEME.credits[slot]; main.querySelector(`[data-cd="${slot}"]`).hidden = true; bindCredit(slot); main.querySelector(`[data-cs="${slot}"]`).textContent = "fehlt noch"; preview();
  });
  $("#d-save").onclick = async () => {
    try { const r = await api("dm/theme", "PUT", { theme: draft() }); THEME.saved = r.theme; await THEME.load(); toast("Design gespeichert. Alle sehen es beim nächsten Laden."); }
    catch(e){ $("#d-err").textContent = e.message; }
  };
  $("#d-undo").onclick = () => { THEME.reset(); viewDmDesign(); };
  $("#d-reset").onclick = () => confirmInline($("#d-reset").parentElement, "Design und Hintergrundbilder auf den Standard zurücksetzen?", async () => {
    await api("dm/theme", "DELETE"); THEME.saved = null; THEME.images = {}; try{ localStorage.removeItem("theme-cache"); }catch(e){}
    THEME.reset(); toast("Standard-Design wiederhergestellt."); viewDmDesign(); });
  preview();
}
async function viewDmChapters(){
  const ov = await loadOv();
  const n = id => ov.entries.filter(e=>e.chapter_id===id&&e.vis==="chapter").length;
  main.innerHTML = `<p class="crumb">Spielleitung</p><h1>Kapitel & Fortschritt</h1>
   <p class="lead">Teile deine Kampagne in Kapitel. Verknüpfe Einträge mit einem Kapitel und schalte es frei, wenn die Gruppe so weit ist. Alle verknüpften Einträge werden dann auf einen Schlag sichtbar.</p>
   <div class="chapters">${ov.chapters.map((c,i)=>`<div class="chap ${c.unlocked?"on":""}"><div class="no">${i+1}</div>
     <div><h3>${esc(c.title)} ${c.unlocked?'<span class="pill ch-on">freigeschaltet</span>':'<span class="pill ch-off">gesperrt</span>'}</h3>
      ${c.description?`<p>${esc(c.description)}</p>`:""}<p class="sub">${n(c.id)} ${n(c.id)===1?"Eintrag":"Einträge"} verknüpft${c.unlocked_at?" · frei seit "+when(c.unlocked_at):""}</p></div>
     <div class="row act confirm" data-box="${c.id}">${c.unlocked?`<button class="btn ghost small" data-lock="${c.id}">Wieder sperren</button>`:`<button class="btn small" data-unlock="${c.id}">Freischalten</button>`}
      <button class="btn ghost small" data-edit="${c.id}">Bearbeiten</button></div></div>`).join("")||'<p class="sub">Noch keine Kapitel.</p>'}</div>
   <h2>Neues Kapitel</h2>
   <form class="card" id="cf"><input type="hidden" id="k-id"><div class="cols wide"><div><label for="k-title">Titel</label><input type="text" id="k-title" maxlength="200" required placeholder="z. B. Kapitel 1: Ankunft in Orgrimmar"></div>
    <div><label for="k-sort">Reihenfolge</label><input type="number" id="k-sort" value="${(ov.chapters.length+1)*10}"></div></div>
    <label for="k-desc">Beschreibung <span class="sub">(nur für dich)</span></label><textarea id="k-desc" rows="2"></textarea>
    <div class="spread" style="margin-top:12px"><div class="row"><button class="btn" type="submit" id="k-save">Kapitel anlegen</button><button class="btn ghost" type="button" id="k-cancel" hidden>Abbrechen</button></div>
    <div class="confirm" id="k-delbox"><button class="btn danger" type="button" id="k-del" hidden>Kapitel löschen</button></div></div></form>`;
  main.querySelectorAll("[data-unlock]").forEach(b=>b.onclick=()=>confirmInline(main.querySelector(`[data-box="${b.dataset.unlock}"]`),`${n(b.dataset.unlock)} Einträge sichtbar machen?`,async()=>{ await api("dm/chapters/"+b.dataset.unlock+"/unlock","POST",{unlocked:true}); toast("Freigeschaltet."); viewDmChapters(); }));
  main.querySelectorAll("[data-lock]").forEach(b=>b.onclick=async()=>{ await api("dm/chapters/"+b.dataset.lock+"/unlock","POST",{unlocked:false}); toast("Wieder gesperrt."); viewDmChapters(); });
  main.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>{ const c=ov.chapters.find(x=>x.id===b.dataset.edit);
    $("#k-id").value=c.id; $("#k-title").value=c.title; $("#k-sort").value=c.sort; $("#k-desc").value=c.description||""; $("#k-save").textContent="Änderungen speichern"; $("#k-cancel").hidden=false; $("#k-del").hidden=false; $("#cf").scrollIntoView({behavior:"smooth"}); });
  $("#k-cancel").onclick=viewDmChapters;
  $("#k-del").onclick=()=>confirmInline($("#k-delbox"),"Verknüpfte Einträge fallen auf „Nur DM“ zurück. Löschen?",async()=>{ await api("dm/chapters/"+$("#k-id").value,"DELETE"); toast("Kapitel gelöscht."); viewDmChapters(); });
  $("#cf").onsubmit=async ev=>{ ev.preventDefault(); const id=$("#k-id").value; const p={title:$("#k-title").value,sort:+$("#k-sort").value,description:$("#k-desc").value};
    try{ id ? await api("dm/chapters/"+id,"PUT",p) : await api("dm/chapters","POST",p); toast("Gespeichert."); viewDmChapters(); }catch(e){ toast(e.message); } };
}

/* ---------- DM: Spielende ---------- */
async function viewDmPlayers(){
  const ov = await loadOv();
  const order={pending:0,active:1,blocked:2};
  const list=[...ov.users].sort((a,b)=>order[a.status]-order[b.status]||a.name.localeCompare(b.name,"de"));
  main.innerHTML = `<p class="crumb">Spielleitung</p><h1>Spielende</h1>
   <p class="lead">Wer sich anmeldet, legt hier ein Konto an und wartet auf deine Freigabe. Pro Person verwaltest du Notizen und Einträge, die nur sie sieht.</p>
   <div class="card noprint" id="cfbox"><h3>Charakter-Helfer</h3><p class="sub">Wer ihn nutzen darf, sieht auf seiner Startseite „Mein Abenteuer“ die Kachel „Charakter“ und kann dort seinen Charakter anlegen und den Charakterbogen drucken.</p>
     <div class="row" role="radiogroup" aria-label="Charakter-Helfer freischalten">${[["none","für niemanden"],["all","für alle"],["some","für einzelne"]].map(([v,l])=>`<label class="inl"><input type="radio" name="cfm" value="${v}"> ${l}</label>`).join("")}</div>
     <div id="cfpl" class="row" style="margin-top:8px"></div></div>
   ${list.length?`<div class="tbl"><table><thead><tr><th>Name</th><th>Status</th><th>Banner</th><th>Charakter</th><th>Zuletzt da</th><th class="noprint"></th></tr></thead><tbody>
   ${list.map(u=>`<tr><td><a href="#/dm/spieler/${encodeURIComponent(u.email)}">${esc(u.name)}</a><br><span class="sub">${esc(u.email)}</span></td><td>${statusPill(u.status)}</td>
     <td>${u.faction?`<span class="pill ${u.faction}">${factionLabel(u.faction)}</span>`:'<span class="sub">–</span>'}</td>
     <td>${u.char&&charLine(u.char)?esc(charLine(u.char)):'<span class="sub">noch leer</span>'}</td>
     <td class="num">${when(u.last_seen)}</td>
     <td class="noprint">${u.status==="pending"?`<button class="btn small" data-approve="${esc(u.email)}">Freigeben</button>`:""}</td></tr>`).join("")}</tbody></table></div>`
   :`<div class="card"><p>Noch niemand hat sich angemeldet. Schicke deinen Spielenden den Link zur Seite. Sie melden sich mit ihrer E-Mail-Adresse an und legen ihr Konto an.</p></div>`}`;
  main.querySelectorAll("[data-approve]").forEach(b=>b.onclick=async()=>{ await api("dm/users/"+encodeURIComponent(b.dataset.approve),"PATCH",{status:"active"}); toast("Freigegeben."); viewDmPlayers(); });
  let cf = await api("dm/charfeature");
  const act = list.filter(u=>u.status!=="blocked");
  const drawCf = () => { main.querySelectorAll('[name="cfm"]').forEach(r=>r.checked = r.value===cf.mode);
    $("#cfpl").innerHTML = cf.mode==="some" ? (act.map(u=>`<label class="inl"><input type="checkbox" data-cfp="${esc(u.email)}" ${cf.players.includes(u.email)?"checked":""}> ${esc(u.name)}</label>`).join("") || '<span class="sub">Noch keine Spielenden.</span>') : ""; 
    main.querySelectorAll("[data-cfp]").forEach(c=>c.onchange=()=>save("some", [...main.querySelectorAll("[data-cfp]:checked")].map(x=>x.dataset.cfp))); };
  const save = async (mode, players) => { cf = await api("dm/charfeature","PUT",{mode, players}); drawCf(); toast(mode==="none"?"Charakter-Helfer gesperrt.":mode==="all"?"Charakter-Helfer für alle freigeschaltet.":"Gespeichert."); };
  main.querySelectorAll('[name="cfm"]').forEach(r=>r.onchange=()=>{ if(r.value==="some"){ cf.mode="some"; drawCf(); if(cf.players.length) save("some", cf.players); } else save(r.value, []); });
  drawCf();
}
async function viewDmPlayer(email){
  const ov = S.ov || await loadOv();
  let r; try{ r=await api("dm/users/"+encodeURIComponent(email)); }catch(e){ main.innerHTML=`<div class="banner warn">${esc(e.message)}</div>`; return; }
  const u=r.user, d=r.char?.data||{};
  const free=ov.entries.filter(e=>!r.grants.some(g=>g.id===e.id));
  main.innerHTML = `<p class="crumb"><a href="#/dm/spieler">Spielende</a></p><div class="spread"><div><h1>${esc(u.name)}</h1><p class="sub">${esc(u.email)} · seit ${when(u.created)} · zuletzt da ${when(u.last_seen)}</p></div>
   <div class="row">${statusPill(u.status)}<a class="btn ghost small" href="#/dm/vorschau/${encodeURIComponent(u.email)}">Als ${esc(u.name)} ansehen</a></div></div>
   <div class="row confirm" id="stbox" style="margin:8px 0 6px">${u.status!=="active"?`<button class="btn small" data-st="active">Freigeben</button>`:""}${u.status!=="blocked"?`<button class="btn ghost small" data-st="blocked">Sperren</button>`:""}${u.status==="blocked"?`<button class="btn ghost small" data-st="pending">Sperre aufheben</button>`:""}<button class="btn ghost small" id="pwnew">Neues Passwort erzeugen</button><button class="btn danger small" id="rm">Konto löschen</button></div>
   <div class="row" style="margin:0 0 8px"><label class="inl"><input type="checkbox" id="dm-cf"> Charakter-Helfer freigeschaltet</label><span class="sub" id="dm-cfnote"></span></div>
   <div class="row" style="margin:0 0 8px"><label for="dm-fac" class="sub">Banner</label><select id="dm-fac" style="width:auto">${[["offen","noch offen"],["horde","Horde"],["alli","Allianz"]].map(([v,l])=>`<option value="${v}" ${(u.faction||"offen")===v?"selected":""}>${l}</option>`).join("")}</select></div>
   <div id="pwbox"></div>
   <div class="cols">
    <section><h2>Charakter</h2><div class="card">${r.char?.data&&(d.race||d.cls)?`<p><b>${esc(charLine(d))}</b> <a class="btn ghost small noprint" href="#/dm/spieler/${encodeURIComponent(u.email)}/bogen">Charakterbogen drucken</a></p><div class="summary flat">${summaryHTML(d,u.faction).html}</div>
       ${d.look?`<h4>Aussehen</h4>${md(d.look)}`:""}${d.pers?`<h4>Persönlichkeit</h4>${md(d.pers)}`:""}${d.story?`<h4>Hintergrundgeschichte</h4>${md(d.story)}`:""}`:'<p class="sub">Noch nichts eingetragen.</p>'}</div>
     <h2>Notizen der Person</h2><div class="card prose">${r.char?.notes?md(r.char.notes):'<p class="sub">Keine.</p>'}</div>
     <h2>Berufe</h2><div class="card">${r.my?.prof?.length?`<ul>${r.my.prof.map(x=>`<li><b>${esc(x.name)}</b> <span class="sub">${esc(x.rank)}</span>${x.note?` – ${esc(x.note)}`:""}</li>`).join("")}</ul>`:'<p class="sub">Keine.</p>'}</div>
     <h2>Inventar</h2><div class="card">${r.my?.item?.length?`<ul class="zut">${r.my.item.slice().sort((a,b)=>a.name.localeCompare(b.name,"de")).map(x=>`<li><span>${esc(x.name)} <span class="sub">${label(ITEM_TYPES,x.type)}${x.equipped?" · angelegt":""}</span></span><b>${x.qty}</b></li>`).join("")}</ul>`:'<p class="sub">Leer.</p>'}</div>
     <h2>Verbindungen</h2><div class="card">${r.my?.contact?.length?`<ul>${r.my.contact.map(x=>`<li><b>${esc(x.name)}</b> <span class="sub">${label(RELS,x.rel)}${x.place?" · "+esc(x.place):""}</span>${x.note?`<div class="sub">${esc(x.note)}</div>`:""}</li>`).join("")}</ul>`:'<p class="sub">Keine.</p>'}</div>
     <h2>Reisetagebuch</h2><div class="card">${r.my?.journal?.length?r.my.journal.slice().sort((a,b)=>b.updated-a.updated).map(x=>`<details class="drop"><summary><span class="dt">${esc(x.title)}</span><span class="sub">${[x.day,x.place].filter(Boolean).map(esc).join(" · ")}</span></summary><div class="drop-in prose">${md(x.text||"")}</div></details>`).join(""):'<p class="sub">Keine Einträge.</p>'}</div></section>
    <section id="dm-pn"></section>
    <section><h2>Hintergrund &amp; Motivation</h2><div class="card">
      <div id="dmn-view" class="prose">${r.dmnote.text?md(r.dmnote.text):'<p class="sub">Noch nichts eingetragen.</p>'}</div>
      <textarea id="dmn" rows="20" aria-label="Hintergrund, Motivation und Notizen" hidden>${esc(r.dmnote.text||"")}</textarea>
      <div class="spread" style="margin-top:8px"><span class="sub" id="dmn-sub">Sieht nur die Spielleitung. Steht auch im Spieltisch unter „Charaktere“ bereit.${r.dmnote.updated?" Gespeichert "+when(r.dmnote.updated):""}</span>
        <span class="row"><button class="btn ghost small" id="dmn-edit">Bearbeiten</button><button class="btn small" id="dmn-save" hidden>Speichern</button></span></div></div>
     <h2>Nur für ${esc(u.name)} freigegeben</h2><div class="card">${r.grants.length?`<ul>${r.grants.map(g=>`<li><a href="#/dm/eintrag/${g.id}">${esc(g.title)}</a> <span class="sub">${catName(g.cat)}</span></li>`).join("")}</ul>`:'<p class="sub">Noch nichts.</p>'}
      ${free.length?`<label for="gr">Eintrag zusätzlich für ${esc(u.name)} freigeben</label><div class="row"><select id="gr" style="flex:1">${free.map(e=>`<option value="${e.id}">${esc(e.title)}</option>`).join("")}</select><button class="btn small" id="gr-add">Freigeben</button></div>`:""}
      <p class="sub">Freigaben für einzelne Personen verwaltest du auch direkt im Eintrag.</p></div></section>
   </div>`;
  { let cf = await api("dm/charfeature"); const box=$("#dm-cf"), me=u.email.toLowerCase();
    const draw = () => { box.checked = cf.mode==="all" || cf.players.includes(me); box.disabled = cf.mode==="all"; $("#dm-cfnote").textContent = cf.mode==="all" ? "(für alle freigeschaltet, ändern unter Spielende)" : ""; };
    box.onchange = async () => { const pl = box.checked ? [...new Set([...cf.players, me])] : cf.players.filter(x=>x!==me);
      cf = await api("dm/charfeature","PUT",{ mode: pl.length?"some":"none", players: pl }); draw(); toast(box.checked?"Charakter-Helfer freigeschaltet.":"Charakter-Helfer gesperrt."); };
    draw(); }
  $("#dm-fac").onchange = async e => { await api("dm/users/"+encodeURIComponent(email),"PATCH",{faction:e.target.value}); S.ov=null; toast("Banner geändert."); };
  main.querySelectorAll("[data-st]").forEach(b=>b.onclick=async()=>{ await api("dm/users/"+encodeURIComponent(email),"PATCH",{status:b.dataset.st}); S.ov=null; toast("Status geändert."); viewDmPlayer(email); });
  $("#pwnew").onclick=()=>confirmInline($("#stbox"),`Neues Passwort für ${u.name} erzeugen? Das bisherige gilt dann nicht mehr.`,async()=>{
    const x=await api("dm/users/"+encodeURIComponent(email)+"/password","POST",{});
    $("#pwbox").innerHTML=`<div class="banner"><b>Neues Passwort für ${esc(u.name)}:</b> <code class="pw">${esc(x.password)}</code>
      <br><span class="sub">Gib es ${esc(u.name)} persönlich oder per Nachricht weiter. Es wird nur jetzt angezeigt. Danach kann ${esc(u.name)} es unter „Konto“ ändern.</span></div>`;
    $("#stbox").innerHTML=`<span class="sub">Neues Passwort erzeugt. Alle Geräte von ${esc(u.name)} wurden abgemeldet.</span><a class="btn ghost small" href="#/dm/spieler">Zur Liste</a>`;
  });
  $("#rm").onclick=()=>confirmInline($("#stbox"),"Konto, Charakter und Notizen endgültig löschen?",async()=>{ await api("dm/users/"+encodeURIComponent(email),"DELETE"); S.ov=null; toast("Gelöscht."); location.hash="#/dm/spieler"; });
  api("notes?as="+encodeURIComponent(email)).then(x=>{ const box=$("#dm-pn"); if(!box) return; let list=x.notes;
    const draw=()=>{ box.innerHTML=`<h2>Notizen &amp; Bilder von ${esc(u.name)}</h2>${list.length?`<div class="pnote-list">${list.map(n=>noteHTML(n,{showEntry:true})).join("")}</div>`:`<div class="card"><p class="sub">Noch keine hochgeladenen Notizen.</p></div>`}`;
      box.querySelectorAll("[data-ndel]").forEach(b=>b.onclick=()=>{ const id=b.closest(".pnote").dataset.nid; confirmInline(b.closest(".row"),"Notiz löschen?",async()=>{ await api("notes/"+id,"DELETE"); list=list.filter(n=>n.id!==id); toast("Gelöscht."); draw(); }); }); };
    draw(); }).catch(()=>{});
  { const ta=$("#dmn"), vw=$("#dmn-view"), eb=$("#dmn-edit"), sb=$("#dmn-save");
    const edit=on=>{ ta.hidden=!on; vw.hidden=on; sb.hidden=!on; eb.textContent=on?"Abbrechen":"Bearbeiten"; if(on) ta.focus(); };
    eb.onclick=()=>{ const on=ta.hidden; if(!on) ta.value=vw.dataset.raw??ta.value; edit(on); };
    vw.dataset.raw=ta.value;
    sb.onclick=async()=>{ const t=ta.value; await api("dm/users/"+encodeURIComponent(email)+"/note","PUT",{text:t});
      vw.dataset.raw=t; vw.innerHTML=t?md(t):'<p class="sub">Noch nichts eingetragen.</p>'; S.ov=null; edit(false); toast("Gespeichert."); }; }
  const ga=$("#gr-add"); if(ga) ga.onclick=async()=>{ const id=$("#gr").value; const x=await api("dm/entries/"+id);
    await api("dm/entries/"+id,"PUT",{...x.entry, players:[...x.players, email]}); S.ov=null; toast("Freigegeben."); viewDmPlayer(email); };
}

/* ---------- Routing ---------- */
async function route(){
  if(window.THEME && !(location.hash||"").startsWith("#/dm/design")) THEME.reset();
  setNav(); renderFooter();
  const h=(location.hash||"#/").slice(1);
  const [pathPart, query] = h.split("?");
  const as = new URLSearchParams(query||"").get("as");
  const p = pathPart.split("/").filter(Boolean).map(decodeURIComponent);
  window.scrollTo(0,0);
  try{
    document.body.classList.remove("onboarding","print-sheet");
    if(p[0]==="anmelden" || p[0]==="registrieren") return S.me ? afterLogin() : viewAuth(p[0]==="anmelden"?"login":"signup");
    if(p[0]==="einrichten") return S.me ? afterLogin() : viewDmSetup();
    if(p[0]==="bildnachweise") return await viewCredits();
    if(!S.me) return viewAuth("signup");
    if(S.me.isDM && S.live===undefined){ await loadLive(); setNav(); }
    if(!S.me.isDM && (!S.me.user || !S.me.user.faction)){
      if(FEATURES.onboarding) return viewOnboarding();
      // Ohne Charaktererstellung: Banner bleibt offen, direkt weiter ins Wiki
      const r = await api("register","POST",{ name: S.me.user?.name || S.me.email.split("@")[0], faction: "offen" }); S.me.user = r.user;
      try{ sessionStorage.removeItem("ob"); }catch(e){}
      if(!location.hash || location.hash==="#/"){ location.hash = PLAYER_START(); return; }
    }
    if(p[0]==="konto") return viewAccount();
    if(p[0]==="azeroth") return viewAzeroth();
    if(!S.me.isDM && S.me.user.status!=="active") return p[0]==="charakter"&&S.me.user.status==="pending"&&FEATURES.charCreator ? await viewChar() : await viewWaiting();
    if(p[0]==="dm"){
      if(!S.me.isDM) { location.hash="#/"; return; }
      if(!p[1]) return await viewDmHome();
      if(p[1]==="eintraege") return await viewDmEntries();
      if(p[1]==="eintrag") return await viewDmEditor(p[2]||"neu");
      if(p[1]==="kapitel") return await viewDmChapters();
      if(p[1]==="posteingang") return await viewDmInbox();
      if(p[1]==="design") return await viewDmDesign();
      if(p[1]==="musik") return await viewDmMusic();
      if(p[1]==="tisch") return await viewDmTable(p[2]||"");
      if(p[1]==="sessions") return await viewDmSessions();
      if(p[1]==="session" && p[2]) return p[3]==="live" ? await viewDmLive(p[2]) : await viewDmSession(p[2]);
      if(p[1]==="texte") return await viewDmTexts();
      if(p[1]==="spieler") return p[2] ? (p[3]==="bogen" ? await viewPrintSheet(p[2]) : await viewDmPlayer(p[2])) : await viewDmPlayers();
      if(p[1]==="vorschau" && p[2]) return await viewPlayerHome(p[2]);
    }
    const asE = S.me.isDM ? as : null;
    if(p[0]==="wiki") return await viewWiki(p[1]||"", asE);
    // Spielleitung: Einträge öffnen sich direkt bearbeitbar; die reine Ansicht gibt es unter #/ansicht/…
    if(p[0]==="eintrag" && p[1]) return S.me.isDM && !asE ? await viewDmEditor(p[1]) : await viewEntry(p[1], asE);
    if(p[0]==="ansicht" && p[1] && S.me.isDM) return await viewEntry(p[1]);
    if(p[0]==="karte") return await viewMap(p[1]?decodeURIComponent(p[1]):null);
    if(!S.me.isDM){
      if(p[0]==="charakter"){ if(!FEATURES.charCreator){ location.hash = PLAYER_START(); return; } return p[1]==="bogen" ? await viewPrintSheet() : await viewCharSheet(); }
      if(p[0]==="inventar") return await viewInventory();
      if(p[0]==="berufe") return await viewProfessions();
      if(p[0]==="tagebuch") return await viewJournal(p[1]);
      if(p[0]==="notizen") return await viewNotes();
      if(p[0]==="verbindungen") return await viewContacts();
      return await viewHub();
    }
    if(p[0]==="charakter") return await viewChar();
    return await viewPlayerHome(null);
  }catch(e){ main.innerHTML=`<div class="banner warn"><b>Das hat nicht geklappt.</b><br>${esc(e.message)}</div>`; }
  finally{ main.focus({preventScroll:true}); }
}
$("#menubtn").onclick = () => { const o=document.body.classList.toggle("navopen"); $("#menubtn").setAttribute("aria-expanded", String(o)); };
boot();
