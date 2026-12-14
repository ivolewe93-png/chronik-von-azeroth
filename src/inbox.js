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
//   music: [{ title, yt, list }],  // optional: Musik für die Spielleitung (YouTube-Video-ID oder Playlist-ID)
//   sources: [{ title, url, license, note }]  // Textquellen, erscheinen unten im Eintrag und unter „Quellen & Bildnachweise“
// }
//
// Zeitstand aller Einträge aus der Thrall-Reihe: World of Warcraft Classic.

const WIKI = "https://wowwiki.fandom.com/de/wiki/";
const src = (title, page) => [{ title: "WoWWiki (Fandom): " + title, url: WIKI + page, license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, Stand WoW Classic" }];
const NOTE_NEW = "Neuer Eintrag aus der Thrall-Reihe, in eigenen Worten zusammengefasst (Stand WoW Classic). Quelle ist hinterlegt. Wird beim Übernehmen erst nur für dich sichtbar.";
const SRC_CHROMIE = (title, page) => src(title, page).map(x => ({ ...x, note: "Zusammenfassung in eigenen Worten, Stand WoW Classic (Chromies Zeitlinie)" }));
const item = (id, cat, title, page, body, dm_note) => ({ id, version: 1, prepared: "2026-12-01", cat, title, body, dm_note, note: NOTE_NEW, sources: src(title, page) });
const item8 = (id, cat, title, page, body, dm_note) => ({ ...item(id, cat, title, page, body, dm_note), prepared: "2026-12-08", note: "Neuer Eintrag (08.12.2026), in eigenen Worten zusammengefasst. Quelle ist hinterlegt. Wird beim Übernehmen erst nur für dich sichtbar." });
const item14 = (id, cat, title, page, body, dm_note) => ({ ...item(id, cat, title, page, body, dm_note), prepared: "2026-12-14", note: "Neuer Eintrag (14.12.2026). Enthält nur, was die Gruppe ohnehin weiß – für die Freigabe an alle geeignet. Wird beim Übernehmen erst nur für dich sichtbar." });

export const INBOX = [
{
 id: "claude-npc-thrall",
 version: 3,
 prepared: "2026-12-01",
 cat: "npc",
 title: "Thrall",
 body: `## Auf einen Blick
- **Rolle:** Kriegshäuptling der Horde, Schamane
- **Volk:** Orc, Sohn des Frostwolfhäuptlings Durotan und seiner Gefährtin Draka
- **Eigentlicher Name:** Go'el. „Thrall“ bedeutet in der Sprache der Menschen „Sklave“.
- **Zugehörigkeit:** Frostwolfclan, Horde
- **Anzutreffen:** Orgrimmar, in der Festung Grommash
- **Erkennungszeichen:** blaue Augen (für Orcs selten), die schwarze Rüstung und der mächtige Kriegshammer seines Vorgängers Orgrim Schicksalshammer

## Herkunft
Thrall wurde als Säugling neben seinen ermordeten Eltern gefunden. Der Burgherr von Durnholde, Aedelas Schwarzmoor, zog ihn auf, um aus ihm einen Gladiator mit dem Verstand eines Menschen zu machen. Thrall wuchs in Gefangenschaft auf, wurde hart ausgebildet und oft misshandelt. Halt gab ihm die heimliche Freundschaft mit der jungen Taretha Foxton. Mit ihrer Hilfe gelang ihm schließlich die Flucht.

## Weg zu seinem Volk
In Freiheit suchte Thrall nach seinen Wurzeln. Grom Höllschrei vom Kriegshymnenclan nahm ihn auf und lehrte ihn Sprache und Bräuche der Orcs. Im Alteracgebirge fand Thrall den Frostwolfclan. Der alte Schamane Drek'Thar erkannte in ihm den Sohn Durotans und führte ihn auf den Weg der Schamanen. Thrall war seit Jahrzehnten der erste Orc, den die Elemente wieder anerkannten.

## Befreier und Kriegshäuptling
Gemeinsam mit Grom Höllschrei und Orgrim Schicksalshammer befreite Thrall die Orcs aus den Internierungslagern der Menschen. Als Orgrim im Kampf fiel, ernannte er Thrall zu seinem Nachfolger. Thrall übernahm Rüstung und Hammer des alten Helden. Bei der Erstürmung von Durnholde besiegte er Schwarzmoor. Danach führte er sein Volk in die Wälder, fort vom Krieg.

## Neue Heimat in Kalimdor
Einer Vision folgend brach Thrall mit der neuen Horde über das Meer nach Kalimdor auf. Unterwegs schlossen sich ihm die Dunkelspeertrolle unter Vol'jin an, in Kalimdor die Tauren unter Cairne Bluthuf. Am Berg Hyjal kämpfte die Horde Seite an Seite mit der Allianz und den Nachtelfen gegen die Brennende Legion. Grom Höllschrei befreite die Orcs dabei mit seinem Opfer vom Blutfluch der Dämonen.

Danach gründete Thrall das karge Land **Durotar**, benannt nach seinem Vater, und die Hauptstadt **Orgrimmar**, benannt nach Orgrim Schicksalshammer. Mit Jaina Prachtmeer in Theramore schloss er einen Frieden. Dieser hielt sogar, als Jainas Vater, Großadmiral Daelin Prachtmeer, mit seiner Flotte Durotar angriff und dabei fiel.

## Die Horde heute
Thrall regiert von Orgrimmar aus eine Horde aus Orcs, Trollen und Tauren. Dazu kommen die Verlassenen aus Lordaeron, mit denen ihn ein eher widerwilliges Bündnis verbindet, die Blutelfen von Silbermond und Völker, die erst vor Kurzem in die Welt getreten sind (siehe „Chromies Zeitlinie“). Sein Frieden mit der Allianz ist brüchig: In Eschental geraten Orcs und Nachtelfen wegen des Holzschlags immer wieder aneinander, und im Alteracgebirge kämpfen die Frostwölfe gegen die Zwerge des Sturmlanzenclans. Im Inneren bedroht ihn der Kult der Brennenden Klinge, Orcs, die sich erneut den Dämonen verschrieben haben.

## Persönlichkeit
Thrall gilt als besonnener, ehrenhafter Anführer, der lieber verhandelt als kämpft, im Kampf aber gefürchtet ist. Seine Kindheit unter Menschen gab ihm ein Verständnis für beide Seiten. Viele in der Horde verehren ihn, manche halten ihn für zu nachgiebig gegenüber der Allianz.

## Was die Gruppe über ihn weiß
- `,
 dm_note: "Zeitstand: WoW Classic in Chromies Zeitlinie (siehe Lore-Eintrag). Alles nach Classic (Nordend, Rücktritt, Garrosh, Irdener Ring, Aggra) ist bewusst weggelassen.\n\nFreigabe-Tipp: Herkunft bis Neue Heimat kennt in der Horde fast jeder. Die Allianz kennt eher die Version „Sklave, der seinen Herrn erschlagen hat“.\n\nIdeen: Eine Audienz in der Festung Grommash ist ein großes Ereignis. Thrall empfängt nur, wer einen guten Grund hat oder sich verdient gemacht hat. Die Brennende Klinge eignet sich als verdeckter Gegner innerhalb Orgrimmars (Flammenschlund unter der Stadt).",
 note: "Überarbeitet (Version 3): „Die Horde heute“ nennt jetzt auch die neuen Völker aus Chromies Zeitlinie. Achtung: Beim Übernehmen wird der Text ersetzt, auch eigene Notizen unter „Was die Gruppe über ihn weiß“. Sichtbarkeit und Bilder bleiben.",
 sources: src("Thrall", "Thrall")
},

// ---------- Personen ----------

item("claude-npc-durotan", "npc", "Durotan", "Durotan", `## Auf einen Blick
- **Rolle:** einstiger Häuptling des Frostwolfclans
- **Volk:** Orc, aus Nagrand auf Draenor
- **Familie:** Gefährtin Draka, Sohn Go'el (Thrall)
- **Status:** verstorben
- **Erkennungszeichen:** begleitet von seinem Frostwolf Scharfzahn

## Geschichte
Durotan führte die Frostwölfe schon auf Draenor, der alten Heimatwelt der Orcs. Familie, Ehre und die alten Bräuche seines Clans waren ihm heilig. Als der Hexenmeister Gul'dan die Clans zur Horde vereinte und ihnen Dämonenblut anbot, ahnte Durotan Verrat. Er verbot seinem Clan, aus dem Kelch zu trinken, und so blieben die Frostwölfe als einer der wenigen Clans frei vom Blutfluch.

Nach dem Ersten Krieg auf Azeroth verbannte Gul'dan den unbequemen Häuptling mit seinem Clan in das eisige Alteracgebirge. Als Draka ihm einen Sohn gebar, wollte Durotan seinen alten Freund Orgrim Schicksalshammer vor Gul'dans Machenschaften warnen. Auf dem Rückweg lauerten ihm Gul'dans Meuchelmörder auf und töteten ihn, Draka und Scharfzahn. Nur der Säugling überlebte.

## Erbe
Sein Sohn Thrall benannte das neue Land der Orcs in Kalimdor nach ihm: **Durotar**. Für die Frostwölfe ist Durotan bis heute ein Vorbild dafür, dass ein Orc seiner Wut widerstehen kann.

## Was die Gruppe über ihn weiß
- `, "Durotan ist in Classic lange tot. Er taugt für Erinnerungen, Geister- oder Visionsszenen, Lieder der Frostwölfe oder alte Ausrüstung mit Frostwolf-Wappen.\n\nWas kaum jemand weiß: Es war Gul'dans Schattenrat, nicht die Menschen, der ihn ermordet hat."),

item("claude-npc-draka", "npc", "Draka", "Draka", `## Auf einen Blick
- **Rolle:** Kriegerin des Frostwolfclans
- **Volk:** Orc
- **Familie:** Gefährtin Durotans, Mutter von Go'el (Thrall)
- **Status:** verstorben

## Geschichte
Draka kam schwach und kränklich zur Welt, und viele im Clan gaben ihr kaum eine Chance. Sie kämpfte sich trotzdem zu einer der stärksten Kriegerinnen der Frostwölfe hoch. Später wurde sie Durotans Gefährtin und ging mit ihm durch das Dunkle Portal nach Azeroth und schließlich in die Verbannung ins Alteracgebirge. Gul'dan verachtete sie zutiefst.

Mit ihrem neugeborenen Sohn begleitete sie Durotan auf seiner Reise zu Orgrim Schicksalshammer. Auf dem Rückweg fiel sie als Erste den Meuchelmördern Gul'dans zum Opfer.

## Was die Gruppe über sie weiß
- `, "Wie Durotan nur noch in Erinnerungen, Liedern oder Visionen spielbar. Drakas Geschichte (vom schwachen Kind zur gefürchteten Kriegerin) eignet sich gut als Vorbild für Orc-Spielfiguren."),

item("claude-npc-aedelas-schwarzmoor", "npc", "Aedelas Schwarzmoor", "Aedelas_Schwarzmoor", `## Auf einen Blick
- **Rolle:** einstiger Burgherr von Durnholde und Oberaufseher der Internierungslager
- **Volk:** Mensch, aus Lordaeron
- **Status:** tot, gefallen bei der Erstürmung von Durnholde

## Geschichte
Schwarzmoor war ein erfahrener Veteran des Zweiten Krieges. Auf seiner Familie lag ein Makel: Sein Vater, ein General Lordaerons, hatte das Reich verraten. Aedelas versuchte sein Leben lang, diese Schande durch militärische Erfolge auszugleichen. Heimlich trank er viel, und im Rausch war er launisch und grausam.

Nach dem Krieg wurde er Oberaufseher über die Lager, in denen die besiegten Orcs festgehalten wurden, und leitete sie von Burg Durnholde aus. Auf einer Jagd fand er einen Orc-Säugling neben zwei toten Orcs und nahm ihn mit. Er nannte ihn Thrall, ließ ihn als Gladiator ausbilden und lesen lernen. Sein Plan: eines Tages mit einer Armee aus Orcs unter Thralls Führung selbst nach der Macht zu greifen.

Als Thrall entkam und die Orcs befreite, griff er Durnholde an. Schwarzmoor fiel im Kampf gegen seinen ehemaligen Sklaven.

## Was die Gruppe über ihn weiß
- `, "In Classic tot. Sein Name ist unter Orcs ein Schimpfwort; unter älteren Soldaten Lordaerons erinnert man sich an ihn eher als fähigen, aber unberechenbaren Kommandanten.\n\nFür die DM: Er hat Taretha töten lassen, nachdem sie Thrall geholfen hatte. Gut als dunkles Detail, wenn die Gruppe Durnholde erkundet (Tagebücher, alte Bedienstete)."),

item("claude-npc-taretha-foxton", "npc", "Taretha Foxton", "Taretha_Foxton", `## Auf einen Blick
- **Rolle:** Thralls Freundin aus Kindertagen in Durnholde
- **Volk:** Mensch
- **Familie:** Tochter von Tammis Foxton, dem Sekretär Schwarzmoors
- **Status:** verstorben

## Geschichte
Taretha, genannt „Tari“, wuchs in Durnholde auf. Schon als kleines Kind merkte sie als Einzige, dass der Orc-Säugling das Fleisch nicht essen konnte, weil er noch keine Zähne hatte. Daraufhin wurde ihre Mutter zu Thralls Amme, und Tari sah in ihm einen kleinen Bruder.

Als beide älter waren, schmuggelte sie heimlich Briefe zwischen den Seiten der Bücher, die sie Thrall bringen musste. Über Jahre war sie seine einzige Freundin. Sie war es auch, die seine Flucht aus Durnholde vorbereitete, indem sie eine Ablenkung schuf. Diesen Mut bezahlte sie mit ihrem Leben.

## Was die Gruppe über sie weiß
- `, "Kaum jemand außerhalb von Durnholde und Thralls engstem Kreis kennt ihren Namen. Thrall spricht nur selten über sie. Wer ihren Namen in seiner Gegenwart nennt, erzeugt eine starke Reaktion."),

item("claude-npc-grom-hoellschrei", "npc", "Grom Höllschrei", "Grom_H%C3%B6llschrei", `## Auf einen Blick
- **Rolle:** einstiger Häuptling des Kriegshymnenclans
- **Volk:** Orc, aus Nagrand auf Draenor
- **Beiname:** Grommash, „Herz des Riesen“
- **Status:** gefallen in Kalimdor
- **Erkennungszeichen:** gewaltige Axt Blutschrei, tätowiertes Kinn

## Geschichte
Grom war ein wilder, unbeugsamer Krieger. Als Gul'dan den Orcs das Blut des Grubenlords Mannoroth anbot, trank Grom als Erster, und mit ihm sein ganzer Clan. Damit fiel der Blutfluch auf die Orcs.

Nach dem Zweiten Krieg blieb der Kriegshymnenclan lange frei und kämpfte im Verborgenen weiter. Grom nahm den jungen Thrall auf, als dieser nach seinem Volk suchte, und wurde für ihn wie ein großer Bruder. Gemeinsam befreiten sie die Orcs.

In Kalimdor erlag Grom in Eschental erneut der Gier nach Dämonenblut. Thrall konnte ihn retten, und Grom stellte sich Mannoroth selbst. Er tötete den Dämon und starb dabei. Mit Mannoroths Tod war der Blutfluch der Orcs gebrochen.

## Erbe
Die Festung Grommash in Orgrimmar trägt seinen Namen. In Eschental erinnert ein Denkmal an die Stelle, an der er Mannoroth bezwang.

## Was die Gruppe über ihn weiß
- `, "Für die Horde ein Held, der seine Schuld am Ende selbst getilgt hat. Für die Nachtelfen in Eschental ist er der Orc, der ihren Halbgott Cenarius erschlagen hat. Das sorgt in Eschental bis heute für bittere Feindschaft.\n\nNach Classic wird sein Sohn Garrosh wichtig; das ist hier bewusst weggelassen."),

item("claude-npc-drekthar", "npc", "Drek'Thar", "Drek%27Thar", `## Auf einen Blick
- **Rolle:** ältester Schamane und Anführer des Frostwolfclans
- **Volk:** Orc
- **Anzutreffen:** Alteracgebirge, in der Festung der Frostwölfe
- **Erkennungszeichen:** von Geburt an blind, die Elemente sind seine Augen

## Geschichte
Drek'Thar war schon auf Draenor oberster Schamane der Frostwölfe und Durotans treuer Ratgeber. Er ging mit dem Clan in die Verbannung nach Alterac und führte ihn nach Durotans Tod.

Als ein junger Orc aus den Menschenlagern bei den Frostwölfen auftauchte, erkannte Drek'Thar das Tuch, in das der Säugling einst gewickelt war, und damit Durotans Sohn. Er wurde Thralls Lehrer und führte ihn zu den Elementen.

## Heute
Der greise Schamane führt die Frostwölfe, die im Alteracgebirge geblieben sind. Dort tobt ein erbitterter Krieg gegen die Zwerge des Sturmlanzenclans, die in das Tal vorgedrungen sind. Drek'Thar ist der General der Horde in diesem Kampf.

## Was die Gruppe über ihn weiß
- `, "Gut als Mentor für Schamanen-Spielfiguren oder als Auftraggeber im Alteractal. Er ist alt, stur und spricht oft in Bildern der Elemente.\n\nDrek'Thar hat einst selbst auf die Macht der Hexenmeister gehofft. Er schämt sich dafür."),

item("claude-npc-orgrim-schicksalshammer", "npc", "Orgrim Schicksalshammer", "Orgrim_Schicksalshammer", `## Auf einen Blick
- **Rolle:** einstiger Kriegshäuptling der Horde
- **Volk:** Orc, aus dem Schwarzfelsclan
- **Status:** gefallen bei der Befreiung der Lager
- **Erkennungszeichen:** schwarze Plattenrüstung und der gewaltige Schicksalshammer

## Geschichte
Orgrim war schon als Junge eng mit Durotan befreundet, obwohl ihre Clans einander misstrauten. Als Stellvertreter des Kriegshäuptlings Schwarzfaust durchschaute er Gul'dans Spiel. Er tötete Schwarzfaust im Zweikampf und übernahm die Führung der Horde.

Im Zweiten Krieg führte er die Horde gegen die Allianz von Lordaeron und kam ihr gefährlich nahe. Gul'dans Verrat mitten im Feldzug kostete ihn den Sieg. Nach der Niederlage geriet er in Gefangenschaft, konnte aber fliehen und lebte lange zurückgezogen.

Als Thrall begann, die Lager zu befreien, schloss sich der alte Kriegshäuptling ihm an. Bei einem Angriff auf ein Lager fiel er. Sterbend ernannte er Thrall zu seinem Nachfolger und vermachte ihm Rüstung und Hammer.

## Erbe
Die Hauptstadt der Horde, **Orgrimmar**, ist nach ihm benannt. Thrall trägt seine Rüstung und seinen Hammer bis heute.

## Was die Gruppe über ihn weiß
- `, "Für die Horde eine Legende, für alte Soldaten der Allianz der Feldherr, der Lordaeron fast zu Fall gebracht hätte. Veteranen des Zweiten Krieges (auf beiden Seiten) haben Geschichten über ihn."),

item("claude-npc-voljin", "npc", "Vol'jin", "Vol%27jin", `## Auf einen Blick
- **Rolle:** Anführer der Dunkelspeertrolle, Schattenjäger
- **Volk:** Troll
- **Familie:** Sohn des Schattenjägers Sen'jin
- **Anzutreffen:** Orgrimmar, an Thralls Seite in der Festung Grommash

## Geschichte
Vol'jin wurde von seinem Vater Sen'jin zum Schattenjäger ausgebildet, der mit den Loa, den Geistern der Trolle, sprechen kann. Die Dunkelspeere lebten auf einer Insel in der Südsee, als Thralls Flotte dort im Sturm strandete. Sen'jin starb bei einem Überfall von Murlocs, sah aber zuvor in einer Vision, dass Thrall die Dunkelspeere in eine neue Heimat führen würde. Vol'jin übernahm die Führung, und die Trolle schlossen sich der Horde an.

## Heute
Die Dunkelspeere siedelten auf den Echoinseln vor der Küste Durotars und im Dorf Sen'jin. Doch der Hexendoktor Zalazane, einst Vol'jins Freund, hat sich mit dunkler Magie der Inseln bemächtigt und viele Trolle unter seinen Bann gezwungen. Vol'jin dient Thrall als Berater in Orgrimmar.

## Was die Gruppe über ihn weiß
- `, "Zalazane auf den Echoinseln ist ein guter früher Gegner für Horde-Gruppen in Durotar. Vol'jin selbst ist ruhig, klug und ein überzeugter Anhänger der Horde."),

item("claude-npc-cairne-bluthuf", "npc", "Cairne Bluthuf", "Cairne_Bluthuf", `## Auf einen Blick
- **Rolle:** Oberhäuptling der Tauren, Häuptling des Bluthufstamms
- **Volk:** Taure
- **Familie:** Sohn Baine
- **Anzutreffen:** Donnerfels in Mulgore
- **Erkennungszeichen:** hohes Alter, der Runenspeer der Bluthufe

## Geschichte
Cairne führte seinen Stamm als Nomaden durch Kalimdor, auf den Spuren der Kodos und in ständigem Kampf mit den Zentauren. Als Thrall mit seinen Orcs an der Küste landete, half die Horde den bedrängten Tauren gegen eine Zentaurenarmee. Cairne war beeindruckt von ihrer Ehre, wies Thrall den Weg zum Orakel und führte sein Volk ins grüne Mulgore.

Seither ist er Thralls engster Verbündeter. Er kämpfte mit der Horde am Berg Hyjal und half später, den Angriff von Admiral Prachtmeer auf Durotar abzuwehren. Er vereinte die verstreuten Taurenstämme und gründete auf den Tafelbergen von Mulgore die Stadt Donnerfels.

## Was die Gruppe über ihn weiß
- `, "Cairne ist weise, väterlich und ein Ruhepol der Horde. Den Verlassenen gegenüber ist er misstrauisch, setzt sich aber für ihren Platz in der Horde ein.\n\nIn Mulgore schwelt der Streit mit den Grimmtotem-Tauren (Magatha), die Cairnes Kurs ablehnen. Guter Konfliktstoff."),

item("claude-npc-jaina-prachtmeer", "npc", "Jaina Prachtmeer", "Jaina_Prachtmeer", `## Auf einen Blick
- **Rolle:** Herrscherin von Theramore, Erzmagierin
- **Volk:** Mensch, aus Kul Tiras
- **Familie:** Tochter von Großadmiral Daelin Prachtmeer
- **Anzutreffen:** Theramore in den Düstermarschen
- **Zugehörigkeit:** Allianz, einst Kirin Tor in Dalaran

## Geschichte
Jaina wurde in Dalaran zur Magierin ausgebildet und war Lehrling des Erzmagiers Antonidas. Mit Prinz Arthas untersuchte sie die Seuche im Norden Lordaerons. Als Arthas die Stadt Stratholme niederbrannte, trennte sie sich von ihm.

Einem geheimnisvollen Propheten folgend führte sie Überlebende aus Lordaeron über das Meer nach Kalimdor. Dort verbündete sie sich, gegen alle Gewohnheit, mit Thrall und den Nachtelfen und kämpfte am Berg Hyjal gegen die Brennende Legion.

Danach gründete sie die Inselfestung Theramore. Als ihr Vater mit der Flotte von Kul Tiras kam, um die Orcs zu vernichten, stellte sie sich nicht auf seine Seite. Er fiel im Kampf gegen die Horde. Diese Entscheidung hängt ihr bis heute nach.

## Was die Gruppe über sie weiß
- `, "Jaina gilt in der Allianz als mächtigste Magierin ihrer Generation, aber auch als zu orcfreundlich. Ihr Frieden mit Thrall ist der Grund, warum Theramore und die Horde nicht im offenen Krieg sind.\n\nIn Kul Tiras sehen sie manche als Verräterin, weil sie ihrem Vater nicht beistand."),

// ---------- Orte ----------

item("claude-ort-durnholde", "ort", "Durnholde", "Burg_Durnholde", `## Auf einen Blick
- **Region:** Vorgebirge des Hügellands, östlich von Tarrens Mühle (Östliche Königreiche)
- **Kontrolle:** Ruine, besetzt vom Syndikat
- **Bekannt für:** einstiges Zentrum der Internierungslager für Orcs, Thralls Gefängnis

## Beschreibung
Burg Durnholde war nach dem Zweiten Krieg das Herz des Lagersystems, in dem die besiegten Orcs festgehalten wurden. Von hier aus verwaltete Lord Aedelas Schwarzmoor alle Lager. Hier wuchs auch Thrall als Sklave und Gladiator auf.

Nach seiner Flucht kehrte Thrall mit befreiten Orcs zurück. Mit der Kraft der Elemente brachen sie die Mauern, Schwarzmoor fiel, und das Lagersystem zerbrach. Heute ist Durnholde eine Ruine. Die Verbrecherbande des Syndikats hat sich darin eingenistet.

## Wichtige Personen
- Aedelas Schwarzmoor (einst Burgherr, tot)
- Taretha Foxton (wuchs hier auf, tot)

## Was die Gruppe über den Ort weiß
- `, "Auch als „Burg Durnholde“ bekannt. Für Orcs ein symbolträchtiger Ort; für das Syndikat ein Versteck. In den Ruinen könnten noch Akten der Lagerverwaltung, Schwarzmoors Weinkeller oder die alte Gladiatorenarena zu finden sein."),

item("claude-ort-alteracgebirge", "ort", "Alteracgebirge", "Alteracgebirge", `## Auf einen Blick
- **Region:** nördliche Östliche Königreiche, zwischen Silberwald und Hügelland
- **Kontrolle:** umkämpft: Oger, Syndikat, Frostwölfe und Zwerge des Sturmlanzenclans
- **Bekannt für:** das gefallene Königreich Alterac, das Exil der Frostwölfe

## Beschreibung
Ein raues, verschneites Bergland. Hier lag einst das Königreich Alterac. Sein letzter König, Aiden Perenolde, ließ im Zweiten Krieg die Horde durch seine Pässe ziehen. Das Königreich wurde dafür von der Allianz zerschlagen. In den Ruinen der Stadt hausen heute Oger und das Syndikat, das von den alten Adelsfamilien Alteracs angeführt wird.

Tief in den Bergen liegt das Alteractal. Dorthin verbannte Gul'dan einst die Frostwölfe, und dort fand Thrall sein Volk. Heute kämpfen die Frostwölfe im Tal gegen die Zwerge des Sturmlanzenclans, die dort nach Erz und Relikten graben.

## Wichtige Personen
- Drek'Thar (Anführer der Frostwölfe)

## Was die Gruppe über den Ort weiß
- `, "Das Alteractal ist in Classic das große Schlachtfeld. Für Abenteuer eignen sich: Streifzüge gegen das Syndikat, Ogerhöhlen, Ruinen von Alterac, das Dorf Strahnbad am Ostrand."),

item("claude-ort-kalimdor", "ort", "Kalimdor", "Kalimdor", `## Auf einen Blick
- **Region:** westlicher Kontinent Azeroths
- **Kontrolle:** im Norden Nachtelfen, in der Mitte die Horde, dazu Theramore (Allianz) und viele wilde Gebiete
- **Bekannt für:** uralte Wälder, weite Steppen, die neue Heimat der Horde

## Beschreibung
Der Name bedeutet „Land des ewigen Sternenlichts“. Einst war Kalimdor der einzige Kontinent der Welt. Als er vor Jahrtausenden zerbrach, entstanden auch die Östlichen Königreiche. Lange herrschten hier die Nachtelfen, abgeschieden vom Rest der Welt.

Seit dem Dritten Krieg hat sich das geändert. Im Norden liegen die Wälder der Nachtelfen: Teldrassil, Dunkelküste und Eschental mit dem heiligen Berg Hyjal. In der Mitte liegen die Gebiete der Horde: Durotar, das Brachland und Mulgore. Im Süden erstrecken sich Wüsten, Dschungel und Sümpfe. An der Ostküste behauptet sich die Menschenfestung Theramore.

## Wichtige Orte
- Durotar und Orgrimmar (Horde)
- Mulgore und Donnerfels (Tauren)
- Berg Hyjal (heiliger Berg der Nachtelfen)
- Theramore (Allianz)

## Was die Gruppe über den Kontinent weiß
- `, "Übersichtseintrag. Lohnt sich als Karte („Als Karte“-Bild) mit den wichtigsten Gebieten."),

item("claude-ort-berg-hyjal", "ort", "Berg Hyjal", "Berg_Hyjal", `## Auf einen Blick
- **Region:** Nordkalimdor, zwischen Eschental, Teufelswald und Winterquell
- **Kontrolle:** Nachtelfen und Druiden des Cenarischen Zirkels
- **Bekannt für:** den Weltenbaum Nordrassil, die Schlacht gegen den Dämonenfürsten Archimonde

## Beschreibung
Ein gewaltiger, heiliger Berg. Nach dem Krieg der Ahnen vor über zehntausend Jahren pflanzten die Drachenaspekte auf seinem Gipfel den Weltenbaum Nordrassil über einem neuen Brunnen der Ewigkeit. Der Baum schenkte den Nachtelfen Unsterblichkeit.

Am Ende des Dritten Krieges griff die Brennende Legion unter Archimonde den Berg an. Menschen, Orcs und Nachtelfen kämpften Seite an Seite. Schließlich opferten die Nachtelfen die Macht des Weltenbaums, um Archimonde zu vernichten. Seitdem sind sie sterblich. Nordrassil ist schwer verwundet, steht aber noch.

## Wichtige Personen
- Jaina Prachtmeer, Thrall und Cairne Bluthuf kämpften hier gemeinsam

## Was die Gruppe über den Ort weiß
- `, "In Classic ist der Berg für Reisende weitgehend gesperrt; Wächter der Nachtelfen und Druiden lassen niemanden durch. Gut für eine besondere Queste, eine Vision oder als Ort, von dem man nur erzählt."),

{ ...item("claude-ort-durotar", "ort", "Durotar", "Durotar", `## Auf einen Blick
- **Region:** Ostküste Zentralkalimdors
- **Kontrolle:** Horde
- **Bekannt für:** Heimat der Orcs, Hauptstadt Orgrimmar

## Beschreibung
Ein rotes, trockenes Land aus Felsen, Schluchten und spärlicher Steppe. Thrall benannte es nach seinem Vater Durotan. Das Land ist hart, und gerade deshalb passt es für viele Orcs zu einem Volk, das sich seine Freiheit hart erkämpft hat.

Im Norden liegt die Hauptstadt Orgrimmar. Junge Orcs und Trolle werden im Tal der Prüfungen ausgebildet. Am Klingenhügel steht eine Garnison der Horde, an der Küste das Dorf Sen'jin der Dunkelspeertrolle. Vor der Küste liegen die Echoinseln.

Gefahren gibt es genug: Skorpide, Raptoren und Stacheleber, im Süden Überreste der Flotte von Kul Tiras in der Tiragardefeste und im Verborgenen der Dämonenkult der Brennenden Klinge.

## Wichtige Personen
- Thrall (in Orgrimmar)
- Vol'jin (Dunkelspeertrolle)

## Was die Gruppe über den Ort weiß
- `, "Klassisches Startgebiet für Horde-Gruppen. Abenteuerideen: Zalazane auf den Echoinseln, Spione der Brennenden Klinge in der Höhle bei Klingenhügel, Kul'Tiras-Überreste in der Tiragardefeste."),
  music: [{ title: "Durotar", yt: "ragRR5r7k9w" }],
  note: "Neuer Durotar-Eintrag im gleichen Aufbau wie die anderen Orte (Stand WoW Classic, mit Quelle). Den YouTube-Link aus deinem alten Durotar-Eintrag habe ich übernommen. Lösche deinen alten Eintrag „Durotar“ unter Einträge, damit es ihn nicht doppelt gibt." },

item("claude-ort-orgrimmar", "ort", "Orgrimmar", "Orgrimmar", `## Auf einen Blick
- **Region:** Norden Durotars, am Fuß der Berge zur Grenze nach Azshara
- **Kontrolle:** Horde, Sitz des Kriegshäuptlings
- **Bekannt für:** Hauptstadt der Orcs und der Horde, Festung Grommash

## Beschreibung
Thrall gründete die Stadt mit Hilfe der Tauren und benannte sie nach Orgrim Schicksalshammer. Aus einem Lager mit Zelten und Palisaden wurde in wenigen Jahren eine echte Hauptstadt, eingebettet in eine Schlucht mit Bergen als natürlicher Mauer.

Die Stadt ist in Täler gegliedert: das Tal der Stärke mit Händlern und Bank, das Tal der Ehre für Krieger, das Tal der Geister für Trolle und Schamanen, das Tal der Weisheit mit der Festung Grommash und die Kluft der Schatten, in der Hexenmeister und zwielichtige Gestalten wohnen. Auch Tauren und Verlassene haben hier ihren Platz. Zeppeline verbinden Orgrimmar mit Unterstadt und Grom'gol, Windreiter mit ganz Kalimdor.

## Wichtige Personen
- Thrall (Kriegshäuptling)
- Vol'jin (Dunkelspeertrolle)

## Was die Gruppe über den Ort weiß
- `, "Unter der Stadt liegt der Flammenschlund, ein Höhlensystem, in dem die Brennende Klinge und Troggs hausen. Klassischer erster Dungeon für Horde-Gruppen.\n\nIm Text von Thrall ist der Ort als „Orgrimmar“ geschrieben; so verknüpft er sich automatisch."),

item("claude-ort-theramore", "ort", "Theramore", "Theramore", `## Auf einen Blick
- **Region:** Ostküste der Düstermarschen, Kalimdor
- **Kontrolle:** Allianz, regiert von Jaina Prachtmeer
- **Bekannt für:** einzige große Menschenfestung in Kalimdor, Hafen und Zufluchtsort

## Beschreibung
Eine befestigte Stadt auf einer felsigen Insel vor den Sümpfen. Gegründet wurde sie von Jaina Prachtmeer und Flüchtlingen aus Lordaeron, die mit den Schiffen von Kul Tiras über das Meer kamen. Gepflasterte Straßen, Wachtürme und ein Magierturm prägen das Bild.

Nach dem Dritten Krieg sicherte Thrall Theramore Frieden zu. Seitdem ist die Stadt Handelshafen und Zuflucht, aber auch ein Ort voller Spannungen: Viele Bewohner haben in den Kriegen gegen die Orcs gekämpft und trauen dem Frieden nicht. Das Banner der Stadt zeigt einen Anker.

## Wichtige Personen
- Jaina Prachtmeer (Herrscherin)

## Was die Gruppe über den Ort weiß
- `, "In den Düstermarschen ringsum lauern Sumpfbewohner, Oger und der Hort des schwarzen Drachen Onyxia. Theramore ist ein guter Ort für Intrigen zwischen Friedensbefürwortern und Hardlinern (Reste der Prachtmeer-Loyalisten)."),
// ---------- Fraktionen ----------

{ ...item("claude-fraktion-horde", "fraktion", "Horde", "Horde", `## Auf einen Blick
- **Anführung:** Kriegshäuptling Thrall
- **Hauptstadt:** Orgrimmar in Durotar
- **Völker:** Orcs, Trolle, Tauren und Verlassene, dazu Blutelfen, Nachtgeborene, Goblins des Bilgewasserkartells, Vulpera, Pandaren der Huojin und Dracthyr der Dunklen Krallen
- **Weitere Städte:** Donnerfels (Tauren), Unterstadt (Verlassene), Silbermond (Blutelfen), Dorf Sen'jin (Trolle)
- **Farben und Zeichen:** Rot und Schwarz, das Zeichen der Horde auf rotem Grund
- **Schlachtruf:** „Für die Horde!“, auf Orcisch „Lok'tar ogar!“ („Sieg oder Tod!“)

## Herkunft
Die erste Horde war ein Werkzeug der Dämonen. Der Hexenmeister Gul'dan vereinte die Orcs auf Draenor, verdarb sie mit Dämonenblut und führte sie durch das Dunkle Portal nach Azeroth. Im Ersten Krieg fiel Sturmwind, im Zweiten Krieg wurde die Horde von der Allianz geschlagen. Die meisten Orcs verbrachten die folgenden Jahre in Internierungslagern.

## Die neue Horde
Thrall befreite die Orcs aus den Lagern und formte aus ihnen eine neue Horde, die sich auf die alten Wege der Schamanen besinnt statt auf die Magie der Dämonen. Er führte sie nach Kalimdor, wo sich ihr die Dunkelspeertrolle und die Tauren anschlossen. Nach dem Sieg am Berg Hyjal gründeten die Orcs Durotar und Orgrimmar.

Seitdem ist die Horde stetig gewachsen. Die Verlassenen, Untote unter Sylvanas Windläufer, die sich vom Lichkönig losgesagt haben, traten ihr bei. Die Blutelfen von Silbermond, von der Allianz im Stich gelassen, suchten hier neue Verbündete. Dazu kamen Völker, die erst vor Kurzem in die Welt getreten sind: Goblins von Kezan, Wüstenfüchse aus Vol'dun, Nachtgeborene aus Suramar, Pandaren und Dracthyr (siehe „Chromies Zeitlinie“). Nicht alle in der Horde trauen den Neuen.

## Heute
Die Horde ist kein Reich, sondern ein Bund von Völkern, die die Not zusammengeschweißt hat. Was sie eint, sind Ehre, Freiheit und das Gefühl, von der Welt verstoßen worden zu sein. Der Frieden mit der Allianz ist brüchig. Gekämpft wird vor allem in Eschental, im Brachland und im Alteractal.

## Wichtige Personen
- Thrall (Kriegshäuptling, Orcs)
- Vol'jin (Dunkelspeertrolle)
- Cairne Bluthuf (Tauren)
- Sylvanas Windläufer (Verlassene)
- Drek'Thar (Frostwolfclan)

## Was die Gruppe über die Horde weiß
- `, "Zeitstand: WoW Classic in Chromies Zeitlinie (siehe Lore-Eintrag). Garrosh als Kriegshäuptling, der Cataclysmus usw. liegen noch in der Zukunft.\n\nInnere Konflikte als Spielstoff: Misstrauen gegen die Verlassenen (was forschen ihre Apotheker wirklich?), alte Orcs gegen die eitlen Blutelfen, Goblins, die nur ihr eigenes Geschäft kennen, die Brennende Klinge in Orgrimmar, die Grimmtotem-Tauren gegen Cairne, Zalazane auf den Echoinseln.\n\nFür Allianz-Figuren gilt die Horde meist schlicht als „die Orcs“: Monster, die Sturmwind niedergebrannt haben."),
  version: 2, sources: SRC_CHROMIE("Horde", "Horde"),
  note: "Überarbeitet (Version 2): Völkerliste passend zu allen spielbaren Völkern aus dem Buch (Chromies Zeitlinie). Beim Übernehmen wird der Text ersetzt, auch eigene Notizen." },

{ ...item("claude-fraktion-allianz", "fraktion", "Allianz", "Allianz", `## Auf einen Blick
- **Anführung:** das Königreich Sturmwind. König Varian Wrynn ist verschollen; für den jungen König Anduin regiert Hochlord Bolvar Fordragon.
- **Hauptstädte:** Sturmwind (Menschen), Eisenschmiede (Zwerge und Gnome), Darnassus (Nachtelfen), die Exodar (Draenei)
- **Völker:** Menschen, Zwerge, Gnome und Nachtelfen, dazu Hochelfen, Leerenelfen, Mechagnome, Draenei, Worgen aus Gilneas, Pandaren der Tushui und Dracthyr der Obsidianwächter
- **Verbündete:** Theramore unter Jaina Prachtmeer
- **Farben und Zeichen:** Blau und Gold, der Löwe von Sturmwind
- **Schlachtruf:** „Für die Allianz!“

## Herkunft
Als die Horde im Ersten Krieg Sturmwind zerstörte, flohen die Überlebenden nach Norden. Unter dem Eindruck der Gefahr schlossen sich die Menschenkönigreiche, die Zwerge, die Gnome und die Hochelfen zur Allianz von Lordaeron zusammen. Sie besiegte die Horde im Zweiten Krieg und sperrte die Orcs in Lager.

Danach zerbrach das Bündnis an Streit um Geld und Macht. Im Dritten Krieg fiel Lordaeron an die Geißel der Untoten, und auch Quel'Thalas, die Heimat der Hochelfen, wurde verwüstet.

## Die Allianz heute
Das wiederaufgebaute Sturmwind ist das neue Herz der Allianz. Mit ihm verbunden sind die Zwerge von Eisenschmiede, die Gnome, die ihre Stadt Gnomeregan verloren haben, und die Nachtelfen, die nach dem Dritten Krieg ihre lange Abgeschiedenheit aufgegeben haben. Die Hochelfen, die der Allianz treu blieben, kämpfen weiter an ihrer Seite.

Auch neue Verbündete sind gekommen: die Draenei, deren Schiff, die Exodar, vor der Küste Kalimdors abgestürzt ist, die verfluchten Worgen aus dem abgeschotteten Gilneas, die Mechagnome von der Insel Mechagon, Pandaren und Dracthyr (siehe „Chromies Zeitlinie“). Zusammengehalten wird der Bund vom Glauben an das Licht und der Erinnerung an die Kriege gegen die Orcs.

Viele Bürger sehen in der Horde nach wie vor den Feind. Dazu kommen Probleme im eigenen Land: Die Defias-Bruderschaft treibt in Westfall ihr Unwesen, Orcs der Schwarzfelsspitze bedrohen das Rotkammgebirge, und im Norden breitet sich die Geißel aus.

## Wichtige Personen
- Bolvar Fordragon (Regent von Sturmwind)
- Anduin Wrynn (junger König von Sturmwind)
- Magni Bronzebart (König der Zwerge in Eisenschmiede)
- Hochtüftler Mekkadrill (Anführer der Gnome)
- Tyrande Wisperwind (Hohepriesterin der Nachtelfen in Darnassus)
- Velen (Prophet der Draenei)
- Jaina Prachtmeer (Herrscherin von Theramore)

## Was die Gruppe über die Allianz weiß
- `, "Zeitstand: WoW Classic in Chromies Zeitlinie (siehe Lore-Eintrag). Varian Wrynn taucht erst später wieder auf.\n\nGeheimnis für die DM: Lady Katrana Prestor, eine einflussreiche Beraterin am Hof von Sturmwind, ist in Wahrheit der schwarze Drache Onyxia. Sie lenkt den Adel und ist mitverantwortlich dafür, dass Varian verschwunden ist.\n\nKonfliktstoff: Die Steinmetze, die Sturmwind wiederaufgebaut haben, wurden um ihren Lohn betrogen und gründeten die Defias-Bruderschaft. Viele Menschen misstrauen den Worgen (Fluch!) und den Leerenelfen (Leerenmagie)."),
  version: 2, sources: SRC_CHROMIE("Allianz", "Allianz"),
  note: "Überarbeitet (Version 2): Völkerliste passend zu allen spielbaren Völkern aus dem Buch (Chromies Zeitlinie). Beim Übernehmen wird der Text ersetzt, auch eigene Notizen." },

// Ersetzt den Text im selbst angelegten Eintrag „Azeroth“ der Spielleitung (gleiche ID); Titelbild, Freigabe und Verknüpfungen bleiben
{ ...item("emwtp4tcwzm9ipe", "ort", "Azeroth", "Azeroth_(Welt)", `## Auf einen Blick
- **Was:** die Welt, auf der unsere Geschichte spielt
- **Bekannte Kontinente:** die Östlichen Königreiche und Kalimdor, im hohen Norden Nordend; weitere Länder wie Pandaria, Zandalar oder Kul Tiras liegen jenseits der Meere
- **Mächte:** Allianz und Horde, dazu neutrale Gruppen wie die Goblin-Kartelle, der Zirkel des Cenarius oder die Kirin Tor
- **Bekannt für:** eine Welt, die die Brennende Legion zweimal zurückgeschlagen hat

## Beschreibung
Azeroth ist nur eine von unzähligen Welten im Großen Dunklen Jenseits, aber eine besondere. Unter ihrer Oberfläche schlummert eine gewaltige Kraft, und gerade deshalb haben Dämonen, Alte Götter und Drachen immer wieder versucht, sie an sich zu reißen.

Die Landschaften wechseln oft abrupt: Schneebedeckte Gipfel liegen gleich neben Dschungeln, Wüsten neben dunklen Wäldern. Die Östlichen Königreiche erinnern an das alte Europa, mit Burgen, Bauernland und Bergen. Kalimdor ist wilder, mit Steppen, Urwäldern und Wüsten. Nordend ist ein Land aus Eis.

## Kontinente und Länder
- **Östliche Königreiche:** Heimat der Menschen, Zwerge und Gnome; im Norden das verseuchte Lordaeron und Quel'Thalas
- **Kalimdor:** Heimat der Nachtelfen und Tauren, neue Heimat der Horde
- **Nordend:** eisiges Land im Norden, Sitz des Lichkönigs
- **Ferne Länder:** Pandaria, Zandalar, Kul Tiras, die Verheerten Inseln und das unterirdische Khaz Algar sind erst wenigen bekannt (siehe „Chromies Zeitlinie“)

## Geschichte in Kürze
- **Urzeit:** Die Alten Götter und Elementarfürsten herrschten über eine wilde Welt, bis die Titanen kamen, die Alten Götter tief unter die Erde verbannten und die Welt ordneten. Fünf große Drachen wurden zu ihren Wächtern.
- **Die alten Reiche:** Trolle gründeten die ersten großen Reiche. Später stiegen die Nachtelfen am Brunnen der Ewigkeit zur Weltmacht auf.
- **Krieg der Ahnen:** Die Magie der Nachtelfen lockte die Brennende Legion an. Am Ende des Krieges zerbrach der Brunnen, und der einzige Urkontinent riss auseinander.
- **Die Orckriege:** Vor rund drei Jahrzehnten kamen die Orcs durch das Dunkle Portal. Nach zwei Kriegen wurden sie besiegt und in Lager gesperrt.
- **Der Dritte Krieg:** Die Geißel überrannte Lordaeron, die Legion kehrte zurück. Menschen, Orcs und Nachtelfen besiegten sie gemeinsam am Berg Hyjal.
- **Heute:** Ein brüchiger Frieden zwischen Allianz und Horde, während alte Feinde wieder erwachen.

## Was die Gruppe über Azeroth weiß
- `, "Übersichtseintrag für die ganze Welt. Ein gutes Titelbild ist eine Weltkarte; mit „Als Karte“ wird sie zoombar.\n\nDie Zeitangabe „vor rund drei Jahrzehnten“ für das Dunkle Portal ist bewusst grob gehalten, damit du die genaue Jahreszahl selbst festlegen kannst."),
  note: "Text für deinen Eintrag „Azeroth“, in eigenen Worten nach WoWWiki (Stand Classic, Chromies Zeitlinie), mit Quelle. Titelbild, Freigabe („für alle“) und Verknüpfungen bleiben erhalten." },

{ ...item("claude-fraktion-zirkel-des-cenarius", "fraktion", "Zirkel des Cenarius", "", `## Auf einen Blick
- **Was:** der neutrale Orden der Druiden Azeroths
- **Sitz:** Nachthafen in der Mondlichtung
- **Weitere Stützpunkte:** die Enklave des Cenarius in Darnassus, die Anhöhe der Ältesten in Donnerfels, Burg Cenarius in Silithus und kleinere Posten in vielen Wildnisgebieten
- **Mitglieder:** vor allem Druiden der Nachtelfen und der Tauren, dazu Kundschafter, Gelehrte und Helfer aller Völker
- **Ziel:** die Natur schützen und heilen, was dunkle Mächte ihr angetan haben
- **Für Spielende:** Druiden beginnen mit Ruf beim Zirkel

## Geschichte
Der Zirkel trägt den Namen des Halbgotts Cenarius, des Herrn des Waldes. Er lehrte vor über zehntausend Jahren Malfurion Sturmgrimm, den ersten sterblichen Druiden, und mit ihm die ersten Druiden der Nachtelfen. Lange war der Zirkel eine reine Sache der Nachtelfen.

Im Dritten Krieg fiel Cenarius im Kampf gegen die Orcs. Malfurion wandelt seither meist im Smaragdgrünen Traum, sodass andere die Führung übernommen haben. Nach dem Krieg öffnete der Zirkel die Mondlichtung für alle Druiden, und erstmals wurden auch Tauren aufgenommen. Nicht allen Nachtelfen gefällt das.

## Heute
Der Zirkel steht über dem Streit von Allianz und Horde. In der Mondlichtung ist jede Gewalt zwischen den Fraktionen verboten, und die Wächter von Nachthafen sorgen dafür. In Silithus halten Druiden und ihre Verbündeten von Burg Cenarius aus Wache über die Mauer, hinter der die Insektenheere der Qiraji schlafen. Zugleich sucht der Zirkel Helfer, die die wilden Grenzgebiete Kalimdors erkunden.

Innerlich ist der Orden gespalten: Erzdruide Fandral Hirschhaupt hält wenig von den Tauren, Behüter Remulos dagegen hat sie willkommen geheißen und in alte Geheimnisse eingeweiht.

## Wichtige Personen
- Remulos (Sohn des Cenarius, Hüter der Mondlichtung)
- Fandral Hirschhaupt (Erzdruide der Nachtelfen, Darnassus)
- Hamuul Runentotem (Erzdruide der Tauren, Donnerfels)
- Malfurion Sturmgrimm (erster Druide, im Smaragdgrünen Traum)

## Was die Gruppe über den Zirkel weiß
- `, "Zeitstand: WoW Classic in Chromies Zeitlinie.\n\nGeheimnisse für die DM: Fandral Hirschhaupt lässt Abenteurer Morgenkorn sammeln, angeblich für den Zirkel; was er wirklich damit vorhat, bleibt offen (später ist er der Albtraum verfallen). Sein Sohn Valstann fiel einst im Krieg gegen die Qiraji, das hat ihn verbittert.\n\nDie Mondlichtung ist ein idealer neutraler Treffpunkt für eine gemischte Gruppe aus Horde und Allianz. Weitere Spielorte: Düsterbruch (Feralas), Maraudon (Desolace), die grünen Drachen und der Smaragdgrüne Albtraum."),
  sources: [
    { title: "Warcraft Wiki: Cenarion Circle", url: "https://warcraft.wiki.gg/wiki/Cenarion_Circle", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, Stand WoW Classic (Chromies Zeitlinie)" },
    { title: "Warcraft Wiki: Keeper Remulos", url: "https://warcraft.wiki.gg/wiki/Keeper_Remulos", license: "CC BY-SA", note: "" },
    { title: "Warcraft Wiki: Cenarion Hold", url: "https://warcraft.wiki.gg/wiki/Cenarion_Hold", license: "CC BY-SA", note: "" }],
  version: 2,
  note: "Fraktionseintrag zum Zirkel des Cenarius (Stand Classic, Chromies Zeitlinie). Die wichtigen Personen haben jetzt eigene Einträge und verknüpfen sich automatisch. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-fraktion-expedition-des-cenarius", "fraktion", "Expedition des Cenarius", "", `## Auf einen Blick
- **Was:** die Forschungs- und Kundschaftertruppe des Zirkels des Cenarius
- **Sitz:** wechselnde Lager in der Wildnis, Verbindung nach Nachthafen und Burg Cenarius
- **Mitglieder:** Druiden, Kundschafter und Gelehrte der Nachtelfen und Tauren, dazu angeworbene Abenteurer aller Völker
- **Ziel:** unbekannte Länder erkunden und erforschen, wie Pflanzen, Tiere und Geister dort leben
- **Haltung:** neutral

## Geschichte
Der Zirkel des Cenarius hat lange vor allem die vertrauten Wälder Kalimdors behütet. Seit dem Dritten Krieg aber ist die Welt in Bewegung: Neue Völker treten auf, alte Länder öffnen sich, und überall finden sich Spuren von Dämonen, Seuche und fremder Magie. Darum hat der Zirkel eine Expedition ausgesandt, die dorthin geht, wo die Druiden selbst noch nicht waren.

Was als kleine Gruppe begann, die dem Zirkel direkt unterstand, wird zunehmend eigenständig. Die Expedition trifft ihre Entscheidungen immer öfter vor Ort und nimmt Hilfe an, woher sie auch kommt.

## Heute
Die Expedition kartiert die wilden Grenzgebiete Kalimdors, etwa Silithus, Un'Goro und Feralas, sammelt Proben und warnt den Zirkel vor neuen Gefahren. Ihre Mitglieder sind oft monatelang unterwegs und auf Söldner, Führer und Träger angewiesen. Für Abenteurer bedeutet das Arbeit, Lohn und manchmal einen Blick auf Dinge, die noch niemand gesehen hat.

## Wichtige Personen
- Ysiel Windsänger (Leiterin der Expedition)
- Mar'alith (Kommandantin von Burg Cenarius)

## Was die Gruppe über die Expedition weiß
- `, "Kanonisch wird die Expedition des Cenarius erst gegründet, als das Dunkle Portal wieder geöffnet wird, und zieht dann in die Scherbenwelt (Zuflucht des Cenarius in den Zangarmarschen, Leitung Ysiel Windsänger). Hier ist sie in Chromies Zeitlinie schon jetzt als Erkundungstrupp in Kalimdor unterwegs. Wenn deine Kampagne später durchs Dunkle Portal geht, ist die Expedition der natürliche Begleiter.\n\nIdeal als Auftraggeber für eine gemischte Gruppe: Die Expedition fragt nicht nach Horde oder Allianz, sondern nach Mut und Können. Ysiel Windsänger leitet sie kanonisch erst in der Scherbenwelt; hier führt sie den Trupp schon in Kalimdor."),
  version: 2,
  sources: [
    { title: "Warcraft Wiki: Cenarion Expedition", url: "https://warcraft.wiki.gg/wiki/Cenarion_Expedition", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, für Chromies Zeitlinie angepasst" }],
  note: "Fraktionseintrag zur Expedition des Cenarius, jetzt mit Ysiel Windsänger und Mar'alith als wichtigen Personen. Eigentlich erst ab The Burning Crusade, hier als Erkundungstrupp in Kalimdor in Chromies Zeitlinie (Erklärung in der DM-Notiz). Wird beim Übernehmen erst nur für dich sichtbar." },

// ---------- Personen um den Zirkel und die Expedition des Cenarius ----------

{ ...item("claude-npc-cenarius", "npc", "Cenarius", "", `## Auf einen Blick
- **Rolle:** Halbgott, Herr des Waldes
- **Gestalt:** halb Hirsch, halb Nachtelf, mit gewaltigem Geweih
- **Status:** gefallen im Dritten Krieg
- **Bekannt als:** Namensgeber des Zirkels des Cenarius

## Was man über ihn erzählt
Cenarius gilt den Nachtelfen und Tauren als Schutzgeist der Wälder. Er lehrte einst die ersten Druiden, darunter Malfurion Sturmgrimm, die Wege der Natur. Im Dritten Krieg stellte er sich in Eschental den Orcs entgegen und fiel. Seine Kinder, die Hüter des Hains und die Dryaden, wachen weiter über die Wälder.

## Was die Gruppe über ihn weiß
- `, "Gefallen durch Grom Höllschrei, der damals vom Dämonenblut berauscht war. Das ist der Hauptgrund für den Hass zwischen Nachtelfen und Orcs in Eschental.\n\nOb und wie Cenarius zurückkehren kann, bleibt bewusst offen. Für Druiden eignet er sich als Stimme in Träumen oder Visionen."),
  sources: [{ title: "Warcraft Wiki: Cenarius", url: "https://warcraft.wiki.gg/wiki/Cenarius", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, bewusst knapp (Spoilerschutz), Stand WoW Classic" }],
  note: "Neuer NPC aus dem Umfeld des Zirkels und der Expedition des Cenarius. Bewusst knapp gehalten, damit nichts verraten wird; Geheimnisse stehen nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-npc-remulos", "npc", "Remulos", "", `## Auf einen Blick
- **Rolle:** Hüter der Mondlichtung, führendes Mitglied im Zirkel des Cenarius
- **Volk:** Hüter des Hains, ein Sohn des Cenarius
- **Anzutreffen:** am Schrein des Remulos in der Mondlichtung, nahe Nachthafen
- **Erkennungszeichen:** halb Hirsch, halb Nachtelf, wie sein Vater, mit Ranken und Blättern im Haar

## Was man über ihn weiß
Remulos wacht über die Mondlichtung, den heiligsten Ort aller Druiden. Er ist besonnen und geduldig und denkt in Zeiträumen, die Sterblichen fremd sind. Nach dem Dritten Krieg setzte er sich dafür ein, dass auch Druiden der Tauren in den Zirkel aufgenommen werden. Wer die Mondlichtung betritt, steht unter seinem Schutz, solange er dort keinen Streit anfängt.

## Was die Gruppe über ihn weiß
- `, "Remulos liegt mit Fandral Hirschhaupt über Kreuz, weil er die Tauren aufgenommen und in alte Geheimnisse eingeweiht hat.\n\nGut als weiser Auftraggeber für Druiden oder für eine gemischte Gruppe. Er kann von Gefahren im Smaragdgrünen Traum wissen, ohne alles zu sagen."),
  sources: [{ title: "Warcraft Wiki: Keeper Remulos", url: "https://warcraft.wiki.gg/wiki/Keeper_Remulos", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, bewusst knapp (Spoilerschutz), Stand WoW Classic" }],
  note: "Neuer NPC aus dem Umfeld des Zirkels und der Expedition des Cenarius. Bewusst knapp gehalten, damit nichts verraten wird; Geheimnisse stehen nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-npc-fandral-hirschhaupt", "npc", "Fandral Hirschhaupt", "", `## Auf einen Blick
- **Rolle:** Erzdruide, Anführer der Druiden der Nachtelfen
- **Volk:** Nachtelf
- **Anzutreffen:** Enklave des Cenarius in Darnassus
- **Zugehörigkeit:** Zirkel des Cenarius, Allianz

## Was man über ihn weiß
Fandral führt die Druiden der Nachtelfen, solange Malfurion Sturmgrimm fern ist. Unter seiner Leitung wuchs Teldrassil, der neue Weltenbaum vor der Nordküste Kalimdors, auf dem heute Darnassus steht. Er ist stolz, entschlossen und streng. Den Tauren im Zirkel begegnet er spürbar kühl.

## Was die Gruppe über ihn weiß
- `, "Spoiler, nur für dich: Fandral hat Teldrassil ohne den Segen der Drachen gepflanzt; der Baum ist nicht so rein, wie er scheint. Er lässt Abenteurer Morgenkorn sammeln, angeblich für Forschung. Sein Sohn Valstann fiel im Krieg gegen die Qiraji, das hat ihn verbittert. Später verfällt er dem Smaragdgrünen Albtraum.\n\nVorschlag: Gib den Spielenden zunächst nur das Bild eines strengen, aber verdienten Anführers."),
  sources: [{ title: "Warcraft Wiki: Fandral Staghelm", url: "https://warcraft.wiki.gg/wiki/Fandral_Staghelm", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, bewusst knapp (Spoilerschutz), Stand WoW Classic" }],
  note: "Neuer NPC aus dem Umfeld des Zirkels und der Expedition des Cenarius. Bewusst knapp gehalten, damit nichts verraten wird; Geheimnisse stehen nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-npc-hamuul-runentotem", "npc", "Hamuul Runentotem", "", `## Auf einen Blick
- **Rolle:** Erzdruide, Anführer der Druiden der Tauren
- **Volk:** Taure, vom Stamm der Runentotem
- **Anzutreffen:** Anhöhe der Ältesten in Donnerfels
- **Zugehörigkeit:** Zirkel des Cenarius, Horde

## Was man über ihn weiß
Hamuul ist der erste Taure, der in den Zirkel des Cenarius aufgenommen wurde und den Rang eines Erzdruiden erreichte. Er gilt als ruhig, weise und freundlich und ist ein enger Vertrauter von Cairne Bluthuf. Viele junge Druiden der Horde gehen bei ihm in die Lehre.

## Was die Gruppe über ihn weiß
- `, "Hamuul spürt das Misstrauen von Fandral Hirschhaupt, bleibt aber höflich. Er ist ein natürlicher Ansprechpartner für Tauren-Druiden und ein Brückenbauer zwischen Horde und Nachtelfen."),
  sources: [{ title: "Warcraft Wiki: Hamuul Runetotem", url: "https://warcraft.wiki.gg/wiki/Hamuul_Runetotem", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, bewusst knapp (Spoilerschutz), Stand WoW Classic" }],
  note: "Neuer NPC aus dem Umfeld des Zirkels und der Expedition des Cenarius. Bewusst knapp gehalten, damit nichts verraten wird; Geheimnisse stehen nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-npc-malfurion-sturmgrimm", "npc", "Malfurion Sturmgrimm", "", `## Auf einen Blick
- **Rolle:** der erste Druide der Nachtelfen, Erzdruide
- **Volk:** Nachtelf
- **Status:** seit Längerem nicht mehr gesehen
- **Bekannt als:** Schüler des Cenarius und Held des Krieges der Ahnen

## Was man über ihn weiß
Malfurion lernte vor über zehntausend Jahren bei Cenarius und brachte den Nachtelfen das Druidentum. In alten Liedern führt er sie gegen die Brennende Legion. Im Dritten Krieg kämpfte er am Berg Hyjal an der Seite von Tyrande Wisperwind. Seitdem heißt es, sein Geist wandle im Smaragdgrünen Traum, der Traumwelt der Druiden. Wann er zurückkehrt, weiß niemand.

## Was die Gruppe über ihn weiß
- `, "Malfurion ist im Smaragdgrünen Traum gefangen, der zunehmend vom Albtraum befallen wird; sein Körper ruht in den Grabhügeln von Sturmgrimm in der Mondlichtung. Die meisten Nachtelfen wissen nur, dass er fort ist.\n\nSein Zwillingsbruder ist Illidan, das ist für Nachtelfen ein heikles Thema."),
  sources: [{ title: "Warcraft Wiki: Malfurion Stormrage", url: "https://warcraft.wiki.gg/wiki/Malfurion_Stormrage", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, bewusst knapp (Spoilerschutz), Stand WoW Classic" }],
  note: "Neuer NPC aus dem Umfeld des Zirkels und der Expedition des Cenarius. Bewusst knapp gehalten, damit nichts verraten wird; Geheimnisse stehen nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-npc-ysiel-windsaenger", "npc", "Ysiel Windsänger", "", `## Auf einen Blick
- **Rolle:** Leiterin der Expedition des Cenarius
- **Volk:** Nachtelfe, Druidin
- **Anzutreffen:** meist unterwegs in den Grenzgebieten Kalimdors
- **Zugehörigkeit:** Expedition des Cenarius

## Was man über sie weiß
Ysiel führt die Expedition mit viel Neugier und wenig Geduld für Hofgerede. Sie fragt Abenteurer nicht, ob sie zur Horde oder Allianz gehören, sondern ob sie anpacken können. Sie ist es gewohnt, Entscheidungen im Feld zu treffen, und schreibt dem Zirkel lieber Berichte, als auf Anweisungen zu warten.

## Was die Gruppe über sie weiß
- `, "In der offiziellen Geschichte leitet Ysiel die Expedition erst in der Scherbenwelt (Zuflucht des Cenarius). Hier ist sie schon in Kalimdor die Leiterin (Chromies Zeitlinie). Ihre Persönlichkeit ist weitgehend frei gestaltbar."),
  sources: [{ title: "Warcraft Wiki: Ysiel Windsinger", url: "https://warcraft.wiki.gg/wiki/Ysiel_Windsinger", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, bewusst knapp (Spoilerschutz), Stand WoW Classic" }],
  note: "Neuer NPC aus dem Umfeld des Zirkels und der Expedition des Cenarius. Bewusst knapp gehalten, damit nichts verraten wird; Geheimnisse stehen nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-npc-maralith", "npc", "Mar'alith", "", `## Auf einen Blick
- **Rolle:** Kommandantin von Burg Cenarius in Silithus
- **Volk:** Nachtelfe
- **Anzutreffen:** Burg Cenarius
- **Zugehörigkeit:** Zirkel des Cenarius

## Was man über sie weiß
Mar'alith hält mit einer kleinen Truppe aus Druiden, Kundschaftern und Söldnern die Stellung in der Wüste von Silithus. Sie ist eine nüchterne Soldatin, die jede helfende Hand schätzt und keine Zeit für Streit zwischen den Fraktionen hat. Die Lage dort ist gefährlich: Riesige Insekten, die Silithiden, und Banden von Wüstenräubern machen das Land unsicher.

## Was die Gruppe über sie weiß
- `, "Burg Cenarius bewacht die Skarabäusmauer, hinter der die Qiraji und ihr Herr, der Alte Gott C'Thun, schlummern. Das sollten die Spielenden erst nach und nach erfahren."),
  sources: [{ title: "Warcraft Wiki: Commander Mar%27alith", url: "https://warcraft.wiki.gg/wiki/Commander_Mar%27alith", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, bewusst knapp (Spoilerschutz), Stand WoW Classic" }],
  note: "Neuer NPC aus dem Umfeld des Zirkels und der Expedition des Cenarius. Bewusst knapp gehalten, damit nichts verraten wird; Geheimnisse stehen nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

// ---------- Forscherliga ----------

{ ...item("claude-fraktion-forscherliga", "fraktion", "Forscherliga", "", `## Auf einen Blick
- **Was:** eine Gilde der Zwerge, die Ruinen, Relikte und alte Geschichte erforscht
- **Sitz:** die Halle der Forscher in Eisenschmiede, mit großer Bibliothek und Museum
- **Gegründet:** von König Magni Bronzebart und seinen Brüdern Brann und Muradin
- **Mitglieder:** vor allem Zwerge, dazu Gnome und Menschen der Allianz
- **Ziel:** herausfinden, woher die Zwerge stammen, und die Welt kartieren
- **Haltung:** Allianz, aber vor allem neugierig

## Geschichte
Lange lebten die Zwerge von Eisenschmiede vom Bergbau und von ihrer Schmiedekunst. Als in Khaz Modan uralte Ruinen gefunden wurden, die mehr über die Herkunft der Zwerge verraten könnten, lenkte König Magni die Kräfte seines Volkes um: Statt nur nach Erz zu graben, sollte nun nach der Vergangenheit gegraben werden. So entstand die Forscherliga.

Die drei Bronzebart-Brüder gehörten zu den ersten Mitgliedern. Brann, der jüngste, wurde ihr bekanntestes Gesicht und hat mehr Länder bereist als fast jeder andere Zwerg. Muradin führte vor dem Dritten Krieg eine Expedition nach Nordend und kehrte nicht zurück.

## Heute
Die Liga hat Grabungsstätten in ganz Khaz Modan, etwa in Loch Modan und im Ödland, wo die Ruinen von Uldaman liegen. Ihre Prospektoren sind auch in Kalimdor unterwegs. Sie sucht ständig Helfer: Träger, Wachen gegen Troggs und Dunkeleisenzwerge und mutige Leute, die in Ruinen steigen, in die sonst niemand will.

Nicht überall ist die Liga willkommen. Wo sie mit Sprengpulver gräbt, stört sie die Ruhe heiliger Orte, und in Mulgore und dem Brachland hat sie sich damit die Tauren zu Feinden gemacht.

## Wichtige Personen
- Brann Bronzebart (Leiter der Liga, derzeit auf Reisen)
- Magni Bronzebart (König von Eisenschmiede, Gründer und Förderer)
- Muradin Bronzebart (Gründungsmitglied, in Nordend verschollen)
- Hochforscher Magellas (führt die Liga in Eisenschmiede)
- Prospektor Sturmlanze (Entzifferer in der Halle der Forscher)
- Prospektor Eisenband (Grabungsleiter in Loch Modan)
- Prospektor Ryedol (Grabungen im Ödland)

## Was die Gruppe über die Forscherliga weiß
- `, "Großes Geheimnis der Liga, nur für dich: In Uldaman liegen Platinscheiben der Titanen. Sie verraten, dass die Zwerge von den Irdenen abstammen, steinernen Dienern der Titanen, die durch den „Fluch des Fleisches“ zu sterblichen Wesen wurden. Das würde das Selbstbild vieler Zwerge erschüttern.\n\nGegenspieler: Dunkeleisenzwerge des Schattenschmiedeklans und Troggs in Uldaman.\n\nFür eine gemischte Gruppe: Die Untergruppe der Bael'dun (Prospektor Khazgorm) hat in Mulgore und im südlichen Brachland fast einen ganzen Taurenstamm ausgelöscht. Hordespielende können der Liga misstrauen, Allianzspielende davon nichts wissen. Das gibt Reibung am Tisch.\n\nDie Konkurrenz durch die Reliquiare der Blutelfen beginnt kanonisch erst später; in Chromies Zeitlinie kannst du sie aber schon auftreten lassen."),
  sources: [
    { title: "Warcraft Wiki: Explorers' League", url: "https://warcraft.wiki.gg/wiki/Explorers%27_League", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, Stand WoW Classic (Chromies Zeitlinie)" }],
  note: "Fraktionseintrag zur Forscherliga (Stand Classic, Chromies Zeitlinie). Die wichtigen Personen haben eigene Einträge und verknüpfen sich automatisch. Geheimnisse stehen nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-npc-brann-bronzebart", "npc", "Brann Bronzebart", "", `## Auf einen Blick
- **Rolle:** Leiter der Forscherliga, berühmter Entdecker
- **Volk:** Zwerg, jüngster der drei Bronzebart-Brüder
- **Status:** seit Monaten auf Reisen, ohne festen Aufenthaltsort
- **Zugehörigkeit:** Forscherliga, Eisenschmiede

## Was man über ihn weiß
Brann ist der Bruder von König Magni und Muradin. Im Zweiten Krieg kämpfte er bei der Belagerung von Eisenschmiede und zog mit dem Heer der Allianz bis zum Dunklen Portal. Danach tauschte er die Axt gegen Karte und Notizbuch. Er hat die entlegenen Winkel der Östlichen Königreiche und Kalimdors kartiert und hat fast überall Freunde.

Brann gilt als herzlich, mutig und unstillbar neugierig. Seine letzten Berichte kamen aus dem Dschungel des Schlingendorntals, wo er auf eine versunkene Stadt gestoßen sein soll. Seitdem hat ihn in Eisenschmiede niemand gesehen.

## Was die Gruppe über ihn weiß
- `, "Branns Weg, nur für dich: Er sucht Hinweise zu Muradins Tod. In Silithus forscht er mit seinem Affen Glibb den Gerüchten über die Qiraji nach und steigt schließlich durch einen Tunnel nach Ahn'Qiraj hinab. Den Affen lässt er bei Forschern der Liga zurück, mit der Bitte, ihn mit Futter, Wasser und Umarmungen zu versorgen. Später erreicht er Nordend, findet Muradin und erforscht Ulduar.\n\nBrann eignet sich als seltener Gastauftritt: Die Gruppe trifft ihn unverhofft in einer Ruine, er weiß viel und rennt schon wieder weiter."),
  sources: [{ title: "Warcraft Wiki: Brann Bronzebeard", url: "https://warcraft.wiki.gg/wiki/Brann_Bronzebeard", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, bewusst knapp (Spoilerschutz), Stand WoW Classic" }],
  note: "Neuer NPC aus dem Umfeld der Forscherliga. Bewusst knapp gehalten, damit nichts verraten wird; Geheimnisse stehen nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-npc-magni-bronzebart", "npc", "Magni Bronzebart", "", `## Auf einen Blick
- **Rolle:** König von Khaz Modan und Herr von Eisenschmiede
- **Volk:** Zwerg, ältester der drei Bronzebart-Brüder
- **Anzutreffen:** in der Großen Schmiede, im Thronsaal von Eisenschmiede
- **Zugehörigkeit:** Allianz, Gründer und Förderer der Forscherliga

## Was man über ihn weiß
Magni führte Eisenschmiede durch den Zweiten Krieg und band die Zwerge fest an die Allianz. Als in Khaz Modan Ruinen gefunden wurden, die vom Ursprung der Zwerge erzählen könnten, ließ er sein Volk nicht mehr nur nach Erz, sondern nach Geschichte graben. Daraus entstand die Forscherliga.

Magni ist willensstark, laut und warmherzig. Er liebt seine Brüder sehr, und der Verlust Muradins in Nordend hat ihn schwer getroffen.

## Was die Gruppe über ihn weiß
- `, "Wunder Punkt, nur für dich: Magnis Tochter Moira wurde von den Dunkeleisenzwergen entführt. Magni hat einen Trupp ausgeschickt, um sie zu befreien und Imperator Dagran Thaurissan zu töten. In Wahrheit hat Moira sich in Thaurissan verliebt und will nicht zurück. Das kann ein großer Handlungsstrang werden (Schwarzfelstiefen).\n\nViel später wird Magni zu Diamant und zum Sprecher Azeroths; das spielt in deiner Zeit noch keine Rolle."),
  sources: [{ title: "Warcraft Wiki: Magni Bronzebeard", url: "https://warcraft.wiki.gg/wiki/Magni_Bronzebeard", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, bewusst knapp (Spoilerschutz), Stand WoW Classic" }],
  note: "Neuer NPC aus dem Umfeld der Forscherliga. Bewusst knapp gehalten, damit nichts verraten wird; Geheimnisse stehen nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-npc-muradin-bronzebart", "npc", "Muradin Bronzebart", "", `## Auf einen Blick
- **Rolle:** Than der Bronzebart-Zwerge, Gründungsmitglied der Forscherliga
- **Volk:** Zwerg, mittlerer der drei Bronzebart-Brüder
- **Status:** in Nordend verschollen, gilt als tot
- **Bekannt als:** einstiger Waffenlehrer von Prinz Arthas

## Was man über ihn weiß
Muradin war ein gefeierter Krieger des Zweiten Krieges und danach Gesandter Eisenschmiedes in Lordaeron. Dort brachte er dem jungen Prinzen Arthas den Umgang mit Waffen bei. Vor dem Dritten Krieg führte er eine Expedition der Liga in das eisige Nordend. Von dort kam er nicht zurück. Was genau geschah, darüber gibt es nur Gerüchte, und manche geben Arthas die Schuld.

## Was die Gruppe über ihn weiß
- `, "Die Wahrheit, nur für dich: Muradin führte Arthas in Nordend zum verfluchten Runenschwert Frostgram. Als das Eis um die Klinge zersprang, durchbohrte ihn ein Splitter, und Arthas ließ ihn liegen. Muradin überlebte, hat aber sein Gedächtnis verloren. Frostgeborene Zwerge nahmen ihn auf und nennen ihn Yorg Sturmherz; er ist inzwischen ihr König. Erst später finden ihn seine Brüder.\n\nEin Gerücht, dass in Nordend ein fremder Zwergenkönig herrscht, ist ein starker Aufhänger für eine spätere Reise nach Norden."),
  sources: [{ title: "Warcraft Wiki: Muradin Bronzebeard", url: "https://warcraft.wiki.gg/wiki/Muradin_Bronzebeard", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, bewusst knapp (Spoilerschutz), Stand WoW Classic" }],
  note: "Neuer NPC aus dem Umfeld der Forscherliga. Bewusst knapp gehalten, damit nichts verraten wird; Geheimnisse stehen nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-npc-hochforscher-magellas", "npc", "Hochforscher Magellas", "", `## Auf einen Blick
- **Rolle:** Hochforscher, leitet die Forscherliga in Eisenschmiede, solange Brann unterwegs ist
- **Volk:** Zwerg
- **Anzutreffen:** in der Bibliothek der Halle der Forscher, Eisenschmiede
- **Zugehörigkeit:** Forscherliga

## Was man über ihn weiß
Muninn Magellas ist seit seiner Kindheit von Geschichte und alten Geheimnissen besessen. Er verwaltet die Karten, Sammlungen und Berichte der Liga und entscheidet, welche Grabung Geld und Leute bekommt. Er vermisst Brann, will aber, dass die Liga ohne ihn weiterläuft und aus alten Fehlern lernt. Wer ihm einen echten Fund bringt, sieht ihn strahlen wie ein Kind.

## Was die Gruppe über ihn weiß
- `, "Magellas ist der natürliche Abnehmer für Funde aus Uldaman. Bringt die Gruppe ihm die Platinscheiben, erfährt sie nach und nach von der Herkunft der Zwerge und von Hinweisen auf Uldum in Tanaris.\n\nGut als ständiger Auftraggeber in Eisenschmiede."),
  sources: [{ title: "Warcraft Wiki: Muninn Magellas", url: "https://warcraft.wiki.gg/wiki/Muninn_Magellas", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, bewusst knapp (Spoilerschutz), Stand WoW Classic" }],
  note: "Neuer NPC aus dem Umfeld der Forscherliga. Bewusst knapp gehalten, damit nichts verraten wird; Geheimnisse stehen nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-npc-prospektor-sturmlanze", "npc", "Prospektor Sturmlanze", "", `## Auf einen Blick
- **Rolle:** Prospektor und Entzifferer der Forscherliga
- **Volk:** Zwerg aus dem Klan der Sturmlanzen
- **Anzutreffen:** in der Bibliothek der Halle der Forscher, Eisenschmiede
- **Zugehörigkeit:** Forscherliga

## Was man über ihn weiß
Sturmlanze ist der Mann für alte Schriften, Runen und verschlüsselte Briefe. Er ist dabei schnell gereizt und lässt Besucher gern spüren, dass sie ihn bei etwas sehr Wichtigem stören. Wer ihm aber ein Rätsel auf den Tisch legt, hat seine volle Aufmerksamkeit. Er schickt Abenteurer oft mit Nachschub zu den Grabungen in Loch Modan und ins Ödland.

## Was die Gruppe über ihn weiß
- `, "Sturmlanze hat für Süderstade verschlüsselte Briefe eines Kults entschlüsselt. Er ist gut für Rätsel-Szenen und als Bindeglied zu Uldaman („verschollene Zwerge“, „verborgene Kammer“)."),
  sources: [{ title: "Warcraft Wiki: Prospector Stormpike", url: "https://warcraft.wiki.gg/wiki/Prospector_Stormpike", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, bewusst knapp (Spoilerschutz), Stand WoW Classic" }],
  note: "Neuer NPC aus dem Umfeld der Forscherliga. Bewusst knapp gehalten, damit nichts verraten wird; Geheimnisse stehen nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-npc-prospektor-eisenband", "npc", "Prospektor Eisenband", "", `## Auf einen Blick
- **Rolle:** Leiter der Grabungsstätte in Loch Modan
- **Volk:** Zwerg, voller Name Darteus Eisenband
- **Anzutreffen:** Eisenbands Grabungsstätte im Südosten von Loch Modan
- **Zugehörigkeit:** Forscherliga, Eisenschmiede

## Was man über ihn weiß
Eisenband ist ein stämmiger, ehrlicher Zwerg, der Ergebnisse sehen will und nicht viel von schönen Worten hält. Seine Grabung kommt gerade nur schleppend voran. Er sucht ständig Leute, die Sprengpulver liefern, Lieferungen schützen oder verschollene Mitarbeiter wiederfinden.

## Was die Gruppe über ihn weiß
- `, "In der Gegend machen Troggs die Grabung unsicher. Einer seiner Leute, Agmond, ist im Ödland verschwunden; die Suche nach ihm führt in Richtung Uldaman.\n\nGuter Einstieg für eine Gruppe auf niedriger Stufe."),
  sources: [{ title: "Warcraft Wiki: Prospector Ironband", url: "https://warcraft.wiki.gg/wiki/Prospector_Ironband", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, bewusst knapp (Spoilerschutz), Stand WoW Classic" }],
  note: "Neuer NPC aus dem Umfeld der Forscherliga. Bewusst knapp gehalten, damit nichts verraten wird; Geheimnisse stehen nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-npc-prospektor-ryedol", "npc", "Prospektor Ryedol", "", `## Auf einen Blick
- **Rolle:** Prospektor der Forscherliga im Ödland
- **Volk:** Zwerg
- **Anzutreffen:** auf einem Hügel südlich von Hammerzehs Grabungsstätte im Ödland
- **Zugehörigkeit:** Forscherliga

## Was man über ihn weiß
Ryedol hält im kargen Ödland die Stellung. Sein früherer Vorgesetzter Hammerzeh Grez wird vermisst, und mit ihm fehlen Werkzeuge und Aufzeichnungen der Grabung. Ryedol hofft, dass die Arbeit noch zu retten ist, und spricht mit jedem, der ihm helfen will, egal von welcher Fraktion.

## Was die Gruppe über ihn weiß
- `, "Die Grabung liegt in der Nähe von Uldaman. Hammerzehs Aufzeichnungen sind ein guter Weg, die Gruppe auf die Spur der Titanenanlage zu bringen.\n\nRyedol ist neutral gegenüber Horde und Allianz und eignet sich daher für gemischte Gruppen."),
  sources: [{ title: "Warcraft Wiki: Prospector Ryedol", url: "https://warcraft.wiki.gg/wiki/Prospector_Ryedol", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, bewusst knapp (Spoilerschutz), Stand WoW Classic" }],
  note: "Neuer NPC aus dem Umfeld der Forscherliga. Bewusst knapp gehalten, damit nichts verraten wird; Geheimnisse stehen nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

// ---------- Heimat der Horde (für Session 0) ----------

{ ...item("claude-lore-heimat-der-horde", "lore", "Heimat der Horde", "", `## Auf einen Blick
- **Wozu:** Übersicht für Session 0: Woher kommen die Völker der Horde, und wo sind sie zu Hause?
- **Hauptstadt der Horde:** Orgrimmar in Durotar
- **Kriegshäuptling:** Thrall

## Die Völker und ihre Heimat
| Volk | Heimat | Hauptort | Wer spricht für sie |
|---|---|---|---|
| Orcs | Durotar (ursprünglich die ferne Welt Draenor) | Orgrimmar | Thrall |
| Trolle (Dunkelspeer) | Echo-Inseln und Küste von Durotar | Dorf Sen'jin | Vol'jin |
| Tauren | Mulgore | Donnerfels | Cairne Bluthuf |
| Verlassene | Tirisfal und Silberwald | Unterstadt | Sylvanas Windläufer |
| Blutelfen | Immersangwald und Geisterlande | Silbermond | Lor'themar Theron |
| Goblins (Bilgewasser) | Kezan, heute die Verlorenen Inseln | Orgrimmar | Jastor Gallywix |
| Nachtgeborene | Suramar auf den Verheerten Inseln | Suramar | Thalyssra |
| Pandaren (Huojin) | die Wandernde Insel | Orgrimmar | Ji Feuerpfote |
| Vulpera | die Wüste Vol'dun auf Zandalar | Vulpera-Versteck | Kiro |
| Dracthyr (Dunkle Krallen) | die Verbotene Insel | Orgrimmar | Cindrethresh |

## Was alle verbindet
Die Horde ist kein Volk, sondern ein Bündnis von Außenseitern. Fast jedes ihrer Völker hat seine Heimat verloren, wurde verfolgt oder verachtet und hat in der Horde einen Platz gefunden. Darauf sind viele stolz, und genau das macht den Zusammenhalt manchmal schwierig: Nicht jedes Volk traut jedem anderen.

## Für die Charaktererschaffung
- Wo ist dein Charakter aufgewachsen, in der alten Heimat oder schon in Orgrimmar?
- Wie steht deine Familie zur Horde: aus Überzeugung, aus Dankbarkeit oder aus Not?
- Gibt es ein anderes Volk der Horde, dem dein Charakter misstraut?

## Was die Gruppe über die Heimat der Horde weiß
- `, "Diese Übersicht ist für Session 0 gedacht. Gib sie zusammen mit den Heimat-Einträgen der Völker frei, die am Tisch gespielt werden.\n\nChromies Zeitlinie: Blutelfen, Goblins, Nachtgeborene, Pandaren, Vulpera und Dracthyr sind kanonisch erst in späteren Epochen Teil der Horde; hier sind sie es schon. Die Spannungen zwischen den Völkern (Verlassene und Tauren, Blutelfen und Trolle, Goblins und alle) sind gutes Material für Rollenspiel in der Gruppe."),
  sources: [{ title: "Warcraft Wiki: Horde", url: "https://warcraft.wiki.gg/wiki/Horde", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, Stand WoW Classic (Chromies Zeitlinie)" }],
  note: "Übersicht für Session 0: alle spielbaren Völker der Horde mit Heimat, Hauptort und Anführer. Die Heimatgebiete, Hauptstädte und Anführer haben eigene Einträge und verknüpfen sich automatisch. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-ort-mulgore", "ort", "Mulgore", "", `## Auf einen Blick
- **Heimat der:** Tauren
- **Lage:** im Westen Kalimdors, südwestlich des Brachlands
- **Landschaft:** sanfte, grüne Grasebenen, umgeben von hohen Bergen, durchzogen von Wasserläufen
- **Hauptort:** Donnerfels

## Gebiete und Orte
- **Donnerfels:** die Hauptstadt der Tauren auf mehreren hohen Tafelbergen, verbunden durch Hängebrücken
- **Bluthufdorf:** das Dorf von Cairnes Stamm in der Mitte der Ebene, mit Händlern und Herden
- **Camp Narache:** Lager im Süden, wo junge Tauren ihre ersten Prüfungen ablegen
- **Rote Felsen:** heiliger Ort, an dem die Tauren ihrer Ahnen gedenken
- **Der Steingipfel und die Hügel:** Weideland der Kodos und Ebenenschreiter

## Geschichte
Die Tauren zogen lange als Nomaden durch Kalimdor und wurden von den Zentauren immer weiter gejagt. Erst mit der Hilfe von Thralls Orcs konnte Cairne Bluthuf die Stämme nach Mulgore führen und dort zum ersten Mal seit Generationen eine feste Heimat schaffen. Seitdem stehen die Tauren treu zur Horde.

Heute ist Mulgore friedlich, aber nicht sicher: Gnolle, Harpyien und Prospektoren der Forscherliga, die ohne Rücksicht nach Ruinen graben, machen den Tauren zu schaffen.

## Wichtige Personen
- Cairne Bluthuf (Großer Häuptling der Tauren)
- Hamuul Runentotem (Erzdruide in Donnerfels)

## Was die Gruppe über Mulgore weiß
- `, "Konfliktstoff: Die Grimmtotem unter Magatha sind ein Taurenstamm, der den Bund mit der Horde ablehnt und Cairne heimlich stürzen will. In Donnerfels sitzt Magatha auf der Anhöhe der Ältesten und gibt sich höflich.\n\nDie Bael'dun-Gruppe der Forscherliga hat bei ihren Grabungen beinahe einen ganzen Taurenstamm ausgelöscht."),
  sources: [{ title: "Warcraft Wiki: Mulgore", url: "https://warcraft.wiki.gg/wiki/Mulgore", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, Stand WoW Classic" }],
  note: "Heimatgebiet der Tauren für Session 0. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-ort-donnerfels", "ort", "Donnerfels", "", `## Auf einen Blick
- **Was:** Hauptstadt der Tauren
- **Lage:** im Norden von Mulgore, auf mehreren hohen Tafelbergen
- **Herrscher:** Cairne Bluthuf, Großer Häuptling
- **Erreichbar:** über einen Aufzug am Fuß der Felsen, zwischen den Bergen über Hängebrücken; ein Zeppelin verbindet die Stadt mit Orgrimmar

## Die Stadt
Donnerfels besteht aus Zelten, Langhäusern und Totems auf den flachen Gipfeln der Mesas. Wind und Weite bestimmen den Ort. Jede Anhöhe hat ihre eigene Aufgabe:
- **Die Hauptanhöhe:** Markt, Handwerker und Cairnes großes Zelt
- **Anhöhe der Geister:** Schamanen und Geistheiler
- **Anhöhe der Jäger:** Jäger und ihre Tiere
- **Anhöhe der Ältesten:** Druiden und Weise; darunter liegen die Teiche der Visionen in einer Höhle

## Wichtige Personen
- Cairne Bluthuf (Großer Häuptling)
- Hamuul Runentotem (Erzdruide)

## Was die Gruppe über Donnerfels weiß
- `, "Magatha Grimmtotem lebt ebenfalls auf der Anhöhe der Ältesten und intrigiert gegen Cairne.\n\nDie Teiche der Visionen sind ein guter Ort für Prophezeiungen oder Begegnungen mit Ahnengeistern."),
  sources: [{ title: "Warcraft Wiki: Thunder Bluff", url: "https://warcraft.wiki.gg/wiki/Thunder_Bluff", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, Stand WoW Classic" }],
  note: "Hauptstadt der Tauren für Session 0. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-ort-tirisfal", "ort", "Tirisfal", "", `## Auf einen Blick
- **Heimat der:** Verlassenen
- **Lage:** im Norden der Östlichen Königreiche, im alten Reich Lordaeron
- **Landschaft:** düstere Wälder, verlassene Bauernhöfe, Nebel und Friedhöfe
- **Hauptort:** Unterstadt

## Gebiete und Orte
- **Unterstadt:** unter den Ruinen der Hauptstadt Lordaeron
- **Todesend:** Gruft und Friedhof, wo viele Verlassene zum ersten Mal erwachen
- **Brill:** einst ein Bauerndorf, heute die wichtigste Siedlung der Verlassenen an der Oberfläche
- **Scharlachrotes Kloster:** im Nordosten, die Festung des Scharlachroten Kreuzzugs
- **Silberwald (Nachbargebiet):** dunkle Wälder im Süden, mit dem Grabmal und der Burg Schattenfang

## Geschichte
Tirisfal war einst das fruchtbare Herz Lordaerons. Dann kam die Seuche, und die Untoten des Lichkönigs überrannten das Land. Als der Lichkönig schwächer wurde, erlangte ein Teil der Untoten seinen freien Willen zurück. Unter der Bansheekönigin Sylvanas Windläufer nennen sie sich die Verlassenen und haben sich in ihrer alten Heimat eingerichtet.

Die Verlassenen kämpfen gegen die Geißel im Osten und gegen den Scharlachroten Kreuzzug, für den alle Untoten vernichtet gehören. Die Lebenden, auch die meisten Lebenden der Horde, begegnen ihnen mit Abscheu.

## Wichtige Personen
- Sylvanas Windläufer (Bansheekönigin)

## Was die Gruppe über Tirisfal weiß
- `, "Wo Thrall die Verlassenen in die Horde aufnahm, tat er es eher aus Pragmatismus; Cairne hatte sich dafür eingesetzt. Viele in der Horde trauen ihnen nicht.\n\nTiefe Geheimnisse sind in den Einträgen zu Unterstadt und Sylvanas."),
  sources: [{ title: "Warcraft Wiki: Tirisfal Glades", url: "https://warcraft.wiki.gg/wiki/Tirisfal_Glades", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, Stand WoW Classic" }],
  note: "Heimatgebiet der Verlassenen für Session 0. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-ort-unterstadt", "ort", "Unterstadt", "", `## Auf einen Blick
- **Was:** Hauptstadt der Verlassenen
- **Lage:** in Tirisfal, unter den Ruinen der Hauptstadt Lordaeron
- **Herrscherin:** Sylvanas Windläufer, Bansheekönigin
- **Erreichbar:** durch den zerstörten Thronsaal von Lordaeron und Aufzüge in die Tiefe; ein Zeppelin verbindet Tirisfal mit Orgrimmar

## Die Stadt
Unterstadt war früher das Kanal- und Gruftsystem unter der Stadt Lordaeron. Heute ist es ein ringförmiges Labyrinth aus Gängen, Hallen und grün schimmernden Kanälen. Oben stehen nur noch die Ruinen von Palast und Mauern.
- **Der Handelsviertel-Ring:** Händler, Gasthaus und Fluggreife (Fledermäuse)
- **Das Apothekerviertel:** Labore der Königlichen Apothekervereinigung
- **Die Königsviertel:** Sylvanas' Thronsaal in der Tiefe
- **Magierviertel und Diebesviertel:** für Magier, Hexenmeister und Schurken

## Wichtige Personen
- Sylvanas Windläufer (Bansheekönigin)

## Was die Gruppe über Unterstadt weiß
- `, "Geheimnis, nur für dich: Die Königliche Apothekervereinigung arbeitet im Verborgenen an einer neuen Seuche, die angeblich gegen die Geißel gedacht ist, aber auch gegen die Lebenden eingesetzt werden könnte. Weder Thrall noch Cairne wissen davon.\n\nFür Spielende anderer Völker ist Unterstadt ein unheimlicher Ort. Gut für eine Szene, in der sie spüren, wie fremd die Verlassenen sind."),
  sources: [{ title: "Warcraft Wiki: Undercity", url: "https://warcraft.wiki.gg/wiki/Undercity", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, Stand WoW Classic" }],
  note: "Hauptstadt der Verlassenen für Session 0. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-ort-immersangwald", "ort", "Immersangwald", "", `## Auf einen Blick
- **Heimat der:** Blutelfen
- **Lage:** im äußersten Norden der Östlichen Königreiche, im Elfenreich Quel'Thalas
- **Landschaft:** ewiger Herbst, goldene Wälder, weiße Türme, schwebende Runensteine
- **Hauptort:** Silbermond

## Gebiete und Orte
- **Silbermond:** die Hauptstadt, zur Hälfte wiederaufgebaut, zur Hälfte noch Ruine
- **Sonnenstrandinsel:** Insel im Norden, auf der junge Blutelfen ausgebildet werden
- **Die Runensteine:** magische Steine, die zusammen eine Schutzbarriere um das Land bilden
- **Die Geisterlande (Nachbargebiet):** im Süden; eine Schneise der Verwüstung, die die Geißel geschlagen hat, mit dem Außenposten Tristessa

## Geschichte
Quel'Thalas war Jahrtausende lang das stolze Reich der Hochelfen, gespeist vom Sonnenbrunnen, einer Quelle gewaltiger Magie. Im Dritten Krieg zog Prinz Arthas mit der Geißel durch das Land, zerstörte die Verteidigung, tötete den König und missbrauchte den Sonnenbrunnen. Neun von zehn Elfen starben.

Die Überlebenden nennen sich zu Ehren ihrer Toten Blutelfen. Ohne den Sonnenbrunnen leiden sie an einer quälenden Gier nach Magie. Von der Allianz fühlten sie sich im Stich gelassen, deshalb haben sie sich der Horde zugewandt.

## Wichtige Personen
- Lor'themar Theron (Regent von Quel'Thalas)

## Was die Gruppe über den Immersangwald weiß
- `, "Zwischen Blutelfen und den Amani-Trollen von Zul'Aman herrscht alter Hass. In der Horde reibt sich das auch mit den Dunkelspeertrollen.\n\nIn den Geisterlanden lauern noch Geißel-Truppen. Den eigentlichen König, Prinz Kael'thas, hat seit Langem niemand gesehen; Gerüchte sagen, er sei in eine andere Welt gegangen (siehe Lor'themar)."),
  sources: [{ title: "Warcraft Wiki: Eversong Woods", url: "https://warcraft.wiki.gg/wiki/Eversong_Woods", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, für Chromies Zeitlinie angepasst" }],
  note: "Heimatgebiet der Blutelfen für Session 0. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-ort-silbermond", "ort", "Silbermond", "", `## Auf einen Blick
- **Was:** Hauptstadt der Blutelfen
- **Lage:** im Norden des Immersangwalds
- **Herrscher:** Lor'themar Theron als Regent
- **Erreichbar:** über einen Teleporter (Orbis) nach Unterstadt und von dort per Zeppelin nach Orgrimmar

## Die Stadt
Silbermond ist eine Stadt aus Gold, Rot und weißem Stein, voller schwebender Besen, die von selbst fegen, und Händler, die mit Magie handeln. Die östliche Hälfte ist prächtig wiederaufgebaut, die westliche liegt noch in Trümmern und ist durch eine Mauer abgetrennt.
- **Der Basar und der Mördergang:** Märkte, Handwerker und zwielichtige Gassen
- **Der Sonnenzornturm:** Sitz des Regenten und der Ratsversammlung
- **Der Hof der Sonne:** Zentrum der Stadt, Gasthaus und Magier

## Wichtige Personen
- Lor'themar Theron (Regent)

## Was die Gruppe über Silbermond weiß
- `, "Die Blutritter der Stadt beziehen ihre Lichtmagie auf fragwürdige Weise (kanonisch aus einem gefangenen Naaru). Das ist ein starkes, aber spätes Geheimnis.\n\nPraktisch: Die Stadt ist voller Magie-Junkies, Bettler am Rand und arroganter Adliger. Gute Kulisse für Intrigen."),
  sources: [{ title: "Warcraft Wiki: Silvermoon City", url: "https://warcraft.wiki.gg/wiki/Silvermoon_City", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, für Chromies Zeitlinie angepasst" }],
  note: "Hauptstadt der Blutelfen für Session 0. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-ort-echo-inseln", "ort", "Echo-Inseln", "", `## Auf einen Blick
- **Heimat der:** Dunkelspeertrolle
- **Lage:** kleine Inselgruppe vor der Ostküste von Durotar
- **Landschaft:** Palmen, Strände, Dschungelhütten und alte Ritualplätze
- **Hauptort:** Dorf Sen'jin an der Küste gegenüber

## Gebiete und Orte
- **Die Echo-Inseln:** die eigentliche Heimat des Stammes, mit Ritualplätzen und Lagern
- **Dorf Sen'jin:** Trollsiedlung an der Küste von Durotar, benannt nach Vol'jins Vater
- **Das Tal der Prüfungen (Durotar):** wo junge Trolle und Orcs zusammen ausgebildet werden
- **Schlingendorntal (frühere Heimat):** der Dschungel im Süden der Östlichen Königreiche, aus dem der Stamm einst floh

## Geschichte
Die Dunkelspeertrolle wurden aus ihrer alten Heimat vertrieben und hausten auf Inseln im Südmeer, bedrängt von Murlocs und der Seehexe. Thrall und seine Orcs strandeten dort und retteten den Stamm. Häuptling Sen'jin starb dabei, sein Sohn Vol'jin schwor der Horde ewige Treue. Mit Thrall kamen die Trolle nach Kalimdor und ließen sich auf den Echo-Inseln nieder.

## Wichtige Personen
- Vol'jin (Häuptling der Dunkelspeertrolle)

## Was die Gruppe über die Echo-Inseln weiß
- `, "Aktuelle Lage in Classic: Der Hexendoktor Zalazane hat die Echo-Inseln mit Voodoo unter seine Kontrolle gebracht und viele Trolle verhext. Vol'jin musste mit seinen Getreuen ins Dorf Sen'jin ausweichen. Das ist ein perfekter Aufhänger für trollische Charaktere: Die Heimat zurückerobern."),
  sources: [{ title: "Warcraft Wiki: Echo Isles", url: "https://warcraft.wiki.gg/wiki/Echo_Isles", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, Stand WoW Classic" }],
  note: "Heimatgebiet der Dunkelspeertrolle für Session 0. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-ort-kezan", "ort", "Kezan", "", `## Auf einen Blick
- **Heimat der:** Goblins
- **Lage:** Vulkaninsel in der Südsee, zwischen den Kontinenten
- **Landschaft:** Dschungel, Minen, Fabriken, Villen und Hafenanlagen rund um einen Vulkan
- **Heute:** zerstört; die Bilgewasser-Goblins leben auf den Verlorenen Inseln und in Orgrimmar

## Gebiete und Orte
- **Undermine:** die unterirdische Hauptstadt der Goblins, tief im Inneren von Kezan, Sitz der großen Handelskartelle
- **Der Vulkan Kajaro:** schlummerte lange unter der Insel, bis er ausbrach
- **Die Verlorenen Inseln:** eine Inselgruppe, auf der die geflohenen Goblins nach einem Schiffbruch strandeten
- **Bilgewasser-Hafen:** neue Siedlung der Bilgewasser-Goblins in Azshara, nördlich von Orgrimmar

## Geschichte
Goblins sind die Händler Azeroths. Auf Kezan regieren Handelsprinzen und Kartelle, und alles hat seinen Preis. Das Bilgewasserkartell unter Handelsprinz Gallywix war eines der mächtigsten. Als der Vulkan ausbrach, mussten die Goblins fliehen. Auf der Flucht strandeten sie auf den Verlorenen Inseln, wurden in Kämpfe verwickelt und von der Horde gerettet. Seitdem gehören die Bilgewasser-Goblins zur Horde, während andere Kartelle wie das Dampfdruckkartell neutral bleiben.

## Wichtige Personen
- Jastor Gallywix (Handelsprinz des Bilgewasserkartells)

## Was die Gruppe über Kezan weiß
- `, "Kanonisch wird Kezan erst beim Kataklysmus durch den Drachen Todesschwinge zerstört. In Chromies Zeitlinie ist der Ausbruch schon geschehen; was ihn auslöste, kannst du offen lassen.\n\nViele Goblins arbeiten bei Gallywix in Schuldknechtschaft. Ein Goblin-Charakter könnte ihm noch Geld schulden."),
  sources: [{ title: "Warcraft Wiki: Kezan", url: "https://warcraft.wiki.gg/wiki/Kezan", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, für Chromies Zeitlinie angepasst" }],
  note: "Heimatgebiet der Goblins für Session 0. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-ort-suramar", "ort", "Suramar", "", `## Auf einen Blick
- **Heimat der:** Nachtgeborenen
- **Lage:** auf den Verheerten Inseln, einer abgelegenen Inselgruppe weit im Meer
- **Landschaft:** eine Elfenstadt aus Mondstein und violettem Licht, umgeben von Wäldern, Ruinen und Küste
- **Besonderheit:** stand zehntausend Jahre unter einer magischen Schutzkuppel

## Gebiete und Orte
- **Die Stadt Suramar:** prächtige Plätze, Gärten und Paläste, voller Magie
- **Der Nachtbrunnen:** eine magische Quelle im Herzen der Stadt, von der die Nachtgeborenen leben
- **Shal'Aran:** ein verborgenes Versteck in alten Ruinen, Zuflucht der Widerstandskämpfer
- **Die Nachtfestung:** Palast der früheren Herrscherin

## Geschichte
Als vor zehntausend Jahren der Brunnen der Ewigkeit zerbrach, schützten die Elfen von Suramar ihre Stadt mit einer Kuppel. Darunter lebten sie in Luxus und Abgeschiedenheit, abhängig von der Magie des Nachtbrunnens. Wer zu lange ohne diese Magie bleibt, verkümmert zu einem Verdorrten.

Vor Kurzem fiel die Kuppel. Ein Aufstand unter Erzmagierin Thalyssra stürzte die alte Herrscherin, und mit Hilfe der Horde gewannen die Nachtgeborenen ihre Freiheit. Seitdem sind sie Teil der Horde.

## Wichtige Personen
- Thalyssra (Erste Arkanistin, Anführerin der Nachtgeborenen)

## Was die Gruppe über Suramar weiß
- `, "Kanonisch: Großmagistrix Elisande hatte sich mit der Brennenden Legion verbündet; der Aufstand fiel in die Zeit der Legion-Invasion. In Chromies Zeitlinie kannst du die Legion als Grund weglassen oder als dunkle Fußnote behandeln.\n\nDie Nachtelfen sehen die Nachtgeborenen als abtrünnige Verwandte. Für eine Nachtgeborenen-Figur heißt das: Die Elfen der Allianz begegnen ihr mit Misstrauen."),
  sources: [{ title: "Warcraft Wiki: Suramar", url: "https://warcraft.wiki.gg/wiki/Suramar", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, für Chromies Zeitlinie angepasst" }],
  note: "Heimat der Nachtgeborenen für Session 0. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-ort-wandernde-insel", "ort", "Die Wandernde Insel", "", `## Auf einen Blick
- **Heimat der:** Pandaren der Horde (und der Allianz)
- **Was:** eine Insel auf dem Rücken einer riesigen, uralten Schildkröte namens Shen-zin Su
- **Lage:** treibt langsam über die Meere Azeroths
- **Landschaft:** Bambuswälder, Teiche, Tempel, Klöster und Reisfelder

## Gebiete und Orte
- **Die Klöster und Tempel:** Lehrstätten, in denen die Elemente geehrt werden
- **Das Dorf der Bauern und Fischer:** schlichte Hütten, Felder und Brauereien
- **Der Panzer selbst:** Höhlen und Wege, die tief in die lebendige Schildkröte führen

## Geschichte
Vor langer Zeit verließ der Pandaren-Wanderer Liu Lang die Heimat Pandaria auf dem Rücken einer jungen Schildkröte, um die Welt zu sehen. Die Schildkröte wuchs, und mit ihr wuchs ein ganzes Dorf auf ihrem Rücken. Generationen von Pandaren lebten seither abgeschieden auf der Insel.

Als die Schildkröte schwer verletzt wurde, kamen die Pandaren in Kontakt mit Horde und Allianz. Dabei trennten sich ihre Wege: Die Huojin, die an Tat und Leidenschaft glauben, folgten Ji Feuerpfote zur Horde. Die Tushui, die an Pflicht und Besonnenheit glauben, gingen zur Allianz.

## Wichtige Personen
- Ji Feuerpfote (Anführer der Huojin-Pandaren)

## Was die Gruppe über die Wandernde Insel weiß
- `, "Das eigentliche Pandaria liegt in Chromies Zeitlinie noch weitgehend im Nebel verborgen. Pandaren-Charaktere kennen ihre Urheimat nur aus Erzählungen. Das ist ein schöner Langzeit-Aufhänger.\n\nHuojin und Tushui sind nicht verfeindet; viele haben Freunde oder Familie auf der anderen Seite."),
  sources: [{ title: "Warcraft Wiki: Wandering Isle", url: "https://warcraft.wiki.gg/wiki/Wandering_Isle", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, für Chromies Zeitlinie angepasst" }],
  note: "Heimat der Pandaren für Session 0. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-ort-voldun", "ort", "Vol'dun", "", `## Auf einen Blick
- **Heimat der:** Vulpera
- **Lage:** Wüste im Westen des fernen Kontinents Zandalar, Heimat der Zandalari-Trolle
- **Landschaft:** endlose Dünen, Felsschluchten, Oasen und versandete Tempel
- **Hauptort:** das Vulpera-Versteck

## Gebiete und Orte
- **Das Vulpera-Versteck:** eine verborgene Siedlung, Treffpunkt der Karawanen
- **Der Tempel der Sethraliss:** ein riesiger alter Schlangentempel im Sand
- **Die Karawanenwege:** Routen zwischen Oasen, gefährlich, aber lebenswichtig

## Geschichte
Die Vulpera sind ein kleines Fuchsvolk, das in Karawanen durch die Wüste zieht und aus allem, was es findet, etwas Nützliches baut. Lange wurden sie von den Sethrak gejagt und versklavt, einem Volk von Schlangenmenschen. Mit Hilfe von Abenteurern der Horde wehrten sich die Vulpera und baten schließlich Baine Bluthuf, den Sohn Cairnes, um Aufnahme in die Horde. Seitdem ziehen ihre Karawanen auch durch Kalimdor.

## Wichtige Personen
- Kiro (Karawanenführer und Sprecher der Vulpera)

## Was die Gruppe über Vol'dun weiß
- `, "Zandalar ist in Chromies Zeitlinie für die meisten noch ein ferner, sagenhafter Ort. Vulpera-Charaktere sind darum oft die Ersten, die anderen davon erzählen.\n\nDass Baine statt Cairne die Vulpera aufnahm, ist kanonisch; in deiner Zeit kannst du Cairne nehmen oder Baine als Gesandten seines Vaters."),
  sources: [{ title: "Warcraft Wiki: Vulpera", url: "https://warcraft.wiki.gg/wiki/Vulpera", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, für Chromies Zeitlinie angepasst" }],
  note: "Heimat der Vulpera für Session 0. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-ort-verbotene-insel", "ort", "Die Verbotene Insel", "", `## Auf einen Blick
- **Heimat der:** Dracthyr
- **Lage:** abgelegene Insel bei den Dracheninseln, weit im Norden des Meeres
- **Landschaft:** Klippen, Vulkangestein, alte Drachenbauten und versiegelte Hallen
- **Besonderheit:** Hier schliefen die Dracthyr über zehntausend Jahre in magischen Brutkammern

## Gebiete und Orte
- **Die Brutstätten:** riesige Hallen, in denen die Dracthyr nach Einheiten, den Weyrn, geordnet schliefen
- **Die Ruinen:** Spuren der Drachen, die die Dracthyr einst erschufen und bewachten

## Geschichte
Die Dracthyr sind Drachenwesen, die in einer kleineren, menschenähnlichen Gestalt auftreten können. Ein großer Drache erschuf sie in uralter Zeit als Soldaten. Weil sie ihm zu mächtig wurden, ließen die anderen Drachen sie versiegeln und in Schlaf versetzen. Erst vor Kurzem sind sie erwacht, in einer Welt, die sie nicht mehr kennen.

Nach dem Erwachen teilten sich ihre Weyrn. Die Dunklen Krallen unter Schuppenkommandantin Cindrethresh schlossen sich der Horde an, die Obsidianwächter der Allianz. Andere blieben für sich.

## Wichtige Personen
- Cindrethresh (Schuppenkommandantin der Dunklen Krallen)

## Was die Gruppe über die Verbotene Insel weiß
- `, "Großes Geheimnis, nur für dich: Ihr Schöpfer war Neltharion, der Erdwächter, den die Welt als Todesschwinge kennt und der im Zweiten Krieg die Orcs und Menschen gleichermaßen verriet. Die Dracthyr sprechen von ihm als ihrem Vater. Wenn das herauskommt, ist das in der Horde und erst recht bei den Orcs ein Skandal.\n\nKanonisch erwachen die Dracthyr erst zur Zeit von Dragonflight. In Chromies Zeitlinie sind sie schon wach."),
  sources: [{ title: "Warcraft Wiki: Dracthyr", url: "https://warcraft.wiki.gg/wiki/Dracthyr", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, für Chromies Zeitlinie angepasst" }],
  note: "Heimat der Dracthyr für Session 0. Wird beim Übernehmen erst nur für dich sichtbar." },

// Anführer der Horde-Völker

{ ...item("claude-npc-sylvanas-windlaeufer", "npc", "Sylvanas Windläufer", "", `## Auf einen Blick
- **Rolle:** Bansheekönigin, Herrscherin der Verlassenen
- **Volk:** Untote, einst Hochelfe
- **Anzutreffen:** im Königsviertel von Unterstadt
- **Zugehörigkeit:** Verlassene, Horde

## Was man über sie weiß
Sylvanas war einst Waldläufer-Generalin von Quel'Thalas. Sie verteidigte ihr Land gegen Arthas und die Geißel, unterlag und wurde vom Lichkönig zur Banshee gemacht, einem Geist in seinem Dienst. Als seine Macht nachließ, befreite sie sich, sammelte andere Untote mit freiem Willen um sich und nahm Unterstadt ein. Seitdem führt sie die Verlassenen.

Sylvanas ist kühl, klug und unerbittlich. Ihr Ziel ist Rache am Lichkönig. Für die Horde ist sie eine nützliche, aber unbequeme Verbündete.

## Was die Gruppe über sie weiß
- `, "Geheimnis, nur für dich: Sylvanas lässt hinter Thralls Rücken an einer neuen Seuche forschen. Sie hält wenig von der Horde, solange sie ihr nicht nützt. Später wird sie selbst Kriegshäuptling und verrät die Horde; das liegt weit nach deiner Zeit.\n\nIhre Schwestern: Alleria (verschollen in einer anderen Welt) und Vereesa (in Dalaran)."),
  sources: [{ title: "Warcraft Wiki: Sylvanas Windrunner", url: "https://warcraft.wiki.gg/wiki/Sylvanas_Windrunner", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, bewusst knapp (Spoilerschutz), Stand WoW Classic" }],
  note: "Anführerin der Verlassenen für Session 0. Bewusst knapp, Geheimnisse nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-npc-lorthemar-theron", "npc", "Lor'themar Theron", "", `## Auf einen Blick
- **Rolle:** Regent von Quel'Thalas, führt die Blutelfen
- **Volk:** Blutelf
- **Anzutreffen:** im Sonnenzornturm in Silbermond
- **Zugehörigkeit:** Blutelfen, Horde

## Was man über ihn weiß
Lor'themar war einer der ranghöchsten Waldläufer von Quel'Thalas und kämpfte im Dritten Krieg gegen die Geißel. Er überlebte, als fast alle fielen. Weil der rechtmäßige König, Prinz Kael'thas, fern ist, regiert Lor'themar in seinem Namen. Er ist pflichtbewusst, nüchtern und trägt schwer an der Verantwortung für ein traumatisiertes Volk.

## Was die Gruppe über ihn weiß
- `, "Geheimnis, nur für dich: Kael'thas ist in die Scherbenwelt gegangen und hat sich dort mit Illidan verbündet; später verfällt er der Brennenden Legion. Lor'themar ahnt, dass etwas nicht stimmt, spricht aber nicht darüber.\n\nGuter Gesprächspartner für einen Blutelfen-Charakter, der Fragen über die Zukunft seines Volkes stellt."),
  sources: [{ title: "Warcraft Wiki: Lor'themar Theron", url: "https://warcraft.wiki.gg/wiki/Lor%27themar_Theron", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, bewusst knapp (Spoilerschutz), für Chromies Zeitlinie angepasst" }],
  note: "Anführer der Blutelfen für Session 0. Bewusst knapp, Geheimnisse nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-npc-jastor-gallywix", "npc", "Jastor Gallywix", "", `## Auf einen Blick
- **Rolle:** Handelsprinz des Bilgewasserkartells, führt die Goblins der Horde
- **Volk:** Goblin
- **Anzutreffen:** in Orgrimmar oder Bilgewasser-Hafen, selten ohne Leibwächter
- **Zugehörigkeit:** Bilgewasserkartell, Horde

## Was man über ihn weiß
Gallywix ist reich, laut, gerissen und vollkommen schamlos. Er hat sich zum Handelsprinzen hochgearbeitet, indem er Konkurrenten überlistet und Schuldner ausgepresst hat. Als Kezan unterging, rettete er vor allem sich selbst und sein Geld. Dass die Bilgewasser-Goblins heute zur Horde gehören, verdanken sie trotzdem auch ihm. Thrall traut ihm nicht weiter, als er ihn werfen kann.

## Was die Gruppe über ihn weiß
- `, "Gallywix verkaufte auf der Flucht von Kezan viele seiner eigenen Leute als Arbeitskräfte. Wer ihm Geld schuldet, steht in seinen Büchern; eine schöne Hintergrundschuld für einen Goblin-Charakter.\n\nAuftraggeber für zwielichtige, gut bezahlte Aufträge."),
  sources: [{ title: "Warcraft Wiki: Jastor Gallywix", url: "https://warcraft.wiki.gg/wiki/Jastor_Gallywix", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, bewusst knapp (Spoilerschutz), für Chromies Zeitlinie angepasst" }],
  note: "Anführer der Goblins für Session 0. Bewusst knapp, Geheimnisse nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-npc-thalyssra", "npc", "Thalyssra", "", `## Auf einen Blick
- **Rolle:** Erste Arkanistin, Anführerin der Nachtgeborenen
- **Volk:** Nachtgeborene
- **Anzutreffen:** in Suramar, gelegentlich als Gesandte in Orgrimmar
- **Zugehörigkeit:** Nachtgeborene, Horde

## Was man über sie weiß
Thalyssra war eine hohe Magierin am Hof von Suramar. Als sie sich gegen die Herrscherin stellte, wurde sie verstoßen und ohne die Magie des Nachtbrunnens ausgesetzt, was sie fast zugrunde richtete. Im Verborgenen baute sie einen Widerstand auf und führte ihn zum Sieg. Sie ist entschlossen, klug und weiß, wie schnell Macht ein Volk verderben kann.

## Was die Gruppe über sie weiß
- `, "Kanonisch half ihr die Horde (und die Allianz) beim Sturz von Großmagistrix Elisande, die sich mit der Brennenden Legion verbündet hatte.\n\nSie fühlt sich der Horde verpflichtet, wägt aber genau ab, was ihr Volk für sie riskiert."),
  sources: [{ title: "Warcraft Wiki: First Arcanist Thalyssra", url: "https://warcraft.wiki.gg/wiki/First_Arcanist_Thalyssra", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, bewusst knapp (Spoilerschutz), für Chromies Zeitlinie angepasst" }],
  note: "Anführerin der Nachtgeborenen für Session 0. Bewusst knapp, Geheimnisse nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-npc-ji-feuerpfote", "npc", "Ji Feuerpfote", "", `## Auf einen Blick
- **Rolle:** Anführer der Huojin-Pandaren in der Horde
- **Volk:** Pandaren
- **Anzutreffen:** in Orgrimmar
- **Zugehörigkeit:** Huojin, Horde

## Was man über ihn weiß
Ji ist ein Mönch und Kämpfer der Wandernden Insel. Er glaubt, dass richtiges Handeln wichtiger ist als langes Abwägen, und folgt seinem Herzen. Als die Pandaren vor der Wahl standen, wem sie sich anschließen, führte er die Huojin zur Horde, weil ihn ihre Entschlossenheit beeindruckte. Er ist herzlich, schlagfertig und mit seinem Gegenpart bei den Tushui, Aysa Wolkensänger, freundschaftlich verbunden, auch wenn sie ständig streiten.

## Was die Gruppe über ihn weiß
- `, "Ji ist ein idealer Mentor für Pandaren- oder Mönchscharaktere und kann die Gruppe in Orgrimmar mit kleinen Aufträgen versorgen.\n\nAysa Wolkensänger führt die Tushui in der Allianz; eine Begegnung der beiden kann eine schöne Szene über die Fraktionsgrenze hinweg sein."),
  sources: [{ title: "Warcraft Wiki: Ji Firepaw", url: "https://warcraft.wiki.gg/wiki/Ji_Firepaw", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, bewusst knapp (Spoilerschutz), für Chromies Zeitlinie angepasst" }],
  note: "Anführer der Pandaren der Horde für Session 0. Bewusst knapp, Geheimnisse nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-npc-kiro", "npc", "Kiro", "", `## Auf einen Blick
- **Rolle:** Karawanenführer, Sprecher der Vulpera in der Horde
- **Volk:** Vulpera
- **Anzutreffen:** im Vulpera-Versteck in Vol'dun oder bei den Karawanen in Orgrimmar
- **Zugehörigkeit:** Vulpera, Horde

## Was man über ihn weiß
Kiro führt seit Langem eine der Vulpera-Karawanen durch die Wüste. Er ist besonnen, fürsorglich und kennt sich mit Heilkunde und Gegengiften aus. Er war es, der vor die Anführer der Horde trat und um Aufnahme seines Volkes bat. Seither vertritt er die Vulpera im Rat der Horde.

## Was die Gruppe über ihn weiß
- `, "Kiro nutzt Totems und könnte ein Schamane sein. An seiner Seite kämpft oft die mutige Nisha, eine Vulpera-Kriegerin, die gut als Kontakt für jüngere Vulpera-Charaktere taugt."),
  sources: [{ title: "Warcraft Wiki: Kiro", url: "https://warcraft.wiki.gg/wiki/Kiro", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, bewusst knapp (Spoilerschutz), für Chromies Zeitlinie angepasst" }],
  note: "Anführer der Vulpera für Session 0. Bewusst knapp, Geheimnisse nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-npc-cindrethresh", "npc", "Cindrethresh", "", `## Auf einen Blick
- **Rolle:** Schuppenkommandantin der Dunklen Krallen, führt die Dracthyr der Horde
- **Volk:** Dracthyr, Ruferin
- **Anzutreffen:** bei den Dunklen Krallen in Orgrimmar
- **Zugehörigkeit:** Dunkle Krallen, Horde

## Was man über sie weiß
Cindrethresh ist eine Kriegerin aus einer anderen Zeit. Ihre Einheit, die Dunklen Krallen, war für gezielte Schläge, Spähen und Einsätze hinter feindlichen Linien geschaffen. Nach dem Erwachen führte sie ihre Leute nach Orgrimmar, um die Völker der Welt vor einer neuen Gefahr zu warnen, und blieb bei der Horde. Sie ist selbstbewusst, direkt und gewöhnt sich nur langsam an eine Welt, die viel voller ist, als sie erwartet hatte.

## Was die Gruppe über sie weiß
- `, "Kanonisch warnten die Dracthyr vor der Ur-Protodrachin Raszageth und den Primalisten. Begleitet wurden die Dunklen Krallen von Ebyssian, einem schwarzen Drachen.\n\nWie sie über ihren Schöpfer denkt, ist ein heikles Thema (siehe „Die Verbotene Insel“)."),
  sources: [{ title: "Warcraft Wiki: Scalecommander Cindrethresh", url: "https://warcraft.wiki.gg/wiki/Scalecommander_Cindrethresh", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, bewusst knapp (Spoilerschutz), für Chromies Zeitlinie angepasst" }],
  note: "Anführerin der Dracthyr der Horde für Session 0. Bewusst knapp, Geheimnisse nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

// ---------- Archäologische Akademie ----------

{ ...item("claude-fraktion-archaeologische-akademie", "fraktion", "Archäologische Akademie", "", `## Auf einen Blick
- **Was:** eine Gemeinschaft von Archäologen der Horde, das Gegenstück zur zwergischen Forscherliga
- **Gegründet:** in Silbermond, von einem Gremium, dessen Mitglieder kaum jemand kennt
- **Anführer:** der Oberste Prüfer Tae'thelan Blutwächter
- **Mitglieder:** vor allem Blutelfen, aber jedes Volk der Horde ist willkommen
- **Anlaufstelle:** Bellok Leuchtklinge in der Feste Grommash in Orgrimmar
- **Haltung:** Horde, erbitterte Rivalin der Forscherliga

## Wer sie sind
Die Akademie entstand als Antwort auf die Forscherliga. Seit die Zwerge überall auf der Welt nach Ruinen graben, wollte man in Silbermond nicht länger zusehen, wie die wertvollsten Funde in Eisenschmiede landen. Die Akademie bildet deshalb Mitglieder der Horde im Ausgraben aus und schickt sie los, um wichtige Artefakte zu bergen, bevor die Liga sie findet.

Beide Seiten liefern sich seitdem ein Wettrennen um Relikte und Wissen. Man belauert sich auf Grabungsstätten, kauft sich gegenseitig Informanten ab und gibt keine Entdeckung freiwillig preis.

## Was sie von der Liga unterscheidet
Für die Akademie ist Geschichte kein Selbstzweck. Ein Artefakt in einer Vitrine ist in ihren Augen verschwendet. Sie will verstehen, was ein Fund kann, und ihn dann auch benutzen. Darum geht es ihr letztlich um Macht, nicht um Museen. Die Zwerge halten sie für naive Sammler.

## Für Abenteurer
Wer graben, kämpfen und schweigen kann, findet bei der Akademie Arbeit:
- Ausgrabungen schützen und Fundstücke sicher nach Orgrimmar oder Silbermond bringen
- der Forscherliga zuvorkommen, wenn sie einer Spur folgt
- verschollene Expeditionen suchen
- Artefakte untersuchen, die niemand anfassen will

## Wichtige Personen
- Tae'thelan Blutwächter (Oberster Prüfer, Anführer)
- Tae'shara Blutwächter (Prüferin, seine Tochter)
- Bellok Leuchtklinge (Archäologielehrer in Orgrimmar)
- Jes'ca Finstersonne (Reliquarin)
- Prüfer Rowe (Feldforscher)
- Nerin Solvis (Geldgeber)

## Was die Gruppe über die Akademie weiß
- `, "Kanonisch tritt die Akademie (englisch „Reliquary“) erst mit Cataclysm auf. In Chromies Zeitlinie gibt es sie schon, als gerade erst gegründete Organisation, die händeringend Leute sucht. Für eine Horde-Gruppe ist sie ein idealer Auftraggeber und ein natürlicher Gegenspieler zur Forscherliga.\n\nHintergrund, nur für dich: Laut englischem Warcraft Wiki wollte Tae'thelan mit der Akademie ursprünglich einen Weg finden, die Blutelfen von ihrer Sucht nach Magie zu befreien. Deshalb sucht sie gezielt nach mächtigen Artefakten. Das ist ein guter verborgener Antrieb, der über bloße Machtgier hinausgeht.\n\nAufhänger: Wettlauf mit Prospektor Ryedol (Forscherliga) um Hammerzehs Aufzeichnungen im Ödland; Uldaman als gemeinsames Ziel beider Seiten; Tauren in der Gruppe könnten es der Akademie übel nehmen, wenn sie genauso rücksichtslos gräbt wie die Bael'dun-Zwerge der Liga."),
  sources: [
    { title: "Forscherliga-Wiki (Nachtliga): Die Archäologische Akademie", url: "https://nachtliga.fandom.com/wiki/Die_Arch%C3%A4ologische_Akademie", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, für Chromies Zeitlinie angepasst" },
    { title: "Warcraft Wiki: Reliquary", url: "https://warcraft.wiki.gg/wiki/Reliquary", license: "CC BY-SA", note: "Hintergrund zur Gründung (DM-Notiz)" }],
  note: "Fraktionseintrag zur Archäologischen Akademie, dem Horde-Gegenstück zur Forscherliga. Die Personen haben eigene Einträge und verknüpfen sich automatisch. Geheimnisse stehen nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-npc-taethelan-blutwaechter", "npc", "Tae'thelan Blutwächter", "", `## Auf einen Blick
- **Rolle:** Oberster Prüfer, Anführer der Archäologischen Akademie
- **Volk:** Blutelf
- **Anzutreffen:** meist im Feld, derzeit bei den Grabungen rund um Uldaman im Ödland
- **Zugehörigkeit:** Archäologische Akademie, Horde

## Was man über ihn weiß
Tae'thelan führt die Akademie nicht vom Schreibtisch in Silbermond aus, sondern dort, wo gegraben wird. Er ist gebildet, ehrgeizig und ein harter Verhandler. Für die Forscherliga hat er wenig mehr übrig als ein spöttisches Lächeln. Wer ihm nützlich ist, wird gut bezahlt. Wer ihn enttäuscht, bekommt keinen zweiten Auftrag.

Seine Tochter Tae'shara arbeitet ebenfalls für die Akademie.

## Was die Gruppe über ihn weiß
- `, "Verborgener Antrieb, nur für dich: Tae'thelan sucht vor allem nach Artefakten, die seinem Volk helfen könnten, die Gier nach Magie zu überwinden. Ob er damit Gutes will oder selbst schon zu weit geht, kannst du offen halten.\n\nIn Uldaman stehen sich Akademie und Forscherliga direkt gegenüber. Tae'thelan ist dort ein möglicher Auftraggeber für die Gruppe."),
  sources: [
    { title: "Forscherliga-Wiki (Nachtliga): Die Archäologische Akademie", url: "https://nachtliga.fandom.com/wiki/Die_Arch%C3%A4ologische_Akademie", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, Persönlichkeit frei ausgestaltet" },
    { title: "Warcraft Wiki: Reliquary", url: "https://warcraft.wiki.gg/wiki/Reliquary", license: "CC BY-SA", note: "Gründer und Ziel (DM-Notiz)" }],
  note: "Neuer NPC der Archäologischen Akademie. Persönlichkeit frei ausgestaltet, weil die Quellen wenig über ihn sagen. Geheimnisse nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-npc-taeshara-blutwaechter", "npc", "Tae'shara Blutwächter", "", `## Auf einen Blick
- **Rolle:** Prüferin der Archäologischen Akademie
- **Volk:** Blutelfe, Tochter von Tae'thelan Blutwächter
- **Anzutreffen:** wechselnd; sie reist zu den entlegensten Fundstellen
- **Zugehörigkeit:** Archäologische Akademie, Horde

## Was man über sie weiß
Tae'shara steht im Schatten ihres Vaters und will beweisen, dass sie ihren Rang selbst verdient hat. Sie geht dorthin, wohin andere nicht wollen, und ist dafür bekannt, eher selbst die Schaufel in die Hand zu nehmen als Befehle zu geben.

## Was die Gruppe über sie weiß
- `, "Kanonisch forscht sie später in Zuldazar (Xibala). In Chromies Zeitlinie kannst du sie als Expeditionsleiterin einsetzen, die mit der Gruppe in etwa gleichauf ist: eine mögliche Verbündete, Rivalin oder Freundin.\n\nKonfliktpotenzial: Sie teilt nicht alle Ansichten ihres Vaters."),
  sources: [{ title: "Forscherliga-Wiki (Nachtliga): Die Archäologische Akademie", url: "https://nachtliga.fandom.com/wiki/Die_Arch%C3%A4ologische_Akademie", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, Persönlichkeit frei ausgestaltet" }],
  note: "Neuer NPC der Archäologischen Akademie. Persönlichkeit frei ausgestaltet, weil die Quellen wenig über sie sagen. Geheimnisse nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-npc-bellok-leuchtklinge", "npc", "Bellok Leuchtklinge", "", `## Auf einen Blick
- **Rolle:** Archäologielehrer der Akademie
- **Volk:** Blutelf
- **Anzutreffen:** in der Feste Grommash im Tal der Stärke, Orgrimmar
- **Zugehörigkeit:** Archäologische Akademie, Horde

## Was man über ihn weiß
Bellok bringt Neulingen bei, wie man richtig gräbt, Funde erkennt und Fundstücke unbeschädigt nach Hause bringt. Er ist charmant, eitel und ein Meister darin, die richtigen Leute zu kennen. Für eine große Entdeckung lädt er gern einflussreiche Gäste ein und sorgt dafür, dass sie sich wie Ehrengäste fühlen. Am Ende soll aber vor allem sein eigener Name in den Berichten stehen.

Für Abenteurer der Horde ist er meist der erste Kontakt zur Akademie.

## Was die Gruppe über ihn weiß
- `, "Kanonisch leitet Bellok später die Akademie-Expedition nach Uldum und arbeitet dort ausgerechnet mit dem zwielichtigen Goblin-Kommandanten Schnottz zusammen. Er nimmt es mit der Wahl seiner Partner also nicht so genau.\n\nOoc: Benannt nach René Belloq, dem Rivalen von Indiana Jones. Spiel ihn gern genauso."),
  sources: [{ title: "Forscherliga-Wiki (Nachtliga): Bellok Leuchtklinge", url: "https://nachtliga.fandom.com/wiki/Bellok_Leuchtklinge", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten, für Chromies Zeitlinie angepasst" }],
  note: "Neuer NPC der Archäologischen Akademie, Anlaufstelle in Orgrimmar. Geheimnisse nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-npc-jesca-finstersonne", "npc", "Jes'ca Finstersonne", "", `## Auf einen Blick
- **Rolle:** Reliquarin der Archäologischen Akademie, zuständig für gefährliche und magische Fundstücke
- **Volk:** Blutelfe
- **Anzutreffen:** dort, wo ein Fund zu gefährlich für Laien ist
- **Zugehörigkeit:** Archäologische Akademie, Horde

## Was man über sie weiß
Jes'ca ist die Fachfrau, die gerufen wird, wenn ein Artefakt summt, leuchtet oder schon jemanden verletzt hat. Sie ist kühl, gründlich und ungeduldig mit allen, die unvorsichtig mit Magie umgehen. Ihr Wissen über Kulte und verbotene Rituale ist beachtlich.

## Was die Gruppe über sie weiß
- `, "Kanonisch deckt sie in Tiefenheim einen Plan des Schattenhammerkults auf, über ein Titanentor nach Uldum zu gelangen. In Chromies Zeitlinie eignet sie sich als Expertin, wenn die Gruppe auf Kultisten oder ein unheimliches Artefakt stößt."),
  sources: [
    { title: "Forscherliga-Wiki (Nachtliga): Die Archäologische Akademie", url: "https://nachtliga.fandom.com/wiki/Die_Arch%C3%A4ologische_Akademie", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten" },
    { title: "Warcraft Wiki: Reliquary", url: "https://warcraft.wiki.gg/wiki/Reliquary", license: "CC BY-SA", note: "Rolle in Tiefenheim (DM-Notiz)" }],
  note: "Neuer NPC der Archäologischen Akademie. Persönlichkeit frei ausgestaltet. Geheimnisse nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-npc-pruefer-rowe", "npc", "Prüfer Rowe", "", `## Auf einen Blick
- **Rolle:** Prüfer und Feldforscher der Archäologischen Akademie
- **Anzutreffen:** an alten Titanenanlagen und tief unter der Erde
- **Zugehörigkeit:** Archäologische Akademie, Horde

## Was man über ihn weiß
Rowe ist eher Gelehrter als Abenteurer. Er untersucht Steinmechanismen, Inschriften und Kristalle mit Messgeräten und Geduld. Wenn er ein Rätsel gelöst hat, schreibt er sofort an Bellok in Orgrimmar, oft in großer Aufregung.

## Was die Gruppe über ihn weiß
- `, "Kanonisch findet Rowe heraus, dass die Pyramide in Uldum in Wahrheit eine gewaltige Titanenmaschine ist, die als Waffe missbraucht werden könnte. Als Briefpartner, der die Gruppe mit einer dringenden Warnung losschickt, ist er gut zu gebrauchen."),
  sources: [
    { title: "Forscherliga-Wiki (Nachtliga): Bellok Leuchtklinge", url: "https://nachtliga.fandom.com/wiki/Bellok_Leuchtklinge", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten" },
    { title: "Warcraft Wiki: Reliquary", url: "https://warcraft.wiki.gg/wiki/Reliquary", license: "CC BY-SA", note: "Zusammenfassung in eigenen Worten" }],
  note: "Neuer NPC der Archäologischen Akademie. Persönlichkeit frei ausgestaltet. Geheimnisse nur in der DM-Notiz. Wird beim Übernehmen erst nur für dich sichtbar." },

{ ...item("claude-npc-nerin-solvis", "npc", "Nerin Solvis", "", `## Auf einen Blick
- **Rolle:** Geldgeber der Archäologischen Akademie
- **Anzutreffen:** selten persönlich; meist schickt er Boten und Geld
- **Zugehörigkeit:** Förderer der Archäologischen Akademie

## Was man über ihn weiß
Nerin Solvis bezahlt Expeditionen, die sonst nie zustande kämen. Was er dafür will, sagt er nicht offen. Manche vermuten einen reichen Sammler, andere einen Händler, der mit seltenen Fundstücken handelt. Sicher ist nur: Wer seine Expedition bezahlt, erwartet Ergebnisse.

## Was die Gruppe über ihn weiß
- `, "Die Quellen sagen kaum etwas über ihn, nur dass er die Akademie finanziert (kanonisch später in Vol'dun und an der Verheerten Küste). Ideal als geheimnisvoller Auftraggeber mit eigener Agenda, den du ganz nach Bedarf ausgestalten kannst."),
  sources: [{ title: "Forscherliga-Wiki (Nachtliga): Die Archäologische Akademie", url: "https://nachtliga.fandom.com/wiki/Die_Arch%C3%A4ologische_Akademie", license: "CC BY-SA", note: "Nur Rolle aus der Quelle, Rest frei ausgestaltet" }],
  note: "Neuer NPC der Archäologischen Akademie. Fast alles frei ausgestaltet, weil die Quellen kaum etwas über ihn sagen. Wird beim Übernehmen erst nur für dich sichtbar." },

// ---------- Lore ----------

{ ...item("claude-lore-chromies-zeitlinie", "lore", "Chromies Zeitlinie", "", `## Auf einen Blick
- **Was:** die Version von Azeroth, in der unsere Kampagne spielt
- **Zeit:** einige Jahre nach dem Dritten Krieg. Thrall herrscht in Orgrimmar, Sturmwind ist wiederaufgebaut, der Lichkönig wartet im eisigen Nordend.
- **Besonderheit:** Völker, die sonst noch verborgen wären, sind bereits in die Welt getreten.
- **Hüterin:** Chromie, eine Bronzedrachin, die gern die Gestalt einer Gnomin annimmt

## Was anders ist
Der Bronzedrachenschwarm wacht über die Zeit. Chromie, eine seiner eigenwilligsten Hüterinnen, hat einen Strang der Geschichte bewusst „verknotet“: In diesem Azeroth sind Mauern früher gefallen, Nebel früher gewichen und uralte Schläfer früher erwacht. Darum begegnet man auf den Straßen von Sturmwind und Orgrimmar Völkern, von denen die Gelehrten vor wenigen Jahren noch nichts wussten.

Für die meisten Bewohner ist das einfach die Welt, wie sie ist. Nur wenige ahnen, dass die Zeit hier anders verläuft.

## Die Völker dieser Zeit
**Seit Langem bekannt**
- **Menschen, Zwerge und Gnome:** Kern der Allianz. Die Gnome haben ihre Stadt Gnomeregan verloren und leben in Eisenschmiede.
- **Nachtelfen:** haben nach dem Dritten Krieg ihre Abgeschiedenheit aufgegeben und sich der Allianz angeschlossen.
- **Hochelfen:** die Elfen von Quel'Thalas, die der Allianz treu geblieben sind.
- **Orcs, Trolle und Tauren:** Kern der Horde unter Thrall.
- **Verlassene:** Untote, die sich vom Lichkönig befreit haben, mit Unterstadt in den Ruinen Lordaerons.
- **Blutelfen:** die Überlebenden von Quel'Thalas, die in Silbermond wieder aufbauen und sich der Horde zugewandt haben.
- **Goblins:** Händler aus allen Ecken der Welt. Das Dampfdruckkartell (Beutebucht, Ratschet, Gadgetzan) bleibt neutral, das Bilgewasserkartell steht zur Horde.

**Neu in der Welt**
- **Draenei:** Flüchtlinge vor der Brennenden Legion. Ihr Kristallschiff, die Exodar, ist auf den Azurmythosinseln abgestürzt. Sie stehen zur Allianz.
- **Worgen:** Die Bewohner von Gilneas haben sich lange hinter einer gewaltigen Mauer verschanzt. Ein Fluch hat viele in Wolfsmenschen verwandelt. Jetzt ist die Mauer offen, und Gilneas sucht Anschluss an die Allianz.
- **Nachtgeborene:** Elfen aus der Stadt Suramar, die zehntausend Jahre unter einer Schutzkuppel lebten. Sie haben sich der Horde angeschlossen.
- **Leerenelfen:** Blutelfen, die die Magie der Leere erforschten und dafür verstoßen wurden. Die Allianz hat sie aufgenommen.
- **Mechagnome:** Gnome, die sich mit Maschinenteilen verbessert haben, von der Insel Mechagon. Sie stehen zur Allianz.
- **Pandaren:** ein friedliebendes Bärenvolk, dessen Heimat lange in Nebeln verborgen lag. Die Huojin (Tat und Leidenschaft) gingen zur Horde, die Tushui (Pflicht und Besonnenheit) zur Allianz.
- **Vulpera:** Wüstenfüchse aus Vol'dun auf dem fernen Kontinent Zandalar, findige Karawanenleute. Sie sind mit der Horde verbündet.
- **Dracthyr:** Drachenwesen mit menschenähnlicher Gestalt, die vor langer Zeit erschaffen und versiegelt wurden und nun erwacht sind. Die Dunklen Krallen stehen zur Horde, die Obsidianwächter zur Allianz, andere Weyrn zu niemandem.
- **Irdene:** von den Titanen geschaffene Steinwesen aus den Tiefen von Khaz Algar, die aus langem Schlaf erwacht sind. Sie gehören keiner Seite an.
- **Haranir:** ein altes, verborgenes Volk aus Harandar, eng mit den Wurzeln des Weltenbaums verbunden. Sie gehören keiner Seite an.

## Die großen Bedrohungen
- **Horde gegen Allianz:** brüchiger Frieden, offene Kämpfe in Eschental, im Brachland und im Alteractal
- **Die Geißel:** die Untotenheere des Lichkönigs in den Pestländern, angeführt vom Lich Kel'Thuzad
- **Die Elementarfürsten:** Ragnaros, Herr des Feuers, ist im Schwarzfels erwacht
- **Die Drachenschwärme:** der schwarze Schwarm um Nefarian und Onyxia schmiedet Intrigen
- **Die Alten Götter:** in den Wüsten von Silithus regt sich C'Thun
- **Die Brennende Legion:** Reste ihrer Dämonen in Teufelswald und Azshara und der Kult der Brennenden Klinge

## Was die Gruppe über diese Zeitlinie weiß
- `, "So ist das gedacht: Das D&D-WoW-Buch wird von Chromie eingeleitet, die eine eigene „Was-wäre-wenn“-Zeitlinie anbietet, die die Spielleitung frei gestalten darf. Hier: Weltlage WoW Classic, aber alle 16 spielbaren Völker des Buchs sind schon da.\n\nWie viel die Spielenden vom Zeitknoten wissen, entscheidest du. Für Bewohner ist es einfach die Welt. Chromie selbst kann als Auftraggeberin auftauchen (etwa in Andorhal, Pestländer, oder in den Höhlen der Zeit in Tanaris).\n\nKlassen aus späteren Epochen: Todesritter sind Ritter, die sich aus dem Bann des Lichkönigs gelöst haben (selten, gefürchtet, misstrauisch beäugt). Dämonenjäger sind Illidaris Elfen, die seit dem Dritten Krieg existieren. Rufervolk (Evoker) gibt es nur unter den Dracthyr.\n\nDie Bedrohungen entsprechen den Konfliktbögen aus Kapitel 6 des Buchs. Das Buch empfiehlt, wenige davon für die Kampagne auszuwählen."),
  sources: [{ title: "D&D World of Warcraft (Wizards of the Coast, 2026): Einleitung, Kapitel 2 und 6", url: "", license: "", note: "Grundidee der Chromie-Zeitlinie und Völkerliste; Ausgestaltung eigene Worte" }],
  note: "Neuer Lore-Eintrag: erklärt, warum in unserer Classic-Welt alle spielbaren Völker aus dem Buch schon vorkommen, und nennt die großen Bedrohungen. Wird beim Übernehmen erst nur für dich sichtbar." },
// ---------- Monster (landen beim Übernehmen in Spieltisch → Monster, nicht im Wiki) ----------
{
 id: "claude-monster-monstrositaet", type: "monster", version: 1, prepared: "2026-12-02",
 title: "Monstrosität (Abomination)",
 note: "Erster Monsterbogen: eigene D&D-Umsetzung der Monstrosität der Geißel (HG 5, gut für eine Gruppe der Stufe 4–5). Nicht aus dem Buch abgeschrieben, sondern selbst entworfen. Landet beim Übernehmen unter Spieltisch → Monster.",
 monster: {
  id: "monstrositaet", group: "Geißel", name: "Monstrosität",
  kind: "Großer Untoter, neutral böse",
  ac: "13 (natürliche Rüstung)", hp: "126 (12W10 + 60)", hpAvg: 126, speed: "6 m", init: "−2", cr: "5 (1.800 EP; ÜB +3)",
  ab: { str: 20, dex: 7, con: 20, int: 5, wis: 8, cha: 5 },
  extra: "**Rettungswürfe** Stä +8, Kon +8\n**Resistenzen** Nekrotisch\n**Immunitäten** Gift; Bezaubert, Erschöpfung, Verängstigt, Vergiftet\n**Sinne** Dunkelsicht 18 m, Passive Wahrnehmung 9\n**Sprachen** versteht die Befehle ihres Schöpfers, spricht aber nicht",
  traits: "**Pesthauch.** Jede Kreatur, die ihren Zug im Umkreis von 1,5 m um die Monstrosität beginnt, muss einen Konstitutionsrettungswurf gegen SG 15 bestehen. Bei einem Fehlschlag erleidet sie 5 (2W4) Giftschaden und ist bis zum Beginn ihres nächsten Zuges vergiftet. Untote sind dagegen immun.\n\n**Zusammengenäht.** Wenn die Monstrosität Hiebschaden erleidet und danach mehr als 0 TP hat, quellen Eingeweide aus den Nähten: Bis zum Ende ihres nächsten Zuges ist der Boden im Umkreis von 1,5 m schwieriges Gelände.\n\n**Platzende Nähte.** Sinkt die Monstrosität auf 0 TP, platzt sie. Jede Kreatur im Umkreis von 3 m muss einen Geschicklichkeitsrettungswurf gegen SG 15 ablegen und erleidet bei einem Fehlschlag 14 (4W6) Giftschaden, bei einem Erfolg die Hälfte.",
  actions: "**Mehrfachangriff.** Die Monstrosität macht zwei Angriffe mit dem Hackbeil.\n\n**Hackbeil.** *Nahkampfangriff:* +8, Reichweite 1,5 m. *Treffer:* 16 (2W10 + 5) Hiebschaden.\n\n**Fleischerhaken (Aufladung 5–6).** *Fernkampfangriff:* +8, Reichweite 9 m. *Treffer:* 12 (2W6 + 5) Stichschaden, und ein höchstens großes Ziel wird bis zu 9 m in einer geraden Linie zur Monstrosität gezogen. Danach kann sie als Bonusaktion einmal mit dem Hackbeil angreifen.\n\n**Fäulnisrülpser (Aufladung 6).** Die Monstrosität stößt einen Kegel von 4,5 m aus fauligem Gas aus. Jede Kreatur darin muss einen Konstitutionsrettungswurf gegen SG 15 ablegen. *Fehlschlag:* 18 (4W8) Giftschaden und vergiftet bis zum Ende ihres nächsten Zuges. *Erfolg:* halber Schaden.",
  notes: "Taktik: stapft geradeaus auf die stärkste Nahkämpferin zu, zieht Fernkämpfer mit dem Haken heran. Mit 1–2 Ghulen oder Skeletten als Begleitung eine harte Begegnung für Stufe 4–5; allein eher mittel. Beute: Seuchenbehälter, rostiges Hackbeil, Zettel mit Befehlen eines Nekromanten (Aufhänger für die Pestländer)."
 }
},

// ---------- Die Geißel und der Norden (08.12.2026) ----------

item8("claude-npc-der-lichkoenig", "npc", "Der Lichkönig", "Lichkönig", `## Auf einen Blick
- **Rolle:** Herr der Geißel
- **Wer er einmal war:** Arthas Menethil, Kronprinz von Lordaeron und Paladin der Silbernen Hand
- **Sitz:** der Frostthron in der Eiskrone, im hohen Norden von Nordend
- **Status:** er wartet
- **Erkennungszeichen:** der gehörnte Helm des Grauens und das Runenschwert Frostgram

## Der Prinz
Arthas war der Erbe Lordaerons und der Stolz seines Vaters. Als die Pest der Untoten sein Reich erfasste, folgte er ihrer Spur nach Norden. Was als Pflicht begann, wurde Besessenheit: Er ließ die eigenen Schiffe verbrennen, damit keiner seiner Männer umkehren konnte, und griff schließlich nach einem Runenschwert, das ihm die Macht versprach, sie alle zu rächen.

Das Schwert nahm seine Seele. Arthas kehrte als Todesritter heim, erschlug seinen Vater auf dem Thron und lieferte Lordaeron den Untoten aus.

## Die Verschmelzung
Im Eis des Nordens saß bereits ein anderer: Ner'zhul, einst ein Schamane der Orcs, den die Brennende Legion zum Lichkönig gemacht hatte, damit er Azeroth eine Seuche bringe. Arthas folgte seinem Ruf bis zum Frostthron, zerschlug das Eis und setzte den Helm auf. Seitdem sind die beiden eins.

## Was heute von ihm ausgeht
Der Lichkönig selbst rührt sich nicht. Viele in Azeroth halten ihn deshalb für ein abgeschlossenes Kapitel – ein Schrecken des letzten Krieges, erledigt mit dem Sieg am Berg Hyjal. Sein Wille reicht trotzdem bis weit in den Süden: Die Geißel hält die Pestländer, der Lich Kel'Thuzad führt dort seine Heere, und der Kult der Verdammten wirbt unter den Lebenden, die etwas zu gewinnen hoffen.

## Sein Griff ist nicht unzerbrechlich
Sylvanas Windläufer und ihre Verlassenen haben sich aus seinem Bann gelöst. Einzelnen seiner Todesritter ist dasselbe gelungen. Wer einmal frei gekommen ist, gilt deshalb aber nicht als sicher: Dem Lichkönig wird nachgesagt, dass er nichts vergisst, was ihm einmal gehört hat.

## Was die Gruppe über ihn weiß
- `, "Zeitstand: Classic in Chromies Zeitlinie – er sitzt untätig in der Eiskrone, die Geißel im Süden handelt unter Kel'Thuzad. Alles aus Nordend-Zeiten (Feldzug, Eiskronenzitadelle, sein Sturz, Bolvar) ist bewusst weggelassen.\n\nWichtig für unseren Kanon: Er hat die Macht NICHT verloren. Das ist die Festlegung, an der Tharoks Hintergrund hängt – und an der Nikos ursprüngliche Fassung ('als der Lichkönig die Macht verlor') scheitern würde.\n\nDer Absatz 'Sein Griff ist nicht unzerbrechlich' ist die öffentlich sichtbare Erklärung dafür, wie Tharok frei kam – derselbe Mechanismus wie bei den Verlassenen. Er spoilert nichts, macht die spätere Enthüllung aber nachvollziehbar.\n\nSpielen: eher als fernes Gewicht über der Kampagne, nicht als Endgegner. Ein Traum, ein Flüstern, ein Bote reicht."),

item8("claude-fraktion-die-geissel", "fraktion", "Die Geißel", "Geißel", `## Auf einen Blick
- **Was:** die Untotenheere des Lichkönigs
- **Anführer im Süden:** der Lich Kel'Thuzad
- **Gebiet:** die Pestländer, das verseuchte Herz des alten Lordaeron
- **Ziel:** alles Lebende in Untod verwandeln
- **Haltung zur Horde:** Feind ohne Verhandlungsspielraum

## Woher sie kommt
Die Geißel wurde nicht als Armee aufgestellt, sondern gezüchtet. Der Lichkönig schickte eine Seuche nach Lordaeron, die die Toten wieder aufstehen ließ, und ließ sie durch den Kult der Verdammten verbreiten – lebende Menschen, denen man Macht oder Unsterblichkeit versprochen hatte. Als die Pest zuschlug, waren die Opfer selbst die nächste Welle.

## Wie sie aufgebaut ist
- **Liche und Nekromanten** führen. Sie denken, planen und sind das eigentliche Gefährliche.
- **Ghule, Skelette und Monstrositäten** sind Masse. Einzeln kaum ein Problem, in Zahlen erdrückend.
- **Der Kult der Verdammten** besteht aus Lebenden. Seine Mitglieder sehen aus wie alle anderen, sitzen in Dörfern, Gilden und manchmal in Ämtern.
- **Nekropolen** sind fliegende Festungen aus schwarzem Stein, die über dem Land hängen und von dort aus Seuche und Truppen abwerfen.

## Was sie gefährlich macht
Die Geißel verhandelt nicht, ermüdet nicht und wächst mit jedem Gefallenen – auch mit den eigenen Gegnern. Wer gegen sie fällt, steht am nächsten Morgen auf ihrer Seite. Deshalb gilt unter denen, die sie bekämpfen, eine eiserne Regel: Die eigenen Toten bleiben nicht liegen.

## Wer gegen sie steht
Die **Argentumdämmerung** ist der einzige Verband, der dauerhaft in den Pestländern aushält – ein Bündnis aus Menschen, Hochelfen, Zwergen und Verlassenen, das Fraktionsgrenzen ausdrücklich ignoriert. Daneben kämpfen die Verlassenen aus eigenem Antrieb, denn sie waren selbst einmal Teil der Geißel.

## Was die Gruppe über sie weiß
- `, "Bewusst OHNE nerubische Teile und ohne Spinnen geschrieben – das bleibt für diesen Tisch komplett draußen. Es fehlt nichts: Ghule, Skelette, Monstrositäten, Liche, Banshees und der Kult tragen die Fraktion vollständig.\n\nDer Absatz 'Die eigenen Toten bleiben nicht liegen' ist der Aufhänger für Tharoks früheren Dienst als Hüter der Ahnen – genau das war seine Aufgabe.\n\nDer Kult der Verdammten ist der nützlichste Teil für Sessions: lebende Gegner, soziale Ermittlung, Verrat im Rücken. Damit lassen sich Geißel-Abenteuer bauen, ohne dass es jedes Mal Untotenschlachten gibt.\n\nDie Argentumdämmerung eignet sich als erste Fraktion für den Fraktionsruf im Tisch-Wiki: fraktionsübergreifend, nimmt auch Außenseiter, verlangt aber Taten."),

item8("claude-fraktion-ritter-der-schwarzen-schneide", "fraktion", "Ritter der Schwarzen Schneide", "Ritter_der_Schwarzen_Schneide", `## Auf einen Blick
- **Was:** ein Orden freier Todesritter
- **Herkunft:** einst Champions der Geißel, dem Lichkönig entrissen
- **Ziel:** die Geißel vernichten, mit ihren eigenen Mitteln
- **Größe:** sehr klein, kaum bekannt
- **Haltung von Horde und Allianz:** geduldet, gefürchtet, nirgends willkommen

## Wie der Orden entstand
Todesritter sind keine Freiwilligen. Der Lichkönig nahm gefallene Helden beider Seiten, hob sie und machte sie zu seinen Champions. Sie töteten in seinem Namen, ohne eigenen Willen.

Einigen von ihnen wurde dieser Bann gebrochen. Was danach blieb, war eine Handvoll Untoter mit Erinnerungen an ein Leben, das ihnen nicht mehr gehört, und mit Fähigkeiten, die sie nicht abgelegt bekommen. Sie schlossen sich zusammen, weil sonst niemand sie wollte.

## Was sie tun
Die Ritter jagen die Geißel. Sie tun es ohne Rücksicht und ohne saubere Mittel: Sie befehligen Untote, nutzen Nekromantie und gehen dorthin, wo Lebende nicht überleben. Dass ihre Waffen dieselben sind wie die ihres Feindes, stört sie nicht – es ist der Grund, warum sie nützlich sind.

## Wie man ihnen begegnet
Mit Abstand. Ein Todesritter ist ein wandelnder Toter, der einmal zur Geißel gehört hat, und niemand kann von außen erkennen, wie fest der Bruch mit dem alten Herrn wirklich sitzt. In Orgrimmar duldet man sie, solange sie nützlich sind und nicht auffallen. In Donnerfels ist die Ablehnung tiefer: Für Tauren ist ein Untoter eine Seele, die nicht heimgefunden hat.

Der Orden hat keine Fürsprecher bei den Mächtigen, keine Ländereien und keine Stimme im Rat. Wer ihm angehört, steht allein.

## Was die Gruppe über sie weiß
- `, "FREIGABE: Dieser Eintrag ist der direkte Hintergrund von Tharok. Erst freigeben, wenn er seine Vergangenheit kennt (Stufe 3) – oder vorher bewusst, wenn die Gruppe ahnen soll, worauf es hinausläuft.\n\nPasst zu dem, was im Lore-Eintrag 'Chromies Zeitlinie' schon steht: Todesritter sind Ritter, die sich aus dem Bann des Lichkönigs gelöst haben – selten, gefürchtet, misstrauisch beäugt.\n\nDer letzte Absatz ist absichtlich so geschrieben, dass er das 'Wir gegen die Welt'-Gefühl stützt: Der Orden ist selbst ein Außenseiter und taugt nicht als Mäzen.\n\nOffen für dich: Wer hat Tharok losgerissen, und gehört diese Figur dem Orden an? Das ist der NPC, dem er am meisten schuldet."),

item8("claude-npc-kelthuzad", "npc", "Kel'Thuzad", "Kel'Thuzad", `## Auf einen Blick
- **Rolle:** Lich, Statthalter des Lichkönigs im Süden
- **Wer er war:** Erzmagier von Dalaran, Mitglied des Rats der Sechs
- **Gründer:** des Kults der Verdammten
- **Anzutreffen:** in der fliegenden Nekropole Naxxramas über den Pestländern
- **Status:** untot, und zwar aus eigenem Entschluss

## Der Magier
Kel'Thuzad war einer der fähigsten Köpfe Dalarans. Die Nekromantie faszinierte ihn so sehr, dass er sie offen erforschen wollte – der Rat der Sechs verbot es ihm. Er legte sein Amt nieder, verließ die Stadt und folgte einer Stimme aus dem Norden.

Der Lichkönig nahm ihn auf. Kel'Thuzad kehrte als sein Werkzeug zurück, gründete den Kult der Verdammten und verseuchte das Getreide Lordaerons mit der Pest der Untoten. Er war der Mann, der die Seuche in die Welt brachte.

## Der Lich
Als er dafür erschlagen wurde, war das Teil des Plans. Seine Überreste wurden nach Norden gebracht und in den Wassern des Sonnenbrunnens wiedererweckt. Was zurückkam, war kein Mensch mehr, sondern ein Lich – und einer der mächtigsten Magier, die Azeroth je gesehen hat.

## Was er heute tut
Während der Lichkönig im Eis wartet, führt Kel'Thuzad dessen Krieg im Süden. Von Naxxramas aus, einer Festung aus schwarzem Stein, die über den Pestländern hängt, schickt er Seuche, Heere und Kultisten aus. Er ist der Grund, warum die Pestländer nicht zurückerobert werden.

Anders als die Ghule unter ihm ist er kein Werkzeug. Er hat sich für diesen Weg entschieden, und er ist zufrieden damit.

## Was die Gruppe über ihn weiß
- `, "Zeitstand: Classic. Naxxramas hängt über den Östlichen Pestländern.\n\nNoGo-Hinweis: Naxxramas hat im Spiel einen Spinnenflügel – der kommt bei uns nicht vor. Wenn die Gruppe je dort hineingeht, besteht die Festung aus Seuchen-, Nekromanten- und Militärbereichen. Das reicht vollkommen.\n\nKel'Thuzad ist der bessere Gegenspieler als der Lichkönig selbst: erreichbar, redet gern, hat einen Plan und hält sich für den Klügsten im Raum. Er eignet sich für Botschaften, Angebote und Spott aus der Ferne – lange bevor die Gruppe ihm gegenübersteht.\n\nFür Tharok: Wenn jemand wusste, dass ein Hüter der Ahnen die Wege der Toten kennt, dann er."),

item8("claude-ort-pestlaender", "ort", "Die Pestländer", "Pestländer", `## Auf einen Blick
- **Was:** das verseuchte Kernland des alten Königreichs Lordaeron
- **Lage:** im Norden der Östlichen Königreiche
- **Beherrscht von:** der Geißel unter Kel'Thuzad
- **Wer sich hält:** die Argentumdämmerung
- **Reisewarnung:** kein Ort für Unvorbereitete

## Was dort geschah
Die Pestländer waren einmal die Kornkammer Lordaerons: sanfte Hügel, Obstgärten, wohlhabende Dörfer. Kel'Thuzads Kult vergiftete das Getreide mit der Pest der Untoten, und wer davon aß, starb und stand wieder auf. Innerhalb weniger Monate war aus dem Herzen eines Königreichs ein Leichenfeld geworden.

Die Erde hat sich nie erholt. Das Gras ist aschgrau, das Wasser trübe, und über dem Land liegt ein Geruch, den man nicht wieder loswird.

## Orte, die man kennt
- **Andorhal:** einst der Kornspeicher der Region, heute eine Ruinenstadt in der Hand der Geißel. Von hier ging die Seuche aus.
- **Stratholme:** die Stadt, die Prinz Arthas niederbrennen ließ, um die Seuche aufzuhalten. Heute eine Festung der Untoten.
- **Scholomance:** eine Schule für Nekromantie in den Gewölben unter einem alten Familiensitz.
- **Die Kapelle des Hoffnungsvollen Lichts:** ein winziges Heiligtum im Osten, das trotz allem nie gefallen ist. Hier liegen viele der gefallenen Helden des letzten Krieges begraben, und hier hat die Argentumdämmerung ihren festen Halt.
- **Naxxramas:** die schwarze Nekropole, die über dem östlichen Teil in der Luft hängt.

## Wer dort unterwegs ist
Die Argentumdämmerung hält die wenigen sicheren Punkte und nimmt jeden auf, der gegen die Geißel kämpft – Horde wie Allianz. Daneben kommen Plünderer, Schatzsucher und Leute, die nach Angehörigen suchen. Die meisten kehren nicht zurück.

## Was die Gruppe über das Gebiet weiß
- `, "Zeitstand: Classic. Westliche und Östliche Pestländer zusammengefasst, weil die Unterscheidung am Tisch selten gebraucht wird.\n\nDie Kapelle des Hoffnungsvollen Lichts ist der wichtigste Ort in diesem Eintrag: ein geweihter Fleck, der der Geißel standhält, voller Gräber gefallener Helden. Das ist der naheliegendste Ort dafür, wo Tharok dem Bann des Lichkönigs entrissen wurde – ein Ort, an dem das Licht stark genug dafür ist, und an dem auch andere Todesritter frei geworden sein können.\n\nAußerdem der natürliche Fundort für Lisas Grabung: eine abgestürzte Nekropole am Rand des verseuchten Gebiets, um die herum die Archäologische Akademie gräbt.\n\nNoGo: In Düsterwald und einigen Pestland-Ruinen gibt es im Spiel Spinnen. Bei uns nicht – ersetze sie durch Ghule, Kriechpflanzen oder Seuchenhunde."),

{ ...item("claude-ort-nordend", "ort", "Nordend", "Nordend", `## Auf einen Blick
- **Was:** der eisige Kontinent im hohen Norden
- **Bekannt für:** den Frostthron des Lichkönigs in der Eiskrone
- **Erreichbar:** kaum. Wenige Schiffe fahren so weit, und noch weniger kommen wieder
- **Was man weiß:** sehr wenig, und das meiste davon aus zweiter Hand

## Das Land hinter dem Eis
Nordend ist für die allermeisten Bewohner Azeroths ein Gerücht. Man weiß, dass es dort oben Gletscher gibt, Fjorde, Wälder unter Schnee und Ruinen von Völkern, deren Namen niemand mehr kennt. Man weiß auch, dass Prinz Arthas dorthin segelte und als etwas anderes zurückkam.

Seitdem gilt der Kontinent als das Ende der Welt. Walfänger und Händler halten sich an die südlichen Küsten. Wer weiter nach Norden will, braucht einen sehr guten Grund.

## Wer trotzdem hinfährt
Es gibt solche Gründe. Ein Kontinent, den niemand erreicht, ist auch ein Kontinent, den niemand ausgeplündert hat – und genau deshalb schickt die Archäologische Akademie gelegentlich kleine Expeditionen in den Norden. Sie landen an den Küsten, graben, so lange sie können, und brechen ab, sobald die Geißel sie bemerkt.

Die meisten dieser Fahrten kehren ohne Fund zurück. Manche kehren gar nicht zurück. Wer dabei war und wieder in Orgrimmar steht, hat etwas gesehen, das fast niemand gesehen hat.

## Die Eiskrone
Im Zentrum des Nordens liegt die Eiskrone, eine Hochebene aus schwarzem Fels und ewigem Eis. Dort steht der Frostthron, und dort sitzt der Lichkönig. Die Geißel hat hier ihren Ursprung und ihre größte Macht – nur geschieht gerade nichts. Er wartet.

## Warum das wichtig ist
Alles, was die Geißel im Süden tut, beginnt hier. Jeder Lich, jede Nekropole, jeder Kultist ist ein Ausläufer von etwas, das viel weiter nördlich sitzt und sich nicht bewegt. Für die Völker Azeroths ist das beruhigend. Für die wenigen, die genauer hinsehen, ist es das Gegenteil.

## Was die Gruppe über das Gebiet weiß
- `, "Zeitstand: Classic \u2013 Nordend bleibt unerschlossen. Keine Hafenst\u00e4dte, keine Feldz\u00fcge, keine Karte.\n\nNEU in Version 2: der Abschnitt 'Wer trotzdem hinf\u00e4hrt'. Er macht Nebetahs Expedition erkl\u00e4rbar, ohne den Kontinent zu \u00f6ffnen \u2013 sie ist die Ausnahme, nicht der Normalfall. Nebenbei gibt er ihr Rang: Sie war dort und ist zur\u00fcckgekommen.\n\nF\u00fcr Tharok: Die Spur seiner Vergangenheit f\u00fchrt hierher zur\u00fcck \u2013 er lag in der gefallenen Nekropole in der Boreanischen Tundra. Eine zweite Fahrt dorthin ist ein Kampagnenziel f\u00fcr sp\u00e4ter.\n\nNoGo: Azjol-Nerub und alles Nerubische kommt bei uns nicht vor \u2013 deshalb steht im Text nur 'Ruinen von V\u00f6lkern, deren Namen niemand mehr kennt'."),
  version: 2, prepared: "2026-12-14",
  note: "\u00dcberarbeitet (Version 2): neuer Abschnitt 'Wer trotzdem hinf\u00e4hrt' \u2013 er erkl\u00e4rt, wie Nebetahs Expedition zustande kam, ohne Nordend zu \u00f6ffnen. Achtung: Beim \u00dcbernehmen wird der Text ersetzt, auch eigene Notizen unter 'Was die Gruppe \u00fcber das Gebiet wei\u00df'. Sichtbarkeit und Bilder bleiben." },

// ---------- Glaube der Tauren und die Sonnenläufer (08.12.2026) ----------

item8("claude-lore-erdenmutter", "lore", "Die Erdenmutter", "Erdenmutter", `## Auf einen Blick
- **Wer:** Schöpferin des Landes und der Tauren
- **Ihre Augen:** **An'she**, die Sonne, und **Mu'sha**, der Mond
- **Verehrt von:** Tauren, auch von Pandaren und Wildhammerzwergen
- **Was sie ist:** keine Gestalt, die man anruft, sondern das Land selbst

## Die Nebel der Dämmerung
Vor dem Zeitalter der Erinnerung hauchte die Erdenmutter den goldenen Nebeln des Morgens Leben ein. Wo die Schleier sich senkten, wuchsen endlose Felder. Ihr rechtes Auge, An'she, gab dem Land Licht und Wärme. Ihr linkes Auge, Mu'sha, schenkte den ruhelosen Geschöpfen der Dämmerung Frieden und Schlaf.

## Die Trauer der Erdenmutter
Dann lauschten die Kinder der Erde dem dunklen Flüstern aus der Tiefe und wandten sich ab. Die Erdenmutter konnte es nicht ertragen, das anzusehen. In ihrem Kummer riss sie sich die Augen aus und warf sie in den Himmel, wo sie bis heute stehen.

Dieser Mythos ist der Kern des Taurenglaubens: Was über den Tauren wacht, hat sich selbst dafür verletzt.

## Was daraus folgt
- **Die Erdenmutter schützt**, aber nur, wer ihr den angemessenen Respekt erweist.
- **Junge Tauren bestehen die Riten der Erdenmutter**, bevor sie als erwachsen gelten.
- **Die Ahnen sind gegenwärtig.** Die übliche Begrüßung – *Ish-ne-alo por-ah* – heißt: Mögen die kommenden Tage von den Ahnen geleitet werden.
- **Die Toten kehren heim.** Eine Seele, die den Weg zur Erdenmutter findet, ist angekommen. Eine, die ihn nicht findet, ist das Schlimmste, was einem Tauren zustoßen kann.

## Die beiden Augen
Lange galt den Tauren vor allem Mu'sha etwas – der Mond, den die Nachtelfen Elune nennen, und über den der Weg der Druiden führt. An'she, die Sonne, wurde darüber vernachlässigt. Wer heute den Weg der Sonne geht, holt die zweite Hälfte eines Gleichgewichts zurück, das nie vollständig war.

## Was die Gruppe darüber weiß
- `, "Zentraler Eintrag für Tharok. Alles an seiner Figur hängt hier dran: Er hat Seelen zur Erdenmutter geleitet, und seine eigene ist nicht angekommen. Der letzte Punkt unter 'Was daraus folgt' ist seine Tragödie in einem Satz.\n\nDie Begrüßungsformel 'Ish-ne-alo por-ah' lohnt sich am Tisch: Wenn ein Tauren-NPC sie Tharok sagt, ist das entweder ein Trost oder ein Hohn, je nachdem, wer es sagt.\n\nFreigabe: unbedenklich, gern früh. Gehört zum Grundwissen jedes Tauren und erklärt den Spielenden, warum ein untoter Tauren etwas anderes ist als ein Verlassener."),

item8("claude-lore-anshe", "lore", "An'she", "An'she", `## Auf einen Blick
- **Was:** die Sonne, das rechte Auge der Erdenmutter
- **Verwandtschaft:** Zwillingsbruder von Mu'sha, dem Mond
- **Verehrt von:** den Sonnenläufern und den Sehern der Tauren
- **Aussprache:** AN-sche

## Der Mythos
Nachdem die Erdenmutter die Welt und die Elemente geschaffen hatte, gebar sie das erste Licht des Tages: einen strahlenden Sohn, An'she. Ihm folgte eine leuchtende Tochter, Mu'sha. Um ihre Kinder nah und sicher zu halten, während sie schlief, drückte sie beide in ihre Augen.

In den Erzählungen der Tauren ist An'she kein unversehrter Gott. Er wurde verwundet, und es war das Licht seiner Schwester, das ihn am Leben hielt. Die Erdenmutter trug den Geschwistern auf, einander nie aus den Augen zu verlieren, damit Mu'sha seine Wunden versorgen kann. Darum stehen Sonne und Mond am selben Himmel.

## Was das für die bedeutet, die ihm folgen
An'she ist das Licht, das selbst verletzt ist und trotzdem wärmt. Wer seinen Weg geht, ruft keine makellose Macht an, sondern eine, die ihren Preis kennt.

Lange war dieser Weg vergessen. Die Tauren wandten sich Mu'sha zu, dem Mond, über den auch die Druiden gehen. Erst in jüngster Zeit haben einzelne wieder nach dem anderen Auge gefragt.

## Was die Gruppe darüber weiß
- `, "Der Mythos vom verwundeten Licht ist für Tharok maßgeschneidert: eine Macht, die ihren Preis kennt, und ein Licht, das trotz eigener Verletzung noch wärmt. Wenn das Licht ihm auf Stufen 1–2 als Untotem überhaupt noch antwortet, ist An'she die Erklärung, die am wenigsten erklärt werden muss.\n\nFreigabe: unbedenklich.\n\nWenn du Tharoks Stufe-3-Moment aufladen willst: Dort erlischt genau dieses Licht. Eine kurze Szene, in der die Sonne für ihn nicht mehr wärmt, reicht völlig."),

item8("claude-fraktion-sonnenlaeufer", "fraktion", "Sonnenläufer", "Sonnenläufer", `## Auf einen Blick
- **Was:** ein junger Orden von Tauren-Paladinen
- **Ihre Macht:** das Licht An'shes, der Sonne
- **Begründerin:** Aponi Lichtmähne, gemeinsam mit dem Seher Tahu Weisenwind
- **Sitz:** Donnerfels
- **Auch genannt:** Sonnenwandler, Lichtrufer
- **Größe:** sehr klein. Es gibt sie noch nicht lange.

## Wie der Orden entstand
Aponi Lichtmähne war Kriegerin. Im Kampf gegen die Geißel wurde sie schwer verwundet und nach Donnerfels zurückgeschickt, wo sie zusehen musste, statt zu helfen.

In dieser Zeit sprach sie mit Tahu Weisenwind über eine Frage, die niemandem vorher wichtig genug gewesen war: Die Nachtelfen verehren den Mond, den die Tauren Mu'sha nennen. Die Tauren folgen ihm über den Weg der Druiden. Aber die Erdenmutter hat **zwei** Augen. Was ist mit dem anderen?

Tahu legte den Weg des Druiden nieder und wurde der erste Seher. Aponi legte den Weg der Kriegerin nieder und wurde die erste Tauren-Paladin. Was daraus wurde, heißt heute die Sonnenläufer.

## Was sie tun
Sie kämpfen mit dem Licht An'shes – heilend, schützend, im Zweifel auch zerschmetternd. In Donnerfels stehen sie Wache und begleiten den Oberhäuptling. Ihre Zahl ist klein genug, dass man die meisten von ihnen beim Namen kennt.

## Wie man sie sieht
Mit Neugier und einigem Misstrauen. Für viele ältere Tauren ist das Licht etwas, das Menschen und Zwerge anrufen, nicht etwas, das in die Ebenen gehört. Die Sonnenläufer halten dagegen, dass sie nichts Fremdes anrufen, sondern das Auge ihrer eigenen Göttin.

## Was die Gruppe über sie weiß
- `, "⚠ ZEITLINIE: In der Lore entstehen die Sonnenläufer erst nach dem Krieg gegen den Lichkönig. Bei uns herrscht der Lichkönig noch. Der Eintrag ist deshalb bewusst so geschrieben, dass der Orden GERADE ERST entsteht – Aponis Verwundung stammt aus Kämpfen gegen die Geißel in den Pestländern, nicht aus einem Nordend-Feldzug. Winzig, jung, umstritten. Das passt besser zu uns als ein etablierter Orden.\n\n⚠ FÜR THAROK: Wenn der Orden gerade erst entsteht, kann Tharok ihm vor seinem Tod nicht angehört haben – er ist seit Jahren untot. Saubere Lösung: Er ging den Weg An'shes, BEVOR jemand einen Orden daraus machte, als einzelner Hüter im Dienst des Zirkels des Cenarius. Dann ist er kein Mitglied, sondern ein Vorläufer, von dem niemand weiß.\n\nDas ergibt eine starke Szene: Der junge Orden begegnet jemandem, der ihren Weg schon gegangen ist – und als Untoter zurückkam. Für Aponi wäre er Bestätigung und Albtraum zugleich.\n\nIn der Lore sind die Sonnenläufer Leibgarde von Baine Bluthuf. Bei uns lebt Cairne, deshalb steht im Text nur 'der Oberhäuptling'."),

item8("claude-npc-aponi-lichtmaehne", "npc", "Aponi Lichtmähne", "Aponi_Lichtm%C3%A4hne", `## Auf einen Blick
- **Rolle:** Begründerin und Anführerin der Sonnenläufer
- **Volk:** Tauren
- **Früher:** Kriegerin
- **Anzutreffen:** Donnerfels, auf der Anhöhe der Ältesten
- **Verbündete:** Tahu Weisenwind, der erste Seher

## Geschichte
Aponi Lichtmähne zog als Kriegerin gegen die Geißel. Sie wurde schwer verwundet und nach Donnerfels zurückgeschickt – und das traf sie härter als die Wunde selbst. Sie wollte kämpfen, und man hatte sie nach Hause geschickt.

Während sie genas, kam sie mit Tahu Weisenwind ins Gespräch über das Gleichgewicht, das ihrem Volk fehlte: Der Mond hatte seine Gläubigen, die Sonne nicht. Aus dieser Unterhaltung wurde eine Überzeugung, und aus der Überzeugung ein Orden.

Sie legte das Schwert der Kriegerin nieder und nahm das Licht An'shes an. Heute lehrt sie in Donnerfels die wenigen, die denselben Weg gehen wollen.

## Wie sie ist
Direkt, ungeduldig mit Umwegen, und sie hat keine Zeit für Leute, die ihr erklären wollen, dass es das Licht in den Ebenen nicht gibt. Wer zu ihr kommt, wird nicht gefragt, woran er glaubt, sondern was er zu tun bereit ist.

## Was die Gruppe über sie weiß
- `, "Die naheliegendste Tauren-Ansprechpartnerin für Tharok – und die interessanteste. Sie war Kriegerin gegen die Geißel, bevor sie Paladin wurde; sie weiß also genau, was die Geißel mit Gefallenen macht.\n\nZwei Haltungen stehen ihr offen, such dir eine aus oder lass sie schwanken:\n- Sie sieht in ihm den Beweis, dass An'shes Weg trägt – sogar über den Tod hinaus.\n- Sie sieht in ihm, was passiert, wenn das Licht nicht reicht. Dann ist er ihre größte Angst in Gestalt.\n\nIhr Charakterzug 'nicht woran du glaubst, sondern was du zu tun bereit bist' ist bewusst gesetzt: So kann sie Tharok aufnehmen, ohne dass die Frage nach seiner Natur vorher geklärt sein muss.\n\nIn der Lore führt sie den Orden gemeinsam mit Tahu Weisenwind. Tahu hat noch keinen Eintrag – lohnt sich, wenn du die Seher ins Spiel bringst."),


// ---------- Nordend: Fundort (14.12.2026) ----------

item14("claude-ort-boreanische-tundra", "ort", "Boreanische Tundra", "Boreanische_Tundra", `## Auf einen Blick
- **Was:** eine Küstenregion im Westen Nordends
- **Warum man davon weiß:** weil dort die wenigen Expeditionen anlanden, die überhaupt so weit fahren
- **Wetter:** gefroren, offen, windig. Kein Schutz und kaum Deckung
- **Wer dort ist:** die Geißel

## Was Reisende berichten
Eine weite, baumlose Ebene zwischen vereisten Flussläufen und einer Küste, an der ein Schiff mit Mühe festmachen kann. Der Boden ist hart gefroren, der Wind steht fast immer, und das Licht ist flach und grau. Weithin sieht man nichts – und wird weithin gesehen.

Wer hier an Land geht, hat ein Zeitfenster, keinen Aufenthalt. Die Geißel bemerkt Besucher früher oder später, und dann wird aus dem Graben ein Rückzug.

## Wie viel man wirklich weiß
Wenig. Die Tundra ist das Einzige von Nordend, das überhaupt jemand aus eigener Anschauung beschreiben kann, und auch davon nur ein schmaler Streifen entlang der Küste. Was weiter im Landesinneren liegt, ist unbekannt.

## Was die Gruppe über das Gebiet weiß
- `, "Bewusst schmal gehalten: Die Spielenden sollen nicht mehr erfahren, als ihr erarbeitet habt. Keine Orte, keine Fraktionen, keine Völker Nordends – nur das, was eine Expedition von der Küste aus sehen würde.\\n\\nDer Absatz 'Wie viel man wirklich weiß' ist bewusst ein Eingeständnis. Er macht die Lücke zum Inhalt und lässt dir alles offen, was du später dort einbauen willst.\\n\\nNebetah war hier. Sie ist damit die Einzige in der Gruppe, die ein Gebiet Nordends aus eigener Anschauung kennt.\\n\\nNoGo: nichts Nerubisches, falls die Gruppe je weiter vordringt. Titanische Anlagen und vereiste Siedlungen tragen die Region auch ohne."),

{ id: "claude-ort-gefallene-nekropole", version: 1, prepared: "2026-12-14", cat: "ort",
  title: "Die gefallene Nekropole",
  body: `## Auf einen Blick
- **Was:** eine Festung der Geißel, die abgestürzt ist
- **Wo:** Boreanische Tundra, Nordend
- **Zustand:** aufgebrochen, halb im Eis, verlassen
- **Wann das geschah:** unbekannt
- **Warum das geschah:** unbekannt

## Was dort liegt
Ein Stück schwarzer Festungsbau, das nicht dorthin gehört, wo es liegt. Nekropolen der Geißel hängen in der Luft; diese nicht mehr. Der Aufprall hat sie aufgerissen, Eis und Schnee haben den Rest übernommen.

Im Inneren liegt ihre Besatzung. Nicht gefallen im Kampf gegen Lebende, sondern **zerschlagen** – die Untoten der Nekropole sind selbst zu Knochen geworden. Was immer die Festung heruntergeholt hat, hat auch sie vernichtet.

## Was dort nicht liegt
Eine Expedition der Archäologischen Akademie suchte dort ein bestimmtes Artefakt und fand es nicht. Es war nicht zerstört und nicht verschüttet. Es war **weg**.

## Warum niemand mehr dort war
Die Geißel in der Umgebung bemerkte die Grabung und griff an. Die Expedition brach ab und kam nicht wieder zurück.

## Was die Gruppe über den Ort weiß
- `,
  dm_note: "⚠ SPOILERSCHUTZ: Der Text sagt bewusst NICHT, dass Nebetah hier Tharok gefunden hat, und nichts vom Lichtstrahl oder der Pflanze. Das ist die Geschichte der beiden – sie sollen sie am Tisch selbst erzählen, nicht im Wiki nachlesen. Der Eintrag ist so für alle freigebbar.\n\nWAS WIRKLICH GESCHAH (nur du): Hier brach der Zugriff des Lichkönigs auf Tharok. Dasselbe Ereignis brachte die Festung zu Fall, vernichtete ihre Garnison, ließ Tharok ohne seine Macht zurück und ließ das Artefakt verschwinden – jemand war vor Nebetah dort.\n\nEin Ereignis, vier Antworten. Was es ausgelöst hat, ist die zentrale offene Frage der Kampagne. Niemand weiß es, Tharok am allerwenigsten.\n\nOFFEN FÜR DICH: Welches Artefakt? Naheliegend ist etwas, das erklärt, warum der Lichkönig ausgerechnet den Mann holte, der die Wege der Toten kennt – ein Behältnis, ein Siegel, ein Namensstein. Dann war Tharok nicht zufällig dort, sondern wegen des Artefakts. Und: Wer war vor Nebetah da, und hat derjenige auch die fehlenden Seiten aus Tharoks Buch gerissen?\n\nNoGo: beim Ausbauen keine nerubischen Teile und keine Spinnen. Ghule, Skelette, Abscheulichkeiten und eingefrorene Kultisten tragen den Ort.",
  note: "Neuer Eintrag (14.12.2026). Eigene Erfindung für unsere Kampagne, deshalb ohne Quelle. Enthält nur, was die Gruppe ohnehin weiß – Tharoks Fund steht bewusst NICHT drin. Für die Freigabe an alle geeignet.",
  sources: [] },

];
