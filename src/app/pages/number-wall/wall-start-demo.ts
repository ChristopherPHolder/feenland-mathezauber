import { Component, computed, effect, inject, input, untracked } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { FilmCaption, FilmControls } from '@feenland/ui';
import { demoFilm } from '../../shared/demo-film';
import { FILMS, filmCaptions, filmPicture, filmTimes, WallDemoKind } from './wall-films';
import { mortarTimes, wallText } from './wall-text';

/**
 * A wordless film made of the game's own bricks: how to find a gap from below or from above,
 * where to start on a wall with several gaps, or what is new about one kind of wall. The walls
 * in it are made up (`wall-films.ts`), never the wall on screen, so no film gives an answer away.
 */
@Component({
  selector: 'app-wall-start-demo',
  imports: [FilmCaption, FilmControls],
  template: `
    @let shown = picture();
    <div
      class="film"
      [attr.data-kind]="kind()"
      [attr.data-step]="step()"
      [class.is-times]="shown.times"
      [class.has-hat]="hat()"
      [style.--rows]="tallest()"
      aria-hidden="true"
    >
      <div class="wall">
        @if (shown.wish !== undefined) {
          <span class="wish" [style.--row]="shown.rows">{{ shown.wish }}</span>
        }
        @for (brick of shown.bricks; track brick.key) {
          <span
            [class]="'brick ' + brick.looks.join(' ')"
            [style.--row]="brick.row"
            [style.--x]="across(brick.row, brick.col)"
          >
            @if (brick.bow) {
              <svg class="bow" viewBox="0 0 40 22">
                <path d="M20 11 4 2v18zM20 11l16-9v18z" />
                <circle cx="20" cy="11" r="5" />
              </svg>
            }
            @if (brick.crown) {
              <svg class="crown" viewBox="0 0 40 22">
                <path d="M4 20V5l9 7 7-10 7 10 9-7v15z" />
              </svg>
            }
            {{ brick.text }}
          </span>
        }
        @for (sign of shown.signs; track sign.key) {
          <span
            class="sign"
            [style.--row]="sign.row"
            [style.--x]="across(sign.row, sign.col) + 0.5"
            >{{ sign.equal ? '=' : times() }}</span
          >
        }
        <svg
          class="finger"
          [class.is-on]="shown.finger"
          [style.--row]="shown.finger?.row ?? -1"
          [style.--x]="shown.finger ? across(shown.finger.row, shown.finger.col) : 1"
          viewBox="0 0 40 50"
        >
          <path
            d="M15 25V7a4.5 4.5 0 0 1 9 0v13l9.5 2.2A5 5 0 0 1 37 27.6L35 40a9 9 0 0 1-9 7.5h-8.6a9 9 0 0 1-7.3-3.8L4 35.4a4 4 0 0 1 6-5.2l5 4.3z"
          />
        </svg>
      </div>
    </div>
    <p class="caption" aria-hidden="true">
      <ui-film-caption [text]="captions()[step()] ?? ''" [all]="captions()" />
    </p>
    <ui-film-controls
      class="controls"
      [count]="shots()"
      [current]="step()"
      [playing]="playing()"
      [playLabel]="i.t('wallDemoReplay')"
      [pauseLabel]="i.t('wallDemoPause')"
      (toggle)="toggle()"
    />
    <p class="sr-only">{{ summary() }}</p>
  `,
  styleUrl: './wall-start-demo.css',
})
export class WallStartDemo {
  protected readonly i = inject(LocaleService);
  readonly kind = input<WallDemoKind>('start');
  protected readonly times = computed(() => mortarTimes(this.i));
  private readonly player = demoFilm(() => filmTimes(this.kind()));
  protected readonly step = this.player.step;
  protected readonly playing = this.player.playing;
  protected readonly picture = computed(() => filmPicture(this.kind(), this.step()));
  /** The tallest wall of the film, so the page never moves from one act to the next. */
  protected readonly tallest = computed(() =>
    Math.max(...FILMS[this.kind()].acts.map((act) => act.rows.length)),
  );
  /** Something sits on top of a wall: a crown, or the sign with the wanted number. */
  protected readonly hat = computed(() =>
    FILMS[this.kind()].acts.some((act) => act.crown || act.wish !== undefined),
  );
  /** Every caption, so the box can hold the tallest one and the page never moves. */
  protected readonly captions = computed(() =>
    filmCaptions(this.kind()).map((key) => wallText(this.i, key)),
  );
  protected readonly summary = computed(() => wallText(this.i, FILMS[this.kind()].summary));
  /** One numbered dot per shot after the opening rest. */
  protected readonly shots = computed(() => filmTimes(this.kind()).length - 1);

  constructor() {
    // A new level on the start screen can bring another film: play it from the start.
    let shown: WallDemoKind | undefined;
    effect(() => {
      const kind = this.kind();
      if (shown !== undefined && shown !== kind) untracked(() => this.player.replayFrom(0));
      shown = kind;
    });
  }

  /** How many bricks to the right of the left edge a brick's middle is, in a film three wide. */
  protected across(row: number, col: number): number {
    return (3 - (this.picture().cols - row)) / 2 + col;
  }
  protected toggle() {
    this.player.toggle();
  }
}
