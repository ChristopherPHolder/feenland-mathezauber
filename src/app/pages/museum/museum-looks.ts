import type { Bit } from '../../shared/bits/bits';
import { ART } from './museum-art';
import type { Who } from './museum-frame';
import { KID_ART, PARCEL, PEOPLE_ART } from './museum-people';

/** What somebody or something in the hall looks like, and a name for the picture. */
export const looksOf = (who: Who, wrapped = false): { key: string; bits: readonly Bit[] } =>
  wrapped
    ? { key: 'parcel', bits: PARCEL }
    : 'thing' in who
      ? { key: who.thing, bits: ART[who.thing] }
      : 'person' in who
        ? { key: who.person, bits: PEOPLE_ART[who.person] }
        : { key: `kid ${who.kid}`, bits: KID_ART[who.kid] };
