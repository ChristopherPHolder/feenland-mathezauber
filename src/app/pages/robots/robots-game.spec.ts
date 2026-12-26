import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import {
  adviceFor,
  clockSeconds,
  fits,
  flip,
  freeCells,
  freeOf,
  freeTakes,
  hiccup,
  isDone,
  parseRobotsPace,
  pieceAt,
  plain,
  put,
  type RobotPlay,
  snap,
  spotFor,
  starsFor,
  startPlay,
  takeOut,
  turn,
} from './robots-game';
import { cellsOf, poseCells, sameCells, STRAIGHT } from './robots-parts';
import { bellyOf } from './robots-solver';
import { openRound, type RobotTask, robotsStages } from './robots-stages';

/** Three by two: an L of three and its other half. */
const small: RobotTask = {
  belly: bellyOf(cellsOf('###/###')),
  pieces: [
    { part: 'spring', pose: STRAIGHT },
    { part: 'horn', pose: STRAIGHT },
    { part: 'battery', pose: STRAIGHT },
    { part: 'fuse', pose: { turn: 1, mirror: false } },
  ],
  freedom: 'turn',
  spare: 2,
  robot: 1,
};

/** Follows the lamp to the end. */
function lampSolves(start: RobotPlay): RobotPlay {
  let play = start;
  for (let n = 0; n < 40 && !isDone(play); n++) {
    const advice = adviceFor(play, true);
    if (advice.kind === 'wrong') play = takeOut(play, advice.piece);
    else if (advice.kind === 'next') {
      const { piece, pose, at } = advice;
      const cells = poseCells(play.task.pieces[piece]!.part, pose);
      const right = () =>
        sameCells(poseCells(play.task.pieces[piece]!.part, play.poses[piece]!), cells);
      for (let k = 0; k < 8 && !right(); k++) {
        if (k === 4) play = flip(play, piece);
        play = turn(play, piece);
      }
      expect(right()).toBe(true);
      play = put(play, piece, at);
    }
  }
  return play;
}

describe('filling a robot', () => {
  it('puts a part where there is room, and nowhere else', () => {
    let play = startPlay(small);
    expect(fits(play, 2, [0, 0])).toBe(true);
    expect(fits(play, 2, [2, 0])).toBe(false);
    play = put(play, 2, [0, 0]);
    expect(freeCells(play)).toEqual([
      [2, 0],
      [2, 1],
    ]);
    expect(pieceAt(play, [1, 1])).toBe(2);
    expect(pieceAt(play, [2, 1])).toBeNull();
    expect(put(play, 1, [1, 0])).toBe(play);
    play = put(play, 3, [2, 0]);
    expect(isDone(play)).toBe(true);
    expect(play.takes).toBe(0);
  });

  it('may move a part that lies in the belly already', () => {
    const play = put(put(startPlay(small), 2, [0, 0]), 2, [1, 0]);
    expect(play.at[2]).toEqual([1, 0]);
    expect(play.order).toEqual([2]);
  });

  it('turns only what lies on the table', () => {
    const play = put(startPlay(small), 2, [0, 0]);
    expect(turn(play, 2)).toBe(play);
    expect(poseCells('spring', turn(play, 0).poses[0]!)).toHaveLength(3);
    // Turning over is for later levels.
    expect(flip(play, 1)).toBe(play);
  });

  it('never turns a rusty part, and keeps a square with a picture for one part', () => {
    const rusty: RobotTask = {
      ...small,
      freedom: 'flip',
      belly: { ...small.belly, sockets: [{ cell: [2, 1], part: 'fuse' }] },
      pieces: small.pieces.map((one, n) => (n === 1 ? { ...one, rusty: true } : one)),
    };
    const play = startPlay(rusty);
    expect(turn(play, 1)).toBe(play);
    expect(flip(play, 1)).toBe(play);
    expect(freeOf(play, 1)).toBe('still');
    expect(freeOf(play, 0)).toBe('flip');
    expect(fits(play, 2, [1, 0])).toBe(false);
    expect(fits(plain(play), 2, [1, 0])).toBe(true);
    expect(fits(play, 2, [0, 0])).toBe(true);
    expect(fits(play, 3, [2, 0])).toBe(true);
    // The part in the picture may still go astray: then the lamp finds it in the way.
    const astray = put(play, 3, [0, 0]);
    expect(adviceFor(astray, false)).toEqual({ kind: 'wrong', piece: 3 });
  });

  it('counts what the child takes out, but not what a hiccup throws out', () => {
    const play = put(put(startPlay(small), 2, [0, 0]), 3, [2, 0]);
    expect(hiccup(play)).toBe(play);
    const one = takeOut(play, 3);
    expect(one).toMatchObject({ takes: 1, order: [2] });
    expect(hiccup(one)).toMatchObject({ takes: 1, order: [] });
    expect(hiccup(startPlay(small))).toMatchObject({ order: [] });
  });

  it('finds the place for a tap on any square, and for a part that hangs over the belly', () => {
    const play = put(startPlay(small), 2, [0, 0]);
    expect(spotFor(play, 3, [2, 0])).toEqual([2, 0]);
    expect(spotFor(play, 3, [2, 1])).toEqual([2, 0]);
    expect(spotFor(play, 0, [2, 1])).toBeNull();
    expect(snap(play, 3, 1.8, 0.3)).toEqual([2, 0]);
    expect(snap(play, 3, 0.9, 0.1)).toBeNull();
  });

  it('shines on who is in the way, then on a square, then on who goes there', () => {
    const start = startPlay(small);
    // With the L in a corner the straight three has no room left, nor has the square.
    const wrong = put(put(start, 3, [1, 0]), 2, [2, 0]);
    expect(wrong.order).toEqual([3]);
    expect(adviceFor(wrong, false)).toEqual({ kind: 'wrong', piece: 3 });
    const right = put(start, 2, [0, 0]);
    expect(adviceFor(right, false).kind).toBe('corner');
    expect(adviceFor(right, true)).toMatchObject({ kind: 'next', piece: 3, at: [2, 0] });
  });

  it('can always be finished with the lamp, whatever lies in the belly', () => {
    for (const stage of robotsStages)
      for (let seed = 1; seed <= 4; seed++)
        for (const task of openRound(stage, seeded(seed * 7 + stage.stage))) {
          let play = startPlay(task);
          // Somebody has put in the first two just anyhow.
          for (const piece of [0, 1])
            for (const cell of task.belly.cells) {
              const at = spotFor(play, piece, cell);
              if (at) {
                play = put(play, piece, at);
                break;
              }
            }
          expect(isDone(lampSolves(play)), `${stage.stage} ${seed}`).toBe(true);
        }
  });

  it('gives stars for what was done alone, and more time for bigger robots', () => {
    expect(starsFor([true, true, true])).toBe(3);
    expect(starsFor([true, false])).toBe(2);
    expect(starsFor([false, false, true])).toBe(1);
    expect(parseRobotsPace('fast')).toBe('fast');
    expect(parseRobotsPace('x')).toBe('off');
    expect(clockSeconds('off', small)).toBe(0);
    expect(clockSeconds('relaxed', small)).toBeGreaterThan(clockSeconds('fast', small));
    expect(freeTakes(small)).toBe(1);
  });
});
