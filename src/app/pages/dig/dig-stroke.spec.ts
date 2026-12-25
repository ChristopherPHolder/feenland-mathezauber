import { describe, expect, it, vi } from 'vite-plus/test';
import { alongLine, between, lineStroke } from './dig-stroke';

const at = (type: string, x: number, y: number, more: PointerEventInit = {}) =>
  new PointerEvent(type, {
    isPrimary: true,
    pointerId: 1,
    button: 0,
    clientX: x,
    clientY: y,
    bubbles: true,
    ...more,
  });
/** A wall of five by five squares, ten pixels each. */
function wall(goOn = true) {
  const reached: number[] = [];
  const begin = vi.fn((_: number, __: boolean) => goOn);
  const onto = vi.fn((square: number) => reached.push(square) < 9);
  const press = lineStroke({
    under: (x, y) =>
      x < 0 || y < 0 || x >= 50 || y >= 50 ? null : Math.floor(y / 10) * 5 + Math.floor(x / 10),
    columns: () => 5,
    begin,
    onto,
  });
  const down = (x: number, y: number, more?: PointerEventInit) => {
    const event = at('pointerdown', x, y, more);
    Object.defineProperty(event, 'target', { value: document.body });
    press(event);
  };
  const move = (x: number, y: number) => document.dispatchEvent(at('pointermove', x, y));
  const up = () => document.dispatchEvent(at('pointerup', 0, 0));
  return { down, move, up, reached, begin, onto };
}

describe('a stroke over the wall', () => {
  it('stays in its row or its column', () => {
    expect(alongLine(6, 'row', 23, 5)).toBe(8);
    expect(alongLine(6, 'column', 23, 5)).toBe(21);
  });
  it('leaves out no square on the way', () => {
    expect(between(5, 9, 5)).toEqual([6, 7, 8, 9]);
    expect(between(9, 7, 5)).toEqual([8, 7]);
    expect(between(2, 17, 5)).toEqual([7, 12, 17]);
    expect(between(4, 4, 5)).toEqual([]);
  });

  it('follows the finger, however fast and crooked it goes', () => {
    const { down, move, up, reached } = wall();
    down(5, 15);
    move(35, 15);
    move(45, 28);
    up();
    move(5, 15);
    expect(reached).toEqual([6, 7, 8, 9]);
  });
  it('stops where the game says so', () => {
    const { down, move, reached, onto } = wall();
    onto.mockImplementation((square) => reached.push(square) < 2);
    down(5, 5);
    move(45, 5);
    move(5, 5);
    expect(reached).toEqual([1, 2]);
  });
  it('is only a tap when the first square does not paint', () => {
    const { down, move, reached, begin } = wall(false);
    down(5, 5, { button: 2 });
    move(45, 5);
    expect(begin).toHaveBeenCalledWith(0, true);
    expect(reached).toEqual([]);
  });
  it('begins on the wall only', () => {
    const { down, begin } = wall();
    down(60, 5);
    down(5, 5, { button: 1 });
    down(5, 5, { isPrimary: false });
    expect(begin).not.toHaveBeenCalled();
  });
});
