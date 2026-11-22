import { describe, expect, it } from 'vite-plus/test';
import { TestBed } from '@angular/core/testing';
import { Food } from './picnic-levels';
import { PicnicCutter } from './picnic-cutter';

const SIZE = 248;

function setup(food: Food, cuts: number[] = [], preset: number[] = [0]) {
  const fixture = TestBed.createComponent(PicnicCutter);
  fixture.componentRef.setInput('food', food);
  fixture.componentRef.setInput('cuts', cuts);
  fixture.componentRef.setInput('preset', preset);
  fixture.componentRef.setInput(
    'labels',
    Array.from({ length: 11 }, (_, i) => `Cut at mark ${i + 1}`),
  );
  const toggled: number[] = [];
  fixture.componentInstance.toggle.subscribe((mark) => toggled.push(mark));
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  const board = host.querySelector<HTMLElement>('.board')!;
  board.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: SIZE, height: SIZE, right: SIZE, bottom: SIZE }) as DOMRect;
  return { fixture, host, board, toggled };
}

/** A pointer event on `target` at (x, y) in board pixels; jsdom has no PointerEvent. */
function pointer(target: Element, type: string, x: number, y: number) {
  const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0 });
  Object.defineProperty(event, 'pointerId', { value: 1 });
  target.dispatchEvent(event);
}

/** A point on a round board at `mark` (of 12), `reach` pie radii out, in board pixels. */
const on = (mark: number, reach: number) => {
  const angle = (mark / 12) * Math.PI * 2;
  const r = ((reach * 50) / 124) * SIZE;
  return [SIZE / 2 + Math.sin(angle) * r, SIZE / 2 - Math.cos(angle) * r] as const;
};

function swipe(target: Element, points: readonly (readonly [number, number])[]) {
  pointer(target, 'pointerdown', ...points[0]);
  for (const point of points.slice(1)) pointer(target, 'pointermove', ...point);
  pointer(target, 'pointerup', ...points[points.length - 1]);
}

describe('PicnicCutter knife', () => {
  it('cuts a pie where a finger slides from the middle to the rim', () => {
    const { board, toggled } = setup('pie');
    swipe(board, [on(3, 0), on(3, 0.5), on(3, 1)]);
    expect(toggled).toEqual([3]);
  });

  it('cuts both ends of a swipe right across the pie', () => {
    const { board, toggled } = setup('pie');
    swipe(board, [on(2, 1), on(2, 0.3), on(8, 0.2), on(8, 1)]);
    expect([...toggled].sort((a, b) => a - b)).toEqual([2, 8]);
  });

  it('shows the knife line while the finger moves and clears it on lift', () => {
    const { fixture, host, board } = setup('pie');
    pointer(board, 'pointerdown', ...on(6, 0));
    pointer(board, 'pointermove', ...on(6, 1));
    fixture.detectChanges();
    expect(host.querySelectorAll('.knife')).toHaveLength(1);
    expect(host.querySelector('.mark.aimed')?.getAttribute('aria-label')).toBe('Cut at mark 6');
    pointer(board, 'pointerup', ...on(6, 1));
    fixture.detectChanges();
    expect(host.querySelectorAll('.knife')).toHaveLength(0);
  });

  it('only adds cuts: a stroke over a cut leaves it, and given cuts are never offered', () => {
    const { board, toggled } = setup('pie', [3], [0, 6]);
    swipe(board, [on(3, 0), on(3, 1)]);
    swipe(board, [on(6, 0), on(6, 1)]);
    expect(toggled).toEqual([]);
  });

  it('cuts a bar where a finger slides down across it', () => {
    const { board, toggled } = setup('bar', [], []);
    const x = ((4 + (112 * 4) / 12) / 120) * SIZE;
    swipe(board, [
      [x, 10],
      [x, 60],
      [x, 120],
    ]);
    expect(toggled).toEqual([4]);
  });

  it('still cuts on a tap, and swallows the click that ends a stroke', () => {
    const { host, board, toggled } = setup('pie');
    const mark = host.querySelectorAll<HTMLButtonElement>('.mark')[2];
    pointer(mark, 'pointerdown', ...on(3, 1.1));
    pointer(mark, 'pointerup', ...on(3, 1.1));
    mark.click();
    expect(toggled).toEqual([3]);
    swipe(board, [on(5, 0), on(5, 1)]);
    host.querySelectorAll<HTMLButtonElement>('.mark')[4].click();
    expect(toggled).toEqual([3, 5]);
  });

  it('cuts nothing while disabled', () => {
    const { fixture, board, toggled } = setup('pie');
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();
    swipe(board, [on(3, 0), on(3, 1)]);
    expect(toggled).toEqual([]);
  });
});
