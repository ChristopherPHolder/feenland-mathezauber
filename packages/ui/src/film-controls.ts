import { Component, computed, input, output } from '@angular/core';

/**
 * The controls under a demo film: numbered step dots that light up as the film moves on, and
 * one round button that pauses a playing film or plays it (again). The caller owns the film:
 * it passes the shot on screen and whether it plays, and flips it on `toggle`.
 */
@Component({
  selector: 'ui-film-controls',
  template: `
    <ol class="steps" aria-hidden="true">
      @for (n of numbers(); track n) {
        <li [class.on]="current() === n" [class.done]="current() > n">{{ n }}</li>
      }
    </ol>
    <button
      type="button"
      class="play"
      [attr.aria-label]="playing() ? pauseLabel() : playLabel()"
      [title]="playing() ? pauseLabel() : playLabel()"
      (click)="toggle.emit()"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        @if (playing()) {
          <path d="M8 5v14M16 5v14" />
        } @else {
          <path d="M7 4v16l13-8z" />
        }
      </svg>
    </button>
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
    }
    .steps {
      display: var(--film-steps, flex);
      gap: 4px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .steps li {
      display: grid;
      place-items: center;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: var(--ground);
      color: var(--muted);
      font-size: 13px;
      font-weight: 600;
    }
    .steps li.on {
      background: var(--violet);
      color: var(--paper);
    }
    .steps li.done {
      background: var(--success-ground);
      color: var(--ink);
    }
    .play {
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      padding: 0;
      border: 2px solid var(--violet);
      border-radius: 50%;
      background: var(--paper);
      color: var(--violet);
      cursor: pointer;
    }
    .play:focus-visible {
      outline: 3px solid var(--focus);
      outline-offset: 3px;
    }
    .play svg {
      width: 20px;
      height: 20px;
      fill: currentColor;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
    }
  `,
})
export class FilmControls {
  /** How many numbered steps the film has. */
  readonly count = input.required<number>();
  /** The step on screen, from 1; 0 before the first. */
  readonly current = input.required<number>();
  readonly playing = input.required<boolean>();
  /** Announced while the film rests, e.g. "Play again". */
  readonly playLabel = input.required<string>();
  /** Announced while the film plays, e.g. "Pause". */
  readonly pauseLabel = input.required<string>();
  readonly toggle = output();

  protected readonly numbers = computed(() =>
    Array.from({ length: Math.max(0, this.count()) }, (_, index) => index + 1),
  );
}
