import type { CreatureId } from './dive-creatures';
import type { DiveFrame, Mark } from './dive-frame';
import { nearestTo, type Rope, type Task, type Work } from './dive-tasks';

type Write = (n: number) => string;

/** The marks of a rope. One without marks still says where it begins and ends. */
export function marksOf(rope: Rope, write: Write, middle = false): readonly Mark[] {
  const { from, to, tick, named } = rope;
  const marks: Mark[] = [];
  if (!tick) {
    marks.push({ at: from, size: 2, text: write(from) });
    if (middle) marks.push({ at: (from + to) / 2, size: 2, text: write((from + to) / 2) });
    marks.push({ at: to, size: 2, text: write(to) });
    return marks;
  }
  const parts = Math.round((to - from) / tick);
  // More than ten parts: every other mark is a small one.
  const whole = parts > 10 ? 2 : 1;
  for (let n = 0; n <= parts; n++) {
    const at = from + n * tick;
    const says = (at - from) % named === 0;
    marks.push({
      at,
      size: says ? 2 : n % whole === 0 ? 1 : 0,
      text: says ? write(at) : null,
    });
  }
  return marks;
}

/** Everything about a turn that the scene shows; mood and animal come from the round. */
export type DiveView = Omit<DiveFrame, 'turn' | 'mood' | 'misses' | 'special'>;

export function diveView(
  task: Task,
  work: Work,
  {
    write,
    metres,
    creature,
    crew,
  }: {
    readonly write: Write;
    /** A number with its unit: "3,400 m". */
    readonly metres: Write;
    readonly creature: CreatureId;
    /** Who the animals to bring into order are. */
    readonly crew: readonly CreatureId[];
  },
): DiveView {
  const { kind, rope, at, sea } = task;
  const { solved, hold } = work;
  const base = {
    kind,
    rope,
    sea,
    marks: marksOf(rope, write, work.middle || (kind === 'guess' && solved)),
    stations: [],
    swimmers: [],
    goal: null,
    tag: null,
    creature,
    strokes: work.strokes,
    truth: null,
  };
  switch (kind) {
    case 'read':
      return { ...base, boat: at, tag: solved ? metres(at) : '? m' };
    case 'steer':
      return { ...base, boat: solved ? at : hold, goal: metres(at) };
    case 'map':
      return { ...base, boat: solved ? at : null, tag: solved ? metres(at) : '? m' };
    case 'pumps':
      return { ...base, boat: hold, goal: metres(at), tag: metres(hold) };
    case 'near': {
      const right = nearestTo(at, task.unit!);
      // The rope shows a station at every step that is rounded to, but only the near two talk.
      const low = Math.floor(at / task.unit!) * task.unit!;
      return {
        ...base,
        boat: solved ? right : at,
        tag: metres(solved ? right : at),
        stations: [low, low + task.unit!].map((depth) => ({
          at: depth,
          text: write(depth),
          lit: solved && depth === right,
        })),
      };
    }
    case 'order':
      return {
        ...base,
        boat: null,
        swimmers: task.depths!.map((depth, n) => ({
          id: crew[n % crew.length]!,
          text: write(depth),
          depth,
          home: work.placed.includes(n),
        })),
      };
    case 'guess':
      return { ...base, boat: hold, goal: metres(at), truth: solved ? at : null };
  }
}
