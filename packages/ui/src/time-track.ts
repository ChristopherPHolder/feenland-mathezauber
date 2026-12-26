import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { TimeFigure, type TimeFigureKind } from './time-figure';

/** What the time does right now: running, run out, or beaten by a right answer. */
export type TimeTrackState = 'running' | 'over' | 'won';

/**
 * The timer of a round, across the top of the board, the same in every game: the thing the time
 * runs out on (a wave, a cloud, an ant) races along the track towards the prize, the points for
 * being in time. A child sees it from the corner of the eye. It warms up from half time, shakes
 * and lights the edge of the board near the end, and when it arrives, the prize bursts. A right
 * answer in time sends the prize up to the score instead. With `chain`, every answer in time in a
 * row lights a spark on the prize, and the sparks go out with the time.
 *
 * It lies over the whole board (which must be positioned) and lets every touch through but the
 * one on its own small cross. Give the game's own event in the scene as well: this strip says how
 * much time is left, the scene says what happens then.
 */
@Component({
  selector: 'ui-time-track',
  imports: [TimeFigure],
  template: `<div class="strip">
      <span class="sr-only">{{ label() }}</span>
      <span class="seconds" role="timer" aria-live="off"
        ><span [class.beat]="hot()">{{ secondsText() }}</span></span
      >
      <div class="lane" aria-hidden="true">
        <span class="trail"></span>
        @if (goal() === 'castle') {
          <svg class="castle" viewBox="0 0 40 40">
            <path d="M4 37V17h8v20zM28 37V17h8v20zM12 37V22h16v15z" fill="#fff3df" />
            <path d="M8 4l6 13H2zM32 4l6 13H26z" fill="#e8629a" />
            <path d="M12 22v-4h4v2h3v-2h3v2h3v-2h3v4z" fill="#fff3df" />
            <path d="M16 37v-6a4 4 0 0 1 8 0v6z" fill="#a4632e" />
          </svg>
        } @else {
          <span class="prize">
            @if (chain() !== null) {
              <span class="chain">
                @for (link of links; track link) {
                  <svg viewBox="0 0 24 24" [class.lit]="link <= chain()!">
                    <path [attr.d]="star" />
                  </svg>
                }
              </span>
            }
            <svg viewBox="0 0 24 24">
              <path [attr.d]="star" /></svg
            >{{ shownPrize() }}</span
          >
        }
        <ui-time-figure class="figure" [kind]="figure()" [out]="shown() === 'over'" />
        @if (shown() !== 'running') {
          <span class="burst">
            @for (bit of bits; track bit) {
              <i [style.--a]="bit * 45 + 'deg'"></i>
            }
          </span>
        }
      </div>
      @if (offLabel(); as label) {
        <!-- The board below may follow a finger (a knife, a brush): this tap is not for it. -->
        <button
          type="button"
          class="off"
          [attr.aria-label]="label"
          (pointerdown)="$event.stopPropagation()"
          (click)="off.emit()"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      }
    </div>
    <div class="edge" aria-hidden="true"></div>`,
  host: {
    '[attr.data-state]': 'shown()',
    '[attr.data-chain]': 'chain() || null',
    '[class.is-warm]': 'warm()',
    '[class.is-hot]': 'hot()',
    '[style.--gone]': 'gone()',
  },
  styles: `
    :host {
      --track: #4fc3a1;
      --figure: 38px;
      position: absolute;
      inset: 0;
      z-index: 4;
      border-radius: inherit;
      pointer-events: none;
    }
    :host(.is-warm) {
      --track: #ffb52e;
    }
    :host(.is-hot) {
      --track: #f2453d;
    }
    :host([data-state='over']) {
      --track: #8b93ab;
    }
    .strip {
      position: absolute;
      /* A page moves or shortens the strip with these, never the element itself: the red edge has
         to stay on the edge of the board. */
      inset: calc(8px + var(--time-track-top, 0px)) calc(8px + var(--time-track-right, 0px)) auto
        calc(8px + var(--time-track-left, 0px));
      width: var(--time-track-width, auto);
      display: flex;
      align-items: center;
      gap: 8px;
      height: 40px;
      padding: 0 2px 0 10px;
      border-radius: var(--radius-pill);
      background: #14213de0;
      box-shadow: 0 3px 10px #0a142a55;
    }
    .seconds {
      min-width: 2.6ch;
      color: #fff;
      font-size: 20px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      line-height: 1;
      text-align: right;
    }
    .seconds span {
      display: inline-block;
    }
    .lane {
      position: relative;
      flex: 1;
      min-width: 0;
      height: 14px;
      /* Room for the figure at the start and for the prize at the end. */
      margin: 0 46px 0 calc(var(--figure) / 2 - 8px);
      border-radius: 7px;
      background: #ffffff33;
    }
    .trail {
      position: absolute;
      inset: 0 auto 0 0;
      width: calc(var(--gone) * 100%);
      min-width: 14px;
      border-radius: inherit;
      background: linear-gradient(#ffffff66, #ffffff00 55%), var(--track);
      transition:
        width var(--time-track-step, 0.26s) linear,
        background-color 0.4s;
    }
    .figure {
      position: absolute;
      top: 50%;
      left: calc(var(--gone) * 100%);
      width: var(--figure);
      height: var(--figure);
      margin: calc(var(--figure) / -2 - 3px) 0 0 calc(var(--figure) / -2);
      filter: drop-shadow(0 2px 2px #0008);
      transition: left var(--time-track-step, 0.26s) linear;
    }
    .prize {
      position: absolute;
      top: 50%;
      left: calc(100% + 2px);
      display: flex;
      align-items: center;
      gap: 1px;
      height: 28px;
      margin-top: -14px;
      padding: 0 8px 0 4px;
      border-radius: var(--radius-pill);
      background: var(--gold);
      color: var(--ink);
      font-size: 15px;
      font-weight: 600;
      white-space: nowrap;
      transition:
        opacity 0.3s,
        filter 0.3s;
    }
    .prize svg {
      width: 17px;
      height: 17px;
      fill: #fff;
      stroke: var(--gold-deep);
      stroke-width: 1.6;
      stroke-linejoin: round;
    }
    /* The more sparks burn, the hotter the prize glows. */
    :host([data-chain]) .prize {
      background: linear-gradient(#ffe27a, var(--gold));
      box-shadow: 0 0 8px 2px #ffd76a99;
    }
    :host([data-chain='2']) .prize {
      box-shadow: 0 0 12px 4px #ffb84dbb;
    }
    :host([data-chain='3']) .prize {
      background: linear-gradient(#fff1a8, #ffb84d);
      box-shadow:
        0 0 0 2px #fff4c4,
        0 0 16px 6px #ff9a3dcc;
    }
    .chain {
      position: absolute;
      inset: auto -4px -10px;
      display: flex;
      justify-content: center;
      gap: 1px;
    }
    .chain svg {
      width: 16px;
      height: 16px;
      fill: #47536f;
      stroke: #14213d;
      stroke-width: 3;
      paint-order: stroke;
    }
    .chain .lit {
      fill: #ffe45c;
    }
    :host([data-state='over']) .chain .lit {
      opacity: 0;
    }
    .castle {
      position: absolute;
      bottom: -8px;
      left: calc(100% + 4px);
      width: 42px;
      height: 42px;
      transform-origin: 50% 100%;
    }
    :host([data-state='over']) .prize {
      opacity: 0.45;
      filter: grayscale(1);
      text-decoration: line-through;
    }
    :host([data-state='won']) .figure,
    :host([data-state='won']) .trail {
      opacity: 0.35;
    }
    .off {
      position: relative;
      display: grid;
      place-items: center;
      flex: none;
      width: 32px;
      height: 32px;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: #ffffff2e;
      color: #fff;
      cursor: pointer;
      pointer-events: auto;
    }
    /* A small cross, but a whole fingertip hits it. */
    .off::after {
      content: '';
      position: absolute;
      inset: -6px;
    }
    .off:focus-visible {
      outline: 3px solid var(--gold);
      outline-offset: 2px;
    }
    .off svg {
      width: 15px;
      height: 15px;
      fill: none;
      stroke: currentColor;
      stroke-width: 3;
      stroke-linecap: round;
    }
    .burst {
      position: absolute;
      top: 50%;
      left: calc(100% + 24px);
    }
    .burst i {
      position: absolute;
      width: 9px;
      height: 9px;
      margin: -4.5px;
      border-radius: 50%;
      background: var(--gold);
      opacity: 0;
    }
    :host([data-state='over']) .burst i {
      background: #c9cfdf;
    }
    /* The last stretch lights the edge of the whole board: where the scene goes on past its box
       (--spread-*, in pixels), the edge of the scene. */
    .edge {
      position: absolute;
      inset: calc(-1 * var(--spread-top, 0px)) calc(-1 * var(--spread-right, 0px))
        calc(-1 * var(--spread-bottom, 0px)) calc(-1 * var(--spread-left, 0px));
      border-radius: inherit;
      box-shadow: inset 0 0 0 4px #f2453d;
      opacity: 0;
      transition: opacity 0.3s;
    }
    :host(.is-hot) .edge {
      opacity: 0.7;
    }
    @media (max-width: 540px), (max-height: 520px) {
      :host {
        --figure: 32px;
      }
      .strip {
        inset: calc(5px + var(--time-track-top, 0px)) calc(5px + var(--time-track-right, 0px)) auto
          calc(5px + var(--time-track-left, 0px));
        gap: 6px;
        height: 34px;
      }
      .seconds {
        font-size: 17px;
      }
      .lane {
        height: 12px;
      }
      .prize {
        height: 25px;
        margin-top: -12.5px;
        font-size: 14px;
      }
    }
    @media (forced-colors: active) {
      .strip {
        border: 1px solid CanvasText;
      }
      .trail {
        forced-color-adjust: none;
        background: Highlight;
      }
    }
    @media (prefers-reduced-motion: no-preference) {
      .figure {
        animation: track-trot 0.7s ease-in-out infinite alternate;
      }
      :host(.is-warm) .figure {
        animation-duration: 0.4s;
      }
      :host(.is-hot) .figure {
        animation: track-rage 0.22s ease-in-out infinite alternate;
      }
      :host(.is-hot) .strip {
        animation: track-shake 0.32s linear infinite;
      }
      :host(.is-hot) .prize {
        animation: track-worry 0.32s ease-in-out infinite alternate;
      }
      :host(.is-hot) .edge {
        box-shadow:
          inset 0 0 0 4px #f2453d,
          inset 0 0 46px 6px #f2453dbb;
        animation: track-alarm 0.5s ease-in-out infinite alternate;
      }
      .beat {
        animation: track-beat 1s ease-out infinite;
      }
      :host([data-state='over']) .figure {
        animation: track-smug 0.5s ease-in-out 4 alternate;
      }
      :host([data-state='over']) .strip {
        animation: track-thud 0.45s ease-out;
      }
      .burst i {
        animation: track-burst 0.7s ease-out both;
      }
      .chain .lit {
        animation: track-light 0.5s ease-out;
      }
      :host([data-state='over']) .chain .lit {
        animation: track-drop 0.7s ease-in both;
      }
      :host([data-state='over']) .castle {
        animation: track-quake 0.6s ease-in-out;
      }
      :host([data-state='won']) .prize {
        animation: track-fly 0.9s ease-in both;
      }
    }
    :host-context(.calm-motion) .figure,
    :host-context(.calm-motion) .strip,
    :host-context(.calm-motion) .prize,
    :host-context(.calm-motion) .chain .lit,
    :host-context(.calm-motion) .castle,
    :host-context(.calm-motion) .edge,
    :host-context(.calm-motion) .beat,
    :host-context(.calm-motion) .burst i {
      animation: none;
    }
    @keyframes track-trot {
      from {
        transform: rotate(-5deg);
      }
      to {
        transform: translateY(-3px) rotate(5deg);
      }
    }
    @keyframes track-rage {
      from {
        transform: scale(1.1) rotate(-9deg);
      }
      to {
        transform: translateY(-4px) scale(1.25) rotate(9deg);
      }
    }
    @keyframes track-shake {
      25% {
        transform: translate(-1.5px, 1px);
      }
      75% {
        transform: translate(1.5px, -1px);
      }
    }
    @keyframes track-worry {
      to {
        transform: scale(1.12) rotate(4deg);
      }
    }
    @keyframes track-alarm {
      from {
        opacity: 0.35;
      }
      to {
        opacity: 1;
      }
    }
    @keyframes track-beat {
      15% {
        transform: scale(1.45);
      }
    }
    @keyframes track-smug {
      to {
        transform: translateY(-7px) scale(1.2);
      }
    }
    @keyframes track-thud {
      20% {
        transform: translateY(6px);
      }
      50% {
        transform: translateY(-3px);
      }
    }
    @keyframes track-quake {
      20%,
      60% {
        transform: rotate(-12deg) scale(0.92, 1.05);
      }
      40%,
      80% {
        transform: rotate(12deg) scale(1.05, 0.92);
      }
    }
    @keyframes track-burst {
      from {
        opacity: 1;
        transform: rotate(var(--a)) translateX(6px);
      }
      to {
        opacity: 0;
        transform: rotate(var(--a)) translateX(44px) scale(0.3);
      }
    }
    @keyframes track-light {
      from {
        transform: scale(0) rotate(-180deg);
      }
      60% {
        transform: scale(1.9) rotate(20deg);
      }
    }
    @keyframes track-drop {
      from {
        opacity: 1;
      }
      to {
        opacity: 0;
        transform: translateY(34px) rotate(160deg);
      }
    }
    @keyframes track-fly {
      30% {
        transform: scale(1.5) rotate(-8deg);
      }
      to {
        opacity: 0;
        transform: translate(12px, -60px) scale(0.9);
      }
    }
  `,
})
export class TimeTrack {
  /** The share of the time left, 1 down to 0. */
  readonly share = input.required<number>();
  readonly state = input<TimeTrackState>('running');
  /** What the time runs out on in this game. */
  readonly figure = input.required<TimeFigureKind>();
  /** The points for being in time, e.g. "+15". */
  readonly prize = input('');
  /** Answers in time in a row, 0 to 3: that many sparks burn on the prize. `null` shows none. */
  readonly chain = input<number | null>(null);
  /** What stands at the end: the prize, or the castle the figure marches on. */
  readonly goal = input<'prize' | 'castle'>('prize');
  /** The seconds left, in the player's language; may be empty. */
  readonly secondsText = input('');
  /** What this timer is, read out before the seconds: "The tide". */
  readonly label = input.required<string>();
  /** The cross that plays on without a timer: "Turn the tide off"; empty leaves it out. */
  readonly offLabel = input('');
  readonly off = output();

  protected readonly bits = [0, 1, 2, 3, 4, 5, 6, 7];
  protected readonly links = [1, 2, 3];
  protected readonly star = 'M12 1.5 14.8 9.2 22.5 12l-7.7 2.8L12 22.5l-2.8-7.7L1.5 12l7.7-2.8z';
  /** An answer after the time ran out doesn't bring the prize back: it stays over. */
  protected readonly shown = linkedSignal<TimeTrackState, TimeTrackState>({
    source: this.state,
    computation: (state, before) => (state === 'won' && before?.value === 'over' ? 'over' : state),
  });
  /** The prize that flies up is the one just won, not the next one. */
  protected readonly shownPrize = linkedSignal<{ prize: string; won: boolean }, string>({
    source: () => ({ prize: this.prize(), won: this.state() === 'won' }),
    computation: ({ prize, won }, before) => (won && before ? before.value : prize),
  });
  protected readonly gone = computed(() =>
    this.shown() === 'over' ? 1 : Math.min(1, Math.max(0, 1 - this.share())),
  );
  protected readonly warm = computed(() => this.shown() === 'running' && this.gone() >= 0.5);
  protected readonly hot = computed(() => this.shown() === 'running' && this.gone() >= 0.75);
}
