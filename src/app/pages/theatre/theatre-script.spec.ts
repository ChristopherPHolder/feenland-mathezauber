import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { playOf } from './theatre-plays';
import { createRound, theatreStages, type Told } from './theatre-rounds';
import {
  type ClothSpot,
  MOST_DISHES,
  MOST_THINGS,
  performanceOf,
  questionTableau,
  STAGE,
  type Tableau,
  type ThingSpot,
} from './theatre-script';
import { sumValue } from './theatre-sums';

/** A few hundred stories of every level, cards included. */
const stories: Told[] = theatreStages.flatMap((stage) => {
  const random = seeded(stage.stage * 31);
  return Array.from({ length: 25 }, () => createRound(stage, random)).flatMap((round) =>
    round.flatMap((story) => [story, ...(story.cards ?? []).filter((c) => c.play !== story.play)]),
  );
});
const where = (story: Told) => `${story.play} ${JSON.stringify(story.numbers)}`;

const seen = (thing: ThingSpot) => thing.scale > 0 && Math.abs(thing.x) <= STAGE.half;
const behind = (cloth: ClothSpot, thing: ThingSpot) =>
  cloth.down && Math.abs(thing.x - cloth.x) <= cloth.width / 2 && thing.y <= cloth.height;
const uncovered = ({ things, cloths }: Tableau) =>
  things.filter((thing) => seen(thing) && !cloths.some((cloth) => behind(cloth, thing)));

describe('what the puppets act', () => {
  it('starts with something to see and ends at the question', () => {
    for (const story of stories) {
      const { story: beats, ending } = performanceOf(story);
      expect(beats.at(-1)!.line, where(story)).toBe('ask');
      expect(beats.filter((beat) => beat.line === 'ask').length).toBeGreaterThan(0);
      expect(ending.length).toBeGreaterThan(0);
      expect(ending.at(-1)!.tableau.puppets.length).toBeGreaterThan(0);
      const lines = beats.map((beat) => (beat.line === 'ask' ? 99 : Number(beat.line)));
      expect(lines, where(story)).toEqual([...lines].sort((x, y) => x - y));
      const seconds = beats.reduce((sum, beat) => sum + beat.seconds, 0);
      expect(seconds).toBeGreaterThan(3);
      expect(seconds, where(story)).toBeLessThan(16);
    }
  });

  it('gives the same picture for the same story object', () => {
    expect(performanceOf(stories[0])).toBe(performanceOf(stories[0]));
  });

  it('asks in one place, and never shows the answer before the child found it', () => {
    for (const story of stories) {
      const answer = sumValue(story.sum);
      const known = Object.values(story.numbers) as number[];
      for (const { tableau } of performanceOf(story).story)
        for (const board of tableau.boards)
          if (board.down && board.value !== null)
            expect(known, `${where(story)}: ${board.id}`).toContain(board.value);
      const ask = questionTableau(story);
      const places = [
        ...ask.cloths.filter((cloth) => cloth.down && cloth.ask),
        ...ask.boards.filter((board) => board.down && board.value === null),
      ];
      expect(places.length, where(story)).toBeGreaterThan(0);
      // One board hung under a cloth's "?" would give the answer away as well.
      expect(
        ask.boards.some((board) => board.down && board.value === answer),
        where(story),
      ).toBe(known.includes(answer));
    }
  });

  it('hangs every number the child needs over the stage', () => {
    for (const story of stories) {
      const shown = questionTableau(story)
        .boards.filter((board) => board.down)
        .map((board) => board.value);
      const { a, b, c, x } = story.numbers;
      const { shape } = playOf(story.play);
      // Groups and sharers are counted: each has a board or a cloth of its own.
      const needed =
        shape === 'groups' ? [b] : shape === 'sharing' ? [a] : [a, b, c, x].filter((n) => n);
      for (const n of needed) expect(shown, where(story)).toContain(n);
      if (shape === 'groups') expect(shown.filter((n) => n === b)).toHaveLength(a);
      if (shape === 'groups' || shape === 'sharing') {
        const crowd = playOf(story.play).crowd;
        const count = shape === 'groups' ? a : b;
        expect(
          questionTableau(story).puppets.filter((puppet) => puppet.kind === crowd),
          where(story),
        ).toHaveLength(count);
      }
    }
  });

  it('keeps what nobody knows under the cloth', () => {
    for (const story of stories) {
      const { shape } = playOf(story.play);
      if (!['join', 'parts', 'groups', 'sharing'].includes(shape)) continue;
      expect(uncovered(questionTableau(story)), where(story)).toEqual([]);
    }
  });

  it('shows the right amount when the cloth is gone', () => {
    let checked = 0;
    for (const story of stories) {
      const { tableau } = performanceOf(story).ending.at(-1)!;
      const answer = sumValue(story.sum);
      expect(
        tableau.cloths.some((cloth) => cloth.down),
        where(story),
      ).toBe(false);
      expect(
        tableau.boards.some((board) => board.down && board.value === answer),
        where(story),
      ).toBe(true);
      if (tableau.baskets.some((basket) => basket.scale > 0)) continue;
      const { a, b } = story.numbers;
      const count = tableau.things.filter(seen).length;
      checked++;
      switch (playOf(story.play).shape) {
        case 'join':
        case 'parts':
          expect(count, where(story)).toBe(a + b);
          break;
        case 'groups':
          expect(count, where(story)).toBe(a * b);
          break;
        case 'sharing':
        case 'pack':
          expect(count, where(story)).toBe(a);
          break;
        case 'away':
          // What went is eaten or flown, or stands beside its new owner.
          expect([answer, a], where(story)).toContain(count);
          break;
      }
    }
    expect(checked).toBeGreaterThan(1000);
  });

  it('has room for all of it', () => {
    for (const story of stories) {
      const { story: beats, ending } = performanceOf(story);
      for (const { tableau } of [...beats, ...ending]) {
        expect(tableau.things.filter(seen).length).toBeLessThanOrEqual(MOST_THINGS);
        expect(tableau.trays.filter((tray) => /^d\d/.test(tray.id)).length).toBeLessThanOrEqual(
          MOST_DISHES,
        );
        for (const thing of tableau.things.filter(seen)) {
          expect(thing.y, where(story)).toBeGreaterThan(0);
          expect(thing.y, where(story)).toBeLessThan(STAGE.height);
        }
        for (const board of tableau.boards.filter((item) => item.down))
          expect(Math.abs(board.x), where(story)).toBeLessThan(STAGE.half);
        // No two things on top of each other.
        const spots = new Set(
          tableau.things.filter(seen).map(({ x, y }) => `${x.toFixed(2)},${y.toFixed(2)}`),
        );
        expect(spots.size, where(story)).toBe(tableau.things.filter(seen).length);
        for (const list of [tableau.puppets, tableau.things, tableau.boards, tableau.trays])
          expect(new Set(list.map((spot) => spot.id)).size).toBe(list.length);
      }
    }
  });
});
