import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vite-plus/test';
import type { GardenFrame } from './garden-frame';
import { ALL_STONES } from './garden-layout';
import { GardenScene } from './garden-scene';

const frame: GardenFrame = {
  turn: 0,
  phase: 'play',
  focus: [42, 43, 52, 53],
  cells: [42, 43, 52, 53],
  shown: [42],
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
});
