import { type Cable, lit, positions } from './volt-circuit';
import { goodOnes, type VoltPlay } from './volt-game';
import { type Plan, PLANS, switchesOf } from './volt-plans';
import { circuitOf, shining, type VoltTask } from './volt-stages';

/** One good way to do each task: for the films and the tests, never for a child who asks for help. */
const cable = (pair: string): Cable => {
  const [a, b] = pair.split(' ') as [string, string];
  return { a, b };
};
const WAYS: Readonly<Record<string, readonly string[]>> = {
  lit1: ['b- l1a', 'b+ l1b'],
  lit2: ['b- l1a', 'l1b l2a', 'b+ l2b'],
  switch1: ['b- s1b', 's1a l1a', 'b+ l1b'],
  switch2: ['b- s1b', 's1a l1a', 'l1b l2a', 'b+ l2b'],
  both1: ['b- s1b', 's1a l1a', 'b+ s2a', 's2b l1b'],
  either1: ['b- s1b', 's1a l1a', 'b- s2a', 's2b l1a', 'b+ l1b'],
  bright2: ['b- l1a', 'b+ l1b', 'b+ l2a', 'b- l2b'],
  own2: ['b- s1b', 's1a l1a', 'b+ l1b', 'b+ l2a', 'b- s2a', 's2b l2b'],
};
/** The cables that are still missing. */
export function cablesFor(task: Extract<VoltTask, { kind: 'wire' }>): readonly Cable[] {
  const there = task.given.map(({ a, b }) => `${a} ${b}`);
  return WAYS[`${task.goal}${task.rooms}`]!.filter((one) => !there.includes(one)).map(cable);
}
/** The lamps to mark, the switches to close, the things to lay into the gap. */
export const lampsFor = (task: Extract<VoltTask, { kind: 'guess' }>) => shining(task);
export function switchesFor(task: Extract<VoltTask, { kind: 'press' }>): readonly number[] {
  const plan: Plan = PLANS[task.plan];
  return positions(switchesOf(plan)).find(
    (closed) => lit(circuitOf(plan, closed)).join() === task.wish.join(),
  )!;
}
export const thingsFor = (play: VoltPlay) =>
  goodOnes(play).filter((one) => !play.tried.includes(one));
