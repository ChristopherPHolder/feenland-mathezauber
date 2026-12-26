import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { type Board, cubesOf, leanOf, raftWays, risesOf, seatsOf } from './tub-boards';
import { boardsOf, tubStages } from './tub-stages';
import { floats, STUFF_IDS, TWINS } from './tub-stuff';

const SEEDS = Array.from({ length: 60 }, (_, n) => n + 1);
const rounds = SEEDS.flatMap((seed) =>
  tubStages.flatMap(
    (stage) =>
    boardsOf(stage, seeded(seed * 97 + stage.stage)).map((board, n) => ({ board, at: `${stage.stage}.${n + 1} #${seed}` })), // prettier-ignore
  ),
);
const problems = (kind: Board['kind'], wrong: (board: Board) => string | false) =>
  rounds.flatMap(({ board, at }) => {
    const says = board.kind === kind && wrong(board);
    return says ? [`${at}: ${says}`] : [];
  });

describe('what floats', () => {
  it('every pair has one that floats and one that sinks', () => {
    for (const [up, down] of TWINS) expect([floats(up), floats(down)]).toEqual([true, false]);
  });
  it('there is about as much of both', () => {
    const up = STUFF_IDS.filter(floats).length;
    expect(up).toBeGreaterThanOrEqual(8);
    expect(STUFF_IDS.length - up).toBeGreaterThanOrEqual(8);
  });
});

describe('crossings', () => {
  it('have enough of the right things, always a wrong one, and nothing twice', () => {
    expect(
      problems('hop', (board) => {
        if (board.kind !== 'hop') return false;
        const right = board.things.filter((id) => floats(id) === (board.wants === 'float')).length;
        if (new Set(board.things).size !== board.things.length) return 'the same thing twice';
        if (right < board.gaps) return `only ${right} for ${board.gaps} gaps`;
        return right === board.things.length && 'nothing to think about';
      }),
    ).toEqual([]);
  });
  it('do not always hide the wrong thing in the same place', () => {
    const first = rounds.flatMap(({ board }) => (board.kind === 'hop' && board.wants === 'float' ? [floats(board.things[0]!)] : [])); // prettier-ignore
    const share = first.filter(Boolean).length / first.length;
    expect(share).toBeGreaterThan(0.35);
    expect(share).toBeLessThan(0.7);
  });
});

describe('the glass', () => {
  it('can be filled to the line, with exactly as many pieces as may go in', () => {
    expect(
      problems('rise', (board) => {
        if (board.kind !== 'rise') return false;
        const ways = risesOf(board);
        if (!ways.length) return 'no way';
        if (ways.some((way) => way.length !== board.take)) return 'fewer would do';
        if (board.goal > 8) return 'too high for the glass';
        return board.pieces.length <= board.take && 'everything goes in';
      }),
    ).toEqual([]);
  });
  it('the heaviest piece is not the answer when kilos are written on them', () => {
    const said = rounds.flatMap(({ board }) => {
      if (board.kind !== 'rise' || !board.kilos || board.take > 1) return [];
      const kilos = board.pieces.map(({ cubes, made }) => cubes * { stone: 3, iron: 8, gold: 19 }[made]); // prettier-ignore
      return [risesOf(board)[0]![0] === kilos.indexOf(Math.max(...kilos))];
    });
    expect(said.filter(Boolean).length / said.length).toBeLessThan(0.5);
  });
  it('a piece never fills the water by itself when more are asked for', () => {
    expect(problems('rise', (board) => board.kind === 'rise' && cubesOf(board.start) >= board.goal && 'full before it starts')).toEqual([]); // prettier-ignore
  });
});

describe('the raft', () => {
  it('everybody finds a place without tipping, and it is level at the end', () => {
    expect(
      problems('raft', (board) => {
        if (board.kind !== 'raft') return false;
        if (Math.abs(leanOf(board.aboard)) > board.limit) return 'tips before it starts';
        return !raftWays(board, 1).length && 'no way';
      }),
    ).toEqual([]);
  });
  it('whoever sits further out counts more', () => {
    expect(
      leanOf([
        { who: 'mouse', seat: -2 },
        { who: 'hedgehog', seat: 1 },
      ]),
    ).toBe(0);
    expect(
      leanOf([
        { who: 'pig', seat: 1 },
        { who: 'mouse', seat: -3 },
      ]),
    ).toBe(1);
  });
  it('has no place at the mast', () => {
    expect(seatsOf({ seats: 3 })).toEqual([-3, -2, -1, 1, 2, 3]);
  });
});
