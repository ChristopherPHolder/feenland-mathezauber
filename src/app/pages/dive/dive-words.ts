import type { Locale } from '../../core/messages';
import type { DiveFrame } from './dive-frame';
import { diveText, type DiveMessageKey } from './dive-messages';
import { nearestTo, type Part, type Task, type Work } from './dive-tasks';

const UNIT_KEYS: Readonly<Record<number, DiveMessageKey>> = {
  1000: 'unit1000',
  100: 'unit100',
  10: 'unit10',
  1: 'unit1',
};

/** Turns a dive into whole sentences. */
export class DiveWords {
  constructor(
    private readonly locale: Locale,
    /** Writes a number the way the language does. */
    readonly write: (n: number) => string,
  ) {}

  private t(key: DiveMessageKey, values: Record<string, string | number> = {}) {
    return diveText(this.locale, key, values);
  }

  /** A depth, which never breaks over two lines. */
  readonly metres = (n: number): string => `${this.write(n)}\u00a0m`;

  part({ unit, n }: Part): string {
    return this.t(UNIT_KEYS[unit]!, { n });
  }

  question(task: Task, work: Work): string {
    const d = this.metres(task.at);
    switch (task.kind) {
      case 'read':
        return this.t('askRead');
      case 'steer':
        return this.t('askSteer', { d });
      case 'map':
        return this.t('askMap');
      case 'pumps':
        return this.t('askPumps', { d });
      case 'near':
        return this.t(
          task.unit === 10 ? 'askNear10' : task.unit === 100 ? 'askNear100' : 'askNear1000',
        );
      case 'order':
        return this.t(work.placed.length ? 'askOrderNext' : 'askOrderFirst');
      case 'guess':
        return this.t('askGuess', { d });
    }
  }

  /** What the finished dive says in one line. */
  outcome(task: Task, work: Work): string {
    const d = this.metres(task.at);
    switch (task.kind) {
      case 'near':
        return this.t('lineNear', { a: d, d: this.metres(nearestTo(task.at, task.unit!)) });
      case 'order':
        return this.t('lineOrder', { list: inOrder(task).map(this.write).join(' · ') });
      case 'guess':
        return this.t('lineGuess', { d });
      case 'pumps':
        return `${this.t('lineRead', { d })} ${this.t('linePumps', { n: work.strokes })}`;
      default:
        return this.t('lineRead', { d });
    }
  }

  /** The numbers of the finished dive, for the line over the picture. */
  sum(task: Task): string | null {
    if (task.kind === 'near')
      return `${this.write(task.at)} ≈ ${this.write(nearestTo(task.at, task.unit!))}`;
    return task.kind === 'order' ? inOrder(task).map(this.write).join(' < ') : null;
  }

  /** The scene for a screen reader. It says what can be seen, and leaves the answer to the child. */
  scene(task: Task, frame: Pick<DiveFrame, 'boat' | 'rope'>): string {
    const { rope, kind } = task;
    const parts = [this.t('srRope', { a: this.metres(rope.from), b: this.metres(rope.to) })];
    if (rope.tick) parts.push(this.t('srStep', { d: this.metres(rope.tick) }));
    if (kind === 'read') {
      const n = Math.round((task.at - rope.from) / rope.tick);
      parts.push(n === 1 ? this.t('srOneMark') : this.t('srCount', { n }));
    } else if (kind === 'map')
      parts.push(
        this.t('srParts', { list: task.parts!.map((part) => this.part(part)).join(', ') }),
      );
    else if (kind === 'order')
      parts.push(this.t('srAnimals', { list: task.depths!.map(this.metres).join(', ') }));
    else if ((kind === 'near' || kind === 'pumps') && frame.boat !== null)
      parts.push(this.t('srBoat', { d: this.metres(frame.boat) }));
    return parts.join(' ');
  }
}
export const inOrder = (task: Task): readonly number[] =>
  [...(task.depths ?? [])].sort((a, b) => a - b);
