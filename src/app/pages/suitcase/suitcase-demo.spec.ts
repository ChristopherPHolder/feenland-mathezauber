import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vite-plus/test';
import { demoSteps, SuitcaseDemo } from './suitcase-demo';

describe('the how-to-play film', () => {
  it('packs the two things back in the order of the trip', () => {
    for (const backwards of [false, true]) {
      const taps = demoSteps(backwards)
        .map((one) => one.tap)
        .filter((tap, index, all) => tap !== null && tap !== all[index - 1]);
      expect(taps).toEqual(backwards ? [1, 0] : [0, 1]);
    }
  });

  it('only fills a place once its thing is in the case', () => {
    for (const one of [...demoSteps(false), ...demoSteps(true)])
      expect(one.filled).toBeLessThanOrEqual(one.at.filter((place) => place === 'case').length);
  });

  it('counts four chapters and describes itself in words', async () => {
    const fixture = TestBed.createComponent(SuitcaseDemo);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('ui-film-controls li')).toHaveLength(4);
    expect(el.querySelector('.film')!.getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelector('p.sr-only')!.textContent!.length).toBeGreaterThan(20);
  });
});
