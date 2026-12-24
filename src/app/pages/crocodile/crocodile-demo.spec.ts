import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { CrocodileDemo } from './crocodile-demo';

describe('CrocodileDemo', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('shows the tap before Kiki eats, then the equal pair, and can play again', async () => {
    const fixture = TestBed.createComponent(CrocodileDemo);
    fixture.detectChanges();
    TestBed.tick();
    const page = fixture.nativeElement as HTMLElement;
    const at = (ms: number) => {
      vi.advanceTimersByTime(ms);
      fixture.detectChanges();
      const finger = page.querySelector('.finger')!.getAttribute('data-at');
      return `${page.querySelector('.sum')!.textContent} ${finger}`;
    };
    expect(at(0)).toBe('3 ○ 8 rest');
    expect(at(1300)).toBe('3 ○ 8 right');
    expect(at(1000)).toBe('3 < 8 rest');
    expect(at(2400)).toBe('6 ○ 6 rest');
    expect(at(1300)).toBe('6 ○ 6 kiki');
    expect(at(1000)).toBe('6 = 6 rest');
    const button = page.querySelector<HTMLButtonElement>('ui-film-controls button')!;
    expect(button.getAttribute('aria-label')).toBe('Play the film again');
    button.click();
    expect(at(0)).toBe('3 ○ 8 rest');
  });
});
