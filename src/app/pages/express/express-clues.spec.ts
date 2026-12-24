import { describe, expect, it } from 'vite-plus/test';
import {
  allSeatings,
  type Clue,
  deduce,
  effort,
  holds,
  type Overtaking,
  placeAt,
  runRace,
  type Seating,
  type Setting,
  solve,
  status,
  superfluous,
} from './express-clues';

const FIVE: Setting = { size: 5, groups: [['fox', 'bear', 'owl', 'mouse', 'frog']] };
/** The fox is right behind the engine, the frog in the last carriage. */
const TRAIN: Seating = { fox: 0, bear: 1, owl: 2, mouse: 3, frog: 4 };
const kept = (clue: Clue, seating = TRAIN, setting = FIVE) => holds(clue, seating, setting);

describe('what a clue says', () => {
  it('names the places from the engine on', () => {
    expect(kept({ kind: 'at', who: 'fox', place: 'first' })).toBe(true);
    expect(kept({ kind: 'at', who: 'frog', place: 'last' })).toBe(true);
    expect(kept({ kind: 'at', who: 'owl', place: 'middle' })).toBe(true);
    expect(kept({ kind: 'at', who: 'mouse', place: 'nextToLast' })).toBe(true);
    expect(kept({ kind: 'at', who: 'owl', place: 'third' })).toBe(true);
    expect(kept({ kind: 'at', who: 'bear', place: 'first' })).toBe(false);
    expect(kept({ kind: 'at', who: 'bear', place: 'first', not: true })).toBe(true);
    // A train with an even number of carriages has no middle one.
    expect(placeAt('middle', 4)).toBe(-1);
  });

  it('means towards the engine by "in front of" and away from it by "behind"', () => {
    expect(kept({ kind: 'before', who: 'fox', of: 'owl', close: false })).toBe(true);
    expect(kept({ kind: 'before', who: 'frog', of: 'owl', close: false })).toBe(false);
    expect(kept({ kind: 'behind', who: 'frog', of: 'owl', close: false })).toBe(true);
    expect(kept({ kind: 'behind', who: 'fox', of: 'owl', close: false })).toBe(false);
  });

  it('tells directly behind from somewhere behind', () => {
    expect(kept({ kind: 'behind', who: 'owl', of: 'fox', close: false })).toBe(true);
    expect(kept({ kind: 'behind', who: 'owl', of: 'fox', close: true })).toBe(false);
    expect(kept({ kind: 'behind', who: 'owl', of: 'bear', close: true })).toBe(true);
    expect(kept({ kind: 'before', who: 'bear', of: 'owl', close: true })).toBe(true);
    expect(kept({ kind: 'before', who: 'fox', of: 'owl', close: true })).toBe(false);
  });

  it('lets "between" be either way round, with others in between as well', () => {
    expect(kept({ kind: 'between', who: 'owl', of: 'fox', and: 'frog' })).toBe(true);
    expect(kept({ kind: 'between', who: 'owl', of: 'frog', and: 'fox' })).toBe(true);
    expect(kept({ kind: 'between', who: 'fox', of: 'bear', and: 'owl' })).toBe(false);
  });

  it('counts both neighbours as next to somebody', () => {
    expect(kept({ kind: 'beside', who: 'owl', of: 'bear' })).toBe(true);
    expect(kept({ kind: 'beside', who: 'owl', of: 'mouse' })).toBe(true);
    expect(kept({ kind: 'beside', who: 'owl', of: 'fox' })).toBe(false);
    expect(kept({ kind: 'beside', who: 'owl', of: 'fox', not: true })).toBe(true);
  });

  it('compares heights and weights by their numbers', () => {
    const values: Setting = { size: 3, groups: [['fox', 'bear', 'owl']], values: [29, 31, 36] };
    const ranks: Seating = { fox: 0, bear: 1, owl: 2 };
    const says = (clue: Clue) => kept(clue, ranks, values);
    expect(says({ kind: 'value', who: 'bear', value: 31 })).toBe(true);
    expect(says({ kind: 'more', who: 'owl', of: 'bear', by: 5 })).toBe(true);
    expect(says({ kind: 'more', who: 'owl', of: 'bear', by: 7 })).toBe(false);
    expect(says({ kind: 'more', who: 'owl', of: 'fox', by: null })).toBe(true);
    expect(says({ kind: 'less', who: 'fox', of: 'bear', by: 2 })).toBe(true);
    expect(says({ kind: 'less', who: 'owl', of: 'bear', by: null })).toBe(false);
    expect(says({ kind: 'most', who: 'owl' })).toBe(true);
    expect(says({ kind: 'least', who: 'owl' })).toBe(false);
  });

  it('says nothing about somebody who still waits on the platform', () => {
    const clue: Clue = { kind: 'between', who: 'owl', of: 'fox', and: 'frog' };
    expect(status(clue, {}, FIVE)).toBeNull();
    expect(status(clue, { owl: 2, fox: 0 }, FIVE)).toBeNull();
    expect(holds(clue, { owl: 2, fox: 0 }, FIVE)).toBe(false);
    expect(status(clue, TRAIN, FIVE)).toBe(true);
  });
});

describe('the overtaking riddle', () => {
  const ends = (ask: Overtaking) => runRace(ask, 5);

  it('has you in the place of whoever you overtake', () => {
    // The trick question of page 196: overtake the second, and you are second, not first.
    expect(ends({ type: 'pass', place: 2 })).toBe(2);
    expect(ends({ type: 'pass', place: 4 })).toBe(4);
    // Whoever overtakes the second to last was last, and is second to last now.
    expect(ends({ type: 'passNextToLast' })).toBe(4);
  });

  it('counts everybody who is overtaken', () => {
    expect(ends({ type: 'passMany', from: 5, count: 2 })).toBe(3);
    expect(ends({ type: 'passed', from: 1, count: 2 })).toBe(3);
    expect(ends({ type: 'passed', from: 3, count: 1 })).toBe(4);
    // Nobody can be overtaken who is not there.
    expect(ends({ type: 'passMany', from: 2, count: 2 })).toBe(-1);
  });

  it('has exactly one right answer', () => {
    const setting: Setting = { size: 5, groups: [['you']] };
    const ask: Overtaking = { type: 'pass', place: 2 };
    expect(solve([{ kind: 'overtake', who: 'you', ask }], setting)).toEqual([{ you: 1 }]);
  });
});

describe('the solver', () => {
  const THREE: Setting = { size: 3, groups: [['fox', 'bear', 'owl']] };

  it('goes through every way to seat everybody', () => {
    expect(allSeatings(THREE)).toHaveLength(6);
    expect(allSeatings(FIVE)).toHaveLength(120);
    const bags: Setting = { size: 3, groups: [...THREE.groups, ['ball', 'cake', 'drum']] };
    expect(allSeatings(bags)).toHaveLength(36);
    expect(new Set(allSeatings(FIVE).map((one) => JSON.stringify(one))).size).toBe(120);
  });

  it('finds the one seating of page 115, whatever the order of the clues', () => {
    const four: Setting = { size: 4, groups: [['fox', 'bear', 'owl', 'pig']] };
    const clues: Clue[] = [
      { kind: 'behind', who: 'bear', of: 'fox', close: true },
      { kind: 'before', who: 'pig', of: 'fox', close: true },
      { kind: 'at', who: 'owl', place: 'last' },
    ];
    expect(solve(clues, four)).toEqual([{ pig: 0, fox: 1, bear: 2, owl: 3 }]);
    expect(solve([...clues].reverse(), four)).toEqual(solve(clues, four));
    expect(superfluous(clues, four)).toEqual([]);
  });

  it('finds the clue nobody needs', () => {
    const clues: Clue[] = [
      { kind: 'at', who: 'fox', place: 'first' },
      { kind: 'at', who: 'owl', place: 'last' },
      { kind: 'before', who: 'fox', of: 'owl', close: false },
    ];
    expect(superfluous(clues, THREE)).toEqual([2]);
  });

  it('solves one clue at a time and says who can sit down after each', () => {
    const { steps, solved } = deduce(
      [
        { kind: 'behind', who: 'bear', of: 'fox', close: true },
        { kind: 'at', who: 'fox', place: 'first' },
      ],
      THREE,
    );
    expect(solved).toBe(true);
    // The first clue seats nobody yet; with the second one everything follows.
    expect(steps).toEqual([
      { clue: 1, seats: ['fox'] },
      { clue: 0, seats: ['bear', 'owl'] },
    ]);
    expect(effort({ steps, solved })).toBe(2);
  });

  it('counts a look that only rules a place out twice', () => {
    const { steps, solved } = deduce(
      [
        { kind: 'at', who: 'fox', place: 'first', not: true },
        { kind: 'behind', who: 'owl', of: 'fox', close: true },
      ],
      THREE,
    );
    expect(solved).toBe(true);
    expect(effort({ steps, solved })).toBeGreaterThan(steps.length);
  });

  it('says so when it cannot go on without guessing', () => {
    expect(deduce([{ kind: 'at', who: 'fox', place: 'first' }], THREE).solved).toBe(false);
  });
});
