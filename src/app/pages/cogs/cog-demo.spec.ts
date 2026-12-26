import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { works } from './cog-boards';
import { CogDemo, demoSteps, FILMS } from './cog-demo';
import { nowOf, startPlay } from './cog-game';
import { overlaps } from './cog-gears';
import { cogTranslations } from './cog-messages';
import { cogStages, type FilmKind } from './cog-stages';

const KINDS = Object.keys(FILMS) as FilmKind[];
const en = cogTranslations.en;

describe('the film of The Music Box', () => {
  it.each(KINDS)('%s: ends with everybody dancing', (kind) => {
    const { board } = FILMS[kind];
    const steps = demoSteps(kind);
    expect(steps.reduce((ms, { ms: more }) => ms + more, 0)).toBeLessThan(30_000);
    expect(steps[0]!.play.board).toBe(board);
    const last = steps.at(-1)!;
    expect(last.caption).toBe('capDone');
    expect(last.play.solved).toBe(true);
    // What is said is so: it goes the wrong way only while somebody is not happy with it.
    for (const { caption, play } of steps)
      if (caption === 'capWrong') expect(play).toMatchObject({ runs: true, solved: false });
    // No cog lies on another one, and there is something to do.
    board.cogs.forEach((cog, n) =>
      board.cogs.slice(0, n).forEach((other) => expect(overlaps(cog, other)).toBe(false)),
    );
    if (['set', 'take', 'seat', 'twist'].includes(board.kind))
      expect(works(board, startPlay(board).put)).toBe(false);
  });

  it('shows the ring that blocks itself', () => {
    expect(nowOf(startPlay(FILMS.stuck.board)).stuck).not.toBeNull();
  });

  it('shows on every level how that level is played', () => {
    expect(new Set(cogStages.map(({ film }) => film))).toEqual(new Set(KINDS));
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
    it.each(KINDS)('%s: plays once by itself and rests on its last picture', async (kind) => {
      const fixture = TestBed.createComponent(CogDemo);
      fixture.componentRef.setInput('kind', kind);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      const caption = () => root.querySelector('.caption')?.textContent?.trim();
      expect(caption()).not.toContain('{');
      for (let t = 0; t < 32_000; t += 250) {
        vi.advanceTimersByTime(250);
        fixture.detectChanges();
        await Promise.resolve();
      }
      expect(caption()).toBe(en.capDone);
      expect(root.querySelectorAll('.film button, .film [role=status]')).toHaveLength(0);
    });
  });
});
