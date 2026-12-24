import type { Locale } from '../../core/messages';
import { glassText, type GlassMessageKey } from './glass-messages';
import { nameOf, type SolidId, SOLIDS, type ThingId } from './solid-shapes';
import type { Clue, Crate, SortRule } from './solid-tasks';

/** One line of the workshop's text and what goes into it. */
export interface Note {
  readonly key: GlassMessageKey;
  readonly values?: Record<string, string | number>;
}

/** The words for things, crates and clues, in one language. */
export interface SolidWords {
  text(key: string, values?: Record<string, string | number>): string;
  /** "Cube", "Rectangle". */
  thing(id: ThingId): string;
  /** The two cuboids told apart, for a child who hears the shelf instead of seeing it. */
  exact(id: SolidId): string;
  /** "the cube", inside a sentence. */
  the(id: SolidId): string;
  /** "The cube", at the start of one. */
  The(id: SolidId): string;
  crate(rule: SortRule, crate: Crate): string;
  clue(clue: Clue): string;
}

export function solidWords(locale: Locale): SolidWords {
  const text = (key: string, values: Record<string, string | number> = {}) =>
    glassText(locale, key as GlassMessageKey, values);
  const The = (id: SolidId) => text(`the_${SOLIDS[id].name}`);
  return {
    text,
    thing: (id) => text(`name_${nameOf(id)}`),
    exact: (id) => text(id === 'bar' || id === 'brick' ? `name_${id}` : `name_${nameOf(id)}`),
    The,
    the: (id) => The(id).charAt(0).toLocaleLowerCase(locale) + The(id).slice(1),
    crate: (rule, crate) => text(`${rule === 'three' ? 'crateThree' : 'crate'}_${crate}`),
    clue(clue) {
      if (clue.kind === 'count') return text(`clueCount_${clue.part}`, { n: clue.n });
      if (clue.kind === 'shape') return text(`clueShape_${clue.shape}${clue.n}`);
      return text(`clue_${clue.kind}`);
    },
  };
}
