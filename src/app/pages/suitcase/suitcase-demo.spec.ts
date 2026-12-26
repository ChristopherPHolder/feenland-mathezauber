import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vite-plus/test';
import { type DemoRules, demoSteps, demoThings, SuitcaseDemo } from './suitcase-demo';
import { suitcaseStages } from './suitcase-levels';

const PLAIN: DemoRules = {
  way: 'there',
  step: 1,
  staysHome: false,
  fresh: false,
  others: null,
  swaps: null,
};
const taps = (rules: DemoRules) =>
  demoSteps(rules)
    .map((one) => one.tap)
    .filter((tap, index, all) => tap !== null && tap !== all[index - 1]);

describe('the how-to-play film', () => {
  it('packs the two things back in the order of the trip', () => {
    expect(taps(PLAIN)).toEqual([0, 1]);
    expect(taps({ ...PLAIN, way: 'back' })).toEqual([1, 0]);
    expect(taps({ ...PLAIN, way: 'either' })).toEqual([1, 0]);
    // The first thing stayed at home, so it is not packed again.
    expect(taps({ ...PLAIN, staysHome: true })).toEqual([1, 2]);
    // The first two changed places; the third stayed where it was.
    expect(taps({ ...PLAIN, swaps: [1] })).toEqual([1, 0, 2]);
    // The two that were in the case are left alone.
    expect(taps({ ...PLAIN, fresh: true, others: [2] })).toEqual([2, 3]);
  });

  it('tells a story that adds up on every trip', () => {
    for (const stage of suitcaseStages)
      for (const one of demoSteps(stage)) {
        expect(one.at).toHaveLength(demoThings(stage).length);
        expect(one.filled).toBeLessThanOrEqual(one.at.filter((place) => place === 'case').length);
        expect(one.at.filter((place) => place === 'shown').length).toBeLessThanOrEqual(1);
      }
  });

  it('shows each rule of a trip in a picture of its own', () => {
    const captions = (rules: DemoRules) => new Set(demoSteps(rules).map((one) => one.caption));
    for (const stage of suitcaseStages) {
      const seen = captions(stage);
      expect(seen.has('filmHome'), `level ${stage.stage}`).toBe(stage.staysHome);
      expect(seen.has('filmWay'), `level ${stage.stage}`).toBe(stage.way === 'either');
      expect(seen.has('filmBack'), `level ${stage.stage}`).toBe(stage.way === 'back');
      expect(seen.has('filmPairs'), `level ${stage.stage}`).toBe(stage.step === 2);
      expect(seen.has('filmFresh'), `level ${stage.stage}`).toBe(stage.fresh && !stage.others);
      expect(seen.has('filmOthers'), `level ${stage.stage}`).toBe(!!stage.others);
      expect(seen.has('filmSwap'), `level ${stage.stage}`).toBe(!!stage.swaps);
    }
  });

  it('counts four chapters and describes itself in words', async () => {
    const fixture = TestBed.createComponent(SuitcaseDemo);
    fixture.componentRef.setInput('rules', PLAIN);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('ui-film-controls li')).toHaveLength(4);
    expect(el.querySelector('.film')!.getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelector('p.sr-only')!.textContent!.length).toBeGreaterThan(20);
  });
});
