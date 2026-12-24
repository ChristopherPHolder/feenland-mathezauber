import { describe, expect, it } from 'vite-plus/test';
import type { Random } from './formats';
import { lessonGames, suggestedGame } from './lesson-games';
import { lessonKnowledge } from './lesson-plans';
import { feedsCrocodile, LESSON_SNACKS, lessonChoices, lessonComparisons } from './lesson-rounds';
import { beyond, read } from './statement';
import { lessons } from './syllabus';
import { WITHOUT_CROCODILE } from './without-crocodile';

function seeded(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('lesson games', () => {
  it('offers four different choices with the answer among them, never negative', () => {
    const random = seeded(3);
    for (const answer of [0, 1, 2, 9, 10, 47, 100, 543]) {
      const choices = lessonChoices(answer, random);
      expect(choices).toHaveLength(4);
      expect(new Set(choices).size).toBe(4);
      expect(choices).toContain(answer);
      expect(choices.every((choice) => choice >= 0)).toBe(true);
    }
  });

  it('plays every lesson in at least the castle, and suggests one of its games', () => {
    for (const lesson of lessons) {
      const games = lessonGames(lesson.id).map((entry) => entry.game);
      expect(games).toContain('castle');
      expect(games).toContain(suggestedGame(lesson.id));
    }
  });

  // The crocodile's snacks are the lesson's own sums: each comparison must be true and stay in
  // the lesson's range.
  it.each(lessons.map((lesson) => [lesson.id, lesson] as const))(
    'compares only true, in-range sums for %s',
    (id, lesson) => {
      const max = lessonKnowledge(lesson).max;
      const round = lessonComparisons(id, 12, seeded(lesson.page));
      for (const { left, right, answer } of round) {
        const statement = `${left.text} ${answer} ${right.text}`;
        expect(read(statement).ok, statement).toBe(true);
        expect(left.value <= max && right.value <= max, statement).toBe(true);
        // Nothing the class has not learnt: `12 T` is 120 and `4 kg` is 400 dag.
        expect(beyond(statement, 0, lessonKnowledge(lesson)), statement).toEqual([]);
        // Short enough for a lily pad: three numbers at most on a side.
        for (const side of [left, right])
          expect((side.text.match(/\d+/g) ?? []).length, side.text).toBeLessThanOrEqual(3);
      }
    },
  );

  // The app cannot work this out itself: the question plans are not in the start download.
  it('keeps the list of lessons without the crocodile right', () => {
    const without = lessons.filter((lesson) => !feedsCrocodile(lesson.id));
    expect([...WITHOUT_CROCODILE].sort()).toEqual(without.map((lesson) => lesson.id).sort());
  });

  it('feeds the crocodile only lessons with sums to work out, and then a whole round', () => {
    const fed = lessons.filter((lesson) =>
      lessonGames(lesson.id).some((entry) => entry.game === 'crocodile'),
    );
    // Reading, bundling, completing to 100 and rounding have no worked-out sums. Practice
    // levels with only a few short sums stay with the other games too.
    expect(
      lessons
        .filter((lesson) => !lesson.lesson && !fed.includes(lesson))
        .map((lesson) => lesson.id),
    ).toEqual(['zr2-18', 'zr2-19', 'zr2-33', 'zr2-74', 'zr2-113', 'zr2-177']);
    for (const lesson of fed)
      expect(lessonComparisons(lesson.id, LESSON_SNACKS, seeded(1)), lesson.id).toHaveLength(
        LESSON_SNACKS,
      );
    // A chapter tab is a mix: the castle and the crocodile take turns.
    const suggested = new Set(lessons.map((lesson) => suggestedGame(lesson.id)));
    expect(suggested).toContain('crocodile');
    expect(suggested).toContain('castle');
  });

  // Spot checks on lessons that know little: only the two-times table, or up to the threes.
  it.each(['zr2-31', 'zr2-120', 'zr2-154', 'zr2-191'])(
    'keeps every snack of %s inside what the class knows',
    (id) => {
      const lesson = lessons.find((entry) => entry.id === id)!;
      const known = lessonKnowledge(lesson);
      for (let seed = 1; seed <= 30; seed++)
        for (const { left, right, answer } of lessonComparisons(id, LESSON_SNACKS, seeded(seed)))
          expect(beyond(`${left.text} ${answer} ${right.text}`, 0, known)).toEqual([]);
    },
  );
});
