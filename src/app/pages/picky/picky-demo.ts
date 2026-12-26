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
import { seeded } from '../../core/random';
import { demoFilm } from '../../shared/demo-film';
import { PickySign } from './picky-art';
import { FLY, type Meal, needsOfTask, type PickyFrame, SERVES } from './picky-frame';
import { clear, everybody, feed, name, type PickyPlay, startPlay, whoEats } from './picky-game';
import { pickyLayout, project } from './picky-layout';
import { LOOKS } from './picky-looks';
import { pickyText, type PickyMessageKey } from './picky-messages';
import { TOY_NAMES as NAMES } from '../../shared/toys/toy-names';
import { PickyPlate, platesFor } from './picky-plate';
import { PickyScene } from './picky-scene';
import {
  type Eaters,
  eatersOf,
  openTask,
  type PickyFilm,
  type PickyTask,
  pickyStages,
} from './picky-stages';
import { type Names, type Rule, ruleKey, type ThingId } from './picky-things';
import { ruleWords, signsOf } from './picky-words';

/** One picture of a film. */
export interface DemoStep {
  readonly caption: PickyMessageKey;
  readonly ms: number;
  readonly play: PickyPlay;
  /** So many of what was tried lie on the plates in the desk. */
  readonly seen: number;
  readonly meal: Meal | null;
  readonly look: readonly ThingId[];
  readonly chosen: number | null;
  /** The answers are there, and one of them was right. */
  readonly answers: boolean;
  readonly right: boolean;
  readonly finger?: { readonly on: 'thing' | 'plate' | 'answer'; readonly n: number };
}

const table = (
  names: Names,
  kind: PickyTask['kind'],
  rules: readonly Rule[],
  cards: readonly (readonly Rule[])[],
  shown: readonly ThingId[],
  things: readonly ThingId[],
  bites = 0,
): PickyTask => ({
  kind,
  rules,
  cards,
  shown: shown.map((id) => ({ id, who: eatersOf(rules, id, names) })),
  things,
  bites,
  words: false,
  names,
});
/** The small tables of the films. Each film plays the game itself at one of them. */
export function demoTask(kind: PickyFilm, names: Names): PickyTask {
  switch (kind) {
    case 'taste':
      return table(
        names,
        'taste',
        [['red']],
        [[['wheels'], ['red'], ['wear']]],
        ['strawberry', 'firetruck', 'bus'],
        ['cherries', 'frog', 'scarf', 'jeans'],
      );
    case 'bites':
      return table(
        names,
        'bites',
        [['animal']],
        [[['red'], ['wheels'], ['animal'], ['music']]],
        [],
        ['tractor', 'ladybird', 'trumpet', 'dog', 'lemon'],
        2,
      );
    case 'not':
      return table(
        names,
        'taste',
        [['not:red']],
        [[['red'], ['not:red'], ['not:wheels']]],
        ['bus', 'frog', 'firetruck'],
        ['strawberry', 'jeans', 'banana', 'scarf'],
      );
    case 'last':
      return table(
        names,
        'last',
        [['animal']],
        [[]],
        ['ladybird', 'canary', 'parrot', 'plane', 'lemon', 'bike'],
        ['kite', 'guitar', 'dog', 'apple'],
      );
    case 'share':
      return table(
        names,
        'bites',
        [['red'], ['food']],
        [
          [['wear'], ['red'], ['wheels']],
          [['food'], ['yellow'], ['blue']],
        ],
        [],
        ['jeans', 'bus', 'strawberry', 'candle', 'lemon'],
        2,
      );
    case 'three':
      return table(
        names,
        'two',
        [['blue'], ['wheels'], ['food']],
        [
          [['music'], ['blue'], ['red']],
          [['wheels'], ['green'], ['flies']],
          [['yellow'], ['wear'], ['food']],
        ],
        ['jeans', 'tractor', 'banana', 'candle'],
        ['pear', 'socks', 'table', 'bus'],
      );
    case 'either':
      return table(
        names,
        'taste',
        [['either:wheels/food']],
        [[['wheels'], ['either:wheels/food'], ['food']]],
        ['bike', 'banana', 'candle'],
        ['tractor', 'guitar', 'cherries', 'socks'],
      );
    case 'two':
      return table(
        names,
        'two',
        [['red'], ['food']],
        [
          [['wear'], ['red'], ['wheels']],
          [['food'], ['yellow'], ['blue']],
        ],
        ['scarf', 'cherries', 'banana', 'bike'],
        ['strawberry', 'lemon', 'firetruck', 'jeans'],
      );
    case 'double':
      return table(
        names,
        'taste',
        [['red', 'food']],
        [[['red'], ['red', 'food'], ['food']]],
        ['strawberry', 'cherries', 'firetruck'],
        ['lemon', 'apple', 'scarf', 'tomato'],
      );
    case 'letter':
    case 'long': {
      // Every language has its own words, so this table is made like those of the level.
      const [part] = pickyStages.find(({ film }) => film === kind)!.parts;
      return openTask({ ...part!, things: 5, cards: 3 }, names, seeded(7));
    }
  }
}

export function demoSteps(kind: PickyFilm, names: Names): readonly DemoStep[] {
  const steps: DemoStep[] = [];
  const task = demoTask(kind, names);
  let play = startPlay(task);
  let seen = play.served.length;
  let meals = 0;
  let chosen: number | null = null;
  let answers = task.kind === 'bites';
  const show = (caption: PickyMessageKey, ms: number, more: Partial<DemoStep> = {}) =>
    steps.push({
      caption,
      ms,
      play,
      seen,
      meal: null,
      look: [],
      chosen,
      answers,
      right: false,
      ...more,
    });
  const at = (id: ThingId) => play.table.indexOf(id);
  const eats = (caption: PickyMessageKey, place: number, to: Eaters) => {
    const id = play.table[place]!;
    const fed = feed(play, place, to)!;
    const meal: Meal = { n: ++meals, id, place, to, who: fed.served.who };
    play = fed.play;
    chosen = null;
    show(caption, FLY * 1000, { meal });
    seen = play.served.length;
    show(caption, (SERVES - FLY) * 1000 + 450, { meal });
  };
  const tries = (caption: PickyMessageKey, place: number) => {
    show(caption, 650, { finger: { on: 'thing', n: place } });
    eats(caption, place, everybody(play));
  };
  const plates = platesFor(task).map(({ who }) => who);
  const gives = (caption: PickyMessageKey, id: ThingId) => {
    chosen = at(id);
    show(caption, 500, { finger: { on: 'thing', n: at(id) } });
    const to = whoEats(play, id);
    show(caption, 550, { finger: { on: 'plate', n: plates.indexOf(to) } });
    eats(caption, at(id), to);
  };
  const clears = (caption: PickyMessageKey) => {
    if (play.table.every((id) => id === null)) return;
    play = clear(play);
    seen = play.served.length;
    show(caption, 700);
  };
  const says = (caption: PickyMessageKey, last = true) => {
    const rule = task.rules[play.named]!;
    const n = task.cards[play.named]!.findIndex((one) => ruleKey(one) === ruleKey(rule));
    answers = true;
    show(caption, 900);
    show(caption, 800, { finger: { on: 'answer', n } });
    play = name(play, rule).play;
    show(last ? 'capRight' : caption, last ? 2200 : 1200, { right: true });
  };
  /** Everything on the table that somebody eats, or that nobody does. */
  const some = (liked: boolean) =>
    play.table.flatMap((id, place) => (id && !!whoEats(play, id) === liked ? [place] : []));
  const yum = task.shown.filter(({ who }) => who).map(({ id }) => id);
  const bah = task.shown.filter(({ who }) => !who).map(({ id }) => id);
  switch (kind) {
    case 'taste':
      show('capBefore', 2200);
      show('capSame', 2000, { look: yum });
      tries('capTry', some(true)[0]!);
      tries('capTry', some(false)[0]!);
      tries('capTry', some(true)[0]!);
      show('capAll', 900);
      clears('capAll');
      says('capName');
      break;
    case 'bites':
      show('capOnly', 1900);
      tries('capHalf', at('ladybird'));
      show('capOut', 1700, { look: ['ladybird'], finger: { on: 'answer', n: 1 } });
      tries('capHalf', at('dog'));
      says('capLeft');
      break;
    case 'two':
      show('capTwo', 1600);
      plates.forEach((_, n) => show('capPlates', 750, { finger: { on: 'plate', n } }));
      for (const id of ['strawberry', 'lemon', 'firetruck', 'jeans'] as const) gives('capWho', id);
      says('capEach', false);
      says('capEach');
      break;
    case 'three':
      show('capThree', 1600);
      plates.forEach((_, n) => show('capThreePlates', 750, { finger: { on: 'plate', n } }));
      for (const id of ['socks', 'bus', 'pear', 'table'] as const) gives('capWho', id);
      for (const last of [false, false, true]) says('capEach', last);
      break;
    case 'share':
      show('capShare', 1900);
      tries('capHalf', at('jeans'));
      show('capOut', 1700, { look: ['jeans'], finger: { on: 'answer', n: 0 } });
      tries('capHalf', at('strawberry'));
      says('capEach', false);
      says('capEach');
      break;
    case 'not':
      show('capNotEats', 2000, { look: yum });
      show('capNotBut', 2000, { look: bah });
      tries('capTry', at('banana'));
      tries('capTry', at('scarf'));
      tries('capTry', at('jeans'));
      clears('capAll');
      says('capName');
      break;
    case 'last':
      show('capSingle', 1900);
      show('capSame', 2200, { look: yum });
      show('capSingleBut', 2400, { look: ['plane'] });
      show('capSingleSo', 1800);
      show('capSingleSo', 700, { finger: { on: 'thing', n: at('dog') } });
      eats('capSingleSo', at('dog'), 1);
      show('capRight', 2200, { right: true });
      break;
    case 'either':
      show('capEitherOne', 2000, { look: ['bike'] });
      show('capEitherOther', 2000, { look: ['banana'] });
      show('capEitherSo', 2000, { look: yum });
      for (const id of ['cherries', 'tractor'] as const) tries('capTry', at(id));
      clears('capAll');
      says('capName');
      break;
    case 'double':
      show('capDouble', 2000, { look: yum });
      show('capDoubleToo', 2200, { look: bah });
      show('capAtOnce', 2200, { look: yum });
      for (let n = 0; n < 2; n++) tries('capTry', some(true)[0]!);
      clears('capAll');
      says('capName');
      break;
    case 'letter':
    case 'long':
      show('capWords', 1900);
      show(kind === 'long' ? 'capCount' : 'capLetter', 2400, { look: yum });
      while (some(true).length) tries('capTry', some(true)[0]!);
      clears('capAll');
      says('capName');
      break;
  }
  return steps;
}

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 560, height: 420 } as const;
/** The table takes the upper part, the plates the lower one. */
export const SCENE_HIGH = 304;
const GUESTS = [0, 1, 2];

export function demoFrame({ play, meal, chosen, right }: DemoStep): PickyFrame {
  const { task } = play;
  return {
    game: 1,
    guests: GUESTS.slice(0, task.rules.length),
    table: play.table,
    cards: task.kind === 'bites' ? task.cards[0]!.length : 0,
    words: task.words,
    meal,
    chosen,
    cursor: null,
    help: null,
    asked: right ? play.named - 1 : task.kind === 'bites' && task.rules.length > 1 ? 0 : null,
    bells: 0,
    near: null,
    mood: right ? 'glad' : 'play',
    whole: true,
  };
}

const SUMMARY: Readonly<Record<PickyFilm, PickyMessageKey>> = {
  taste: 'summaryTaste',
  not: 'summaryNot',
  last: 'summarySingle',
  share: 'summaryShare',
  three: 'summaryThree',
  either: 'summaryEither',
  long: 'summaryLong',
  bites: 'summaryBites',
  two: 'summaryTwo',
  double: 'summaryDouble',
  letter: 'summaryLetter',
};

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-picky-demo',
  imports: [FilmCaption, FilmControls, PickyPlate, PickyScene, PickySign],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-picky-scene [frame]="frame()" [width]="stage.width" [height]="sceneHigh" />
        @if (task().words) {
          @for (one of words(); track one.name) {
            <span class="word" [style.left.px]="one.x" [style.top.px]="one.y">{{ one.name }}</span>
          }
        }
        @if (step().answers) {
          @for (one of answers(); track one.words) {
            <span
              class="answer"
              [class.right]="one.right"
              [style.left.px]="one.x"
              [style.top.px]="one.y"
              [style.width.px]="one.w"
              [style.height.px]="one.h"
            >
              <span class="signs">
                @for (taste of one.signs; track taste) {
                  <app-picky-sign [taste]="taste" />
                }
              </span>
              <span>{{ one.words }}</span>
            </span>
          }
        }
        <div class="desk" [class.four]="plates().length > 2">
          @for (one of plates(); track one.kind) {
            <app-picky-plate
              [kind]="one.kind"
              [looks]="guests"
              [name]="one.name"
              [things]="one.things"
              [lit]="step().look"
              [words]="task().words"
            />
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
  styleUrl: './picky-demo.css',
})
export class PickyDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<PickyFilm>();

  protected readonly stage = STAGE;
  protected readonly sceneHigh = SCENE_HIGH;
  protected readonly guests = GUESTS;
  private readonly names = computed(() => NAMES[this.i.locale()]);
  protected readonly steps = computed(() => demoSteps(this.kind(), this.names()));
  protected readonly task = computed(() => this.steps()[0]!.play.task);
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
  protected readonly answers = computed(() => {
    const { play, right } = this.step();
    const monster = Math.min(play.named - (right ? 1 : 0), play.task.rules.length - 1);
    return play.task.cards[monster]!.map((rule, n) => ({
      signs: signsOf(rule),
      words: ruleWords(this.i.locale(), rule),
      right: right && ruleKey(rule) === ruleKey(play.task.rules[monster]!),
      ...this.layout().cards[n]!,
    }));
  });
  protected readonly words = computed(() =>
    this.step().play.table.flatMap((id, n) =>
      id ? [{ name: this.names()[id], ...project(this.layout(), this.layout().places[n]!) }] : [],
    ),
  );
  protected readonly plates = computed(() => {
    const { play, seen } = this.step();
    return platesFor(play.task).map(({ kind, who, guest, words }) => ({
      kind,
      name: guest === undefined ? this.t(words!) : LOOKS[GUESTS[guest]!]!.name,
      things: play.served
        .slice(0, seen)
        .filter((served) => served.who === who)
        .map(({ id }) => ({ id, name: this.names()[id] })),
    }));
  });

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  private readonly layout = computed(() =>
    pickyLayout(STAGE.width, SCENE_HIGH, needsOfTask(this.task(), false, true)),
  );
  protected readonly finger = computed(() => {
    const { finger } = this.step();
    const place = (x: number, y: number) => `${x - 15}px ${y}px`;
    if (!finger) return place(STAGE.width - 40, STAGE.height + 30);
    const { on, n } = finger;
    if (on === 'plate') return place(((n + 0.5) / 4) * STAGE.width, SCENE_HIGH + 56);
    if (on === 'answer') {
      const { x, y, w, h } = this.layout().cards[n]!;
      return place(x + w * 0.7, y + h * 0.6);
    }
    const { x, y } = project(this.layout(), this.layout().places[n]!);
    return place(x, y + 6);
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Another kind of level: its film starts from the first picture.
    let seen: PickyFilm | null = null;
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

  /** What happens under one caption is one dot, however much happens. */
  protected shot(step: number) {
    const steps = this.steps();
    return steps.filter(({ caption }, n) => n && n <= step && caption !== steps[n - 1]!.caption)
      .length;
  }
  protected t(key: PickyMessageKey) {
    return pickyText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
