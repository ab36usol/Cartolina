# Lizenzen der mitgelieferten Daten

Alle Dateien wurden einmalig beim Einrichten heruntergeladen und liegen lokal im Projekt.
Die App lädt zur Laufzeit nichts aus dem Internet.

## Schriften (`assets/fonts/…`)

Quelle: Google-Fonts-Repository, https://github.com/google/fonts. Die Lizenzdatei liegt jeweils im Ordner der Schrift.

| Schrift | Datei(en) | Lizenz |
|---|---|---|
| Great Vibes | GreatVibes-Regular.ttf | SIL Open Font License 1.1 (OFL.txt) |
| Allura | Allura-Regular.ttf | SIL Open Font License 1.1 |
| Playfair Display (+ Italic) | PlayfairDisplay-VF.ttf, PlayfairDisplay-Italic-VF.ttf | SIL Open Font License 1.1 |
| DM Serif Display (+ Italic) | DMSerifDisplay-Regular.ttf, DMSerifDisplay-Italic.ttf | SIL Open Font License 1.1 |
| Cormorant Garamond Italic | CormorantGaramond-Italic-VF.ttf | SIL Open Font License 1.1 |
| Abril Fatface | AbrilFatface-Regular.ttf | SIL Open Font License 1.1 |
| Bebas Neue | BebasNeue-Regular.ttf | SIL Open Font License 1.1 |
| Josefin Sans | JosefinSans-VF.ttf | SIL Open Font License 1.1 |
| Caveat | Caveat-VF.ttf | SIL Open Font License 1.1 |
| Amatic SC | AmaticSC-Regular.ttf, AmaticSC-Bold.ttf | SIL Open Font License 1.1 |
| Special Elite | SpecialElite-Regular.ttf | **Apache License 2.0** (LICENSE.txt), ebenfalls frei nutzbar |

Variable Schriften wurden nur umbenannt (`[wght]` → `-VF`) und nicht verändert.

## Länderumrisse (`src/data/countries.json`)

- Quelle: **Natural Earth**, „Admin 0 – Countries“, Maßstab 1:50m, https://www.naturalearthdata.com/
- Lizenz: **Public Domain**
- Bearbeitung: Ausschnitt Italien mit Nachbarländern, vereinfacht (Douglas-Peucker) und auf 3 Nachkommastellen gerundet, mit `scripts/build-geo.mjs`.

## Motive

Alle Motive wurden für dieses Projekt selbst gezeichnet (`src/motifs/library.ts`).
