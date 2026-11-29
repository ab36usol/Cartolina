import { expect, test } from '@playwright/test';
import { renderDebug } from './render';

/**
 * Visuelle Regressionstests: Jede Ansicht wird über die Test-Ansicht (src/debug.ts) mit festem Seed
 * gerendert und Pixel für Pixel mit dem Referenzbild verglichen (Toleranz 0).
 * 50 dpi hält die Referenzbilder klein; Abweichungen fallen trotzdem pixelgenau auf.
 * Referenzbilder neu erzeugen (nur nach bewusster Änderung am Aussehen!): npm run test:visual -- --update-snapshots
 */
const DPI = 50;

const LAYOUTS = [
  'postkarte', 'grosseZahl', 'stempel', 'editorial', 'skizzenbuch', 'fotoBanner', 'krimi', 'unterwasser', 'roadtrip', 'stadtplan',
  'briefmarke', 'fahrkarte', 'polaroid', 'fliesen', 'speisekarte', 'reisefuehrer', 'wegweiser', 'kofferlabel', 'pinnwand',
];

const FAELLE: [name: string, hash: string][] = [
  // alle 19 Layouts mit fester Variante auf derselben Seite (Tag 3, Cinque Terre)
  ...LAYOUTS.map((l): [string, string] => [`layout-${l}`, `page=3&layout=${l}&seed=5&dpi=${DPI}`]),
  // Beispiel aus der Aufgabe in höherer Auflösung
  ['layout-stempel-100dpi', 'page=3&layout=stempel&dpi=100&seed=5'],
  // alle Seiten der Beispiel-Reise, wie sie vorausgefüllt sind (Übersicht, 12 Tage, Erfolge-Seite)
  ...Array.from({ length: 14 }, (_, i): [string, string] => [`seite-${String(i).padStart(2, '0')}`, `page=${i}&dpi=${DPI}`]),
  ['motiv-uebersicht', `page=motifs&dpi=${DPI}`],
  ['erfolge-stile', 'erfolge=1&cell=110'],
  ['erfolge-hell-gesperrt', 'erfolge=1&cell=110&hell=1&locked=0,2&stil=medaille'],
  // Doppelseiten und Hochformat
  ['doppelseite-skizzenbuch', `page=3&spread=1&dpi=${DPI}`],
  ['doppelseite-pinnwand', `page=8&layout=pinnwand&spread=1&dpi=${DPI}`],
  ['doppelseite-stadtplan', `page=9&layout=stadtplan&route=1&karte=genova1766&spread=1&dpi=${DPI}`],
  ['hochformat-postkarte', `page=2&w=21&h=28&dpi=${DPI}`],
  ['hochformat-krimi', `page=8&w=21&h=28&dpi=${DPI}`],
  ['quadratisch-fliesen', `page=4&layout=fliesen&w=21&h=21&dpi=${DPI}`],
  // zwei Orte auf einer Seite (Carrara & Lucca)
  ['zusammengefasst-carrara-lucca', `page=5&merge=1&dpi=${DPI}`],
  // Schrift-Sets
  ['schrift-modern', `page=2&fs=modern&dpi=${DPI}`],
  ['schrift-verspielt', `page=2&fs=verspielt&dpi=${DPI}`],
  // Farbpaletten
  ...['meer', 'bunt', 'terracotta', 'marmor', 'olive', 'zitrone', 'noir', 'unterwasser'].map((p): [string, string] => [`palette-${p}`, `page=6&layout=editorial&pal=${p}&dpi=${DPI}`]),
  // Stadtplan: sechs Kartenstile, drei Linienarten, Entwurf, alle Karten
  ...['original', 'kupferstich', 'aquarell', 'palette', 'blaupause', 'nacht'].map((s): [string, string] => [`stadtplan-stil-${s}`, `page=9&layout=stadtplan&karte=genova1766&mapstil=${s}&route=1&dpi=${DPI}`]),
  ...['gestrichelt', 'linie', 'fussspuren'].map((l): [string, string] => [`stadtplan-linie-${l}`, `page=9&layout=stadtplan&karte=lucca1820&linie=${l}&route=1&zoom2=1.6&dpi=${DPI}`]),
  ['stadtplan-route-entwurf', `page=9&layout=stadtplan&karte=spezia1893&route=entwurf&dpi=${DPI}`],
  ...['lucca1720', 'spezia_golf'].map((k): [string, string] => [`stadtplan-karte-${k}`, `page=6&layout=stadtplan&karte=${k}&dpi=${DPI}`]),
  // Übersicht mit historischer Karte (Chauchard) in drei Stilen
  ...['kupferstich', 'nacht', 'aquarell'].map((st): [string, string] => [`uebersicht-historisch-${st}`, `page=0&ovkarte=italia_chauchard&mapstil=${st}&dpi=${DPI}`]),
  // Farbkarten (Kiepert 1883) im voreingestellten Stil „Original“
  ...['pol', 'phys'].map((k): [string, string] => [`uebersicht-kiepert-${k}`, `page=0&ovkarte=italia_kiepert_${k}&dpi=${DPI}`]),
  // Motiv-Studio: Motiv mit Text, Abzeichen mit gedrehtem Text im Querformat
  ['studio-motiv-text', `page=studio&item=motif:burg_bagnone&pal=terracotta&text=Bagnone%202026|greatvibes|%237a3b2e&dpi=${DPI}`],
  ['studio-abzeichen', `page=studio&item=badge:1&bg=white&ratio=4:3&text=Geschafft!|caveat|%231d3557&dreh=1&dpi=${DPI}`],
  // eigenes Layout aus der Muster-SVG (Platzhalter für Titel, Motive, Karte …), quer und hoch
  ['eigenes-layout-muster', `page=3&eigenlayout=muster&dpi=${DPI}`],
  ['eigenes-layout-muster-hoch', `page=2&eigenlayout=muster&w=21&h=28&dpi=${DPI}`],
  // einzelne Motive groß
  ['motive-gross', 'zoom=fingerabdruck,qualle,torre_guinigi,haeuser_steilkueste,lanterna,fiat500,pesto_moerser,dudelsackspieler&pal=terracotta'],
];

for (const [name, hash] of FAELLE) {
  test(name, async ({ page }) => {
    const png = await renderDebug(page, hash);
    expect(png).toMatchSnapshot(`${name}.png`);
  });
}
