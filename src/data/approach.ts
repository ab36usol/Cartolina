/**
 * An- und Abreisewege für die Übersichtskarte: Straßenverlauf von außerhalb des Kartenausschnitts bis in die Region.
 * Die Linie endet an der ersten Station mit Koordinaten (Hinweg) bzw. an der letzten (Rückweg).
 */
export interface ApproachRoute {
  id: string;
  /** Anzeige in der Auswahl */
  name: string;
  /** Beschriftung am Kartenrand */
  label: string;
  /** Wegpunkte [Länge, Breite] von weit draußen nach innen */
  points: [lon: number, lat: number][];
}

export const APPROACH_ROUTES: ApproachRoute[] = [
  {
    id: 'brenner',
    name: 'Über den Brenner (A22 · A1 · A15, Cisa-Pass)',
    label: 'vom / zum Brenner',
    points: [
      [11.506, 47.002], // Brennerpass
      [11.43, 46.894], // Sterzing
      [11.657, 46.716], // Brixen
      [11.31, 46.46], // Bozen
      [11.12, 46.07], // Trient
      [11.04, 45.89], // Rovereto
      [10.79, 45.55], // Affi
      [10.92, 45.4], // Verona
      [10.82, 45.15], // Mantua
      [10.87, 44.68], // Campogalliano (A22 → A1)
      [10.62, 44.7], // Reggio Emilia
      [10.27, 44.77], // Parma (A1 → A15)
      [10.1, 44.69], // Fornovo
      [9.99, 44.51], // Berceto
      [9.93, 44.45], // Cisa-Pass
      [9.88, 44.38], // Pontremoli
      [9.95, 44.3], // Villafranca in Lunigiana
    ],
  },
];

export const APPROACH_MAP: Record<string, ApproachRoute> = Object.fromEntries(APPROACH_ROUTES.map((a) => [a.id, a]));
