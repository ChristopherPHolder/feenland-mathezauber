import type { Bit } from '../../shared/bits/bits';
import { groundBits, ropeBits } from './museum-boxes';
import type { MuseumLayout, Place } from './museum-layout';

/** Something that belongs to the hall and not to the round: it stands behind the things. */
export interface Fixture {
  /** The same key is always the same picture. */
  readonly key: string;
  readonly bits: () => readonly Bit[];
  readonly place: Place;
}
const tenth = (n: number) => Math.round(n * 10) / 10;

/** The ground in its glass case, or the rope over the long plinth. */
export function fixtureOf(at: MuseumLayout): Fixture | null {
  const { pit, fields, slots, floor } = at;
  if (pit) {
    const wide = tenth((pit.w / pit.h) * 4);
    return {
      key: `ground ${slots.length} ${wide}`,
      bits: () => groundBits(wide, slots.length),
      place: { x: pit.x + pit.w / 2, y: floor, size: pit.h },
    };
  }
  const [first] = slots;
  if (!first || !fields.length) return null;
  const step = Math.round(at.broad * 400) / 100;
  return {
    key: `rope ${fields.length} ${step}`,
    bits: () => ropeBits(fields.length, step),
    place: { x: (first.x + slots.at(-1)!.x) / 2, y: first.y, size: first.size },
  };
}
