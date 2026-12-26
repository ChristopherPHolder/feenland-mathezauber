import type { Locale } from '../../core/messages';
import {
  diceWays,
  partOf,
  type Answer,
  type Combo,
  type DrawNews,
  type Kit,
  type Order,
  type Task,
  type Wish,
} from './fair-tasks';
import type { BarView } from './fair-frame';
import { facesOf, roomOf, whichBag, worstLuck, type FaceSet } from './fair-twists';
import { KINDS, type Bag, type Kind, type PartId } from './fair-things';
import { fairText, type FairMessageKey } from './fair-messages';

/** A colour in every form the sentences need. */
interface ColorWords {
  /** Beside a ball: "a red ball", "eine rote Kugel", "una bola roja". */
  readonly beside: string;
  /** After "is": "die nicht rot ist". */
  readonly after: string;
  /** As a thing of its own: "Rot", "el rojo", "le rouge". */
  readonly noun: string;
  /** For several balls: "rojas: 3". */
  readonly many: string;
  /** "two red ones", "zwei rote". */
  readonly two: string;
  /** For a field of the wheel, and for a paper lantern. */
  readonly field: string;
  readonly lantern: string;
}
const color = (beside: string, more: Partial<ColorWords> = {}): ColorWords => {
  const after = more.after ?? beside;
  return {
    beside,
    noun: beside,
    many: beside,
    two: more.many ?? beside,
    field: after,
    lantern: after,
    ...more,
    after,
  };
};
const german = (after: string, noun: string) =>
  color(`${after}e`, { after, noun, many: after, two: `${after}e` });
const spanish = (feminine: string, masculine: string) =>
  color(feminine, {
    noun: `el ${masculine}`,
    many: feminine.endsWith('l') ? `${feminine}es` : `${feminine}s`,
    field: masculine,
    lantern: masculine,
  });
const french = (feminine: string, masculine: string) =>
  color(feminine, { noun: `le ${masculine}`, many: `${feminine}s`, lantern: masculine });

const COLORS: Readonly<Record<Locale, Readonly<Record<Kind, ColorWords>>>> = {
  en: {
    red: color('red'),
    blue: color('blue'),
    yellow: color('yellow'),
    green: color('green'),
  },
  de: {
    red: german('rot', 'Rot'),
    blue: german('blau', 'Blau'),
    yellow: german('gelb', 'Gelb'),
    green: german('grün', 'Grün'),
  },
  es: {
    red: spanish('roja', 'rojo'),
    blue: spanish('azul', 'azul'),
    yellow: spanish('amarilla', 'amarillo'),
    green: spanish('verde', 'verde'),
  },
  fr: {
    red: french('rouge', 'rouge'),
    blue: french('bleue', 'bleu'),
    yellow: french('jaune', 'jaune'),
    green: french('verte', 'vert'),
  },
};

const isKind = (part: PartId): part is Kind => KINDS.includes(part as Kind);
/** A sentence may begin with a colour, which is no name in most languages. */
const capital = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1);

/**
 * Every sentence the stall says about a turn, in one language. Whole patterns with a colour in the
 * right form, so gender and order are right in each language.
 */
export class FairWords {
  private readonly colors: Readonly<Record<Kind, ColorWords>>;

  constructor(readonly locale: Locale) {
    this.colors = COLORS[locale];
  }

  private t(key: FairMessageKey, values: Readonly<Record<string, string | number>> = {}) {
    return fairText(this.locale, key, values);
  }

  ballMore(kind: Kind) {
    return this.t('ballMore', { a: this.colors[kind].beside });
  }
  ballLess(kind: Kind) {
    return this.t('ballLess', { a: this.colors[kind].beside });
  }
  field(index: number, kind: Kind) {
    return this.t('fieldLabel', { n: index + 1, p: this.colors[kind].field });
  }

  wish({ kinds, not }: Wish): string {
    const [a, b] = kinds;
    if (not) return this.t('wishNot', { p: this.colors[a].after });
    if (b) return this.t('wishTwo', { a: this.colors[a].beside, b: this.colors[b].beside });
    return this.t('wishOne', { a: this.colors[a].beside });
  }

  /** "an even number", "more than 4" */
  face(set: FaceSet): string {
    switch (set.is) {
      case 'even':
        return this.t('faceEven');
      case 'odd':
        return this.t('faceOdd');
      case 'over':
        return this.t('faceOver', { n: set.n });
      case 'under':
        return this.t('faceUnder', { n: set.n });
      case 'one':
        return this.t('faceOne', { n: set.n });
    }
  }

  private pair([a, b]: Extract<Task, { kind: 'pair' }>['pair']): string {
    if (b === null) return this.t('pairOne', { p: this.colors[a].after });
    if (a === b) return this.t('pairBoth', { m: this.colors[a].many });
    return this.t('pairMix', { a: this.colors[a].beside, b: this.colors[b].beside });
  }
  private sure({ want, need }: Extract<Task, { kind: 'sure' }>): string {
    if (!want) return this.t('askSureTwins');
    const { beside, two } = this.colors[want];
    return this.t(need === 1 ? 'askSureOne' : 'askSureTwo', { a: beside, m: two });
  }

  private order(order: Order): string {
    switch (order.is) {
      case 'certain':
        return this.t('orderCertain', { a: this.colors[order.a].beside });
      case 'impossible':
        return this.t('orderImpossible', { a: this.colors[order.a].beside });
      case 'more':
      case 'likely':
        return this.t(order.is === 'more' ? 'orderMore' : 'orderLikely', {
          a: this.colors[order.a].beside,
          b: this.colors[order.b].beside,
        });
      case 'most':
        return this.t('orderMost', { a: this.colors[order.a].beside });
      case 'same': {
        const [a, b, c] = order.kinds;
        if (c)
          return capital(
            this.t('orderSameThree', {
              A: this.colors[a].noun,
              B: this.colors[b].noun,
              C: this.colors[c].noun,
            }),
          );
        return this.t('orderSameTwo', { a: this.colors[a].beside, b: this.colors[b].beside });
      }
      // `question` says it, with the number of balls.
      case 'like':
        return '';
    }
  }

  private wheel(order: Order): string {
    if (order.is === 'same') {
      const [a, b, c] = order.kinds;
      return this.t(c ? 'wheelSameThree' : 'wheelSameTwo', {
        A: this.colors[a].noun,
        B: this.colors[b].noun,
        C: c ? this.colors[c].noun : '',
      });
    }
    if (order.is === 'likely')
      return this.t('wheelLikely', {
        A: this.colors[order.a].noun,
        B: this.colors[order.b].noun,
      });
    return this.order(order);
  }

  /** What the guest wants: one or two short sentences. */
  question(task: Task): string {
    switch (task.kind) {
      case 'word':
        return `${this.wish(task.wish)} ${this.t(task.words.length === 2 ? 'askTwoWords' : 'askWord')}`;
      case 'which':
        return this.t('askWhich');
      case 'pair':
        return `${this.pair(task.pair)} ${this.t('askWord')}`;
      case 'sure':
        return `${this.t('staysOut')} ${this.sure(task)}`;
      case 'faces':
        return this.t('askFaces', { a: this.face(task.left), b: this.face(task.right) });
      case 'more':
      case 'spin':
        return this.t('askMore', {
          A: this.colors[task.left].noun,
          B: this.colors[task.right].noun,
        });
      case 'bags':
        return this.t('askBags', { a: this.colors[task.want].beside });
      case 'fill': {
        if (task.order.is === 'like')
          return this.t('orderLike', {
            A: this.colors[task.order.a].noun,
            n: task.size ?? 0,
          });
        const order = this.order(task.order);
        return task.size === null ? order : `${order} ${this.t('orderSize', { n: task.size })}`;
      }
      case 'wheel':
        return this.wheel(task.order);
      case 'dice':
        return this.t(task.dice === 1 ? 'askDie' : 'askDice', { a: task.left, b: task.right });
      case 'ways': {
        if (task.bans?.length) return this.bans(task, task.bans);
        const find = this.t(
          task.what === 'cones'
            ? 'askCones'
            : task.what === 'clothes'
              ? 'askClothes'
              : task.what === 'boats'
                ? 'askBoats'
                : 'askLanterns',
        );
        return task.open ? `${find} ${this.t('askOpen')}` : find;
      }
      case 'count':
        return this.t(
          task.what === 'cones'
            ? 'countCones'
            : task.what === 'clothes'
              ? 'countClothes'
              : 'countLanterns',
        );
    }
  }

  /** "But never mint with cherry!" */
  private bans(kit: Kit, bans: readonly Combo[]): string {
    const [a, b, c, d] = bans.flatMap((ban) =>
      ban.map((choice, place) => this.part(partOf(kit, place, choice))),
    );
    return c ? this.t('askBans', { a, b, c, d }) : this.t('askBan', { a, b });
  }

  /** What a button says. */
  answer(task: Task, answer: Answer): string {
    if (typeof answer === 'number') return `${answer}`;
    if (answer === 'same') return this.t(task.kind === 'which' ? 'eitherBag' : 'same');
    if (answer !== 'left' && answer !== 'right') return this.t(answer);
    switch (task.kind) {
      case 'more':
      case 'spin':
        return capital(this.colors[task[answer]].noun);
      case 'dice':
        return `${task[answer]}`;
      case 'faces':
        return this.face(task[answer]);
      default:
        return this.t(answer === 'left' ? 'leftBag' : 'rightBag');
    }
  }

  part(part: PartId): string {
    return isKind(part) ? this.colors[part].lantern : this.t(part);
  }
  combo(kit: Kit, combo: Combo): string {
    return combo
      .map((choice, place) => this.part(partOf(kit, place, choice)))
      .join(kit.what === 'lanterns' ? ', ' : ' + ');
  }

  /** "red: 3, blue: 2" */
  counts(bag: Bag): string {
    const counts = KINDS.filter((kind) => bag[kind]).map((kind) =>
      this.t('ballCount', { c: this.colors[kind].many, n: bag[kind] }),
    );
    return counts.join(', ') || this.t('srEmpty');
  }
  /** Balls one after another: "red, red, blue" */
  balls(kinds: readonly Kind[]): string {
    return kinds.map((kind) => this.colors[kind].beside).join(', ');
  }
  /** The fields of a wheel one after another, each with its steps. */
  steps({ fields, widths }: Extract<Task, { kind: 'spin' }>): string {
    return fields
      .map((kind, n) => this.t('ballCount', { c: this.colors[kind].noun, n: widths[n] }))
      .join(', ');
  }
  /** One bar in words. */
  bar({ kind, number, mark, count }: BarView): string {
    const c = kind
      ? this.colors[kind].many
      : mark
        ? mark === 'hit'
          ? this.t('srHit')
          : this.face(mark)
        : number === null
          ? this.t('srOthers')
          : `${number}`;
    return this.t('ballCount', { c, n: count });
  }

  /** What the draws say: a surprise is one, and the answer stays right. */
  news({ line, a, b }: DrawNews): string {
    return this.t(line, { a, b });
  }
  /** Two dice: how many ways there are for each sum, as the proof. */
  diceProof(task: Extract<Task, { kind: 'dice' }>): string {
    const { dice, left, right } = task;
    return this.t('diceProof', {
      a: left,
      b: right,
      m: diceWays(dice, left).length,
      n: diceWays(dice, right).length,
    });
  }
  /** Why it was right, where counting shows it: after the draws, or instead of them. */
  proof(task: Task): string {
    switch (task.kind) {
      case 'dice':
        return task.dice === 2 ? this.diceProof(task) : '';
      case 'faces':
        return this.t('facesProof', {
          a: this.face(task.left),
          b: this.face(task.right),
          m: facesOf(task.left).length,
          n: facesOf(task.right).length,
        });
      case 'spin':
        return this.t('spinProof', {
          A: this.colors[task.left].noun,
          B: this.colors[task.right].noun,
          m: roomOf(task, task.left),
          n: roomOf(task, task.right),
        });
      case 'which':
        return this.t(whichBag(task) === 'same' ? 'whichBoth' : 'whichProof');
      case 'sure':
        return this.t('sureProof', { n: worstLuck(task).length });
      default:
        return '';
    }
  }
  waysProof(count: number): string {
    return this.t('waysProof', { n: count });
  }
  /** The heading over a row of parts. */
  row(kit: Kit, row: number): string {
    if (kit.what === 'lanterns') return this.t('rowLantern');
    if (kit.what === 'boats') return this.t('rowGuest');
    const keys: readonly FairMessageKey[] =
      kit.what === 'cones' ? ['rowFlavor', 'rowTopping'] : ['rowHat', 'rowGlasses', 'rowNeck'];
    return this.t(keys[row]);
  }
}
