import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { cablesFor, lampsFor, switchesFor, thingsFor } from './volt-answers';
import { flow, lit, positions } from './volt-circuit';
import { choose, circuitNow, connect, flip, helpFor, inspect, isClean, looseFeet, mark, power, put, startPlay, starsFor, tapFoot, taskSeconds, undo, unscrew, VOLT_PACES, type VoltPlay } from './volt-game'; // prettier-ignore
import { lampsOf, type Plan, type PlanId, PLANS, switchesOf } from './volt-plans';
import {
  circuitOf,
  darkBy,
  isWell,
  openHouse,
  type VoltTask,
  voltStage,
  voltStages,
} from './volt-stages';
import { leads, type ThingId } from './volt-things';

const wire = (goal: 'lit' | 'bright' | 'switch' | 'own' | 'both' | 'either', rooms: 1 | 2, spots: readonly ('left' | 'right')[] = []): VoltTask => ({ kind: 'wire', goal, rooms, spots, given: [] }); // prettier-ignore
const cables = (task: VoltTask, ...pairs: readonly string[]): VoltPlay =>
  pairs.reduce((play, pair) => {
    const [a, b] = pair.split(' ') as [string, string];
    return tapFoot(tapFoot(play, a), b);
  }, startPlay(task));

/** Does a task the right way. */
function solve(start: VoltPlay): VoltPlay {
  const { task } = start;
  switch (task.kind) {
    case 'wire':
      return power(cablesFor(task).reduce((play, { a, b }) => connect(play, a, b), start)).play;
    case 'guess':
      return power(lampsFor(task).reduce(mark, start)).play;
    case 'press':
      return power(switchesFor(task).reduce(flip, start)).play;
    case 'gap':
      return thingsFor(start).reduce((play, one) => put(play, one).play, start);
    case 'fault':
      return inspect(start, task.fault).play;
    case 'where':
    case 'spare':
      return inspect(start, { on: 'cable', n: task.at }).play;
    case 'hidden':
      return choose(start, task.plan).play;
  }
}

describe('the houses', () => {
  it('has twenty levels, and all the old ones are still there', () => {
    const ids = voltStages.map(({ stage }) => stage);
    expect(ids).toHaveLength(20);
    expect([...ids].sort((one, other) => one - other)).toEqual(ids.map((_, n) => n + 1));
    // The old ones stay in their order.
    expect(ids.filter((n) => n < 15)).toEqual(Array.from({ length: 14 }, (_, n) => n + 1));
  });

  it.each(voltStages.map(({ stage }) => stage))('level %i: every house can be lit', (stage) => {
    for (let seed = 1; seed <= 40; seed++) {
      const { tasks } = voltStage(`volt-${stage}`)!;
      const all = openHouse({ tasks }, seeded(seed));
      expect(all).toHaveLength(tasks.length);
      for (const task of all) {
        const play = solve(startPlay(task));
        expect(play.solved, JSON.stringify(task)).toBe(true);
        expect(isClean(play)).toBe(true);
        // Nothing is right before anything was done, but for a house where nothing will shine.
        if (task.kind === 'wire' || task.kind === 'press' || task.kind === 'spare')
          expect(power(startPlay(task)).play.solved).toBe(false);
      }
    }
  });

  it('marks places that the lamps can tell apart', () => {
    for (let seed = 1; seed <= 60; seed++)
      for (const task of openHouse(voltStage('volt-12')!, seeded(seed))) {
        if (task.kind !== 'where') throw new Error('where');
        const dark = task.marks.map((n) => darkBy(PLANS[task.plan], n).join());
        expect(new Set(dark).size).toBe(task.marks.length);
        expect(task.marks.length).toBeGreaterThanOrEqual(3);
        expect(dark).not.toContain('');
      }
  });

  it('has one cable too many, and only that one can be meant', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const all = openHouse(voltStage('volt-15')!, seeded(seed));
      for (const task of all) {
        if (task.kind !== 'spare') throw new Error('spare');
        const play = startPlay(task);
        const now = circuitNow(play);
        expect(flow(now).short).toBe(task.does === 'hot');
        expect(isWell(now)).toBe(false);
        const well = task.cables.filter((_, n) => isWell({ ...now, cables: task.cables.filter((__, m) => m !== n) })); // prettier-ignore
        expect(well).toEqual([task.cables[task.at]]);
        for (const n of task.cables.keys()) {
          const { result } = inspect(play, { on: 'cable', n });
          expect(result === 'solved').toBe(n === task.at);
        }
      }
      expect(new Set(all.map((one) => JSON.stringify(one))).size).toBe(all.length);
    }
  });

  it('hides only cables that can be told apart by trying', () => {
    /** Everything a child can see: every way of the switches, with any of the bulbs in or out. */
    const seen = (id: PlanId) => {
      const plan: Plan = PLANS[id];
      return JSON.stringify(
        positions(switchesOf(plan)).flatMap((closed) =>
          positions(lampsOf(plan)).map((out) => flow(circuitOf(plan, closed, { out })).glow),
        ),
      );
    };
    for (const { tasks } of voltStages)
      for (const task of tasks) {
        if (task.kind !== 'hidden') continue;
        expect(new Set(task.plans.map(seen)).size).toBe(task.plans.length);
        const [first] = task.plans.map((id): Plan => PLANS[id]);
        for (const id of task.plans) {
          const plan: Plan = PLANS[id];
          expect([plan.rooms, plan.spots]).toEqual([first!.rooms, first!.spots]);
        }
      }
    // One look is not enough for all of them: these look the same until a bulb is out.
    const glow = (plan: Plan) => flow(circuitOf(plan)).glow;
    expect(glow(PLANS.FLOORS_4)).toEqual(glow(PLANS.SIDES_4));
    expect(glow(PLANS.SIDE_2_OWN)).toEqual(glow(PLANS.SIDE_2_MAIN));
  });

  it('asks for the bright lamps only where there is a clear difference', () => {
    for (let seed = 1; seed <= 60; seed++)
      for (const task of openHouse(voltStage('volt-17')!, seeded(seed))) {
        if (task.kind !== 'guess') throw new Error('guess');
        const { glow } = flow(circuitNow(startPlay(task)));
        for (const one of Object.values(glow)) expect(one === 1 || one <= 0.5).toBe(true);
      }
  });

  it('never lays the same things into the gap twice in a row', () => {
    const [one, two] = openHouse(voltStage('volt-2')!, seeded(3));
    if (one!.kind !== 'gap' || two!.kind !== 'gap') throw new Error('gap');
    const { things } = one!;
    expect(two!.things.filter((thing) => things.includes(thing))).toEqual([]);
  });
});

describe('the rules of The Dark Doll’s House', () => {
  it('lays a cable from foot to foot, and takes it away again', () => {
    let play = tapFoot(startPlay(wire('lit', 1)), 'b-');
    expect(play.picked).toBe('b-');
    play = tapFoot(play, 'l1a');
    expect(play).toMatchObject({ picked: null, cables: [{ a: 'b-', b: 'l1a' }] });
    expect(looseFeet(play)).toEqual(['b+', 'l1b']);
    // The same foot twice is a change of mind; the same two feet take the cable away.
    expect(tapFoot(tapFoot(play, 'b+'), 'b+')).toMatchObject({ picked: null, cables: play.cables });
    expect(connect(play, 'l1a', 'b-').cables).toEqual([]);
    expect(undo(play).cables).toEqual([]);
  });

  it('leaves alone what was there from the start', () => {
    const task: VoltTask = { kind: 'wire', goal: 'lit', rooms: 1, spots: [], given: [{ a: 'b-', b: 'l1a' }] }; // prettier-ignore
    const play = startPlay(task);
    expect(undo(play).cables).toEqual(task.kind === 'wire' && task.given);
    expect(connect(play, 'b-', 'l1a').cables).toHaveLength(1);
  });

  it('says what really happens', () => {
    expect(power(cables(wire('lit', 1), 'b- l1a')).result).toBe('open');
    expect(power(cables(wire('lit', 1), 'b- l1a', 'b+ l1a')).result).toBe('short');
    expect(power(cables(wire('lit', 2), 'b- l1a', 'b+ l1b')).result).toBe('some');
    const row = ['b- l1a', 'l1b l2a', 'b+ l2b'];
    expect(power(cables(wire('lit', 2), ...row)).result).toBe('solved');
    expect(power(cables(wire('bright', 2), ...row)).result).toBe('weak');
    // The lamp does not care about the switch.
    const past = cables(wire('switch', 1, ['left']), 'b- l1a', 'b+ l1b');
    expect(power(past)).toMatchObject({ result: 'stays', shows: [[1], []] });
    const both = cables(wire('either', 1, ['left', 'right']), 'b- s1b', 's1a l1a', 'b+ s2a', 's2b l1b'); // prettier-ignore
    expect(power(both).result).toBe('dies');
    expect(power(both).play).toMatchObject({ misses: 1, solved: false });
  });

  it('finds every thing that leads', () => {
    let play = startPlay({ kind: 'gap', want: 'leads', things: ['key', 'wool', 'coin', 'cork'] });
    let out = put(play, 'wool');
    expect(out).toMatchObject({ result: 'blocks', play: { misses: 1, struck: ['wool'] } });
    expect(lit(circuitNow(out.play))).toEqual([]);
    out = put(out.play, 'key');
    expect(out.result).toBe('found');
    expect(lit(circuitNow(out.play))).toEqual([1]);
    expect(put(out.play, 'key').result).toBe('none');
    ({ play } = put(out.play, 'coin'));
    expect(play.solved).toBe(true);
    const stops = startPlay({ kind: 'gap', want: 'stops', things: ['key', 'wool'] });
    expect(put(stops, 'key').result).toBe('passes');
    expect(put(stops, 'wool').result).toBe('solved');
  });

  it('wakes nobody who wants to sleep', () => {
    const start = startPlay({ kind: 'press', plan: 'SIDE_2_CROSSED', wish: [2] });
    expect(power(start).result).toBe('dark');
    expect(power(flip(start, 2)).result).toBe('wakes');
    expect(power(flip(start, 1)).result).toBe('solved');
    expect(flip(flip(start, 1), 1).closed).toEqual([]);
  });

  it('turns a fan the way the current comes in', () => {
    const fan = (turn: 1 | -1): VoltTask => ({ kind: 'wire', goal: 'fan', rooms: 1, spots: [], given: [], fans: [turn] }); // prettier-ignore
    const right = ['b- l1a', 'b+ l1b'];
    const left = ['b+ l1a', 'b- l1b'];
    expect(power(cables(fan(1), ...right)).result).toBe('solved');
    expect(power(cables(fan(1), ...left))).toMatchObject({ result: 'turns', play: { misses: 1 } });
    expect(power(cables(fan(-1), ...left)).result).toBe('solved');
    expect(power(cables(fan(-1), 'b+ l1a')).result).toBe('open');
  });

  it('takes a switch with two ways either way round', () => {
    const one: VoltTask = { kind: 'wire', goal: 'choose', rooms: 2, spots: ['left'], ways: [1], given: [] }; // prettier-ignore
    const start = ['b- s1c', 'b+ l1b', 'b+ l2a'];
    expect(power(cables(one, ...start, 's1a l1a', 's1b l2b')).result).toBe('solved');
    expect(power(cables(one, ...start, 's1b l1a', 's1a l2b')).result).toBe('solved');
    expect(power(cables(one, ...start, 's1a l1a')).result).toBe('ways');
    expect(power(cables(one, ...start)).result).toBe('open');
    expect(power(cables(one, 'b- s1c', 'b+ s1b', 's1a l1a', 'b+ l1b')).result).toBe('short');
    const stairs: VoltTask = { kind: 'wire', goal: 'stairs', rooms: 1, spots: ['left', 'room'], ways: [1, 2], given: [] }; // prettier-ignore
    const both = ['b- s1c', 's2c l1a', 'b+ l1b'];
    expect(power(cables(stairs, ...both, 's1a s2a', 's1b s2b')).result).toBe('solved');
    expect(power(cables(stairs, ...both, 's1a s2b', 's1b s2a')).result).toBe('solved');
    expect(power(cables(stairs, ...both, 's1a s2a'))).toMatchObject({ result: 'ways', shows: [[], [1], [1, 2]] }); // prettier-ignore
  });

  it('knows a night light and a main switch', () => {
    const night: VoltTask = { kind: 'wire', goal: 'night', rooms: 2, spots: ['right'], given: [] };
    const start = ['b- s1a', 's1b l2b', 'b+ l2a'];
    expect(power(cables(night, ...start, 'b- l1a', 'b+ l1b')).result).toBe('solved');
    // Both behind the switch: then the first one goes out as well.
    expect(power(cables(night, ...start, 's1b l1a', 'b+ l1b')).result).toBe('dies');
    expect(power(cables(night, ...start, 'b- l1a', 'b+ l1b', 'b- l2b')).result).toBe('stays');
    const main: VoltTask = { kind: 'wire', goal: 'main', rooms: 2, spots: ['left', 'right'], given: [] }; // prettier-ignore
    const own = ['b- s1b', 's1a l1a', 'b+ l1b', 'b+ l2a', 'b- s2a', 's2b l2b'];
    expect(power(cables(main, ...own)).result).toBe('stays');
  });

  it('gives back a cable that was needed', () => {
    const task: VoltTask = { kind: 'spare', does: 'hot', rooms: 1, spots: [], cables: [{ a: 'b-', b: 'l1a' }, { a: 'b+', b: 'l1b' }, { a: 'b+', b: 'b-' }], at: 2 }; // prettier-ignore
    const start = startPlay(task);
    const wrong = inspect(start, { on: 'cable', n: 0 });
    expect(wrong).toMatchObject({ result: 'still', play: { away: 0, misses: 1 } });
    const { play } = inspect(start, { on: 'cable', n: 2 });
    expect(lit(circuitNow(play))).toEqual([1]);
  });

  it('lets try out what is inside the wall, as often as one likes', () => {
    const start = startPlay({ kind: 'hidden', plan: 'SIDE_2_OWN', cards: ['SIDE_2_OWN', 'SIDE_2_MAIN', 'SIDE_2_CROSSED'] }); // prettier-ignore
    expect(lit(circuitNow(start))).toEqual([1, 2]);
    expect(lit(circuitNow(flip(start, 1)))).toEqual([2]);
    expect(lit(circuitNow(unscrew(start, 2)))).toEqual([1]);
    expect(unscrew(unscrew(start, 2), 2)).toEqual(start);
    expect(isClean(flip(flip(start, 1), 1))).toBe(true);
    const wrong = choose(start, 'SIDE_2_MAIN');
    expect(wrong).toMatchObject({ result: 'unlike', play: { misses: 1, struck: ['SIDE_2_MAIN'] } });
    expect(choose(wrong.play, 'SIDE_2_MAIN').result).toBe('none');
    expect(choose(wrong.play, 'SIDE_2_OWN').result).toBe('solved');
    let helped = start;
    for (let n = 0; n < 4; n++) helped = helpFor(helped);
    expect(helped.struck).toHaveLength(1);
    expect(helped.struck).not.toContain('SIDE_2_OWN');
  });

  it('looks for what is broken', () => {
    const start = startPlay({ kind: 'fault', plan: 'ROW_2', fault: { on: 'lamp', n: 2 } });
    expect(lit(circuitNow(start))).toEqual([]);
    expect(inspect(start, { on: 'cable', n: 0 }).result).toBe('fine');
    const { play } = inspect(start, { on: 'lamp', n: 2 });
    expect(lit(circuitNow(play))).toEqual([1, 2]);
    const where = startPlay({ kind: 'where', plan: 'SIDE_4', marks: [1, 3, 7], at: 7 });
    const wrong = inspect(where, { on: 'cable', n: 3 });
    expect(wrong).toMatchObject({ result: 'elsewhere', play: { struck: [3] } });
    expect(inspect(wrong.play, { on: 'cable', n: 3 }).result).toBe('none');
    expect(inspect(wrong.play, { on: 'cable', n: 7 }).result).toBe('solved');
  });

  it('helps, but leaves something to think about', () => {
    let play = startPlay({ kind: 'gap', want: 'leads', things: ['key', 'wool', 'cork', 'paper'] });
    for (let n = 0; n < 5; n++) play = helpFor(play);
    expect(play.struck).toHaveLength(2);
    expect(play.struck.some((one) => leads(one as ThingId))).toBe(false);
    let where = startPlay({ kind: 'where', plan: 'SIDE_4', marks: [1, 3, 7], at: 7 });
    for (let n = 0; n < 5; n++) where = helpFor(where);
    expect(where.struck).toHaveLength(1);
    expect(where.struck).not.toContain(7);
    expect(helpFor(startPlay(wire('lit', 1)))).toMatchObject({ helped: true, cables: [] });
  });

  it('has a candle for every house, and none without a clock', () => {
    for (const { tasks } of voltStages)
      for (const task of openHouse({ tasks }, seeded(5)))
        for (const { id, share } of VOLT_PACES) {
          const seconds = taskSeconds(id, task);
          if (share) expect(seconds).toBeGreaterThanOrEqual(10);
          else expect(seconds).toBe(0);
        }
    expect([starsFor([true, true, true, false]), starsFor([true, false]), starsFor([false])]).toEqual([3, 2, 1]); // prettier-ignore
  });
});
