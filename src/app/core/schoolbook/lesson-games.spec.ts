import { describe, expect, it } from 'vite-plus/test';
import type { Random } from './formats';
import { lessonChoices, lessonComparisons, lessonGames, suggestedGame } from './lesson-games';
import { lessonKnowledge, playableLessons } from './schoolbook';
import { read } from './statement';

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
    for (const lesson of playableLessons) {
      const games = lessonGames(lesson.id).map((entry) => entry.game);
      expect(games).toContain('castle');
      expect(games).toContain(suggestedGame(lesson.id));
    }
  });

  // The crocodile's snacks are the lesson's own sums: each comparison must be true and stay in
  // the lesson's range.
  it.each(playableLessons.map((lesson) => [lesson.id, lesson] as const))(
    'compares only true, in-range sums for %s',
    (id, lesson) => {
      const max = lessonKnowledge(lesson).max;
      const round = lessonComparisons(id, 12, seeded(lesson.page));
      for (const { left, right, answer } of round) {
        const statement = `${left.text} ${answer} ${right.text}`;
        expect(read(statement).ok, statement).toBe(true);
        expect(left.value <= max && right.value <= max, statement).toBe(true);
      }
    },
  );
});
