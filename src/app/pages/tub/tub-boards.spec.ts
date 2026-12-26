import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { type Board, cubesOf, kilosIn, kilosOf, leanOf, loadsOf, movesOf, raftWays, risesOf, seatsOf } from './tub-boards'; // prettier-ignore
import { boardsOf, tubStages } from './tub-stages';
import { CUBE_KILOS, floats, HOLLOWS, saltedOnly, STUFF, STUFF_IDS, TWINS } from './tub-stuff';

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
    for (const [up, down] of [...TWINS, ...HOLLOWS])
      expect([floats(up), floats(down)]).toEqual([true, false]);
  });
  it('salty water carries an egg and a potato, but nothing that is heavy', () => {
    expect(STUFF_IDS.filter(saltedOnly).sort()).toEqual(['egg', 'grape', 'potato']);
    for (const id of STUFF_IDS) if (floats(id)) expect(floats(id, true)).toBe(true);
    for (const id of ['key', 'pebble', 'marble', 'brick'] as const) expect(floats(id, true)).toBe(false); // prettier-ignore
  });
  it('there is about as much of both', () => {
    const up = STUFF_IDS.filter((id) => floats(id)).length;
    expect(up).toBeGreaterThanOrEqual(8);
    expect(STUFF_IDS.length - up).toBeGreaterThanOrEqual(8);
  });
});

describe('crossings', () => {
  it('have enough of the right things, always a wrong one, and nothing twice', () => {
    expect(
      problems('hop', (board) => {
        if (board.kind !== 'hop') return false;
        const right = board.things.filter((id) => floats(id, board.salt) === (board.wants === 'float')).length; // prettier-ignore
        // In plain water an old egg floats, and a fresh one does not.
        if (!board.salt && board.things.includes('egg')) return 'an egg in plain water';
        if (board.salt && !board.things.some(saltedOnly)) return 'nothing that needs the salt';
        if (new Set(board.things).size !== board.things.length) return 'the same thing twice';
        if (right < board.gaps) return `only ${right} for ${board.gaps} gaps`;
        return right === board.things.length && 'nothing to think about';
      }),
    ).toEqual([]);
  });
  it('show the hollow thing beside the full one of the same stuff', () => {
    const hollow = rounds.filter(({ at }) => at.startsWith('15.'));
    expect(hollow.length).toBeGreaterThan(100);
    for (const { board, at } of hollow) {
      if (board.kind !== 'hop') throw new Error(at);
      const pairs = HOLLOWS.filter((pair) => pair.every((id) => board.things.includes(id)));
      expect(pairs.length, at).toBeGreaterThanOrEqual(2);
      expect(board.things.filter((id) => STUFF[id].made === 'hollow').length, at).toBe(pairs.length); // prettier-ignore
    }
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
      const kilos = board.pieces.map(({ cubes, made }) => cubes * CUBE_KILOS[made]);
      return [risesOf(board)[0]![0] === kilos.indexOf(Math.max(...kilos))];
    });
    expect(said.filter(Boolean).length / said.length).toBeLessThan(0.5);
  });
  it('half of a wooden piece is under water, and it has to be thought of', () => {
    expect(
      cubesOf([
        { cubes: 4, made: 'wood' },
        { cubes: 2, made: 'stone' },
      ]),
    ).toBe(4);
    expect(kilosOf({ cubes: 2, made: 'wood' })).toBe(1);
    const wooden = rounds.flatMap(({ board, at }) => (board.kind === 'rise' && at.startsWith('17.') ? [board] : [])); // prettier-ignore
    const needed = wooden.filter((board) => {
      const wood = board.pieces.findIndex(({ made }) => made === 'wood');
      expect(board.pieces.filter(({ made }) => made === 'wood')).toHaveLength(1);
      expect([2, 4]).toContain(board.pieces[wood]!.cubes);
      return risesOf(board).some((way) => way.includes(wood));
    });
    // Neither always the answer nor never.
    expect(needed.length / wooden.length).toBeGreaterThan(0.4);
    expect(needed.length / wooden.length).toBeLessThan(0.9);
  });
  it('a piece never fills the water by itself when more are asked for', () => {
    expect(problems('rise', (board) => board.kind === 'rise' && cubesOf(board.start) >= board.goal && 'full before it starts')).toEqual([]); // prettier-ignore
  });
});

describe('the boat', () => {
  it('comes down to its line with exactly as much as may go on board', () => {
    expect(
      problems('load', (board) => {
        if (board.kind !== 'load') return false;
        const ways = loadsOf(board);
        if (!ways.length || ways.length > 2) return `${ways.length} ways`;
        if (ways.some((way) => way.length !== board.take)) return 'fewer would do';
        if (board.goal > 10) return 'too deep';
        if (board.start.length + board.take > 3) return 'no room on the deck';
        if (kilosIn(board.start) >= board.goal) return 'full before it starts';
        const heavy = board.cargo.reduce((most, one) => (one.kilos > most.kilos ? one : most));
        return heavy.look === 'crate' && 'the biggest one is the heaviest';
      }),
    ).toEqual([]);
  });
});

describe('the raft', () => {
  it('everybody finds a place without tipping, and it is level at the end', () => {
    expect(
      problems('raft', (board) => {
        if (board.kind !== 'raft') return false;
        if (Math.abs(leanOf(board.aboard)) > board.limit) return 'tips before it starts';
        return !board.from && !raftWays(board, 1).length && 'no way';
      }),
    ).toEqual([]);
  });
  it('where one is looked for, only one fits', () => {
    const picks = rounds.flatMap(({ board, at }) => (at.startsWith('19.') ? [{ board, at }] : []));
    expect(picks.length).toBeGreaterThan(100);
    const answers = new Set<string>();
    for (const { board, at } of picks) {
      if (board.kind !== 'raft') throw new Error(at);
      const who = new Set(raftWays(board).map((way) => way.map(({ crew }) => board.crew[crew]).sort().join())); // prettier-ignore
      expect(who.size, at).toBe(1);
      expect(new Set(board.crew).size, at).toBe(4);
      expect(board.wet!.length + board.aboard.length + board.take!, at).toBe(6);
      for (const one of who) if (board.take === 1) answers.add(one);
    }
    expect(answers.size).toBe(4);
  });
  it('where everybody is on board, one move is enough, and none is not', () => {
    for (const { board, at } of rounds) {
      if (board.kind !== 'raft' || !board.from) continue;
      const lean = leanOf(board.crew.map((who, n) => ({ who, seat: board.from![n]! })));
      expect(lean, at).not.toBe(0);
      expect(Math.abs(lean), at).toBeLessThanOrEqual(board.limit);
      expect(movesOf(board).length, at).toBeGreaterThan(0);
      expect(movesOf(board).length, at).toBeLessThanOrEqual(2);
      expect(new Set(board.from).size, at).toBe(board.crew.length);
    }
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
