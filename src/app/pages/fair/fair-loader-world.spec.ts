import { describe, expect, it } from 'vite-plus/test';
import { DRAW, drawState, IN_BAG, LOOP, PLACES, REST, ROUNDS } from './fair-loader-world';

describe('fair loader motion', () => {
  it('draws ball after ball', () => {
    for (let ball = 0; ball < PLACES; ball++)
      expect(drawState((ball + 0.5) * DRAW)).toEqual({
        round: 0,
        drawn: ball,
        flight: expect.closeTo(0.5, 6),
        away: 0,
      });
  });

  it('rests on the full row, then rolls it away', () => {
    const done = PLACES * DRAW;
    expect(drawState(done + 0.1)).toMatchObject({ drawn: PLACES, flight: 0, away: 0 });
    expect(drawState(done + REST * 0.99).away).toBeGreaterThan(0.9);
  });

  it('goes on to the next round, and starts over', () => {
    for (let loop = 0; loop < ROUNDS.length * 2; loop++)
      expect(drawState(loop * LOOP + 0.01)).toMatchObject({
        round: loop % ROUNDS.length,
        drawn: 0,
      });
    expect(drawState(-0.1).round).toBe(ROUNDS.length - 1);
  });

  it('draws only what lies in the bag', () => {
    for (const round of ROUNDS) {
      expect(round).toHaveLength(PLACES);
      for (const kind of round) expect(IN_BAG).toContain(kind);
    }
  });
});
