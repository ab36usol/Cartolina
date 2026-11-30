# Galerie

Hier liegen die von Hand gestalteten Bilder für die README (Titelbild und Galerie).

Kein Skript und kein Test greift auf diesen Ordner zu – `npm run previews` schreibt ausschließlich nach `Beispiele/`. Die Bilder hier werden also nie automatisch überschrieben.

Ins Repo kommen nur verkleinerte WebP-Dateien (1600 px breit). Die Originale (JPG/PNG) bleiben lokal in diesem Ordner und sind über `.gitignore` ausgeschlossen, damit das Repo klein bleibt.

`00_Titelbild.webp` ist die Collage oben in der README (Anreise, La Spezia, Cinque Terre, Krimidinner, Genua, Carrara).

Dateien mit Layoutnamen im Namen (z. B. `Tag08_Genua_Polaroid.webp`) sind unveränderte Startvorschläge, kopiert aus `Beispiele/`. Sie sind bewusst eingefroren: Ein späteres `npm run previews` ändert nur `Beispiele/`, nicht diese Auswahl.
