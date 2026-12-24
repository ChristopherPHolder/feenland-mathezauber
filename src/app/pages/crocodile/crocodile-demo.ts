import { Component, computed, inject, input } from '@angular/core';
import { FilmCaption, FilmControls } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { demoFilm } from '../../shared/demo-film';
import { CrocodileArt } from './crocodile-art';
import { crocodileText, CrocodileMessageKey } from './crocodile-messages';
import type { HatId } from './crocodile-score';

/** One picture of the film: the two numbers, what the finger points at and what Kiki does. */
interface Shot {
  readonly left: number;
  readonly right: number;
  readonly tap?: 'right' | 'kiki';
  readonly kiki: 'waiting' | 'eats' | 'full';
  readonly sign: '<' | '=' | '○';
  readonly caption: CrocodileMessageKey;
  readonly ms: number;
}

/** Made-up numbers, small enough to see at once which is bigger. */
const BIGGER = { left: 3, right: 8, caption: 'coachBigger' } as const;
const SAME = { left: 6, right: 6, caption: 'coachEqual' } as const;
const SHOTS: readonly Shot[] = [
  { ...BIGGER, kiki: 'waiting', sign: '○', ms: 1300 },
  { ...BIGGER, kiki: 'waiting', sign: '○', tap: 'right', ms: 1000 },
  { ...BIGGER, kiki: 'eats', sign: '<', ms: 2400 },
  { ...SAME, kiki: 'waiting', sign: '○', ms: 1300 },
  { ...SAME, kiki: 'waiting', sign: '○', tap: 'kiki', ms: 1000 },
  { ...SAME, kiki: 'full', sign: '=', ms: 2400 },
];

/**
 * The start screen's film: a finger taps the bigger number and Kiki opens her mouth to it, so her
 * jaws draw the sign; then both numbers are the same, and a tap on Kiki leaves her full. It plays
 * once and rests on the last picture. Kiki wears the hat the child picked.
 */
@Component({
  selector: 'app-crocodile-demo',
  imports: [CrocodileArt, FilmCaption, FilmControls],
  template: `
    <div class="film" aria-hidden="true">
      <span class="number">{{ shot().left }}</span>
      <span class="kiki" [class.is-tapped]="shot().tap === 'kiki'">
        @switch (shot().kiki) {
          @case ('eats') {
            <app-crocodile facing="right" [open]="true" [hat]="hat()" />
          }
          @case ('full') {
            <app-crocodile kind="front" [hat]="hat()" />
          }
          @default {
            <app-crocodile kind="waiting" [hat]="hat()" />
          }
        }
      </span>
      <span
        class="number"
        [class.is-tapped]="shot().tap === 'right'"
        [class.is-eaten]="shot().kiki === 'eats'"
        >{{ shot().right }}</span
      >
      <span class="sum">{{ shot().left }} {{ shot().sign }} {{ shot().right }}</span>
      <svg class="finger" [attr.data-at]="shot().tap ?? 'rest'" viewBox="0 0 40 50">
        <path
          d="M15 25V7a4.5 4.5 0 0 1 9 0v13l9.5 2.2A5 5 0 0 1 37 27.6L35 40a9 9 0 0 1-9 7.5h-8.6a9 9 0 0 1-7.3-3.8L4 35.4a4 4 0 0 1 6-5.2l5 4.3z"
        />
      </svg>
    </div>
    <ui-film-controls
      class="film-controls"
      [count]="2"
      [current]="film.step() < 3 ? 1 : 2"
      [playing]="film.playing()"
      [playLabel]="t('demoReplay')"
      [pauseLabel]="t('demoPause')"
      (toggle)="film.toggle()"
    />
    <p class="caption" aria-hidden="true">
      <ui-film-caption [text]="t(shot().caption)" [all]="captions()" />
    </p>
    <p class="sr-only">{{ t('trickExample') }} {{ t('trickEqual') }}</p>
  `,
  styleUrl: './crocodile-demo.css',
})
export class CrocodileDemo {
  private readonly i = inject(LocaleService);
  readonly hat = input<HatId | 'none'>('none');
  protected readonly film = demoFilm(() => SHOTS.map((shot) => shot.ms));
  protected readonly shot = computed(() => SHOTS[this.film.step()]);
  protected readonly captions = computed(() => [this.t('coachBigger'), this.t('coachEqual')]);

  protected t(key: CrocodileMessageKey) {
    return crocodileText(this.i.locale(), key);
  }
}
