import { describe, expect, it } from 'vite-plus/test';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { routes } from '../../app.routes';
import { lessonGames, suggestedGame } from '../../core/schoolbook/lesson-games';
import { lessonKnowledge } from '../../core/schoolbook/schoolbook';
import { beyond, isTrue } from '../../core/schoolbook/statement';
import { lessonById } from '../../core/schoolbook/syllabus';
import { openRoute } from '../../testing/route-harness';
import { answer, Duel, SPRITES, startDuel } from './duel';
import {
  LESSON_ENERGY,
  lessonAsker,
  lessonSprite,
  nextLesson,
  playableLesson,
} from './duel-lesson';

function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Plays a lesson duel with right answers only, slow or quick, and lists every sum it asked. */
function playLesson(id: string, seed: number, quick: boolean) {
  const random = seeded(seed);
  const lesson = lessonById(id)!;
  let duel: Duel = startDuel(lessonSprite(lesson), 'fire', random, lessonAsker(id));
  const asked = [duel.question];
  while (duel.phase === 'fighting' && asked.length < 60) {
    duel = answer(duel, duel.question.answer, quick ? 1 : 30, 'relaxed', random);
    if (duel.phase === 'fighting') asked.push(duel.question);
  }
  return { duel, asked };
}

describe('Dragon Duels for a school-book lesson', () => {
  it('meets a new ordinary sprite each chapter, never the boss', () => {
    const chapters = [1, 2, 3, 4, 5, 6, 7, 8].map(
      (chapter) => lessonSprite({ ...lessonById('zr2-31')!, chapter }).id,
    );
    expect(new Set(chapters.slice(0, 7)).size).toBe(7);
    expect(chapters).not.toContain('grumble');
    const sprite = lessonSprite(lessonById('zr2-120')!);
    expect(sprite).toMatchObject({ energy: LESSON_ENERGY, boss: false, example: '7 × 3 = □' });
    expect(SPRITES.map((entry) => entry.id)).toContain(sprite.id);
  });

  it('plays only lessons that have questions, and names the next one in the book', () => {
    expect(playableLesson('zr2-31')?.id).toBe('zr2-31');
    expect(playableLesson('dragon-duel-3')).toBeUndefined();
    expect(nextLesson('zr2-31')?.id).toBe('zr2-33');
    expect(nextLesson('zr2-202')).toBeUndefined();
  });

  it('can be played as a duel from the lesson page', () => {
    expect(lessonGames('zr2-31').map((entry) => entry.game)).toContain('duel');
    expect(lessonGames('zr2-8').some((entry) => entry.game === 'duel')).toBe(true);
    const suggested = ['zr2-8', 'zr2-9', 'zr2-13', 'zr2-14', 'zr2-16'].map(suggestedGame);
    expect(suggested).toContain('duel');
  });

  // Every sum a lesson duel shows comes from the lesson: true, and nothing beyond its page.
  it.each(['zr2-31', 'zr2-120', 'zr2-8', 'zr2-117', 'zr2-162', 'zr2-191', 'zr2-202'])(
    'asks only %s’s own questions, slow or quick',
    (id) => {
      const known = lessonKnowledge(lessonById(id)!);
      for (const quick of [false, true]) {
        const { duel, asked } = playLesson(id, id.length * 31 + (quick ? 7 : 0), quick);
        expect(duel.phase).toBe('won');
        // About fifteen right answers: two to three minutes of book sums.
        expect(asked.length).toBeGreaterThanOrEqual(8);
        expect(asked.length).toBeLessThanOrEqual(20);
        for (const question of asked) {
          expect(isTrue(question.text, question.answer), question.text).toBe(true);
          expect(beyond(question.text, question.answer, known), question.text).toEqual([]);
          expect(question.choices).toHaveLength(4);
          expect(new Set(question.choices).size).toBe(4);
          expect(question.choices).toContain(question.answer);
        }
        // No question comes twice while the lesson still has new ones.
        const first = asked.slice(0, 10).map((question) => question.key);
        expect(new Set(first).size, first.join(' | ')).toBe(first.length);
      }
    },
  );

  it('starts at the lesson’s usual round and reaches its hard questions as the child flies', () => {
    const { asked } = playLesson('zr2-120', 5, true);
    expect(asked[0].tier).toBe(1);
    expect(asked.some((question) => question.tier === 2)).toBe(true);
    // A slow child eases off to the lesson's easy round.
    let duel = startDuel(
      lessonSprite(lessonById('zr2-120')!),
      'fire',
      seeded(9),
      lessonAsker('zr2-120'),
    );
    const wrong = duel.question.choices.find((choice) => choice !== duel.question.answer)!;
    duel = answer(duel, wrong, 30, 'off', seeded(9));
    duel = answer(duel, duel.question.answer, 30, 'off', seeded(9));
    expect(duel.question.tier).toBe(0);
  });

  it('opens the duel at /lesson/<id>/duel', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const harness = await openRoute('/lesson/zr2-31/duel');
    const page = harness.routeNativeElement!;
    expect(page.querySelector('app-dragon-duel')).not.toBeNull();
    expect(page.querySelector('#game-title')?.textContent).toContain('The 2 times table');
    expect(page.querySelector('.level-strip')).toBeNull();
  });

  it('shows the duel on the hub cards of the lessons it suggests', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const harness = await openRoute('/games');
    const cards = [
      ...harness.routeNativeElement!.querySelectorAll<HTMLAnchorElement>('a[href^="/lesson/"]'),
    ].filter((card) => card.getAttribute('href')!.endsWith('/duel'));
    expect(cards.length).toBeGreaterThan(5);
    for (const card of cards) {
      expect(suggestedGame(card.id)).toBe('duel');
      expect(card.querySelector('.level-game ui-emblem')).not.toBeNull();
      expect(card.textContent).toContain('Dragon Duels');
    }
  });
});
