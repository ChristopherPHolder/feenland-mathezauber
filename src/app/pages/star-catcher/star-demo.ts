import { Component, computed, inject, input, Signal } from '@angular/core';
import { FilmCaption } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { demoFilm } from '../../shared/demo-film';
import { starText, StarMessageKey } from './star-messages';
import { StarNumber } from './star-number';
import type { StarLine } from './star-line';
import type { StarStage } from './star-stages';

/**
 * The film's steps: rest, a star falls with its number, the finger slides Nova along the
 * bridge, the finger taps Catch!, the star drops into the net, and it flies up into the picture.
 */
type DemoStep = 0 | 1 | 2 | 3 | 4 | 5;
const STEP_MS = [600, 1400, 1700, 1100, 1300, 2200] as const;
const CAPTIONS: Record<DemoStep, StarMessageKey> = {
  0: 'demoStar',
  1: 'demoStar',
  2: 'demoSlide',
  3: 'demoCatch',
  4: 'demoCaught',
  5: 'demoCaught',
};

const JUMP_CAPTIONS = { 0: 'demoJump', 1: 'demoJump', 2: 'demoLand' } as const;

interface FilmBridge {
  readonly posts: readonly { readonly at: number; readonly label: string }[];
  /** What the star carries and where it belongs, from 0 to 1. */
  readonly label: string;
  readonly goal: number;
  readonly look?: StarLine['look'];
  readonly frog?: { readonly at: number; readonly label: string };
}

const posts = (...labels: string[]) =>
  labels.map((label, index) => ({ at: index / (labels.length - 1), label }));

/** The level's kind of bridge with a made-up number, four fifths along on the usual ones. */
function filmBridge(stage: StarStage, format: (n: number) => string): FilmBridge {
  switch (stage.trick) {
    case 'section':
      return { posts: posts('20', '', '40'), label: '36', goal: 0.8, look: 'piece' };
    case 'jumps':
      return {
        posts: posts('0', '10', '20'),
        label: '+ 4',
        goal: 0.75,
        look: 'frog',
        frog: { at: 0.55, label: '11' },
      };
    case 'steps':
      return { posts: posts('0', '', '', '', '40'), label: '30', goal: 0.75, look: 'steps' };
    case 'zoom':
      return { posts: posts('200', '250', '300'), label: '280', goal: 0.8, look: 'zoom' };
    case 'frost':
      return { posts: posts('−10', '0', '10'), label: '−5', goal: 0.25, look: 'frost' };
    case 'fractions':
      return { posts: posts('0', '', '', '1'), label: '2/3', goal: 2 / 3, look: 'parts' };
  }
  const max = stage.max || 100;
  return {
    posts: posts('0', format(max / 2), format(max)),
    label: format((max * 4) / 5),
    goal: 0.8,
  };
}

/**
 * A tiny "how to catch" film in the game's own pieces: a star with a number falls toward a
 * little bridge, a finger slides Nova to where the number lives and taps Catch!, the star drops
 * into her net and flies up to light a point of the picture. The bridge is of the level's
 * own kind and the number is made up, so it shows how to play without
 * answering any real star. It plays once by itself and waits on the last picture; the button
 * plays it again or pauses it.
 */
@Component({
  selector: 'app-star-demo',
  imports: [FilmCaption, StarNumber],
  template: `
    <div
      class="film"
      [attr.data-step]="step()"
      [attr.data-look]="film().look"
      [style.--goal.%]="10 + film().goal * 80"
      aria-hidden="true"
    >
      <span class="picture-dot one"></span>
      <span class="picture-dot two"></span>
      <span class="picture-dot three"></span>
      <span class="picture-line"></span>
      <div class="bridge">
        @for (post of film().posts; track $index) {
          <span class="post" [style.left.%]="post.at * 100">
            @if (post.label || film().look === 'steps') {
              <span>{{ post.label }}</span>
            }
          </span>
        }
        @if (film().frog; as frog) {
          <svg class="frog" viewBox="0 0 60 50" [style.left.%]="frog.at * 100">
            <path d="M6 44q-6-14 8-18 4-16 16-16t16 16q14 4 8 18z" />
            <circle cx="20" cy="11" r="8" />
            <circle cx="40" cy="11" r="8" />
            <circle class="eye" cx="20" cy="10" r="3.500" />
            <circle class="eye" cx="40" cy="10" r="3.500" />
            <text x="30" y="41">{{ frog.label }}</text>
          </svg>
        }
      </div>
      @if (film().look === 'zoom') {
        <span class="lens"></span>
      }
      <div class="nova">
        <svg viewBox="0 0 80 120">
          <ellipse class="wing" cx="24" cy="50" rx="17" ry="24" transform="rotate(-24 24 50)" />
          <ellipse class="wing" cx="50" cy="50" rx="17" ry="24" transform="rotate(24 50 50)" />
          <path class="pole" d="M52 64 70 18" />
          <path class="net" d="M58 10q12-10 24 0l-6 18h-12z" />
          <circle class="lantern" cx="70" cy="16" r="6" />
          <path class="dress" d="M37 52 18 104h40z" />
          <path class="legs" d="M31 104v12M45 104v12" />
          <circle class="head" cx="37" cy="36" r="13" />
          <path class="hair" d="M24 36q0-17 14-16 13 1 13 15-7-8-15-7-6 1-12 8z" />
        </svg>
      </div>
      <div class="star">
        <svg viewBox="0 0 40 40">
          <path
            d="m20 2 5.3 11.6 12.7 1.4-9.4 8.6 2.6 12.4L20 29.7 8.8 36l2.6-12.4L2 15l12.7-1.4z"
          />
        </svg>
        <span class="label"><app-star-number [text]="film().label" /></span>
      </div>
      <span class="gain">+20</span>
      <span class="catch">{{ t('catch') }}</span>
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
  styleUrl: './star-demo.css',
})
export class StarDemo {
  private readonly i = inject(LocaleService);
  /** The level, so the film shows the bridge the child will see. */
  readonly stage = input.required<StarStage>();

  private readonly play = demoFilm(() => STEP_MS);
  protected readonly step = this.play.step as Signal<DemoStep>;
  protected readonly playing = this.play.playing;
  protected readonly film = computed(() => filmBridge(this.stage(), (n) => this.i.format(n)));
  /** The frog's star says how far to jump, not where to go. */
  private readonly lines = computed(() =>
    this.film().frog ? { ...CAPTIONS, ...JUMP_CAPTIONS } : CAPTIONS,
  );
  /** Every caption, so the box can hold the tallest one and the page never moves. */
  protected readonly captions = computed(() =>
    Object.values(this.lines()).map((key) => this.t(key)),
  );
  protected readonly caption = computed(() => this.lines()[this.step()]);
  /** Which numbered step the caption is on: slide, catch, then the picture. */
  protected readonly stepNumber = computed(() => {
    const step = this.step();
    return step <= 2 ? 1 : step === 3 ? 2 : 3;
  });

  protected t(key: StarMessageKey) {
    return starText(this.i.locale(), key);
  }

  protected toggle() {
    this.play.toggle();
  }
}
