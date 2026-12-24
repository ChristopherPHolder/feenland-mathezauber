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
});
