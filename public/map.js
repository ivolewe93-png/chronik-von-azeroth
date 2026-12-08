/* ---------- Interaktive Karte ----------
   Wie die Weltkarte im Spiel: Gebiete anklicken und tiefer hineinzoomen, Rechtsklick oder „Hinauszoomen“ geht eine Ebene zurück.
   Rechts steht immer der passende Wiki-Eintrag. Jede Karte ist ein Eintrag mit einem Bild „Als Karte“.
   Spielende sehen nicht freigeschaltete Gebiete grau und können sie nicht anklicken. */

const MAP = { data:null, edit:false, draft:null, sel:null };

function mapPts(pts, W, H){ return pts.map(([x,y])=>`${(x*W).toFixed(1)},${(y*H).toFixed(1)}`).join(" "); }
function mapBox(pts){ const xs=pts.map(p=>p[0]), ys=pts.map(p=>p[1]); return { x0:Math.min(...xs), x1:Math.max(...xs), y0:Math.min(...ys), y1:Math.max(...ys) }; }
function mapCentroid(pts){ if(pts.length===1) return pts[0]; const b=mapBox(pts); return [(b.x0+b.x1)/2,(b.y0+b.y1)/2]; }

async function viewMap(id){
  let d;
  try{ d = await api("map"+(id?"/"+encodeURIComponent(id):"")); }
  catch(err){
    main.innerHTML = `<h1>Karte</h1>${S.me.isDM
      ? `<div class="card"><p><b>Noch keine Karte angelegt.</b></p><p>So geht's: Öffne den Eintrag <i>Azeroth</i> (oder einen anderen), entsperre „Text &amp; Bilder“, lade die Weltkarte hoch und klicke beim Bild auf <b>„Als Karte“</b>. Danach erscheint sie hier, und du kannst Gebiete einzeichnen.</p><p><a class="btn" href="#/dm/eintraege">Zu den Einträgen</a></p></div>`
      : `<div class="card"><p class="sub">Die Spielleitung hat noch keine Karte freigegeben.</p></div>`}`;
    return;
  }
  MAP.data = d; MAP.draft = null; MAP.sel = d.focus || null;
  if(!d.map){ location.hash = "#/eintrag/"+encodeURIComponent(d.id); return; }
  const dm = S.me.isDM, W = 1000, H = Math.round(1000*(d.map.h||700)/(d.map.w||1000));
  const up = d.path.length>1 ? d.path[d.path.length-2] : null;
  main.innerHTML = `<div class="wmap ${MAP.edit?"editing":""} ${S.me.isDM?"dm":""} ${MAP.noside?"noside":""}">
   <div class="mappane">
    <div class="spread mapbar"><nav class="mapcrumb" aria-label="Kartenebenen">${d.path.map((p,i)=>i<d.path.length-1?`<a href="#/karte/${encodeURIComponent(p.id)}">${esc(p.title)}</a><span aria-hidden="true">›</span>`:`<b>${esc(p.title)}</b>`).join("")}</nav>
     <div class="row">${up?`<a class="btn ghost small" href="#/karte/${encodeURIComponent(up.id)}" title="Auch per Rechtsklick auf die Karte">⤺ Hinauszoomen</a>`:""}
      <button type="button" class="btn ghost small" id="mp-side" title="Text rechts ein- oder ausblenden" aria-pressed="${MAP.noside?"true":"false"}">${MAP.noside?"📖 Text zeigen":"📖 Text ausblenden"}</button>
      <button type="button" class="btn ghost small" id="mp-fs" title="Vollbild (Esc beendet)">${mapIsFs()?"✕ Vollbild beenden":"⛶ Vollbild"}</button>
      ${dm?`<button type="button" class="btn ${MAP.edit?"":"ghost"} small" id="mp-edit">${MAP.edit?"Bearbeiten beenden":"Karte bearbeiten"}</button>`:""}</div></div>
    ${dm&&MAP.edit?`<div class="maptools row"><button type="button" class="btn small" data-tool="poly">⬠ Gebiet zeichnen</button><button type="button" class="btn small" data-tool="pin">📍 Ort setzen</button>
      ${d.isRoot?`<span class="sub">Startkarte</span>`:`<button type="button" class="btn ghost small" id="mp-root">Als Startkarte festlegen</button>`}<span class="sub" id="mp-hint">Wähle ein Werkzeug. Gebiete: Punkte um das Gebiet klicken, auf den ersten Punkt klicken oder doppelklicken zum Abschließen.</span></div>`:""}
    <div class="mapstage-wrap"><div class="mapstage" id="mstage" style="aspect-ratio:${W}/${H};--ar:${(W/H).toFixed(4)}">
     <img src="/api/images/${d.map.image}" alt="Karte: ${esc(d.map.title)}" draggable="false">
     <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" id="msvg" aria-label="Gebiete auf der Karte"></svg>
     <div class="maptip" id="mtip" hidden></div>
    </div></div>
    ${!dm?"":`<p class="sub noprint">Grau = für Spielende noch gesperrt (du kannst trotzdem hinein). ${MAP.edit?"":"Rechtsklick auf die Karte zoomt hinaus."}</p>`}
   </div>
   <aside class="mapside" id="mside" aria-live="polite"></aside></div>`;
  const svg = $("#msvg"), tip = $("#mtip"), stage = $("#mstage");
  const draw = () => {
    const sp = d.spots;
    svg.innerHTML = sp.filter(s=>s.kind==="poly").map(s=>`<polygon class="spot ${s.locked?"locked":""} ${MAP.sel===s.id?"sel":""}" data-sid="${s.id}" points="${mapPts(s.pts,W,H)}" ${s.locked&&!dm?'aria-disabled="true"':`tabindex="0" role="link" aria-label="${esc(s.title||"")}"`}/>`).join("")
      + sp.filter(s=>s.kind==="pin").map(s=>{ const [x,y]=s.pts[0]; return `<g class="pin ${s.locked?"locked":""} ${MAP.sel===s.id?"sel":""}" data-sid="${s.id}" ${s.locked&&!dm?'aria-disabled="true"':`tabindex="0" role="link" aria-label="${esc(s.title||"")}"`}>
        <circle cx="${x*W}" cy="${y*H}" r="${Math.max(7,W/110)}"/>${s.title&&(!s.locked||dm)?`<text x="${x*W}" y="${y*H-Math.max(12,W/70)}" text-anchor="middle">${esc(s.title)}</text>`:""}</g>`; }).join("")
      + (MAP.draft ? (MAP.draft.kind==="poly"
          ? `<polyline class="draft" points="${mapPts(MAP.draft.pts,W,H)}"/>${MAP.draft.pts.map(([x,y],i)=>`<circle class="draftpt ${i===0?"first":""}" cx="${x*W}" cy="${y*H}" r="6"/>`).join("")}`
          : MAP.draft.pts.length?`<circle class="draftpt first" cx="${MAP.draft.pts[0][0]*W}" cy="${MAP.draft.pts[0][1]*H}" r="8"/>`:"") : "");
    svg.querySelectorAll("[data-sid]").forEach(el=>{ const s=sp.find(x=>x.id===el.dataset.sid);
      const name = s.title ? (s.locked&&dm?"🔒 "+s.title:s.title) : "";
      el.onmouseenter=()=>{ if(!name||(s.locked&&!dm)) return; tip.textContent=name; tip.hidden=false; };
      el.onmouseleave=()=>{ tip.hidden=true; };
      const go=()=>{ if(MAP.draft) return; if(s.locked&&!dm) return; if(MAP.edit){ MAP.sel=s.id; draw(); spotForm(s); return; } openSpot(s); };
      el.onclick=ev=>{ if(MAP.draft) return; ev.stopPropagation(); go(); };
      el.onkeydown=ev=>{ if(ev.key==="Enter"||ev.key===" "){ ev.preventDefault(); go(); } };
    });
  };
  const openSpot = s => {
    if(!s.target) return;
    if(s.hasMap){ // ins Gebiet hineinzoomen wie im Spiel
      const b=mapBox(s.pts), cx=(b.x0+b.x1)/2*100, cy=(b.y0+b.y1)/2*100, sc=Math.min(6, Math.max(1.4, 0.9/Math.max(b.x1-b.x0, b.y1-b.y0, 0.05)));
      stage.style.transformOrigin=`${cx}% ${cy}%`; stage.classList.add("zoomin"); stage.style.transform=`scale(${sc})`;
      setTimeout(()=>{ location.hash="#/karte/"+encodeURIComponent(s.target); }, matchMedia("(prefers-reduced-motion: reduce)").matches?0:420);
      return; }
    MAP.sel=s.id; draw(); history.replaceState(null,"","#/karte/"+encodeURIComponent(s.target)); showSide(s.target);
  };
  // Rechtsklick = hinauszoomen
  stage.oncontextmenu = ev => { if(MAP.edit||!up) return; ev.preventDefault(); stage.classList.add("zoomout"); setTimeout(()=>location.hash="#/karte/"+encodeURIComponent(up.id), 250); };
  // Bearbeiten: zeichnen
  const pos = ev => { const r=stage.getBoundingClientRect(); return [Math.min(1,Math.max(0,(ev.clientX-r.left)/r.width)), Math.min(1,Math.max(0,(ev.clientY-r.top)/r.height))]; };
  stage.onclick = ev => {
    if(!MAP.draft) { if(!MAP.edit){ MAP.sel=null; draw(); showSide(d.map.entry); history.replaceState(null,"","#/karte/"+encodeURIComponent(d.map.entry)); } return; }
    const p=pos(ev);
    if(MAP.draft.kind==="pin"){ MAP.draft.pts=[p]; draw(); finishDraft(); return; }
    const f=MAP.draft.pts[0], r=stage.getBoundingClientRect();
    if(MAP.draft.pts.length>=3 && Math.hypot((p[0]-f[0])*r.width,(p[1]-f[1])*r.height)<12){ finishDraft(); return; }
    MAP.draft.pts.push(p); draw(); $("#mp-hint").textContent=`${MAP.draft.pts.length} Punkte. ${MAP.draft.pts.length>=3?"Auf den ersten Punkt klicken oder doppelklicken zum Abschließen.":"Weiter um das Gebiet klicken."} Esc bricht ab.`;
  };
  stage.ondblclick = ev => { if(MAP.draft?.kind==="poly"){ ev.preventDefault(); if(MAP.draft.pts.length>3) MAP.draft.pts.pop(); if(MAP.draft.pts.length>=3) finishDraft(); } };
  const onKey = ev => { if(ev.key==="Escape"&&MAP.draft){ MAP.draft=null; draw(); showSide(MAP.sel?d.spots.find(s=>s.id===MAP.sel)?.target:d.map.entry); } };
  document.addEventListener("keydown", onKey); window.addEventListener("hashchange", ()=>document.removeEventListener("keydown", onKey), { once:true });
  const finishDraft = () => { draw(); spotForm(null); };
  // Formular rechts: Gebiet/Ort mit einem Eintrag verbinden
  const spotForm = async (s) => {
    const side=$("#mside"); const ov = S.ov || await loadOv();
    const opts = ov.entries.filter(e=>e.id!==d.map.entry).sort((a,b)=>a.title.localeCompare(b.title,"de"));
    side.innerHTML = `<div class="card"><h2>${s?(s.kind==="pin"?"Ort":"Gebiet")+" bearbeiten":(MAP.draft.kind==="pin"?"Neuer Ort":"Neues Gebiet")}</h2>
      <label for="sp-t">Welcher Eintrag gehört dazu?</label><input type="search" id="sp-q" placeholder="Eintrag suchen …" aria-label="Einträge filtern">
      <select id="sp-t" size="8">${opts.map(e=>`<option value="${e.id}" ${s&&s.target===e.id?"selected":""}>${esc(e.title)} · ${catName(e.cat)}${e.maps?" · hat Karte":""}</option>`).join("")}</select>
      <p class="sub">Hat der Eintrag selbst ein Bild „Als Karte“, zoomt ein Klick hinein. Sonst erscheint nur sein Text rechts.</p>
      <div class="row"><button type="button" class="btn" id="sp-save">${s?"Übernehmen":"Speichern"}</button><button type="button" class="btn ghost" id="sp-cancel">Abbrechen</button>${s?`<span class="confirm" id="sp-delbox"><button type="button" class="btn danger" id="sp-del">Löschen</button></span>`:""}</div></div>`;
    const q=$("#sp-q"), sel=$("#sp-t"); q.oninput=()=>{ const t=q.value.toLowerCase(); [...sel.options].forEach(o=>o.hidden=t&&!o.textContent.toLowerCase().includes(t)); };
    q.focus();
    $("#sp-cancel").onclick=()=>{ MAP.draft=null; MAP.sel=null; draw(); showSide(d.map.entry); };
    $("#sp-save").onclick=async()=>{ const target=sel.value; if(!target){ toast("Bitte einen Eintrag wählen."); return; }
      try{ if(s) await api("dm/map/spots/"+s.id,"PUT",{target}); else await api("dm/map/spots","POST",{map_id:d.map.entry, target, kind:MAP.draft.kind, pts:MAP.draft.pts});
        toast(s?"Geändert.":"Gespeichert."); MAP.draft=null; viewMap(d.map.entry); }catch(err){ toast(err.message); } };
    if(s) $("#sp-del").onclick=()=>confirmInline($("#sp-delbox"),"Gebiet von der Karte entfernen? (Der Eintrag bleibt.)",async()=>{ await api("dm/map/spots/"+s.id,"DELETE"); toast("Entfernt."); viewMap(d.map.entry); });
  };
  if(dm){
    const eb=$("#mp-edit"); if(eb) eb.onclick=()=>{ MAP.edit=!MAP.edit; MAP.draft=null; viewMap(d.map.entry); };
    main.querySelectorAll("[data-tool]").forEach(b=>b.onclick=()=>{ MAP.draft={kind:b.dataset.tool, pts:[]}; MAP.sel=null; draw();
      $("#mp-hint").textContent = b.dataset.tool==="pin" ? "Klicke auf die Stelle des Ortes. Esc bricht ab." : "Klicke Punkt für Punkt um das Gebiet. Esc bricht ab."; });
    const rb=$("#mp-root"); if(rb) rb.onclick=async()=>{ try{ await api("dm/map/root","PUT",{id:d.map.entry}); toast("Ist jetzt die Startkarte."); viewMap(d.map.entry); }catch(err){ toast(err.message); } };
  }
  $("#mp-fs").onclick = () => mapToggleFs();
  $("#mp-side").onclick = () => { MAP.noside = !MAP.noside; main.querySelector(".wmap").classList.toggle("noside", MAP.noside);
    const b=$("#mp-side"); b.textContent = MAP.noside?"📖 Text zeigen":"📖 Text ausblenden"; b.setAttribute("aria-pressed", MAP.noside?"true":"false"); };
  draw();
  const focusSpot = d.spots.find(s=>s.id===d.focus);
  showSide(focusSpot ? focusSpot.target : d.map.entry);
}

// Rechte Spalte: Wiki-Text des gewählten Gebiets mit Verknüpfungen
async function showSide(id){
  const side=$("#mside"); if(!side||!id) return;
  side.innerHTML = `<p class="sub">Lädt …</p>`;
  let e; try{ e = (await api("entries/"+encodeURIComponent(id))).entry; }catch(err){ side.innerHTML=`<p class="sub">Dazu gibt es noch keinen Eintrag.</p>`; return; }
  if($("#mside")!==side) return;
  const mapped = new Set(MAP.data?.mapped||[]);
  const href = x => mapped.has(x) ? "#/karte/"+encodeURIComponent(x) : "#/eintrag/"+encodeURIComponent(x);
  side.innerHTML = `<p class="crumb">${catName(e.cat)}${S.me.isDM&&MAP.data?.spots.find(s=>s.target===id)?.hint?` · 🔒 ${esc(MAP.data.spots.find(s=>s.target===id).hint)}`:""}</p>
    <h2 class="ugc">${esc(e.title)}</h2>
    ${e.cover&&!(MAP.data?.map?.entry===e.id)?`<figure class="img cover small">${coverImg(e.cover, e.cover_pos, "", e.title)}</figure>`:""}
    <div class="prose ugc">${md(e.body||"")||'<p class="sub">Noch kein Text.</p>'}</div>
    ${e.links?.length?`<h3>Siehe auch</h3><div class="maplinks">${e.links.map(l=>`<a class="btn ghost small" href="${href(l.id)}">${mapped.has(l.id)?"🗺 ":""}${esc(l.label||l.title)}</a>`).join("")}</div>`:""}
    <p class="noprint" style="margin-top:14px"><a class="btn ghost small" href="#/eintrag/${encodeURIComponent(e.id)}">${S.me.isDM?"Eintrag bearbeiten":"Im Wiki öffnen"}</a></p>`;
  if(typeof linkMentions==="function") try{ linkMentions(side.querySelector(".prose"), e); }catch(x){}
}

/* Vollbild: das ganze Hauptfenster (Karte + Text) bleibt beim Hinein- und Hinauszoomen im Vollbild.
   Wo der Browser kein echtes Vollbild kann (z. B. iPhone), füllt die Karte das Fenster. */
function mapIsFs(){ return document.fullscreenElement===main || main.classList.contains("fakefs"); }
function mapFsLabel(){ const b=document.getElementById("mp-fs"); if(b) b.textContent = mapIsFs()?"✕ Vollbild beenden":"⛶ Vollbild"; }
async function mapToggleFs(){
  if(mapIsFs()){ if(document.fullscreenElement) await document.exitFullscreen().catch(()=>{}); main.classList.remove("fakefs","mapfs"); mapFsLabel(); return; }
  main.classList.add("mapfs");
  if(main.requestFullscreen){ try{ await main.requestFullscreen({ navigationUI:"hide" }); mapFsLabel(); return; }catch(e){} }
  main.classList.add("fakefs"); mapFsLabel();
}
document.addEventListener("fullscreenchange", () => { if(document.fullscreenElement!==main) main.classList.remove("mapfs"); mapFsLabel(); });
document.addEventListener("keydown", ev => { if(ev.key==="Escape" && main.classList.contains("fakefs") && !MAP.draft){ main.classList.remove("fakefs","mapfs"); mapFsLabel(); } });
window.addEventListener("hashchange", () => { if(!location.hash.startsWith("#/karte") && mapIsFs()){ if(document.fullscreenElement) document.exitFullscreen().catch(()=>{}); main.classList.remove("fakefs","mapfs"); } });
