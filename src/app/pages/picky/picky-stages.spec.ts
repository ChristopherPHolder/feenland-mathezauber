import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { seeded } from '../../core/random';
import { TOY_NAMES as NAMES } from '../../shared/toys/toy-names';
import { doubles, eatersOf, enough, letters, openRound, pickyStages } from './picky-stages';
import { likes, ruleKey, THINGS } from './picky-things';

const LOCALES = Object.keys(NAMES) as Locale[];
const SEEDS = Array.from({ length: 8 }, (_, n) => n + 1);

describe('the tables of The Picky Monsters', () => {
  for (const level of pickyStages)
    it(`level ${level.stage} can always be solved by thinking`, () => {
      for (const locale of LOCALES)
        for (const seed of SEEDS) {
          const names = NAMES[locale];
          const tasks = openRound(level, names, seeded(seed * 31 + level.stage));
          expect(tasks).toHaveLength(level.tasks);
          tasks.forEach((task, n) => {
            const part = level.parts[n % level.parts.length]!;
            const { rules, cards, shown, things } = task;
            const all = [...shown.map(({ id }) => id), ...things];
            expect(new Set(all).size).toBe(all.length);
            expect(things).toHaveLength(part.things);
            rules.forEach((right, monster) => {
              const some = cards[monster]!;
              expect(some).toHaveLength(part.cards);
              expect(new Set(some.map(ruleKey)).size).toBe(some.length);
              expect(some.map(ruleKey)).toContain(ruleKey(right));
              for (const rule of some) {
                // Nothing on the table is open to argument.
                for (const id of all) expect(likes(rule, id, names)).not.toBeNull();
                if (rule === right) continue;
                // Everything together rules out every wrong answer.
                expect(all.some((id) => likes(rule, id, names) !== likes(right, id, names))).toBe(
                  true,
                );
              }
            });
            for (const { id, who } of shown) expect(who).toBe(eatersOf(rules, id, names));
            if (task.kind === 'taste') {
              const liked = things.filter((id) => eatersOf(rules, id, names)).length;
              expect(liked).toBeGreaterThanOrEqual(2);
              expect(things.length - liked).toBeGreaterThanOrEqual(2);
            }
            if (task.kind === 'bites')
              expect(enough(cards[0]!, things, task.bites, names)).toBe(true);
            if (task.kind === 'two')
              for (const who of [0, 1, 2, 3])
                expect(things.some((id) => eatersOf(rules, id, names) === who)).toBe(true);
            if (task.words) for (const id of all) expect(names[id].length).toBeLessThan(11);
          });
        }
    });

  it('has enough of everything for the feast, in every language', () => {
    for (const locale of LOCALES) {
      expect(doubles(NAMES[locale]).length, locale).toBeGreaterThanOrEqual(5);
      expect(letters(NAMES[locale]).length, locale).toBeGreaterThanOrEqual(4);
      expect(Object.keys(NAMES[locale]).sort()).toEqual([...THINGS].sort());
    }
  });
});
