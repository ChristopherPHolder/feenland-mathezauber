import type { Bit } from '../../shared/bits/bits';
import { ART } from './museum-art';
import { boardBits, chestBits } from './museum-boxes';
import type { Who } from './museum-frame';
import { KID_ART, PARCEL, PEOPLE_ART } from './museum-people';

/** What somebody or something in the hall looks like, and a name for the picture. */
export function looksOf(who: Who, wrapped = false): { key: string; bits: readonly Bit[] } {
  if (wrapped) return { key: 'parcel', bits: PARCEL };
  if ('thing' in who) return { key: who.thing, bits: ART[who.thing] };
  if ('person' in who) return { key: who.person, bits: PEOPLE_ART[who.person] };
  if ('kid' in who) return { key: `kid ${who.kid}`, bits: KID_ART[who.kid] };
  if ('chest' in who) return { key: `chest ${who.chest.join(' ')}`, bits: chestBits(who.chest) };
  if ('pair' in who) return { key: `board ${who.pair.join(' ')}`, bits: boardBits(who.pair) };
  return { key: 'free', bits: NOTHING };
}
const NOTHING: readonly Bit[] = [];
