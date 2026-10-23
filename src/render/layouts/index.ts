import type { LayoutId } from '../../model';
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

export { renderMotifSheet };

export { renderOverview } from './overview';
export { renderAchievements } from './erfolge';

export const LAYOUT_RENDERERS: Record<LayoutId, (rc: RC) => void> = {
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
};
