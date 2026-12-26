import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { DragonFace, FilmCaption, FilmControls } from '@feenland/ui';
import { DRAGONS } from '../../core/dragons/dragons';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { demoFilm } from '../../shared/demo-film';
import { SuitcaseCaseArt } from './suitcase-case-art';
import type { SuitcaseStage } from './suitcase-levels';
import { type SuitcaseMessageKey, suitcaseText } from './suitcase-messages';
import { ThingPicture } from './suitcase-thing-picture';

/** The film's things: two or three go on the list, the others wait for their turn. */
const THINGS = ['sunhat', 'ball', 'key', 'duck'] as const;
/** `left` and `right`: two things held up side by side. */
type Place = 'shelf' | 'shown' | 'left' | 'right' | 'case';

/** What the film has to show of a trip's rules. */
export type DemoRules = Pick<
  SuitcaseStage,
  'way' | 'step' | 'staysHome' | 'fresh' | 'others' | 'swaps'
>;

/** One picture of the film. */
export interface DemoStep {
  readonly caption: SuitcaseMessageKey;
  readonly ms: number;
  /** Where each thing is. */
  readonly at: readonly Place[];
  /** What the places above count, by index: the list so far, or what is to be packed instead. */
  readonly list: readonly number[];
  readonly open: boolean;
  /** The thing under the finger, by index. */
  readonly tap: number | null;
  readonly sneeze: boolean;
  /** The sign beside the case: a house, an arrow, two arrows, or a crossed-out case. */
  readonly sign: 'home' | 'back' | 'swap' | 'others' | null;
  /** How many places of the list are filled in the row above. */
  readonly filled: number;
}

/**
 * The film: two things go in, ah-choo!, and both go back in order. Every rule of the trip gets
 * its own picture: a thing that stays at home, two things that change places, the arrow that
 * turns the list round, two new things at a time, or an empty case and a whole new list. Where
 * everything else is to be packed, the finger leaves those two alone and taps the others.
 */
export function demoSteps(rules: DemoRules): readonly DemoStep[] {
  const steps: DemoStep[] = [];
  const where: Place[] = Array.from({ length: demoThings(rules).length }, () => 'shelf');
  let list: readonly number[] = [];
  const shoot = (
    caption: SuitcaseMessageKey,
    ms: number,
    more: Partial<Pick<DemoStep, 'open' | 'tap' | 'sneeze' | 'sign' | 'filled'>> = {},
  ) =>
    steps.push({
      caption,
      ms,
      at: [...where],
      list,
      open: true,
      tap: null,
      sneeze: false,
      sign: null,
      filled: 0,
      ...more,
    });
  const add = (caption: SuitcaseMessageKey, thing: number) => {
    where[thing] = 'shown';
    shoot(caption, 1300);
    where[thing] = 'case';
    list = [...list, thing];
    shoot(caption, 750);
  };

  shoot('filmAdd', 700);
  add('filmAdd', 0);
  add('filmAdd', 1);
  // With three on the list a swap cannot look like packing backwards.
  if (rules.swaps) add('filmAdd', 2);
  if (rules.staysHome) {
    where[0] = 'shown';
    shoot('filmHome', 1800, { sign: 'home' });
    where[0] = 'shelf';
    list = [1];
    shoot('filmHome', 900, { sign: 'home' });
    add('filmHome', 2);
  }
  if (rules.swaps) {
    where[0] = 'left';
    where[1] = 'right';
    shoot('filmSwap', 1500, { sign: 'swap' });
    where[0] = 'right';
    where[1] = 'left';
    list = [1, 0, 2];
    shoot('filmSwap', 1700, { sign: 'swap' });
    where[0] = where[1] = 'case';
    shoot('filmSwap', 700, { sign: 'swap' });
  }
  where.fill('shelf');
  if (rules.others) list = [2, 3];
  shoot('filmSneeze', 1700, { sneeze: true });

  const back = rules.way !== 'there';
  // On the trips where it can be either way the film shows the arrow that points back.
  const sign = rules.others ? 'others' : rules.way === 'either' ? 'back' : null;
  const caption = rules.others
    ? 'filmOthers'
    : rules.swaps
      ? 'filmSwapPack'
      : rules.way === 'either'
        ? 'filmWay'
        : rules.way === 'back'
          ? 'filmBack'
          : 'filmPack';
  if (sign) shoot(caption, 1500, { sign });
  (back ? [...list].reverse() : list).forEach((thing, filled) => {
    shoot(caption, 1150, { tap: thing, filled, sign });
    where[thing] = 'case';
    shoot(caption, 900, { tap: thing, filled: filled + 1, sign });
  });

  const last = where.length - 1;
  const filled = list.length;
  if (rules.others) {
    where.fill('case');
    shoot('filmAlong', 1400, { filled });
    shoot('filmAlong', 1300, { open: false, filled });
  } else if (rules.fresh) {
    shoot('filmFresh', 1300, { open: false, filled });
    where.fill('shelf');
    list = [];
    shoot('filmFresh', 1100);
    where[last] = 'shown';
    shoot('filmFresh', 1300);
  } else if (rules.step === 2) {
    shoot('filmPairs', 1300, { open: false, filled });
    add('filmPairs', last - 1);
    add('filmPairs', last);
  } else {
    shoot('filmDone', 1600, { open: false, filled });
    where[last] = 'shown';
    shoot('filmDone', 1000);
  }
  return steps;
}

/** Three things tell most films; a fourth is there when a rule needs one more. */
export function demoThings(rules: DemoRules): readonly (typeof THINGS)[number][] {
  const four = rules.staysHome || rules.step === 2 || rules.others || rules.swaps;
  return THINGS.slice(0, four ? 4 : 3);
}

/**
 * How to play, as a short film made of the game's own pictures: two things go in, the dragon
 * sneezes them out, a finger taps them back in order. The row of places above shows whose turn
 * it is. Under calm motion it is a row of stills the child steps through.
 */
@Component({
  selector: 'app-suitcase-demo',
  imports: [DragonFace, FilmCaption, FilmControls, SuitcaseCaseArt, ThingPicture],
  template: `
    <div class="film" [class.has-four]="things().length > 3" aria-hidden="true">
      <ol class="places" [class.is-long]="places().length > 2">
        @for (place of places(); track $index) {
          <li [class.is-filled]="place.filled">
            @if (place.filled) {
              <app-thing-picture [thing]="place.thing" />
            } @else {
              {{ rules().others ? '?' : $index + 1 }}
            }
          </li>
        }
      </ol>
      <app-suitcase-case-art class="case" [open]="shot().open" />
      <ui-dragon-face class="dragon" [class.is-sneezing]="shot().sneeze" [colors]="dragon" />
      @if (shot().sneeze) {
        <span class="puff"></span>
      }
      <span class="board"></span>
      @for (thing of things(); track thing) {
        <app-thing-picture
          class="thing"
          [class]="'at-' + shot().at[$index]"
          [style.--n]="$index"
          [thing]="thing"
        />
      }
      @if (shot().sign; as sign) {
        <svg class="sign" viewBox="0 0 48 34">
          <rect x="1.5" y="1.5" width="45" height="31" rx="7" />
          @if (sign === 'home') {
            <path class="mark" d="M12 18 24 8l12 10M16 16v11h16V16" />
          } @else if (sign === 'swap') {
            <path class="arrow" d="M17 7v6h14V7l9 10-9 10v-6H17v6L8 17z" />
          } @else if (sign === 'others') {
            <path class="luggage" d="M12 13h24v14H12zM20 13V8h8v5" />
            <path class="strike" d="M10 29 38 6" />
          } @else {
            <path class="arrow" d="M40 13H22V7L9 17l13 10v-6h18z" />
          }
        </svg>
      }
      <svg
        class="finger"
        [class.is-away]="shot().tap === null"
        [style.--n]="shot().tap ?? 1"
        viewBox="0 0 24 30"
      >
        <path
          d="M9 2a3 3 0 0 1 3 3v8l7 2q3 1 2.5 4l-1.5 6q-1 4-5 4h-4q-3 0-5-3l-5-7q-1.5-3 1.5-3.5 2 0 3.5 2V5a3 3 0 0 1 3-3z"
        />
      </svg>
    </div>
    <p class="caption" aria-hidden="true">
      <ui-film-caption [text]="t(shot().caption)" [all]="captions()" />
    </p>
    <ui-film-controls
      [count]="chapters()"
      [current]="chapter()"
      [playing]="playing()"
      [playLabel]="t('demoPlay')"
      [pauseLabel]="t('demoPause')"
      (toggle)="toggle()"
    />
    <p class="sr-only">{{ summary() }}</p>
  `,
  styleUrl: './suitcase-demo.css',
})
export class SuitcaseDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly view = inject(DOCUMENT).defaultView;
  readonly rules = input.required<DemoRules>();

  protected readonly things = computed(() => demoThings(this.rules()));
  protected readonly dragon = DRAGONS[0];
  protected readonly steps = computed(() => demoSteps(this.rules()));
  private readonly reduced = signal(false);
  private readonly calm = computed(() => this.motion.calm() || this.reduced());
  private readonly player = demoFilm(() => this.steps().map((one) => one.ms), { autoplay: false });
  /** Under calm motion the film is a row of stills: this is the one on screen. */
  private readonly still = signal(0);
  protected readonly playing = computed(() => !this.calm() && this.player.playing());
  protected readonly shown = computed(() =>
    Math.min(this.calm() ? this.still() : this.player.step(), this.steps().length - 1),
  );
  protected readonly shot = computed(() => this.steps()[this.shown()]);
  /** Every caption, so the box holds the tallest one and the page never moves. */
  protected readonly captions = computed(() => this.steps().map((one) => this.t(one.caption)));
  protected readonly chapters = computed(
    () => new Set(this.steps().map((one) => one.caption)).size,
  );
  /** What the numbers under the film count: pack, sneeze, pack again, one more thing. */
  protected readonly chapter = computed(() => {
    const seen = this.steps()
      .slice(0, this.shown() + 1)
      .map((one) => one.caption);
    return new Set(seen).size;
  });
  /** The places of the list: filled from the back when packing backwards. */
  protected readonly places = computed(() => {
    const { filled, list } = this.shot();
    const back = this.rules().way !== 'there';
    return Array.from({ length: Math.max(2, list.length) }, (_, index) => ({
      thing: THINGS[list[index] ?? 0],
      filled: back ? index >= 2 - filled && index < 2 : index < filled,
    }));
  });
  /** The film in words: how it goes, then the trip's own rules. */
  protected readonly summary = computed(() => {
    const { way, step, staysHome, fresh, others, swaps } = this.rules();
    if (others) return this.t('filmSummaryOthers');
    const words: SuitcaseMessageKey[] = [way === 'there' ? 'filmSummary' : 'filmSummaryBack'];
    if (swaps) words.push('filmSwap', 'filmSwapPack');
    if (staysHome) words.push('filmHome');
    if (way === 'either') words.push('filmWay');
    if (step === 2) words.push('filmPairs');
    if (fresh) words.push('filmFresh');
    return words.map((key) => this.t(key)).join(' ');
  });

  constructor() {
    let seen: DemoRules | null = null;
    effect(() => {
      const rules = this.rules();
      if (seen !== null && seen !== rules)
        untracked(() => {
          this.still.set(0);
          if (!this.calm()) this.player.replayFrom(0);
        });
      seen = rules;
    });
    effect(() => {
      if (!this.calm()) return;
      untracked(() => {
        if (!this.player.playing()) return;
        this.still.set(this.player.step());
        this.player.toggle();
      });
    });
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const query = this.view?.matchMedia?.('(prefers-reduced-motion: reduce)');
      const read = () => this.reduced.set(!!query?.matches);
      read();
      query?.addEventListener?.('change', read);
      destroyRef.onDestroy(() => query?.removeEventListener?.('change', read));
      if (!this.calm()) this.player.play();
    });
  }

  protected t(key: SuitcaseMessageKey) {
    return suitcaseText(this.i.locale(), key);
  }

  /** Pauses or plays the film; under calm motion, shows the next still. */
  protected toggle() {
    if (this.calm()) this.still.update((one) => (one + 1) % this.steps().length);
    else this.player.toggle();
  }
}
