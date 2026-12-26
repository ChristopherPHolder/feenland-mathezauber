import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { FilmCaption, FilmControls } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { demoFilm } from '../../shared/demo-film';
import { AwakeAsk } from './awake-art';
import type { AwakeFrame } from './awake-frame';
import {
  ask,
  freshReplies,
  isUpsideDown,
  lastReply,
  type Play,
  putOut,
  replyTo,
  sendLetter,
  sleepersOf,
  startOf,
} from './awake-game';
import {
  cardsOf,
  placesOf,
  type Question,
  questionId,
  type Resident,
  type Single,
} from './awake-house';
import { layoutFor, project, windowAt } from './awake-layout';
import { awakeText, type AwakeMessageKey } from './awake-messages';
import { AwakeScene } from './awake-scene';
import type { AwakeStage, Search } from './awake-stages';

/** The films: put out the lights, ask for half of them, look at the numbers, cut the house in two. */
export type DemoKind =
  | 'look'
  | 'half'
  | 'number'
  | 'dial'
  | 'place'
  | 'pair'
  | 'inside'
  | 'fib'
  | 'letter'
  | 'spread';
/** What is new in one level only has a film of its own. */
const OWN: Readonly<Record<number, DemoKind>> = {
  15: 'place',
  16: 'pair',
  17: 'inside',
  18: 'fib',
  19: 'letter',
  20: 'spread',
};
export function demoOf({ stage, searches }: Pick<AwakeStage, 'stage' | 'searches'>): DemoKind {
  if (stage in OWN) return OWN[stage]!;
  if (searches.some(({ dial }) => dial)) return 'dial';
  if (searches[0]!.numbers !== 'none') return 'number';
  return stage < 4 ? 'look' : 'half';
}

/** One picture of a film. */
export interface DemoStep {
  readonly caption: AwakeMessageKey;
  readonly ms: number;
  readonly play: Play;
  /** The number on the dial. */
  readonly cut?: number;
  /** The cards taken for one question or for the letter. */
  readonly picks?: readonly Single[];
  /** The finger is on a card, on a window, or on the button of the dial. */
  readonly finger?: { readonly card: Single } | { readonly window: number } | 'dial' | 'go';
}

const PLAIN = {
  animal: 'bear',
  hat: 'none',
  glasses: false,
  pyjamas: 'stripes',
  thing: 'teddy',
} as const;
const living = (list: readonly Partial<Resident>[]): readonly Resident[] =>
  list.map((one, id) => ({ ...PLAIN, n: id + 1, ...one, id }));
const BEAR: Single = { kind: 'animal', is: 'bear' };
const FOX: Single = { kind: 'animal', is: 'fox' };
const LEFT: Single = { kind: 'place', is: 'left' };
const TOP: Single = { kind: 'place', is: 'top' };
const EDGE: Single = { kind: 'place', is: 'edge' };
const TENS: Single = { kind: 'inside', is: 'tens' };
const CROWN: Single = { kind: 'hat', is: 'crown' };
const CAP: Single = { kind: 'hat', is: 'cap' };
const GLASSES: Single = { kind: 'glasses' };
const BOOK: Single = { kind: 'thing', is: 'book' };
const MUG: Single = { kind: 'thing', is: 'mug' };
const EVEN: Single = { kind: 'even' };
const OVER: Single = { kind: 'over', n: 10 };

const house = (
  cols: number,
  awake: number,
  residents: readonly Resident[],
  rules: Partial<Search>,
): Search => ({
  floors: 2,
  cols,
  features: [],
  numbers: 'none',
  residents,
  awake,
  questions: [],
  dial: false,
  to: residents.length,
  by: 1,
  placed: false,
  pairs: false,
  letter: 0,
  fibs: null,
  goal: 4,
  magpie: null,
  magpieSeeks: 0,
  ...rules,
});
/** The small houses of the films. Each film plays the game itself on one of them. */
const HOUSES: Readonly<Record<DemoKind, Search>> = {
  look: house(
    3,
    2,
    living([
      { animal: 'fox', hat: 'cap', glasses: true },
      { hat: 'crown', glasses: true },
      { animal: 'bunny', hat: 'crown' },
      { animal: 'frog' },
      { animal: 'cat', glasses: true },
      { animal: 'fox', hat: 'crown', glasses: true },
    ]),
    { questions: [CROWN, GLASSES, CAP] },
  ),
  half: house(
    4,
    5,
    living([
      { animal: 'cat', glasses: true, thing: 'mug' },
      { hat: 'cap' },
      { animal: 'fox', glasses: true, thing: 'mug' },
      { animal: 'frog', hat: 'crown' },
      { animal: 'bunny' },
      { animal: 'bear', glasses: true, hat: 'crown' },
      { animal: 'fox', thing: 'book' },
      { animal: 'frog', glasses: true },
    ]),
    { questions: [BOOK, GLASSES, MUG] },
  ),
  number: house(4, 2, living([3, 8, 12, 5, 14, 9, 6, 11].map((n) => ({ n, animal: 'bunny' }))), {
    numbers: 'mixed',
    to: 14,
    questions: [EVEN, OVER],
  }),
  dial: house(5, 2, living(Array.from({ length: 10 }, () => ({ animal: 'cat' }))), {
    numbers: 'inOrder',
    dial: true,
  }),
  place: house(
    4,
    6,
    living(
      Array.from({ length: 8 }, (_, id) => ({
        animal: 'bunny' as const,
        places: placesOf(id, 2, 4),
      })),
    ),
    { placed: true, questions: [TOP, LEFT, EDGE] },
  ),
  pair: house(
    4,
    2,
    living([
      { animal: 'cat', thing: 'mug' },
      { animal: 'bear', thing: 'book' },
      { animal: 'fox' },
      { animal: 'frog' },
      { animal: 'bunny', thing: 'book' },
      { animal: 'fox', thing: 'mug' },
      { animal: 'cat' },
      { animal: 'bear' },
    ]),
    { pairs: true, questions: [BEAR, FOX, MUG] },
  ),
  inside: house(4, 2, living([73, 38, 52, 27, 15, 91, 49, 60].map((n) => ({ n, animal: 'fox' }))), {
    numbers: 'mixed',
    to: 99,
    questions: [TENS, EVEN],
  }),
  fib: house(
    3,
    4,
    living([
      { animal: 'fox', hat: 'crown', glasses: true },
      { animal: 'bunny' },
      { hat: 'cap', glasses: true },
      { animal: 'frog', glasses: true },
      { animal: 'cat', hat: 'crown' },
      { animal: 'fox', hat: 'cap' },
    ]),
    { fibs: 'always', questions: [CROWN, GLASSES] },
  ),
  letter: house(
    3,
    1,
    living([
      { animal: 'fox', glasses: true, hat: 'crown' },
      { animal: 'bunny', glasses: true, thing: 'mug' },
      { animal: 'frog', hat: 'crown' },
      { animal: 'cat', thing: 'mug' },
      { hat: 'crown', thing: 'mug' },
      { animal: 'bunny', glasses: true },
    ]),
    { letter: 3, goal: 3, questions: [CROWN, BOOK, GLASSES, MUG] },
  ),
  spread: house(4, 1, living([9, 4, 38, 2, 6, 12, 11, 5].map((n) => ({ n, animal: 'frog' }))), {
    numbers: 'mixed',
    dial: true,
    to: 40,
  }),
};

export function demoSteps(kind: DemoKind): readonly DemoStep[] {
  const steps: DemoStep[] = [];
  let play = startOf(HOUSES[kind]);
  const show = (caption: AwakeMessageKey, ms: number, more: Partial<DemoStep> = {}) =>
    steps.push({ caption, ms, play, ...more });
  const asks = (question: Question) => {
    play = ask(play, question);
  };
  /** One light after the other, the finger always on the next. */
  const sleep = (caption: AwakeMessageKey) => {
    for (const id of sleepersOf(play)) {
      show(caption, 520, { finger: { window: id } });
      play = putOut(play, id);
    }
    show(caption, 700);
  };
  switch (kind) {
    case 'look':
      show('capAwake', 1900);
      show('capAsk', 1500, { finger: { card: CROWN } });
      asks(CROWN);
      show('capCrownYes', 1700);
      sleep('capCrownOut');
      show('capAsk', 1200, { finger: { card: GLASSES } });
      asks(GLASSES);
      show('capGlassesNo', 1700);
      sleep('capGlassesOut');
      show('capFound', 2600);
      break;
    case 'half':
      show('capOne', 2600, { finger: { card: BOOK } });
      show('capHalf', 2600, { finger: { card: GLASSES } });
      asks(GLASSES);
      show('capHalf', 900);
      sleep('capGone');
      show('capGone', 2000);
      break;
    case 'number':
      show('capEven', 2000, { finger: { card: EVEN } });
      asks(EVEN);
      show('capOddOut', 1700);
      sleep('capOddOut');
      show('capGone', 2200);
      break;
    case 'dial':
      show('capMiddle', 1300, { cut: 1, finger: 'dial' });
      show('capMiddle', 500, { cut: 3, finger: 'dial' });
      show('capMiddle', 1500, { cut: 5, finger: 'dial' });
      show('capMiddle', 700, { cut: 5, finger: 'go' });
      asks({ kind: 'over', n: 5 });
      show('capOver', 1900, { cut: 5 });
      show('capSide', 1300, { cut: 5, finger: { window: 7 } });
      play = putOut(play, 7);
      show('capGone', 2400, { cut: 5 });
      break;
    case 'place':
      show('capTwins', 2000);
      show('capLeft', 1700, { finger: { card: LEFT } });
      asks(LEFT);
      show('capLeftOut', 1500);
      sleep('capLeftOut');
      show('capGone', 2200);
      break;
    case 'pair':
      show('capPairOne', 2200, { finger: { card: BEAR } });
      show('capPairTwo', 2400, { finger: { card: FOX }, picks: [BEAR] });
      asks({ kind: 'either', of: [BEAR, FOX] });
      show('capNeither', 1900);
      sleep('capNeither');
      show('capGone', 2000);
      break;
    case 'inside':
      show('capTens', 2200, { finger: { card: TENS } });
      asks(TENS);
      show('capTensOut', 1200);
      show('capTensOut', 1200, { finger: { window: 1 } });
      sleep('capTensOut');
      show('capGone', 2000);
      break;
    case 'fib':
      show('capMoon', 2400);
      show('capAsk', 1400, { finger: { card: GLASSES } });
      asks(GLASSES);
      show('capFibSays', 2600);
      sleep('capGlassesOut');
      show('capGone', 2000);
      break;
    case 'letter': {
      const letter = [CROWN, GLASSES, MUG];
      letter.forEach((card, n) =>
        show('capLetter', 1200, { finger: { card }, picks: letter.slice(0, n) }),
      );
      show('capSend', 1300, { finger: 'go', picks: letter });
      play = sendLetter(play, letter);
      show('capBack', 2300);
      sleep('capFits');
      show('capFound', 2200);
      break;
    }
    case 'spread':
      show('capRange', 2600, { cut: 20 });
      show('capSpread', 900, { cut: 13, finger: 'dial' });
      show('capSpread', 1500, { cut: 6, finger: 'dial' });
      show('capSpread', 700, { cut: 6, finger: 'go' });
      asks({ kind: 'over', n: 6 });
      show('capSpreadOut', 1500, { cut: 6 });
      for (const id of sleepersOf(play)) {
        show('capSpreadOut', 520, { cut: 6, finger: { window: id } });
        play = putOut(play, id);
      }
      show('capGone', 2200, { cut: 6 });
      break;
  }
  return steps;
}

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 400, height: 300 } as const;
/** The house takes the upper part; the questions lie below, over the lower end of its lawn. */
export const HOUSE_HIGH = 228;
export const SCENE_HIGH = 258;
const CARD_GAP = 76;

export function demoFrame({ play, cut }: DemoStep): AwakeFrame {
  const { search, lit, open } = play;
  const found = lit.length === 1 ? search.awake : null;
  return {
    game: 3,
    floors: search.floors,
    cols: search.cols,
    fixed: true,
    residents: search.residents,
    plates: search.numbers !== 'none',
    lit,
    origin: null,
    cut: cut ?? null,
    asks: play.asked.length,
    slips: 0,
    slip: null,
    taps: open,
    found,
    dawn: null,
    magpie: null,
    upsideDown: search.fibs ? isUpsideDown(play) : null,
    story: 1,
    mood: found === null ? 'play' : 'found',
  };
}

const SUMMARY: Readonly<Record<DemoKind, AwakeMessageKey>> = {
  look: 'summaryLook',
  half: 'summaryHalf',
  number: 'summaryNumber',
  dial: 'summaryDial',
  place: 'summaryPlace',
  pair: 'summaryPair',
  inside: 'summaryInside',
  fib: 'summaryFib',
  letter: 'summaryLetter',
  spread: 'summarySpread',
};

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-awake-demo',
  imports: [AwakeAsk, AwakeScene, FilmCaption, FilmControls],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-awake-scene [frame]="frame()" [width]="stage.width" [height]="sceneHigh" />
        @if (reply(); as reply) {
          <span class="reply" [class.yes]="reply.says">{{ t(reply.says ? 'yes' : 'no') }}</span>
        }
        <div class="desk">
          @if (step().cut; as cut) {
            <span class="number">&gt;&#8202;{{ cut }}<i>?</i></span>
            <span class="track"><i [style.left.%]="share(cut) * 100"></i></span>
            <span class="go">{{ t('askIt') }}</span>
          } @else {
            @for (card of cards(); track card.id) {
              <span
                class="card"
                [class.now]="card.now"
                [class.picked]="card.picked"
                [style.left.px]="card.x"
              >
                <app-awake-ask [question]="card.question" />
                @if (card.said !== null) {
                  <svg class="stamp" [class.yes]="card.said" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="11" />
                    <path [attr.d]="card.said ? 'M7 12.500l3.500 4L17 8' : 'M8 8l8 8M16 8l-8 8'" />
                  </svg>
                }
              </span>
            }
            @if (step().play.search.letter) {
              <span class="go"
                ><svg viewBox="0 0 24 24">
                  <path d="M2.500 5h19v14h-19zM2.500 5.500l9.500 8 9.500-8" /></svg
              ></span>
            }
          }
        </div>
        <svg class="finger" viewBox="0 0 28 37" [style.translate]="finger()">
          <path
            d="M10 18V4a3.5 3.5 0 0 1 7 0v10l7 1.6a4 4 0 0 1 2.8 4.5L25.4 30a7 7 0 0 1-7 5.8H12a7 7 0 0 1-5.6-3L1 26a3 3 0 0 1 4.6-3.9L10 26z"
          />
        </svg>
      </div>
    </div>
    <div class="controls">
      <ui-film-caption
        class="caption"
        aria-hidden="true"
        [all]="captions()"
        [text]="t(step().caption)"
      />
      <ui-film-controls
        [count]="shot(steps().length - 1)"
        [current]="shot(shown())"
        [playing]="playing()"
        [playLabel]="t(calm() ? 'demoNext' : 'demoReplay')"
        [pauseLabel]="t('demoPause')"
        (toggle)="toggle()"
      />
    </div>
    <p class="sr-only">{{ t(summary()) }}</p>
  `,
  styleUrl: './awake-demo.css',
})
export class AwakeDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<DemoKind>();

  protected readonly stage = STAGE;
  protected readonly sceneHigh = SCENE_HIGH;
  protected readonly steps = computed(() => demoSteps(this.kind()));
  protected readonly summary = computed(() => SUMMARY[this.kind()]);
  protected readonly captions = computed(() => [
    ...new Set(this.steps().map(({ caption }) => this.t(caption))),
  ]);

  /** The device asks for less motion (the Settings switch is `MotionPreference`). */
  private readonly reduced = signal(false);
  protected readonly calm = computed(() => this.motion.calm() || this.reduced());
  private readonly player = demoFilm(() => this.steps().map((step) => step.ms), {
    autoplay: false,
  });
  /** Under calm motion the film is a row of stills: this is the one on screen. */
  private readonly still = signal(0);
  protected readonly playing = computed(() => !this.calm() && this.player.playing());
  protected readonly shown = computed(() =>
    Math.min(this.calm() ? this.still() : this.player.step(), this.steps().length - 1),
  );
  protected readonly step = computed(() => this.steps()[this.shown()]!);
  protected readonly frame = computed(() => demoFrame(this.step()));

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  protected readonly cards = computed(() => {
    const { play, picks = [] } = this.step();
    const now = play.open
      ? freshReplies(play).flatMap(({ question }) => cardsOf(question).map(questionId))
      : [];
    const { questions, letter } = play.search;
    return questions.map((question, n) => ({
      question,
      id: questionId(question),
      now: now.includes(questionId(question)),
      picked: picks.includes(question),
      // Several answers at once are stamped on their cards.
      said: letter ? (replyTo(play, question)?.says ?? null) : null,
      // The button of a letter takes the right end of the desk.
      x: (letter ? 152 : STAGE.width / 2) + (n - (questions.length - 1) / 2) * CARD_GAP,
    }));
  });
  protected readonly reply = computed(() => {
    const { play } = this.step();
    return play.open && !play.search.letter ? lastReply(play) : null;
  });
  protected readonly finger = computed(() => {
    const { finger, play, cut } = this.step();
    const place = (x: number, y: number) => `${x - 8}px ${y}px`;
    if (!finger) return place(372, STAGE.height + 30);
    if (finger === 'go') return place(338, HOUSE_HIGH + 40);
    if (finger === 'dial') return place(126 + this.share(cut ?? 1) * 150, HOUSE_HIGH + 42);
    if ('card' in finger) {
      const card = this.cards().find(({ id }) => id === questionId(finger.card));
      return place(card!.x + 6, HOUSE_HIGH + 34);
    }
    const at = layoutFor(STAGE.width, SCENE_HIGH, demoFrame(this.step()));
    const { x, y } = windowAt(at, play.search.residents[finger.window]!.id);
    const point = project(at, x + 0.1, y - 0.05);
    return place(point.x, point.y);
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Another kind of level: its film starts from the first picture.
    let seen: DemoKind | null = null;
    effect(() => {
      const kind = this.kind();
      if (seen !== null && seen !== kind) {
        this.still.set(0);
        untracked(() => {
          if (!this.calm()) this.player.replayFrom(0);
        });
      }
      seen = kind;
    });
    // Calm motion switched on while the film runs: it stops where it is, as a still.
    effect(() => {
      if (!this.calm()) return;
      untracked(() => {
        this.still.set(this.player.step());
        if (this.player.playing()) this.player.toggle();
      });
    });
    afterNextRender(() => {
      const element = this.film().nativeElement;
      const view = element.ownerDocument.defaultView;
      const query = view?.matchMedia?.('(prefers-reduced-motion: reduce)');
      this.reduced.set(!!query?.matches);
      const onMotion = () => this.reduced.set(!!query?.matches);
      query?.addEventListener?.('change', onMotion);

      const measure = (width: number) => {
        if (width > 0) this.scale.set(width / STAGE.width);
      };
      measure(element.getBoundingClientRect().width);
      const sizes =
        typeof ResizeObserver === 'undefined'
          ? undefined
          : new ResizeObserver(([entry]) => measure(entry?.contentRect.width ?? 0));
      sizes?.observe(element);

      // Scrolled out of view the film holds, and plays on when it is back.
      let held = false;
      const views =
        typeof IntersectionObserver === 'undefined'
          ? undefined
          : new IntersectionObserver(([entry]) => {
              const visible = entry?.isIntersecting ?? true;
              if (!visible && this.player.playing()) {
                held = true;
                this.player.toggle();
              } else if (visible && held) {
                held = false;
                if (!this.calm()) this.player.play();
              }
            });
      views?.observe(this.host.nativeElement);

      if (!this.calm()) this.player.play();
      destroyRef.onDestroy(() => {
        query?.removeEventListener?.('change', onMotion);
        sizes?.disconnect();
        views?.disconnect();
      });
    });
  }

  /** Where the number is on the dial, from 0 to 1. */
  protected share(cut: number) {
    return (cut - 1) / (this.step().play.search.to - 2);
  }
  /** What happens under one caption is one dot, however many lights go out. */
  protected shot(step: number) {
    const steps = this.steps();
    return steps.filter(({ caption }, n) => n && n <= step && caption !== steps[n - 1]!.caption)
      .length;
  }
  protected t(key: AwakeMessageKey) {
    return awakeText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
