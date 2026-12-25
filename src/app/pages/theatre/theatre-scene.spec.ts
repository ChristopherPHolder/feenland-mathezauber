import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vite-plus/test';
import type { TheatreFrame } from './theatre-frame';
import { playOf } from './theatre-plays';
import { sumOf, type StoryNumbers } from './theatre-rounds';
import type { PlayId } from './theatre-plays';
import { TheatreScene } from './theatre-scene';
import { performanceOf } from './theatre-script';

function draw(play: PlayId, numbers: StoryNumbers, at: 'ask' | 'end', asked = '?') {
  const { story, ending } = performanceOf({ play, numbers, sum: sumOf(play, numbers) });
  const frame: TheatreFrame = {
    story: 1,
    place: playOf(play).place,
    tableau: (at === 'ask' ? story : ending).at(-1)!.tableau,
    asked,
    curtain: false,
    patience: null,
    timed: false,
    restless: false,
    golden: false,
    finale: false,
    finished: false,
    cheers: 0,
    slips: 0,
  };
  const fixture = TestBed.createComponent(TheatreScene);
  fixture.componentRef.setInput('frame', frame);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const texts = (selector: string) =>
    [...root.querySelectorAll(selector)].map((node) => node.textContent!.trim());
  return { root, texts };
}

describe('the flat stage', () => {
  it('hangs the numbers and keeps the answer to itself', () => {
    const { root, texts } = draw('awayApples', { a: 8, b: 3 }, 'ask');
    expect(root.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
    expect(texts('.board .number')).toEqual(expect.arrayContaining(['8', '3']));
    expect(texts('.number')).not.toContain('5');
    expect(root.textContent).toContain('?');
  });

  it('shows the number the child tried where the question mark was', () => {
    const { root } = draw('awayApples', { a: 8, b: 3 }, 'ask', '6');
    expect(root.textContent).toContain('6');
    expect(root.textContent).not.toContain('?');
  });

  it('shows the answer in the ending', () => {
    expect(draw('awayApples', { a: 8, b: 3 }, 'end').texts('.board .number')).toContain('5');
    expect(draw('groupsAcorns', { a: 3, b: 5 }, 'end').texts('.board .number')).toContain('15');
  });
});
