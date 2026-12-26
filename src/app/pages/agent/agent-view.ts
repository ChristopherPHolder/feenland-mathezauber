import type { Locale } from '../../core/messages';
import { DRAWINGS, type Mark, signed, sumText } from './agent-code';
import type { Pick } from './agent-desk';
import type { Task } from './agent-game';
import { agentText } from './agent-messages';
import type { Place } from './agent-strip';

/** A message on the screen: what is found, and what the child looks for right now. */
export interface Shown {
  readonly task: Task;
  /** A letter, or the number of a sign, for every place; null: not found yet. */
  readonly found: readonly (string | null)[];
  readonly active: number;
  readonly wrong?: { readonly n: number; readonly id: string } | null;
  readonly lamp?: boolean;
  /** Letters that the machine only tries out while the wheel turns. */
  readonly tries?: string | null;
}

/** How a place is written, in words. */
export function markText(locale: Locale, mark: Mark): string {
  switch (mark.kind) {
    case 'sign':
      return agentText(locale, 'signNo', { n: mark.sign + 1 });
    case 'corner': {
      const d = DRAWINGS.findIndex((letters) => letters.includes(mark.letter));
      return agentText(locale, 'cornerNo', { d: d + 1, n: DRAWINGS[d]!.indexOf(mark.letter) + 1 });
    }
    case 'number':
      return `${mark.n}`;
    case 'sum':
      return sumText(mark.a, mark.b);
    case 'jump':
      return signed(mark.by);
    case 'letter':
      return mark.letter;
  }
}
const markOf = ({ kind }: Task, id: string): Mark =>
  kind.way === 'write' ? { kind: 'sign', sign: Number(id) } : { kind: 'letter', letter: id };

const VOWELS = 'AEIOUÄÖÜY';
export function placesOf(locale: Locale, shown: Shown): readonly Place[] {
  const { task, found, active, wrong, lamp, tries } = shown;
  return task.code.map((mark, n) => {
    const id = found[n] ?? tries?.[n] ?? null;
    const what = markText(locale, mark);
    const put = id === null ? null : markOf(task, id);
    return {
      mark,
      found: put,
      wrong: wrong?.n === n ? markOf(task, wrong.id) : null,
      now: n === active,
      // Turning the wheel for a real word: where are its vowels?
      lit: !!lamp && !!tries && VOWELS.includes(tries[n]!),
      label: put
        ? agentText(locale, 'placeFound', { n: n + 1, mark: what, found: markText(locale, put) })
        : agentText(locale, 'place', { n: n + 1, mark: what }),
    };
  });
}

/** The lamp leaves this many of the buttons bright, and the right one is among them. */
const bright = (count: number) => Math.max(3, Math.ceil(count / 2));
export function picksOf(
  locale: Locale,
  { task, active, lamp }: Pick_<Shown, 'task' | 'active' | 'lamp'>,
): readonly Pick[] {
  const { kind, picks, pairs, wanted } = task;
  const signs = kind.code === 'signs' && kind.way !== 'crack';
  const from = Math.max(0, picks.indexOf(wanted[active] ?? '')) - (active % 3);
  return picks.map((id, n) => {
    const pair = signs ? pairs.find(({ letter, sign }) => (kind.way === 'write' ? String(sign) === id : letter === id)) : undefined; // prettier-ignore
    const letter = pair?.letter ?? id;
    return {
      id,
      letter,
      sign: pair ? { kind: 'sign', sign: pair.sign } : null,
      dim: !!lamp && signs && (n - from + picks.length) % picks.length >= bright(picks.length),
      label: pair ? agentText(locale, 'chip', { n: pair.sign + 1, letter }) : letter,
    };
  });
}
type Pick_<T, K extends keyof T> = { readonly [P in K]: T[P] };
