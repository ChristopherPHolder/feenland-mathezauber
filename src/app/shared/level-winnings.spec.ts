import { Component, signal } from '@angular/core';
import { vi } from 'vite-plus/test';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { routes } from '../app.routes';
import { AdventureStore } from '../core/adventure/adventure-store';
import { TripStore } from '../core/valley/trip-store';
import { VoyageStore } from '../core/valley/voyage-store';
import { CompletionService } from '../core/completion';
import { FactMemory } from '../core/facts/fact-memory';
import { en } from '../core/messages/en';
import { bookChapters } from '../core/schoolbook/book-stops';
import { worlds } from '../game-catalog';
import { LevelWinnings } from './level-winnings';
import { TRIAL, writeRegistry } from '../core/players/player-storage';

@Component({
  imports: [LevelWinnings],
  template: `<section class="card" tabindex="-1">
    <app-level-winnings [levelId]="levelId()" />
  </section>`,
})
class Host {
  readonly levelId = signal('gondola-1');
}

function render() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  return { fixture, element: fixture.nativeElement as HTMLElement };
}

describe('LevelWinnings', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('opens by itself with the stars and awards the level just recorded', () => {
    TestBed.inject(CompletionService).finish({
      levelId: 'gondola-1',
      completed: true,
      mastered: true,
      stars: 2,
    });
    const { element } = render();
    const dialog = element.querySelector('ui-winnings-dialog')!;
    expect(dialog.querySelector('h2')!.textContent).toContain(en.wellDone);
    expect(dialog.querySelectorAll('.win-star.earned')).toHaveLength(2);
    expect(dialog.textContent).toContain(en.completedLabel);
    expect(dialog.textContent).toContain(en.masteryEarned);
    expect(dialog.textContent).toContain(en.gondolaChapter);
  });

  it('says what the new stars bring for the valley, and nothing after a replay', () => {
    const finish = () => {
      TestBed.inject(CompletionService).finish({
        levelId: 'gondola-1',
        completed: true,
        mastered: false,
        stars: 2,
      });
      return render().element.querySelector('.seeds')?.textContent.trim();
    };
    expect(finish()).toContain('New for your Dragon Valley: +2');
    expect(finish()).toBeUndefined();
  });

  it('says that the flying ship is finished until it sails, but not after a replay', () => {
    const voyage = TestBed.inject(VoyageStore);
    voyage.build(voyage.needed() - 2);
    const finish = () => {
      TestBed.inject(CompletionService).finish({
        levelId: 'gondola-1',
        completed: true,
        mastered: false,
        stars: 2,
      });
      return render().element.querySelector('ui-winnings-dialog')!.textContent;
    };
    expect(finish()).toContain('The flying ship is finished!');
    expect(finish()).not.toContain('The flying ship');
  });

  it('says when these stars brought a dragon back from its trip', () => {
    TestBed.inject(TripStore).send('ember', 'market');
    for (const [levelId, stars] of [
      ['gondola-1', 2],
      ['gondola-2', 1],
    ] as const)
      TestBed.inject(CompletionService).finish({
        levelId,
        completed: true,
        mastered: false,
        stars,
      });
    const { fixture, element } = render();
    fixture.componentInstance.levelId.set('gondola-2');
    fixture.detectChanges();
    expect(element.querySelector('ui-winnings-dialog')!.textContent).toMatch(
      /\S+ is back with a postcard!/,
    );
  });

  it('names the facts that turned to gold in the round, once', () => {
    const facts = TestBed.inject(FactMemory);
    facts.missed('7 × 8', new Date(2026, 0, 1));
    facts.startRound();
    for (const day of [1, 2, 5, 12]) facts.known('7 × 8', new Date(2026, 0, day));
    const finish = () =>
      TestBed.inject(CompletionService).finish({
        levelId: 'gondola-1',
        completed: true,
        mastered: false,
        stars: 2,
      });
    finish();
    expect(render().element.querySelector('.gold')?.textContent).toBe('Now golden: 7 × 8');
    finish();
    expect(render().element.querySelector('.gold')).toBeNull();
  });

  it('shows a trial round as not kept, with no stars or awards (#514)', () => {
    writeRegistry(localStorage, { version: 2, active: TRIAL, players: [], trialAvatar: null });
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    TestBed.inject(CompletionService).finish({
      levelId: 'gondola-1',
      completed: true,
      mastered: true,
      stars: 3,
    });
    const { element } = render();
    const dialog = element.querySelector('ui-winnings-dialog')!;
    expect(dialog.querySelectorAll('.win-star.earned')).toHaveLength(0);
    expect(dialog.textContent).not.toContain(en.masteryEarned);
    expect(dialog.querySelector('.not-kept')?.textContent).toContain('Not kept');
    expect(dialog.querySelector('.not-kept a')?.getAttribute('href')).toBe('/start/new');
  });

  it('leads a game played from the school book on to the next card of the chapter', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const router = TestBed.inject(Router);
    const stops = bookChapters(worlds).get(1)!;
    const at = stops.findIndex((stop) => stop.id === 'zr2-8-1');
    const [first, second] = [stops[at], stops[at + 1]];
    await router.navigateByUrl('/book');
    await router.navigateByUrl(router.createUrlTree([...first!.link]));
    TestBed.inject(CompletionService).finish({
      levelId: first!.id,
      completed: true,
      mastered: false,
      stars: 2,
    });
    const { fixture, element } = render();
    fixture.componentInstance.levelId.set(first!.id);
    fixture.detectChanges();
    const buttons = [...element.querySelectorAll<HTMLButtonElement>('ui-winnings-dialog .button')];
    expect(buttons.map((button) => button.textContent?.trim())).toEqual([en.bookNext, en.bookStay]);
    buttons[0]!.click();
    await fixture.whenStable();
    expect(router.url).toBe(
      router.serializeUrl(
        router.createUrlTree([...second!.link], { queryParams: second!.query ?? {} }),
      ),
    );
  });

  it("goes on with today's adventure, and from the last stop to the page it found", async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const router = TestBed.inject(Router);
    const adventure = TestBed.inject(AdventureStore);
    adventure.open();
    const [first, second, third] = adventure.stops().map((stop) => stop.levelId);
    adventure.finish(second!);
    const finish = async (levelId: string) => {
      TestBed.inject(CompletionService).finish({
        levelId,
        completed: true,
        mastered: false,
        stars: 2,
      });
      const { fixture, element } = render();
      fixture.componentInstance.levelId.set(levelId);
      fixture.detectChanges();
      const buttons = [...element.querySelectorAll<HTMLButtonElement>('.button')];
      const labels = buttons.map((button) => button.textContent?.trim());
      buttons[0]!.click();
      await fixture.whenStable();
      return [labels, router.url];
    };
    expect(await finish(first!)).toEqual([['On with the adventure', en.bookStay], '/today']);
    expect(await finish(third!)).toEqual([
      ['Open the new story page', en.bookStay],
      '/today?page=1',
    ]);
    // Once more on the same day: no second page, but still the way back.
    expect(await finish(third!)).toEqual([['On with the adventure', en.bookStay], '/today']);
  });

  it('leaves mastery out when the round did not master the level', () => {
    TestBed.inject(CompletionService).finish({
      levelId: 'gondola-1',
      completed: true,
      mastered: false,
      stars: 1,
    });
    const { element } = render();
    const dialog = element.querySelector('ui-winnings-dialog')!;
    expect(dialog.querySelectorAll('.win-star.earned')).toHaveLength(1);
    expect(dialog.textContent).not.toContain(en.masteryEarned);
  });

  it('stays shut when the last recorded result belongs to another level', () => {
    TestBed.inject(CompletionService).finish({
      levelId: 'gondola-2',
      completed: true,
      mastered: true,
      stars: 3,
    });
    const { element } = render();
    expect(element.querySelector('ui-winnings-dialog')).toBeNull();
  });

  it('goes away from its button and hands focus back to the finish card', () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame'] });
    try {
      TestBed.inject(CompletionService).finish({
        levelId: 'gondola-1',
        completed: true,
        mastered: true,
        stars: 3,
      });
      const { fixture, element } = render();
      element.querySelector<HTMLButtonElement>('ui-winnings-dialog .button')!.click();
      fixture.detectChanges();
      vi.advanceTimersToNextFrame();
      expect(element.querySelector('ui-winnings-dialog')).toBeNull();
      expect(document.activeElement).toBe(element.querySelector('.card'));
    } finally {
      vi.useRealTimers();
    }
  });
});
