import type { Locale } from '../../core/messages';
import type { CarpetFrame } from './carpet-frame';
import { carpetText, type CarpetMessageKey } from './carpet-messages';
import { firstStrips, knotsIn, type Answers, type Ask, type Task } from './carpet-tasks';

/** Turns a carpet into whole sentences and lines of numbers. */
export class CarpetWords {
  /** German schools write 3 · 5 and 15 : 3. */
  readonly times: string;

  constructor(
    private readonly locale: Locale,
    /** How the language writes ÷. */
    readonly divide: string,
  ) {
    this.times = locale === 'de' ? '·' : '×';
  }

  private t(key: CarpetMessageKey, values: Record<string, string | number> = {}) {
    return carpetText(this.locale, key, values);
  }

  /** The number sentence on the sign. */
  sign(task: Task): string {
    return task.kind === 'share'
      ? `${knotsIn(task)} ${this.divide} ${task.knots}`
      : `${task.strips} ${this.times} ${task.knots}`;
  }

  question(task: Task, ask: Ask, answered: Answers): string {
    const n = knotsIn(task);
    switch (ask) {
      case 'fold':
        return this.t('askFold');
      case 'left':
      case 'right':
      case 'left2':
      case 'right2':
        return this.t('askPiece');
      case 'pair':
        return this.t('askPair');
      case 'big':
        return this.t('askBig', { s: task.strips + 1 });
      case 'small':
        return this.t('askSmall');
      case 'chunk':
        return this.t('askChunk', { n, r: task.knots });
      case 'rest':
        return this.t('askRest', { s: firstStrips(task, answered), n });
      case 'more':
        return this.t('askMore', { n: answered.rest ?? 0 });
      case 'sum':
        if (task.kind === 'nearly') return this.t('askNearly');
        if (task.kind === 'tens') return this.t('askTens');
        return this.t(task.kind === 'share' ? 'askWhole' : 'askSum');
    }
  }

  /** The whole turn as one line: 14 × 6 = 60 + 24 = 84. */
  equation(task: Task, answered: Answers): string {
    const { kind, strips, knots } = task;
    const sign = this.sign(task);
    const first = firstStrips(task, answered);
    switch (kind) {
      case 'share':
        return `${sign} = ${first} + ${strips - first} = ${strips}`;
      case 'nearly':
        return `${sign} = ${(strips + 1) * knots} − ${knots} = ${strips * knots}`;
      case 'fold':
      case 'pair':
        return `${sign} = ${first * knots} + ${(strips - first) * knots} = ${strips * knots}`;
      default:
        return `${sign} = ${strips * knots}`;
    }
  }

  /** The scene for a screen reader. */
  scene(task: Task, frame: Pick<CarpetFrame, 'pieces' | 'cut' | 'towers' | 'lit'>): string {
    const parts = [
      task.kind === 'share'
        ? this.t('srShare', { n: knotsIn(task), r: task.knots })
        : this.t('srCarpet', { s: task.strips, r: task.knots }),
    ];
    const pieces = frame.pieces.map(({ text }) => text).filter(Boolean);
    if (frame.cut && pieces.length && task.kind !== 'tens')
      parts.push(this.t('srPieces', { list: pieces.join(', ') }));
    parts.push(this.t('srCity', { n: frame.lit, total: frame.towers }));
    return parts.join(' ');
  }
}
