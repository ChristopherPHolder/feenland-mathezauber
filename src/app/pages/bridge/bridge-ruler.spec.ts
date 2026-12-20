import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vite-plus/test';
import { type Ruler, type RulerId, RULERS } from './bridge-levels';
import { BridgeRuler, planNumbers, RULER_CAP } from './bridge-ruler';

@Component({
  imports: [BridgeRuler],
  template: `<app-bridge-ruler
    [ruler]="ruler()"
    [step]="step()"
    [first]="first()"
    [last]="last()"
    [edge]="edge()"
    [hops]="hops()"
    [pulse]="pulse()"
    [flags]="flags()"
  />`,
})
class Host {
  readonly ruler = signal<Ruler>(RULERS.cm10);
  readonly step = signal(30);
  readonly first = signal(0);
  readonly last = signal<number | null>(null);
  readonly edge = signal<'top' | 'bottom'>('top');
  readonly hops = signal<{ from: number; to: number } | null>(null);
  readonly pulse = signal<number | null>(null);
  readonly flags = signal(false);
}

function render(id: RulerId, step: number, change: (host: Host) => void = () => {}) {
  const fixture = TestBed.createComponent(Host);
  const host = fixture.componentInstance;
  host.ruler.set(RULERS[id]);
  host.step.set(step);
  change(host);
  fixture.detectChanges();
  const ruler = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
    'app-bridge-ruler',
  )!;
  const texts = (selector: string) =>
    [...ruler.querySelectorAll(selector)].map((node) => node.textContent?.trim());
  const lefts = (selector: string) =>
    [...ruler.querySelectorAll<HTMLElement>(selector)].map((node) => parseFloat(node.style.left));
  return { fixture, host, ruler, texts, lefts };
}

describe('the DOM ruler', () => {
  it('is decoration, as wide as its steps plus a cap at each end', () => {
    const { ruler } = render('cm10', 30);
    expect(ruler.getAttribute('aria-hidden')).toBe('true');
    expect(ruler.style.width).toBe(`${RULER_CAP + 10 * 30 + RULER_CAP}px`);
  });

  it('draws a mark for every step, the first one a cap in from the left edge', () => {
    const { ruler, lefts } = render('cm10', 30);
    expect(ruler.querySelectorAll('.mark')).toHaveLength(11);
    expect(lefts('.mark').slice(0, 3)).toEqual([RULER_CAP, RULER_CAP + 30, RULER_CAP + 60]);
    // The fives are long marks.
    expect(ruler.querySelectorAll('.mark.is-long')).toHaveLength(3);
  });

  it('numbers every centimetre when there is room, each centred on its mark', () => {
    const { texts, lefts } = render('cm10', 30);
    expect(texts('.number')).toEqual(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10']);
    expect(lefts('.number')[7]).toBe(RULER_CAP + 7 * 30);
  });

  it('keeps every number of the 20 cm ruler on a phone, at the smallest size', () => {
    const { texts } = render('cm20', 17);
    expect(texts('.number')).toHaveLength(21);
    expect(planNumbers(RULERS.cm20, 17, 0, 20)).toEqual({ size: 11, every: 1 });
  });

  it('thins numbers that would touch, keeping the zero and the ones that read naturally', () => {
    expect(render('cm20', 9).texts('.number')).toEqual([
      '0',
      '2',
      '4',
      '6',
      '8',
      '10',
      '12',
      '14',
      '16',
      '18',
      '20',
    ]);
    expect(render('cm20', 5).texts('.number')).toEqual(['0', '5', '10', '15', '20']);
    expect(render('tape', 17).texts('.number')).toEqual([
      '0',
      '20',
      '40',
      '60',
      '80',
      '100',
      '120',
      '140',
      '160',
      '180',
      '200',
    ]);
  });

  it('shows only the fives on the ruler whose marks are to be counted', () => {
    const { texts, ruler } = render('cm20fives', 17);
    expect(texts('.number')).toEqual(['0', '5', '10', '15', '20']);
    expect(ruler.querySelectorAll('.mark')).toHaveLength(21);
  });

  it('numbers the fine ruler in centimetres, with a middle mark at every half', () => {
    const { texts, ruler } = render('mm50', 7);
    expect(texts('.number')).toEqual(['0', '1', '2', '3', '4', '5']);
    expect(ruler.querySelectorAll('.mark')).toHaveLength(51);
    expect(ruler.querySelectorAll('.mark.is-long')).toHaveLength(6);
    expect(ruler.querySelectorAll('.mark.is-mid')).toHaveLength(5);
    expect(ruler.classList.contains('is-fine')).toBe(true);
  });

  it('bands the decimetres and hangs a flag on the rim at the end of each', () => {
    const { texts, ruler } = render('cm30', 12);
    expect(ruler.querySelectorAll('.band')).toHaveLength(3);
    expect(ruler.querySelectorAll('.band.is-alt')).toHaveLength(1);
    expect(texts('.flag')).toEqual(['1\u00a0dm', '2\u00a0dm', '3\u00a0dm']);
    expect(ruler.querySelectorAll('.flag.is-rim')).toHaveLength(3);
    expect(texts('.number')).toEqual(['0', '5', '10', '15', '20', '25', '30']);
  });

  it('puts the metre flags in the number row of the tape whose centimetres start again', () => {
    const { texts, ruler } = render('tapeM', 40);
    expect(texts('.flag')).toEqual(['1\u00a0m', '2\u00a0m']);
    expect(ruler.querySelectorAll('.flag.is-rim')).toHaveLength(0);
    expect(texts('.number').slice(0, 3)).toEqual(['10', '20', '30']);
    expect(texts('.number')).toHaveLength(18);
    expect(ruler.querySelector('.hook')).not.toBeNull();
    expect(ruler.classList.contains('is-tape')).toBe(true);
  });

  it('shows a window of the ruler, torn off where it does not start at zero', () => {
    const { ruler, texts, lefts } = render('cm15', 20, (host) => {
      host.first.set(3);
      host.last.set(9);
    });
    expect(ruler.style.width).toBe(`${RULER_CAP + 6 * 20 + RULER_CAP}px`);
    expect(texts('.number')).toEqual(['3', '4', '5', '6', '7', '8', '9']);
    expect(lefts('.mark')[0]).toBe(RULER_CAP);
    expect(ruler.querySelector('.face.is-torn')).not.toBeNull();
    expect(render('cm15', 20).ruler.querySelector('.face.is-torn')).toBeNull();
  });

  it('names its unit beside the zero when there is room', () => {
    expect(render('cm10', 50).texts('.caption')).toEqual(['cm']);
    expect(render('cm20', 17).texts('.caption')).toEqual([]);
  });

  it('turns its marks to the bottom edge for the ruler lying over a gap', () => {
    const { ruler } = render('cm10', 30, (host) => host.edge.set('bottom'));
    expect(ruler.classList.contains('is-bottom')).toBe(true);
  });

  it('draws one hop per step as a hint, and no numbers with them', () => {
    const { ruler, host, fixture } = render('cm15', 20, (h) => h.hops.set({ from: 2, to: 9 }));
    expect(ruler.querySelectorAll('.hop')).toHaveLength(7);
    expect(ruler.querySelector('.hops')?.textContent?.trim()).toBe('');
    host.hops.set(null);
    fixture.detectChanges();
    expect(ruler.querySelector('.hops')).toBeNull();
  });

  it('hops centimetre by centimetre where a millimetre is too narrow for a hop of its own', () => {
    // 3 → 10 in single steps, 10 → 20 in one hop, 20 → 27 in single steps.
    const narrow = render('mm50', 7, (h) => h.hops.set({ from: 3, to: 27 }));
    expect(narrow.ruler.querySelectorAll('.hop')).toHaveLength(7 + 1 + 7);
    const wide = render('mm50', 15, (h) => h.hops.set({ from: 3, to: 27 }));
    expect(wide.ruler.querySelectorAll('.hop')).toHaveLength(24);
  });

  it('keeps the numbers clear of the metre flags on a narrow tape', () => {
    const { texts } = render('tapeM', 17);
    expect(texts('.number')).toEqual(['20', '40', '60', '80', '20', '40', '60', '80']);
    expect(texts('.flag')).toEqual(['1\u00a0m', '2\u00a0m']);
  });

  it('pulses the mark and number where the gap starts, and the flags on request', () => {
    const { ruler, texts } = render('cm30', 12, (host) => {
      host.pulse.set(5);
      host.flags.set(true);
    });
    expect(ruler.querySelectorAll('.mark.is-pulse')).toHaveLength(1);
    expect(texts('.number.is-pulse')).toEqual(['5']);
    expect(ruler.querySelector('.halo')).not.toBeNull();
    expect(ruler.querySelectorAll('.flag.is-pulse')).toHaveLength(3);
  });
});
