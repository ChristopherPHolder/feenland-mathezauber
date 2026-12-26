import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import {
  ALPHABET,
  cornerOf,
  isPlain,
  jumpsOf,
  letterAt,
  lock,
  numberOf,
  sumFor,
  sumText,
  unlock,
  unlockAll,
  wheelTurn,
} from './agent-code';

describe('the codes', () => {
  it('knows the place of every letter in the alphabet', () => {
    expect([numberOf('A'), numberOf('Z'), numberOf('Ä')]).toEqual([1, 26, 0]);
    expect([letterAt(1), letterAt(26), letterAt(27), letterAt(0)]).toEqual(['A', 'Z', 'A', 'Z']);
    expect([isPlain('HAT'), isPlain('LÖWE')]).toEqual([true, false]);
  });
  it('locks with the wheel and unlocks again', () => {
    expect(lock('A', 3)).toBe('D');
    expect(lock('Y', 3)).toBe('B');
    for (let turn = 0; turn < 26; turn++)
      for (const letter of ALPHABET) expect(unlock(lock(letter, turn), turn)).toBe(letter);
    expect(unlockAll('KDW', 3)).toBe('HAT');
    expect([wheelTurn(-1), wheelTurn(27)]).toEqual([25, 1]);
  });
  it('writes every number as a sum a child knows', () => {
    const random = seeded(4);
    for (let n = 1; n <= 26; n++)
      for (let k = 0; k < 40; k++) {
        const mark = sumFor(n, random);
        if (mark.kind !== 'sum') throw new Error('not a sum');
        expect(mark.a + mark.b).toBe(n);
        expect(mark.a).toBeGreaterThan(0);
        expect(mark.a).toBeLessThanOrEqual(30);
        expect(Math.abs(mark.b)).toBeLessThanOrEqual(9);
        expect(mark.b).not.toBe(0);
      }
    expect(sumText(9, -4)).toBe('9 − 4');
  });
  it('counts the jumps from letter to letter', () => {
    expect(jumpsOf('CAB')).toEqual([-2, 1]);
  });
  it('gives every letter a corner of its own', () => {
    const all = ALPHABET.map((letter) => {
      const { dot, walls, wedge } = cornerOf(letter);
      return JSON.stringify([dot, walls, wedge]);
    });
    expect(new Set(all).size).toBe(26);
    expect(cornerOf('A').walls).toEqual([false, true, true, false]);
    expect(cornerOf('E').walls).toEqual([true, true, true, true]);
  });
});
