import { describe, expect, it } from 'vite-plus/test';
import type { DragonElement } from '../../core/dragons/dragons';
import { answer, charge, Duel, DuelPace, Sprite, SPRITES, startDuel } from './duel';
import type { Random } from '../../core/facts/quick-sums';

/**
 * A rough model of a seven-year-old in a duel, to tune energy and paces: how often the first
 * try is right at each step of the sums, and how long thinking takes. `docs/curriculum.md`
 * quotes its numbers; run with BALANCE=1 to print the table.
 */
interface Child {
  /** First-try success at tiers 0, 1 and 2 on the first sprite; later sprites are a bit harder. */
  readonly firstTry: readonly [number, number, number];
  /** Seconds to think at tier 0 on the first sprite. */
  readonly think: number;
}
const TYPICAL: Child = { firstTry: [0.9, 0.8, 0.68], think: 4 };
const STRONG: Child = { firstTry: [0.97, 0.92, 0.85], think: 2.6 };
/** The attack flies and the next sum appears. */
const BETWEEN = 1.1;

/** How far along the book a sprite waits, from 1 to 8: the later ones are a little harder. */
const depth = (sprite: Sprite) => 1 + (SPRITES.indexOf(sprite) * 7) / (SPRITES.length - 1);

const seeded =
  (seed: number): Random =>
  () =>
    ((seed = (seed * 48271) % 2147483647) % 100000) / 100000;

function simulate(
  sprite: Sprite,
  element: DragonElement,
  pace: DuelPace,
  child: Child,
  random: Random,
  rematch = false,
) {
  let duel: Duel = startDuel(sprite, element, random, rematch);
  let seconds = 0;
  let asked = 0;
  let top = 0;
  const think = (seconds_: number) => {
    for (let left = seconds_; left > 0 && duel.phase === 'fighting'; left -= 0.1)
      duel = charge(duel, Math.min(0.1, left), pace);
    seconds += seconds_;
  };
  while (duel.phase === 'fighting' && seconds < 1500) {
    asked++;
    const tier = duel.question.tier;
    if (tier === 2) top++;
    const time = (child.think + tier * 1.6 + depth(sprite) * 0.3) * (0.55 + random() * 0.9);
    const right = random() < child.firstTry[tier] - (depth(sprite) - 1) * 0.015;
    think(time);
    if (duel.phase !== 'fighting') break;
    if (!right) {
      const wrongs = duel.question.choices.filter((value) => value !== duel.question.answer);
      for (let slip = 0; slip < (random() < 0.3 ? 2 : 1) && duel.phase === 'fighting'; slip++) {
        duel = answer(duel, wrongs[slip], time, pace, random);
        think(2.5);
      }
      if (duel.phase !== 'fighting') break;
    }
    duel = answer(duel, duel.question.answer, time, pace, random);
    seconds += BETWEEN;
  }
  return { seconds, asked, won: duel.phase === 'won', top: top / asked };
}

function average(sprite: Sprite, pace: DuelPace, child: Child, weak = false, rematch = false) {
  const element: DragonElement = weak ? sprite.weakTo : sprite.weakTo === 'leaf' ? 'fire' : 'leaf';
  const random = seeded(sprite.stage * 97 + (weak ? 7 : 0));
  const runs = Array.from({ length: 300 }, () =>
    simulate(sprite, element, pace, child, random, rematch),
  );
  const mean = (pick: (run: (typeof runs)[number]) => number) =>
    runs.reduce((sum, run) => sum + pick(run), 0) / runs.length;
  return {
    minutes: mean((run) => run.seconds) / 60,
    asked: mean((run) => run.asked),
    won: mean((run) => (run.won ? 1 : 0)),
    top: mean((run) => run.top),
  };
}

describe('duel balance', () => {
  const table = SPRITES.map((sprite) => ({
    sprite: sprite.id,
    boss: !!sprite.boss,
    typical: average(sprite, 'off', TYPICAL),
    weak: average(sprite, 'off', TYPICAL, true),
    relaxed: average(sprite, 'relaxed', TYPICAL),
    strong: average(sprite, 'normal', STRONG),
    rematchRelaxed: average(sprite, 'relaxed', TYPICAL, false, true),
    rematchStrong: average(sprite, 'normal', STRONG, false, true),
    rematchFast: average(sprite, 'fast', STRONG, false, true),
  }));
  if (process.env['BALANCE'])
    console.table(
      table.map((row) => ({
        sprite: row.sprite,
        'typical min': row.typical.minutes.toFixed(1),
        sums: row.typical.asked.toFixed(0),
        'weak-spot min': row.weak.minutes.toFixed(1),
        'relaxed won': row.relaxed.won.toFixed(2),
        'strong min': row.strong.minutes.toFixed(1),
        'strong top step': row.strong.top.toFixed(2),
        'rematch relaxed won': row.rematchRelaxed.won.toFixed(2),
        'rematch min': row.rematchRelaxed.minutes.toFixed(1),
        'rematch strong won': row.rematchStrong.won.toFixed(2),
        'rematch fast won': row.rematchFast.won.toFixed(2),
      })),
    );

  it('lasts two to three minutes for a typical child, the boss three to four', () => {
    for (const row of table) {
      const [low, high] = row.boss ? [3, 4.3] : [1.9, 3.2];
      expect(row.typical.minutes, row.sprite).toBeGreaterThan(low);
      expect(row.typical.minutes, row.sprite).toBeLessThan(high);
    }
  });

  it('is usually won on Relaxed, but not always', () => {
    for (const row of table) {
      expect(row.relaxed.won, row.sprite).toBeGreaterThan(0.6);
    }
  });

  it('takes a strong child to the hardest sums for much of the duel', () => {
    for (const row of table) expect(row.strong.top, row.sprite).toBeGreaterThan(0.35);
  });

  it('makes a rematch a real fight a strong child still usually wins at Normal', () => {
    for (const row of table) {
      const boss = row.boss;
      expect(row.rematchStrong.won, row.sprite).toBeGreaterThan(boss ? 0.4 : 0.7);
      expect(row.rematchStrong.won, row.sprite).toBeLessThan(boss ? 0.7 : 0.93);
      // Fast is the top challenge, never hopeless away from the boss.
      if (!boss) expect(row.rematchFast.won, row.sprite).toBeGreaterThan(0.15);
      expect(row.rematchRelaxed.won, row.sprite).toBeGreaterThan(boss ? 0.4 : 0.6);
      expect(row.rematchRelaxed.minutes, row.sprite).toBeLessThan(boss ? 4.6 : 3.5);
    }
  });
});
