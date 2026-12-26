import { describe, expect, it } from 'vite-plus/test';
import type { Locale } from '../../core/messages';
import { seeded } from '../../core/random';
import { TOY_NAMES as NAMES } from '../../shared/toys/toy-names';
import {
  doubles,
  eatersOf,
  enough,
  ideasFor,
  lengths,
  letters,
  openRound,
  pickyStage,
  pickyStages,
  type PickyTask,
} from './picky-stages';
import { likes, lettersIn, ruleKey, THINGS } from './picky-things';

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
              if (task.kind !== 'last') expect(some.map(ruleKey)).toContain(ruleKey(right));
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
            if (task.kind === 'bites') expect(enough(cards, things, task.bites, names)).toBe(true);
            expect(rules).toHaveLength(part.guests);
            expect(new Set(rules.map(ruleKey)).size).toBe(rules.length);
            if (task.kind === 'two')
              for (const who of rules.length > 2 ? [0, 1, 2, 4] : [0, 1, 2, 3])
                expect(things.some((id) => eatersOf(rules, id, names) === who)).toBe(true);
            if (task.words) for (const id of all) expect(names[id].length).toBeLessThan(11);
          });
        }
    });

  it('has enough of everything for the feast, in every language', () => {
    for (const locale of LOCALES) {
      expect(doubles(NAMES[locale]).length, locale).toBeGreaterThanOrEqual(5);
      expect(letters(NAMES[locale]).length, locale).toBeGreaterThanOrEqual(4);
      expect(lengths(NAMES[locale]).length, locale).toBeGreaterThanOrEqual(4);
      expect(Object.keys(NAMES[locale]).sort()).toEqual([...THINGS].sort());
    }
  });
});

/** Every table of a level, in every language and over many rounds. */
const every = (stage: number, check: (task: PickyTask) => void) => {
  for (const locale of LOCALES)
    for (let seed = 1; seed <= 25; seed++)
      openRound(pickyStage(`picky-${stage}`)!, NAMES[locale], seeded(seed * 17 + stage)).forEach(
        check,
      );
};
const liked =
  ({ rules, names }: PickyTask) =>
  (id: (typeof THINGS)[number]) =>
    !!eatersOf(rules, id, names);

describe('what is new on the later tables', () => {
  it('15: eats nearly everything, and the opposite is among the answers', () =>
    every(15, (task) => {
      const [[right]] = task.rules as [[string]];
      expect(right).toMatch(/^not:/);
      expect(task.cards[0]!.map(ruleKey)).toContain(right.slice(4));
      expect(task.things.filter(liked(task)).length).toBeGreaterThanOrEqual(4);
    }));

  it('16: whatever idea goes with the plates, only one thing on the table does', () =>
    every(16, (task) => {
      expect(task.shown.filter(({ who }) => who)).toHaveLength(3);
      const good = task.things.filter(liked(task));
      expect(good).toHaveLength(1);
      const ideas = ideasFor(task.shown, task.names);
      expect(ideas.map(ruleKey)).toContain(ruleKey(task.rules[0]!));
      const others = task.things.filter((id) => id !== good[0]);
      const doubtful = ideas.flatMap((rule) =>
        others.flatMap((id) =>
          likes(rule, id, task.names) === false ? [] : [`${ruleKey(rule)} ${id}`],
        ),
      );
      expect(doubtful).toEqual([]);
      // Not at first sight: what it ate has something else in common, too.
      const seems = ideasFor(
        task.shown.filter(({ who }) => who),
        task.names,
      ).filter((rule) => rule.length === 1 && !rule[0]!.startsWith('not:'));
      expect(seems.length).toBeGreaterThan(1);
    }));

  it('18: nobody shares, and everybody has something', () =>
    every(18, (task) => {
      expect(task.rules).toHaveLength(3);
      for (const id of [...task.things, ...task.shown.map((one) => one.id)])
        expect([0, 1, 2, 4]).toContain(eatersOf(task.rules, id, task.names));
    }));

  it('19: both kinds are on the plates from the start, and each alone is among the answers', () =>
    every(19, (task) => {
      const halves = task.rules[0]![0]!.slice('either:'.length).split('/') as ['red', 'wheels'];
      const keys = task.cards[0]!.map(ruleKey);
      const eaten = task.shown.filter(({ who }) => who).map(({ id }) => id);
      for (const half of halves) {
        expect(keys).toContain(half);
        expect(eaten.filter((id) => likes([half], id, task.names))).toHaveLength(1);
      }
    }));

  it('20: every word can be counted, and near ones are among the answers', () =>
    every(20, (task) => {
      for (const id of [...task.things, ...task.shown.map((one) => one.id)])
        expect(lettersIn(task.names[id])).not.toBeNull();
      expect(task.cards[0]!.filter(([taste]) => taste!.startsWith('long:'))).toHaveLength(3);
    }));

  it('knows what a letter is', () => {
    expect(lettersIn('Käse')).toBe(4);
    expect(lettersIn('Ka\u0308se')).toBe(4);
    expect(lettersIn('T-shirt')).toBeNull();
    expect(lettersIn('ice cream')).toBeNull();
  });
});
