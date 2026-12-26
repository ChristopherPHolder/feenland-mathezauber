import { timeTrackRoom } from '@feenland/ui';
import { describe, expect, it } from 'vite-plus/test';
import {
  bakePoints,
  bakeryLevels,
  bakeryStage,
  bakeryStages,
  cookies,
  createRound,
  Fact,
  ovenSeconds,
  product,
  rehearse,
  ROUND_LENGTH,
  roundStars,
  sameFact,
  SHAPE_TRAYS,
  stagePool,
  traySteps,
} from './bakery-levels';
import {
  addGhost,
  answerBite,
  answerFill,
  answerGhost,
  answerPiece,
  answerTotal,
  canCut,
  cut,
  doneCutting,
  fillTo,
  FULL,
  ghostCount,
  ghostFact,
  guideGaps,
  Help,
  orderPieces,
  OrderState,
  pieceChoices,
  recall,
  startOrder,
  trickCard,
  tryAnotherWay,
  turn,
  uncut,
  usedTrick,
  useKnife,
  waySum,
} from './bakery-order';
import { fitTray, lineTo, nearestGap, pieceAt, trayGeometry } from './tray-geometry';

const stage = (n: number) => bakeryStage(`bakery-${n}`)!;
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

function cutAt(n: number, fact: Fact, dir: 'rows' | 'cols', at: number) {
  return cut(stage(n), startOrder(stage(n), fact), dir, at).state;
}

/** Every number in a help's values and list, as the child would read them. */
function numbersIn(help: Help) {
  return [...Object.values(help.values ?? {}), ...(help.list ?? [])];
}

describe('bakery rounds', () => {
  it('has twenty levels in eight topics with stable ids', () => {
    expect(bakeryStages.map((s) => s.stage)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 15, 16, 13, 8, 14, 9, 17, 10, 18, 11, 12, 19, 20,
    ]);
    expect(new Set(bakeryStages.map((s) => s.group)).size).toBe(8);
    expect(new Set(bakeryLevels.map((level) => level.title)).size).toBe(20);
  });

  it('picks six orders and the cake from the pool, without repeats, and only giant trays pass 100', () => {
    for (const level of bakeryStages)
      for (let seed = 1; seed < 40; seed++) {
        const round = createRound(level, [], seeded(seed));
        expect(round).toHaveLength(ROUND_LENGTH);
        const pool = stagePool(level);
        const giant = level.group === 'bakeryGiant';
        for (const fact of round) {
          expect(product(fact)).toBeLessThanOrEqual(giant ? 196 : 100);
          if (giant) expect(Math.max(fact.rows, fact.cols)).toBeGreaterThan(10);
          if (
            !(level.trick === 'ghost' && fact.rows === 4) &&
            !(level.trick === 'twoLess' && fact.rows === 3)
          )
            expect(pool.some((item) => sameFact(item, fact))).toBe(true);
        }
        const unique = round.filter(
          (fact, index) => round.findIndex((other) => sameFact(other, fact)) === index,
        );
        expect(unique.length, `level ${level.stage}`).toBe(ROUND_LENGTH);
        // The cake is the biggest tray of the round.
        expect(product(round[6])).toBe(Math.max(...round.map(product)));
      }
  });

  it('keeps level 1 to friendly rows with two to five rows', () => {
    for (const fact of createRound(stage(1), [], seeded(3))) {
      expect([2, 5, 10]).toContain(fact.cols);
      expect(fact.rows).toBeGreaterThanOrEqual(2);
      expect(fact.rows).toBeLessThanOrEqual(5);
    }
  });

  it('brings missed facts back early in the next round, within the level’s range', () => {
    const missed = [
      { rows: 7, cols: 6 },
      { rows: 3, cols: 4 },
    ];
    const round = createRound(stage(4), missed, seeded(7));
    expect(sameFact(round[1], { rows: 6, cols: 7 })).toBe(true);
    // 3 × 4 is not a ×6 fact, so it waits for a level that has it.
    expect(round.some((fact) => sameFact(fact, { rows: 3, cols: 4 }))).toBe(false);
    const master = createRound(stage(12), [{ rows: 9, cols: 7 }], seeded(2));
    expect(sameFact(master[0], { rows: 9, cols: 7 })).toBe(true);
  });

  it('puts a missed fact back later in the same round when there is room', () => {
    const round = createRound(stage(4), [], seeded(5));
    const again = rehearse(round, 1, round[1]);
    expect(sameFact(again[3], round[1])).toBe(true);
    expect(rehearse(round, 4, round[4])).toEqual(round);
  });

  it('adds a ×4 bonus order on the one-row-less level, and a ×3 one two rows less', () => {
    expect(createRound(stage(8), [], seeded(9))[3].rows).toBe(4);
    expect(createRound(stage(14), [], seeded(9))[3].rows).toBe(3);
  });

  it('turns some of the square trays, so the extra line is sometimes a column', () => {
    const facts = Array.from({ length: 20 }, (_, seed) =>
      createRound(stage(17), [], seeded(seed + 1)),
    ).flat();
    for (const { rows, cols } of facts) expect(Math.abs(rows - cols)).toBe(1);
    expect(facts.some(({ rows, cols }) => rows > cols)).toBe(true);
    expect(facts.some(({ rows, cols }) => rows < cols)).toBe(true);
  });

  it('only asks for numbers of cookies that fit a tray in two shapes', () => {
    for (const fact of SHAPE_TRAYS) {
      const shapes = [];
      for (let rows = 1; rows <= FULL; rows++)
        for (let cols = rows; cols <= FULL; cols++)
          if (rows * cols === product(fact)) shapes.push([rows, cols]);
      expect(shapes.length, `${product(fact)} cookies`).toBeGreaterThanOrEqual(2);
    }
  });

  it('bites a corner out of the tray, never a whole row or column', () => {
    for (let seed = 1; seed < 60; seed++)
      for (const fact of createRound(stage(18), [], seeded(seed))) {
        const bite = fact.bite!;
        expect(bite.rows).toBeGreaterThanOrEqual(2);
        expect(bite.cols).toBeGreaterThanOrEqual(2);
        expect(bite.rows * 2).toBeLessThanOrEqual(fact.rows);
        expect(bite.cols * 2).toBeLessThanOrEqual(fact.cols);
        expect(cookies(fact)).toBe(product(fact) - bite.rows * bite.cols);
      }
  });
});

describe('cutting a tray', () => {
  const sixBySeven = { rows: 6, cols: 7 };

  it('accepts any cut along a gap, rows or columns', () => {
    const order = startOrder(stage(4), sixBySeven);
    expect(canCut(stage(4), order, 'rows', 5)).toBe(true);
    expect(canCut(stage(4), order, 'cols', 5)).toBe(true);
    expect(canCut(stage(4), order, 'rows', 0)).toBe(false);
    expect(canCut(stage(4), order, 'rows', 6)).toBe(false);
    expect(canCut(stage(4), order, 'cols', 7)).toBe(false);
    const byCols = cutAt(4, sixBySeven, 'cols', 5);
    expect(byCols.phase).toBe('pieces');
    expect(orderPieces(byCols).map((p) => [p.rows, p.cols])).toEqual([
      [6, 5],
      [6, 2],
    ]);
  });

  it('spots the level’s trick in either direction once the tray is turned', () => {
    expect(usedTrick(stage(4), cutAt(4, sixBySeven, 'rows', 5))).toBe(true);
    expect(usedTrick(stage(4), cutAt(4, sixBySeven, 'rows', 1))).toBe(true);
    expect(usedTrick(stage(4), cutAt(4, sixBySeven, 'cols', 5))).toBe(false);
    const turned = turn(startOrder(stage(4), sixBySeven));
    expect(usedTrick(stage(4), cut(stage(4), turned, 'cols', 5).state)).toBe(true);
    expect(usedTrick(stage(5), cutAt(5, { rows: 4, cols: 7 }, 'rows', 2))).toBe(true);
    expect(usedTrick(stage(5), cutAt(5, { rows: 4, cols: 7 }, 'rows', 1))).toBe(false);
    expect(usedTrick(stage(9), cutAt(9, { rows: 7, cols: 8 }, 'rows', 5))).toBe(true);
    expect(usedTrick(stage(9), cutAt(9, { rows: 7, cols: 8 }, 'rows', 2))).toBe(true);
    expect(usedTrick(stage(9), cutAt(9, { rows: 7, cols: 8 }, 'rows', 3))).toBe(false);
  });

  it('allows halving and halving again on ×8', () => {
    let order = startOrder(stage(6), { rows: 8, cols: 6 });
    expect(guideGaps(stage(6), order)).toEqual({ dir: 'rows', gaps: [4] });
    let step = cut(stage(6), order, 'rows', 4);
    expect(step.result).toBe('more');
    order = step.state;
    expect(guideGaps(stage(6), order)).toEqual({ dir: 'rows', gaps: [2, 6] });
    expect(canCut(stage(6), order, 'cols', 3)).toBe(false);
    step = cut(stage(6), order, 'rows', 2);
    expect(usedTrick(stage(6), step.state)).toBe(true);
    step = doneCutting(step.state);
    expect(step.state.phase).toBe('pieces');
    expect(orderPieces(step.state).map((p) => p.rows)).toEqual([2, 2, 4]);
  });

  it('names twins together and asks for the total last', () => {
    let order = cutAt(5, { rows: 4, cols: 7 }, 'rows', 2);
    const wrong = answerPiece(order, 0, 15);
    expect(wrong.right).toBe(false);
    expect(wrong.state.slips).toBe(1);
    const right = answerPiece(order, 0, 14);
    expect(right.twins).toBe(1);
    order = right.state;
    expect(order.values).toEqual([14, 14]);
    expect(order.phase).toBe('total');
    expect(answerTotal(order, 28).state.phase).toBe('baked');
  });

  it('lets the tray go back together before a piece is named', () => {
    const order = cutAt(4, sixBySeven, 'cols', 3);
    expect(uncut(order).phase).toBe('cut');
    const named = answerPiece(order, 0, 18).state;
    expect(uncut(named)).toBe(named);
  });

  it('takes the ghost-row way on ×9: the full tray, then the nibble', () => {
    let order = startOrder(stage(8), { rows: 9, cols: 6 });
    order = addGhost(stage(8), order);
    expect(order.phase).toBe('ghost');
    expect(answerGhost(order, 54).right).toBe(false);
    order = answerGhost(order, 60).state;
    expect(order.phase).toBe('total');
    expect(usedTrick(stage(8), order)).toBe(true);
    const full = answerTotal(order, 60);
    expect(full.help?.key).toBe('ghostFull');
    expect(answerTotal(order, 54).right).toBe(true);
    // A normal cut on ×9 is still right.
    const cutNine = cutAt(8, { rows: 9, cols: 6 }, 'rows', 5);
    expect(cutNine.phase).toBe('pieces');
  });

  it('asks for another way and refuses the same cut twice', () => {
    let order = cutAt(9, { rows: 7, cols: 8 }, 'rows', 5);
    order = answerPiece(order, 0, 40).state;
    order = answerPiece(order, 1, 16).state;
    order = answerTotal(order, 56).state;
    order = tryAnotherWay(stage(9), order);
    expect(order.phase).toBe('cut');
    expect(cut(stage(9), order, 'rows', 2).result).toBe('same');
    const turned = turn(order);
    expect(cut(stage(9), turned, 'cols', 5).result).toBe('same');
    const other = cut(stage(9), order, 'cols', 5).state;
    let done = answerPiece(other, 0, 35).state;
    done = answerPiece(done, 1, 21).state;
    expect(done.phase).toBe('baked');
    expect(done.secondWay).toBe(true);
  });
});

describe('filling a tray', () => {
  it('bakes when the rows hold the cookies of the order', () => {
    const level = stage(15);
    let state = startOrder(level, { rows: 6, cols: 4 });
    expect(state).toMatchObject({ phase: 'fill', filled: { rows: 1, cols: 4 } });
    // How many in a row belongs to the order: only the rows change, within the tray.
    state = fillTo(level, state, 5, 9);
    expect(state.filled).toEqual({ rows: 5, cols: 4 });
    expect(fillTo(level, state, 40, 4).filled).toEqual({ rows: 10, cols: 4 });
    expect(fillTo(level, state, -3, 4).filled).toEqual({ rows: 1, cols: 4 });
    const few = answerFill(state);
    expect(few.help).toMatchObject({ key: 'fillFew' });
    const many = answerFill(fillTo(level, few.state, 7, 4));
    expect(many.state.slips).toBe(2);
    const done = answerFill(fillTo(level, many.state, 6, 4));
    expect(done.right).toBe(true);
    expect(done.state.phase).toBe('baked');
    expect(usedTrick(level, done.state)).toBe(false);
    expect(
      usedTrick(
        level,
        answerFill(fillTo(level, startOrder(level, { rows: 6, cols: 4 }), 6, 4)).state,
      ),
    ).toBe(true);
  });

  it('takes any shape for the cookies, then asks for a really different one', () => {
    const level = stage(16);
    let state = fillTo(level, startOrder(level, { rows: 4, cols: 6 }), 3, 8);
    state = answerFill(state).state;
    expect(state.phase).toBe('baked');
    expect(state.fact).toEqual({ rows: 3, cols: 8 });
    state = tryAnotherWay(level, state);
    expect(state).toMatchObject({ phase: 'fill', filled: { rows: 1, cols: 1 } });
    // The same tray, or the same tray turned round, is not another shape, but no slip either.
    for (const [rows, cols] of [
      [3, 8],
      [8, 3],
    ]) {
      const same = answerFill(fillTo(level, state, rows, cols));
      expect(same).toMatchObject({ right: false, same: true });
      expect(same.state.slips).toBe(0);
    }
    const second = answerFill(fillTo(level, state, 6, 4));
    expect(second.right).toBe(true);
    expect(second.state).toMatchObject({ phase: 'baked', secondWay: true });
    expect(tryAnotherWay(level, second.state)).toBe(second.state);
  });
});

describe('more ghosts, squares, bites and giant trays', () => {
  it('makes a friendly ten or five with the ghosts of each level', () => {
    for (const n of [13, 8, 14])
      for (let seed = 1; seed < 40; seed++)
        for (const fact of createRound(stage(n), [], seeded(seed))) {
          const start = startOrder(stage(n), fact);
          expect(ghostCount(stage(n), start, 'rows')).toBeGreaterThan(0);
          const order = addGhost(stage(n), start);
          const full = ghostFact(order)!;
          expect([5, 10]).toContain(order.ghost === 'rows' ? full.rows : full.cols);
          const named = answerGhost(order, product(full)).state;
          const done = answerTotal(named, product(fact));
          expect(done.right).toBe(true);
          expect(usedTrick(stage(n), done.state)).toBe(true);
          expect(waySum(done.state)!.parts.reduce((a, b) => a - b)).toBe(product(fact));
        }
  });

  it('suggests the cut that leaves a square', () => {
    const order = startOrder(stage(17), { rows: 6, cols: 7 });
    expect(guideGaps(stage(17), order)).toEqual({ dir: 'cols', gaps: [6] });
    expect(usedTrick(stage(17), cutAt(17, { rows: 6, cols: 7 }, 'cols', 6))).toBe(true);
    expect(usedTrick(stage(17), cutAt(17, { rows: 6, cols: 7 }, 'cols', 1))).toBe(true);
    expect(usedTrick(stage(17), cutAt(17, { rows: 6, cols: 7 }, 'rows', 5))).toBe(false);
  });

  it('works a bitten tray out in three steps', () => {
    const fact = { rows: 6, cols: 7, bite: { rows: 2, cols: 3 } };
    const start = startOrder(stage(18), fact);
    expect(start.phase).toBe('ghost');
    expect(turn(start)).toBe(start);
    const full = answerGhost(start, 42);
    expect(full.state.phase).toBe('bite');
    expect(answerBite(full.state, 5).help?.key).toBe('addedFactors');
    const bitten = answerBite(full.state, 6).state;
    expect(answerTotal(bitten, 42).help?.key).toBe('biteFull');
    expect(answerTotal(bitten, 36).state.phase).toBe('baked');
  });

  it('cuts a tray of more than ten rows at ten', () => {
    const order = startOrder(stage(19), { rows: 14, cols: 6 });
    expect(guideGaps(stage(19), order)).toEqual({ dir: 'rows', gaps: [10] });
    expect(usedTrick(stage(19), cutAt(19, { rows: 14, cols: 6 }, 'rows', 10))).toBe(true);
    expect(usedTrick(stage(19), cutAt(19, { rows: 14, cols: 6 }, 'rows', 7))).toBe(false);
  });

  it('cuts the biggest trays both ways into four pieces that add up', () => {
    const level = stage(20);
    for (let seed = 1; seed < 20; seed++)
      for (const fact of createRound(level, [], seeded(seed))) {
        let step = cut(level, startOrder(level, fact), 'cols', 10);
        expect(step.result).toBe('more');
        // The second cut goes across the first one, and the pieces wait for it.
        expect(guideGaps(level, step.state)).toEqual({ dir: 'rows', gaps: [10] });
        expect(canCut(level, step.state, 'cols', 5)).toBe(false);
        step = cut(level, step.state, 'rows', 10);
        expect(step.state.phase).toBe('pieces');
        const pieces = orderPieces(step.state);
        expect(pieces).toHaveLength(4);
        expect(pieces.reduce((sum, piece) => sum + piece.rows * piece.cols, 0)).toBe(product(fact));
        expect(usedTrick(level, step.state)).toBe(true);
        let state = step.state;
        pieces.forEach((piece, index) => {
          if (state.values[index] === null)
            state = answerPiece(state, index, piece.rows * piece.cols).state;
        });
        expect(state.phase).toBe('total');
        expect(waySum(state)!.parts).toHaveLength(4);
      }
  });

  it('gives longer jobs more oven time', () => {
    const fact = { rows: 12, cols: 12 };
    expect(ovenSeconds('normal', fact, true, false, traySteps(stage(20)))).toBeGreaterThan(
      ovenSeconds('normal', fact, true, false, traySteps(stage(19))),
    );
    expect(ovenSeconds('off', fact, true, false, traySteps(stage(20)))).toBe(0);
  });
});

describe('help after a mistake', () => {
  const order = cutAt(4, { rows: 6, cols: 7 }, 'rows', 5);
  const named = answerPiece(answerPiece(order, 0, 35).state, 1, 7).state;

  it('spots added factors and a forgotten piece', () => {
    expect(answerTotal(named, 13).help).toMatchObject({ key: 'addedFactors' });
    expect(answerTotal(named, 35).help).toMatchObject({ key: 'onePiece' });
    expect(answerPiece(order, 0, 12).help).toMatchObject({ key: 'addedFactors' });
  });

  it('restates the child’s own pieces first, then shows the picture card', () => {
    const first = answerTotal(named, 40);
    expect(first.help).toMatchObject({ key: 'ownPieces', list: [35, 7] });
    const second = answerTotal(first.state, 41);
    expect(second.help).toMatchObject({ key: 'lookCard', card: true });
  });

  it('never shows the product or an unsolved piece in a hint', () => {
    for (const level of bakeryStages)
      for (const fact of [1, 2, 3, 4, 5].flatMap((seed) => createRound(level, [], seeded(seed)))) {
        // Trays to build and trays with a bite have their own steps; see below.
        if (level.trick === 'fill' || level.trick === 'shape' || fact.bite) continue;
        const total = product(fact);
        let state: OrderState = startOrder(level, fact);
        const helps: Help[] = [];
        if (level.cut) {
          const at = Math.min(fact.rows - 1, 5);
          if (at < 1) continue;
          state = cut(level, state, 'rows', at).state;
          if (level.trick === 'cross') state = cut(level, state, 'cols', 10).state;
          if (state.phase === 'cut') state = doneCutting(state).state;
          const pieces = orderPieces(state);
          pieces.forEach((piece, index) => {
            for (const wrong of [piece.rows + piece.cols, piece.rows * piece.cols + 1, 1]) {
              const help = answerPiece(state, index, wrong).help;
              if (!help) continue;
              helps.push(help);
              for (const n of numbersIn(help)) {
                expect(n).not.toBe(piece.rows * piece.cols);
                expect(n).not.toBe(total);
              }
            }
            if (state.values[index] === null)
              state = answerPiece(state, index, piece.rows * piece.cols).state;
          });
        }
        for (const wrong of [fact.rows + fact.cols, total - 1, total + 3, total + 7]) {
          const answer = answerTotal(state, wrong);
          if (answer.right || !answer.help) continue;
          for (const n of numbersIn(answer.help)) expect(n).not.toBe(total);
          state = answer.state;
          helps.push(answer.help);
          if (answer.help.card) {
            const card = trickCard(level, state);
            expect(card.rows * card.cols).not.toBe(total);
            expect([fact.rows, fact.cols]).not.toEqual([card.rows, card.cols]);
            if (level.trick !== 'square') expect(card.cols).not.toBe(fact.cols);
          }
        }
        expect(helps.length).toBeGreaterThan(0);
      }
  });

  it('never says how many rows to fill, or what the mouse left', () => {
    for (let seed = 1; seed < 30; seed++) {
      for (const n of [15, 16])
        for (const fact of createRound(stage(n), [], seeded(seed))) {
          let state = startOrder(stage(n), fact);
          for (const rows of [1, fact.rows - 1, fact.rows + 1]) {
            state = fillTo(stage(n), state, rows, fact.cols);
            if (product(state.filled!) === product(fact)) continue;
            const answer = answerFill(state);
            expect(answer.right).toBe(false);
            // It may repeat what the child sees: their own rows and the number on the order.
            for (const value of numbersIn(answer.help!))
              expect([state.filled!.rows, state.filled!.cols, product(fact)]).toContain(value);
            state = answer.state;
            if (answer.help!.card) {
              const card = trickCard(stage(n), state);
              expect(card.rows * card.cols).not.toBe(product(fact));
            }
          }
        }
      for (const fact of createRound(stage(18), [], seeded(seed))) {
        const full = answerGhost(startOrder(stage(18), fact), product(fact)).state;
        const bitten = answerBite(full, product(fact.bite!)).state;
        expect(bitten.phase).toBe('total');
        for (const wrong of [product(fact), cookies(fact) - 1, cookies(fact) + 1]) {
          const answer = answerTotal(bitten, wrong);
          expect(answer.right).toBe(false);
          for (const value of numbersIn(answer.help!)) expect(value).not.toBe(cookies(fact));
        }
      }
    }
  });
});

describe('scoring', () => {
  it('pays for the tray, first try, the trick and a perfect bake, doubling cake and golden oven', () => {
    const plain = { firstTry: false, trick: false, perfect: false, golden: false, cake: false };
    expect(bakePoints(plain)).toBe(10);
    expect(bakePoints({ ...plain, firstTry: true, trick: true })).toBe(30);
    expect(bakePoints({ ...plain, firstTry: true, trick: true, perfect: true })).toBe(45);
    expect(bakePoints({ ...plain, firstTry: true, cake: true })).toBe(40);
    expect(bakePoints({ ...plain, firstTry: true, cake: true, golden: true })).toBe(80);
  });

  it('gives three stars for one slip, two for four first tries', () => {
    expect(roundStars(7)).toBe(3);
    expect(roundStars(6)).toBe(3);
    expect(roundStars(4)).toBe(2);
    expect(roundStars(3)).toBe(1);
  });

  it('times bigger trays longer and has no timer when it is off', () => {
    expect(ovenSeconds('off', { rows: 6, cols: 7 }, true)).toBe(0);
    expect(ovenSeconds('normal', { rows: 9, cols: 9 }, true)).toBeGreaterThan(
      ovenSeconds('normal', { rows: 3, cols: 2 }, true),
    );
    expect(ovenSeconds('relaxed', { rows: 6, cols: 7 }, true)).toBeGreaterThan(
      ovenSeconds('fast', { rows: 6, cols: 7 }, true),
    );
  });

  it('pays most for a tray said from memory', () => {
    const plain = { firstTry: true, trick: false, perfect: false, golden: false, cake: false };
    expect(bakePoints({ ...plain, memory: true })).toBe(40);
    expect(bakePoints({ ...plain, memory: true })).toBeGreaterThan(
      bakePoints({ ...plain, trick: true }),
    );
  });

  it('gives a tray meant to come from memory the shortest oven time', () => {
    const fact = { rows: 6, cols: 7 };
    expect(ovenSeconds('fast', fact, true, true)).toBeLessThan(ovenSeconds('fast', fact, false));
    expect(ovenSeconds('off', fact, true, true)).toBe(0);
  });

  it('never gives the answer away by where it sits among the choices', () => {
    // Before, "a row more" and "a row less" were always offered, so the answer was the middle
    // of three close numbers (the second biggest choice for 78 of 100 facts).
    const ranks = [0, 0, 0];
    const problems: string[] = [];
    let middle = 0;
    let secondBiggest = 0;
    let total = 0;
    for (let seed = 1; seed <= 30; seed++)
      for (let rows = 2; rows <= 10; rows++)
        for (let cols = 2; cols <= 10; cols++) {
          const answer = rows * cols;
          const choices = pieceChoices({ rows, cols }, seeded(seed * 1000 + rows * 10 + cols));
          if (new Set(choices).size !== 4 || !choices.includes(answer))
            problems.push(`${rows}×${cols}: ${choices.join(',')}`);
          const sorted = [...choices].sort((a, b) => a - b);
          const near = sorted.filter((value) => value !== rows + cols);
          if (near.length === 3) ranks[near.indexOf(answer)]++;
          if (sorted[2] === answer) secondBiggest++;
          if (sorted.includes(answer - cols) && sorted.includes(answer + cols)) middle++;
          total++;
        }
    expect(problems).toEqual([]);
    const spread = ranks.map((count) => count / ranks.reduce((sum, n) => sum + n, 0));
    expect(Math.min(...spread)).toBeGreaterThan(0.2);
    expect(secondBiggest / total).toBeLessThan(0.45);
    expect(middle / total).toBeLessThan(0.35);
  });

  it('offers four different choices with the answer and the added factors', () => {
    for (let seed = 1; seed < 20; seed++) {
      const choices = pieceChoices({ rows: 5, cols: 7 }, seeded(seed));
      expect(new Set(choices).size).toBe(4);
      expect(choices).toContain(35);
      expect(choices).toContain(12);
    }
  });
});

describe('tray geometry', () => {
  it('leaves a wider gap after every fifth line and slides pieces apart at a cut', () => {
    const geometry = trayGeometry({ rows: 6, cols: 7 });
    expect(geometry.rowGaps).toHaveLength(5);
    expect(geometry.colGaps).toHaveLength(6);
    const step = geometry.rowY[1] - geometry.rowY[0];
    expect(geometry.rowY[5] - geometry.rowY[4]).toBeGreaterThan(step);
    const split = trayGeometry({ rows: 6, cols: 7, dir: 'rows', cuts: [5] });
    expect(split.height).toBeGreaterThan(geometry.height);
    expect(split.pieceRects).toHaveLength(2);
  });

  it('finds the gap and piece under a tap', () => {
    const geometry = trayGeometry({ rows: 6, cols: 7 });
    expect(nearestGap(geometry, 3, geometry.rowGaps[4] + 0.1)).toMatchObject({
      dir: 'rows',
      at: 5,
    });
    expect(nearestGap(geometry, geometry.colGaps[1], 2.2, 'cols')).toMatchObject({ at: 2 });
    const split = trayGeometry({ rows: 6, cols: 7, dir: 'rows', cuts: [5] });
    expect(pieceAt(split, 2, split.rowY[5])).toBe(1);
    expect(pieceAt(split, 2, split.rowY[0])).toBe(0);
  });

  it('fits the tray inside the board and keeps a 10 × 10 tray’s cookies big on a phone', () => {
    const geometry = trayGeometry({ rows: 10, cols: 10 });
    const fit = fitTray(358, 440, geometry);
    expect(fit.x).toBeGreaterThanOrEqual(0);
    expect(fit.x + fit.width).toBeLessThanOrEqual(358);
    expect(fit.y + fit.height).toBeLessThanOrEqual(440);
    expect(fit.scale).toBeGreaterThanOrEqual(24);
  });

  it('keeps the tray below the time track', () => {
    const geometry = trayGeometry({ rows: 10, cols: 10 });
    for (const [width, height] of [
      [358, 440],
      [640, 262],
      [700, 540],
    ] as const) {
      const inset = timeTrackRoom(true, width, height);
      const fit = fitTray(width, height, geometry, inset);
      expect(fit.y).toBeGreaterThan(inset);
      expect(fit.y + fit.height).toBeLessThanOrEqual(height);
    }
    expect(timeTrackRoom(false, 700, 540)).toBe(0);
  });
});

describe('giant trays', () => {
  it('lays four pieces of a tray cut both ways apart', () => {
    const geometry = trayGeometry({ rows: 13, cols: 12, dir: 'rows', cuts: [10], cross: 10 });
    expect(geometry.pieceRects).toHaveLength(4);
    expect(pieceAt(geometry, geometry.colX[11], geometry.rowY[12])).toBe(3);
    expect(pieceAt(geometry, geometry.colX[0], geometry.rowY[0])).toBe(0);
  });

  it('makes room for five ghost rows and finds the row under a finger', () => {
    const plain = trayGeometry({ rows: 5, cols: 8 });
    const full = trayGeometry({ rows: 5, cols: 8, ghost: 'rows', ghosts: 5 });
    expect(full.rowY).toHaveLength(10);
    expect(full.height).toBeGreaterThan(plain.height * 1.7);
    expect(lineTo(full, full.colX[3], full.rowY[6])).toEqual({ rows: 7, cols: 4 });
  });
});

describe('from memory', () => {
  it('starts master baker trays on the pad and hands the knife back after a memory slip', () => {
    const order = startOrder(stage(12), { rows: 7, cols: 8 });
    expect(order).toMatchObject({ phase: 'total', memory: true });
    expect(turn(order)).toBe(order);
    const slip = answerTotal(order, 54);
    expect(slip.right).toBe(false);
    expect(slip.state).toMatchObject({ phase: 'cut', memory: false, slips: 1 });
    expect(slip.help).toEqual({ key: 'memoryMiss' });
    const added = answerTotal(order, 15);
    expect(added.help?.key).toBe('addedFactors');
    expect(answerTotal(order, 56).state.phase).toBe('baked');
    expect(useKnife(order)).toMatchObject({ phase: 'cut', memory: false, slips: 0 });
  });

  it('offers "I know it" on cut levels before the first cut only', () => {
    const fresh = startOrder(stage(4), { rows: 6, cols: 7 });
    expect(recall(stage(4), fresh)).toMatchObject({ phase: 'total', memory: true });
    const cutState = cutAt(4, { rows: 6, cols: 7 }, 'rows', 5);
    expect(recall(stage(4), cutState)).toBe(cutState);
    const read = startOrder(stage(1), { rows: 3, cols: 5 });
    expect(read.memory).toBe(false);
    expect(recall(stage(1), read)).toBe(read);
    // A tray said from memory has no cut to try another way.
    const baked = answerTotal(recall(stage(9), startOrder(stage(9), { rows: 7, cols: 8 })), 56);
    expect(tryAnotherWay(stage(9), baked.state)).toBe(baked.state);
  });
});
