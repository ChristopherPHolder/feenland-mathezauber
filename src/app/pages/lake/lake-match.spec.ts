import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { fitting } from './lake-board';
import {
  allLit,
  fly,
  inDanger,
  isMastered,
  type Match,
  matchOver,
  matchStars,
  nextLake,
  POINTS,
  setLantern,
  shownSum,
  startMatch,
  sumText,
  target,
} from './lake-match';
import { lakeStages } from './lake-stages';

const stage = lakeStages[0]!;
/** A lake with known pads: 2 to 6 in turn, the other firefly on the 2. */
function known(): Match {
  const match = startMatch(stage, seeded(3));
  return {
    ...match,
    lake: {
      ...match.lake,
      pads: [2, 3, 4, 5, 6, 2, 3, 4, 5, 6, 2, 3, 4, 5, 6, 2],
      at: [null, 2],
      turn: 0,
    },
  };
}
const counts = { counts: true } as const;

describe('a match on the Lantern Lake', () => {
  it('needs a flight before a lantern', () => {
    const match = known();
    expect(target(match)).toBeNull();
    expect(setLantern(match, 1, counts).attempt).toBe('none');
    expect(fly(match, 9)).toBe(match);
    const flown = fly(match, 1);
    expect(shownSum(flown)).toEqual([1, 2]);
    expect(sumText(flown)).toBe('1 + 2');
    expect(target(flown)).toBe(3);
  });

  it('sets the lantern where the sum is, and hands the turn on', () => {
    const { match, attempt } = setLantern(fly(known(), 1), 1, counts);
    expect(attempt).toBe('right');
    expect(match.lake.owners[1]).toBe(0);
    expect(match.lake.turn).toBe(1);
    expect(match).toMatchObject({ picked: null, results: [true], placed: 1 });
    expect(match.score).toBe(POINTS.lantern + POINTS.firstTry);
  });

  it('keeps the turn after a pad that does not fit; only the first try is gone', () => {
    const slip = setLantern(fly(known(), 1), 0, counts);
    expect(slip.attempt).toBe('wrong');
    expect(slip.match).toMatchObject({ struck: [0], slips: 1, slipPad: 0, score: 0 });
    expect(slip.match.lake.turn).toBe(0);
    // The same pad again says nothing new.
    expect(setLantern(slip.match, 0, counts).attempt).toBe('none');
    const { match } = setLantern(slip.match, 1, { counts: true, inTime: true });
    expect(match.results).toEqual([false]);
    expect(match.score).toBe(POINTS.lantern + POINTS.spark);
  });

  it('frees a pad that did not fit when the firefly makes a sum that does', () => {
    // Pad 1 holds a 3: 2 + 2 misses it, 1 + 2 makes it.
    const slip = setLantern(fly(known(), 2), 1, counts);
    expect(slip.attempt).toBe('wrong');
    expect(fly(slip.match, 2).struck).toEqual([1]);
    const { match, attempt } = setLantern(fly(slip.match, 1), 1, counts);
    expect(attempt).toBe('right');
    expect(match.lake.owners[1]).toBe(0);
    // It was still not the first try, and the next turn starts afresh.
    expect(match.results).toEqual([false]);
    expect(match).toMatchObject({ slipped: false, struck: [] });
  });

  it('counts nothing for the other side', () => {
    const { match } = setLantern(fly(known(), 1), 1, { counts: false });
    expect(match).toMatchObject({ results: [], score: 0, placed: 1 });
  });

  it('says when every pad with a number is lit', () => {
    const match = fly(known(), 1);
    const owners = match.lake.pads.map((n) => (n === 3 ? (1 as const) : null));
    expect(allLit(match)).toBe(false);
    expect(allLit({ ...match, lake: { ...match.lake, owners } })).toBe(true);
  });

  it('warns when the other side needs only one more', () => {
    const match = known();
    expect(inDanger(match, 0)).toBe(false);
    const owners = match.lake.owners.map((_, pad) => (pad < 2 ? (1 as const) : null));
    expect(inDanger({ ...match, lake: { ...match.lake, owners } }, 0)).toBe(true);
    expect(inDanger({ ...match, lake: { ...match.lake, owners } }, 1)).toBe(false);
  });

  it('ends a lake with a row, and the match when nobody can catch up', () => {
    const win = (before: Match): Match => {
      const { lake } = before;
      const flown = fly({ ...before, lake: { ...lake, turn: 0, at: [null, 2] } }, 1);
      const pad = fitting(flown.lake, target(flown)!)[0]!;
      const row = Math.floor(pad / 4) * 4;
      const from = pad - row > 1 ? row + 1 : row;
      const owners = lake.owners.map((_, at) =>
        at >= from && at < from + 3 && at !== pad ? (0 as const) : null,
      );
      return setLantern({ ...flown, lake: { ...flown.lake, owners } }, pad, {
        counts: true,
        prize: 20,
      }).match;
    };
    const first = win(known());
    expect(first.end).toMatchObject({ winner: 0 });
    expect(first.wins).toEqual([1, 0]);
    expect(matchOver(first)).toBe(false);
    const second = nextLake(first, seeded(4));
    expect(second).toMatchObject({ index: 1, end: null, wins: [1, 0], results: [true] });
    // The other side begins on the second lake.
    expect(second.lake.turn).toBe(1);
    const over = win(second);
    expect(over.wins).toEqual([2, 0]);
    expect(matchOver(over)).toBe(true);
    expect(nextLake(over)).toBe(over);
  });

  it('gives a star for playing, one for sums and one for winning', () => {
    const sure = [true, true, true, true, false];
    const shaky = [true, false, false];
    expect(matchStars(sure, true)).toBe(3);
    expect(matchStars(sure, false)).toBe(2);
    expect(matchStars(shaky, true)).toBe(2);
    expect(matchStars(shaky, false)).toBe(1);
    // The sums master a level, whoever wins.
    expect(isMastered(stage, sure, 2)).toBe(true);
    expect(isMastered(stage, shaky, 2)).toBe(false);
    expect(isMastered(lakeStages.at(-1)!, sure, 2)).toBe(false);
    expect(isMastered(lakeStages.at(-1)!, sure, 3)).toBe(true);
  });
});
