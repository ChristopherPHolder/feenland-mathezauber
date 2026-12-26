import type { Bit } from '../../shared/bits/bits';
import { NEW_ART } from './museum-art-new';
import { OLD_ART } from './museum-art-old';
import type { ThingId } from './museum-things';

/** Every thing of the museum as a list of simple shapes. */
export const ART: Readonly<Record<ThingId, readonly Bit[]>> = { ...OLD_ART, ...NEW_ART };
