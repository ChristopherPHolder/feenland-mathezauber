import { answerOf, type Board, type Cog, dances, fits, overlaps, roundsOf, run, spotsOf, touches, troubleOf } from './cog-gears'; // prettier-ignore

const cog = (x: number, size: 1 | 2 | 3, y = 0): Cog => ({ x, y, size });
const BOARD: Board = {
  kind: 'set',
  ask: null,
  width: 12,
  height: 6,
  cogs: [cog(2, 2), cog(9, 1)],
  pegs: [{ x: 5, y: 0 }, { x: 6, y: 0 }, { x: 7, y: 0 }], // prettier-ignore
  tray: [1, 1, 2],
  belts: [],
  dancers: [{ at: 1, who: 0, way: 1, pace: null }],
  rounds: 0,
  choices: [],
  live: false,
};

describe('cogs', () => {
  it('touch when they are exactly as far apart as both are big', () => {
    expect(touches(cog(0, 2), cog(3, 1))).toBe(true);
    expect(touches(cog(0, 2), cog(3.3, 1))).toBe(false);
    expect(overlaps(cog(0, 2), cog(3, 1))).toBe(false);
    expect(overlaps(cog(0, 2), cog(2.5, 1))).toBe(true);
  });

  it('turn each other the other way round, one after the other', () => {
    const { turns, steps, stuck } = run([cog(0, 1), cog(2, 1), cog(4, 1), cog(6, 1)]);
    expect(turns).toEqual([1, -1, 1, -1]);
    expect(steps).toEqual([0, 1, 2, 3]);
    expect(stuck).toBeNull();
  });

  it('turn faster when they are small, whatever is in between', () => {
    expect(run([cog(0, 3), cog(4, 1)]).turns[1]).toBeCloseTo(-3);
    expect(run([cog(0, 1), cog(4, 3)]).turns[1]).toBeCloseTo(-1 / 3);
    const { turns } = run([cog(0, 2), cog(5, 3), cog(9, 1), cog(12, 2)]);
    expect(turns[2]).toBeCloseTo(2);
    expect(turns[3]).toBeCloseTo(-1);
  });

  it('stand still when nothing reaches them', () => {
    const { turns } = run([cog(0, 1), cog(3, 1), null, cog(5, 1)]);
    expect(turns).toEqual([1, null, null, null]);
  });

  it('go the same way with a belt, and the other way when it is crossed', () => {
    const far = [cog(0, 2), cog(8, 1)];
    expect(run(far, [{ a: 0, b: 1, crossed: false }]).turns[1]).toBeCloseTo(2);
    expect(run(far, [{ a: 0, b: 1, crossed: true }]).turns[1]).toBeCloseTo(-2);
    // From either end.
    expect(run([cog(0, 1), cog(8, 1)], [{ a: 1, b: 0, crossed: false }]).turns[1]).toBe(1);
  });

  it('block each other when three are in a ring, and four do not', () => {
    const high = Math.sqrt(3);
    expect(run([cog(0, 1), cog(2, 1), cog(1, 1, high)]).stuck).not.toBeNull();
    expect(run([cog(0, 1), cog(2, 1), cog(2, 1, 2), cog(0, 1, 2)]).stuck).toBeNull();
  });
});

describe('a machine', () => {
  it('has room on a peg only for a cog that reaches nobody', () => {
    const none = [null, null, null];
    expect(fits(BOARD, none, 0, 1)).toBe(true);
    expect(fits(BOARD, none, 0, 2)).toBe(false);
    expect(fits(BOARD, none, 1, 2)).toBe(true);
    expect(fits(BOARD, [1, null, null], 1, 2)).toBe(false);
    // The cog that is there already does not count.
    expect(fits(BOARD, [1, null, null], 0, 1)).toBe(true);
  });

  it('says what keeps a dancer from dancing', () => {
    const [dancer] = BOARD.dancers;
    const now = (...put: (1 | 2 | 3 | null)[]) => run(spotsOf(BOARD, put));
    expect(troubleOf(dancer!, now(null, null, null))).toBe('still');
    expect(troubleOf(dancer!, now(1, null, 1))).toBe('way');
    expect(troubleOf(dancer!, now(null, 2, null))).toBeNull();
    expect(troubleOf({ ...dancer!, pace: 'hare' }, now(null, 2, null))).toBeNull();
    expect(troubleOf({ ...dancer!, pace: 'snail' }, now(null, 2, null))).toBe('pace');
    expect(dances(BOARD, now(null, 2, null))).toBe(true);
  });

  it('knows who is fastest, slowest, as fast as the hamster, and who turns the right way', () => {
    const cogs = [cog(0, 2), cog(5, 3), cog(9, 1), cog(12, 2)];
    const dancers = [1, 2, 3].map((at) => ({ at, who: at, way: -1 as const, pace: null }));
    const board: Board = { ...BOARD, kind: 'pick', cogs, dancers, pegs: [] };
    expect(answerOf({ ...board, ask: 'fast' })).toBe(1);
    expect(answerOf({ ...board, ask: 'slow' })).toBe(0);
    expect(answerOf({ ...board, ask: 'same' })).toBe(2);
    expect(answerOf({ ...board, ask: 'way', dancers: dancers.map((one, n) => ({ ...one, way: n === 1 ? 1 : 1 })) })).toBe(1); // prettier-ignore
  });

  it('counts how often a dancer goes round', () => {
    const board: Board = { ...BOARD, kind: 'count', cogs: [cog(0, 3), cog(4, 1)], rounds: 2 };
    expect(roundsOf(board)).toBe(6);
    expect(roundsOf({ ...board, cogs: [cog(0, 1), cog(4, 3)], rounds: 6 })).toBe(2);
  });
});
