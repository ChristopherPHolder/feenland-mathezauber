import { Component, ElementRef, input, output, signal, viewChild } from '@angular/core';

let nextId = 0;

/**
 * Asks before something that cannot be undone. With `checkLabel` the grown-up ticks a box
 * first, so a stray tap never deletes an account.
 */
@Component({
  selector: 'app-confirm-dialog',
  template: `<dialog
    #dialog
    [attr.aria-labelledby]="id + '-title'"
    [attr.aria-describedby]="id + '-text'"
    closedby="any"
    (close)="checked.set(false)"
  >
    <h2 [id]="id + '-title'">{{ heading() }}</h2>
    <p [id]="id + '-text'">{{ text() }}</p>
    @if (checkLabel(); as label) {
      <label class="check">
        <input type="checkbox" [checked]="checked()" (change)="checked.set(!checked())" />
        <span>{{ label }}</span>
      </label>
    }
    <div class="actions">
      <button type="button" class="button secondary" (click)="close()">{{ cancelLabel() }}</button>
      <button
        type="button"
        class="button danger"
        [attr.aria-disabled]="blocked() ? 'true' : null"
        (click)="confirm()"
      >
        {{ confirmLabel() }}
      </button>
    </div>
  </dialog>`,
  styles: `
    dialog {
      max-width: min(520px, calc(100% - 32px));
    }
    h2 {
      margin: 0 0 var(--space-small);
      font-size: 26px;
    }
    p {
      margin: 0 0 var(--space-large);
      line-height: 1.5;
    }
    .check {
      display: flex;
      gap: var(--space-compact);
      align-items: flex-start;
      margin-bottom: var(--space-large);
      font-weight: 600;
    }
    .check input {
      flex: none;
      width: 24px;
      height: 24px;
      margin: 0;
      accent-color: var(--pink);
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-compact);
      justify-content: flex-end;
    }
    .danger {
      background: var(--pink-deep);
      color: var(--paper);
    }
    .danger[aria-disabled='true'] {
      background: #8d8a94;
      cursor: not-allowed;
      transform: none;
    }
  `,
})
export class ConfirmDialog {
  readonly heading = input.required<string>();
  readonly text = input.required<string>();
  readonly confirmLabel = input.required<string>();
  readonly cancelLabel = input.required<string>();
  /** When set, the grown-up ticks this box before the confirm button works. */
  readonly checkLabel = input<string | null>(null);
  readonly confirmed = output<void>();

  protected readonly id = `confirm-${nextId++}`;
  protected readonly checked = signal(false);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  open() {
    this.dialog().nativeElement.showModal();
  }

  close() {
    this.dialog().nativeElement.close();
  }

  protected blocked() {
    return this.checkLabel() !== null && !this.checked();
  }

  protected confirm() {
    if (this.blocked()) return;
    this.close();
    this.confirmed.emit();
  }
}
