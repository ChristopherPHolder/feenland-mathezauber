import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { catIn, cellOf, push, reach, standsAt } from './maze-board';
import { type DemoKind, demoFrame, demoMaze, demoOf, demoSteps, MazeDemo } from './maze-demo';
import { mazeTranslations } from './maze-messages';
import { mazeStages } from './maze-stages';

const KINDS: readonly DemoKind[] = ['round', 'loose', 'match', 'two', 'cat', 'hatch', 'both', 'three', 'same']; // prettier-ignore
const en = mazeTranslations.en;

describe('the film of The Wandering Library', () => {
  it.each(KINDS)('%s: follows the rules of the game', (kind) => {
    const steps = demoSteps(kind);
    expect(steps.reduce((ms, step) => ms + step.ms, 0)).toBeLessThan(18_000);
    let maze = demoMaze(kind);
    // First there is no way, neither for the mole nor for the hare.
    for (const { tile, who } of steps[0]!.books)
      expect(reach(maze, standsAt(maze, who))).not.toContain(cellOf(maze, tile));
    let pushes = 0;
    steps.forEach((step, n) => {
      if (step.push && step.push.n > pushes) {
        pushes++;
        expect(catIn(maze, step.push.gate)).toBe(false);
        maze = push(maze, step.push.gate, steps[n - 1]!.turn ?? 0);
      }
      expect(step.maze.tiles, `${kind} ${n}`).toEqual(maze.tiles);
      step.maze.at.forEach((_, who) => {
        const [from, to] = [standsAt(maze, who), standsAt(step.maze, who)];
        expect(reach(maze, from)).toContain(to);
      });
      maze = step.maze;
    });
    const last = steps.at(-1)!;
    const { walk, books, mood } = demoFrame(last);
    expect(mood).toBe('found');
    const book = books.find(({ who }) => who === walk.who)!;
    expect(last.maze.at[walk.who]).toBe(book.tile);
  });

  it('shows on every level how that level is played', () => {
    const kinds = mazeStages.map(demoOf);
    expect(kinds).toEqual(['round', 'round', 'round', 'two', 'round', 'round', 'cat', 'loose', 'loose', 'hatch', 'loose', 'loose', 'loose', 'three', 'match', 'match', 'both', 'match', 'same', 'match']); // prettier-ignore
    expect(new Set(kinds)).toEqual(new Set(KINDS));
  });

  describe('on the page', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      TestBed.inject(LocaleService).select('en');
      TestBed.inject(MotionPreference).set(false);
    });
    afterEach(() => {
      TestBed.inject(MotionPreference).set(false);
      vi.useRealTimers();
    });
    it.each(KINDS)('%s: plays once by itself and rests on its last picture', (kind) => {
      const fixture = TestBed.createComponent(MazeDemo);
      fixture.componentRef.setInput('kind', kind);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      const caption = () => root.querySelector('.caption')?.textContent?.trim();
      const steps = demoSteps(kind);
      expect(caption()).toBe(en[steps[0]!.caption]);
      for (let t = 0; t < 30_000; t += 500) {
        vi.advanceTimersByTime(500);
        fixture.detectChanges();
      }
      expect(caption()).toBe(en[steps.at(-1)!.caption]);
      expect(root.querySelectorAll('.film button')).toHaveLength(0);
    });
  });
});
