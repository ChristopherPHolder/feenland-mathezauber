import { describe, expect, it } from 'vite-plus/test';
import { locales } from '../../core/messages';
import { seeded } from '../../core/random';
import { wordsIn } from '../../shared/toys/toy-words';
import { cornerOf, letterAt, type Mark, numberOf, unlock, unlockAll } from './agent-code';
import { lightSeconds, nextTask, readWith, starsFor, type Task, wordsFor } from './agent-game';
import { agentStages, type Kind } from './agent-stages';

const kinds = [...new Set(agentStages.flatMap(({ kinds: some }) => some))];
const nameOf = ({ way, code, clue, known, long }: Kind) =>
  `${way} ${code} ${clue ?? known ?? ''} ${long.join('–')}`;
const cases = kinds.map((kind) => [nameOf(kind), kind] as const);

/** Reads a message as a child would who knows how. */
function solve({ kind, code, pairs, known, turn }: Task): string {
  let before = '';
  const key = new Map(pairs.map(({ letter, sign }) => [sign, letter]));
  for (const { word, signs } of known)
    signs.forEach((sign, n) => {
      expect(key.get(sign) ?? word.text[n], 'the same sign is always the same letter').toBe(
        word.text[n],
      );
      key.set(sign, word.text[n]!);
    });
  const read = (mark: Mark): string => {
    if (mark.kind === 'sign') return key.get(mark.sign) ?? '?';
    if (mark.kind === 'corner') return cornerOf(mark.letter) ? mark.letter : '?';
    if (mark.kind === 'number') return letterAt(mark.n);
    if (mark.kind === 'sum') return letterAt(mark.a + mark.b);
    if (mark.kind === 'jump') return letterAt(numberOf(before) + mark.by);
    return kind.way === 'write'
      ? String(pairs.find(({ letter }) => letter === mark.letter)!.sign)
      : unlock(mark.letter, turn);
  };
  return code.map((mark) => (before = read(mark))).join(',');
}

describe('the messages', () => {
  it.each(cases)('%s: can always be read, in every language', (_, kind) => {
    for (const locale of locales) {
      const random = seeded(kind.long[0] * 7 + kind.code.length);
      const used: string[] = [];
      const seen = new Set<string>();
      for (let n = 0; n < 60; n++) {
        const task = nextTask(kind, locale, used.slice(-3), random);
        expect(used.slice(-3)).not.toContain(task.word.toy);
        used.push(task.word.toy);
        seen.add(task.word.toy);
        expect(solve(task)).toBe(task.wanted.join(','));
        expect(task.code).toHaveLength(task.word.text.length);
        // Everything that is needed can be picked, and something else as well.
        if (kind.way === 'set') continue;
        for (const one of task.wanted) expect(task.picks).toContain(one);
        expect(new Set(task.picks).size).toBe(task.picks.length);
        expect(task.picks.length).toBeGreaterThan(new Set(task.wanted).size);
        expect(task.picks.length).toBeLessThanOrEqual(11);
      }
      expect(seen.size, locale).toBeGreaterThanOrEqual(kind.known === 1 ? 4 : 8);
    }
  });
  it('has enough words of the right length', () => {
    for (const locale of locales)
      for (const kind of kinds)
        if (kind.way !== 'crack')
          expect(wordsFor(kind, locale).length, `${locale} ${nameOf(kind)}`).toBeGreaterThanOrEqual(8); // prettier-ignore
  });
  it('the wheel makes a word only where it belongs', () => {
    for (const locale of locales) {
      const words = wordsIn(locale).map(({ text }) => text);
      const spin = kinds.find(({ clue }) => clue === 'none')!;
      for (let seed = 0; seed < 40; seed++) {
        const task = nextTask(spin, locale, [], seeded(seed));
        const right = Array.from({ length: 26 }, (_, turn) => turn).filter((turn) =>
          words.includes(readWith(task, turn)),
        );
        expect(right).toEqual([task.turn]);
        expect(task.start).not.toBe(task.turn);
      }
    }
  });
  it('a clue for the wheel is true, and a pair never belongs to the message', () => {
    for (const clue of ['pair', 'first'] as const) {
      const kind = kinds.find((one) => one.clue === clue)!;
      for (let seed = 0; seed < 40; seed++) {
        const task = nextTask(kind, 'en', [], seeded(seed));
        expect(unlockAll(task.clue!.code, task.turn)).toBe(task.clue!.real);
        expect(task.word.text.startsWith(task.clue!.real)).toBe(clue === 'first');
        if (clue === 'pair') expect(task.word.text).not.toContain(task.clue!.real);
      }
    }
  });
  it('with two known words both are needed', () => {
    const kind = kinds.find(({ known }) => known === 2)!;
    for (let seed = 0; seed < 40; seed++) {
      const { word, known } = nextTask(kind, 'de', [], seeded(seed));
      expect(known).toHaveLength(2);
      for (const one of known)
        expect([...word.text].every((letter) => one.word.text.includes(letter))).toBe(false);
    }
  });
  it('gives stars, and less light for a faster pace', () => {
    expect([starsFor([true, true]), starsFor([true, false]), starsFor([false, false, true])]).toEqual([3, 2, 1]); // prettier-ignore
    const [kind] = kinds as [Kind, ...Kind[]];
    expect(lightSeconds('off', kind, 4)).toBe(0);
    expect(lightSeconds('fast', kind, 4)).toBeLessThan(lightSeconds('normal', kind, 4));
    expect(lightSeconds('normal', kind, 4)).toBeLessThan(lightSeconds('relaxed', kind, 4));
  });
});
