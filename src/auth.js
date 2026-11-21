// Prüft das Anmelde-Token von Cloudflare Access (RS256-signiertes JWT).
// Ohne gültiges Token gibt es keine Daten – auch nicht über Umwege.

let certCache = { keys: null, at: 0, team: "" };

function b64urlToBytes(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function b64urlJson(s) { return JSON.parse(new TextDecoder().decode(b64urlToBytes(s))); }

function teamUrl(env) {
  let t = String(env.ACCESS_TEAM_DOMAIN || "").trim().replace(/\/+$/, "");
  if (!t) return "";
  if (!t.startsWith("https://")) t = "https://" + t;
  if (!t.includes(".")) t += ".cloudflareaccess.com";
  return t;
}

async function getKeys(team) {
  if (certCache.keys && certCache.team === team && Date.now() - certCache.at < 3600_000) return certCache.keys;
  const res = await fetch(team + "/cdn-cgi/access/certs");
  if (!res.ok) throw new Error("certs");
  const { keys } = await res.json();
  certCache = { keys, at: Date.now(), team };
  return keys;
}

function readToken(request) {
  const h = request.headers.get("cf-access-jwt-assertion");
  if (h) return h;
  const cookie = request.headers.get("cookie") || "";
  const m = cookie.match(/(?:^|;\s*)CF_Authorization=([^;]+)/);
  return m ? m[1] : null;
}

export async function verifyAccessJwt(request, env) {
  const team = teamUrl(env);
  const aud = String(env.ACCESS_AUD || "").trim();
  if (!team || !aud) throw new Error("Access nicht konfiguriert");
  const token = readToken(request);
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const header = b64urlJson(parts[0]);
  const payload = b64urlJson(parts[1]);
  if (header.alg !== "RS256") return null;

  const keys = await getKeys(team);
  const jwk = keys.find(k => k.kid === header.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64urlToBytes(parts[2]),
    new TextEncoder().encode(parts[0] + "." + parts[1]));
  if (!ok) return null;

  const t = Math.floor(Date.now() / 1000);
  if (payload.exp && payload.exp < t - 30) return null;
  if (payload.nbf && payload.nbf > t + 30) return null;
  if (payload.iss !== team) return null;
  const auds = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!auds.includes(aud)) return null;
  return payload.email || null;
}
