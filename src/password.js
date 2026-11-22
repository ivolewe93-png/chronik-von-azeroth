// Passwörter und Sitzungen.
// Passwörter werden nie im Klartext gespeichert: PBKDF2-SHA256 mit zufälligem Salz pro Konto.
// Sitzungen: zufälliges Token im Cookie, in der Datenbank liegt nur dessen SHA-256-Hash.

export const PW_ITER = 30000;          // Rechenaufwand pro Passwortprüfung
export const SESSION_DAYS = 30;
export const COOKIE = "__Host-chronik";
export const MIN_PW = 10;

const enc = new TextEncoder();
const b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function pbkdf2(password, salt, iter) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, key, 256));
}
function sameBytes(a, b) {
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}
export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const h = await pbkdf2(password, salt, PW_ITER);
  return `pbkdf2$${PW_ITER}$${b64(salt)}$${b64(h)}`;
}
export async function checkPassword(password, stored) {
  const p = String(stored || "").split("$");
  if (p.length !== 4 || p[0] !== "pbkdf2") return false;
  const iter = Number(p[1]); if (!(iter > 0 && iter <= 1000000)) return false;
  const h = await pbkdf2(password, unb64(p[2]), iter);
  return sameBytes(h, unb64(p[3]));
}
export function newToken() {
  const b = crypto.getRandomValues(new Uint8Array(32));
  return b64(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export async function sha256(s) { return b64(await crypto.subtle.digest("SHA-256", enc.encode(s))); }
export function readCookie(request, name) {
  const m = (request.headers.get("cookie") || "").match(new RegExp("(?:^|;\\s*)" + name.replace(/[$.]/g, "\\$&") + "=([^;]+)"));
  return m ? m[1] : null;
}
export function sessionCookie(token, maxAge) {
  return `${COOKIE}=${token}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}
export function tempPassword() {
  const abc = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const r = crypto.getRandomValues(new Uint8Array(14));
  let s = ""; for (const x of r) s += abc[x % abc.length];
  return s.slice(0, 4) + "-" + s.slice(4, 9) + "-" + s.slice(9, 14);
}
