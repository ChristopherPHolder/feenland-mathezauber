import { afterNextRender, Component, ElementRef, input, output, viewChild } from '@angular/core';

/**
 * A full-screen "how to play" dialog: a title, whatever the game projects (its demo film), and
 * one button to carry on. It opens as a modal as soon as it renders and reports `done` when the
 * child taps the button or presses Escape; the game removes it and resumes its timers.
 *
 *     @if (coachOpen()) {
 *       <ui-coach-dialog [title]="t('demoTitle')" [go]="t('coachGo')" (done)="closeCoach()">
 *         <app-my-demo />
 *       </ui-coach-dialog>
 *     }
 */
@Component({
  selector: 'ui-coach-dialog',
  template: `<dialog #dialog aria-labelledby="ui-coach-title" (cancel)="cancel($event)">
    <div class="card">
      <h2 id="ui-coach-title">{{ title() }}</h2>
      <ng-content />
      <button class="button primary" type="button" (click)="done.emit()">{{ go() }}</button>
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
      overflow: hidden;
      overscroll-behavior: contain;
      background: rgb(43 34 62 / 0.55);
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
    }
    .card {
      display: grid;
      gap: 12px;
      justify-items: center;
      width: 100%;
      max-width: 400px;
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
  readonly title = input.required<string>();
  /** The button that closes it, already worded: "Got it!". */
  readonly go = input.required<string>();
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
