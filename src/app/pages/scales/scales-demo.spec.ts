import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { demoSteps, ScalesDemo } from './scales-demo';

describe('the film of the giant’s scales', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('feenland.locale', 'en');
  });

  it.each([
    [null, '4', ['3 kg', '7 kg']],
    ['lay', '40', ['30 dag', '70 dag']],
  ] as const)('types the number that levels the box (%s)', (deka, answer, labels) => {
    const fixture = TestBed.createComponent(ScalesDemo);
    fixture.componentRef.setInput('kind', 'missing');
    fixture.componentRef.setInput('deka', deka);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const buttons = [...page.querySelectorAll('.fake')].map((one) => one.textContent.trim());
    const typed = demoSteps('missing', !!deka)
      .map((step) => buttons[step.press] ?? '')
      .filter((text) => /^\d$/.test(text))
      .join('');
    expect(typed).toBe(answer);
    const scene = page.querySelector('app-scales-scene')!.textContent.replace(/\s+/g, ' ');
    for (const label of labels) expect(scene).toContain(label);
  });

  it.each(['order', 'parts', 'trade', 'jug', 'either'] as const)(
    'shows the move of the %s level and ends level',
    (kind) => {
      const fixture = TestBed.createComponent(ScalesDemo);
      fixture.componentRef.setInput('kind', kind);
      fixture.detectChanges();
      const buttons = fixture.nativeElement.querySelectorAll('.fake').length;
      const steps = demoSteps(kind);
      for (const step of steps) expect(step.press).toBeLessThan(buttons);
      // The film presses the pink button before its last picture.
      const presses = steps.map((step) => step.press).filter((press) => press >= 0);
      expect(presses.at(-1)).toBe(buttons - 1);
    },
  );
});
