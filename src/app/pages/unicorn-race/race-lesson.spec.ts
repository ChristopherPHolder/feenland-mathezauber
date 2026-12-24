import { describe, expect, it } from 'vite-plus/test';
import { lessonKnowledge, lessonRound } from '../../core/schoolbook/lesson-plans';
import { beyond } from '../../core/schoolbook/statement';
import { lessonById } from '../../core/schoolbook/syllabus';
import { CUP_EASE, paces } from './race';
import {
  lessonCup,
  lessonDeck,
  lessonDifficulty,
  LESSON_LENGTH,
  lessonStage,
  raceLesson,
} from './race-lesson';

function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('race lessons', () => {
  it('knows the playable school-book lessons and nothing else', () => {
    expect(raceLesson('zr2-31')?.pages).toBe('31–32');
    expect(raceLesson('zr2-999')).toBeUndefined();
    expect(raceLesson('unicorn-race-1')).toBeUndefined();
  });

  // A heat runs about twelve sums, more than one lesson round of ten, so the deck keeps drawing.
  it.each(['zr2-8', 'zr2-31', 'zr2-60', 'zr2-120', 'zr2-162', 'zr2-200'])(
    'asks %s only what the class has learnt, with the answer among four choices',
    (id) => {
      const lesson = lessonById(id)!;
      const known = lessonKnowledge(lesson);
      for (const pace of paces) {
        const next = lessonDeck(id, pace, seeded(lesson.page));
        let previous = '';
        for (let n = 0; n < 40; n++) {
          const question = next()!;
          expect(beyond(question.text, question.answer, known), question.text).toEqual([]);
          expect(question.choices).toHaveLength(4);
          expect(new Set(question.choices).size).toBe(4);
          expect(question.choices).toContain(question.answer);
          expect(question.text).not.toBe(previous);
          previous = question.text;
        }
      }
    },
  );

  it.each([
    ['relaxed', 'easy'],
    ['normal', 'medium'],
    ['fast', 'hard'],
  ] as const)('draws the lesson round itself: a %s racer gets its %s round', (pace, level) => {
    const round = lessonRound('zr2-120', level, seeded(5));
    const next = lessonDeck('zr2-120', pace, seeded(5));
    for (const question of round) {
      const asked = next()!;
      expect(asked.text).toBe(question.text);
      expect(asked.answer).toBe(question.answer);
    }
  });

  it('picks the Auto round from her overall form: easy while she takes her time, hard once quick', () => {
    expect(lessonDifficulty('auto')).toBe('medium');
    expect(lessonDifficulty('auto', 1.4)).toBe('easy');
    expect(lessonDifficulty('auto', 0.9)).toBe('medium');
    expect(lessonDifficulty('auto', 0.6)).toBe('hard');
    // A fixed pace decides for itself.
    expect(lessonDifficulty('relaxed', 0.5)).toBe('easy');
    expect(lessonDifficulty('fast', 1.5)).toBe('hard');
    const round = lessonRound('zr2-120', 'hard', seeded(5));
    const next = lessonDeck('zr2-120', 'auto', seeded(5), 0.6);
    for (const question of round) expect(next()!.text).toBe(question.text);
  });

  it('gives a lesson the star cup’s par, so her form there means what it means on a track', () => {
    const stage = lessonStage(lessonById('zr2-120')!);
    expect(stage.parMs).toBe(Math.round(LESSON_LENGTH * 0.38) * 1000);
  });

  it('races a lesson as one daytime race, tuned like the star cup in any scenery', () => {
    expect(lessonCup(1)).toBe('meadow');
    expect(lessonCup(5)).toBe('star');
    expect(lessonCup(11)).toBe('rainbow');
    for (const id of ['zr2-8', 'zr2-120', 'zr2-200']) {
      const stage = lessonStage(lessonById(id)!);
      expect(stage.mode).toBe('race');
      expect(stage.sky).toBe('day');
      expect(stage.length).toBe(LESSON_LENGTH);
      expect(CUP_EASE[stage.cup] * stage.rivals).toBeCloseTo(CUP_EASE.star);
    }
  });
});
