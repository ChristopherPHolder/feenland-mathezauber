import { Component, computed, inject, input } from '@angular/core';
import { FilmCaption } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { demoFilm } from '../../shared/demo-film';
import { LockDial } from './lock-dial';
import { LockFrame } from './lock-frame';
import { lockText, LockMessageKey } from './lock-messages';
import { Spell, spellText } from './lock-puzzles';

interface Shot {
  readonly caption: LockMessageKey;
  readonly ms: number;
  /** Where Pip sits. */
  readonly value: number;
  /** The spell button the finger taps in this shot, by its place in the row. */
  readonly tap?: number;
  /** Planning film: how many spells lie on the scroll. */
  readonly planned?: number;
  /** Planning film: the cast button glows. */
  readonly cast?: boolean;
  readonly opened?: boolean;
}

interface Film {
  readonly max: number;
  readonly start: number;
  readonly target: number;
  readonly spells: readonly Spell[];
  /** The spells hopped, in order, by their place in the row. */
  readonly route: readonly number[];
  readonly shots: readonly Shot[];
  readonly summary: LockMessageKey;
}

const plus = (n: number): Spell => ({ op: '+', n });
const minus = (n: number): Spell => ({ op: '−', n });
const times = (n: number): Spell => ({ op: '×', n });

/**
 * A made-up dial, never one from a level (no level runs to 30): Pip hops +5 +5 −1 from 2 to 11,
 * one tap at a time.
 */
const HOP_FILM: Film = {
  max: 30,
  start: 2,
  target: 11,
  spells: [plus(5), plus(1), minus(1)],
  route: [0, 0, 2],
  shots: [
    { caption: 'demoGoal', ms: 1500, value: 2 },
    { caption: 'demoTap', ms: 1200, value: 7, tap: 0 },
    { caption: 'demoTap', ms: 1200, value: 12, tap: 0 },
    { caption: 'demoTap', ms: 1300, value: 11, tap: 2 },
    { caption: 'demoOpen', ms: 2200, value: 11, opened: true },
  ],
  summary: 'demoSummaryHop',
};

/**
 * The planning levels' film, on its own made-up dial: ×2 ×2 +1 go on the scroll first, then one
 * cast hops Pip from 3 to 6, 12 and 13.
 */
const PLAN_FILM: Film = {
  max: 30,
  start: 3,
  target: 13,
  spells: [times(2), plus(1), minus(1)],
  route: [0, 0, 1],
  shots: [
    { caption: 'demoGoal', ms: 1500, value: 3 },
    { caption: 'demoPlan', ms: 1000, value: 3, tap: 0, planned: 1 },
    { caption: 'demoPlan', ms: 1000, value: 3, tap: 0, planned: 2 },
    { caption: 'demoPlan', ms: 1200, value: 3, tap: 1, planned: 3 },
    { caption: 'demoCast', ms: 800, value: 6, planned: 3, cast: true },
    { caption: 'demoCast', ms: 800, value: 12, planned: 3, cast: true },
    { caption: 'demoCast', ms: 900, value: 13, planned: 3, cast: true },
    { caption: 'demoOpen', ms: 2200, value: 13, planned: 3, opened: true },
  ],
  summary: 'demoSummaryPlan',
};

/**
 * A tiny "how to play" film made from the game's own dial, with made-up numbers: a finger taps
 * hop spells and Pip hops onto the keyhole until the chest opens; on the planning levels the
 * spells go on a scroll first and one cast hops them all. It plays once and waits on the last
 * picture; the button plays it again or pauses it.
 */
@Component({
  selector: 'app-lock-demo',
  imports: [FilmCaption, LockDial],
  styleUrl: './lock-demo.css',
  template: `
    <div class="film" [class.opened]="shot().opened" aria-hidden="true">
      <app-lock-dial class="demo-dial" [frame]="frame()" />
      @if (plan()) {
        <ol class="demo-scroll">
          @for (spell of film().route; track $index) {
            <li [attr.data-op]="$index < planned() ? film().spells[spell].op : null">
              {{ $index < planned() ? text(film().spells[spell]) : '' }}
            </li>
          }
          <li class="demo-cast" [class.on]="shot().cast">{{ t('castPlan') }}</li>
        </ol>
      }
      <div class="demo-spells">
        @for (spell of film().spells; track $index) {
          <span class="demo-spell" [attr.data-op]="spell.op" [class.tap]="shot().tap === $index">{{
            text(spell)
          }}</span>
        }
      </div>
    </div>
    <div class="controls">
      <ol class="steps" aria-hidden="true">
        @for (n of numbers(); track n) {
          <li [class.on]="step() === n" [class.done]="step() > n">{{ n }}</li>
        }
      </ol>
      <button
        type="button"
        class="replay"
        [attr.aria-label]="t(playing() ? 'demoPause' : 'demoReplay')"
        [title]="t(playing() ? 'demoPause' : 'demoReplay')"
        (click)="toggle()"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          @if (playing()) {
            <path d="M8 5v14M16 5v14" />
          } @else {
            <path d="M7 4v16l13-8z" />
          }
        </svg>
      </button>
    </div>
    <p class="caption" aria-hidden="true">
      <ui-film-caption [text]="t(shot().caption)" [all]="captions()" />
    </p>
    <p class="sr-only">{{ t(film().summary) }}</p>
  `,
})
export class LockDemo {
  private readonly i = inject(LocaleService);
  /** The planning levels show the scroll-and-cast film. */
  readonly plan = input(false);

  protected readonly film = computed(() => (this.plan() ? PLAN_FILM : HOP_FILM));
  private readonly player = demoFilm(() => this.film().shots.map((shot) => shot.ms));
  protected readonly step = this.player.step;
  protected readonly playing = this.player.playing;
  protected readonly shot = computed(() => {
    const shots = this.film().shots;
    return shots[Math.min(this.step(), shots.length - 1)];
  });
  /** Every caption, so the box can hold the tallest one and the page never moves. */
  protected readonly captions = computed(() =>
    this.film().shots.map((shot) => this.t(shot.caption)),
  );
  protected readonly planned = computed(() => this.shot().planned ?? 0);
  protected readonly numbers = computed(() =>
    this.film()
      .shots.map((_, index) => index)
      .slice(1),
  );
  protected readonly frame = computed<LockFrame>(() => {
    const film = this.film();
    const shot = this.shot();
    return {
      lock: 0,
      max: film.max,
      start: film.start,
      target: film.target,
      value: shot.value,
      thorns: [],
      gem: null,
      opened: !!shot.opened,
      big: false,
      fever: false,
      crystal: 'none',
      time: null,
      hops: this.step(),
      pricks: 0,
      gems: 0,
    };
  });

  protected text = spellText;

  protected t(key: LockMessageKey) {
    return lockText(this.i.locale(), key);
  }

  protected toggle() {
    this.player.toggle();
  }
}
