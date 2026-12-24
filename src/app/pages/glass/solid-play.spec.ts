import { describe, expect, it } from 'vite-plus/test';
import { cleanTask } from './glass-tasks';
import {
  allFound,
  allLit,
  guess,
  holdUp,
  lightPart,
  sayNumber,
  SLIP,
  solidGuide,
  type SolidMove,
  type SolidWork,
  sortInto,
  startSolid,
  TOUCH,
} from './solid-play';
import { printsOf } from './solid-shapes';
import type { SolidTaskOf } from './solid-tasks';
import { solidWords } from './solid-words';

const words = solidWords('en');
const start = startSolid();
const [square] = printsOf('cube');

const corners: SolidTaskOf<'light'> = {
  kind: 'light',
  solid: 'cube',
  parts: ['corner'],
  marks: true,
  choices: null,
};
const light = (task: SolidTaskOf<'light'>, work: SolidWork, n: number) =>
  Array.from({ length: n }).reduce<SolidWork>(
    (now, _, index) => lightPart(task, now, task.parts[now.step]!, index).work,
    work,
  );
/** What the help says, with everything put into it. */
const said = (move: SolidMove) => words.text(move.help!.key, move.help!.values);

describe('sorting', () => {
  const task: SolidTaskOf<'sort'> = { kind: 'sort', rule: 'three', things: ['circle', 'cone'] };

  it('takes a thing into its crate, and keeps it on the bench after a wrong one', () => {
    const wrong = sortInto(task, start, 'rolls', words);
    expect(wrong).toMatchObject({ result: 'slip', slips: SLIP, work: { step: 0, misses: 1 } });
    const right = sortInto(task, wrong.work, 'flat', words);
    expect(right).toMatchObject({ result: 'good', work: { step: 1, placed: ['flat'], misses: 0 } });
    expect(sortInto(task, right.work, 'rolls', words).result).toBe('done');
  });
});

describe('lighting up', () => {
  it('counts every part once, and only the kind that is asked for', () => {
    const one = lightPart(corners, start, 'corner', 3);
    expect(one).toMatchObject({ result: 'good', work: { lit: [3] }, note: { values: { n: 1 } } });
    expect(lightPart(corners, one.work, 'corner', 3)).toMatchObject({
      result: 'none',
      work: { lit: [3] },
    });
    // A finger on an edge: it blinks and the game says what a corner is. Once is forgiven.
    const edge = lightPart(corners, one.work, 'edge', 5);
    expect(edge).toMatchObject({
      result: 'slip',
      slips: TOUCH,
      work: { lit: [3], probe: { kind: 'edge', index: 5 } },
    });
    expect(cleanTask(corners, TOUCH)).toBe(true);
    expect(cleanTask(corners, 2 * TOUCH)).toBe(false);
    expect(cleanTask(corners, SLIP)).toBe(false);
  });

  it('is finished only when the child says so with all of them lit', () => {
    const seven = light(corners, start, 7);
    const early = allLit(corners, seven, words);
    expect(early).toMatchObject({ result: 'slip', spin: true, work: { missed: 'corner' } });
    // It says to look at the hidden side, and never how many are left.
    expect(said(early)).not.toMatch(/\d|one|two|seven|eight/i);
    expect(early.work.lit).toHaveLength(7);
    expect(allLit(corners, light(corners, start, 8), words)).toMatchObject({
      result: 'done',
      note: { key: 'fact_corner', values: { n: 8 } },
    });
  });

  it('goes from corners to edges to faces on a whole solid', () => {
    const whole = { ...corners, parts: ['corner', 'edge', 'face'] } as const;
    let work: SolidWork = start;
    for (const [n, result] of [
      [8, 'good'],
      [12, 'good'],
      [6, 'done'],
    ] as const) {
      const move = allLit(whole, light(whole, work, n), words);
      expect(move.result).toBe(result);
      work = move.work;
    }
  });

  it('lets a child light parts to count them before saying a number', () => {
    const task = { ...corners, solid: 'pyramid', choices: [[4, 5, 6, 8]] } as const;
    // Lighting is only a help here, so another kind of part is no slip.
    expect(lightPart(task, start, 'face', 0).result).toBe('none');
    const wrong = sayNumber(task, start, 8, words);
    expect(wrong).toMatchObject({ result: 'slip', slips: SLIP, spin: true });
    expect(said(wrong)).not.toMatch(/\d/);
    expect(sayNumber(task, wrong.work, 5, words).result).toBe('done');
  });
});

describe('prints', () => {
  const task: SolidTaskOf<'print'> = {
    kind: 'print',
    print: square!,
    solids: ['brick', 'pyramid', 'sphere', 'cube'],
    all: false,
  };

  it('accepts any solid that fits and shows the face of one that does not', () => {
    for (const id of ['cube', 'pyramid'] as const)
      expect(holdUp(task, start, id, words)).toMatchObject({ result: 'done', work: { up: id } });
    const brick = holdUp(task, start, 'brick', words);
    expect(brick).toMatchObject({ result: 'slip', slips: SLIP, work: { tried: ['brick'] } });
    expect(words.text('noteFace', brick.help!.values)).toBe('The cuboid: Rectangle.');
    expect(holdUp(task, start, 'sphere', words).help!.key).toBe('hintPrintRound');
    // Looking at it again costs nothing.
    expect(holdUp(task, brick.work, 'brick', words).result).toBe('none');
  });

  it('wants every one that fits when it asks for all, and does not say how many', () => {
    const all = { ...task, all: true };
    const one = holdUp(all, start, 'cube', words);
    expect(one.result).toBe('good');
    const early = allFound(all, one.work);
    expect(early.result).toBe('slip');
    expect(said(early)).not.toMatch(/\d|pyramid/i);
    const both = holdUp(all, early.work, 'pyramid', words);
    expect(both.result).toBe('good');
    expect(allFound(all, both.work).result).toBe('done');
  });
});

describe('riddles', () => {
  const task: SolidTaskOf<'riddle'> = {
    kind: 'riddle',
    clues: [{ kind: 'tip' }, { kind: 'stays' }],
    solids: ['cone', 'pyramid', 'cube'],
  };

  it('says which clue is not true of a wrong solid, never who it is', () => {
    const cone = guess(task, start, 'cone', words);
    expect(cone).toMatchObject({ result: 'slip', slips: SLIP, work: { tried: ['cone'] } });
    expect(said(cone)).toContain(words.clue({ kind: 'stays' }));
    expect(said(cone)).not.toMatch(/pyramid/i);
    expect(guess(task, cone.work, 'cone', words).result).toBe('none');
    expect(guess(task, cone.work, 'pyramid', words).result).toBe('done');
  });
});

describe('what hops next', () => {
  it('rings choices only until the first wrong one, so the last one left is never marked', () => {
    const sort: SolidTaskOf<'sort'> = { kind: 'sort', rule: 'flat', things: ['cube', 'square'] };
    expect(solidGuide(sort, start, 0)).toBe('crates');
    expect(solidGuide(sort, { ...start, misses: 1 }, 0)).toBeNull();
    const riddle: SolidTaskOf<'riddle'> = {
      kind: 'riddle',
      clues: [{ kind: 'noFlat' }],
      solids: ['sphere', 'cube'],
    };
    expect(solidGuide(riddle, start, 0)).toBe('shelf');
    expect(solidGuide(riddle, { ...start, tried: ['cube'], misses: 1 }, 0)).toBeNull();
    const count = { ...corners, choices: [[6, 8, 12]] };
    expect(solidGuide(count, start, 7)).toBe('numbers');
    expect(solidGuide(count, { ...start, misses: 1 }, 7)).toBe('spin');
  });

  it('leads through the first solid: the rings, then turning, then "They all glow!"', () => {
    expect(solidGuide(corners, start, 7)).toBe('parts');
    expect(solidGuide(corners, light(corners, start, 7), 0)).toBe('spin');
    expect(solidGuide(corners, light(corners, start, 8), 0)).toBe('commit');
    // Without rings the button must not give away that all are found.
    const later = { ...corners, marks: false };
    expect(solidGuide(later, light(corners, start, 8), 0)).toBe('spin');
  });
});
