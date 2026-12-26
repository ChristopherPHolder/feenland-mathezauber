import type { Locale } from '../../core/messages';
import type { CarpetFrame } from './carpet-frame';
import { carpetText, type CarpetMessageKey } from './carpet-messages';
import {
  allKnots,
  bigStrips,
  firstStrips,
  knotsIn,
  type Answers,
  type Ask,
  type Task,
} from './carpet-tasks';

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
    const { kind, strips, knots, first = 0, holes = [] } = task;
    const patch = (across: number, down: number) => `${across} ${this.times} ${down}`;
    if (kind === 'share') return `${allKnots(task)} ${this.divide} ${knots}`;
    if (kind === 'join') return `${patch(first, knots)} + ${patch(strips - first, knots)}`;
    return [patch(strips, knots), ...holes.map((hole) => patch(hole.strips, hole.knots))].join(
      ' − ',
    );
  }

  question(task: Task, ask: Ask, answered: Answers): string {
    const n = allKnots(task);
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
      case 'together':
        return this.t('askTogether');
      case 'half':
        return this.t('askHalf');
      case 'big':
        if (task.kind === 'hole') return this.t('askMended');
        return this.t(task.kind === 'round' ? 'askRound' : 'askBig', { s: bigStrips(task) });
      case 'off':
        if (task.kind === 'hole') return this.t('askGone');
        return this.t(task.gap! < 0 ? 'askTooMany' : 'askTooFew', { s: Math.abs(task.gap!) });
      case 'small':
        return this.t(task.kind === 'blocks' ? 'askBlocks' : 'askSmall');
      case 'chunk':
        return this.t('askChunk', { n, r: task.knots });
      case 'rest':
        return this.t('askRest', { s: firstStrips(task, answered), n });
      case 'more':
        return this.t(task.loose ? 'askFull' : 'askMore', { n: answered.rest ?? 0 });
      case 'loose':
        return this.t('askLoose');
      case 'sum':
        if (task.kind === 'nearly') return this.t('askNearly');
        if (task.kind === 'tens') return this.t('askTens');
        if (task.kind === 'blocks') return this.t('askHundreds');
        if (task.kind === 'join') return this.t('askSewn');
        if (task.kind === 'swap') return this.t('askSwapped');
        if (task.kind === 'hole' || task.gap! < 0) return this.t('askLeft');
        if (task.loose) return this.t('askAllFull');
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
        // Everybody writes a remainder in another way, but this line is the same everywhere.
        if (task.loose)
          return `${allKnots(task)} = ${strips} ${this.times} ${knots} + ${task.loose}`;
        return `${sign} = ${first} + ${strips - first} = ${strips}`;
      case 'join':
        return `${sign} = ${strips} ${this.times} ${knots} = ${knotsIn(task)}`;
      case 'swap':
        return `${sign} = ${strips / 2} ${this.times} ${knots * 2} = ${knotsIn(task)}`;
      case 'round': {
        const [tens, off] = [bigStrips(task) * knots, Math.abs(task.gap!) * knots];
        return `${sign} = ${tens} ${task.gap! < 0 ? '−' : '+'} ${off} = ${knotsIn(task)}`;
      }
      case 'hole':
        return `${knotsIn(task)} − ${knotsIn(task) - allKnots(task)} = ${allKnots(task)}`;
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
        ? this.t('srShare', { n: allKnots(task), r: task.knots })
        : this.t('srCarpet', { s: task.strips, r: task.knots }),
      ...(task.holes ?? []).map((hole) => this.t('srHole', { s: hole.strips, r: hole.knots })),
    ];
    const pieces = frame.pieces.map(({ text }) => text).filter(Boolean);
    if (frame.cut && pieces.length && !['tens', 'blocks'].includes(task.kind))
      parts.push(this.t('srPieces', { list: pieces.join(', ') }));
    parts.push(this.t('srCity', { n: frame.lit, total: frame.towers }));
    return parts.join(' ');
  }
}
