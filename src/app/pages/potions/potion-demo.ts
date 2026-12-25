import { Component, computed, inject, input, Signal } from '@angular/core';
import { FilmCaption } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { demoFilm } from '../../shared/demo-film';
import { LIQUIDS } from './potion-frame';
import { potionText, PotionMessageKey } from './potion-messages';
import type { PotionOp } from './potion-puzzles';

/** The demo's steps: rest, tap a bottle, tap a spell, tap one more bottle, they mix, the potion brews. */
type DemoStep = 0 | 1 | 2 | 3 | 4 | 5;
const STEP_MS = [700, 1500, 1500, 1500, 1500, 2200] as const;
const CAPTIONS: Record<DemoStep, PotionMessageKey> = {
  0: 'demoBottle',
  1: 'demoBottle',
  2: 'demoSpell',
  3: 'demoSecond',
  4: 'demoMix',
  5: 'demoReady',
};

/**
 * A tiny "how to brew" film in the game's own pieces: a finger taps a 3 bottle, the + spell and a
 * 4 bottle; they mix into a 7 bottle, which matches the 7 cauldron, and the potion is ready. The
 * numbers are made up and never the potion on screen, so the demo shows how to play without
 * giving an answer away. It plays once by itself and then waits on the last picture; the button
 * plays it again or pauses it.
 */
@Component({
  selector: 'app-potion-demo',
  imports: [FilmCaption],
  template: `
    <div class="film" [attr.data-step]="step()" [style.--n]="shownOps().length" aria-hidden="true">
      <div class="bottles">
        @for (one of flasks; track one.kind) {
          <svg class="bottle {{ one.kind }}" viewBox="-30 -46 60 80">
            <path class="ring" d="M-7-34h14v14q20 8 20 26a27 27 0 0 1-54 0q0-18 20-26z" />
            <path class="glass" d="M-7-34h14v14q20 8 20 26a27 27 0 0 1-54 0q0-18 20-26z" />
            <path [attr.fill]="one.color" d="M-24 4h48a24 22 0 0 1-48 0z" />
            <rect class="cork" x="-8" y="-42" width="16" height="9" rx="3" />
            <rect class="tag" x="-19" y="-14" width="38" height="26" rx="8" />
            <text y="6">{{ one.n }}</text>
          </svg>
        }
      </div>
      <div class="spells">
        @for (op of shownOps(); track op) {
          <span class="spell" [attr.data-op]="op">{{ sign(op) }}</span>
        }
      </div>
      <div class="mix">
        <span class="slot a">3</span>
        <span class="slot op">+</span>
        <span class="slot b">4</span>
        <span class="equals">=</span>
        <span class="slot r">7</span>
        <span class="cauldron">
          <svg viewBox="0 0 24 24">
            <path d="M4 9h16q1 9-5 11H9Q3 18 4 9z" />
            <path d="M3 9h18" />
          </svg>
          7
        </span>
      </div>
      <svg class="finger" viewBox="0 0 40 50">
        <path
          d="M15 25V7a4.5 4.5 0 0 1 9 0v13l9.5 2.2A5 5 0 0 1 37 27.6L35 40a9 9 0 0 1-9 7.5h-8.6a9 9 0 0 1-7.3-3.8L4 35.4a4 4 0 0 1 6-5.2l5 4.3z"
        />
      </svg>
    </div>
    <div class="controls">
      <ol class="steps" aria-hidden="true">
        @for (n of [1, 2, 3]; track n) {
          <li [class.on]="stepNumber() === n" [class.done]="stepNumber() > n">{{ n }}</li>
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
      <ui-film-caption [text]="t(caption())" [all]="captions()" />
    </p>
    <p class="sr-only">{{ t('demoSummary') }}</p>
  `,
  styleUrl: './potion-demo.css',
})
export class PotionDemo {
  private readonly i = inject(LocaleService);
  /** The level's spells, so the demo shows the same buttons the child will see. */
  readonly ops = input<readonly PotionOp[]>(['+', '−']);

  /** The same flasks as on the shelf. */
  protected readonly flasks = [
    { kind: 'first', n: 3, color: LIQUIDS[0] },
    { kind: 'second', n: 4, color: LIQUIDS[1] },
    { kind: 'made', n: 7, color: LIQUIDS[2] },
  ] as const;
  private readonly film = demoFilm(() => STEP_MS);
  protected readonly step = this.film.step as Signal<DemoStep>;
  protected readonly playing = this.film.playing;
  /** Every caption, so the box can hold the tallest one and the page never moves. */
  protected readonly captions = computed(() => Object.values(CAPTIONS).map((key) => this.t(key)));
  protected readonly caption = computed(() => CAPTIONS[this.step()]);
  /** Which numbered step the caption is on: 4 when the bottles mix and the potion brews. */
  protected readonly stepNumber = computed(() => Math.min(Math.max(this.step(), 1), 4));
  protected readonly shownOps = computed(() => {
    const ops = this.ops();
    return ops.includes('+') ? ops : (['+', ...ops] as PotionOp[]);
  });

  protected t(key: PotionMessageKey) {
    return potionText(this.i.locale(), key);
  }
  protected sign(op: PotionOp) {
    return op === '÷' ? this.i.t('divide') : op;
  }

  protected toggle() {
    this.film.toggle();
  }
}
