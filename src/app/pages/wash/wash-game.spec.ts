import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { nextHang } from './testing/next-hang';
import {
  hang,
  isFrozen,
  isFull,
  isHung,
  lampOn,
  lineOf,
  openRound,
  parseWashPace,
  type Play,
  rainSeconds,
  starsFor,
  startOf,
  statesOf,
  takeDown,
  WASH_PACES,
} from './wash-game';
import { type Hue, type Line, MOST, stateOf } from './wash-lines';
import { washStages } from './wash-stages';

const socks = (from: number, text: string): Line =>
  text
    .split(' ')
    .filter(Boolean)
    .map((word, n) => ({
      id: from + n,
      hue: 'rbyg'.indexOf(word[0]!) as Hue,
      n: +word.slice(1),
    }));
/** What hangs, and in the last place what is in the basket. */
const playOf = (...parts: readonly string[]): Play => {
  const all = parts.map((text, n) => socks(n * 10, text));
  return { step: 1, lines: all.slice(0, -1), basket: all.at(-1)!, before: null };
};

describe('playing a wash', () => {
  it('hangs a sock where it belongs by number, and takes it back', () => {
    const play = playOf('r5 r7', '', 'r6 b1');
    const next = hang(play, 20, 0)!;
    expect(next.lines[0]!.map(({ n }) => n)).toEqual([5, 6, 7]);
    expect(next.basket.map(({ id }) => id)).toEqual([21]);
    expect(next.before).toBe(play);
    expect(lineOf(next, 20)).toBe(0);
    const down = takeDown(next, 0)!;
    expect(lineOf(down, 0)).toBe(-1);
    expect(down.basket.map(({ id }) => id)).toEqual([21, 0]);
    expect(takeDown(down, 0)).toBe(null);
  });

  it('moves a sock from line to line, but not where it hangs or where it is full', () => {
    const full = Array.from({ length: MOST }, (_, n) => `r${n + 1}`).join(' ');
    const play = playOf(full, 'b1', 'r9');
    expect(isFull(play, 0)).toBe(true);
    expect(hang(play, 20, 0)).toBe(null);
    expect(hang(play, 10, 1)).toBe(null);
    expect(hang(play, 99, 1)).toBe(null);
    expect(hang(play, 10, 5)).toBe(null);
    const moved = hang(play, 0, 1)!;
    expect(moved.lines.map((line) => line.length)).toEqual([MOST - 1, 2]);
  });

  it('is done when the basket is empty and no line is wrong', () => {
    expect(isHung(playOf('r1 r2 r3', '', ''))).toBe(true);
    expect(isHung(playOf('r1 r2 r3', '', 'r4'))).toBe(false);
    expect(isHung(playOf('r1 r2', 'r3', ''))).toBe(false);
  });

  it('gives stars for washes sorted without the strong light', () => {
    expect(starsFor([true, true, true])).toBe(3);
    expect(starsFor([true, true, false])).toBe(2);
    expect(starsFor([true, false])).toBe(2);
    expect(starsFor([true, false, false])).toBe(1);
  });

  it('gives more time for more socks and for those that have to come down', () => {
    expect(rainSeconds('off', 5, 2)).toBe(0);
    const [, relaxed, normal, fast] = WASH_PACES.map(({ id }) => rainSeconds(id, 4, 2));
    expect(relaxed!).toBeGreaterThan(normal!);
    expect(normal!).toBeGreaterThan(fast!);
    expect(rainSeconds('normal', 5, 2)).toBeGreaterThan(normal!);
    expect(rainSeconds('normal', 4, 3)).toBeGreaterThan(normal!);
    expect(parseWashPace('fast')).toBe('fast');
    expect(parseWashPace('x')).toBe('off');
  });
});

describe('the twists', () => {
  it('leaves a frozen sock where it hangs', () => {
    const play = playOf('r5 b5 y5 g5', '', 'r6 r7');
    const [first, ...rest] = play.lines[0]!;
    const cold: Play = { ...play, lines: [[{ ...first!, ice: true }, ...rest], []] };
    expect(isFrozen(cold, 0)).toBe(true);
    expect(hang(cold, 0, 1)).toBe(null);
    expect(takeDown(cold, 0)).toBe(null);
    expect(hang(cold, 1, 1)).not.toBe(null);
    // The lamp never sends for it.
    expect(lampOn(cold, false)!.socks).not.toContain(0);
  });

  it('takes as many socks as a line has pegs, and is done when all are full', () => {
    const play: Play = { ...playOf('r1 r2 r3', 'b1 b2 b3', 'r4'), pegs: [3, 4] };
    expect(isFull(play, 0)).toBe(true);
    expect(hang(play, 20, 0)).toBe(null);
    expect(statesOf(play)).toEqual(['good', 'open']);
    expect(isHung(hang(play, 20, 1)!)).toBe(false);
  });

  it('counts every row in the step of its own line', () => {
    const play: Play = { ...playOf('r2 r4 r6', 'b2 b4 b6', ''), steps: [2, 1] };
    expect(statesOf(play)).toEqual(['good', 'open']);
  });

  it('hangs the magic sock where one is missing', () => {
    const play = playOf('r4 r6', '', '');
    const magic: Play = { ...play, basket: [{ id: 9, hue: 0, n: 0, wild: true }] };
    const next = hang(magic, 9, 0)!;
    expect(next.lines[0]!.map(({ id }) => id)).toEqual([0, 9, 1]);
    expect(isHung(next)).toBe(true);
  });
});

describe('the lamp', () => {
  it('shows first the sock that has to come down, then who belongs together', () => {
    const play = playOf('r5 b5 y5 g5', '', 'r6 r7');
    expect(lampOn(play, false)).toEqual({ kind: 'down', socks: [0] });
    const strong = lampOn(play, true)!;
    expect([...strong.socks].sort((a, b) => a - b)).toEqual([0, 20, 21]);
  });

  it('shows a sock from the basket when nothing has to move', () => {
    expect(lampOn(playOf('r5 r6 r7', '', 'b1 b2 b3 r8'), false)).toEqual({
      kind: 'up',
      socks: [23],
    });
  });

  it('leads to the end from anywhere, on every level', () => {
    for (const stage of washStages) {
      const random = seeded(stage.stage * 77);
      for (const wash of openRound(stage, random)) {
        let play = startOf(wash);
        // Somebody has hung three socks anywhere first.
        for (let n = 0; n < 3; n++) {
          const any = [...play.basket, ...play.lines.flat()];
          const sock = any[Math.floor(random() * any.length)]!;
          play = hang(play, sock.id, Math.floor(random() * play.lines.length)) ?? play;
        }
        for (let n = 0; n < 60 && !isHung(play); n++) {
          const hint = lampOn(play, true)!;
          // The strong light never lies: these make one good line.
          const all = [...play.basket, ...play.lines.flat()];
          const lit = hint.socks.map((id) => all.find((sock) => sock.id === id)!);
          const states = (play.steps ?? [play.step]).map((step) => stateOf(lit, step));
          expect(states, `level ${stage.stage}`).toContain('good');
          const { id, to } = nextHang(play)!;
          play = (to < 0 ? takeDown(play, id) : hang(play, id, to))!;
        }
        expect(isHung(play), `level ${stage.stage}`).toBe(true);
      }
    }
  });
});
