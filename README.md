# Cartolina

[![CI](https://github.com/ab36usol/Cartolina/actions/workflows/ci.yml/badge.svg)](https://github.com/ab36usol/Cartolina/actions/workflows/ci.yml) [![Im Browser öffnen](https://img.shields.io/badge/App-im%20Browser%20%C3%B6ffnen-2f6f8f)](https://ab36usol.github.io/Cartolina/)

![Sechs Kapitelseiten aus Cartolina: Skizzenbuch, Krimi-Pinnwand, Briefmarke, Unterwasser, Speisekarte und Kofferaufkleber](Beispiele/00_Titelbild.webp)

> **In short (English):** [Open in the browser](https://ab36usol.github.io/Cartolina/). Cartolina is an offline web app (TypeScript, Vite, Canvas) that generates decorative chapter pages for printed photo books – 19 layouts, over 90 hand-drawn vector motifs, historic city maps with routes, and per-page formats. It runs entirely locally: no CDNs, no network access (enforced by a Content Security Policy). The code is covered by unit tests (Vitest), pixel-exact visual regression tests and an end-to-end test (Playwright), all run in GitHub Actions.

Lokale Web-App für kreative Kapitelseiten im CEWE-Fotobuch, z. B. „Tag 3 · Cinque Terre“. Vorausgefüllt ist eine 11-tägige Reise durch Ligurien und die Toskana.

- Läuft komplett **offline**: keine CDNs, keine Online-Schriften, keine Karten- oder KI-Dienste. Eine Content-Security-Policy mit `connect-src 'none'` blockiert Netzwerkzugriffe.
- 19 Layouts, 113 selbst gezeichnete Motive, Mini-Karte (Natural Earth), 8 Farbpaletten, 3 Schrift-Sets. Neu: Briefmarke, Zugfahrkarte, Polaroid-Collage, Majolika-Fliesen, Speisekarte, Reiseführer, Wegweiser, Kofferaufkleber und eine Krimi-Pinnwand mit roter Schnur, die verschobenen Zetteln folgt.
- **Format pro Seite:** Das Format oben in der Kopfzeile gilt immer nur für die angezeigte Seite (z. B. ein Tag hochkant, einer als Doppelseite). „Für alle Seiten“ macht es zum Standard. Das Format gehört zum Design und wird mitgespeichert.
- Motive, Texte, Schilder, Stempel und Karten per Drag & Drop in der Vorschau verschieben, skalieren und drehen. Jedes Layout merkt sich seine eigenen Anpassungen, ein Layoutwechsel verwirft also nichts. Beliebig viele Motive pro Seite: Zusätzliche werden automatisch an freie Stellen gesetzt. Eigene Fotos und Grafiken (PNG/JPG) lassen sich als weitere Motive hochladen und landen im Projektordner unter `eigene-motive/`.
- **Übersichtsseite mit historischer Karte:** wahlweise schlichte Umrisskarte oder eine von drei georeferenzierten, gemeinfreien Karten von Ligurien bis Lucca (Kupferstich 18. Jh., Kiepert 1883 politisch und physikalisch) in sechs Stilen; Marker und Motive passen sich im Kupferstich-Stil an.
- **Stadtplan mit Route:** historische, gemeinfreie Stadtpläne von Genua (1766), Lucca (1720/1820) und La Spezia (um 1740/1893) in sechs Stilen. Route per Klick in die Karte setzen; nach „Route beenden“ erscheint eine schöne Linie (gestrichelt, durchgezogen oder als Fußspuren) mit nummerierten Stopps.
- **Erfolge:** kleine Abzeichen-Grafiken in vier Stilen (Buchmalerei, Medaille, Wachssiegel, Majolika-Fliese), einzeln als transparentes PNG oder gesammelt auf einer eigenen Fotobuch-Seite.
- **Eigene Layouts:** PNG, JPG oder SVG als Hintergrund bzw. Rahmen hochladen. In SVG-Dateien bestimmen benannte Platzhalter (`titel`, `motiv-1`, `foto`, `karte` …), wo Titel, Motive, Foto und Karte stehen; eine Muster-SVG liegt bei. SVGs werden beim Hochladen von Skripten und externen Verweisen bereinigt. Gespeichert im Projektordner unter `eigene-layouts/`.
- **Motiv-Studio:** ein einzelnes Motiv oder Abzeichen mit eigener Palette, Hintergrund (auch transparent) und eigenen Texten in zwölf Schriften gestalten. Motiv und Texte sind verschieb-, dreh- und skalierbar. Herunterladen als PNG oder JPG in wählbarer Auflösung (bis 4096 px) und Seitenverhältnis. Das Fotobuch bleibt davon unberührt.
- **Mehrere Designs pro Tag:** benannte Varianten anlegen, duplizieren und wechseln. Jedes Design merkt sich Layout, Farben, Schrift, Motive und alle Verschiebungen.
- **Projektordner:** 💾 Speichern (Strg+S) schreibt das Projekt als lesbare JSON-Dateien in einen Ordner, eine Datei pro Tag und Design, Fotos als Bilddateien. Beim Start öffnest du den Ordner wieder und alles erscheint genau wie gespeichert. Direktes Schreiben in Chrome und Edge, in anderen Browsern als ZIP mit gleicher Struktur.
- **Texte direkt bearbeiten:** jeden Text der Seite per Klick in der Vorschau ändern – auch Preise, Kilometer oder Speisen der Layouts. Titel und Untertitel bleiben mit der Tabelle synchron.
- **Druckprüfung:** warnt vor Texten am Rand oder im Falz, überlappenden Texten, angeschnittenen Motiven und zu kleinen Fotos – laufend und vor dem Export.
- **Komfort:** Rückgängig/Wiederholen für alle Änderungen, Seitenübersicht aller Seiten, große Vorschau ohne Seitenleiste, dunkles Erscheinungsbild, Stil auf andere Tage übertragen, Farbpalette und Anpassungen pro Layout, automatisches Speichern, Aufnahmedatum und GPS aus Fotos übernehmen.
- Export als PNG mit 300 dpi oder alle Seiten als ZIP.

## Technische Highlights

- **TypeScript (strict), Vite, Canvas 2D – ohne Laufzeit-Abhängigkeiten.** Alle 19 Layouts, 92 Motive (als Vektor-Pfade im Code), Texturen und die Mini-Karte werden selbst gezeichnet; Vorschau und 300-dpi-Export nutzen dieselbe Render-Funktion.
- **Wirklich offline:** `npm run build` erzeugt eine einzige HTML-Datei (Schriften, Karten und Code eingebettet). Eine Content-Security-Policy mit `connect-src 'none'` und SHA-256-Hashes für das Inline-Skript verhindert jeden Netzwerkzugriff.
- **Deterministisches Rendering:** Ein Zufallsgenerator mit Seed macht jede Variante reproduzierbar – Grundlage für pixelgenaue Tests.
- **Interaktion auf dem Canvas:** Beim Rendern wird jedes Element mit Lage und Transformation erfasst. Darauf bauen Drag & Drop (verschieben, skalieren, drehen), das Bearbeiten von Texten per Klick und die Druckprüfung auf.
- **Speicherformat:** lesbare JSON-Dateien pro Tag und Design im Projektordner (File System Access API, sonst ZIP mit eigenem ZIP-Leser/-Schreiber), mit Migration älterer Versionen.
- **Tests:** `npm test` (Vitest: Modell, Migration, Speicherformat Byte für Byte, EXIF-Leser …), `npm run test:visual` (Playwright: 67 Ansichten pixelgenau gegen Referenzbilder je Betriebssystem), `npm run test:e2e` (Bedienung im Browser, Export, Projektordner über OPFS). Die GitHub Action prüft jeden Push und veröffentlicht danach auf GitHub Pages.

## Schnellstart

- **Im Browser öffnen:** [ab36usol.github.io/Cartolina](https://ab36usol.github.io/Cartolina/) – ohne Installation. Nach dem Laden läuft alles lokal, Projekte und Fotos verlassen den Rechner nicht.
- **Windows:** Doppelklick auf `Start.bat`. Voraussetzung ist [Node.js](https://nodejs.org/de) ab Version 22.12 (aktuelle LTS-Version).
- **Ohne Installation:** `dist/Cartolina.html` im Browser öffnen. Die Datei gibt es auch als Download unter [Releases](https://github.com/ab36usol/Cartolina/releases).
- **Entwicklung:** `npm install`, dann `npm run dev`. Die Offline-Einzeldatei erzeugst du mit `npm run build`.

Ausführliche Anleitung: [ANLEITUNG.md](ANLEITUNG.md).

## Galerie

<p>
<a href="Beispiele/00_Unsere-Reise.webp"><img src="Beispiele/00_Unsere-Reise.webp" width="32%" alt="Übersichtsseite mit Karte der ganzen Reise"></a>
<a href="Beispiele/Layout_Fahrkarte.webp"><img src="Beispiele/Layout_Fahrkarte.webp" width="32%" alt="Layout Zugfahrkarte"></a>
<a href="Beispiele/Layout_Reisefuehrer.webp"><img src="Beispiele/Layout_Reisefuehrer.webp" width="32%" alt="Layout Reiseführer"></a>
<a href="Beispiele/Tag05_Carrara.webp"><img src="Beispiele/Tag05_Carrara.webp" width="32%" alt="Layout Reisepass-Stempel"></a>
<a href="Beispiele/Layout_Fliesen.webp"><img src="Beispiele/Layout_Fliesen.webp" width="32%" alt="Layout Majolika-Fliesen"></a>
<a href="Beispiele/Layout_Wegweiser.webp"><img src="Beispiele/Layout_Wegweiser.webp" width="32%" alt="Layout Wegweiser"></a>
<a href="Beispiele/Tag01_Anreise.webp"><img src="Beispiele/Tag01_Anreise.webp" width="32%" alt="Layout Roadtrip"></a>
<a href="Beispiele/Layout_Polaroid.webp"><img src="Beispiele/Layout_Polaroid.webp" width="32%" alt="Layout Polaroid-Collage"></a>
<a href="Beispiele/Erfolge-Stile.webp"><img src="Beispiele/Erfolge-Stile.webp" width="32%" alt="Erfolge-Abzeichen in vier Stilen"></a>
</p>

Alle Beispielseiten liegen in [`Beispiele/`](Beispiele/), dazu die [Motiv-Übersicht](Beispiele/Motiv-Uebersicht.webp). Die Vorschaubilder sind verkleinert (1600 px, WebP) und werden mit `npm run previews` direkt aus der App erzeugt.

## Tests

| Befehl | Was wird geprüft |
|---|---|
| `npm test` | Unit-Tests (Vitest): Datenmodell, Migration alter Projektstände, Seitenformate, Speichern und Laden im Projektordner (Byte für Byte gegen das heutige Format, Round-Trip über Ordner und ZIP), Motiv-Bibliothek |
| `npm run test:visual` | Visuelle Regressionstests (Playwright, Chromium): 67 Ansichten – alle Layouts, alle Seiten der Beispielreise, Formate, Paletten, Schrift-Sets, Stadtplan-Stile, Erfolge – werden über die Test-Ansicht gerendert und Pixel für Pixel mit Referenzbildern verglichen |
| `npm run test:e2e` | Bedienung im Browser: Tag und Layout wechseln, Motiv verschieben, Designs, Texte direkt bearbeiten, Export als PNG, JPG und ZIP, Erfolge, Stadtplan-Route, Pinnwand-Schnur, Speichern im Projektordner (inkl. Warnung bei Änderungen aus einem anderen Tab); dazu die Migration eines alten Reiseplans mit echtem Rendering |
| `npm run lint` | ESLint (empfohlene Regeln von ESLint und typescript-eslint) |
| `npm run previews` | Erzeugt die Vorschaubilder in `Beispiele/` neu, direkt aus der App |

Einmalig vorher: `npx playwright install chromium`. Die Browser-Tests starten den Vite-Dev-Server selbst.

**Referenzbilder** liegen je Betriebssystem in `tests/visual/__screenshots__/` (`win32` lokal, `linux` für GitHub Actions), weil sich die Schriftglättung unterscheidet. Ändert sich das Aussehen bewusst:
- lokal: `npm run test:visual -- --update-snapshots` (und `npm run test:e2e -- --update-snapshots`)
- für Linux: auf GitHub unter *Actions → CI → Run workflow* den Haken „Referenzbilder für Linux neu erzeugen“ setzen, das Artefakt `referenzbilder-linux` herunterladen und nach `tests/visual/__screenshots__/linux/` entpacken.

**Test-Ansicht:** Mit Hash-Parametern zeigt die App statt der Oberfläche nur eine gerenderte Seite, z. B. `#page=3&layout=stempel&dpi=100&seed=5` (weitere Parameter in `src/debug.ts`). Darauf bauen die visuellen Tests und `npm run previews` auf.

Die GitHub Action (`.github/workflows/ci.yml`) führt bei jedem Push und Pull Request Typprüfung, Unit-Tests, visuelle Tests, E2E-Test und Build aus und lädt bei Fehlern die Diff-Bilder als Artefakt hoch. Ist sie auf `main` grün, veröffentlicht `.github/workflows/pages.yml` den frischen Build auf GitHub Pages. Ein Tag wie `v1.1.0` erzeugt über `.github/workflows/release.yml` ein Release mit der Offline-Einzeldatei.

## Projektstruktur

```
src/
  main.ts            Einstieg: Schriften laden, App oder Test-Ansicht starten
  debug.ts           Test-Ansicht (#page=…, #zoom=…, #erfolge=…)
  model.ts           Datenmodell: Projekt, Tage, Design-Varianten, Seiten, Beispielreise
  migrate.ts         Migration älterer Projektstände
  formats.ts         Seitenformate und Umrechnung in Pixel
  preflight.ts       Druckprüfung (Ränder, Falz, Überlappungen, Fotoauflösung)
  exif.ts            Aufnahmedatum und GPS aus Fotos lesen
  version.ts         Versionsanzeige
  ui/                Oberfläche: app.ts (Zustand, Grundgerüst) und thematische Module
                     (Tabelle, Inspektor, Format, Vorschau, Drag & Drop, Texte bearbeiten,
                     Druckprüfung, Seitenübersicht, Rückgängig, Stil übertragen, Designs,
                     Stadtplan-Route, Pinnwand-Schnüre, Erfolge, Export, Projektordner …)
  render/            Rendering auf Canvas: page.ts, Text, Texturen, Mini-Karte
    layouts/         ein Modul pro Layout, dazu gemeinsame Bausteine (common.ts, kit.ts)
  motifs/            Motiv-Bibliothek (library.ts + bibliothek/), Zeichnen und Platzieren
  achievements/      Erfolge-Abzeichen in vier Stilen
  citymaps/          historische Stadtpläne und Kartenstile
  storage/folder.ts  Projektordner: Speichern und Laden (File System Access API oder ZIP)
  export/            PNG-/JPG-Export mit 300 dpi, ZIP
tests/
  unit/              Vitest
  visual/            Playwright: Referenzbilder je Betriebssystem
  e2e/               Playwright: Bedienung der App
  fixtures/          gespeicherte Projekte im heutigen und in älteren Formaten
scripts/             build-previews.mjs (Vorschaubilder), build-geo.mjs (Länderumrisse)
assets/              Schriften, historische Karten, Lizenzen
dist/Cartolina.html  Offline-Einzeldatei (npm run build)
```

## Entstehung und Arbeitsweise mit KI

> ✏️ **PLATZHALTER – dieser Abschnitt wird noch von mir geschrieben.** Die Stichpunkte unten sind nur die Gliederung.

### Werkzeuge

> ✏️ PLATZHALTER: Welche KI-Werkzeuge und Modelle wurden wofür eingesetzt?

### Arbeitsweise

> ✏️ PLATZHALTER: Wie lief die Zusammenarbeit ab (Aufgaben formulieren, Pläne prüfen, kleine Schritte, Commits)?

### Wie die Ergebnisse geprüft wurden

> ✏️ PLATZHALTER: Manuelle Prüfung, Tests, Referenzbilder, Code-Review …

### Wo die KI danebenlag

> ✏️ PLATZHALTER: Konkrete Beispiele für Fehler oder Irrwege und wie sie aufgefallen sind.

## Lizenzen

Die Schriften kommen von Google Fonts (SIL OFL 1.1, Special Elite unter Apache 2.0). Die Länderumrisse stammen von Natural Earth (Public Domain). Details stehen in [assets/LIZENZEN.md](assets/LIZENZEN.md).
