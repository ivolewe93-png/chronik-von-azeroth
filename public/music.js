/* Chronik von Azeroth – Musik für die Spielleitung.
   Liste von Gebieten mit YouTube-Videos oder -Playlists; ein kleiner Player bleibt unten am Rand
   und spielt weiter, während die Spielleitung durch andere Seiten klickt. */
"use strict";

const MUSIC = { tracks: [], cur: -1, mode: "one", vol: 60, yt: null, ready: false, pending: null, loaded: false, playing: false };
try { const s = JSON.parse(localStorage.getItem("music-prefs") || "{}"); if (s.vol !== undefined) MUSIC.vol = s.vol; if (s.mode) MUSIC.mode = s.mode; } catch (e) {}
const savePrefs = () => { try { localStorage.setItem("music-prefs", JSON.stringify({ vol: MUSIC.vol, mode: MUSIC.mode })); } catch (e) {} };

// YouTube-Link oder ID auslesen: Video (watch?v=, youtu.be/, /embed/, /shorts/, /live/) und/oder Playlist (list=)
function parseYouTube(input){
  const s = String(input || "").trim(); if (!s) return null;
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return { yt: s, list: "" };
  let u; try { u = new URL(s.includes("://") ? s : "https://" + s); } catch (e) { return null; }
  if (!/(^|\.)youtube\.com$|(^|\.)youtube-nocookie\.com$|^youtu\.be$|^music\.youtube\.com$/.test(u.hostname)) return null;
  let yt = u.searchParams.get("v") || "";
  if (u.hostname === "youtu.be") yt = u.pathname.slice(1, 12);
  const m = u.pathname.match(/\/(embed|shorts|live|v)\/([A-Za-z0-9_-]{11})/); if (m) yt = m[2];
  const list = u.searchParams.get("list") || "";
  const ok = { yt: /^[A-Za-z0-9_-]{11}$/.test(yt) ? yt : "", list: /^[A-Za-z0-9_-]{10,64}$/.test(list) ? list : "" };
  return ok.yt || ok.list ? ok : null;
}
const ytSearch = q => "https://www.youtube.com/results?search_query=" + encodeURIComponent(q + " music World of Warcraft");

function loadYTApi(){
  if (MUSIC.loaded) return; MUSIC.loaded = true;
  window.onYouTubeIframeAPIReady = () => {
    MUSIC.yt = new YT.Player("mdock-video", { width: 240, height: 135, host: "https://www.youtube-nocookie.com",
      playerVars: { autoplay: 1, controls: 1, rel: 0, modestbranding: 1, playsinline: 1 },
      events: {
        onReady: () => { MUSIC.ready = true; MUSIC.yt.setVolume(MUSIC.vol); if (MUSIC.pending !== null) { const i = MUSIC.pending; MUSIC.pending = null; playTrack(i); } },
        onStateChange: ev => {
          MUSIC.playing = ev.data === 1; drawDock();
          if (ev.data === 0) { // zu Ende
            const t = MUSIC.tracks[MUSIC.cur];
            if (t && t.list && !t.yt) return; // Playlist läuft über setLoop weiter
            if (MUSIC.mode === "one") { MUSIC.yt.seekTo(0); MUSIC.yt.playVideo(); } else nextTrack(1);
          }
        },
        onError: ev => { const msg = { 2: "Ungültiger Link.", 5: "Das Video lässt sich hier nicht abspielen.", 100: "Das Video gibt es nicht mehr.", 101: "Das Video darf nicht eingebettet werden.", 150: "Das Video darf nicht eingebettet werden." }[ev.data] || "Das Video lässt sich nicht abspielen.";
          const el = document.querySelector("#mdock .md-err"); if (el) el.textContent = msg + " Bitte einen anderen Link wählen."; }
      } });
  };
  const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.async = true;
  s.onerror = () => { const el = document.querySelector("#mdock .md-err"); if (el) el.textContent = "YouTube konnte nicht geladen werden."; };
  document.head.appendChild(s);
}
function ensureDock(){
  let d = document.getElementById("mdock"); if (d) return d;
  d = document.createElement("aside"); d.id = "mdock"; d.className = "mdock noprint"; d.setAttribute("aria-label", "Musik");
  d.innerHTML = `<div class="md-video"><div id="mdock-video"></div></div><div class="md-body"><div class="md-title"></div><div class="md-err" role="status"></div>
    <div class="md-ctrl"><button type="button" data-m="prev" aria-label="Vorheriges Gebiet">⏮</button><button type="button" data-m="play" aria-label="Abspielen oder anhalten">⏯</button><button type="button" data-m="next" aria-label="Nächstes Gebiet">⏭</button>
    <label class="md-vol">🔊<input type="range" min="0" max="100" value="${MUSIC.vol}" aria-label="Lautstärke"></label>
    <button type="button" data-m="mode" class="md-mode"></button><a href="#/dm/musik" class="md-list" title="Zur Musikliste">Liste</a><button type="button" data-m="small" aria-label="Player verkleinern">▾</button><button type="button" data-m="close" aria-label="Musik beenden">✕</button></div></div>`;
  document.body.appendChild(d);
  d.querySelector("[data-m=prev]").onclick = () => nextTrack(-1);
  d.querySelector("[data-m=next]").onclick = () => nextTrack(1);
  d.querySelector("[data-m=play]").onclick = () => { if (!MUSIC.yt || !MUSIC.ready) return; MUSIC.playing ? MUSIC.yt.pauseVideo() : MUSIC.yt.playVideo(); };
  d.querySelector("[data-m=mode]").onclick = () => { MUSIC.mode = MUSIC.mode === "one" ? "all" : "one"; savePrefs(); drawDock(); };
  d.querySelector("[data-m=small]").onclick = () => { d.classList.toggle("small"); };
  d.querySelector("[data-m=close]").onclick = stopMusic;
  d.querySelector(".md-vol input").oninput = e => { MUSIC.vol = Number(e.target.value); if (MUSIC.ready) MUSIC.yt.setVolume(MUSIC.vol); savePrefs(); };
  document.body.classList.add("has-mdock");
  return d;
}
function drawDock(){
  const d = document.getElementById("mdock"); if (!d) return;
  const t = MUSIC.tracks[MUSIC.cur];
  d.querySelector(".md-title").innerHTML = t ? `<b>${esc(t.title)}</b>${t.group ? ` <span>${esc(t.group)}</span>` : ""}` : "";
  d.querySelector("[data-m=play]").textContent = MUSIC.playing ? "⏸" : "▶";
  d.querySelector("[data-m=mode]").textContent = MUSIC.mode === "one" ? "🔂 Gebiet wiederholen" : "🔁 Liste durchlaufen";
  document.querySelectorAll("[data-play]").forEach(b => { const on = MUSIC.tracks[MUSIC.cur]?.id === b.dataset.play; b.classList.toggle("on", on); b.closest(".mtrack")?.classList.toggle("now", on); });
}
function playTrack(i){
  const t = MUSIC.tracks[i]; if (!t) return;
  MUSIC.cur = i; ensureDock(); drawDock();
  const e = document.querySelector("#mdock .md-err"); if (e) e.textContent = "";
  if (!MUSIC.ready) { MUSIC.pending = i; loadYTApi(); return; }
  if (t.yt) MUSIC.yt.loadVideoById(t.yt);
  else if (t.list) { MUSIC.yt.loadPlaylist({ list: t.list, listType: "playlist", index: 0 }); setTimeout(() => { try { MUSIC.yt.setLoop(true); } catch (x) {} }, 800); }
  MUSIC.yt.setVolume(MUSIC.vol);
}
function nextTrack(step){ if (!MUSIC.tracks.length) return; playTrack(((MUSIC.cur < 0 ? 0 : MUSIC.cur + step) % MUSIC.tracks.length + MUSIC.tracks.length) % MUSIC.tracks.length); }
function stopMusic(){
  try { MUSIC.yt && MUSIC.yt.stopVideo(); } catch (e) {}
  try { MUSIC.yt && MUSIC.yt.destroy(); } catch (e) {}
  MUSIC.yt = null; MUSIC.ready = false; MUSIC.loaded = false; MUSIC.playing = false; MUSIC.cur = -1;
  document.getElementById("mdock")?.remove(); document.body.classList.remove("has-mdock"); drawDock();
}

/* ---------- Seite: Musik ---------- */
async function viewDmMusic(){
  MUSIC.tracks = (await api("dm/music")).tracks;
  let editId = null;
  const groups = () => [...new Set(MUSIC.tracks.map(t => t.group).filter(Boolean))];
  const save = async () => { const r = await api("dm/music", "PUT", { tracks: MUSIC.tracks }); MUSIC.tracks = r.tracks; };
  const draw = () => {
    const cur = editId ? MUSIC.tracks.find(t => t.id === editId) : null;
    const byGroup = {}; MUSIC.tracks.forEach((t, i) => (byGroup[t.group || "Ohne Gruppe"] ||= []).push([t, i]));
    main.innerHTML = `<h1>Musik</h1><p class="lead">Hintergrundmusik für eure Sessions. Klicke auf ein Gebiet, um es abzuspielen. Der Player bleibt unten am Rand und spielt weiter, während du andere Seiten öffnest. Die Spielenden hören davon nichts, die Musik läuft nur auf deinem Gerät.</p>
      <form id="mf" class="card" novalidate><h2>${cur ? "Gebiet bearbeiten" : "Gebiet hinzufügen"}</h2>
        <div class="cgrid"><div><label for="m-title">Gebiet / Titel *</label><input type="text" id="m-title" maxlength="80" value="${esc(cur?.title || "")}" placeholder="z. B. Westfall"></div>
        <div><label for="m-group">Gruppe</label><input type="text" id="m-group" maxlength="60" list="m-groups" value="${esc(cur?.group || "")}" placeholder="z. B. Östliche Königreiche, Dungeons, Kampf"></div>
        <div class="full"><label for="m-url">YouTube-Link *</label><div class="row"><input type="url" id="m-url" style="flex:1" value="${cur ? esc(cur.yt ? "https://www.youtube.com/watch?v=" + cur.yt + (cur.list ? "&list=" + cur.list : "") : "https://www.youtube.com/playlist?list=" + cur.list) : ""}" placeholder="https://www.youtube.com/watch?v=…">
          <a class="btn ghost small" id="m-find" href="#" target="_blank" rel="noopener noreferrer">Auf YouTube suchen</a></div>
          <p class="sub">Video- oder Playlist-Link einfügen. Tipp: Lange Ambient-Videos („1 hour“) eignen sich gut als Untermalung.</p></div>
        <div class="full"><label for="m-note">Notiz</label><input type="text" id="m-note" maxlength="200" value="${esc(cur?.note || "")}" placeholder="z. B. für die Ankunft in Späherkuppe"></div></div>
        <datalist id="m-groups">${groups().map(g => `<option value="${esc(g)}">`).join("")}</datalist>
        <p class="err" id="m-err" role="alert"></p><div class="row"><button class="btn" type="submit">${cur ? "Speichern" : "Hinzufügen"}</button>${cur ? '<button type="button" class="btn ghost" id="m-cancel">Abbrechen</button>' : ""}</div></form>
      ${MUSIC.tracks.length ? Object.entries(byGroup).map(([g, list]) => `<h2>${esc(g)}</h2><div class="mlist">${list.map(([t, i]) => `<div class="mtrack">
          <button type="button" class="mplay" data-play="${esc(t.id)}" aria-label="${esc(t.title)} abspielen">▶</button>
          <div class="mt-main"><b>${esc(t.title)}</b>${t.list ? ' <span class="pill">Playlist</span>' : ""}${t.note ? `<div class="sub">${esc(t.note)}</div>` : ""}</div>
          <div class="pact"><button type="button" class="btn ghost small" data-up="${i}" aria-label="Nach oben" ${i === 0 ? "disabled" : ""}>↑</button><button type="button" class="btn ghost small" data-down="${i}" aria-label="Nach unten" ${i === MUSIC.tracks.length - 1 ? "disabled" : ""}>↓</button>
          <a class="btn ghost small" href="${ytSearch(t.title)}" target="_blank" rel="noopener noreferrer">Suchen</a><button type="button" class="btn ghost small" data-medit="${esc(t.id)}">Bearbeiten</button>
          <span class="confirm" data-mbox="${esc(t.id)}"><button type="button" class="btn ghost small" data-mdel="${esc(t.id)}">Löschen</button></span></div></div>`).join("")}</div>`).join("")
        : `<p class="sub">Noch keine Musik. Lege oben dein erstes Gebiet an, zum Beispiel „Westfall“, und füge den YouTube-Link ein.</p>`}`;
    const upd = () => { $("#m-find").href = ytSearch($("#m-title").value || "World of Warcraft"); };
    $("#m-title").oninput = upd; upd();
    if ($("#m-cancel")) $("#m-cancel").onclick = () => { editId = null; draw(); };
    $("#mf").onsubmit = async ev => { ev.preventDefault();
      const title = $("#m-title").value.trim(), yt = parseYouTube($("#m-url").value);
      if (!title) { $("#m-err").textContent = "Bitte einen Namen angeben."; return; }
      if (!yt) { $("#m-err").textContent = "Das ist kein gültiger YouTube-Link."; return; }
      const t = { id: editId || "t" + Date.now().toString(36), title, group: $("#m-group").value.trim(), note: $("#m-note").value.trim(), ...yt };
      const i = MUSIC.tracks.findIndex(x => x.id === t.id); if (i >= 0) MUSIC.tracks[i] = t; else MUSIC.tracks.push(t);
      try { await save(); toast(editId ? "Gespeichert." : "Hinzugefügt."); editId = null; draw(); } catch (e) { $("#m-err").textContent = e.message; } };
    main.querySelectorAll("[data-play]").forEach(b => b.onclick = () => playTrack(MUSIC.tracks.findIndex(t => t.id === b.dataset.play)));
    main.querySelectorAll("[data-medit]").forEach(b => b.onclick = () => { editId = b.dataset.medit; draw(); $("#m-title").focus(); window.scrollTo({ top: 0, behavior: "smooth" }); });
    main.querySelectorAll("[data-mdel]").forEach(b => b.onclick = () => confirmInline(main.querySelector(`[data-mbox="${b.dataset.mdel}"]`), "Löschen?", async () => {
      const playingId = MUSIC.tracks[MUSIC.cur]?.id; MUSIC.tracks = MUSIC.tracks.filter(t => t.id !== b.dataset.mdel);
      MUSIC.cur = MUSIC.tracks.findIndex(t => t.id === playingId); await save(); toast("Gelöscht."); draw(); }));
    const move = async (i, d) => { const playingId = MUSIC.tracks[MUSIC.cur]?.id; const [x] = MUSIC.tracks.splice(i, 1); MUSIC.tracks.splice(i + d, 0, x);
      MUSIC.cur = MUSIC.tracks.findIndex(t => t.id === playingId); await save(); draw(); };
    main.querySelectorAll("[data-up]").forEach(b => b.onclick = () => move(Number(b.dataset.up), -1));
    main.querySelectorAll("[data-down]").forEach(b => b.onclick = () => move(Number(b.dataset.down), 1));
    drawDock();
  };
  draw();
}
