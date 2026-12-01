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
//   note: "…",               // kurze Erklärung für den Posteingang (was das ist, was sich geändert hat)
//   sources: [{ title, url, license, note }]  // Textquellen, erscheinen unten im Eintrag und unter „Quellen & Bildnachweise“
// }

export const INBOX = [
{
 "id": "claude-npc-thrall",
 "version": 1,
 "prepared": "2026-12-01",
 "cat": "npc",
 "title": "Thrall",
 "body": "## Auf einen Blick\n- **Rolle:** ehemaliger Kriegshäuptling der Horde, Schamane\n- **Volk:** Orc, Sohn des Frostwolfhäuptlings Durotan und seiner Gefährtin Draka\n- **Eigentlicher Name:** Go'el. „Thrall“ bedeutet in der Sprache der Menschen „Sklave“.\n- **Zugehörigkeit:** Frostwolfclan, Horde, Irdener Ring\n- **Anzutreffen:** lange Zeit in Orgrimmar, in der Festung Grommash\n- **Erkennungszeichen:** blaue Augen (für Orcs selten), der mächtige Kriegshammer seines Vorgängers Orgrim Schicksalshammer\n\n## Herkunft\nThrall wurde als Säugling neben seinen ermordeten Eltern gefunden. Der Burgherr von Durnholde, Aedelas Schwarzmoor, zog ihn auf, um aus ihm einen Gladiator mit dem Verstand eines Menschen zu machen. Thrall wuchs in Gefangenschaft auf, wurde hart ausgebildet und oft misshandelt. Halt gab ihm die heimliche Freundschaft mit der jungen Taretha Foxton. Mit ihrer Hilfe gelang ihm schließlich die Flucht.\n\n## Weg zu seinem Volk\nIn Freiheit suchte Thrall nach seinen Wurzeln. Grom Höllschrei vom Kriegshymnenclan nahm ihn auf und lehrte ihn Sprache und Bräuche der Orcs. Im Alteracgebirge fand Thrall den Frostwolfclan. Der alte Schamane Drek'Thar erkannte in ihm den Sohn Durotans und führte ihn auf den Weg der Schamanen. Thrall war seit Jahrzehnten der erste Orc, den die Elemente wieder anerkannten.\n\n## Befreier und Kriegshäuptling\nGemeinsam mit Grom Höllschrei und Orgrim Schicksalshammer befreite Thrall die Orcs aus den Internierungslagern der Menschen. Als Orgrim im Kampf fiel, ernannte er Thrall zu seinem Nachfolger. Thrall übernahm Rüstung und Hammer des alten Helden. Bei der Erstürmung von Durnholde besiegte er Schwarzmoor. Danach führte er sein Volk in die Wälder, fort vom Krieg.\n\n## Neue Heimat in Kalimdor\nEiner Vision folgend brach Thrall mit der neuen Horde über das Meer nach Kalimdor auf. Unterwegs schlossen sich ihm die Dunkelspeertrolle unter Vol'jin an, in Kalimdor die Tauren unter Cairne Bluthuf. Am Berg Hyjal kämpfte die Horde Seite an Seite mit der Allianz und den Nachtelfen gegen die Brennende Legion. Grom Höllschrei befreite die Orcs dabei mit seinem Opfer vom Blutfluch der Dämonen.\n\nDanach gründete Thrall das karge Land **Durotar**, benannt nach seinem Vater, und die Hauptstadt **Orgrimmar**, benannt nach Orgrim Schicksalshammer. Mit Jaina Prachtmeer in Theramore schloss er einen Frieden, der immer wieder auf die Probe gestellt wurde.\n\n## Spätere Jahre\nThrall führte die Horde durch den Krieg gegen den Lichkönig in Nordend. Als die Elemente in Aufruhr gerieten, legte er das Amt des Kriegshäuptlings nieder und übergab es an Garrosh Höllschrei. Diese Wahl bereute er später bitter. Er schloss sich dem Irdenen Ring an, einer Vereinigung mächtiger Schamanen, und fand in der Schamanin Aggra eine Gefährtin.\n\n## Persönlichkeit\nThrall gilt als besonnener, ehrenhafter Anführer, der lieber verhandelt als kämpft, im Kampf aber gefürchtet ist. Seine Kindheit unter Menschen gab ihm ein Verständnis für beide Seiten. Viele in der Horde verehren ihn, manche halten ihn für zu nachgiebig gegenüber der Allianz.\n\n## Was die Gruppe über ihn weiß\n- ",
 "dm_note": "Stand der Zusammenfassung: Der Quellartikel reicht ungefähr bis Warlords of Draenor. Je nachdem, wann die Kampagne spielt, passe „Spätere Jahre“ an (z. B. Gefangennahme und Rückkehr, Sohn Durak, Rolle bei späteren Kriegen) oder kürze den Abschnitt, wenn die Gruppe davon noch nichts wissen soll.\n\nFreigabe-Tipp: Herkunft bis Neue Heimat ist in Azeroth weithin bekannt. „Spätere Jahre“ eher erst freigeben, wenn es zur Zeit der Kampagne passt.",
 "note": "Neuer NPC-Eintrag zu Thrall, in eigenen Worten zusammengefasst aus WoWWiki. Quelle ist hinterlegt und erscheint unten im Eintrag und unter „Quellen & Bildnachweise“. Wird beim Übernehmen erst nur für dich sichtbar.",
 "sources": [
  {
   "title": "WoWWiki (Fandom): Thrall",
   "url": "https://wowwiki.fandom.com/de/wiki/Thrall",
   "license": "CC BY-SA",
   "note": ""
  }
 ]
}
];
