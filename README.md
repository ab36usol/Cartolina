# Cartolina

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

Ausführliche Anleitung: [ANLEITUNG.md](ANLEITUNG.md). Beispiel-Exporte liegen in [`Beispiele/`](Beispiele/).

## Lizenzen

Die Schriften kommen von Google Fonts (SIL OFL 1.1, Special Elite unter Apache 2.0). Die Länderumrisse stammen von Natural Earth (Public Domain). Details stehen in [assets/LIZENZEN.md](assets/LIZENZEN.md).
