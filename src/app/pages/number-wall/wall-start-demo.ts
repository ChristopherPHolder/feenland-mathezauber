import { Component, computed, inject } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { MessageKey } from '../../core/messages';
import { demoFilm } from '../../shared/demo-film';

/**
 * The film's shots: rest; the finger tries the left gap, which shakes its head; it moves to the
 * middle gap, whose brick above and neighbour light up; that gap fills; the left gap's bricks
 * light up; it fills and the wall is done.
 */
const STEP_MS = [800, 1900, 1900, 1300, 1900, 2400] as const;
const CAPTIONS: readonly MessageKey[] = [
  'wallDemoTitle',
  'wallDemoNotYet',
  'wallDemoThisOne',
  'wallDemoFound',
  'wallDemoNow',
  'wallBuilt',
];

/**
 * "Where do I start?" as a wordless film made of the game's own bricks, for the levels that hide
 * bricks above and below. The wall is made up (12 on top, 5 and 7, then ?, ? and 4), never the
 * wall on screen, so it shows how to find a starting brick without giving an answer away.
 */
@Component({
  selector: 'app-wall-start-demo',
  template: `
    <div class="film" [attr.data-step]="step()" aria-hidden="true">
      <div class="wall">
        <span class="brick top">12</span>
        <span class="brick mid-left">5</span>
        <span class="brick mid-right">7</span>
        <span class="brick gap left">{{ step() >= 5 ? 2 : '?' }}</span>
        <span class="brick gap middle">{{ step() >= 3 ? 3 : '?' }}</span>
        <span class="brick right">4</span>
      </div>
      <svg class="finger" viewBox="0 0 40 50">
        <path
          d="M15 25V7a4.5 4.5 0 0 1 9 0v13l9.5 2.2A5 5 0 0 1 37 27.6L35 40a9 9 0 0 1-9 7.5h-8.6a9 9 0 0 1-7.3-3.8L4 35.4a4 4 0 0 1 6-5.2l5 4.3z"
        />
      </svg>
    </div>
    <div class="controls">
      <p class="caption" aria-hidden="true">{{ i.t(caption()) }}</p>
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
    <p class="sr-only">{{ i.t('wallDemoSummary') }}</p>
  `,
  styleUrl: './wall-start-demo.css',
})
export class WallStartDemo {
  protected readonly i = inject(LocaleService);
  private readonly film = demoFilm(() => STEP_MS);
  protected readonly step = this.film.step;
  protected readonly playing = this.film.playing;
  protected readonly caption = computed(() => CAPTIONS[this.step()] ?? CAPTIONS[0]!);

  protected toggle() {
    this.film.toggle();
  }
}
