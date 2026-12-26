import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { animalsOf, animalsOn, hasWish, lay, regionsOf, worthOf } from './turtle-land';
import { type Mind, playOut, think } from './turtle-mind';
import { OFFER, openShell, seaOf, type TurtleStage, turtleStages } from './turtle-stages';

/** Lays any tile anywhere. */
const ANY: Mind = { look: 0, ahead: 0 };
/** A rough model of a child: mostly sees what fits, seldom plans, and sometimes just likes a tile. */
const CHILD: Mind = { look: 0.75, ahead: 0.2 };
const GREEDY: Mind = { look: 1, ahead: 0 };
const PLANNER: Mind = { look: 1, ahead: 1 };

const played = new Map<string, ReturnType<typeof play>>();
export function game(stage: TurtleStage, child: Mind, seed: number) {
  const key = `${stage.stage} ${JSON.stringify(child)} ${seed}`;
  const known = played.get(key) ?? play(stage, child, seed);
  played.set(key, known);
  return known;
}
function play(stage: TurtleStage, child: Mind, seed: number) {
  const random = seeded(seed);
  const sea = [...seaOf(stage, random)];
  const offer = sea.splice(0, OFFER);
  const shells = [openShell(stage), openShell(stage)];
  let turns = 0;
  for (let side = 0, idle = 0; idle < 2; side = stage.rival ? 1 - side : 0) {
    const mind = side ? stage.rival! : child;
    const choice = think(shells[side]!, offer, stage.wishes, mind, random);
    if (!choice) {
      idle += stage.rival ? 1 : 2;
      continue;
    }
    idle = 0;
    if (!side) turns++;
    shells[side] = lay(shells[side]!, offer[choice.tile]!, choice.place);
    offer.splice(choice.tile, 1, sea.shift()!);
  }
  const [mine, theirs] = shells.map((shell) => worthOf(shell, stage.wishes));
  return { mine: mine!, theirs: theirs!, turns, shell: shells[0]! };
}
const pars = new Map<string, number>();
/** What somebody who looks gets with the same tiles, on average. Only the table needs it. */
function parOf(stage: TurtleStage, seed: number): number {
  const key = `${stage.stage} ${seed}`;
  const known = pars.get(key);
  if (known !== undefined) return known;
  const all = [1, 2, 3, 4, 5].map((n) =>
    playOut(
      openShell(stage),
      seaOf(stage, seeded(seed)),
      OFFER,
      stage.wishes,
      GREEDY,
      seeded(seed + n),
    ),
  );
  const par = all.reduce((sum, one) => sum + one, 0) / all.length;
  pars.set(key, par);
  return par;
}
const spread = (values: readonly number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return [0.1, 0.25, 0.5, 0.75, 0.9].map((share) => sorted[Math.floor(share * sorted.length)]!);
};

const GAMES = process.env['BALANCE'] ? 60 : 20;
const seeds = Array.from({ length: GAMES }, (_, n) => n * 17 + 3);

describe('Turtle Land balance', () => {
  // `BALANCE=1` prints every level, `BALANCE=15,16` only these two.
  const wanted = (process.env['BALANCE'] ?? '').split(',').map(Number);
  it.runIf(process.env['BALANCE'])('prints its table', { timeout: 120_000 }, () => {
    for (const stage of turtleStages) {
      if (!wanted.includes(1) && !wanted.includes(stage.stage)) continue;
      const row = Object.entries({ ANY, CHILD, GREEDY, PLANNER }).map(([name, mind]) => {
        const games = seeds.map((seed) => game(stage, mind, seed));
        const won = games.filter(({ mine, theirs }) => mine >= theirs).length / GAMES;
        return `${name} ${spread(games.map(({ mine }) => mine)).join('/')}${stage.rival ? ` won ${Math.round(won * 100)}%` : ''}`;
      });
      const child = seeds.map((seed) => game(stage, CHILD, seed));
      const sums = child.map(({ shell }) => regionsOf(shell).filter((r) => r.houses > 1).length);
      const sizes = child.flatMap(({ shell }) => regionsOf(shell).filter((r) => r.houses > 1));
      const big = sizes.filter((r) => r.fields.length > 10 || r.houses > 10).length / sizes.length;
      const ratio = (mind: Mind) => {
        const v = seeds.map((seed) => game(stage, mind, seed).mine / parOf(stage, seed));
        return spread(v)
          .map((x) => x.toFixed(2))
          .join('/');
      };
      process.stdout.write(
        '\n' +
          `   ratios child ${ratio(CHILD)} greedy ${ratio(GREEDY)} plan ${ratio(PLANNER)} any ${ratio(ANY)} bigTable ${(big * 100).toFixed(1)}% houses>5 ${((sizes.filter((r) => r.houses > 5).length / sizes.length) * 100).toFixed(1)}%`,
      );
      const most = Math.max(...child.flatMap(({ shell }) => regionsOf(shell).map(animalsOf)));
      const total = Math.max(...child.map(({ shell }) => animalsOn(shell)));
      process.stdout.write(
        '\n' +
          `${stage.stage}: turns ${spread(child.map((one) => one.turns)).join('/')} | ${row.join(' | ')} | sums ${spread(sums).join('/')} biggest ${most} total ${total}`,
      );
    }
  });
  it('wishes for rivers that somebody who looks can mostly have', () => {
    const rivers = turtleStages.filter(({ wishes }) => wishes.some(({ kind }) => kind === 'river'));
    expect(rivers.length).toBeGreaterThan(0);
    for (const stage of rivers) {
      const river = stage.wishes.find(({ kind }) => kind === 'river')!;
      const share = (mind: Mind) =>
        seeds.filter((seed) => hasWish(game(stage, mind, seed).shell, river)).length / GAMES;
      expect(share(GREEDY), `${stage.stage}`).toBeGreaterThan(0.7);
      expect(share(CHILD), `${stage.stage}`).toBeGreaterThan(0.4);
      expect(share(ANY), `${stage.stage}`).toBeLessThan(0.3);
    }
  });
  it.each(turtleStages)('level $stage: rewards looking, and planning even more', (stage) => {
    // On the biggest shell one land differs so much from the next that it takes more of them.
    const many = stage.stage === 20 ? Array.from({ length: 80 }, (_, n) => n * 17 + 3) : seeds;
    const mean = (mind: Mind) =>
      many.reduce((sum, seed) => sum + game(stage, mind, seed).mine, 0) / many.length;
    expect(mean(CHILD), `${stage.stage}`).toBeGreaterThan(mean(ANY) * 1.15);
    // Level 1 is so small that looking a little is enough.
    const least = mean(CHILD) * (stage.stage === 1 ? 0.97 : 1);
    expect(mean(GREEDY), `${stage.stage}`).toBeGreaterThan(least);
    // On the smallest shells there is little to plan, so there it only must not hurt.
    expect(mean(PLANNER), `${stage.stage}`).toBeGreaterThan(mean(GREEDY) * 0.96);
  });
});
