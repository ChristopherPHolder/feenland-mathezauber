import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vite-plus/test';
import type { BridgeFrame } from './bridge-frame';
import { DECK, DEFAULT_SIZE, LOG, project, stepX, viewFor } from './bridge-layout';
import type { Verdict } from './bridge-levels';
import { BridgeScene } from './bridge-scene';

const frame: BridgeFrame = {
  gap: 0,
  gaps: 7,
  span: 20,
  gapAt: 4,
  placed: 0,
  length: 9,
  cut: 10,
  attempt: null,
  signpost: false,
  mended: false,
  golden: false,
  finale: false,
  timer: null,
  raining: false,
  lanterns: [true, false, false, false, false, false, false, false, false, false, false],
  finished: false,
  mood: 'wait',
  cuts: 0,
  fits: 0,
  misses: 0,
};

@Component({
  imports: [BridgeScene],
  template: `<app-bridge-scene [frame]="frame()" />`,
})
class Host {
  readonly frame = signal(frame);
}

function render(change: Partial<BridgeFrame> = {}) {
  const fixture = TestBed.createComponent(Host);
  fixture.componentInstance.frame.set({ ...frame, ...change });
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const number = (selector: string, name: string, index = 0) =>
    Number(root.querySelectorAll(selector)[index]?.getAttribute(name));
  return { fixture, root, number };
}

const { width, height } = DEFAULT_SIZE;
const view = viewFor(width, height);
const at = (step: number, y: number, z: number, span = frame.span) =>
  project(view, stepX(span, step), y, z, width, height);
const attempt = (piece: number, verdict: Verdict) => ({ attempt: { piece, verdict }, cuts: 1 });

describe('the flat river scene', () => {
  it('is decoration: the picture is hidden from assistive technology', () => {
    const { root } = render();
    expect(root.querySelector('app-bridge-scene')?.getAttribute('aria-hidden')).toBe('true');
    expect(root.querySelector('svg')?.getAttribute('viewBox')).toBe(`0 0 ${width} ${height}`);
  });

  it('lays the log from the ruler’s zero to its end, where the 3D world draws it', () => {
    const { number } = render();
    const left = at(0, LOG.y, LOG.z).x;
    const right = at(20, LOG.y, LOG.z).x;
    expect(number('.log', 'x')).toBeCloseTo(left, 5);
    expect(number('.log', 'width')).toBeCloseTo(right - left, 5);
    expect(number('.log', 'y')).toBeCloseTo(at(0, LOG.y + LOG.radius, LOG.z).y, 5);
  });

  it('opens the gap between its two posts on the deck', () => {
    const { number } = render();
    const left = at(4, DECK.top, DECK.front).x;
    const right = at(13, DECK.top, DECK.front).x;
    // The left half ends at the gap's left edge, the right half begins at its right edge.
    expect(number('.deck-face', 'x', 0) + number('.deck-face', 'width', 0)).toBeCloseTo(left, 5);
    expect(number('.deck-face', 'x', 1)).toBeCloseTo(right, 5);
    expect(number('.deck-face', 'y')).toBeCloseTo(at(0, DECK.top, DECK.front).y, 5);
  });

  it('draws a piece that already lies in the gap from the left post', () => {
    const { number, root } = render({ placed: 5, length: 4 });
    const left = at(4, DECK.top, DECK.front).x;
    const open = at(9, DECK.top, DECK.front).x;
    expect(number('.placed-face', 'x')).toBeCloseTo(left, 5);
    expect(number('.placed-face', 'width')).toBeCloseTo(open - left, 5);
    expect(render().root.querySelector('.placed-face')).toBeNull();
    expect(root.querySelector('.piece')).toBeNull();
  });

  it('stands Benno at the cut mark with three hedgehogs waiting', () => {
    const { root } = render({ cut: 7 });
    const benno = root.querySelector('.benno')!.parentElement!.parentElement!;
    const x = Number(/translate\(([-\d.]+)/.exec(benno.getAttribute('transform') ?? '')?.[1]);
    expect(x).toBeCloseTo(at(7, LOG.y, LOG.z).x, 5);
    expect(root.querySelectorAll('.hog')).toHaveLength(3);
    expect(root.querySelector('.hedgehogs.is-over')).toBeNull();
  });

  it('throws the cut piece to the open gap and leaves the offcut on the bench', () => {
    const { root, number } = render(attempt(9, 'fit'));
    const open = at(4, DECK.top, DECK.front).x;
    const width9 = at(13, DECK.top, DECK.front).x - open;
    expect(root.querySelector('.piece.is-fit')).not.toBeNull();
    expect(root.querySelector('.piece')!.getAttribute('transform')).toContain(`translate(${open} `);
    expect(number('.piece-face', 'width')).toBeCloseTo(width9, 5);
    // Only the rest of the log is left, from the cut on.
    expect(number('.log', 'x')).toBeCloseTo(at(9, LOG.y, LOG.z).x, 5);
    expect(root.querySelector('.benno.is-gnawing')).not.toBeNull();
    expect(root.querySelector('.splash')).toBeNull();
  });

  it('shows a short piece dropping with a splash and a long one sticking out', () => {
    const short = render(attempt(6, 'short'));
    expect(short.root.querySelector('.piece.is-short')).not.toBeNull();
    expect(short.root.querySelector('.splash')).not.toBeNull();
    const long = render(attempt(12, 'long'));
    expect(long.root.querySelector('.piece.is-long')).not.toBeNull();
    expect(long.number('.piece-face', 'width')).toBeGreaterThan(
      at(13, DECK.top, DECK.front).x - at(4, DECK.top, DECK.front).x,
    );
    expect(long.root.querySelector('.splash')).toBeNull();
  });

  it('walks the hedgehogs over a mended gap', () => {
    const { root } = render({ ...attempt(9, 'fit'), mended: true, mood: 'happy' });
    expect(root.querySelector('.hedgehogs.is-over')).not.toBeNull();
    expect(root.querySelector('.benno.is-happy .benno-smile')).not.toBeNull();
  });

  it('stands a signpost in the open gap while a sign names it', () => {
    expect(render().root.querySelector('.post')).toBeNull();
    const { number } = render({ signpost: true });
    expect(number('.post', 'x') + 2.5).toBeCloseTo(at(8.5, DECK.top, DECK.front).x, 0);
    expect(render({ signpost: true, mended: true }).root.querySelector('.post')).toBeNull();
  });

  it('brings the rain cloud nearer as the timer runs down, and rains when it arrives', () => {
    expect(render().root.querySelector('.cloud')).toBeNull();
    const far = render({ timer: 1 }).root.querySelector<SVGGElement>('.cloud')!;
    const near = render({ timer: 0.1 }).root.querySelector<SVGGElement>('.cloud')!;
    expect(parseFloat(far.style.translate)).toBeLessThan(0);
    expect(parseFloat(near.style.translate)).toBeGreaterThan(parseFloat(far.style.translate));
    expect(near.classList.contains('is-near')).toBe(true);
    const rain = render({ timer: 0, raining: true }).root;
    expect(rain.querySelectorAll('.rain').length).toBeGreaterThan(5);
    expect(render({ timer: 0.5 }).root.querySelector('.rain')).toBeNull();
  });

  it('shows the lodge with a lantern per level at the last gap and when the round is over', () => {
    expect(render().root.querySelector('.lodge')).toBeNull();
    const { root } = render({ finale: true });
    expect(root.querySelectorAll('.lantern')).toHaveLength(11);
    expect(root.querySelectorAll('.lantern.is-lit')).toHaveLength(1);
    const done = render({ finished: true, mended: true }).root;
    expect(done.querySelector('.lodge')).not.toBeNull();
    expect(done.querySelector('.hedgehogs.is-over')).not.toBeNull();
  });

  it('turns the log and Benno’s teeth gold on a streak', () => {
    expect(render({ golden: true }).root.querySelector('svg.is-golden')).not.toBeNull();
  });

  it('draws every ruler span and an empty gap without breaking', () => {
    for (const span of [10, 15, 20, 30, 50]) {
      const { number } = render({ span, gapAt: 1, length: span - 2, cut: span });
      expect(Number.isFinite(number('.log', 'width'))).toBe(true);
      expect(number('.deck-face', 'x', 1)).toBeCloseTo(
        at(span - 1, DECK.top, DECK.front, span).x,
        5,
      );
    }
    expect(render({ length: 0, placed: 0 }).root.querySelector('svg')).not.toBeNull();
  });
});
