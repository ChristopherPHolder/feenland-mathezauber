import type { WildFrame } from './wild-frame';
import type { KindId } from './wild-kinds';

/** What stands in a bubble: a picture of its food, or a sign. */
export const signOf = (
  food: WildFrame['bubbles'][number]['food'],
): { readonly food: KindId; readonly sign: string } =>
  food === '?' || food === 'z'
    ? { food: 'grass', sign: food === 'z' ? 'z z' : '?' }
    : { food, sign: '' };
