import { Component, signal } from '@angular/core';
import { vi } from 'vite-plus/test';
import { TestBed } from '@angular/core/testing';
import { CompletionService } from '../core/completion';
import { en } from '../core/messages';
import { LevelWinnings } from './level-winnings';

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
