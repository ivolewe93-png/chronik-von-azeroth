/* Sprachumschaltung (Deutsch/Englisch).
   Die Seite ist auf Deutsch geschrieben. Bei Englisch übersetzt dieses Skript alle Oberflächentexte im Browser,
   sobald sie erscheinen (Menüs, Knöpfe, Hinweise, Regeln, Charakter-Helfer). Eigene Inhalte der Spielleitung
   (Einträge in .prose, Titel mit .ugc, Eingabefelder) bleiben, wie sie geschrieben wurden. */
"use strict";
const I18N = (() => {
  let lang = "de"; try { lang = localStorage.getItem("lang") === "en" ? "en" : "de"; } catch (e) {}
  const api = { lang, dict: null, patterns: [], frags: null, fragRe: null };
  const SKIP = "script,style,textarea,.prose,.ugc,[contenteditable],[data-noi18n]";
  const NOFRAG = ".statblock,.itab td:nth-child(3),.chip,.mitem,.pcard b";
  const fill = (tpl, nums) => { let i = 0; return tpl.replace(/#/g, () => nums[i++] ?? "#"); };
  function tr(s, allowFrag = true) {
    if (!api.dict || !s) return s;
    const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/), core = m[2].replace(/\s+/g, " ");
    if (!core || !/[A-Za-zÄÖÜäöüß]/.test(core)) return s;
    let out = api.dict[core];
    if (out === undefined && /\d/.test(core)) { const nums = core.match(/\d+/g), t = api.dict[core.replace(/\d+/g, "#")]; if (t !== undefined) out = fill(t, nums); }
    if (out === undefined) for (const [re, rep] of api.patterns) { if (re.test(core)) { out = core.replace(re, rep); break; } }
    // Wortweise nur bei kurzen Oberflächentexten (Listenzeilen, Beschriftungen), nie bei Fließtext
    if (out === undefined && allowFrag && core.length <= 90 && !/[.!?]\s+\S/.test(core) && api.fragRe && api.fragRe.test(core)) { api.fragRe.lastIndex = 0; out = core.replace(api.fragRe, w => api.frags[w]); }
    if (api.fragRe) api.fragRe.lastIndex = 0;
    return out === undefined ? s : m[1] + out + m[3];
  }
  function node(n) {
    if (n.nodeType === 3) { const p = n.parentElement; if (!p || p.closest(SKIP)) return; const v = tr(n.nodeValue, !p.closest(NOFRAG)); if (v !== n.nodeValue) n.nodeValue = v; return; }
    if (n.nodeType !== 1 || n.closest(SKIP)) return;
    const els = [n, ...n.querySelectorAll("[placeholder],[title],[aria-label],[alt],optgroup[label]")];
    for (const el of els) { if (el.closest(SKIP) && el.tagName !== "TEXTAREA") continue;
      for (const a of ["placeholder", "title", "aria-label", "alt", "label"]) { const v = el.getAttribute && el.getAttribute(a); if (v) { const t = tr(v, false); if (t !== v) el.setAttribute(a, t); } } }
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); let t; const list = []; while ((t = w.nextNode())) list.push(t); list.forEach(node);
  }
  api.tr = s => tr(s, false);
  api.start = data => {
    api.dict = data.dict; api.patterns = data.patterns.map(([r, s]) => [new RegExp(r), s]); api.frags = data.frag;
    const keys = Object.keys(data.frag).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    api.fragRe = new RegExp("(?<![\\p{L}])(" + keys.join("|") + ")(?![\\p{L}])", "gu");
    document.documentElement.lang = "en";
    const run = () => { node(document.body); document.title = tr(document.title); };
    new MutationObserver(ms => { for (const m of ms) { if (m.type === "childList") m.addedNodes.forEach(node); else if (m.type === "attributes") node(m.target); } })
      .observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["placeholder", "title", "aria-label"] });
    if (document.body) run(); else document.addEventListener("DOMContentLoaded", run);
    for (const f of ["alert", "confirm", "prompt"]) { const o = window[f].bind(window); window[f] = (msg, ...r) => o(tr(String(msg ?? "")), ...r); }
  };
  api.toggle = () => { try { localStorage.setItem("lang", api.lang === "en" ? "de" : "en"); } catch (e) {} location.reload(); };
  if (lang === "en") document.write('<script src="/i18n-en.js"><\/script>');
  return api;
})();
