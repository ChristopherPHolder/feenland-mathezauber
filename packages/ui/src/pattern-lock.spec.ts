import { TestBed } from '@angular/core/testing';
import { PatternLock, patternWithDot } from './pattern-lock';

const NAMES = Array.from({ length: 9 }, (_, dot) => `Dot ${dot + 1}`);

function render(inputs: Record<string, unknown> = {}) {
  const fixture = TestBed.createComponent(PatternLock);
  fixture.componentRef.setInput('label', 'Draw your pattern');
  fixture.componentRef.setInput('dotLabels', NAMES);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  const drawn: (readonly number[])[] = [];
  fixture.componentInstance.drawn.subscribe((pattern) => drawn.push(pattern));
  const host = fixture.nativeElement as HTMLElement;
  return { fixture, host, drawn, pattern: () => fixture.componentInstance.pattern() };
}

const pointer = (type: string, x: number, y: number) =>
  new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 7, button: 0 });

describe('PatternLock', () => {
  it('takes a jumped dot on the way, as a phone does', () => {
    expect(patternWithDot([], 0)).toEqual([0]);
    expect(patternWithDot([0], 2)).toEqual([0, 1, 2]);
    expect(patternWithDot([0, 1, 2], 6)).toEqual([0, 1, 2, 4, 6]);
    expect(patternWithDot([4, 0], 8)).toEqual([4, 0, 8]);
    expect(patternWithDot([0, 1], 1)).toEqual([0, 1]);
    expect(patternWithDot([0], 5)).toEqual([0, 5]);
  });

  it('builds the pattern from dot buttons for keyboards, switches and taps', () => {
    const { fixture, host, pattern } = render();
    const pad = host.querySelector('[role=group]');
    expect(pad?.getAttribute('aria-label')).toBe('Draw your pattern');
    const dots = [...host.querySelectorAll<HTMLButtonElement>('button.dot')];
    expect(dots.map((dot) => dot.getAttribute('aria-label'))).toEqual(NAMES);
    dots[0]!.click();
    dots[8]!.click();
    dots[2]!.click();
    fixture.detectChanges();
    expect(pattern()).toEqual([0, 4, 8, 5, 2]);
    expect(dots.filter((dot) => dot.getAttribute('aria-pressed') === 'true')).toHaveLength(5);
    expect(host.querySelector('polyline')?.getAttribute('points')).toBe(
      '50,50 150,150 250,250 250,150 250,50',
    );
  });

  it('follows a finger through the dots and hands over the pattern when it lifts', () => {
    const { fixture, host, drawn, pattern } = render();
    const pad = host.querySelector<HTMLElement>('.pad')!;
    pad.getBoundingClientRect = () => new DOMRect(0, 0, 300, 300);
    pad.dispatchEvent(pointer('pointerdown', 50, 50));
    pad.dispatchEvent(pointer('pointermove', 150, 90));
    pad.dispatchEvent(pointer('pointermove', 250, 50));
    fixture.detectChanges();
    expect(pattern()).toEqual([0, 1, 2]);
    expect(host.querySelector('line.reaching')).toBeTruthy();
    pad.dispatchEvent(pointer('pointermove', 250, 250));
    pad.dispatchEvent(pointer('pointerup', 250, 250));
    fixture.detectChanges();
    expect(pattern()).toEqual([0, 1, 2, 5, 8]);
    expect(drawn).toEqual([[0, 1, 2, 5, 8]]);
    expect(host.querySelector('line.reaching')).toBeNull();
    // The click that follows the finger's lift does not add its dot twice.
    host
      .querySelectorAll<HTMLButtonElement>('button.dot')[8]!
      .dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    expect(pattern()).toEqual([0, 1, 2, 5, 8]);
    // A new line starts over.
    pad.dispatchEvent(pointer('pointerdown', 150, 150));
    expect(pattern()).toEqual([4]);
  });

  it('adds up dots tapped one by one, and hands nothing over for a tap', () => {
    const { host, drawn, pattern } = render();
    const pad = host.querySelector<HTMLElement>('.pad')!;
    pad.getBoundingClientRect = () => new DOMRect(0, 0, 300, 300);
    for (const [x, y] of [
      [50, 50],
      [250, 50],
      [250, 250],
    ] as const) {
      pad.dispatchEvent(pointer('pointerdown', x, y));
      pad.dispatchEvent(pointer('pointerup', x, y));
    }
    expect(pattern()).toEqual([0, 1, 2, 5, 8]);
    expect(drawn).toEqual([]);
  });

  it('ignores a finger while disabled', () => {
    const { host, pattern } = render({ disabled: true });
    const pad = host.querySelector<HTMLElement>('.pad')!;
    pad.getBoundingClientRect = () => new DOMRect(0, 0, 300, 300);
    pad.dispatchEvent(pointer('pointerdown', 50, 50));
    expect(pattern()).toEqual([]);
    expect(host.querySelector<HTMLButtonElement>('button.dot')?.disabled).toBe(true);
  });

  it('shows a pattern as a numbered picture, the first dot marked', () => {
    const { host } = render({ display: true, pattern: [4, 0, 8, 5], label: 'Pattern of Mia' });
    expect(host.querySelector('button')).toBeNull();
    const svg = host.querySelector('svg');
    expect(svg?.getAttribute('role')).toBe('img');
    expect(svg?.getAttribute('aria-label')).toBe('Pattern of Mia');
    expect([...host.querySelectorAll('text')].map((text) => text.textContent?.trim())).toEqual([
      '2',
      '1',
      '4',
      '3',
    ]);
    expect(host.querySelectorAll('circle.is-on')).toHaveLength(4);
    expect(host.querySelector('circle.is-first')?.getAttribute('cx')).toBe('150');
  });
});
