// Posteingang: Einträge, die Claude im Chat vorbereitet hat.
// Diese Datei wird nur auf dem Server gelesen und nie an Browser ausgeliefert.
// Die Spielleitung sieht sie im DM-Dashboard unter „Posteingang“ und übernimmt sie von dort.
//
// Aufbau eines Eintrags:
// {
//   id: "claude-...",        // feste ID; derselbe Eintrag wird bei Änderungen aktualisiert
//   version: 1,              // bei jeder Überarbeitung erhöhen
//   prepared: "2026-11-22",  // Datum der Vorbereitung
//   cat: "kampagne" | "npc" | "ort" | "fraktion" | "gegenstand" | "lore" | "regeln" | "sonstiges",
//   title: "…",
//   body: "…",               // Text für Spielende (Markdown wie im Editor)
//   dm_note: "…",            // nur für die Spielleitung
//   note: "…"                // kurze Erklärung für den Posteingang (was das ist, was sich geändert hat)
// }

export const INBOX = [];
