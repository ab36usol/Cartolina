/** Erfolge der Beispielreise (Abzeichen mit Titel, Motiv und Farbe). */
import type { Achievement } from './badge';

/** Vorausgefüllte Erfolge der Ligurien-Reise. */
export function defaultAchievements(): Achievement[] {
  const a = (id: string, title: string, short: string, motif: string, tint: Achievement['tint'], note = ''): Achievement => ({
    id, title, short, note, letter: '', motif, tint, unlocked: true,
  });
  return [
    a('obstsalat', 'Obstsalat', 'Obstsalat', 'obstsalat', 'gruen'),
    a('dudelsack', 'Letzter Dudelsackspieler Genuas', 'Random Encounter', 'dudelsackspieler', 'violett', 'Random Encounter in Genua'),
    a('klamm', 'In die Klamm gesprungen', 'Klammsprung', 'klammsprung', 'blau'),
    a('schafe', 'Schafe gehütet', 'Schafhirte', 'schafe', 'gruen'),
    a('stufen', 'Viele Steinstufen gegangen', 'Stufenmeister', 'steinstufen', 'ocker'),
    a('hoehenmeter', '400 Höhenmeter zum Strand', '400 Höhenmeter', 'hoehenmeter', 'blau'),
    a('entspannt', 'Erfolgreich entspannt gelegen', 'Tiefenentspannt', 'entspannt', 'rot'),
    a('hund', 'Hund gestreichelt', 'Hundefreund', 'hund', 'ocker'),
    a('wildschwein', 'Wildschwein überlebt', 'Überlebt', 'wildschwein_baum', 'rot'),
    a('parkhaus', 'Parkhaus herausgefunden', 'Ausgang gefunden', 'parkhaus', 'violett'),
  ];
}
