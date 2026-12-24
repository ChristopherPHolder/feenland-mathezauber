import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { ConfirmDialog } from '../../shared/confirm-dialog';
import { peopleError } from './people-api';

/** One change to ask about, make and report. */
export interface AdminChange {
  readonly heading: string;
  readonly text: string;
  readonly confirm: string;
  /** For what can't be undone: the owner ticks this first. */
  readonly check?: string;
  readonly run: () => Promise<unknown>;
  /** What to say afterwards; nothing when the page moves on. */
  readonly done?: string;
}

/**
 * Asks before a change, makes it, and says how it went. The message takes the focus, because the
 * button that was pressed is often gone by then.
 */
@Component({
  selector: 'app-admin-ask',
  imports: [ConfirmDialog],
  template: `<p
      #outcome
      class="outcome"
      role="status"
      tabindex="-1"
      [class.is-failed]="failed()"
      [class.is-empty]="!message()"
    >
      {{ message() }}
    </p>
    <app-confirm-dialog
      [heading]="change()?.heading ?? ''"
      [text]="change()?.text ?? ''"
      [confirmLabel]="change()?.confirm ?? ''"
      [checkLabel]="change()?.check ?? null"
      cancelLabel="Cancel"
      (confirmed)="make(change())"
    />`,
  styles: `
    .outcome {
      margin: 0 0 var(--space-medium);
      padding: 12px 16px;
      border-radius: var(--radius-chip);
      background: var(--success-tint);
      color: var(--success-strong);
      font-weight: 600;
    }
    .outcome.is-failed {
      background: var(--pink-ground);
      color: var(--pink-deep);
    }
    .outcome.is-empty {
      margin: 0;
      padding: 0;
    }
  `,
})
export class AdminAsk {
  private readonly injector = inject(Injector);
  private readonly dialog = viewChild.required(ConfirmDialog);
  private readonly outcome = viewChild.required<ElementRef<HTMLElement>>('outcome');
  protected readonly change = signal<AdminChange | null>(null);
  protected readonly message = signal('');
  protected readonly failed = signal(false);
  /** A change is on its way; the page holds its other buttons back. */
  readonly busy = signal(false);

  ask(change: AdminChange) {
    if (this.busy()) return;
    this.change.set(change);
    this.dialog().open();
  }

  /** Makes a change that needs no question, such as putting somebody back. */
  async make(change: Pick<AdminChange, 'run' | 'done'> | null) {
    if (!change || this.busy()) return;
    this.busy.set(true);
    this.message.set('');
    try {
      await change.run();
      this.tell(change.done ?? '', false);
    } catch (error) {
      this.tell(peopleError(error), true);
    } finally {
      this.busy.set(false);
    }
  }

  private tell(message: string, failed: boolean) {
    this.failed.set(failed);
    this.message.set(message);
    if (!message) return;
    afterNextRender(() => this.outcome().nativeElement.focus(), { injector: this.injector });
  }
}
