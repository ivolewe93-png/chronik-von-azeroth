# Chronik von Azeroth

Privates Kampagnen-Wiki für unsere World-of-Warcraft-D&D-Runde, mit DM-Dashboard.
Läuft kostenlos bei Cloudflare: **Pages** (Website), **D1** (Datenbank) und eigene Anmeldung mit E-Mail und Passwort.

## Was die Seite kann

**Für Spielende**
- Konto mit E-Mail und Passwort; angemeldet bleibt man 30 Tage. Passwort vergessen: Die Spielleitung erzeugt unter „Spielende“ ein neues
- Einstieg in drei Schritten:
  1. „Willkommen in Azeroth“
  2. die Geschichte der Welt und beider Bündnisse, am Ende die Wahl zwischen Horde und Allianz
  3. das Spielerprofil mit Name, Volk, Klasse und Stufe als Pflichtangaben, dazu der optionale Charakter-Helfer mit Werten, Hintergrund, Sprachen und Geschichte

  Danach wartet man auf die Freigabe durch die Spielleitung.
- Wiki mit allen freigegebenen Einträgen, Suche und Kategorien
- „Mein Charakter“: Stufe und alle Angaben ändern, Zusammenfassung für den Papierbogen, eigene Notizen; alles druckbar
- „Azeroth“: die Geschichte der Welt jederzeit nachlesen
- Auf dem Handy ein aufklappbares Menü

**Für die Spielleitung (DM)**
- **Übersicht:** wartende Konten, aktive Spielende, Kampagnenfortschritt, zuletzt bearbeitete Einträge
- **Einträge:** Editor mit Live-Vorschau, geheimer DM-Notiz und Sichtbarkeit
  - **Bilder:** Hochladen per Auswahl, Ziehen oder Einfügen aus der Zwischenablage. Große Bilder werden automatisch verkleinert. Jedes Bild kann in den Text gesetzt oder als Titelbild gewählt werden. Spielende sehen ein Bild nur, wenn sie den Eintrag sehen dürfen.
  - **Vorlagen** für Persönlichkeiten, Orte, Gegenstände, Geschichte, Fraktionen und Sessions
  - Nur DM (Entwurf)
  - Für alle Spielenden
  - Mit einem Kapitel freischalten
  - Nur ausgewählte Spielende, oder einzelne Personen zusätzlich vorab
- **Kapitel:** den Kampagnenablauf anlegen und Kapitel freischalten. Alle verknüpften Einträge werden dann auf einen Schlag sichtbar.
- **Spielende:** Konten freigeben oder sperren, Charakter und Notizen ansehen, private DM-Notizen pro Person, Einträge nur für eine Person freigeben
- **Vorschau:** die Chronik genau so sehen, wie eine bestimmte Person sie sieht
- **Sicherung:** alle Daten als JSON-Datei herunterladen

**Sicherheit:** Was Spielende sehen dürfen, entscheidet der Server, nicht der Browser. DM-Notizen und verborgene Einträge verlassen die Datenbank nur, wenn die Spielleitung sie abruft. Jede Anfrage braucht eine gültige Sitzung. Passwörter liegen nur als PBKDF2-Hash mit Salz in der Datenbank, Sitzungen nur als Hash ihres Tokens. Das Cookie ist HttpOnly, Secure und SameSite=Lax. Nach 10 Fehlversuchen ist eine Adresse 15 Minuten gesperrt. Die DM-Adresse lässt sich nur einmal einrichten (unter „Anmelden → Spielleitung: Zugang zum ersten Mal einrichten“), solange für sie kein Passwort existiert; der Export enthält keine Passwörter.

---

## Einrichtung (einmalig, ca. 30–45 Minuten)

### 1. Code auf GitHub
1. Lege auf github.com ein **privates** Repository an, z. B. `chronik-von-azeroth` (leer, ohne README).
2. Lade den Inhalt dieses Ordners hoch: entweder lässt du das Claude erledigen (GitHub in claude.ai unter Einstellungen → Konnektoren verbinden) oder du nutzt auf GitHub „Add file → Upload files“.

### 2. Website bei Cloudflare Pages
1. Kostenloses Konto auf cloudflare.com anlegen.
2. **Workers & Pages → Erstellen → Pages → Mit Git verbinden** (engl. *Create → Pages → Connect to Git*) und das Repository auswählen.
3. Build-Einstellungen:
   - Framework-Voreinstellung: **Keine**
   - Build-Befehl: *leer lassen*
   - Ausgabeverzeichnis: **`public`**
4. **Speichern und bereitstellen.** Die Adresse sieht dann so aus: `https://azeroth-kampagne.pages.dev`.

### 3. Datenbank (D1)
1. **Speicher & Datenbanken → D1 → Datenbank erstellen** (engl. *Storage & Databases → D1 → Create*), Name z. B. `azeroth`.
2. Im Pages-Projekt: **Einstellungen → Bindungen → Hinzufügen → D1-Datenbank** (engl. *Settings → Bindings → Add → D1 database*)
   - Variablenname: **`DB`**
   - Datenbank: `azeroth`

   Die Tabellen legt die Seite beim ersten Aufruf selbst an.

### 4. Anmeldung
Die Seite hat eine eigene Anmeldung mit E-Mail und Passwort. Spielende legen ihr Konto im Einstieg selbst an.

**Spielleitung:** Die Adresse aus `DM_EMAIL` kann nicht über „Konto anlegen“ registriert werden. Das Passwort legst du einmal unter **Konto** fest, solange du noch über Cloudflare Access angemeldet bist. Danach kannst du Access abschalten: in Zero Trust die Anwendung *Chronik von Azeroth* löschen oder ihre Richtlinie auf **Umgehen** (Bypass) stellen.

Optional, als zusätzliche Schranke vor der ganzen Seite: Cloudflare Access (unten). Ist Access aktiv, gilt dessen Anmeldung weiterhin.

#### Optional: Cloudflare Access
1. Im Cloudflare-Dashboard **Zero Trust** öffnen, einen Teamnamen wählen (z. B. `ivo-azeroth`) und den **Free-Plan** nehmen.
2. **Einstellungen → Authentifizierung → Anmeldemethoden → Hinzufügen → One-time PIN** (engl. *Settings → Authentication → Login methods*).
3. **Access → Anwendungen → Anwendung hinzufügen → Self-hosted** (engl. *Access → Applications → Add an application*):
   - Name: `Chronik von Azeroth`
   - Domain: `azeroth-kampagne.pages.dev`. Füge eine zweite Domain `*.azeroth-kampagne.pages.dev` hinzu, damit auch Vorschau-Versionen geschützt sind.
   - Richtlinie: **Zulassen**, Einschließen: **Jeder** (Everyone). Jede E-Mail-Adresse kann so einen Code anfordern und ein Konto anlegen; sehen kann sie erst etwas, wenn du sie freigibst.

     Strenger geht es mit „Einschließen: E-Mails“ und den Adressen deiner Spielenden.
4. Nach dem Speichern zeigt die Anwendung unter **Übersicht** das **Application Audience (AUD) Tag**. Kopiere es.

### 5. Einstellungen der Seite
Im Pages-Projekt unter **Einstellungen → Variablen und Geheimnisse** (engl. *Settings → Variables and Secrets*, Produktion) eintragen:

| Name | Wert |
|---|---|
| `DM_EMAIL` | deine E-Mail-Adresse (mehrere durch Komma getrennt) |
| `ACCESS_TEAM_DOMAIN` | dein Teamname, z. B. `ivo-azeroth` |
| `ACCESS_AUD` | das AUD-Tag aus Schritt 4 |
| `AUTO_APPROVE` | *optional:* `1`, wenn neue Konten ohne Freigabe sofort aktiv sein sollen |

Danach unter **Bereitstellungen** die letzte Bereitstellung **erneut ausführen**, damit die Einstellungen greifen.

### 6. Testen
1. Öffne die Adresse, gib deine E-Mail ein und dann den Code aus dem Postfach. Du landest in der **DM-Übersicht**.
2. Öffne die Seite in einem privaten Fenster mit einer zweiten E-Mail-Adresse, lege ein Konto an und gib es in der Übersicht frei.

---

## Sessions mit Claude vor- und nachbereiten
1. Du planst im Chat mit Claude eine Session oder fasst eine gespielte zusammen.
2. Claude trägt die fertigen Einträge in `src/inbox.js` ein und lädt sie auf GitHub hoch. Das können Sessions, NPCs, Orte oder Gegenstände sein, jeweils mit Text für Spielende und geheimer DM-Notiz.
3. Nach etwa einer Minute erscheinen sie im DM-Dashboard unter **Posteingang**. Dort übernimmst oder verwirfst du sie.

Übernommene Einträge sind zuerst nur für dich sichtbar. Wird ein Eintrag später überarbeitet, erhöht Claude die `version`. Er erscheint dann als „aktualisiert“, und deine Sichtbarkeit, Freigaben und Bilder bleiben erhalten. Die Datei wird nur auf dem Server gelesen, Spielende kommen nicht an sie heran.

## Updates
- **Inhalte** (Einträge, Kapitel, Freigaben) änderst du im DM-Dashboard. Sie sind sofort live.
- **Programm-Änderungen** landen im GitHub-Repository. Cloudflare veröffentlicht jede Änderung am Hauptzweig automatisch innerhalb von etwa einer Minute.

## Sicherung
DM-Übersicht → **Sicherung herunterladen** speichert alle Texte und Einstellungen als JSON-Datei. Die Bilder selbst sind darin nur aufgelistet. Eine vollständige Sicherung mit Bildern liefert die Adresse `/api/dm/export?images=1`.

## Lokal testen (für Entwicklung)
Node.js 22 oder neuer:
```
npm test                    # Rechte- und Logiktests
node test/dev-server.mjs    # Testserver auf http://localhost:8788 (Anmeldung über Cookie test_email)
```

## Design selbst gestalten
Unter **DM → Design** stellt die Spielleitung Schriften, Farben (mit Vorlagen), Textgröße, Eckenrundung, den Namen der Seite sowie ein Hintergrund- und ein Kopfbild ein. Die Änderung ist sofort als Vorschau zu sehen und gilt nach „Speichern“ für alle. Gespeichert wird in der Tabelle `settings`; der Server lässt nur geprüfte Werte durch (Farbcodes, Schriftnamen aus Buchstaben, Zahlen in festen Grenzen).

## Bereich der Spielenden
Nach der Freigabe landen Spielende auf **Mein Abenteuer** mit Symbolen für:
- **Charakter:** Charakterbogen als Übersicht, darunter „Charakter bearbeiten“ und eigene Informationen.
- **Inventar:** Gegenstände mit Anzahl (+/−), Art, Notiz und „angelegt“.
- **Berufe:** bis zu 8 Berufe mit Rang. Rezepte sind Einträge der Kategorie **Rezepte** (Beruf, Rang, Ergebnis, Menge, Zutaten). Die Zutaten werden mit dem Inventar abgeglichen; „Herstellen“ zieht sie ab und legt das Ergebnis ins Inventar.
- **Reisetagebuch:** freigegebene Orte, Begegnungen (freigegebene Persönlichkeiten und eigene Verbindungen) und eigene Tagebucheinträge.
- **Verbindungen:** selbst eingetragene Personen mit Beziehung, Ort und Notiz, optional mit einer Persönlichkeit im Wiki verknüpft („Als Verbindung merken“ im Eintrag).

Die Daten liegen in der Tabelle `pdata` und gehören nur der jeweiligen Person; die Spielleitung sieht sie im Spielerprofil.

## Texte selbst ändern
Unter **DM → Texte** hat jede Seite einen Fließtext und nur wenige kurze Felder (Überschrift, Frage, Knopf): Anmeldung, Willkommen, Geschichte, Text vor den Fraktionen, Allianz, Horde, Die Wahl, Warteseite, Seite Azeroth, Fußzeile. Im Fließtext beginnt `## Überschrift` einen neuen Abschnitt bzw. ein neues Kapitel; dadurch lassen sich Kapitel frei hinzufügen, entfernen und umsortieren. Formatierung wie in Einträgen (Absätze, **fett**, *kursiv*, Listen, Zitate). Standardtexte in `public/texts.js` (aus `public/data/story.js`); eigene Fassungen in `settings` (Schlüssel `texts`), als reiner Text gespeichert und öffentlich abrufbar.

## Musik (nur Spielleitung)
Unter **DM → Musik** legt die Spielleitung Gebiete mit YouTube-Links an (Video oder Playlist, gruppierbar, sortierbar). Ein Klick spielt das Gebiet ab; der kleine Player unten rechts bleibt beim Seitenwechsel stehen und spielt weiter. Modus „Gebiet wiederholen“ (Endlosschleife) oder „Liste durchlaufen“. Eingebettet wird über `youtube-nocookie.com`; die Liste liegt in `settings` (Schlüssel `music`) und ist nur für die Spielleitung abrufbar.

## Verknüpfte Einträge
Im Editor unter **Verknüpfte Einträge** andere Einträge auswählen, optional beschriften und sortieren. Sie erscheinen beim Eintrag als Buttons in einer eigenen Spalte „Siehe auch“ (auf dem Handy unter dem Text). Gespeichert in `entries.links`; Spielende bekommen nur Buttons zu Einträgen, die sie selbst sehen dürfen.

## Karten
Im Eintrags-Editor lässt sich jedes hochgeladene Bild mit **„Als Karte“** markieren. Spielende sehen beim Eintrag dann den Knopf **„Karte ansehen“**: Vollbild mit Zoomen (Mausrad, zwei Finger, Doppelklick, +/−) und Verschieben. Mehrere Karten pro Eintrag erscheinen als Reiter. Die Karte ist nur sichtbar, wenn der Eintrag für die Person freigegeben ist.

## Bildnachweise
Jede Seite zeigt unten den Marken- und Copyright-Hinweis zu Blizzard Entertainment und einen Link auf **Bildnachweise** (`#/bildnachweise`, auch ohne Anmeldung erreichbar). Zu jedem Bild trägt die Spielleitung die Herkunft ein (Blizzard, eigener Screenshot, Unsplash/Pexels/Pixabay, Creative Commons, selbst gemacht, andere Quelle); daraus entsteht automatisch der passende Hinweistext. Er erscheint unter dem Bild im Eintrag und auf der Seite Bildnachweise; Spielende sehen dort nur Bilder aus Einträgen, die für sie freigegeben sind.

## Aufbau
```
public/                 Website (index.html, app.js, char.js, style.css, theme.js)
public/data/            Texte und Regeldaten (Story, Völker, Klassen, Stufen)
functions/api/[[path]].js   leitet /api/... an die Server-API weiter
src/api.js              Server-API: Konten, Einträge, Kapitel, Sichtbarkeit
src/password.js         Passwörter (PBKDF2) und Sitzungs-Cookies
src/auth.js             prüft das Anmelde-Token von Cloudflare Access (optional)
src/inbox.js            Posteingang: von Claude vorbereitete Einträge
test/                   automatische Tests und lokaler Testserver
```

## Charaktererstellung (stillgelegt)
Die Charaktererstellung beim Einstieg und die Seite „Charakter“ sind abgeschaltet. Spielende landen nach der Anmeldung direkt im Wiki, ihr Banner bleibt „offen“ (die Spielleitung kann es setzen).
Wieder einschalten: in `public/app.js` `const FEATURES = { charCreator: false }` auf `true` setzen. Der gesamte Code (Einstieg, Charakterbogen, Regeldaten) ist unverändert vorhanden.

## Charakterbogen (freischaltbar)
Freischalten unter „Spielende“ (für niemanden / für alle / für einzelne) oder im Profil einer Person. Wer freigeschaltet ist, sieht auf „Mein Abenteuer“ die Kachel „Charakter“. Intern steckt dahinter der versteckte Eintrag `feature-charakter` (taucht nirgends im Wiki auf, API `dm/charfeature`).
Unter „Mein Abenteuer“ → „Charakter“ → „Charakterbogen drucken“ (bzw. für die Spielleitung im Spielerprofil) gibt es einen zweiseitigen A4-Bogen nach dem Aufbau des D&D-Bogens 2024, vorausgefüllt mit allem, was der Helfer kennt.

## Spieltisch (nur Spielleitung)
`#/dm/tisch` mit drei Reitern: Initiative-Tracker (Runden, Züge, Schaden/Heilung/temporäre TP, Zustände, Monster würfeln), Charaktere der Gruppe (Kurzwerte, Bogen, zur Initiative) und Monsterbögen (eigene Statblöcke anlegen, drucken, mehrfach in die Initiative). Gespeichert in `settings` (`tracker`, `monsters`).

## Sessions (nur Spielleitung)
`#/dm/sessions`: Sessions vorbereiten mit einem Ablauf aus Events und Encountern (Notizen, verknüpfte Wiki-Einträge, Monster, Musik). „Session starten“ öffnet den Live-Modus `#/dm/session/<id>/live`:
- links die Gruppe mit TP, RK, passiver Wahrnehmung/Nachforschung/Motiv erkennen (10 + Modifikator, per Klick anpassbar), Zuständen, Erschöpfung, Konzentration und Inspiration (gespeichert in `settings.party`, bleibt über Sessions hinweg),
- rechts der Ablauf: Event/Encounter starten, darin arbeiten (Encounter mit eingebautem Initiative-Tracker und „Kampf vorbereiten“), dann „Abschließen“ (mit kurzem Ergebnis) oder „Pausieren“.
Alles wird sofort gespeichert. Während eine Session läuft, zeigt die obere Leiste „● Live …“; darüber kommt man aus jedem Bereich zurück, der Encounter-Stand bleibt erhalten. Es läuft immer höchstens eine Session.

## Posteingang: Monsterbögen
Ein Posteingangs-Eintrag mit `type: "monster"` und `monster: {…}` landet beim Übernehmen in Spieltisch → Monster (gleiche ID wird ersetzt, eigene Notizen bleiben).

## Sprache (Deutsch/Englisch)
Oben rechts schaltet „🌐 EN/DE“ die Oberfläche um (gespeichert im Browser, gilt für Spielende und Spielleitung). `public/i18n.js` übersetzt beim Anzeigen alle Oberflächentexte anhand des Wörterbuchs `public/i18n-en.js` (Schlüssel = deutscher Text, `#` = Zahl). Eigene Inhalte bleiben unverändert: alles in `.prose` (Einträge, Notizen), Elemente mit `.ugc` (Titel, Monsterbögen) und Eingabefelder.
Neue Oberflächentexte: deutschen Text und englische Übersetzung im Wörterbuch ergänzen.

## Web-App (Installation auf dem Handy)
- `public/manifest.webmanifest` + Symbole in `public/icons/`: Die Seite lässt sich auf Android (Chrome: Knopf „📲 App installieren“ oben rechts oder Menü → „App installieren“) und am PC installieren; auf dem iPhone über Teilen → „Zum Home-Bildschirm“.
- `functions/sw.js.js` liefert den Service Worker (`src/sw.js`) aus. Seine Version ist der Git-Commit des Deployments (`CF_PAGES_COMMIT_SHA`). Nach jedem Push erkennen alle Geräte die neue Version beim nächsten Öffnen (oder spätestens nach 15 Minuten) und zeigen „Neue Version verfügbar – Jetzt aktualisieren“. Bis dahin läuft die bisherige Version weiter.
- Daten (`/api/…`) werden nie zwischengespeichert, Inhalte sind immer aktuell. Neue Dateien der Oberfläche in `SHELL` in `src/sw.js` eintragen.

## Markierungen und Piktogramme (Einträge)
- In der Liste „Einträge“ zeigt die Spalte „Inhalt“, was ein Eintrag schon hat: Bild, Karte, Musik, DM-Notiz, Quellen, feste Verknüpfungen (blass = fehlt).
- **?** = offene Frage, **!** = Spielende sollen noch etwas mit dem Eintrag tun. Beides und alle Piktogramme sieht nur die Spielleitung (Liste, Wiki-Kacheln, oben im Eintrag). Setzen per Klick in der Liste oder im Editor unter „Markierungen“. Gespeichert in `entries.marks` (JSON).

## Notizen der Spielenden
- Spielende laden auf ihrer Startseite unter der Kachel „Notizen“ (`#/notizen`) Text und/oder ein Bild hoch; bei den Wiki-Einträgen gibt es bewusst keine Notizen. Tabelle `pnotes`, Bilder als Base64, Endpunkte `/api/notes`. Sichtbar nur für die Person selbst und die Spielleitung (im Spielerprofil). Wird ein Eintrag gelöscht, bleiben die Notizen als allgemeine Notizen erhalten.

## Einträge bearbeiten (Spielleitung)
- Für die Spielleitung öffnet jeder Eintrag (`#/eintrag/…`) direkt den Editor. Änderungen werden nach kurzer Pause automatisch gespeichert (Anzeige oben rechts); beim Verlassen der Seite wird Ausstehendes sofort gespeichert. Die reine Ansicht mit Musik-Knöpfen liegt unter `#/ansicht/…`.
- „Text & Bilder“ sind beim Öffnen mit einem Schloss gesperrt (🔒) und werden per Klick entsperrt (🔓), damit nichts aus Versehen verändert wird. Neue Einträge starten entsperrt.

## Interaktive Karte (`#/karte`, `public/map.js`)
- Wie die Weltkarte im Spiel: Gebiete anklicken zoomt in die nächste Ebene, Rechtsklick oder „Hinauszoomen“ geht zurück; rechts steht immer der Wiki-Eintrag mit „Siehe auch“.
- Eine Karte ist ein Eintrag mit einem Bild „Als Karte“. Die Startkarte ist der Eintrag „Azeroth“ (oder per „Als Startkarte festlegen“).
- Spielleitung: „Karte bearbeiten“ → „Gebiet zeichnen“ (Punkte um das Gebiet klicken) oder „Ort setzen“, dann den passenden Eintrag wählen. Tabelle `map_spots` (Koordinaten als Anteile 0..1), Endpunkte `/api/map/:id` und `/api/dm/map/…`.
- Spielende sehen Gebiete, deren Eintrag nicht freigegeben ist, grau, ohne Namen und nicht anklickbar.
