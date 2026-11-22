// Wendet das von der Spielleitung gestaltete Design an (Farben, Schriften, Hintergründe).
// Läuft im <head>, damit die Seite gleich im richtigen Aussehen erscheint.
(function () {
  const FONTS = {
    display: ["Cinzel", "Cinzel Decorative", "MedievalSharp", "Uncial Antiqua", "Pirata One", "IM Fell English SC",
      "Almendra", "Marcellus", "Cormorant Garamond", "Spectral", "Metamorphous", "Grenze Gotisch"],
    body: ["Alegreya Sans", "Alegreya", "Lora", "Merriweather", "EB Garamond", "Crimson Pro", "Source Sans 3",
      "Nunito", "Inter", "Spectral", "Cormorant Garamond", "Fira Sans"]
  };
  const DEFAULT = { display: "Cinzel", body: "Alegreya Sans" };
  const VARS = { bg: "--bg", panel: "--panel", card: "--card", ink: "--ink", muted: "--muted", line: "--line", accent: "--accent", accentSoft: "--accent-soft" };
  const hex = h => /^#[0-9a-f]{6}$/i.test(h || "") ? h : null;
  const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const isDark = h => { const n = parseInt(h.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) < 128; };
  const fam = f => `"${f}"`;

  function css(t, imgs) {
    t = t || {}; imgs = imgs || {};
    const c = t.colors || {}, out = [], vars = [];
    if (t.custom) {
      for (const k in VARS) if (hex(c[k])) vars.push(`${VARS[k]}:${c[k]}`);
      if (hex(c.bg)) vars.push(`color-scheme:${isDark(c.bg) ? "dark" : "light"}`);
    }
    if (t.display) vars.push(`--display:${fam(t.display)}, Georgia, "Times New Roman", serif`);
    if (t.body) vars.push(`--body:${fam(t.body)}, "Segoe UI", system-ui, sans-serif`);
    if (vars.length) {
      out.push(`:root{${vars.join(";")}}`);
      out.push(`@media (prefers-color-scheme: dark){:root{${vars.join(";")}}}`);
    }
    if (t.size) out.push(`body{font-size:${t.size}px}`);
    if (t.radius !== undefined && t.radius !== null) {
      const r = Number(t.radius);
      out.push(`.card,.hero,.tile,.fsec,.banner,details.drop{border-radius:${r}px}.btn,.bigbtn,.fbtn,input,select,textarea,.tabs a{border-radius:${Math.min(r, 12)}px}.tabs a{border-bottom-left-radius:0;border-bottom-right-radius:0}`);
    }
    if (t.custom && hex(c.heroA) && hex(c.heroB)) out.push(`.hero{background:radial-gradient(120% 90% at 50% 0%,${c.heroA} 0%,${c.heroB} 72%)}`);
    if (t.custom && hex(c.heroInk)) out.push(`.hero h1{color:${c.heroInk}}.hero p{color:${rgba(c.heroInk, .82)}}`);
    if (imgs.bg) {
      const base = (t.custom && hex(c.bg)) || (matchMedia("(prefers-color-scheme: dark)").matches ? "#15171d" : "#f3f1ec");
      const a = (t.overlay ?? 60) / 100;
      out.push(`body{background-image:linear-gradient(${rgba(base, a)},${rgba(base, a)}),url("/api/theme/img/bg?v=${Number(imgs.bg)}");background-size:cover;background-position:center;background-attachment:fixed}`);
    }
    if (imgs.hero) {
      const a = (t.heroOverlay ?? 45) / 100;
      out.push(`.hero,.hero.horde,.hero.alli{background:linear-gradient(rgba(0,0,0,${a}),rgba(0,0,0,${a})),url("/api/theme/img/hero?v=${Number(imgs.hero)}") center/cover}`);
    }
    if (t.stars === false) out.push(`.hero canvas{display:none}`);
    return out.join("\n");
  }
  function fontsLink(t) {
    const want = [t && t.display, t && t.body].filter(f => f && f !== DEFAULT.display && f !== DEFAULT.body);
    let el = document.getElementById("theme-fonts");
    if (!want.length) { if (el) el.remove(); return; }
    const href = "https://fonts.googleapis.com/css2?" + [...new Set(want)].map(f => "family=" + f.replace(/ /g, "+") + ":wght@400;700").join("&") + "&display=swap";
    if (!el) { el = document.createElement("link"); el.id = "theme-fonts"; el.rel = "stylesheet"; document.head.appendChild(el); }
    if (el.href !== href) el.href = href;
  }
  function apply(t, imgs) {
    let st = document.getElementById("theme-css");
    if (!st) { st = document.createElement("style"); st.id = "theme-css"; document.head.appendChild(st); }
    st.textContent = css(t, imgs);
    fontsLink(t);
    const title = (t && t.title) || "Chronik von Azeroth";
    document.title = title;
    const b = document.querySelector(".brand span:last-child"); if (b) b.textContent = title;
  }
  const THEME = {
    FONTS, DEFAULT, saved: null, images: {},
    apply,
    reset() { apply(THEME.saved, THEME.images); },
    async load() {
      try {
        const r = await fetch("/api/theme", { credentials: "same-origin" });
        if (!r.ok) return;
        const d = await r.json();
        THEME.saved = d.theme; THEME.images = d.images || {};
        try { localStorage.setItem("theme-cache", JSON.stringify(d)); } catch (e) {}
        apply(THEME.saved, THEME.images);
      } catch (e) {}
    }
  };
  window.THEME = THEME;
  try {
    const c = JSON.parse(localStorage.getItem("theme-cache") || "null");
    if (c) { THEME.saved = c.theme; THEME.images = c.images || {}; apply(c.theme, c.images); }
  } catch (e) {}
  THEME.load();
  document.addEventListener("DOMContentLoaded", () => THEME.reset());
})();
