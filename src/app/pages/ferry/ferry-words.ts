import type { Locale } from '../../core/messages';
import { aboardIn, type FerryFrame } from './ferry-frame';
import { ferryText, type FerryMessageKey } from './ferry-messages';
import { answerTo, placesOf, sailed, type Ask, type Task } from './ferry-tasks';

/** Turns a crowd into whole sentences. */
export class FerryWords {
  /** German schools write 3 · 5. */
  private readonly times: string;

  constructor(private readonly locale: Locale) {
    this.times = locale === 'de' ? '·' : '×';
  }

  private t(key: FerryMessageKey, values: Record<string, string | number> = {}) {
    return ferryText(this.locale, key, values);
  }

  question(task: Task, ask: Ask): string {
    const { n } = task;
    switch (ask) {
      case 'call':
        return this.t('askCall');
      case 'full':
        if (task.kind === 'trips' && task.cargo)
          return this.t(task.cargo === 1 ? 'askCargoOne' : 'askCargo', {
            n,
            s: task.seats,
            c: task.cargo,
          });
        return this.t('askFull', { n, s: 'seats' in task ? task.seats : 0 });
      case 'need':
        return this.t('askNeed', { n, s: 'seats' in task ? task.seats : 0 });
      case 'more':
        return this.t('askMore', { s: answerTo(task, 'each') });
      case 'all':
        return this.t('askAll', { n, s: 'seats' in task ? task.seats : 0 });
      case 'each':
        if (task.kind === 'share' && task.night) return this.t('askFair', { n, q: task.ferries });
        return this.t('askEach', { q: task.kind === 'share' ? task.ferries : 0 });
      case 'wait':
        return task.kind === 'share'
          ? this.t('askOver', { q: task.ferries, s: answerTo(task, 'each') })
          : this.t('askWait', { q: answerTo(task, 'full') });
      case 'ferry': {
        if (task.kind === 'moon') return this.t('askMoon', { n, q: task.trips });
        const rest = task.kind === 'pick' ? task.rest : 0;
        if (rest === 1) return this.t('askFerryOne');
        return rest ? this.t('askFerryRest', { r: rest }) : this.t('askFerry');
      }
      case 'count':
        if (task.kind !== 'crowd') return '';
        if (task.empty)
          return this.t(task.empty === 1 ? 'askCountGap' : 'askCountGaps', {
            q: task.trips,
            s: task.seats,
            c: task.empty,
          });
        return this.t(task.rest === 1 ? 'askCountOne' : 'askCount', {
          q: task.trips,
          s: task.seats,
          r: task.rest,
        });
      case 'send':
        return task.kind === 'fleet' && task.docks
          ? this.t('askDocks', { q: task.docks })
          : this.t('askSend');
    }
  }

  /** The turn as one line of numbers: 17 = 3 × 5 + 2. The fleet needs what was sent. */
  equation(task: Task, sent: readonly number[] = []): string {
    const { times } = this;
    if (task.kind === 'fleet') {
      const parts = [...task.boats]
        .reverse()
        .map((seats) => [sent.filter((one) => one === seats).length, seats] as const)
        .filter(([count]) => count)
        .map(([count, seats]) => (count > 1 ? `${count} ${times} ${seats}` : `${seats}`));
      return `${task.n} = ${parts.join(' + ')}`;
    }
    const ferries = sailed(task);
    if (task.kind === 'fill')
      return `${task.n} + ${answerTo(task, 'need')} = ${ferries.length} ${times} ${task.seats}`;
    if (task.kind === 'crowd' && task.empty)
      return `${task.n} = ${task.trips} ${times} ${task.seats} − ${task.empty}`;
    if (task.kind === 'share' && task.night) {
      const more = answerTo(task, 'more');
      const each = answerTo(task, 'each');
      const part = (count: number, on: number) => (count > 1 ? `${count} ${times} ${on}` : `${on}`);
      return `${task.n} = ${part(more, each + 1)} + ${part(task.ferries - more, each)}`;
    }
    const places = 'seats' in task ? placesOf(task) : ferries[0]!.seats;
    const full = ferries.filter(({ aboard }) => aboard === places);
    const rest = task.n - full.reduce((sum, { aboard }) => sum + aboard, 0);
    const sum = `${full.length} ${times} ${places}`;
    return `${task.n} = ${sum}${rest ? ` + ${rest}` : ''}`;
  }

  /** What there is to see once everybody has left who can. */
  proof(task: Task): string {
    if (task.kind === 'fill') return this.t('proofFill');
    if (task.kind === 'home' || task.kind === 'fleet' || task.kind === 'moon')
      return this.t('proofHome');
    if ((task.kind === 'crowd' && task.empty) || (task.kind === 'share' && task.night))
      return this.t('proofHome');
    const rest = task.n - aboardIn({ convoy: sailed(task) });
    if (!rest) return this.t('proofNobody');
    return rest === 1 ? this.t('proofOne') : this.t('proofMany', { r: rest });
  }

  /** The scene for a screen reader. `counted`: false while the size of the crowd is the question. */
  scene(frame: Pick<FerryFrame, 'n' | 'convoy' | 'moored' | 'harbour'>, counted: boolean): string {
    const ashore = frame.n - aboardIn(frame);
    const parts = [
      ashore === 0
        ? this.t('srQuayNone')
        : ashore === 1
          ? this.t('srQuayOne')
          : this.t('srQuay', { n: ashore }),
    ];
    if (frame.moored && frame.harbour.berths.length)
      parts.push(this.t('srBerths', { list: frame.harbour.berths.join(', ') }));
    if (frame.convoy.length === 1) parts.push(this.t('srConvoyOne'));
    else if (frame.convoy.length) parts.push(this.t('srConvoy', { n: frame.convoy.length }));
    if (frame.harbour.cargo)
      parts.push(
        frame.harbour.cargo === 1
          ? this.t('srCargoOne')
          : this.t('srCargo', { n: frame.harbour.cargo }),
      );
    if (frame.harbour.docks) parts.push(this.t('srDocks', { n: frame.harbour.room }));
    if (!counted) parts.push(this.t('srQuayUnknown'));
    return parts.join(' ');
  }
}
