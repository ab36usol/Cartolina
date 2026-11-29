# Cartolina – Anleitung

Mit Cartolina gestaltest du Kapitelseiten für dein CEWE-Fotobuch, zum Beispiel „Tag 3 · Cinque Terre“. Die App läuft komplett auf deinem Computer, ohne Internet.

---

## 1. Starten

**Variante A – mit Start.bat (empfohlen)**

1. Doppelklick auf **`Start.bat`**.
2. Beim allerersten Start werden Programmteile installiert. Nur dafür braucht es einmalig Internet, das dauert etwa eine Minute.
3. Der Browser öffnet sich mit `http://127.0.0.1:5173`. Diese Adresse liegt auf deinem eigenen Rechner, nicht im Internet.
4. Zum Beenden das schwarze Fenster schließen.

**Variante B – eine einzige Datei, ganz ohne Programm im Hintergrund**

- Doppelklick auf **`dist/Cartolina.html`**. Fertig.
- Diese Datei kannst du auch auf einen USB-Stick kopieren.
- Nach Änderungen am Programmcode erzeugst du sie mit `npm run build` neu.

> Hinweis: Variante A und B haben getrennte Browser-Sicherungen, weil der Browser sie wie zwei verschiedene Webseiten behandelt. Mit einem **Projektordner** (siehe unten) arbeitest du in beiden Varianten am selben Stand.

**Beim Start** fragt Cartolina, womit du weitermachen möchtest:

- **Zuletzt geöffnet:** öffnet den zuletzt benutzten Projektordner. Der Browser fragt einmal, ob Cartolina darauf zugreifen darf.
- **Projektordner öffnen …:** einen gespeicherten Cartolina-Ordner wählen.
- **Weiter mit dem Stand im Browser:** die automatische Sicherung, z. B. nach versehentlichem Schließen.
- **Neues Projekt:** beginnt mit der Beispiel-Reise.

---

## Projekt speichern und öffnen

Ein Projekt ist ein **Ordner** mit lesbaren JSON-Dateien. Für jeden Tag gibt es einen Unterordner und darin **eine Datei pro Design**:

```
Unsere-Reise/
  cartolina-projekt.json        Format, Übersicht, Erfolge, Motiv-Studio, alle Tage mit Texten und aktivem Design
  tage/
    Tag02_La-Spezia/
      Standard.json
      Noir-Stempel.json
    Tag03_Cinque-Terre/
      Standard.json
  fotos/
    foto_….jpg
  eigene-motive/
    Strandkorb.png              hochgeladene Bilder als eigene Motive
  eigene-layouts/
    Rahmen-Toskana.svg          hochgeladene Bilder (PNG/JPG/SVG) als eigene Layouts
```

- **💾 Speichern** (oben rechts oder **Strg + S**): Beim ersten Mal gibst du einen Projektnamen ein und wählst einen Ordner. Ist der Ordner nicht leer, legt Cartolina darin einen Unterordner mit dem Projektnamen an. Danach speichert jeder Klick direkt in diesen Ordner.
- Neben dem Knopf steht **„● ungespeichert“** oder **„✓ gespeichert“**. Bleiben Änderungen länger ungespeichert, erinnert dich ein Hinweis mit einem Speichern-Knopf. Beim Schließen des Tabs mit ungespeicherten Änderungen fragt der Browser nach.
- **Projekt ▾ → Speichern unter …** speichert eine Kopie in einen anderen Ordner (**Strg + Umschalt + S**).
- **Projekt ▾ → Automatisch speichern:** Ist ein Projektordner verbunden, speichert Cartolina eine Minute nach der letzten Änderung von selbst (Chrome und Edge). Die Einstellung gilt für diesen Browser.
- Wurde der Projektordner inzwischen an anderer Stelle gespeichert – etwa in einem zweiten Browser-Tab –, fragt Cartolina, bevor es ihn überschreibt.
- **Neues Projekt:** im Startdialog oder unter **Projekt ▾** – mit der Beispiel-Reise oder als **leeres Projekt** mit einem leeren Tag.
- Beim Öffnen wird alles genau so angezeigt, wie es gespeichert wurde: Motive, Verschiebungen, Größen, Drehungen, Farben, Schriften, Karten, Routen und Fotos.
- Kopierst du eine Design-Datei von Hand in einen Tagesordner, erscheint sie beim nächsten Öffnen als weiteres Design.
- **Firefox und Safari** dürfen nicht direkt in Ordner schreiben. Dort lädt „Speichern“ eine **ZIP-Datei** mit genau dieser Ordnerstruktur herunter. Zum Öffnen wählst du den entpackten Ordner oder **Projekt ▾ → Projekt aus ZIP öffnen**. Direktes Speichern in den Ordner klappt in **Chrome und Edge**.
- Zusätzlich sichert Cartolina jeden Schritt automatisch im Browser. Das ist nur eine Notfall-Kopie, maßgeblich ist der Projektordner.

---

## 2. Reiseplan bearbeiten

Links siehst du die **Reiseplan-Tabelle**, rechts die **Live-Vorschau**.

- **Zeile auswählen:** in die Zeile klicken. Mit **Alt + ↑ / ↓** (oder Bild↑/Bild↓) springst du zur vorigen oder nächsten Zeile.
- **Felder:** Tag, Titel/Ort, Datum, Untertitel und Land tippst du direkt in die Tabelle.
- **Koordinaten:** im Format `44.10, 9.82` (Breite, Länge). Einen Ort findest du zum Beispiel in einer Karten-App per Rechtsklick → Koordinaten kopieren. Leer lassen geht auch, dann fehlt der Ort nur auf der Karte.
- **Platzhalter:** Unterkunft, Fluss, Klamm und Kiesstrand sind als „[ORT]“ markiert, das steht in der gelben Notiz. Trag dort Name und Koordinaten ein, dann erscheinen sie auch auf den Karten.
- **Knöpfe über der Tabelle:** ＋ Zeile, Duplizieren, Löschen, ↑ ↓ (verschieben), Nach Tag sortieren.
- Jeder Schritt wird automatisch im Browser gesichert. Dauerhaft gespeichert wird mit **💾 Speichern** im Projektordner (siehe oben).

### Designs: mehrere Varianten pro Tag

Ganz oben im Detailbereich steht **Designs**. Damit legst du für einen Tag mehrere benannte Gestaltungen an und wechselst über die Auswahlliste zwischen ihnen.

- **＋ Neu:** neues Design mit gleichen Motiven, neuer Zufallsvariante und ohne Verschiebungen.
- **⧉ Duplizieren:** exakte Kopie des aktuellen Designs, z. B. um eine Farbe auszuprobieren.
- **✎** benennt das Design um, **✕** löscht es. Das letzte Design eines Tages bleibt immer erhalten.
- Ein Design merkt sich Layout, Farbpalette und eigene Farben, Schrift-Set, Variante, Motive und Vorschläge, alle Verschiebungen, Größen, Drehungen und ausgeblendeten Elemente, Mini-Karte, Stadtplan mit Route, Foto und Bildausschnitt sowie ein eigenes **Seitenformat** (siehe Abschnitt 3).
- **Ort, Datum, Untertitel, Land, Koordinaten und Notiz** gehören zum Tag und gelten für alle seine Designs.
- Hat ein Tag mehrere Designs, steht der Name des aktiven Designs in der Tabelle unter dem Layout. Exportiert wird immer das aktive Design.

**Stil übertragen:** Unter den Designs öffnet **„🎨 Stil auf andere Tage übertragen …“** einen Dialog. Dort wählst du, was übernommen wird – Farbpalette (mit eigenen Farben), Schrift-Set, Layout, Seitenformat – und auf welche Tage. Beim Layout bleiben die Handanpassungen der Zieltage pro Layout erhalten.

**Seitenübersicht:** **▦ Alle Seiten** über der Vorschau zeigt alle Seiten als kleine Vorschaubilder, jeweils mit dem Ergebnis der Druckprüfung. Ein Klick öffnet die Seite, **Esc** schließt die Übersicht.

**Große Vorschau:** **⛶ Groß** über der Vorschau blendet Tabelle und Detailbereich aus, die Seite bekommt den ganzen Platz. Sie wird dabei immer vollständig und im richtigen Seitenverhältnis gezeigt, freier Platz bleibt neutral grau. Blättern, Verschieben, Drehen und Texte bearbeiten funktionieren weiter. **✕ Verkleinern** oder **Esc** holt den linken Bereich zurück.

**Dunkles Erscheinungsbild:** Der Mond **🌙** rechts oben schaltet die Oberfläche dunkel, die Sonne **☀** wieder hell. Die Wahl merkt sich der Browser. Die Seiten des Fotobuchs behalten in beiden Modi ihre Farben, Vorschau und Export bleiben also gleich.

**Daten aus Fotos:** Lädst du bei einem Tag ein eigenes Foto hoch, liest Cartolina das **Aufnahmedatum** und die **GPS-Position** aus dem Foto (EXIF) und trägt sie ein – aber nur in leere Felder. Das passiert komplett im Browser.

### Unten im Detailbereich (für die ausgewählte Zeile)

| Bereich | Was du einstellst |
|---|---|
| **🎲 Neu würfeln** | Neue Variante desselben Layouts (Alt + W). Die Nummer daneben macht das Ergebnis wiederholbar. |
| **Layout** | Postkarte, Große Zahl, Reisepass-Stempel, Editorial, Skizzenbuch, Foto-Banner, Krimi, Unterwasser, Roadtrip, Stadtplan, Briefmarke, Zugfahrkarte, Polaroid-Collage, Majolika-Fliesen, Speisekarte, Reiseführer, Wegweiser, Kofferaufkleber, Pinnwand (Krimi) – siehe „Die Layouts im Überblick“ |
| **Schrift-Set** | Elegant · Modern · Verspielt |
| **Farbpalette** | 8 Paletten, jede Farbe einzeln änderbar, oder **🖼 Palette aus Foto** |
| **Motive** | **＋ Motive auswählen** öffnet die Bibliothek mit 113 Motiven. Ganz oben stehen die **Vorschläge für diesen Tag**, die du auch direkt unter „Vorschläge“ mit einem Klick hinzufügst. Das erste Motiv ist das Hauptmotiv. Mit ◀ rückt ein Motiv nach vorne. Du kannst beliebig viele Motive wählen: Hat das Layout keinen eigenen Platz mehr, setzt die App sie automatisch an freie Stellen. Von dort schiebst du sie per Maus zurecht. **Eigene Motive:** Unter „Eigene Motive“ lädt **＋ Bild hochladen …** eigene Fotos oder Grafiken (PNG oder JPG, auch mehrere auf einmal) als Motive hoch. Sie stehen danach in jeder Motiv-Auswahl zur Verfügung, auch für Übersicht, Erfolge und Motiv-Studio, und lassen sich verschieben, skalieren und drehen wie alle anderen. PNGs behalten ihren durchsichtigen Hintergrund. Mit ✎ benennst du ein eigenes Motiv um, mit ✕ löschst du es. Gespeichert werden sie im Projektordner unter `eigene-motive/`, bei verbundenem Ordner sofort nach dem Hochladen. Bilder, die du selbst in diesen Ordner kopierst, erscheinen beim nächsten Öffnen ebenfalls als eigene Motive. |
| **Ort & Karte** | Region (z. B. „Ligurien“), Mini-Karte an/aus, Ausschnitt (Region, Italien, automatisch), Koordinaten-Schmuckzeile |
| **Foto** | Eigenes Foto für das Layout „Foto-Banner“, mit Schiebern für den Ausschnitt |
| **Seite** | „Mit vorheriger Zeile auf einer gemeinsamen Seite“, z. B. **Tag 5 · Carrara & Lucca** |

### Elemente von Hand anordnen (Drag & Drop)

Die zufällige Anordnung ist nur der Ausgangspunkt. In der **Vorschau rechts** kannst du fast alles auf der Seite selbst platzieren, **verkleinern/vergrößern und drehen**:

- Motive und Begleitmotive
- Titel, Untertitel, „TAG 3“ samt Linien, Koordinaten und andere Texte
- Ortsschild, Wegweiser, Kilometerstein, Briefmarke, Poststempel, Reisepass-Stempel
- Akte, Stempel „STRENG GEHEIM“, Polaroid
- große Tageszahl, Karten, Legende, Ornamente

| Aktion | Wirkung |
|---|---|
| Element **anklicken und ziehen** | verschieben |
| an einer **Ecke** des blauen Rahmens ziehen | Größe ändern |
| **Mausrad** über einem Element | Größe ändern |
| am **runden Anfasser** über dem Rahmen ziehen | drehen (mit ⇧ in 15°-Schritten) |
| Taste **R** / **⇧ + R** | um 5° drehen |
| **Pfeiltasten** (mit ⇧ in größeren Schritten) | fein verschieben |
| **Entf** | ausblenden (unter „Elemente anordnen“ wieder einblendbar) |
| **Doppelklick** | dieses Element zurücksetzen – auf einem **Text**: Text bearbeiten |
| ausgewähltes Element **noch einmal auf einen Text klicken** oder **Enter** | Text bearbeiten (siehe unten) |
| **Strg + Z** / **Strg + Y** | letzten Schritt rückgängig machen / wiederherstellen – gilt für alle Änderungen (auch Texte, Farben, Layout, gelöschte Tage); Knöpfe ↶ ↷ über der Tabelle |

Liegen Elemente übereinander, wird beim Klicken das **kleinste** gewählt. Ein Motiv auf der Akte greifst du also direkt, die Akte selbst an einer freien Stelle.

Im Detailbereich unter **„Elemente anordnen“** gibt es Schieber für **Größe** und **Drehung** des gewählten Elements sowie **„Alle Anpassungen zurücksetzen“**.

- Deine Anpassungen werden gespeichert und erscheinen genauso im Export.
- Titel und Texte behalten ihre Anpassung auch dann, wenn du den Text in der Tabelle änderst.
- **Jedes Layout merkt sich seine eigenen Anpassungen und seine Farbpalette.** Wechselst du das Layout, werden Anpassungen und Palette des bisherigen Layouts aufgehoben; kehrst du zurück, ist alles wieder wie vorher. Ein Layout ohne eigene Palette übernimmt beim ersten Wechsel die aktuelle. Das gilt pro Design und wird im Projektordner mitgespeichert.
- **„Neu würfeln“** setzt die Anpassungen dieser Seite zurück. Vorher fragt die App nach.

**Texte direkt ändern:** Jeder Text auf der Seite lässt sich bearbeiten – auch Zahlen und Beschriftungen der Layouts wie der Preis auf der Zugfahrkarte, die Kilometer auf dem Wegweiser oder die Gerichte auf der Speisekarte.

- In der Vorschau ein Element anklicken und dann **noch einmal auf den Text klicken** (oder **Doppelklick** auf den Text, oder **Enter** bei einem ausgewählten Text). Es erscheint ein Eingabefeld mit Textcursor; die Seite ändert sich beim Tippen mit. **Enter** übernimmt, **Esc** verwirft.
- **Titel, Untertitel, Datum und Region** schreiben direkt in die Felder des Tages – Tabelle und Inspektor ändern sich mit.
- Alle übrigen Texte bekommen einen **eigenen Wert für dieses Layout und Design**. Ein leeres Feld stellt den ursprünglichen Text wieder her.
- Im Detailbereich listet **„Texte auf der Seite“** alle Texte mit Eingabefeld; eigene Werte sind mit ✎ markiert.
- Nicht bearbeitbar sind bisher die riesige Tageszahl im Layout „Große Zahl“ (das ist die Tag-Nummer in der Tabelle), der Fließtext im Reiseführer, die Nummern auf dem Stadtplan und Schrift innerhalb von Motiven.

### Die Layouts im Überblick

| Layout | So sieht es aus |
|---|---|
| **Briefmarke** | Große gezähnte Briefmarke mit dem Hauptmotiv, der Tag als Wertangabe, runder Poststempel mit Ort und Datum, oft mit Luftpost-Rand. Begleitmotive werden zu kleinen Zusatzmarken. |
| **Zugfahrkarte** | Altes Bahnticket „Biglietto“ von der vorherigen Station zum heutigen Ort, mit Abriss, Strichcode und violettem Entwerter-Stempel. |
| **Polaroid-Collage** | Zwei bis vier schräg geklebte Sofortbilder mit Klebeband und Handschrift. Ein eigenes Foto erscheint im ersten Bild. |
| **Majolika-Fliesen** | Bemalte Fliesenwand mit durchlaufendem Ornament, große Bildfliese mit Schriftband, kleine Motivfliesen. |
| **Speisekarte** | Trattoria-Karte „Menù del Giorno“ auf kariertem Tischtuch. Die Motive werden zu Gängen, das Hauptmotiv liegt auf dem Teller. |
| **Reiseführer** | Seite aus einem alten Reiseführer: Kolumnentitel, Blocksatz mit Initiale, Kupferstich-Tafel, Umgebungskarte, Fußnote mit Koordinaten. |
| **Wegweiser** | Wanderwegweiser mit rot-weißer Markierung: Schilder für Ort, Tag, nächstes Ziel, dazu Berge und ein Höhenprofil. |
| **Kofferaufkleber** | Retro-Hotel-Etiketten auf Lederkoffer mit Messingecken, dazu ein Gepäckanhänger mit dem Untertitel. |
| **Pinnwand (Krimi)** | Ermittler-Pinnwand aus Kork bzw. dunklem Filz: Fallkarte mit Stempel „UNGELÖST“, Beweisstücke, Verdächtige, Notizzettel und Zeitungsausschnitt, verbunden mit **roter Schnur**. Verschiebst du einen Zettel, **wandert die Schnur mit**. Im Beispielprojekt ist sie beim Krimidinner als zweites Design „Pinnwand“ angelegt. |

**🧵 Rote Schnur selbst ziehen (Pinnwand):** Im Detailbereich unter **„Rote Schnur“** auf **✎ Schnur bearbeiten** klicken. Alle Schnurpunkte bekommen Anfasser: **blau** = an einem Zettel festgepinnt, **weiß** = frei auf der Wand.

- **Klick auf die Wand** setzt einen freien Punkt und verlängert die aktive Schnur. **Klick auf oder neben eine Reißzwecke** pinnt die Schnur am Zettel fest.
- **Umschalt+Klick** oder **＋ Neue Schnur** beginnt eine neue Schnur.
- **Klick auf die Schnur** fügt dort einen Punkt ein. Du kannst ihn gleich weiterziehen.
- **Punkt ziehen** verschiebt ihn. Lässt du ihn an einer Reißzwecke los, wird er dort festgepinnt.
- **Klick auf einen Punkt** wählt seine Schnur. Liegt er an einem Ende, geht die Schnur dort weiter.
- **Alt+Klick** oder **Entf** löscht einen Punkt, die **Rücktaste** den letzten Punkt, **Strg+Z** macht rückgängig, **Enter** beendet.
- Die Linien dazwischen berechnet Cartolina bei jeder Änderung neu, mit leichtem Durchhang. Festgepinnte Punkte wandern mit, wenn du danach einen Zettel verschiebst oder drehst.
- **↺ Automatisch** verwirft die eigenen Schnüre. **Alle entfernen** lässt die Wand ohne Schnur.
- Die Schnüre gehören zum Design und werden im Projektordner gespeichert.

Alle Layouts funktionieren mit jeder Farbpalette und jedem Schrift-Set, im Hoch- und Querformat und als Doppelseite. Jedes Element lässt sich verschieben, skalieren und drehen. Beispiele liegen in `Beispiele/Layout_….webp`.

**Die Übersichtsseite „Unsere Reise“** ist die erste Zeile mit dem ★. Dort stellst du Titel, Untertitel, Kartenausschnitt und Farben ein. Alle Orte mit Koordinaten erscheinen nummeriert auf der Karte – der Übersicht zuliebe zusammengefasst: Liegen mindestens drei Tage am selben Ort (in der Beispielreise die Unterkunft in Bagnone), steht dort ein Haus-Zeichen „Unterkunft“ statt vieler Nummern; nahe beieinanderliegende Stationen teilen sich ein Schild. In der Legende stehen weiterhin alle Tage. Unter **Karte → An- & Abreise** lässt sich der Weg einzeichnen, auf dem ihr angereist seid (in der Beispielreise über den Brenner); er zeigt nur die Richtung, der Kartenausschnitt bleibt gleich. Unter **Karte → Kartentyp** wählst du statt der schlichten Umrisskarte eine **historische Karte** von Ligurien bis Lucca (alle gemeinfrei): einen Kupferstich aus dem 18. Jahrhundert (Chauchard) oder eine farbige Schul-Wandkarte von Richard Kiepert aus dem Jahr 1883, politisch (mit Ortsnamen) oder physikalisch (Gebirge, ohne Namen). Wie beim Stadtplan gibt es sechs Stile (Original, Kupferstich, Aquarell, Seitenfarben, Blaupause, Nacht & Gold); die Kiepert-Karten starten im Stil „Original“. Die Stationen erscheinen an der passenden Stelle der alten Karte, Nummern, Namensschilder und Motive werden dabei im Stil eines Kupferstichs gezeichnet. Unter **Motive der Stationen** wählst du für jede Station das kleine Motiv, das auf Karte und Legende erscheint (Standard ist das Hauptmotiv des Tages, die Motive der Tagesseite bleiben unverändert); ↺ stellt das Hauptmotiv wieder her. Ganz oben steht die **Unterkunft**: Ihr Motiv wählst du genauso, unter „★ Unterkünfte“ gibt es eine toskanische Villa, ein Landhaus mit Turm, eine Villa mit Pool und ein Steinhaus aus der Lunigiana. Ohne Häkchen vor einer Station fehlt sie auf der Karte und steht nur in der Legende (in der Beispielreise der Kiesstrand, der dicht bei La Spezia liegt).

**Motiv-Übersicht:** Der Knopf über der Vorschau zeigt alle Motive auf einer Seite. Auch diese Seite lässt sich exportieren.

**🗺 Stadtplan mit Route:** Wähle für einen Tag das Layout **Stadtplan**. Passend zum Ort wird automatisch ein historischer Plan gewählt (Genua 1766, Lucca 1820 oder 1720, La Spezia um 1740 oder 1893), unter „Historische Karte“ kannst du ihn wechseln. Darunter wählst du den Stil (Original, Kupferstich, Aquarell, Seitenfarben, Blaupause, Nacht & Gold) und den Ausschnitt (Zoom, waagrecht, senkrecht).

So zeichnest du eure Route:
1. **✎ Route beginnen** anklicken.
2. In der Vorschau auf die Karte klicken: Jeder Klick setzt einen nummerierten **Stopp**. **Umschalt+Klick** setzt einen **Wegpunkt**, der die Linie nur formt, z. B. entlang einer Gasse.
3. Punkte lassen sich mit der Maus verschieben. **Alt+Klick** löscht einen Punkt, die **Rücktaste** den letzten.
4. **✓ Route beenden** (oder **Enter**): Jetzt erscheint die fertige Linie mit Richtungspfeilen.

Wähle den Linienstil (Gestrichelt, Linie, Fußspuren). Gibst du den Stopps unter „Route“ Namen, erscheinen sie als Legende in der Kartusche. **⤢ Auf Route zoomen** passt den Ausschnitt an die Route an. Die Kartusche mit Titel lässt sich wie alle Elemente verschieben.

**🏆 Erfolge:** Der Knopf über der Vorschau öffnet die Erfolge, kleine Abzeichen für besondere Momente (z. B. „Wildschwein überlebt“). Wähle oben einen von vier Stilen: Buchmalerei, Medaille, Wachssiegel oder Majolika-Fliese. Pro Erfolg stellst du Titel, Kurztext (für Schriftband und Siegel), Initiale, Grundfarbe, Motiv und „geschafft“ ein. Die **Initiale** (großer Goldbuchstabe der Buchmalerei) ist standardmäßig leer, dann steht nur das Motiv im Bild. Die Abzeichen sind bewusst schlicht gehalten, damit sie auch klein im Fotobuch klar erkennbar bleiben. Nicht geschaffte Erfolge erscheinen grau mit Schloss. Ein Klick auf ein Abzeichen speichert es als PNG (1200 × 1200 px, transparent), **⬇ Alle Abzeichen als ZIP** speichert alle. Zusätzlich gibt es eine Erfolge-Seite fürs Fotobuch, die beim Export „Alle als ZIP“ mitkommt (abschaltbar).

**🎨 Motiv-Studio:** Der Knopf über der Vorschau öffnet eine eigene Seite für einzelne Motive und Abzeichen, z. B. als Sticker, Einladung oder Handy-Hintergrund. Sie gehört nicht zum Fotobuch und ändert keine Seite.
- **Motiv oder Erfolg:** Mit ◀ ▶ blätterst du durch alle Motive und danach durch deine Erfolge. „Motiv wählen …“ öffnet die bekannte Auswahl, „Erfolg wählen …“ zeigt einen Erfolg als Abzeichen. Bei Abzeichen wählst du Stil und Tönung nur fürs Studio, der Erfolg selbst bleibt unverändert.
- **Farbpalette und Hintergrund:** Paletten und eigene Farben funktionieren wie bei den Tagen. Als Hintergrund gibt es die Palette, Weiß oder Transparent (in der Vorschau als Schachbrett; JPG bekommt Weiß, weil JPG keine Transparenz kennt).
- **Texte:** „＋ Text hinzufügen“ legt einen Text an. Pro Text wählst du Inhalt, Schrift (zwölf eingebettete Schriften, von Playfair bis Schreibschrift), Farbe und Größe. Motiv, Abzeichen und Texte verschiebst, drehst und skalierst du in der Vorschau wie auf den Seiten. „↺ Anordnung zurücksetzen“ stellt die Ausgangslage wieder her.
- **Bild & Download:** Seitenverhältnis (1:1, 4:3, 3:4, 16:9, 9:16), Auflösung der längeren Kante (512 bis 4096 px) und Dateityp (PNG/JPG). **⬇ Bild herunterladen** speichert z. B. `Motiv_Burg-von-Bagnone.png`.
Die Einstellungen des Studios werden mit dem Projekt gespeichert.

### Eigene Layouts

Unter den Layouts lädt **＋ Eigenes Layout hochladen …** ein eigenes Bild als Layout hoch. Es wird sofort für den gewählten Tag übernommen und steht danach wie die mitgelieferten Layouts in der Auswahl und in der Tabelle zur Verfügung. Die App legt das Bild als Hintergrund bzw. Rahmen auf die Seite und setzt Titel, Untertitel, Tag, Motive, Foto und Karte darauf.

- **PNG oder JPG:** Mit jedem Grafikprogramm oder sogar als Foto von gebasteltem Papier. Titel, Motiv und Co. stehen zuerst an Standardplätzen. Du verschiebst, skalierst und drehst sie per Maus wie in jedem Layout. Für den Druck sollte das Bild etwa 3400 × 2550 px haben (28 × 21 cm bei 300 dpi). Bei PNG-Rahmen mit durchsichtigen Stellen setzt **Foto des Tages ganzseitig unter das Bild legen** das Foto dahinter.
- **SVG (empfohlen):** Vektorgrafik, gestochen scharf in jeder Seitengröße. Benenne in der Datei Elemente (Rechteck, Gruppe oder Text) als Platzhalter, dann setzt die App die Inhalte genau dorthin:

  | Name | Inhalt |
  |---|---|
  | `titel` | Ort bzw. Titel |
  | `untertitel` | Untertitel |
  | `tag` | „TAG 3“ |
  | `datum` | Datum |
  | `koordinaten` | Koordinaten |
  | `motiv-1`, `motiv-2` … | Motive in ihrer Reihenfolge; weitere setzt die App an freie Stellen |
  | `foto` | Foto des Tages, auf die Fläche zugeschnitten |
  | `karte` | Karte der Route |

  Englische Namen gehen auch (`title`, `subtitle`, `day`, `date`, `coords`, `motif-1`, `photo`, `map`). Den Namen vergibst du als **ID** (Inkscape: Objekteigenschaften; Illustrator und Affinity: Ebenenname), Inkscape-Ebenennamen werden ebenfalls erkannt. Platzhalter werden nicht mitgezeichnet. Ist ein Platzhalter ein Text, übernimmt die App seine Farbe und Ausrichtung, die Schriftgröße bestimmt die Höhe. **⬇ Muster-SVG** lädt eine Vorlage mit allen Platzhaltern im Seitenverhältnis der aktuellen Seite. Die gestaltest du einfach weiter.

Unter **Eigenes Layout** stellst du Name, **Seite füllen** (deckt die Seite samt Beschnitt, Ränder werden abgeschnitten) oder **Ganz einpassen** (ganz sichtbar, freie Ränder in der Palettenfarbe) ein. **✕ Layout löschen** entfernt es; Tage damit wechseln auf „Postkarte“. Gespeichert werden eigene Layouts im Projektordner unter `eigene-layouts/`. Dateien, die du selbst dort hineinlegst, erscheinen beim nächsten Öffnen als eigene Layouts. Aus Sicherheitsgründen entfernt die App aus SVG-Dateien Skripte und Verweise auf andere Dateien oder Internetadressen. Schriften in SVG-Dateien zeigt der Browser mit Systemschriften an, wandle besondere Schriften deshalb vorher in Pfade um.

---

## 3. Seitenformat

Oben links unter **„Format dieser Seite“** stellst du das Format der **gerade angezeigten Seite** ein: ein CEWE-Format (z. B. „Groß Panorama 28 × 21 cm“) oder eigene Maße in cm, dazu Doppelseite, Beschnitt und Rand. **Die Änderung gilt nur für diese Seite**, alle anderen bleiben, wie sie sind.

- Daneben steht **„Standard“** (die Seite nutzt das Standardformat des Projekts) oder **„eigenes Format“**.
- **↺ Standard** setzt die Seite wieder auf das Standardformat zurück.
- **Für alle Seiten** macht das angezeigte Format zum Standard für alle Seiten. Eigene Formate anderer Seiten werden dabei entfernt (die App fragt vorher).
- Dasselbe findest du im Detailbereich unter **„Format dieser Seite“** (Haken „Projektformat verwenden“).
- Die Infozeile unter der Vorschau zeigt bei abweichenden Seiten „Eigenes Seitenformat“.
- Das Seitenformat gehört zum **Design**: Ein Tag kann z. B. ein Design „Doppelseite“ und eines „Hochformat“ haben. Es wird mit dem Design im Projektordner gespeichert.
- Bei zwei Tagen auf einer gemeinsamen Seite gilt das Format der ersten Zeile.
- Beim Export bekommt jede Seite ihre eigene Pixelgröße (300 dpi).

- **Doppelseite:** zwei Seiten nebeneinander. Text und Motiv stehen auf einer Hälfte, die Karte auf der anderen.
- **Beschnitt** (Standard 3 mm): Zugabe am Rand, die beim Binden abgeschnitten wird.
- **Rand** (Sicherheitsabstand): Wichtige Inhalte bleiben innerhalb.
- In der Vorschau zeigt die **rote** gestrichelte Linie die Schnittkante und die **blaue** den Sicherheitsabstand. Die Linien erscheinen nur in der Vorschau, nicht im Export.

> ⚠️ Die Formate sind Richtwerte. **Bitte die genauen Seitenmaße in der CEWE-Software prüfen** (Buchformat bzw. Seitengröße) und hier eintragen.

---

## 4. Exportieren

**Druckprüfung:** Neben der Seitenangabe über der Vorschau zeigt ein Knopf, ob auf der Seite etwas auffällt – **✓ Druckprüfung** (alles gut), **Hinweise** (orange) oder **Warnungen** (rot). Ein Klick markiert die Stellen in der Vorschau; die Liste steht im Detailbereich unter **„Druckprüfung“**. Geprüft werden:

- Texte über der Schnittkante, sehr nah daran (unter 3 mm) oder außerhalb des Sicherheitsabstands
- Texte, die bei Doppelseiten über den Falz in der Mitte laufen
- Texte, die sich überlappen
- Motive, die über die Schnittkante ragen
- die Auflösung eigener Fotos (gut ab etwa 250 dpi)
- ein fehlender Titel

Gibt es Warnungen, fragt Cartolina vor dem Export nach – bei „Alle als ZIP“ für alle Seiten. Stempel, Kartenbeschriftungen und große Zierzahlen dürfen bewusst über anderem Text liegen und werden nicht bemängelt.

- **⬇ Seite exportieren:** speichert die aktuelle Seite in voller Auflösung (**300 dpi**, Auflösung in der Datei hinterlegt). Beispiel für 28 × 21 cm: 3378 × 2551 Pixel.
- **⬇ Alle als ZIP:** alle Seiten inklusive Übersicht in einer ZIP-Datei.
- **Dateinamen:** `00_Unsere-Reise.png`, `Tag03_Cinque-Terre.png`, `Tag05_Carrara-Lucca.png` …
- **PNG / JPG:** PNG ist verlustfrei (empfohlen), JPG ist kleiner.
- Die Dateien landen im **Download-Ordner** deines Browsers.

Verkleinerte Vorschaubilder aller Seiten der Beispielreise liegen im Ordner **`Beispiele/`** (WebP, 1600 px breit). Die Exporte aus der App haben die volle Auflösung (300 dpi).

---

## 5. PNGs in CEWE einfügen

In der **CEWE Fotowelt**-Software. Je nach Version heißen die Menüpunkte leicht anders.

1. Die exportierten PNGs wie normale Fotos in CEWE hinzufügen (Ordner im Fotobereich auswählen).
2. Die Kapitelseite im Buch öffnen.
3. **Als Hintergrund (empfohlen):** Das Bild auf die Seite ziehen, dann Rechtsklick → **„Als Hintergrund verwenden“**. Alternativ unter *Hintergründe → eigene Hintergründe* hinzufügen. Das Bild füllt so die ganze Seite inklusive Beschnitt.
4. **Oder als Bild:** Auf die Seite ziehen und den Bildrahmen bis über die Seitenränder aufziehen, also bis in den Beschnitt.
5. Bei Doppelseiten den Hintergrund über beide Seiten legen. Die Bindung liegt genau in der Mitte, dort steht bewusst kein Text.
6. Kurz prüfen: CEWE zeigt an, ob die Bildqualität reicht. Mit 300 dpi sollte das immer passen.

---

## 6. Datenschutz

- Die App baut **keine Internetverbindung** auf. Eine Content-Security-Policy im Programm (`connect-src 'none'`) blockiert Netzwerkzugriffe zusätzlich.
- Keine Online-Schriften, keine Karten-Dienste, keine KI-Dienste, keine Statistik.
- **Eigene Fotos** werden nur im Browser verarbeitet und nie hochgeladen. Sie liegen im lokalen Speicher deines Browsers (IndexedDB). Beim Speichern landen sie als Bilddateien im Ordner `fotos/` deines Projektordners, eigene Motive im Ordner `eigene-motive/`.
- Einmalig beim Einrichten wurden öffentliche, frei lizenzierte Daten ins Projekt gelegt (Lizenzen siehe `assets/LIZENZEN.md`):
  - **Schriften:** Google Fonts. Alle stehen unter der SIL Open Font License, nur Special Elite unter der Apache-Lizenz 2.0.
  - **Länderumrisse:** Natural Earth 1:50m, Public Domain.

---

## 7. Hilfe bei Problemen

| Problem | Lösung |
|---|---|
| „Node.js wurde nicht gefunden“ oder Fehler beim Start | Auf https://nodejs.org/de die aktuelle **LTS**-Version installieren (mindestens 22.12), danach Start.bat erneut starten. |
| Fenster schließt sich sofort / Fehler bei der Installation | Beim ersten Start Internet prüfen. Danach wird kein Internet mehr gebraucht. |
| „Port 5173 is already in use“ | Cartolina läuft schon, also das andere schwarze Fenster schließen oder einfach den Browser-Tab nutzen. |
| Vorschau bleibt leer | Seite neu laden (F5). |
| Foto nach Neustart weg | Manche Browser löschen lokale Daten beim Schließen. Projekt mit **💾 Speichern** in einen Ordner sichern und beim Start „Projektordner öffnen“ wählen. Fotos liegen dort im Ordner `fotos/`. |
| „Zuletzt geöffnet“ fehlt im Startdialog | Der Browser kennt den Ordner nicht mehr (z. B. nach dem Löschen der Browserdaten) oder kann nicht direkt in Ordner schreiben. Dann **Projektordner öffnen …** wählen. |
