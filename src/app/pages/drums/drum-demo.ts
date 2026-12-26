import { Component, computed, inject, input, Signal } from '@angular/core';
import { FilmCaption } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { demoFilm } from '../../shared/demo-film';
import { DrumFrame, frameMushroom, leavesTrail } from './drum-frame';
import { drumText, DrumMessageKey, TWIST_WORDS } from './drum-messages';
import { DrumPath } from './drum-path';
import { buildVerse, choicesFor, seeded } from './drum-patterns';
import { DrumStage } from './drum-stages';

/** Rest, two hops by Pom, the "?" asks, the finger taps, Pom lands. */
type DemoStep = 0 | 1 | 2 | 3 | 4 | 5;
const STEP_MS = [800, 1100, 1100, 1300, 1200, 2200] as const;
const CAPTIONS: Record<DemoStep, DrumMessageKey> = {
  0: 'demoHop',
  1: 'demoHop',
  2: 'demoHop',
  3: 'demoAsk',
  4: 'demoTap',
  5: 'demoLand',
};
const now = () => Date.now() / 1000;

/**
 * A tiny "how to play" film in the game's own pieces: Pom hops two steps of the level's pattern,
 * the next mushroom asks "?", a finger taps the right drum below and Pom lands on it with the
 * step arc. The numbers come from a fixed made-up run, never the round the child will play. It
 * plays once by itself and waits on the last picture; the button plays it again or pauses it.
 */
@Component({
  selector: 'app-drum-demo',
  imports: [FilmCaption, DrumPath],
  template: `
    <div class="film" [attr.data-step]="step()" aria-hidden="true">
      <div class="scene"><app-drum-path [frame]="frame()" /></div>
      <div class="chips" [style.--target]="target()">
        @for (choice of choices(); track choice) {
          <span class="chip" [class.right]="step() >= 4 && choice === answer()">{{
            i.format(choice)
          }}</span>
        }
        <svg class="finger" viewBox="0 0 40 50">
          <path
            d="M15 25V7a4.5 4.5 0 0 1 9 0v13l9.5 2.2A5 5 0 0 1 37 27.6L35 40a9 9 0 0 1-9 7.5h-8.6a9 9 0 0 1-7.3-3.8L4 35.4a4 4 0 0 1 6-5.2l5 4.3z"
          />
        </svg>
      </div>
    </div>
    <div class="bar">
      <p class="caption" aria-hidden="true">
        <ui-film-caption [text]="t(caption())" [all]="captions()" />
      </p>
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
    <p class="sr-only">{{ t('demoSummary') }} {{ t(words()[1]) }}</p>
  `,
  styles: `
    :host {
      display: grid;
      gap: 6px;
      width: 100%;
    }
    .film {
      display: grid;
      gap: 8px;
    }
    .scene {
      aspect-ratio: 500 / 280;
      border-radius: var(--radius-surface);
      overflow: hidden;
      background: #17123a;
    }
    .chips {
      position: relative;
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
    }
    .chip {
      display: grid;
      place-items: center;
      min-height: 44px;
      border-radius: var(--radius-chip);
      background: var(--violet);
      color: var(--paper);
      font-size: 22px;
      font-weight: 600;
      transition:
        background 0.2s,
        transform 0.2s;
    }
    .chip.right {
      background: var(--gold);
      color: var(--ink);
      transform: scale(1.06);
    }
    .finger {
      position: absolute;
      top: 55%;
      left: calc((var(--target) + 0.5) * 100% / 3 - 14px);
      width: 30px;
      fill: var(--paper);
      stroke: var(--ink);
      stroke-width: 2;
      opacity: 0;
      transition:
        opacity 0.3s,
        translate 0.3s;
    }
    .film[data-step='3'] .finger {
      opacity: 1;
      translate: 0 14px;
    }
    .film[data-step='4'] .finger {
      opacity: 1;
      translate: 0 0;
    }
    .bar {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .caption {
      flex: 1;
      margin: 0;
      font-weight: 600;
      line-height: 1.3;
    }
    .replay {
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border: 2px solid var(--violet);
      border-radius: 50%;
      background: var(--paper);
      color: var(--violet);
    }
    .replay svg {
      width: 20px;
      height: 20px;
      fill: currentColor;
      stroke: currentColor;
      stroke-width: 2.5;
      stroke-linejoin: round;
      stroke-linecap: round;
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    /* On short screens the film shows only the drums' strip of the picture, with the button on
       it, so the tempo and the start button fit below. */
    @media (max-width: 700px) and (max-height: 760px),
      (max-height: 520px) and (orientation: landscape) {
      :host {
        position: relative;
        gap: 2px;
      }
      .film {
        gap: 5px;
      }
      .scene {
        aspect-ratio: 500 / 190;
      }
      .scene app-drum-path {
        height: 147.4%;
        margin-top: -13%;
      }
      .chip {
        min-height: 34px;
        font-size: 18px;
      }
      .replay {
        position: absolute;
        top: 4px;
        right: 4px;
      }
    }
    @media (max-height: 640px) {
      .caption {
        display: none;
      }
    }
    :host-context(.calm-motion) .chip,
    :host-context(.calm-motion) .finger {
      transition: none;
    }
    @media (prefers-reduced-motion: reduce) {
      .chip,
      .finger {
        transition: none;
      }
    }
  `,
})
export class DrumDemo {
  protected readonly i = inject(LocaleService);
  readonly stage = input.required<DrumStage>();

  private readonly film = demoFilm(() => STEP_MS);
  protected readonly step = this.film.step as Signal<DemoStep>;
  protected readonly playing = this.film.playing;
  /** The two hops Pom shows say what is special about the level, if something is. */
  protected readonly words = computed(() => {
    const { twist } = this.stage().verses[0];
    return twist ? { ...CAPTIONS, 1: TWIST_WORDS[twist], 2: TWIST_WORDS[twist] } : CAPTIONS;
  });
  /** Every caption, so the box can hold the tallest one and the page never moves. */
  protected readonly captions = computed(() =>
    Object.values(this.words()).map((key) => this.t(key)),
  );
  protected readonly caption = computed(() => this.words()[this.step()]);
  /** A fixed run of the level's own pattern: same steps, made-up numbers. */
  private readonly run = computed(() => {
    const stage = this.stage();
    const verse = buildVerse(stage, 0, seeded(4242));
    // The picture holds four drums, so the run starts just before what is new in it: the arrow
    // sign, or a drum behind the gap.
    const turn = verse.findIndex((mushroom) => mushroom.turn);
    const from = turn > 0 ? turn - 2 : stage.verses[0].twist === 'gaps' ? 1 : 0;
    return verse.slice(from, from + 4);
  });
  /** The question in the film: the last of the four, or the gap before it. */
  private readonly asked = computed(() => (this.stage().verses[0].twist === 'gaps' ? 2 : 3));
  protected readonly answer = computed(() => this.run()[this.asked()].value);
  protected readonly choices = computed(() => {
    const run = this.run();
    const mushroom = run[this.asked()];
    const from = run[this.asked() - (mushroom.from ?? 1)];
    return choicesFor(mushroom, from.value, 3, this.i.locale());
  });
  protected readonly target = computed(() => this.choices().indexOf(this.answer()));
  /** Pom stays anchored on the first mushroom; each step is a jump from there along the path. */
  protected readonly frame = computed<DrumFrame>(() => {
    const step = this.step();
    const ask = this.asked();
    const to = step === 5 ? ask : Math.min(step, ask - 1);
    const t = now();
    return {
      round: 0,
      mushrooms: this.run().map((mushroom, index) => ({
        ...frameMushroom(mushroom, (n) => this.i.format(n)),
        given: index !== ask,
        fresh: index === 0,
      })),
      at: 0,
      hop: to === 0 ? null : { from: to - 1, to, start: t, end: t + 0.4 },
      ask: step === 3 || step === 4 ? ask : null,
      ring: step === 3 || step === 4 ? { start: t, end: t + 2.5 } : null,
      beat: null,
      groove: null,
      grade: 'perfect',
      now,
      waiting: false,
      held: false,
      stepHint: null,
      trail: leavesTrail(this.run()[0]),
      layers: 1,
      extras: 0,
      hits: 0,
      bonks: 0,
      solo: false,
      finished: false,
      paused: false,
    };
  });

  protected t(key: DrumMessageKey) {
    return drumText(this.i.locale(), key);
  }

  protected toggle() {
    this.film.toggle();
  }
}
