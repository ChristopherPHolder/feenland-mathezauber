import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import {
  type Board,
  boardOf,
  clearBoard,
  emptyBoard,
  inCar,
  isSeated,
  itemGroups,
  noteKey,
  seat,
  seatingOf,
  takeOut,
  toggleNote,
} from './express-board';
import { holds } from './express-clues';
import { createJourney, expressStage, expressStages, type SeatRiddle } from './express-riddles';

const GROUP = ['fox', 'bear', 'owl'] as const;
const sit = (board: Board, item: (typeof GROUP)[number], car: number) =>
  seat(board, GROUP, item, car);

describe('the train the child fills', () => {
  it('seats one passenger to a carriage', () => {
    const board = sit(sit(emptyBoard, 'fox', 0), 'bear', 1);
    expect(board.seats).toEqual({ fox: 0, bear: 1 });
    expect(inCar(board, GROUP, 1)).toBe('bear');
    expect(inCar(board, GROUP, 2)).toBeNull();
    expect(isSeated(board, [GROUP])).toBe(false);
    expect(isSeated(sit(board, 'owl', 2), [GROUP])).toBe(true);
  });

  it('swaps two passengers, and sends somebody back to the platform for a new one', () => {
    const board = sit(sit(emptyBoard, 'fox', 0), 'bear', 1);
    expect(sit(board, 'fox', 1).seats).toEqual({ fox: 1, bear: 0 });
    expect(sit(board, 'owl', 1).seats).toEqual({ fox: 0, owl: 1 });
    expect(sit(board, 'fox', 0)).toBe(board);
  });

  it('takes out one, then all, and the notes only when nobody is left inside', () => {
    const board = toggleNote(sit(sit(emptyBoard, 'fox', 0), 'bear', 1), 'owl', 2);
    expect(takeOut(board, 'fox').seats).toEqual({ bear: 1 });
    expect(takeOut(board, 'owl')).toBe(board);
    const out = clearBoard(board);
    expect(out.seats).toEqual({});
    expect([...out.notes]).toEqual([noteKey('owl', 2)]);
    expect(clearBoard(out).notes.size).toBe(0);
  });

  it('writes "not here" and rubs it out again, without seating anybody', () => {
    const noted = toggleNote(emptyBoard, 'owl', 1);
    expect(noted.seats).toEqual({});
    expect(noted.notes.has(noteKey('owl', 1))).toBe(true);
    expect(toggleNote(noted, 'owl', 1).notes.size).toBe(0);
  });

  it('keeps every clue once the solution is on the board, tags and luggage included', () => {
    for (const stage of expressStages) {
      const { riddles } = createJourney(stage, seeded(stage.stage));
      for (const riddle of riddles) {
        if (riddle.mode !== 'seat') continue;
        const board = boardOf(riddle, riddle.solution);
        expect(isSeated(board, itemGroups(riddle))).toBe(true);
        const seating = seatingOf(riddle, board);
        const broken = riddle.clues.filter((clue) => !holds(clue, seating, riddle.setting));
        expect(broken).toEqual(riddle.fib === null ? [] : [riddle.clues[riddle.fib]]);
      }
    }
  });

  it('moves tags where everybody sits already, one tag for each number', () => {
    const riddle = createJourney(expressStage('express-7')!, seeded(3)).riddles[0] as SeatRiddle;
    const [tags] = itemGroups(riddle);
    expect([...tags!].sort()).toEqual(['tag0', 'tag1', 'tag2']);
    expect(riddle.cars).toHaveLength(3);
    // The smallest number hangs on a carriage: whoever sits there has rank 0.
    const board = seat(emptyBoard, tags!, 'tag0', 2);
    expect(seatingOf(riddle, board)).toEqual({ [riddle.cars[2]!]: 0 });
  });
});
