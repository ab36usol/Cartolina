# Cartolina

![Sechs Kapitelseiten aus Cartolina: Skizzenbuch, Krimi-Pinnwand, Briefmarke, Unterwasser, Speisekarte und Kofferaufkleber](Beispiele/00_Titelbild.webp)

Lokale Web-App für kreative Kapitelseiten im CEWE-Fotobuch, z. B. „Tag 3 · Cinque Terre“. Vorausgefüllt ist eine 11-tägige Reise durch Ligurien und die Toskana.

- Läuft komplett **offline**: keine CDNs, keine Online-Schriften, keine Karten- oder KI-Dienste. Eine Content-Security-Policy mit `connect-src 'none'` blockiert Netzwerkzugriffe.
- 19 Layouts, 91 selbst gezeichnete Motive, Mini-Karte (Natural Earth), 8 Farbpaletten, 3 Schrift-Sets. Neu: Briefmarke, Zugfahrkarte, Polaroid-Collage, Majolika-Fliesen, Speisekarte, Reiseführer, Wegweiser, Kofferaufkleber und eine Krimi-Pinnwand mit roter Schnur, die verschobenen Zetteln folgt.
- **Format pro Seite:** Das Format oben in der Kopfzeile gilt immer nur für die angezeigte Seite (z. B. ein Tag hochkant, einer als Doppelseite). „Für alle Seiten“ macht es zum Standard. Das Format gehört zum Design und wird mitgespeichert.
- Motive, Texte, Schilder, Stempel und Karten per Drag & Drop in der Vorschau verschieben, skalieren und drehen. Beliebig viele Motive pro Seite: Zusätzliche werden automatisch an freie Stellen gesetzt.
- **Stadtplan mit Route:** historische, gemeinfreie Stadtpläne von Genua (1766), Lucca (1720/1820) und La Spezia (um 1740/1893) in sechs Stilen. Route per Klick in die Karte setzen; nach „Route beenden“ erscheint eine schöne Linie (gestrichelt, durchgezogen oder als Fußspuren) mit nummerierten Stopps.
- **Erfolge:** kleine Abzeichen-Grafiken in vier Stilen (Buchmalerei, Medaille, Wachssiegel, Majolika-Fliese), einzeln als transparentes PNG oder gesammelt auf einer eigenen Fotobuch-Seite.
- **Mehrere Designs pro Tag:** benannte Varianten anlegen, duplizieren und wechseln. Jedes Design merkt sich Layout, Farben, Schrift, Motive und alle Verschiebungen.
- **Projektordner:** 💾 Speichern (Strg+S) schreibt das Projekt als lesbare JSON-Dateien in einen Ordner, eine Datei pro Tag und Design, Fotos als Bilddateien. Beim Start öffnest du den Ordner wieder und alles erscheint genau wie gespeichert. Direktes Schreiben in Chrome und Edge, in anderen Browsern als ZIP mit gleicher Struktur.
- Export als PNG mit 300 dpi oder alle Seiten als ZIP.

## Schnellstart

- **Windows:** Doppelklick auf `Start.bat`. Voraussetzung ist [Node.js](https://nodejs.org/de).
- **Ohne Installation:** `dist/Cartolina.html` im Browser öffnen.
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

## Lizenzen

Die Schriften kommen von Google Fonts (SIL OFL 1.1, Special Elite unter Apache 2.0). Die Länderumrisse stammen von Natural Earth (Public Domain). Details stehen in [assets/LIZENZEN.md](assets/LIZENZEN.md).
