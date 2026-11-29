/** Zuordnung Layout-ID → Zeichenfunktion. */
import type { BuiltinLayoutId } from '../../model';
import type { RC } from '../core';
import { renderMotifSheet } from './motifsheet';
import { renderPostkarte } from './postkarte';
import { renderGrosseZahl } from './grosseZahl';
import { renderStempel } from './stempel';
import { renderEditorial } from './editorial';
import { renderSkizzenbuch } from './skizzenbuch';
import { renderFotoBanner } from './fotoBanner';
import { renderKrimi } from './krimi';
import { renderUnterwasser } from './unterwasser';
import { renderRoadtrip } from './roadtrip';
import { renderStadtplan } from './stadtplan';
import { renderBriefmarke } from './briefmarke';
import { renderFahrkarte } from './fahrkarte';
import { renderPolaroid } from './polaroid';
import { renderFliesen } from './fliesen';
import { renderSpeisekarte } from './speisekarte';
import { renderReisefuehrer } from './reisefuehrer';
import { renderWegweiser } from './wegweiser';
import { renderKofferlabel } from './kofferlabel';
import { renderPinnwand } from './pinnwand';

export { renderMotifSheet };

export { renderOverview } from './overview';
export { renderAchievements } from './erfolge';
export { renderStudio } from './studio';

export const LAYOUT_RENDERERS: Record<BuiltinLayoutId, (rc: RC) => void> = {
  postkarte: renderPostkarte,
  grosseZahl: renderGrosseZahl,
  stempel: renderStempel,
  editorial: renderEditorial,
  skizzenbuch: renderSkizzenbuch,
  fotoBanner: renderFotoBanner,
  krimi: renderKrimi,
  unterwasser: renderUnterwasser,
  roadtrip: renderRoadtrip,
  stadtplan: renderStadtplan,
  briefmarke: renderBriefmarke,
  fahrkarte: renderFahrkarte,
  polaroid: renderPolaroid,
  fliesen: renderFliesen,
  speisekarte: renderSpeisekarte,
  reisefuehrer: renderReisefuehrer,
  wegweiser: renderWegweiser,
  kofferlabel: renderKofferlabel,
  pinnwand: renderPinnwand,
};
