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
import { cablesFor, switchesFor, thingsFor } from './volt-answers';
import { askText } from './volt-ask';
import type { Foot } from './volt-circuit';
import { frameOf } from './volt-frame';
import {
  connect,
  flip,
  inspect,
  choose,
  mark,
  planOf,
  power,
  put,
  startPlay,
  tapFoot,
  undo,
  unscrew,
  type VoltPlay,
} from './volt-game';
import { toScreen, voltLayout } from './volt-layout';
import { THING_NAMES, voltText, type VoltMessageKey } from './volt-messages';
import { type Dot, footAt, houseOf, switchAt } from './volt-plans';
import { VoltPlanCard } from './volt-plan-card';
import { VoltScene } from './volt-scene';
import { type FilmKind, shining, type VoltTask } from './volt-stages';
import { spotsOf } from './volt-targets';
import { VoltThing } from './volt-thing';
import { VoltWiring } from './volt-wiring';

/** One picture of a film. */
export interface DemoStep {
  readonly caption: VoltMessageKey;
  readonly ms: number;
  readonly play: VoltPlay;
  /** The switches while the current is on. */
  readonly run: readonly number[] | null;
  /** The finger is on the house, on the big button, or on a thing. */
  readonly finger: { readonly at: Dot } | 'power' | { readonly thing: number } | null;
}

const cable = (a: string, b: string) => ({ a, b });
/** A house like those of the levels, always the same one. */
export const DEMO_TASKS: Readonly<Record<FilmKind, VoltTask>> = {
  wire: { kind: 'wire', goal: 'lit', rooms: 1, spots: [], given: [] },
  switch: { kind: 'wire', goal: 'switch', rooms: 1, spots: ['left'], given: [cable('b+', 'l1b')] },
  side: { kind: 'wire', goal: 'bright', rooms: 2, spots: [], given: [cable('b-', 'l1a'), cable('b+', 'l1b')] }, // prettier-ignore
  gap: { kind: 'gap', want: 'leads', things: ['wool', 'key', 'cork'] },
  guess: { kind: 'guess', plan: 'SIDE_2_ONE', closed: [], out: [], cut: null },
  fault: { kind: 'fault', plan: 'ONE', fault: { on: 'cable', n: 0, how: 'cut' } },
  where: { kind: 'where', plan: 'SIDE_2', marks: [0, 3, 4], at: 4 },
  press: { kind: 'press', plan: 'SIDE_2_OWN', wish: [2] },
  spare: { kind: 'spare', does: 'hot', rooms: 1, spots: [], cables: [cable('b-', 'l1a'), cable('b+', 'l1b'), cable('b+', 'l1a')], at: 2 }, // prettier-ignore
  fan: { kind: 'wire', goal: 'fan', rooms: 1, spots: [], given: [], fans: [1] },
  bright: { kind: 'guess', plan: 'ALONE_LEFT', closed: [], out: [], cut: null, bright: true },
  stairs: { kind: 'wire', goal: 'stairs', rooms: 1, spots: ['left', 'room'], ways: [1, 2], given: [cable('b-', 's1c'), cable('b+', 'l1b')] }, // prettier-ignore
  night: { kind: 'wire', goal: 'night', rooms: 2, spots: ['right'], given: [cable('b-', 'l1a'), cable('b+', 'l2a')] }, // prettier-ignore
  hidden: { kind: 'hidden', plan: 'SIDE_2', cards: ['ROW_2', 'SIDE_2'] },
};

export function demoSteps(kind: FilmKind): readonly DemoStep[] {
  const steps: DemoStep[] = [];
  const task = DEMO_TASKS[kind];
  const plan = planOf(task);
  let play = startPlay(task);
  const show = (
    caption: VoltMessageKey,
    ms: number,
    finger: DemoStep['finger'] = null,
    run: DemoStep['run'] = null,
  ) =>
    // prettier-ignore
    steps.push({ caption, ms, play, finger, run });
  const on = (foot: Foot) => ({ at: footAt(houseOf(plan.rooms), plan.spots, foot, plan.ways) });
  const place = (key: string) => ({ at: spotsOf(play).find((spot) => spot.key === key)!.at });
  /** One cable, from foot to foot. */
  const lays = (a: Foot, b: Foot, first: VoltMessageKey, then: VoltMessageKey, ms: number) => {
    show(first, ms, on(a));
    play = tapFoot(play, a);
    show(then, ms, on(b));
    play = connect(play, a, b);
  };
  /** The current goes on, and the switches are tried out. */
  const powers = (caption: VoltMessageKey) => {
    show('capPower', 1000, 'power');
    const { play: after, shows } = power(play);
    play = after;
    shows.forEach((run, n) => show(caption, n === shows.length - 1 ? 2400 : 900, null, run));
  };
  switch (task.kind) {
    case 'wire':
      if (kind === 'fan') {
        show('capFanWish', 1900);
        lays('b+', 'l1a', 'capFanWish', 'capFanWish', 600);
        lays('b-', 'l1b', 'capFanWish', 'capFanWish', 600);
        powers('capFanWrong');
        play = undo(undo({ ...play, misses: 0 }));
        show('capFanSwap', 1200);
        for (const { a, b } of cablesFor(task)) lays(a, b, 'capFanSwap', 'capFanSwap', 600);
        powers('capFanRight');
        break;
      }
      if (kind === 'stairs' || kind === 'night') {
        const says = kind === 'stairs' ? 'capTwoWays' : 'capOwn';
        show(says, 1800);
        for (const { a, b } of cablesFor(task)) lays(a, b, says, says, 650);
        powers(kind === 'stairs' ? 'capStairs' : 'capNight');
        break;
      }
      cablesFor(task).forEach(({ a, b }, n) => {
        const [first, then]: readonly VoltMessageKey[] =
          kind === 'side' ? ['capOwn', 'capOwn'] : n ? ['capRest', 'capRest'] : ['capFoot', 'capOther']; // prettier-ignore
        show(first!, n ? 700 : 1100, on(a));
        play = tapFoot(play, a);
        show(then!, n ? 700 : 1100, on(b));
        play = connect(play, a, b);
      });
      show(kind === 'side' ? 'capOwn' : 'capRest', 500);
      powers(kind === 'switch' ? 'capSwitch' : kind === 'side' ? 'capBright' : 'capCircle');
      break;
    case 'gap':
      show('capThing', 1300, { thing: 0 });
      // What is wrong shows as well how the lamp tells it.
      play = { ...put(play, 'wool').play, misses: 0 };
      show('capStops', 2000);
      show('capThing', 1100, { thing: 1 });
      play = put(play, thingsFor(play)[0]!).play;
      show('capLeads', 2600);
      break;
    case 'spare':
      show('capHot', 2300);
      show('capTake', 2000, place(`c${task.at}`));
      play = inspect(play, { on: 'cable', n: task.at }).play;
      show('capCool', 2600);
      break;
    case 'hidden':
      show('capInWall', 2200);
      show('capUnscrew', 1500, place('l1'));
      play = unscrew(play, 1);
      show('capStill', 2400);
      show('capPlan', 1700, { thing: task.cards.indexOf(task.plan) });
      play = choose(play, task.plan).play;
      show('capPlan', 2400);
      break;
    case 'guess':
      if (kind === 'bright') {
        show('capShare', 2600, place('l3'));
        show('capAlone', 2200, place('l1'));
        for (const n of shining(task)) {
          show('capMarkBright', 1300, place(`l${n}`));
          play = mark(play, n);
        }
        powers('capSee');
        break;
      }
      show('capTrace', 2400);
      for (const n of shining(task)) {
        show('capMark', 1200, place(`l${n}`));
        play = mark(play, n);
      }
      show('capMark', 700);
      powers('capSee');
      break;
    case 'fault':
      show('capLook', 2200);
      show('capFault', 1500, place('c0'));
      play = inspect(play, { on: 'cable', n: 0 }).play;
      show('capMended', 2600);
      break;
    case 'where':
      show('capDark', 2400);
      show('capLetter', 1900, place(`c${task.at}`));
      play = inspect(play, { on: 'cable', n: task.at }).play;
      show('capMended', 2600);
      break;
    case 'press':
      show('capWish', 2200);
      for (const n of switchesFor(task)) {
        show('capFlip', 1200, { at: switchAt(houseOf(plan.rooms), plan.spots[n - 1]!).at });
        play = flip(play, n);
      }
      show('capFlip', 600);
      powers('capSleep');
      break;
  }
  return steps;
}

/** The film's own units: everything is laid out for this size and scaled to the box it gets. */
export const STAGE = { width: 560, height: 420 } as const;
/** The house takes the upper part, the desk the lower one. */
export const SCENE_HIGH = 322;

const SUMMARY: Readonly<Record<FilmKind, VoltMessageKey>> = {
  wire: 'filmWire',
  switch: 'filmSwitch',
  side: 'filmSide',
  gap: 'filmGap',
  guess: 'filmGuess',
  fault: 'filmFault',
  where: 'filmWhere',
  press: 'filmPress',
  spare: 'filmSpare',
  fan: 'filmFan',
  bright: 'filmBright',
  stairs: 'filmStairs',
  night: 'filmNight',
  hidden: 'filmHidden',
};
/** Another film is another house. */
const KINDS = Object.keys(SUMMARY);

/**
 * A tiny "how to play" film on the game's own flat scene, so a child sees the move instead of
 * reading about it. It plays once by itself and waits on the last picture; the round button pauses
 * it or plays it again, and it holds while it is scrolled out of view. Under calm motion it does
 * not play: the button shows the next still picture.
 */
@Component({
  selector: 'app-volt-demo',
  imports: [FilmCaption, FilmControls, VoltPlanCard, VoltScene, VoltThing, VoltWiring],
  template: `
    <div #film class="film" aria-hidden="true" [attr.data-kind]="kind()" [attr.data-step]="shown()">
      <div class="stage" [style.--k]="scale()">
        <app-volt-scene [frame]="frame()" [layout]="layout()" />
        <app-volt-wiring [frame]="frame()" [layout]="layout()" />
        <div class="desk">
          @for (one of things(); track one.id) {
            <div
              class="card"
              [class.right]="one.right"
              [class.gone]="one.gone"
              [style.left.px]="one.x"
            >
              @if (one.plan; as plan) {
                <app-volt-plan [plan]="plan" />
              } @else if (one.thing; as thing) {
                <app-volt-thing [thing]="thing" />
              }
              {{ one.name }}
            </div>
          } @empty {
            <p class="sentence">{{ sentence() }}</p>
            @if (powers()) {
              <span class="power">{{ t('power') }}</span>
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
  styleUrl: './volt-demo.css',
})
export class VoltDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<FilmKind>();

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
  protected readonly frame = computed(() => {
    const { play, run } = this.step();
    return frameOf(play, {
      number: KINDS.indexOf(this.kind()),
      run,
      mood: play.solved && (run || !this.powers()) ? 'glad' : run ? 'runs' : 'play',
    });
  });
  protected readonly powers = computed(() =>
    ['wire', 'guess', 'press'].includes(DEMO_TASKS[this.kind()].kind),
  );
  protected readonly sentence = computed(() => askText(this.i.locale(), this.step().play));
  protected readonly things = computed(() => {
    const { task, tried, struck, solved } = this.step().play;
    if (task.kind === 'hidden')
      return task.cards.map((plan, n) => ({
        id: plan as string,
        plan,
        thing: null,
        name: 'ABCD'[n]!,
        gone: false,
        right: solved && plan === task.plan,
        x: STAGE.width / 2 + (n - (task.cards.length - 1) / 2) * 164,
      }));
    if (task.kind !== 'gap') return [];
    const names = THING_NAMES[this.i.locale()];
    return task.things.map((id, n) => ({
      id: id as string,
      plan: null,
      thing: id,
      name: names[id],
      gone: struck.includes(id),
      right: tried.includes(id) && !struck.includes(id),
      x: STAGE.width / 2 + (n - (task.things.length - 1) / 2) * 164,
    }));
  });

  /** The film's box in the page, as a share of the size it is drawn for. */
  protected readonly scale = signal(1);
  private readonly film = viewChild.required<ElementRef<HTMLElement>>('film');

  protected readonly layout = computed(() =>
    voltLayout(STAGE.width, SCENE_HIGH, { rooms: this.frame().rooms, timed: false }),
  );
  protected readonly finger = computed(() => {
    const { finger } = this.step();
    const point = (x: number, y: number) => `${x - 15}px ${y}px`;
    if (!finger) return point(STAGE.width - 40, STAGE.height + 30);
    if (finger === 'power') return point(STAGE.width - 92, SCENE_HIGH + 54);
    if ('thing' in finger) return point(this.things()[finger.thing]!.x, SCENE_HIGH + 50);
    const [x, y] = toScreen(this.layout(), finger.at);
    return point(x, y + 4);
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Another kind of level: its film starts from the first picture.
    let seen: FilmKind | null = null;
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
  protected t(key: VoltMessageKey) {
    return voltText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((step) => (step + 1) % this.steps().length);
    else this.player.toggle();
  }
}
