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
import { type SuitcaseMessageKey, suitcaseText } from './suitcase-messages';
import { ThingPicture } from './suitcase-thing-picture';

/** The film's three things: two go on the list, the third comes along at the end. */
const THINGS = ['sunhat', 'ball', 'key'] as const;
type Place = 'shelf' | 'shown' | 'case';

/** One picture of the film. */
export interface DemoStep {
  readonly caption: SuitcaseMessageKey;
  readonly ms: number;
  /** Where each of the three things is. */
  readonly at: readonly [Place, Place, Place];
  readonly open: boolean;
  /** The thing under the finger, by index. */
  readonly tap: number | null;
  readonly sneeze: boolean;
  /** How many places of the list are filled in the row above. */
  readonly filled: number;
}

const step = (
  caption: SuitcaseMessageKey,
  ms: number,
  at: DemoStep['at'],
  more: Partial<Pick<DemoStep, 'open' | 'tap' | 'sneeze' | 'filled'>> = {},
): DemoStep => ({ caption, ms, at, open: true, tap: null, sneeze: false, filled: 0, ...more });

/** The film: a hat, a ball, ah-choo!, and both back in order (or last one first). */
export function demoSteps(backwards: boolean): readonly DemoStep[] {
  const [first, second] = backwards ? [1, 0] : [0, 1];
  const caption = backwards ? 'filmBack' : 'filmPack';
  const once: DemoStep['at'] = backwards ? ['shelf', 'case', 'shelf'] : ['case', 'shelf', 'shelf'];
  return [
    step('filmAdd', 700, ['shelf', 'shelf', 'shelf']),
    step('filmAdd', 1300, ['shown', 'shelf', 'shelf']),
    step('filmAdd', 700, ['case', 'shelf', 'shelf']),
    step('filmAdd', 1300, ['case', 'shown', 'shelf']),
    step('filmAdd', 800, ['case', 'case', 'shelf']),
    step('filmSneeze', 1700, ['shelf', 'shelf', 'shelf'], { sneeze: true }),
    step(caption, 1200, ['shelf', 'shelf', 'shelf'], { tap: first }),
    step(caption, 900, once, { tap: first, filled: 1 }),
    step(caption, 1100, once, { tap: second, filled: 1 }),
    step(caption, 900, ['case', 'case', 'shelf'], { tap: second, filled: 2 }),
    step('filmDone', 1600, ['case', 'case', 'shelf'], { open: false, filled: 2 }),
    step('filmDone', 1000, ['case', 'case', 'shown'], { filled: 0 }),
  ];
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
    <div class="film" aria-hidden="true">
      <ol class="places">
        @for (place of places(); track $index) {
          <li [class.is-filled]="place.filled">
            @if (place.filled) {
              <app-thing-picture [thing]="place.thing" />
            } @else {
              {{ $index + 1 }}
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
      @for (thing of things; track thing) {
        <app-thing-picture
          class="thing"
          [class]="'at-' + shot().at[$index]"
          [style.--n]="$index"
          [thing]="thing"
        />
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
      [count]="4"
      [current]="chapter()"
      [playing]="playing()"
      [playLabel]="t('demoPlay')"
      [pauseLabel]="t('demoPause')"
      (toggle)="toggle()"
    />
    <p class="sr-only">{{ t(backwards() ? 'filmSummaryBack' : 'filmSummary') }}</p>
  `,
  styleUrl: './suitcase-demo.css',
})
export class SuitcaseDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly view = inject(DOCUMENT).defaultView;
  readonly backwards = input(false);

  protected readonly things = THINGS;
  protected readonly dragon = DRAGONS[0];
  protected readonly steps = computed(() => demoSteps(this.backwards()));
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
  /** What the numbers under the film count: pack, sneeze, pack again, one more thing. */
  protected readonly chapter = computed(() => {
    const seen = this.steps()
      .slice(0, this.shown() + 1)
      .map((one) => one.caption);
    return new Set(seen).size;
  });
  /** The two places of the list: filled from the back when packing backwards. */
  protected readonly places = computed(() => {
    const { filled } = this.shot();
    return [0, 1].map((index) => ({
      thing: THINGS[index],
      filled: this.backwards() ? index >= 2 - filled : index < filled,
    }));
  });

  constructor() {
    let seen: boolean | null = null;
    effect(() => {
      const backwards = this.backwards();
      if (seen !== null && seen !== backwards)
        untracked(() => {
          this.still.set(0);
          if (!this.calm()) this.player.replayFrom(0);
        });
      seen = backwards;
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
