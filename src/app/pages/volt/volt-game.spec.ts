import { describe, expect, it } from 'vite-plus/test';
import { seeded } from '../../core/random';
import { cablesFor, lampsFor, switchesFor, thingsFor } from './volt-answers';
import { lit } from './volt-circuit';
import { circuitNow, connect, flip, helpFor, inspect, isClean, looseFeet, mark, power, put, startPlay, starsFor, tapFoot, taskSeconds, undo, VOLT_PACES, type VoltPlay } from './volt-game'; // prettier-ignore
import { PLANS } from './volt-plans';
import { darkBy, openHouse, type VoltTask, voltStages } from './volt-stages';
import { leads } from './volt-things';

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
      return inspect(start, { on: 'cable', n: task.at }).play;
  }
}

describe('the houses', () => {
  it.each(voltStages.map(({ stage }) => stage))('level %i: every house can be lit', (stage) => {
    for (let seed = 1; seed <= 40; seed++) {
      const { tasks } = voltStages[stage - 1]!;
      const all = openHouse({ tasks }, seeded(seed));
      expect(all).toHaveLength(tasks.length);
      for (const task of all) {
        const play = solve(startPlay(task));
        expect(play.solved, JSON.stringify(task)).toBe(true);
        expect(isClean(play)).toBe(true);
        // Nothing is right before anything was done, but for a house where nothing will shine.
        if (task.kind === 'wire' || task.kind === 'press')
          expect(power(startPlay(task)).play.solved).toBe(false);
      }
    }
  });

  it('marks places that the lamps can tell apart', () => {
    for (let seed = 1; seed <= 60; seed++)
      for (const task of openHouse(voltStages[11]!, seeded(seed))) {
        if (task.kind !== 'where') throw new Error('where');
        const dark = task.marks.map((n) => darkBy(PLANS[task.plan], n).join());
        expect(new Set(dark).size).toBe(task.marks.length);
        expect(task.marks.length).toBeGreaterThanOrEqual(3);
        expect(dark).not.toContain('');
      }
  });

  it('never lays the same things into the gap twice in a row', () => {
    const [one, two] = openHouse(voltStages[1]!, seeded(3));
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
    expect(play.struck.some((one) => typeof one === 'string' && leads(one))).toBe(false);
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
