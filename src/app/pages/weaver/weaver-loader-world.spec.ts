import { describe, expect, it } from 'vite-plus/test';
import {
  BEAD_SECONDS,
  LOOP_SECONDS,
  PATTERNS,
  PEGS,
  REST_SECONDS,
  threadState,
} from './weaver-loader-world';

describe('weaver loader motion', () => {
  it('threads bead after bead', () => {
    for (let bead = 0; bead < PEGS; bead++) {
      const state = threadState((bead + 0.5) * BEAD_SECONDS);
      expect(state).toEqual({ pattern: 0, threaded: bead, flight: 0.5, away: 0 });
    }
  });

  it('rests on the finished ribbon, then rolls it away', () => {
    const done = PEGS * BEAD_SECONDS;
    expect(threadState(done + 0.1)).toMatchObject({ threaded: PEGS, flight: 0, away: 0 });
    expect(threadState(done + REST_SECONDS * 0.99).away).toBeGreaterThan(0.9);
  });

  it('goes on to the next pattern, and round again', () => {
    for (let loop = 0; loop < PATTERNS.length * 2; loop++)
      expect(threadState(loop * LOOP_SECONDS + 0.01)).toMatchObject({
        pattern: loop % PATTERNS.length,
        threaded: 0,
      });
    expect(threadState(-0.1).pattern).toBe(PATTERNS.length - 1);
  });

  it('has a bead for every peg', () => {
    for (const pattern of PATTERNS) expect(pattern).toHaveLength(PEGS);
  });
});
