import {
  answer,
  createRace as createRaceFrom,
  CRUISE,
  finalSparkles,
  finishMarginMs,
  friends,
  gapTo,
  inFinalStretch,
  isMastered,
  isPhotoFinish,
  MAX_SPEED,
  Pace,
  PHOTO_BONUS,
  PHOTO_FINISH_MS,
  playerPlace,
  racer,
  RacerId,
  raceStars,
  standings,
  STUMBLE_MS,
  tick,
} from './race';
import { HeatNumber, RaceLevel, raceTracks, stageFor } from './race-questions';
const fixed = () => 0.5;
const stage = (level: RaceLevel, heat: HeatNumber) =>
  stageFor(
    raceTracks.find((entry) => entry.stage === level)!,
    heat,
  );
/** A track's warm-up heat unless a heat is named: heat 2 is a chase, 3 a shadow run, 6 the final. */
const createRace = (pace: Pace, level: RaceLevel, bestMs?: number, heat: HeatNumber = 1) =>
  createRaceFrom(pace, stage(level, heat), bestMs, { random: fixed });
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** The friends by speed, keenest first. */
const keenest = (race: ReturnType<typeof createRace>): RacerId[] =>
  [...friends].sort((a, b) => racer(race, b).speed - racer(race, a).speed);
function run(state: ReturnType<typeof createRace>, ms: number) {
  for (let elapsed = 0; elapsed < ms; elapsed += 100) state = tick(state, 100, fixed);
  return state;
}
describe('unicorn race engine', () => {
  it('starts everyone at the line, already trotting', () => {
    const race = createRace('normal', 1);
    expect(race.racers.map((racer) => racer.position)).toEqual([0, 0, 0, 0]);
    expect(racer(race, 'player').speed).toBe(CRUISE);
    expect(new Set(friends.map((id) => racer(race, id).speed)).size).toBe(3);
    expect(playerPlace(race)).toBe(1);
  });
  it('keeps every racer moving on its own, even without an answer', () => {
    const race = run(createRace('normal', 1), 3000);
    for (const current of race.racers) expect(current.position).toBeGreaterThan(2);
    // The rivals run at different speeds, so they spread out instead of moving as one block.
    const positions = race.racers.map((racer) => racer.position);
    expect(new Set(positions.map((position) => position.toFixed(1))).size).toBe(4);
    const [first, , last] = keenest(race);
    expect(racer(race, first).position).toBeGreaterThan(racer(race, last).position);
  });
  it('speeds the unicorn up with each right answer and sprints her forward', () => {
    let race = createRace('normal', 1);
    const idle = run(race, 1000);
    race = run(answer(race, true), 1000);
    const afterOne = racer(race, 'player');
    expect(afterOne.position).toBeGreaterThan(racer(idle, 'player').position + 2);
    race = run(answer(race, true), 1000);
    const afterTwo = racer(race, 'player');
    expect(afterTwo.target).toBeGreaterThan(afterOne.target);
    expect(afterTwo.speed).toBeGreaterThan(afterOne.speed);
    expect(race.correct).toBe(2);
    expect(race.sparkles).toBe(20);
  });
  it('caps the gallop so a long streak stays a race', () => {
    let race = createRace('normal', 1);
    for (let n = 0; n < 12; n++) race = answer(race, true);
    expect(racer(race, 'player').target).toBe(MAX_SPEED);
  });
  it('makes a wrong answer a stumble that slows her down and holds the pace for a moment', () => {
    let race = createRace('normal', 1);
    for (let n = 0; n < 4; n++) race = answer(race, true);
    race = run(race, 2000);
    const before = racer(race, 'player');
    race = answer(race, false);
    expect(race.stumbleMs).toBe(STUMBLE_MS);
    expect(race.streak).toBe(0);
    expect(race.mistakes).toBe(1);
    const stumbled = racer(race, 'player');
    expect(stumbled.target).toBeCloseTo(before.target * 0.55);
    expect(stumbled.speed).toBeLessThan(before.speed / 2);
    // She still creeps forward while stumbling, but far slower than before.
    const crept = racer(tick(race, 100, fixed), 'player');
    expect(crept.position).toBeGreaterThan(before.position);
    expect(crept.position - before.position).toBeLessThan((before.speed * 0.1) / 2);
    expect(crept.speed).toBe(stumbled.speed);
  });
  it('stumbles again on a second slip at the same sum without cutting the gallop twice', () => {
    let race = createRace('normal', 1);
    for (let n = 0; n < 6; n++) race = answer(race, true);
    race = run(race, 2000);
    const before = racer(race, 'player').target;
    race = answer(race, false);
    expect(race.slipped).toBe(true);
    expect(racer(race, 'player').target).toBeCloseTo(before * 0.55);
    race = answer(run(race, 1500), false);
    expect(race.stumbleMs).toBe(STUMBLE_MS);
    expect(race.mistakes).toBe(2);
    // Two wrong taps on one sum are one sum missed, and it is not right on the first try later.
    expect(race.tally).toEqual({ correct: 6, mistakes: 1 });
    expect(racer(race, 'player').target).toBeCloseTo(before * 0.55);
    // The next sum starts fresh: a slip there cuts the gallop again.
    race = answer(race, true);
    expect(race.slipped).toBe(false);
    expect(race.tally).toEqual({ correct: 6, mistakes: 1 });
    // The missed sum comes back later in the race: it was counted already.
    expect(answer(race, true, true).tally).toEqual(race.tally);
    expect(answer(race, false, true).tally).toEqual(race.tally);
    const target = racer(race, 'player').target;
    expect(racer(answer(race, false), 'player').target).toBeCloseTo(target * 0.55);
  });
  it('turns three in a row into a rainbow dash worth more sparkles', () => {
    let race = createRace('relaxed', 1);
    race = answer(race, true);
    race = answer(race, true);
    expect(race.sparkles).toBe(20);
    const beforeRainbow = racer(race, 'player');
    race = answer(race, true);
    expect(race.streak).toBe(3);
    expect(race.sparkles).toBe(40);
    expect(racer(race, 'player').dash - beforeRainbow.dash).toBeGreaterThan(2.5);
  });
  it('eases back toward a trot when no answer comes for a while', () => {
    let race = createRace('normal', 1);
    for (let n = 0; n < 5; n++) race = answer(race, true);
    const galloping = racer(run(race, 3000), 'player').target;
    const idle = racer(run(race, 15000), 'player').target;
    expect(idle).toBeLessThan(galloping);
    expect(idle).toBeGreaterThanOrEqual(CRUISE);
  });
  it('finishes when the unicorn crosses the line and ranks her by who got there first', () => {
    let race = createRace('relaxed', 1);
    for (let n = 0; n < 40 && !race.done; n++) race = run(answer(race, true), 1500);
    expect(race.done).toBe(true);
    expect(racer(race, 'player').position).toBe(race.length);
    expect(playerPlace(race)).toBe(1);
    expect(finalSparkles(race)).toBe(race.sparkles + 50);
    const later = tick(race, 100, fixed);
    expect(later).toBe(race);
  });
  it('lets a slow racer get overtaken and finish behind the rivals', () => {
    let race = createRace('fast', 1);
    race = run(race, 90000);
    expect(race.done).toBe(false);
    expect(playerPlace(race)).toBe(4);
    for (let n = 0; n < 60 && !race.done; n++) race = run(answer(race, true), 400);
    expect(race.done).toBe(true);
    expect(playerPlace(race)).toBe(4);
  });
  it('lists the standings leader first', () => {
    let race = createRace('fast', 1);
    race = run(race, 20000);
    const order = standings(race);
    expect(order.map((entry) => entry.place)).toEqual([1, 2, 3, 4]);
    expect(order[0].id).toBe(keenest(race)[0]);
    expect(order[3].id).toBe('player');
  });
  it('makes a longer race last about a minute of steady answering', () => {
    let race = createRace('normal', 1, undefined, 4);
    // One right answer every four seconds, the pace of a child who knows the facts.
    while (!race.done && race.elapsedMs < 300000) race = run(answer(race, true), 4000);
    expect(race.done).toBe(true);
    expect(race.elapsedMs).toBeGreaterThan(30000);
    expect(race.elapsedMs).toBeLessThan(90000);
    expect(race.correct).toBeGreaterThanOrEqual(9);
  });
  it('awards stars by place and requires a win for the castle cup', () => {
    const finish = (level: RaceLevel, holdMs: number) => {
      let race = createRace('normal', level);
      race = run(race, holdMs);
      for (let n = 0; n < 200 && !race.done; n++) race = run(answer(race, true), 300);
      return race;
    };
    const win = finish(1, 0);
    expect(playerPlace(win)).toBe(1);
    expect(raceStars(win)).toBe(3);
    expect(isMastered(win)).toBe(true);
    const late = finish(1, 120000);
    expect(playerPlace(late)).toBe(4);
    expect(raceStars(late)).toBe(1);
    expect(isMastered(late)).toBe(false);
    const finalLate = (() => {
      let race = createRace('normal', 1, undefined, 6);
      race = run(race, 120000);
      for (let n = 0; n < 200 && !race.done; n++) race = run(answer(race, true), 300);
      return race;
    })();
    expect(isMastered(finalLate)).toBe(false);
    let final = createRace('normal', 1, undefined, 6);
    for (let n = 0; n < 200 && !final.done; n++) final = run(answer(final, true), 300);
    expect(playerPlace(final)).toBe(1);
    expect(isMastered(final)).toBe(true);
  });
  it('calls the final stretch in the last fifth of the track', () => {
    let race = createRace('relaxed', 1);
    expect(inFinalStretch(race)).toBe(false);
    for (let n = 0; n < 200 && !inFinalStretch(race); n++) race = run(answer(race, true), 300);
    expect(inFinalStretch(race)).toBe(true);
    expect(race.done).toBe(false);
    expect(racer(race, 'player').position).toBeGreaterThanOrEqual(race.length * 0.8);
  });
  it('runs six heats per track that grow longer and quicker toward the final', () => {
    const lengths = [1, 2, 3, 4, 5, 6].map((heat) => stage(1, heat as HeatNumber).length);
    for (let i = 1; i < lengths.length; i++) expect(lengths[i]).toBeGreaterThan(lengths[i - 1]);
    const warmUp = racer(createRace('normal', 1, undefined, 1), 'cloud').speed;
    const final = racer(createRace('normal', 1, undefined, 6), 'cloud').speed;
    expect(final).toBeGreaterThan(warmUp);
    expect(stage(1, 6).final).toBe(true);
    expect(stage(1, 1).sky).toBe('day');
    expect(stage(1, 6).sky).toBe('night');
  });
  it('lines Lumi up against Storm with a head start in a chase and rewards catching him', () => {
    let race = createRace('normal', 2, undefined, 2);
    expect(race.mode).toBe('chase');
    expect(race.racers.map((racer) => racer.id)).toEqual(['player', 'storm']);
    expect(racer(race, 'storm').position).toBe(Math.round(race.length * 0.15));
    expect(gapTo(race, 'storm')).toBe(Math.round(race.length * 0.15));
    // The night chase gives Storm a longer head start.
    expect(racer(createRace('normal', 2, undefined, 5), 'storm').position).toBe(
      Math.round(stage(2, 5).length * 0.2),
    );
    expect(playerPlace(race)).toBe(2);
    for (let n = 0; n < 200 && !race.done; n++) race = run(answer(race, true), 300);
    expect(playerPlace(race)).toBe(1);
    expect(raceStars(race)).toBe(3);
    expect(isMastered(race)).toBe(true);
    let slow = createRace('fast', 2, undefined, 2);
    slow = run(slow, 120000);
    for (let n = 0; n < 200 && !slow.done; n++) slow = run(answer(slow, true), 300);
    expect(playerPlace(slow)).toBe(2);
    expect(raceStars(slow)).toBe(1);
    expect(isMastered(slow)).toBe(false);
  });
  it('runs the shadow at the par time, or the best time once there is a faster one', () => {
    const par = createRace('normal', 5, undefined, 3);
    expect(par.mode).toBe('shadow');
    expect(par.shadowMs).toBe(Math.round(par.length * 0.37) * 1000);
    const shadow = racer(run(par, par.shadowMs!), 'shadow');
    expect(shadow.position).toBeCloseTo(par.length, 3);
    expect(shadow.finishedAt).toBe(par.shadowMs);
    // The shadow runs steadily and ignores the rubber band: it is a recording.
    const fast = createRace('fast', 5, undefined, 3);
    expect(racer(run(fast, fast.shadowMs! / 2), 'shadow').position).toBeCloseTo(par.length / 2, 0);
    const best = createRace('normal', 5, 60000, 3);
    expect(best.shadowMs).toBe(60000);
    const slower = createRace('normal', 5, 120000, 3);
    expect(slower.shadowMs).toBe(par.shadowMs);
    let race = createRace('normal', 5, 60000, 3);
    for (let n = 0; n < 200 && !race.done; n++) race = run(answer(race, true), 300);
    expect(playerPlace(race)).toBe(1);
    expect(raceStars(race)).toBe(3);
    const sprint = (bestMs: number) => {
      let state = createRace('normal', 5, bestMs, 3);
      for (let n = 0; n < 200 && !state.done; n++) state = run(answer(state, true), 300);
      return state;
    };
    const time = sprint(60000).elapsedMs;
    const close = sprint(time * 0.9);
    expect(playerPlace(close)).toBe(2);
    expect(raceStars(close)).toBe(2);
    expect(isMastered(close)).toBe(false);
    const far = sprint(time * 0.5);
    expect(playerPlace(far)).toBe(2);
    expect(raceStars(far)).toBe(1);
  });
  it('gives the shadow a par that suits the pace, but never changes a best time', () => {
    const par = createRace('normal', 13, undefined, 3).shadowMs!;
    expect(createRace('relaxed', 13, undefined, 3).shadowMs).toBe(Math.round(par * 1.3));
    expect(createRace('fast', 13, undefined, 3).shadowMs).toBe(Math.round(par * 0.7));
    expect(createRace('relaxed', 13, 50000, 3).shadowMs).toBe(50000);
    expect(createRace('fast', 13, 30000, 3).shadowMs).toBe(30000);
  });
  it('draws who is keen, steady and dreamy for every race, at the speeds a fixed pace always had', () => {
    const first: Partial<Record<RacerId, number>> = {};
    const orders = new Set<string>();
    for (let seed = 0; seed < 300; seed++) {
      const race = createRaceFrom('normal', stage(1, 4), undefined, { random: seeded(seed) });
      const order = keenest(race);
      first[order[0]] = (first[order[0]] ?? 0) + 1;
      orders.add(order.join());
      // Whoever is keenest runs at exactly the pace's speed; the others keep the old spread.
      const speeds = order.map((id) => racer(race, id).speed);
      expect(speeds[0]).toBeCloseTo(3.3 * 1.05, 10);
      expect(speeds[1] / speeds[0]).toBeCloseTo(0.88, 10);
      expect(speeds[2] / speeds[0]).toBeCloseTo(0.76, 10);
    }
    expect(orders.size).toBe(6);
    for (const id of friends) {
      expect(first[id]).toBeGreaterThan(70);
      expect(first[id]).toBeLessThan(130);
    }
    // The same random gives the same race, so a test or a replay can pin it.
    const again = () => createRaceFrom('fast', stage(3, 1), undefined, { random: seeded(42) });
    expect(again()).toEqual(again());
  });
  it('gives every rival its own rhythm, drawn afresh for each race', () => {
    const one = createRaceFrom('normal', stage(1, 1), undefined, { random: seeded(1) });
    const two = createRaceFrom('normal', stage(1, 1), undefined, { random: seeded(2) });
    for (const id of friends) {
      expect(racer(one, id).phase).toBeGreaterThanOrEqual(0);
      expect(racer(one, id).phase).toBeLessThan(Math.PI * 2);
      expect(racer(one, id).phase).not.toBe(racer(two, id).phase);
    }
    expect(racer(one, 'player').phase).toBeUndefined();
  });
  it('keeps the fixed paces as they were: speeds by pace and cup, and the old catch-up steps', () => {
    expect(racer(createRace('relaxed', 1), keenest(createRace('relaxed', 1))[0]).speed).toBeCloseTo(
      2.0 * 0.85,
    );
    const castle = createRace('fast', 11, undefined, 4);
    expect(racer(castle, keenest(castle)[0]).speed).toBeCloseTo(4.9 * 0.765 * 1.05 * 0.93);
    expect(racer(createRace('normal', 2, undefined, 2), 'storm').speed).toBeCloseTo(3.3 * 0.86);
    // A friend more than 40 units behind pushes by 15%, one more than 40 ahead eases by 15%.
    const race = createRace('normal', 1, undefined, 4);
    const lead = keenest(race)[0];
    const moved = (gap: number) => {
      const placed = {
        ...race,
        racers: race.racers.map((current) =>
          current.id === 'player'
            ? { ...current, position: 100 - gap }
            : { ...current, position: 100 },
        ),
      };
      return racer(tick(placed, 100, fixed), lead).position - 100;
    };
    expect(moved(-41) / moved(0)).toBeCloseTo(1.15, 5);
    expect(moved(41) / moved(0)).toBeCloseTo(0.85, 5);
    expect(moved(39)).toBe(moved(0));
    expect(moved(-39)).toBe(moved(0));
  });
  it('sets the Auto rivals from the planned time, with the three friends close together', () => {
    const race = createRaceFrom('auto', stage(1, 4), undefined, { rivalMs: 50_000, random: fixed });
    const [first, second, third] = keenest(race).map((id) => racer(race, id).speed);
    expect(first).toBeCloseTo(race.length / 50);
    expect(second / first).toBeCloseTo(0.95);
    expect(third / first).toBeCloseTo(0.9);
    // Each friend has a slightly better or worse day, but the keenest is always on the plan.
    for (let seed = 0; seed < 100; seed++) {
      const drawn = createRaceFrom('auto', stage(1, 4), undefined, {
        rivalMs: 50_000,
        random: seeded(seed),
      });
      const speeds = keenest(drawn).map((id) => racer(drawn, id).speed);
      expect(speeds[0]).toBeCloseTo(drawn.length / 50, 10);
      expect(speeds[2] / speeds[0]).toBeGreaterThan(0.82);
    }
    // Storm is given the same time from his head start to the gate.
    const chase = createRaceFrom('auto', stage(1, 2), undefined, {
      rivalMs: 40_000,
      random: fixed,
    });
    expect(racer(chase, 'storm').speed).toBeCloseTo((chase.length - chase.headStart) / 40);
    expect(chase.headStart).toBe(Math.round(chase.length * 0.15));
    // The shadow runs the planned time, or her best once that is quicker.
    const shadow = (bestMs?: number) =>
      createRaceFrom('auto', stage(1, 3), bestMs, { rivalMs: 61_234, random: fixed }).shadowMs;
    expect(shadow()).toBe(61_234);
    expect(shadow(50_000)).toBe(50_000);
    expect(shadow(70_000)).toBe(61_234);
    // Without a plan, Auto runs for a child exactly on par.
    const unplanned = createRaceFrom('auto', stage(1, 4), undefined, { random: fixed });
    expect(racer(unplanned, keenest(unplanned)[0]).speed).toBeCloseTo(
      unplanned.length / (stage(1, 4).parMs / 1000),
    );
  });
  it('keeps an Auto race close: rivals ahead ease off, rivals behind push, gently and bounded', () => {
    const race = createRaceFrom('auto', stage(1, 4), undefined, { rivalMs: 60_000, random: fixed });
    const lead = keenest(race)[0];
    const moved = (gap: number) => {
      const placed = {
        ...race,
        racers: race.racers.map((current) =>
          current.id === 'player'
            ? { ...current, position: 100 - gap }
            : { ...current, position: 100 },
        ),
      };
      return racer(tick(placed, 100, fixed), lead).position - 100;
    };
    const level = moved(0);
    expect(moved(5)).toBeLessThan(level);
    expect(moved(10)).toBeLessThan(moved(5));
    expect(moved(-5)).toBeGreaterThan(level);
    expect(moved(-10)).toBeGreaterThan(moved(-5));
    // However far apart they are, a rival never eases or pushes by more than about a fifth.
    expect(moved(200) / level).toBeCloseTo(0.78, 5);
    expect(moved(-200) / level).toBeCloseTo(1.18, 5);
  });
  it('never lets the catch-up cancel an answer: answering faster always finishes further ahead', () => {
    const finish = (everyMs: number) => {
      let race = createRaceFrom('auto', stage(7, 4), undefined, { rivalMs: 60_000, random: fixed });
      while (!race.done && race.elapsedMs < 300_000) race = run(answer(race, true), everyMs);
      return { ms: race.elapsedMs, margin: finishMarginMs(race) };
    };
    const speeds = [5000, 4000, 3200, 2500, 2000, 1500].map(finish);
    for (let index = 1; index < speeds.length; index++) {
      expect(speeds[index].ms).toBeLessThan(speeds[index - 1].ms);
      expect(speeds[index].margin).toBeGreaterThan(speeds[index - 1].margin);
    }
  });
  it('measures a chase against the head start Storm has left, so he is not eased at the gun', () => {
    const chase = createRaceFrom('auto', stage(1, 2), undefined, {
      rivalMs: 40_000,
      random: fixed,
    });
    const storm = racer(chase, 'storm');
    const step = racer(tick(chase, 100, fixed), 'storm').position - storm.position;
    // On the starting line he is exactly his head start ahead: that is the plan, not a lead.
    expect(step).toBeCloseTo(storm.speed * 0.1 * (1 - 0.018 * (0 - 1.5 * 0.1)), 2);
  });
  it('knows how far apart the finish was, and calls a win by a nose a photo finish', () => {
    const finish = (rivalMs: number) => {
      let race = createRaceFrom('auto', stage(1, 1), undefined, { rivalMs, random: fixed });
      while (!race.done && race.elapsedMs < 300_000) race = run(answer(race, true), 2000);
      return race;
    };
    const easy = finish(120_000);
    expect(playerPlace(easy)).toBe(1);
    expect(finishMarginMs(easy)).toBeGreaterThan(PHOTO_FINISH_MS);
    expect(isPhotoFinish(easy)).toBe(false);
    expect(finalSparkles(easy)).toBe(easy.sparkles + 50);
    const lost = finish(15_000);
    expect(playerPlace(lost)).toBeGreaterThan(1);
    expect(finishMarginMs(lost)).toBeLessThan(0);
    expect(isPhotoFinish(lost)).toBe(false);
    // Somewhere between the two the rivals are right on her heels.
    const close = Array.from({ length: 120 }, (_, index) => finish(15_000 + index * 500)).find(
      (race) => playerPlace(race) === 1 && finishMarginMs(race) < PHOTO_FINISH_MS,
    );
    expect(close).toBeDefined();
    expect(isPhotoFinish(close!)).toBe(true);
    expect(finalSparkles(close!)).toBe(close!.sparkles + 50 + PHOTO_BONUS);
    // A beaten shadow is measured on its own time, and a race still running has no finish.
    let shadow = createRaceFrom('auto', stage(1, 3), undefined, {
      rivalMs: 200_000,
      random: fixed,
    });
    expect(finishMarginMs(shadow)).toBe(0);
    expect(isPhotoFinish(shadow)).toBe(false);
    while (!shadow.done) shadow = run(answer(shadow, true), 2000);
    expect(finishMarginMs(shadow)).toBe(200_000 - shadow.elapsedMs);
  });
  it('remembers the longest wait for an answer', () => {
    let race = createRace('normal', 1);
    race = run(race, 3000);
    race = run(answer(race, true), 17_000);
    race = run(answer(race, true), 2000);
    expect(race.longestWaitMs).toBe(17_000);
    expect(race.sinceAnswerMs).toBe(2000);
  });
});
