import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { BEADS, isRow, type BeadId } from './weaver-beads';
import { ROUND_LENGTH, weaverStage, weaverStages } from './weaver-stages';
import {
  answersOf,
  clashes,
  clothRow,
  createRound,
  judgePiece,
  makeTask,
  MAX_COMEBACKS,
  MAX_PIECE,
  meetingPlace,
  RIBBON,
  roundStars,
  slipOf,
  taskKey,
  tilesAt,
  trayOf,
  weavePoints,
  windSeconds,
  withComeback,
  type RoundPlan,
  type Task,
} from './weaver-tasks';

const SEEDS = 250;

/** `SEEDS` rounds of every level: 35 000 tasks, made once for all the checks. */
const rounds = weaverStages.map((stage) =>
  Array.from({ length: SEEDS }, (_, n) => createRound(stage, seeded(n * 7919 + stage.stage))),
);

function everyTask(check: (task: Task) => string | null): string[] {
  const problems: string[] = [];
  rounds.forEach((level, index) => {
    for (const task of level.flat()) {
      const problem = check(task);
      if (problem)
        problems.push(`weaver-${weaverStages[index].stage}: ${problem} ${JSON.stringify(task)}`);
    }
  });
  return problems.slice(0, 5);
}

// A second reader of patterns, written apart from the game's own rules: it is only shown what the
// child sees, and lists every way that could go on.

/** Beads that may come at `index` if some piece, seen at least twice, repeats. */
function beadsAfter(seen: readonly (BeadId | null)[], index: number): Set<BeadId> {
  const found = new Set<BeadId>();
  for (let size = 1; size * 2 <= seen.length; size++) {
    const piece: (BeadId | null)[] = Array(size).fill(null);
    let holds = true;
    seen.forEach((bead, n) => {
      if (bead === null) return;
      if (piece[n % size] !== null && piece[n % size] !== bead) holds = false;
      piece[n % size] = bead;
    });
    const bead = piece[index % size];
    if (holds && bead) found.add(bead);
  }
  return found;
}

/** Numbers that may come next by any rule a child might see. */
function numbersAfter(seen: readonly number[]): Set<number> {
  const found = new Set<number>();
  const jumps = seen.slice(1).map((n, i) => n - seen[i]);
  const last = seen[seen.length - 1];
  const every = (test: (jump: number, i: number) => boolean) => jumps.every(test);
  if (every((jump) => jump === jumps[0])) found.add(last + jumps[0]);
  if (every((_, i) => seen[i + 1] === 2 * seen[i])) found.add(2 * last);
  if (every((_, i) => 2 * seen[i + 1] === seen[i])) found.add(last / 2);
  // Jumps that themselves grow by the same amount: 1, 2, 4, 7.
  const growth = jumps.slice(1).map((jump, i) => jump - jumps[i]);
  if (growth.every((g) => g === growth[0])) found.add(last + jumps[jumps.length - 1] + growth[0]);
  // Two jumps in turn: 1, 2, 4, 5, 7.
  if (every((jump, i) => jump === jumps[i % 2])) found.add(last + jumps[jumps.length % 2]);
  // Each number is the two before it together: 1, 2, 3, 5.
  if (seen.slice(2).every((n, i) => n === seen[i] + seen[i + 1]))
    found.add(last + seen[seen.length - 2]);
  return found;
}

const ribbon = (unit: readonly BeadId[], length: number) =>
  Array.from({ length }, (_, n) => unit[n % unit.length]);

describe('beads', () => {
  it('differ in shape, colour, letter and note', () => {
    for (const key of ['path', 'color', 'code', 'note'] as const)
      expect(new Set(BEADS.map((bead) => bead[key])).size).toBe(BEADS.length);
  });
});

describe('weaver tasks', () => {
  it('offer the right answer exactly once in every basket', () => {
    expect(
      everyTask((task) => {
        for (const [index, answer] of answersOf(task).entries()) {
          const tray = trayOf(task, index);
          if (new Set(tray).size !== tray.length) return 'repeats a choice';
          if (tray.filter((choice) => choice === answer).length !== 1) return 'no right answer';
          if (tray.length < 3 || tray.length > 4) return `${tray.length} choices`;
        }
        return null;
      }),
    ).toEqual([]);
  });

  it('let a ribbon go on in only one way', () => {
    expect(
      everyTask((task) => {
        if (task.kind !== 'next' && task.kind !== 'place') return null;
        const seen = ribbon(task.unit, task.shown);
        const places =
          task.kind === 'place' ? [task.target - 1] : answersOf(task).map((_, n) => task.shown + n);
        for (const [n, place] of places.entries()) {
          const ways = beadsAfter(seen, place);
          if (ways.size !== 1 || !ways.has(answersOf(task)[n] as BeadId)) return 'ambiguous';
        }
        if (task.kind === 'next' && task.shown + task.blanks > RIBBON) return 'too long';
        if (task.kind === 'place' && task.target < task.shown + 2) return 'not far ahead';
        return null;
      }),
    ).toEqual([]);
  });

  it('have holes that can be filled in only one way', () => {
    expect(
      everyTask((task) => {
        if (task.kind !== 'holes') return null;
        const seen: (BeadId | null)[] = ribbon(task.unit, task.length);
        for (const hole of task.blanks) seen[hole] = null;
        for (const [n, hole] of task.blanks.entries()) {
          const ways = beadsAfter(seen, hole);
          if (ways.size !== 1 || !ways.has(answersOf(task)[n] as BeadId)) return 'ambiguous';
        }
        const { blanks } = task;
        return blanks[blanks.length - 1] - blanks[0] < blanks.length ? 'one long gap' : null;
      }),
    ).toEqual([]);
    // The harder ribbons miss their very first bead.
    const first = rounds[weaverStages.findIndex(({ stage }) => stage === 13)].map(
      (tasks) => tasks.filter((task) => task.kind === 'holes' && task.blanks[0] === 0).length,
    );
    expect(new Set(first)).toEqual(new Set([3]));
  });

  it('have a lower ribbon that follows the upper one, bead by bead', () => {
    expect(
      everyTask((task) => {
        if (task.kind !== 'twin') return null;
        const { above, below, shown } = task;
        // What the child can read off the part that shows: which bead lies under which.
        const under = new Map(above.slice(0, shown).map((bead, n) => [bead, below[n]]));
        if (new Set(under.values()).size !== under.size) return 'two beads share a partner';
        if (above.some((bead, n) => under.get(bead) !== below[n])) return 'cannot be read off';
        if (above.some((bead, n) => bead === below[n])) return 'the same bead above and below';
        const echo = answersOf(task).findIndex((_, n) =>
          task.tray.includes(above[shown + n])
            ? slipOf(task, n, above[shown + n]) !== 'echo'
            : false,
        );
        return echo < 0 ? null : 'does not know the upper bead';
      }),
    ).toEqual([]);
  });

  it('have bunches that grow or shrink by one, and do not repeat', () => {
    expect(
      everyTask((task) => {
        if (task.kind !== 'bunch') return null;
        const runs: { bead: BeadId; size: number }[] = [];
        for (const bead of task.beads) {
          const last = runs[runs.length - 1];
          if (last?.bead === bead) last.size++;
          else runs.push({ bead, size: 1 });
        }
        const sizes = runs.map(({ size }) => size).slice(0, -1);
        const every = (start: number) => sizes.filter((_, n) => n % 2 === start);
        const even = (row: readonly number[], by: number) =>
          row.every((size, n) => n === 0 || size - row[n - 1] === by);
        const fits = {
          one: even(every(0), 0) && even(every(1), 1),
          both: even(sizes, 1),
          pair: even(every(0), 1) && even(every(1), 1),
          less: even(every(0), 0) && even(every(1), -1),
        }[task.form];
        if (!fits) return `bunches of ${sizes.join()}`;
        // Read as a ribbon that repeats it would go on in no way at all.
        const seen = task.beads.slice(0, task.shown);
        if (beadsAfter(seen, task.shown).size) return 'could repeat';
        // The bunch that is open can be compared with whole ones before it.
        return task.beads.length <= 16 && task.shown >= 9 ? null : 'too long or too short';
      }),
    ).toEqual([]);
  });

  it('ask how many up to a place, with what can be seen among the choices', () => {
    expect(
      everyTask((task) => {
        if (task.kind !== 'count') return null;
        const count = (length: number) =>
          ribbon(task.unit, length).filter((bead) => bead === task.bead).length;
        if (answersOf(task)[0] !== count(task.target)) return 'counts wrongly';
        if (!task.options.includes(count(task.shown))) return 'the bait is missing';
        if (slipOf(task, 0, count(task.shown)) !== 'seen') return 'does not know the bait';
        if (beadsAfter(ribbon(task.unit, task.shown), task.target - 1).size !== 1) return 'open';
        return task.target <= 20 && task.target >= task.shown + 3 ? null : 'too far or too near';
      }),
    ).toEqual([]);
  });

  it('let two stars meet first at one place on offer, out of sight', () => {
    expect(
      everyTask((task) => {
        if (task.kind !== 'meet') return null;
        const { top, bottom, shown, options } = task;
        const both = Array.from({ length: 40 }, (_, n) => n + 1).filter(
          (n) => n % top === 0 && n % bottom === 0,
        );
        if (meetingPlace(task) !== both[0] || answersOf(task)[0] !== both[0]) return 'wrong';
        // No later meeting is on offer: it would be true as well, only not the first.
        if (options.filter((n) => both.includes(n)).length !== 1) return 'two meetings';
        if (options.some((n) => n <= shown)) return 'offers a place that shows';
        if (shown <= Math.max(top, bottom) || both[0] < shown + 2) return 'shows the wrong part';
        const wrong = options.filter((n) => n !== both[0]);
        if (
          wrong.some(
            (n) => (slipOf(task, 0, n) === 'oneRibbon') !== (n % top === 0 || n % bottom === 0),
          )
        )
          return 'unnamed slip';
        return both[0] <= 15 ? null : 'too long for a phone';
      }),
    ).toEqual([]);
  });

  it('have one wrong bead that only one swap mends', () => {
    expect(
      everyTask((task) => {
        if (task.kind !== 'mend') return null;
        const seen = ribbon(task.unit, task.length);
        seen[task.at] = task.wrong;
        const ways: string[] = [];
        for (let at = 0; at < seen.length; at++) {
          // Take the bead off, and see what the others would put there.
          const open = seen.map((bead, n) => (n === at ? null : bead));
          for (const bead of beadsAfter(open, at)) if (bead !== seen[at]) ways.push(`${at}${bead}`);
        }
        const right = `${task.at}${answersOf(task)[0]}`;
        if ([...new Set(ways)].join() !== right) return `mends: ${ways.join()}`;
        if (task.at < task.unit.length) return 'wrong in the first piece';
        return task.length > RIBBON ? 'too long' : null;
      }),
    ).toEqual([]);
  });

  it('have one smallest piece, small enough for the stamp', () => {
    expect(
      everyTask((task) => {
        if (task.kind !== 'piece') return null;
        const seen = ribbon(task.unit, task.shown);
        const right = [];
        for (let size = 1; size <= MAX_PIECE; size++) {
          const weaves = seen.every((bead, n) => bead === seen[n % size]);
          const verdict = judgePiece(task, size);
          if (weaves !== (verdict !== 'wrong')) return `judges ${size} wrongly`;
          if (weaves !== (clashes(task, size).length === 0)) return `clashes of ${size}`;
          if (verdict === 'right') right.push(size);
        }
        if (right.length !== 1) return 'not one answer';
        if (RIBBON % right[0]) return 'does not fill the ribbon';
        return task.shown > 2 * right[0] && task.shown < RIBBON ? null : 'shows too little';
      }),
    ).toEqual([]);
  });

  it('have borders where copying is not mirroring, and one side always shows', () => {
    expect(
      everyTask((task) => {
        if (task.kind !== 'mirror') return null;
        const size = task.half.length;
        const answers = answersOf(task);
        let copies = 0;
        for (const [n, slot] of task.blanks.entries()) {
          const facing = 2 * size - 1 - slot;
          if (task.blanks.includes(facing)) return 'both sides missing';
          const [a, b] = task.swap ?? [];
          const trade = (bead: BeadId) => (bead === a ? b! : bead === b ? a! : bead);
          // The bead that shows across the mirror: on the far side it is traded already.
          const across = facing < size ? task.half[facing] : trade(task.half[slot]);
          if (answers[n] !== trade(across)) return 'not a mirror';
          if (across !== answers[n] && slipOf(task, n, across) !== 'plain') return 'unnamed slip';
          if (slipOf(task, n, task.half[(slot + size) % size]) === 'copy') copies++;
        }
        if (task.swap) {
          // Both beads the mirror swaps are to be seen, and a plain mirror goes wrong.
          if (!task.swap.every((bead) => task.half.includes(bead))) return 'nothing to swap';
          const plain = task.blanks.filter(
            (slot, n) =>
              slipOf(task, n, task.swap![0]) === 'plain' ||
              slipOf(task, n, task.swap![1]) === 'plain',
          );
          return plain.length ? null : 'a plain mirror is right too';
        }
        const wrongCopies = task.blanks.filter(
          (slot, n) => answers[n] !== task.half[slot % size],
        ).length;
        return wrongCopies >= 2 && copies >= 1 ? null : 'a copy is right too';
      }),
    ).toEqual([]);
  });

  it('miss beads on both sides when the level says so', () => {
    const recipe = { kind: 'mirror', half: 3, sides: 'both' } as const;
    for (let seed = 1; seed <= 500; seed++) {
      const task = makeTask(recipe, seeded(seed));
      if (task.kind !== 'mirror') throw new Error('not a border');
      expect(new Set(task.blanks.map((slot) => slot < 3)).size, `seed ${seed}`).toBe(2);
    }
  });

  it('have number ribbons with one rule, within 100, and no other rule on offer', () => {
    expect(
      everyTask((task) => {
        if (task.kind !== 'rule') return null;
        for (let n = task.shown; n < task.terms.length; n++) {
          const ways = numbersAfter(task.terms.slice(0, n));
          const offered = task.options[n - task.shown].filter((choice) => ways.has(choice));
          if (offered.join() !== `${task.terms[n]}`) return `offers ${offered.join()}`;
        }
        return task.terms.every((n) => n >= 1 && n <= 100) ? null : 'out of range';
      }),
    ).toEqual([]);
  });

  it('have staircases with one rule that fit the loom', () => {
    expect(
      everyTask((task) => {
        if (task.kind !== 'build' && task.kind !== 'tall') return null;
        if (task.grow) {
          // The jumps, read off the steps that show, grow by the same each time.
          const seen = Array.from({ length: task.shown }, (_, n) => tilesAt(task, n + 1));
          if (seen.length < 4) return 'too little to read';
          const target = task.kind === 'build' ? task.shown + 1 : task.target;
          const jumps = seen.slice(1).map((tiles, n) => tiles - seen[n]);
          if (jumps[2] - jumps[1] !== jumps[1] - jumps[0]) return 'not growing evenly';
          while (seen.length < target) {
            jumps.push(jumps[jumps.length - 1] + jumps[1] - jumps[0]);
            seen.push(seen[seen.length - 1] + jumps[jumps.length - 1]);
          }
          if (tilesAt(task, target) !== seen[target - 1]) return 'wrong';
          return seen[target - 1] > (task.kind === 'build' ? 15 : 21) ? 'too tall' : null;
        }
        const steps = [0, 1, 2].map((n) => task.start + n * task.step);
        if (task.kind === 'build')
          return task.start + task.shown * task.step > 12 || task.shown !== 3 ? 'too tall' : null;
        let next = steps;
        while (next.length < task.target) {
          // Three steps could also be read as doubling (1, 2, 4), never with an equal jump.
          next = [...next, next[next.length - 1] + task.step];
        }
        if (answersOf(task)[0] !== next[task.target - 1]) return 'wrong';
        return next[task.target - 1] > 21 ? 'too tall' : null;
      }),
    ).toEqual([]);
  });

  it('put the right answer at every place in the basket', () => {
    for (const stage of weaverStages) {
      const places = new Set<number>();
      for (const task of rounds[weaverStages.indexOf(stage)].flat())
        answersOf(task).forEach((answer, n) => places.add(trayOf(task, n).indexOf(answer)));
      if (places.size) expect(places.size, `level ${stage.stage}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('add a whole row to the blanket', () => {
    expect(everyTask((task) => (isRow(clothRow(task)) ? null : clothRow(task)))).toEqual([]);
  });
});

describe('weaver slips', () => {
  const abac: Task = {
    kind: 'piece',
    unit: ['berry', 'leaf', 'berry', 'star'],
    shown: 9,
  };
  it('knows a piece that is too small, too big, and one that repeats twice', () => {
    expect(judgePiece(abac, 2)).toBe('wrong');
    expect(judgePiece(abac, 4)).toBe('right');
    expect(clashes(abac, 2)).toEqual([3, 7]);
    const ab: Task = { kind: 'piece', unit: ['berry', 'leaf'], shown: 5 };
    expect(judgePiece(ab, 4)).toBe('twice');
    expect(judgePiece(ab, 3)).toBe('wrong');
  });
  it('names the classic slips', () => {
    const tall: Task = {
      kind: 'tall',
      start: 1,
      step: 2,
      shown: 3,
      target: 10,
      options: [19, 18, 21, 17],
    };
    expect(slipOf(tall, 0, 18)).toBe('proportion');
    expect(slipOf(tall, 0, 21)).toBe('oneJump');
    const double: Task = {
      kind: 'rule',
      op: 'double',
      by: 0,
      terms: [3, 6, 12, 24, 48, 96],
      shown: 4,
      options: [],
    };
    expect(slipOf(double, 0, 36)).toBe('addAgain');
    expect(slipOf(double, 1, 72)).toBe('addAgain');
    const mirror: Task = {
      kind: 'mirror',
      half: ['berry', 'leaf', 'star'],
      blanks: [3, 4, 5],
      tray: ['berry', 'leaf', 'star'],
    };
    expect(answersOf(mirror)).toEqual(['star', 'leaf', 'berry']);
    expect(slipOf(mirror, 0, 'berry')).toBe('copy');
    const magic: Task = { ...mirror, swap: ['berry', 'star'] };
    expect(answersOf(magic)).toEqual(['berry', 'leaf', 'star']);
    expect(slipOf(magic, 0, 'star')).toBe('plain');
    const turns: Task = {
      kind: 'rule',
      op: 'turns',
      by: 5,
      terms: [3, 8, 6, 11, 9, 14, 12],
      shown: 5,
      options: [],
    };
    expect(slipOf(turns, 0, 7)).toBe('sameJump');
    expect(slipOf(turns, 1, 19)).toBe('sameJump');
  });
});

describe('a weaver round', () => {
  it('has six ribbons and the festival ribbon, none asked twice', () => {
    for (const stage of weaverStages) {
      expect(stage.turns).toHaveLength(ROUND_LENGTH);
      const repeats = rounds[weaverStages.indexOf(stage)].filter(
        (tasks) => new Set(tasks.map(taskKey)).size !== tasks.length,
      );
      expect(repeats.length, `level ${stage.stage}`).toBe(0);
    }
  });

  it('brings a missed kind back once before the festival ribbon, at most twice', () => {
    for (const stage of weaverStages) {
      const random = seeded(stage.stage);
      const tasks = createRound(stage, random);
      let plan: RoundPlan = { tasks, comebackOf: tasks.map(() => null) };
      plan = withComeback(stage, plan, 1, random);
      expect(plan.tasks).toHaveLength(ROUND_LENGTH + 1);
      expect(plan.tasks[6].kind).toBe(tasks[1].kind);
      expect(taskKey(plan.tasks[6])).not.toBe(taskKey(tasks[1]));
      expect(plan.tasks[7]).toBe(tasks[6]);
      expect(plan.comebackOf[6]).toBe(1);
      expect(withComeback(stage, plan, 1, random)).toBe(plan);
      expect(withComeback(stage, plan, 6, random)).toBe(plan);
      plan = withComeback(stage, plan, 2, random);
      expect(plan.tasks).toHaveLength(ROUND_LENGTH + MAX_COMEBACKS);
      expect(withComeback(stage, plan, 3, random)).toBe(plan);
      expect(withComeback(stage, plan, 8, random)).toBe(plan);
    }
  });

  it('gives stars for first tries only, never for speed', () => {
    expect([7, 6, 5, 4, 3, 0].map(roundStars)).toEqual([3, 3, 2, 2, 1, 1]);
    const plain = { firstTry: true, inTime: false, golden: false, finale: false };
    expect(weavePoints(plain)).toBe(20);
    expect(weavePoints({ ...plain, inTime: true })).toBe(35);
    expect(weavePoints({ ...plain, golden: true, finale: true, inTime: true })).toBe(95);
    expect(weavePoints({ ...plain, firstTry: false })).toBe(10);
    expect(windSeconds('off', 'next')).toBe(0);
    expect(windSeconds('fast', 'rule')).toBeLessThan(windSeconds('relaxed', 'rule'));
  });

  it('finds its levels by id', () => {
    expect(weaverStage('weaver-12')?.stage).toBe(12);
    expect(weaverStage('weaver-21')).toBeUndefined();
  });

  it('has twenty levels, each once, with the master weaver last', () => {
    const order = weaverStages.map(({ stage }) => stage);
    expect([...order].sort((a, b) => a - b)).toEqual(Array.from({ length: 20 }, (_, n) => n + 1));
    expect(order[0]).toBe(1);
    expect(order[19]).toBe(12);
  });
});
