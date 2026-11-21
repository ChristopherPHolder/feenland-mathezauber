import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { LocaleService } from '../../core/locale';
import { ChartKind } from './meadow-levels';
import { meadowText, MeadowMessageKey } from './meadow-messages';

/** The film's pictures: someone crosses, the button is tapped, the bundle closes, the chart, the question. */
type DemoStep = 'cross' | 'tap' | 'five' | 'chart' | 'ask';
const STEP_MS: Record<DemoStep, number> = {
  cross: 1600,
  tap: 1300,
  five: 1500,
  chart: 1800,
  ask: 2600,
};
const CAPTIONS: Record<DemoStep, MeadowMessageKey> = {
  cross: 'demoCross',
  tap: 'demoTap',
  five: 'demoFive',
  chart: 'demoChart',
  ask: 'demoAsk',
};

/**
 * A tiny "how to count" film in the game's own pieces: a frog hops along the path, a finger taps
 * the frog button, its fifth tally mark closes the bundle, a bar (or a row of pictures) grows to
 * five, and Fern asks "How many frogs?". The numbers are its own, never the round's. It plays
 * once and rests on the last picture; the button plays it again or pauses it. Under calm motion
 * the same pictures change without sliding.
 */
@Component({
  selector: 'app-meadow-demo',
  template: `
    <svg class="film" viewBox="0 0 320 200" [attr.data-step]="step()" aria-hidden="true">
      <rect class="sky" width="320" height="200" rx="16" />
      <path class="grass" d="M0 70q80-18 160-4t160-6v140H0z" />
      <path class="path" d="M-10 98q90-26 170 0t180-4" />
      <g class="frog">
        <ellipse cx="0" cy="-8" rx="13" ry="9" class="frog-body" />
        <circle cx="-6" cy="-17" r="5" class="frog-body" />
        <circle cx="6" cy="-17" r="5" class="frog-body" />
        <circle cx="-6" cy="-17" r="2.4" class="eye" />
        <circle cx="6" cy="-17" r="2.4" class="eye" />
      </g>
      <g class="snail" transform="translate(40 104)">
        <path d="M-14 0q0-4 4-4h18q5 0 6-7 3 0 3 4-1 7-8 7z" class="snail-body" />
        <circle cx="-2" cy="-10" r="9" class="shell" />
      </g>
      <g class="pad">
        <rect x="14" y="124" width="140" height="62" rx="14" class="button-box frog-button" />
        <ellipse cx="38" cy="148" rx="11" ry="8" class="frog-body" />
        <circle cx="33" cy="140" r="4" class="frog-body" />
        <circle cx="43" cy="140" r="4" class="frog-body" />
        <g class="marks">
          @for (mark of [0, 1, 2, 3]; track mark) {
            <path [attr.d]="'M' + (64 + mark * 10) + ' 140v30'" />
          }
          <path class="fifth" d="M58 166 106 144" />
        </g>
        <rect x="166" y="124" width="140" height="62" rx="14" class="button-box" />
        <path d="M184 160q0-4 4-4h16q5 0 6-7 3 0 3 4-1 7-8 7z" class="snail-body" />
        <circle cx="196" cy="150" r="8" class="shell" />
        <path d="M222 140v30M232 140v30" class="mark-line" />
      </g>
      <g class="chart">
        <rect x="14" y="16" width="292" height="170" rx="14" class="board" />
        <rect x="24" y="26" width="272" height="150" rx="10" class="paper" />
        @if (chart() === 'picture') {
          <ellipse cx="44" cy="60" rx="11" ry="7" class="frog-body" />
          <circle cx="39" cy="53" r="3.5" class="frog-body" />
          <circle cx="49" cy="53" r="3.5" class="frog-body" />
          <path d="M30 104q0-4 4-4h16q5 0 6-7 3 0 3 4-1 7-8 7z" class="snail-body" />
          <circle cx="42" cy="94" r="8" class="shell" />
          <path d="M70 78h220" class="grid" />
          @for (picture of [0, 1, 2, 3, 4]; track picture) {
            <g class="picture" [style.--i]="picture">
              <ellipse [attr.cx]="96 + picture * 38" cy="60" rx="13" ry="9" class="frog-body" />
              <circle [attr.cx]="90 + picture * 38" cy="51" r="4.5" class="frog-body" />
              <circle [attr.cx]="102 + picture * 38" cy="51" r="4.5" class="frog-body" />
            </g>
          }
          <path d="M84 104q0-4 4-4h16q5 0 6-7 3 0 3 4-1 7-8 7z" class="snail-body" />
          <circle cx="96" cy="94" r="8" class="shell" />
          <path d="M122 104q0-4 4-4h16q5 0 6-7 3 0 3 4-1 7-8 7z" class="snail-body" />
          <circle cx="134" cy="94" r="8" class="shell" />
        } @else {
          <path d="M60 32v88h220" class="axis" />
          @for (tick of [0, 1, 2, 3, 4, 5]; track tick) {
            <text [attr.x]="48" [attr.y]="120 - tick * 16 + 5" class="tick">{{ tick }}</text>
            <path [attr.d]="'M60 ' + (120 - tick * 16) + 'h220'" class="grid" />
          }
          <rect x="110" y="40" width="34" height="80" rx="6" class="bar frog-bar" />
          <rect x="190" y="88" width="34" height="32" rx="6" class="bar" />
        }
      </g>
      <g class="bubble">
        <rect x="30" y="132" width="170" height="40" rx="14" class="speech" />
        <text x="115" y="158" class="speech-text">? 🐸</text>
        <rect x="210" y="128" width="84" height="48" rx="12" class="answer" />
        <text x="252" y="161" class="answer-text">5 ✓</text>
      </g>
      <path
        class="finger"
        transform="translate(70 150)"
        d="M10 18V4a3.5 3.5 0 0 1 7 0v10l7 1.6a4 4 0 0 1 2.8 4.5L25.4 30a7 7 0 0 1-7 5.8H12a7 7 0 0 1-5.6-3L1 26a3 3 0 0 1 4.6-3.9L10 26z"
      />
    </svg>
    <div class="controls">
      <p class="caption" aria-hidden="true">{{ t(caption()) }}</p>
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
    <p class="sr-only">{{ t('demoSummary') }}</p>
  `,
  styleUrl: './meadow-demo.css',
})
export class MeadowDemo {
  private readonly i = inject(LocaleService);
  /** The level's first chart, so the film shows bars or pictures; tally levels skip the chart. */
  readonly chart = input<ChartKind>('bar');
  private readonly steps = computed<readonly DemoStep[]>(() =>
    this.chart() === 'tally'
      ? ['cross', 'tap', 'five', 'ask']
      : ['cross', 'tap', 'five', 'chart', 'ask'],
  );
  protected readonly step = signal<DemoStep>('cross');
  protected readonly playing = signal(false);
  protected readonly caption = computed(() => CAPTIONS[this.step()]);
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
    afterNextRender(() => this.play());
  }

  protected t(key: MeadowMessageKey) {
    return meadowText(this.i.locale(), key);
  }

  protected toggle() {
    if (this.playing()) {
      clearTimeout(this.timer);
      this.playing.set(false);
    } else this.play();
  }

  /** Plays from the start, or from where a pause left it, and stops on the last picture. */
  private play() {
    clearTimeout(this.timer);
    const steps = this.steps();
    if (this.step() === steps.at(-1)) this.step.set(steps[0]);
    this.playing.set(true);
    const next = () => {
      const at = steps.indexOf(this.step());
      if (at < 0 || at === steps.length - 1) {
        this.playing.set(false);
        return;
      }
      this.timer = setTimeout(() => {
        this.step.set(steps[at + 1]);
        next();
      }, STEP_MS[this.step()]);
    };
    next();
  }
}
