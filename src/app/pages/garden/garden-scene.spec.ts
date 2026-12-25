import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import type { GardenFrame } from './garden-frame';
import { ALL_STONES, DEFAULT_SIZE, poseFor, stoneQuad } from './garden-layout';
import { GardenScene } from './garden-scene';

const frame: GardenFrame = {
  turn: 0,
  phase: 'play',
  task: 'fill',
  route: null,
  arrows: false,
  poked: null,
  runs: 0,
  focus: [42, 43, 52, 53],
  cells: [42, 43, 52, 53],
  shown: [42],
  ribbon: [],
  lit: [24, 25],
  selected: 43,
  typed: '',
  momo: 42,
  help: null,
  golden: false,
  finale: false,
  fireflies: 3,
  jar: 2,
  lanterns: [3, 1, 0],
  hops: 0,
  wobbles: 0,
  solves: 0,
};

@Component({
  imports: [GardenScene],
  template: `<app-garden-scene [frame]="frame()" />`,
})
class Host {
  readonly frame = signal(frame);
}

function render(state: GardenFrame = frame) {
  const fixture = TestBed.createComponent(Host);
  fixture.componentInstance.frame.set(state);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const texts = (selector: string) =>
    [...root.querySelectorAll(selector)].map((node) => node.textContent?.trim());
  return { fixture, root, texts };
}

describe('the flat hundred garden', () => {
  it('is decoration: the picture is hidden from assistive technology', () => {
    expect(render().root.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('writes a number only on shown and lit stones, and a question mark on the selected one', () => {
    const { texts, root } = render();
    expect(texts('.number').sort()).toEqual(['24', '25', '42', '?']);
    expect(root.querySelectorAll('.stone.cell')).toHaveLength(4);
    expect(root.querySelectorAll('.ring')).toHaveLength(1);
  });

  it('shows the digits typed so far on the selected stone', () => {
    expect(render({ ...frame, typed: '4' }).texts('.stone.selected .number')).toEqual(['4']);
  });

  it('keeps every other stone blank on the whole board', () => {
    const { texts, root } = render({
      ...frame,
      phase: 'complete',
      focus: ALL_STONES,
      cells: [],
      shown: [],
      selected: null,
      momo: null,
      lit: [1, 10, 100],
    });
    expect(root.querySelectorAll('.stone')).toHaveLength(100);
    expect(texts('.number').sort()).toEqual(['1', '10', '100']);
  });

  it('names the rule of a step on the help arrow, never a stone’s number', () => {
    const help = (link: 'down' | 'up' | 'left' | 'upRight', to: number) =>
      render({ ...frame, shown: [42, 43], selected: to, help: { from: 43, to, link } }).texts(
        '.help-text',
      );
    expect(help('down', 53)).toEqual(['+10']);
    expect(help('up', 33)).toEqual(['−10']);
    expect(help('left', 42)).toEqual(['−1']);
    expect(help('upRight', 34)).toEqual(['−9']);
  });

  it('draws the fireflies still hovering, and none when playing without them', () => {
    expect(render().root.querySelectorAll('.firefly')).toHaveLength(3);
    const calm = render({ ...frame, fireflies: -1, jar: 0 }).root;
    expect(calm.querySelectorAll('.firefly')).toHaveLength(0);
    expect(calm.querySelector('.jar')).toBeNull();
  });

  it('hangs one lantern per level and brings out the moon for the moon piece', () => {
    const { root } = render({ ...frame, finale: true });
    expect(root.querySelectorAll('.lantern')).toHaveLength(3);
    expect(root.querySelectorAll('.lantern.gold')).toHaveLength(1);
    expect(root.querySelector('.moon')).not.toBeNull();
    expect(render().root.querySelector('.moon')).toBeNull();
  });

  it('keeps the top of a cut-out’s stone level with the others, where the tap targets are', () => {
    const { width, height } = DEFAULT_SIZE;
    const quad = stoneQuad(poseFor(frame.focus, width, height), 42, width, height);
    const top = render().root.querySelectorAll('.stone.cell .top')[0];
    expect(top.getAttribute('points')).toBe(
      quad.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' '),
    );
  });
});

describe('a way in the flat garden', () => {
  afterEach(() => vi.useRealTimers());
  const ground: GardenFrame = {
    ...frame,
    task: 'way',
    focus: [34, 35, 45],
    cells: [34, 35, 45],
    route: [34, 35, 45],
    arrows: true,
    shown: [34],
    lit: [],
    selected: 45,
    momo: 34,
  };
  const chips: GardenFrame = { ...ground, cells: [34], arrows: false, selected: null };

  it('lays an arrow in every gap of a way walked on the ground', () => {
    const { root, texts } = render(ground);
    expect(root.querySelectorAll('.way-arrow')).toHaveLength(2);
    expect(root.querySelectorAll('.stone.cell')).toHaveLength(3);
    expect(texts('.number').sort()).toEqual(['34', '?']);
  });

  it('marks nothing but the start of a way told in chips', () => {
    const { root, texts } = render(chips);
    expect(root.querySelectorAll('.way-arrow')).toHaveLength(0);
    expect(root.querySelectorAll('.stone.cell')).toHaveLength(1);
    expect(root.querySelectorAll('.ring')).toHaveLength(0);
    expect(texts('.number')).toEqual(['34']);
    // Every other stone looks like any blank stone: nothing shows where the way leads.
    expect(root.querySelectorAll('.stone.shown, .stone.lit, .stone.selected')).toHaveLength(1);
  });

  it('turns the numbers up one after another when Momo runs the way', () => {
    vi.useFakeTimers();
    const { fixture, root } = render(chips);
    const momo = () => (root.querySelector('.momo') as SVGElement).style.transform;
    const start = momo();
    fixture.componentInstance.frame.set({
      ...chips,
      phase: 'solved',
      shown: [34, 35, 45],
      momo: 45,
      runs: 1,
    });
    fixture.detectChanges();
    const steps = [...root.querySelectorAll<SVGElement>('.stone.run')].map((stone) => [
      stone.querySelector('.number')?.textContent?.trim(),
      stone.style.getPropertyValue('--step'),
    ]);
    expect(steps).toEqual([
      ['35', '1'],
      ['45', '2'],
    ]);
    // She leaves from her start, one stone at a time.
    expect(momo()).toBe(start);
    vi.advanceTimersByTime(100);
    fixture.detectChanges();
    const first = momo();
    expect(first).not.toBe(start);
    vi.advanceTimersByTime(2000);
    fixture.detectChanges();
    expect(momo()).not.toBe(first);
    expect(root.querySelector('.momo.running')).toBeNull();
  });
});

describe('finding a stone in the flat garden', () => {
  const find: GardenFrame = {
    ...frame,
    task: 'find',
    focus: ALL_STONES,
    cells: [],
    shown: [1, 2, 3, 11, 21],
    lit: [],
    selected: null,
    momo: null,
  };

  it('shows the whole garden with nothing raised and numbers only on the rulers', () => {
    const { root, texts } = render(find);
    expect(root.querySelectorAll('.stone')).toHaveLength(100);
    expect(root.querySelectorAll('.stone.cell')).toHaveLength(0);
    expect(texts('.number')).toEqual(['1', '2', '3', '11', '21']);
    expect(root.querySelector('.momo')).not.toBeNull();
  });

  it('wobbles the stone tapped by mistake and turns up its number in another tint', () => {
    const { fixture, root } = render(find);
    fixture.componentInstance.frame.set({
      ...find,
      shown: [...find.shown, 37],
      poked: 37,
      wobbles: 1,
    });
    fixture.detectChanges();
    const poked = root.querySelectorAll('.stone.poked');
    expect(poked).toHaveLength(1);
    expect(poked[0].querySelector('.number')?.textContent?.trim()).toBe('37');
    expect(poked[0].classList.contains('wobble-a')).toBe(true);
  });

  it('keeps Momo, the jar and the lanterns off the stones of the whole garden', () => {
    const { width, height } = DEFAULT_SIZE;
    const pose = poseFor(ALL_STONES, width, height);
    const left = stoneQuad(pose, 91, width, height)[3].x;
    const right = stoneQuad(pose, 100, width, height)[2].x;
    const top = stoneQuad(pose, 1, width, height)[0].y;
    const { root } = render(find);
    const x = (selector: string) => {
      const node = root.querySelector(selector) as SVGElement;
      const from = node.getAttribute('transform') ?? node.style.transform;
      return Number(/translate\(([-\d.]+)/.exec(from)?.[1]);
    };
    expect(x('.jar')).toBeLessThan(left - 10);
    expect(x('.momo')).toBeGreaterThan(right + 10);
    for (const lantern of root.querySelectorAll('.lantern')) {
      const [lx, ly] = /translate\(([-\d.]+) ([-\d.]+)/
        .exec(lantern.getAttribute('transform')!)!
        .slice(1)
        .map(Number);
      expect(lx < left - 4 || ly < top - 4).toBe(true);
    }
  });

  it('grows dark with the evening and brings the crickets at night, never without a timer', () => {
    const { fixture, root } = render();
    const host = root.querySelector('app-garden-scene')!;
    expect(host.classList).not.toContain('is-evening');
    fixture.componentInstance.frame.set({ ...frame, evening: 0.5 });
    fixture.detectChanges();
    expect(host.classList).toContain('is-evening');
    expect(root.querySelector('.cricket')).toBeNull();
    fixture.componentInstance.frame.set({ ...frame, evening: 1, dark: true });
    fixture.detectChanges();
    expect(root.querySelectorAll('.cricket')).toHaveLength(3);
  });
});
