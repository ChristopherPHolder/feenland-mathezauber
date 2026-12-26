import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { endOf, movesOf, openLake, play, type Side, wind } from './lake-board';
import { type Mind, MINDS, type Rival, RIVALS, think } from './lake-mind';
import { lakeBoard, type LakeStage, lakeStages } from './lake-stages';

/**
 * A rough model of a child at the lake: she mostly sees her own row, sees the other one half of
 * the time, and does not yet think about the number she leaves behind.
 */
const CHILD: Mind = { win: 0.85, guard: 0.45, plan: 0.6, ahead: 0.05 };
const SHARP: Mind = { win: 1, guard: 0.85, plan: 0.95, ahead: 0.5 };

function lake(stage: LakeStage, index: number, child: Mind, rival: Rival, random: () => number) {
  let now = openLake(lakeBoard(stage, index), stage.plans[index], (index % 2) as Side, random);
  let turns = 0;
  for (;;) {
    now = wind(now) ?? now;
    if (!movesOf(now).length) return { winner: null, turns };
    turns++;
    now = play(now, think(now, now.turn === 0 ? child : MINDS[rival], random));
    const end = endOf(now);
    if (end) return { winner: end.winner, turns };
  }
}
export function match(stage: LakeStage, child: Mind, rival: Rival, seed: number) {
  const random = seeded(seed);
  const wins = [0, 0];
  let turns = 0;
  let lakes = 0;
  let draws = 0;
  while (lakes < stage.plans.length && Math.max(...wins) < stage.plans.length / 2) {
    const result = lake(stage, lakes, child, rival, random);
    lakes++;
    turns += result.turns;
    if (result.winner === null) draws++;
    else wins[result.winner]++;
  }
  return { won: wins[0] > wins[1], lost: wins[1] > wins[0], turns, lakes, draws };
}
function odds(stage: LakeStage, child: Mind, rival: Rival, games = 200) {
  const sum = { won: 0, lost: 0, turns: 0, lakes: 0, draws: 0 };
  for (let seed = 0; seed < games; seed++) {
    const one = match(stage, child, rival, seed * 7 + 1);
    sum.won += one.won ? 1 : 0;
    sum.lost += one.lost ? 1 : 0;
    sum.turns += one.turns;
    sum.lakes += one.lakes;
    sum.draws += one.draws;
  }
  return {
    won: sum.won / games,
    lost: sum.lost / games,
    turns: sum.turns / games,
    lakes: sum.lakes / games,
    draws: sum.draws / sum.lakes,
  };
}

describe('Lantern Lake balance', () => {
  const table = lakeStages.map((stage) =>
    RIVALS.map((rival) => odds(stage, CHILD, rival, process.env['BALANCE'] ? 400 : 120)),
  );
  if (process.env['BALANCE'])
    table.forEach((row, n) =>
      console.log(
        lakeStages[n].stage,
        row
          .map(
            (o) =>
              `${(o.won * 100).toFixed(0)}/${(o.lost * 100).toFixed(0)} t${o.turns.toFixed(0)} l${o.lakes.toFixed(1)} d${(o.draws * 100).toFixed(0)}`,
          )
          .join(' | '),
        '| sharp v owl',
        (odds(lakeStages[n], SHARP, 'owl').won * 100).toFixed(0),
      ),
    );

  it('is won more often against the frog than the otter, and least against the owl', () => {
    for (const [frog, otter, owl] of table) {
      expect(frog.won).toBeGreaterThan(otter.won);
      expect(otter.won).toBeGreaterThan(owl.won);
    }
  });
});
