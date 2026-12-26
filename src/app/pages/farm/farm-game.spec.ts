import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import {
  act,
  canLoad,
  dawn,
  forecast,
  FOX,
  goalFor,
  load,
  type Match,
  matchStars,
  MINE,
  nextTask,
  nightsOfBuying,
  openMatch,
  STALL,
  starsFor,
  take,
  think,
} from './farm-game';
import { canBuy, type Farm, fastest, hasRoom, nightsToWait, plus, stuck } from './farm-rules';
import { farmStages, type MatchStage, type OrderStage } from './farm-stages';

const orders = farmStages.filter((one) => one.kind === 'order');
const matches = farmStages.filter((one) => one.kind === 'match');
const SEEDS = 12;

/** All the trucks of a few rounds of a level. */
function tasksOf(stage: OrderStage) {
  return Array.from({ length: SEEDS }, (_, seed) => {
    const random = seeded(seed * 97 + stage.stage);
    let before: Farm | null = null;
    return stage.nights.map((_, n) => {
      const task = nextTask(stage, n, before, random);
      before = fastest(task.farm, stage.stall, task.order)!.today;
      return task;
    });
  }).flat();
}

describe('the trucks', () => {
  it.each(orders)('level $stage: can be filled, and there is something to think about', (stage) => {
    const tasks = tasksOf(stage);
    let waits = 0;
    let buys = 0;
    for (const { farm, order, trucks, best, goal } of tasks) {
      expect(trucks).toHaveLength(stage.pair ? 2 : 1);
      expect(trucks.reduce(plus)).toEqual(order);
      expect(stuck(farm, stage.stall, order)).toBe(false);
      expect(best).toBeGreaterThanOrEqual(2);
      expect(best).toBeLessThanOrEqual(8);
      expect(goal).toBe(goalFor(best));
      if (nightsToWait(farm, order) > goal) waits++;
      if (nightsOfBuying(farm, stage.stall, order) > best) buys++;
    }
    // Only saving up is almost never good enough. (Where the farm grows on, a truck may be easy.)
    if (!stage.grows) expect(waits / tasks.length).toBeGreaterThan(stage.stage === 1 ? 0.3 : 0.9);
    // Neither is it right to buy for ever, except where something new comes first.
    if (!stage.easy && !stage.grows) expect(buys / tasks.length).toBeGreaterThan(0.85);
    // What is new at the stall is worth its price in every single task.
    if (!stage.pays) return;
    const old = stage.stall.filter(({ ware }) => ware !== stage.pays);
    for (const { farm, order, best } of tasks)
      expect(fastest(farm, old, order)?.nights ?? 99).toBeGreaterThan(best);
  });
  it('two trucks need as many nights as both of them together, whoever drives off first', () => {
    const stage = orders.find(({ pair }) => pair)!;
    for (const { farm, trucks, best } of tasksOf(stage)) {
      // Neither of them alone takes as long, or the other would not matter.
      for (const one of trucks)
        expect(fastest(farm, stage.stall, one)!.nights).toBeLessThanOrEqual(best);
      expect(trucks.every((one) => fastest(farm, stage.stall, one)!.nights < best)).toBe(true);
    }
  });
  it('gives stars for trucks within their goal', () => {
    expect(starsFor([true, true, true])).toBe(3);
    expect(starsFor([true, false, true])).toBe(2);
    expect(starsFor([false, false, true])).toBe(1);
    expect([matchStars(3, 1), matchStars(2, 3), matchStars(0, 3)]).toEqual([3, 2, 1]);
  });
  it('looks ahead as far as asked', () => {
    const farm: Farm = { goods: [1, 0, 0], herd: ['hen', 'goose', 'cow'], places: 4 };
    expect(forecast(farm, 3)).toEqual([[4, 1, 0], [7, 2, 0], [10, 3, 0]]); // prettier-ignore
  });
});

/** Somebody who buys in the first days whatever there is, and then saves up as long as there is hope. */
function childsDay(match: Match, days: number): Match {
  let now = match;
  for (let truck = 0; truck < now.trucks.length; truck++)
    if (canLoad(now, MINE, truck)) now = load(now, MINE, truck);
  const hope = now.trucks.some((one) => one && nightsToWait(now.farms[MINE], one) < 9);
  if (now.day > days && hope) return now;
  for (let slot = 0; slot < STALL; slot++) {
    const offer = now.stall[slot];
    if (offer && canBuy(now.farms[MINE], offer)) now = take(now, MINE, slot);
  }
  return now;
}
function play(stage: MatchStage, seed: number, day: (match: Match, random: () => number) => Match) {
  const random = seeded(seed);
  let match = openMatch(stage, random);
  for (let n = 0; n < 60; n++) {
    match = day(match, random);
    if (match.won[MINE] >= stage.need) break;
    for (const deed of think(match, FOX, stage.mind, random)) {
      const next = act(match, FOX, deed);
      expect(next, 'the fox only does what is allowed').not.toBe(match);
      match = next;
    }
    if (match.won[FOX] >= stage.need) break;
    match = dawn(stage, match, random);
  }
  return match;
}

describe('day by day with the fox', () => {
  it('whoever takes an animal leaves a gap until tomorrow', () => {
    const stage = matches[0]!;
    const start = openMatch(stage, seeded(3));
    expect(start.stall).toHaveLength(STALL);
    const rich: Match = { ...start, farms: [{ ...start.farms[0], goods: [9, 9, 9] }, start.farms[1]] }; // prettier-ignore
    const after = take(rich, MINE, 1);
    expect(after.stall[1]).toBe(null);
    expect(after.farms[MINE].herd).toHaveLength(3);
    expect(take(after, MINE, 1)).toBe(after);
    expect(dawn(stage, after, seeded(4)).stall.every(Boolean)).toBe(true);
  });
  it('something else comes to the stall when nobody has taken anything', () => {
    const stage = matches.at(-1)!;
    for (let seed = 0; seed < 30; seed++) {
      const start = openMatch(stage, seeded(seed));
      const wares = (match: Match) => match.stall.map((one) => one!.ware).join();
      expect(wares(dawn(stage, start, seeded(seed + 1)))).not.toBe(wares(start));
    }
  });
  it('a truck that neither of the two can ever fill drives on', () => {
    const stage = matches[1]!;
    const full = { goods: [0, 0, 0], herd: Array(8).fill('hen'), places: 8 } as unknown as Farm;
    const match: Match = { ...openMatch(stage, seeded(5)), farms: [full, full], trucks: [[0, 5, 0], [9, 0, 0]] }; // prettier-ignore
    let day = match;
    for (let n = 0; n < 30 && day.trucks[0]![1]; n++) day = dawn(stage, day, seeded(n));
    expect(day.trucks[0]![1]).toBe(0);
    expect(day.trucks[1]).toEqual([9, 0, 0]);
  });
  it.each(matches)('level $stage: comes to an end, and a child can win or lose it', (stage) => {
    const ROUNDS = 60;
    let won = 0;
    let days = 0;
    for (let seed = 0; seed < ROUNDS; seed++) {
      const end = play(stage, seed * 31 + 7, (match, random) => childsDay(match, 3 + Math.floor(random() * 5))); // prettier-ignore
      expect(Math.max(...end.won)).toBeGreaterThanOrEqual(stage.need);
      if (end.won[MINE] >= stage.need) won++;
      days += end.day;
    }
    expect(won / ROUNDS).toBeGreaterThan(0.25);
    expect(won / ROUNDS).toBeLessThan(0.9);
    expect(days / ROUNDS).toBeLessThan(18);
  });
  it.each(matches)('level $stage: whoever plans ahead wins more often than not', (stage) => {
    const ROUNDS = 16;
    let won = 0;
    for (let seed = 0; seed < ROUNDS; seed++) {
      const end = play(stage, seed * 17 + 5, (match, random) =>
        think(match, MINE, { plans: 1 }, random).reduce((now, deed) => act(now, MINE, deed), match),
      );
      if (end.won[MINE] >= stage.need) won++;
    }
    expect(won / ROUNDS).toBeGreaterThan(0.55);
  });
  it('the yard is never over-full', () => {
    const end = play(matches[2]!, 11, (match) => childsDay(match, 30));
    for (const farm of end.farms) expect(farm.herd.length).toBeLessThanOrEqual(farm.places);
    expect(hasRoom({ goods: [0, 0, 0], herd: ['hen'], places: 1 })).toBe(false);
  });
});
