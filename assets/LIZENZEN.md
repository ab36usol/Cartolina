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

## Historische Stadtpläne (`assets/maps/…`)

Alle Pläne stammen von Wikimedia Commons und sind **gemeinfrei** (Public Domain, Urheber seit über 100 Jahren verstorben bzw. „No known copyright restrictions“). Sie wurden einmalig heruntergeladen und für Cartolina bearbeitet: Zuschnitt auf das Kartenblatt, Bibliotheksstempel und Signaturen entfernt, Papierton angeglichen. Die Kupferstiche sind als Graustufen gespeichert, damit die App sie in verschiedenen Stilen einfärben kann.

| Datei | Plan | Quelle |
|---|---|---|
| genova1766.jpg | Giacomo Brusco: *Genova nel solo giro delle sue mura vecchie*, 1766 | https://commons.wikimedia.org/wiki/File:Mappa_Genova_1766_-_clean.jpg |
| lucca1820.jpg | *Pianta della Città di Lucca*, Kupferstich um 1820 (Bibliothèque nationale de France) | https://commons.wikimedia.org/wiki/File:Lucca_-_btv1b65000212.jpg |
| lucca1720.jpg | *Pianta della Città di Lucca divisa in Parrocchie*, koloriert, um 1720 (BnF) | https://commons.wikimedia.org/wiki/File:Pianta_della_Citta_di_Lucca_divisa_in_Parocchie_-_btv1b531004737.jpg |
| spezia1893.jpg | *Golfo della Spezia*, aus Baedeker, *Italy – Northern Italy*, 1893 | https://commons.wikimedia.org/wiki/File:Italy-_a_handbook_for_travellers._First_Part_(Nothern_Italy)_(1893)_(14594656858).jpg |
| spezia_golf.jpg | *Especia (La Spezia)*, Pl. 29, Portulan von Joseph Roux nach Jacques Ayrouard, um 1740 | https://commons.wikimedia.org/wiki/File:Pl._29._Especia_(La_Spezia)._(IA_dr_pl-29-especia-la-spezia-9742031).jpg |

Hinweis: Für La Spezia gibt es auf Commons keinen gemeinfreien Altstadtplan im engeren Sinn; die beiden Karten zeigen die Stadt am Golf mit Portovenere und Lerici.

## Historische Regionalkarten für die Übersichtsseite

### Chauchard, 18. Jh. (`assets/maps/italia_chauchard.jpg`)

| | |
|---|---|
| Karte | *Carte de la partie septentrionale de l'Italie*, par M. Chauchard, Capitaine d'Infanterie et Ingénieur Militaire; Paris, chez le S. Dezauche, 18. Jahrhundert (Kupferstich), Blatt 3 von 4 |
| Urheber | Chauchard (17..–18..), Ingenieur-Geograf; Verleger Jean-Claude Dezauche (1745?–1824) |
| Bestand | Bibliothèque nationale de France, Département Cartes et plans (btv1b53119255z) |
| Quelle | https://commons.wikimedia.org/wiki/File:Carte_de_la_partie_septentrionale_de_l%27Italie_-_Par_M._Chauchard_-_btv1b53119255z_(3_of_4).jpg |
| Lizenz | **Gemeinfrei** (Public Domain): Werk aus dem 18. Jahrhundert, Urheber seit über 100 Jahren verstorben; auf Wikimedia Commons als „Public domain“ gekennzeichnet. Originalgetreue Reproduktionen gemeinfreier Werke sind in der EU nicht geschützt (Art. 14 der Richtlinie (EU) 2019/790, in Deutschland § 68 UrhG). |
| Bearbeitung | Zuschnitt auf Ligurien bis Lucca/Pisa, verkleinert auf 2800 × 3072 Pixel, Graustufen, Papierton auf Weiß normiert – mit `scripts/build-region-maps.mjs`. Für die Lage der Stationen ist die Karte über 24 Orte georeferenziert (`src/citymaps/regions.ts`). |

### Kiepert 1883, politische Karte (`assets/maps/italia_kiepert_pol.jpg`)

| | |
|---|---|
| Karte | *Richard Kiepert's Schul-Wand-Karte der Länder Europa's*, Sechste Lieferung: *Politische Wand-Karte von Italien*, Berlin (Dietrich Reimer) 1883, Blatt 2 von 5 |
| Urheber | Richard Kiepert (1846–1915), Kartograf |
| Bestand | Bibliothèque nationale de France, Département Cartes et plans (btv1b53020885d) |
| Quelle | https://commons.wikimedia.org/wiki/File:Richard_Kiepert%27s_Schul-Wand-Karte_der_Laender_Europa%27s._Sechste_Lieferung._Politische_Wand-karte_von_Italien_-_btv1b53020885d_(2_of_5).jpg |
| Lizenz | **Gemeinfrei** (Public Domain): erschienen 1883, Urheber 1915 gestorben (Schutzfrist abgelaufen); auf Wikimedia Commons als „Public domain“ gekennzeichnet. Reproduktion nicht geschützt (Art. 14 der Richtlinie (EU) 2019/790, § 68 UrhG). |
| Bearbeitung | Zuschnitt auf Ligurien bis Florenz (Originalpixel 2300/3700, 3500 × 2600), verkleinert auf 2600 × 1931 Pixel, Farben erhalten mit leichter Tonwertspreizung – mit `scripts/build-region-maps.mjs`. Georeferenziert über 15 Ortssignaturen (`src/citymaps/regions.ts`). |

### Kiepert 1883, stumme physikalische Karte (`assets/maps/italia_kiepert_phys.jpg`)

| | |
|---|---|
| Karte | *Richard Kiepert's Schul-Wand-karte der Länder Europa's*, Fünfte Lieferung: *Stumme physikalische Wand-karte von Italien*, Berlin (Dietrich Reimer) 1883, Blatt 2 von 5 |
| Urheber | Richard Kiepert (1846–1915), Kartograf |
| Bestand | Bibliothèque nationale de France, Département Cartes et plans (btv1b530209867) |
| Quelle | https://commons.wikimedia.org/wiki/File:Richard_Kiepert%27s_Schul-Wand-karte_der_Laender_Europa%27s._F%C3%BCnfte_Lieferung_Stumme_physikalische_Wand-karte_von_Italien_-_btv1b530209867_(2_of_5).jpg |
| Lizenz | **Gemeinfrei** (Public Domain), wie oben. |
| Bearbeitung | wie die politische Karte (gleicher Ausschnitt); georeferenziert über die Ortssignaturen der stummen Karte an denselben 15 Orten. |

Geprüft, aber nicht übernommen: *Carte d'Italie contenant la république de Gênes …* von Guillaume-Nicolas Delahaye (1747, BnF, gemeinfrei) – Lucca liegt knapp jenseits des Kartenrands; *A New Map of Piedmont … and the Republic of Genoa* von John Cary (1799, gemeinfrei) – endet bei Pisa, ebenfalls ohne Lucca.
