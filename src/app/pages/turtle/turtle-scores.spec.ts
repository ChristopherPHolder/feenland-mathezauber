import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { readLand, writeLand } from './turtle-album';
import type { Shell } from './turtle-land';
import { parseTurtle, TurtleScores } from './turtle-scores';
import { openShell, turtleStages } from './turtle-stages';

const LAND = '3x3:m1m0.f2l0os3h0.';

describe('what the album keeps', () => {
  beforeEach(() => localStorage.clear());

  it('writes a land down and reads the same land back', () => {
    const shell: Shell = readLand(LAND)!;
    expect(shell.spots[0]).toEqual({ land: 'meadow', houses: 1 });
    expect(shell.spots[2]).toBe(null);
    expect(shell.spots[5]).toBe('stone');
    expect(writeLand(shell)).toBe(LAND);
    for (const stage of turtleStages) {
      const open = openShell(stage);
      // Whoever waited is not kept: a finished land has no free spot they could wait on.
      expect(readLand(writeLand(open)), `level ${stage.stage}`).toEqual({
        cols: open.cols,
        rows: open.rows,
        spots: open.spots,
      });
    }
    for (const junk of [undefined, '', 'x', '3x3:m1', '4x3:m1m0.f2l0os3h0.'])
      expect(readLand(junk)).toBe(null);
  });

  it('keeps the best land of every level', () => {
    const scores = TestBed.inject(TurtleScores);
    expect(scores.finish('turtle-3', 120, LAND)).toEqual({ best: true, first: true });
    const worse = '3x3:.........';
    expect(scores.finish('turtle-3', 80, worse)).toEqual({ best: false, first: false });
    expect(scores.lands()).toEqual({ 'turtle-3': LAND });
    expect(scores.finish('turtle-3', 140, worse)).toEqual({ best: true, first: false });
    expect(scores.lands()).toEqual({ 'turtle-3': worse });
    expect(scores.best()).toEqual({ 'turtle-3': 140 });
    expect(scores.built()).toBe(1);
  });

  it('reads only what it can trust', () => {
    const empty = { version: 1, best: {}, lands: {} };
    for (const junk of [null, 'x', [], { version: 2, best: { 'turtle-1': 5 } }, { version: 1 }])
      expect(parseTurtle(junk)).toEqual(empty);
    expect(
      parseTurtle({
        version: 1,
        best: { 'turtle-1': 50, 'turtle-99': 5, 'turtle-2': -1, 'turtle-3': 'x' },
        lands: { 'turtle-1': LAND, 'turtle-2': '3x3:zz', 'turtle-77': LAND, 'turtle-4': 7 },
      }),
    ).toEqual({ version: 1, best: { 'turtle-1': 50 }, lands: { 'turtle-1': LAND } });
  });
});
