import { Component, computed, effect, inject, input, untracked } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { MessageKey } from '../../core/messages';
import { demoFilm } from '../../shared/demo-film';

/**
 * The film's shots: rest; the finger tries the left gap, which shakes its head; it moves to the
 * middle gap, whose brick above and neighbour light up; that gap fills; the left gap's bricks
 * light up; it fills and the wall is done.
 */
/**
 * Which film: `up` adds the two bricks below an empty top brick, `down` finds a missing bottom
 * brick from the brick above and its neighbour, and `start` finds where to begin on a wall with
 * gaps above and below.
 */
export type WallDemoKind = 'up' | 'down' | 'start';

interface Film {
  readonly steps: readonly number[];
  readonly captions: readonly MessageKey[];
  readonly summary: MessageKey;
}

const FILMS: Readonly<Record<WallDemoKind, Film>> = {
  // Rest; the finger taps the empty brick; the bricks it needs light up; it fills.
  up: {
    steps: [800, 1600, 2200, 2400],
    captions: ['wallDemoGap', 'wallDemoGap', 'wallDemoAddBelow', 'wallBuilt'],
    summary: 'wallDemoSummaryUp',
  },
  down: {
    steps: [800, 1600, 2200, 2400],
    captions: ['wallDemoGap', 'wallDemoGap', 'wallDemoCountUp', 'wallBuilt'],
    summary: 'wallDemoSummaryDown',
  },
  start: {
    steps: [800, 1900, 1900, 1300, 1900, 2400],
    captions: [
      'wallDemoTitle',
      'wallDemoNotYet',
      'wallDemoThisOne',
      'wallDemoFound',
      'wallDemoNow',
      'wallBuilt',
    ],
    summary: 'wallDemoSummary',
  },
};

/**
 * A wordless film made of the game's own bricks. `start` is "Where do I start?" for the levels
 * that hide bricks above and below: the wall is made up (12 on top, 5 and 7, then ?, ? and 4),
 * never the wall on screen, so it shows how to find a starting brick without giving an answer
 * away. `up` and `down` show the top two rows of the same made-up wall with one gap, for the
 * start screen of the levels that add up or find a missing bottom brick.
 */
@Component({
  selector: 'app-wall-start-demo',
  template: `
    <div class="film" [attr.data-kind]="kind()" [attr.data-step]="step()" aria-hidden="true">
      <div class="wall">
        @switch (kind()) {
          @case ('up') {
            <span class="brick gap top">{{ step() >= 3 ? 12 : '?' }}</span>
            <span class="brick mid-left">5</span>
            <span class="brick mid-right">7</span>
          }
          @case ('down') {
            <span class="brick top">12</span>
            <span class="brick mid-left">5</span>
            <span class="brick gap mid-right">{{ step() >= 3 ? 7 : '?' }}</span>
          }
          @default {
            <span class="brick top">12</span>
            <span class="brick mid-left">5</span>
            <span class="brick mid-right">7</span>
            <span class="brick gap left">{{ step() >= 5 ? 2 : '?' }}</span>
            <span class="brick gap middle">{{ step() >= 3 ? 3 : '?' }}</span>
            <span class="brick right">4</span>
          }
        }
      </div>
      <svg class="finger" viewBox="0 0 40 50">
        <path
          d="M15 25V7a4.5 4.5 0 0 1 9 0v13l9.5 2.2A5 5 0 0 1 37 27.6L35 40a9 9 0 0 1-9 7.5h-8.6a9 9 0 0 1-7.3-3.8L4 35.4a4 4 0 0 1 6-5.2l5 4.3z"
        />
      </svg>
    </div>
    <p class="caption" aria-hidden="true">{{ i.t(caption()) }}</p>
    <div class="controls">
      <ol class="steps" aria-hidden="true">
        @for (n of shots(); track n) {
          <li [class.on]="step() === n" [class.done]="step() > n">{{ n }}</li>
        }
      </ol>
      <button
        type="button"
        class="replay"
        [attr.aria-label]="i.t(playing() ? 'wallDemoPause' : 'wallDemoReplay')"
        [title]="i.t(playing() ? 'wallDemoPause' : 'wallDemoReplay')"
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
    <p class="sr-only">{{ i.t(film().summary) }}</p>
  `,
  styleUrl: './wall-start-demo.css',
})
export class WallStartDemo {
  protected readonly i = inject(LocaleService);
  readonly kind = input<WallDemoKind>('start');
  protected readonly film = computed(() => FILMS[this.kind()]);
  private readonly player = demoFilm(() => this.film().steps);
  protected readonly step = this.player.step;
  protected readonly playing = this.player.playing;
  protected readonly caption = computed(
    () => this.film().captions[this.step()] ?? this.film().captions[0]!,
  );
  /** One numbered dot per shot after the opening rest. */
  protected readonly shots = computed(() =>
    Array.from({ length: this.film().steps.length - 1 }, (_, index) => index + 1),
  );

  constructor() {
    // A new level on the start screen can bring another film: play it from the start.
    let shown: WallDemoKind | undefined;
    effect(() => {
      const kind = this.kind();
      if (shown !== undefined && shown !== kind) untracked(() => this.player.replayFrom(0));
      shown = kind;
    });
  }

  protected toggle() {
    this.player.toggle();
  }
}
