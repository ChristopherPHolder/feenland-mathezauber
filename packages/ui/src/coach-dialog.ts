import { afterNextRender, Component, ElementRef, input, output, viewChild } from '@angular/core';

/**
 * "How to play" over a game: a full-screen modal dialog with a heading, the game's demo film
 * projected inside and one big button. It opens as soon as it renders and focuses the button;
 * Escape and the button both emit `done`, and the game removes it. The game pauses its own
 * clock while it shows.
 */
@Component({
  selector: 'ui-coach-dialog',
  template: `<dialog #dialog [attr.aria-label]="heading()" (cancel)="cancel($event)">
    <div class="card">
      <h2>{{ heading() }}</h2>
      <ng-content />
      <button class="button primary" type="button" (click)="done.emit()">
        {{ goLabel() }}
      </button>
    </div>
  </dialog>`,
  styles: `
    dialog {
      inset: 0;
      width: 100%;
      height: 100%;
      max-width: none;
      max-height: none;
      margin: 0;
      padding: max(12px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right))
        max(12px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left));
      border: 0;
      background: transparent;
      overflow: auto;
    }
    dialog:modal {
      overscroll-behavior: contain;
    }
    dialog[open] {
      display: grid;
      place-items: center;
    }
    dialog::backdrop {
      background: var(--coach-backdrop, rgb(22 38 79 / 0.55));
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
    }
    .card {
      display: grid;
      gap: 12px;
      justify-items: center;
      width: 100%;
      max-width: 420px;
      padding: 18px 18px 20px;
      border-radius: var(--radius-panel);
      background: var(--cream);
      box-shadow: var(--shadow-float);
      color: var(--ink);
    }
    h2 {
      margin: 0;
      font-size: 24px;
    }
    .button {
      width: 100%;
      max-width: 300px;
    }
  `,
})
export class CoachDialog {
  readonly heading = input.required<string>();
  /** The button's label, like "Got it!". */
  readonly goLabel = input.required<string>();
  readonly done = output<void>();
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => {
      const dialog = this.dialog().nativeElement;
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      dialog.querySelector<HTMLElement>('.button.primary')?.focus({ preventScroll: true });
    });
  }

  /** Escape closes the dialog the same way the button does. */
  protected cancel(event: Event) {
    event.preventDefault();
    this.done.emit();
  }
}
