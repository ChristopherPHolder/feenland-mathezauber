import { Component, computed, inject, input, output } from '@angular/core';
import { LocaleService } from '../../core/locale';
import type { Mark } from './agent-code';
import { AgentMark } from './agent-mark';
import { agentText, type AgentMessageKey } from './agent-messages';

/** A letter to pick, or a sign with its letter. */
export interface Pick {
  readonly id: string;
  readonly letter: string;
  readonly sign: Mark | null;
  /** The lamp has sorted it out. */
  readonly dim: boolean;
  readonly label: string;
}

/** The desk: the letters to pick from, or the way to turn the wheel, and the lamp. */
@Component({
  selector: 'app-agent-desk',
  imports: [AgentMark],
  template: `
    @if (turns()) {
      <div class="wheel" role="group" [attr.aria-label]="t('wheelLabel')">
        <button
          type="button"
          class="turn back"
          [class.calls]="guide() === 'turn'"
          [disabled]="disabled()"
          [attr.aria-label]="t('back')"
          (click)="turned.emit(-1)"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 12a8 8 0 1 1 3 6.200M4 6v6h6" />
          </svg>
        </button>
        <button
          type="button"
          class="turn on"
          [class.calls]="guide() === 'turn'"
          [disabled]="disabled()"
          [attr.aria-label]="t('on')"
          (click)="turned.emit(1)"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20 12a8 8 0 1 0-3 6.200M20 6v6h-6" />
          </svg>
        </button>
      </div>
    } @else {
      <div
        class="picks"
        role="group"
        [class.chips]="chips()"
        [style.--n]="picks().length"
        [style.--half]="half()"
        [attr.aria-label]="t(chips() ? 'chipsLabel' : 'picksLabel')"
      >
        @for (pick of picks(); track pick.id) {
          <button
            type="button"
            class="pick"
            [class.dim]="pick.dim"
            [class.writes]="writes()"
            [attr.data-pick]="pick.id"
            [disabled]="disabled()"
            (click)="picked.emit(pick.id)"
          >
            <span class="sr-only">{{ pick.label }}</span>
            @if (pick.sign; as sign) {
              <app-agent-mark class="sign" [mark]="sign" />
            }
            <span class="letter" aria-hidden="true">{{ pick.letter }}</span>
          </button>
        }
      </div>
    }
    <button
      type="button"
      class="tool lamp"
      [class.on]="lamp()"
      [class.calls]="guide() === 'lamp'"
      [disabled]="disabled()"
      [attr.aria-label]="t('lampLong')"
      [attr.aria-pressed]="lamp()"
      (click)="help.emit()"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M8 15a6.500 6.500 0 1 1 8 0v2.500H8zM9.500 21h5" />
      </svg>
      <span aria-hidden="true">{{ t('lamp') }}</span>
    </button>
    @if (turns()) {
      <button
        type="button"
        class="tool read"
        [class.calls]="guide() === 'read'"
        [disabled]="disabled()"
        (click)="reads.emit()"
      >
        {{ t('read') }}
      </button>
    }
  `,
  styleUrl: './agent-desk.css',
  host: { '[class.is-wheel]': 'turns()', '[class.calls-picks]': "guide() === 'picks'" },
})
export class AgentDesk {
  private readonly i = inject(LocaleService);
  readonly picks = input.required<readonly Pick[]>();
  /** The wheel is turned, and there is nothing to pick. */
  readonly turns = input(false);
  /** The child looks for a sign, not for a letter. */
  readonly writes = input(false);
  readonly lamp = input(false);
  readonly disabled = input(false);
  /** What hops to say "use me next". */
  readonly guide = input<string | null>(null);
  readonly picked = output<string>();
  readonly turned = output<number>();
  readonly help = output<void>();
  readonly reads = output<void>();

  protected readonly chips = computed(() => this.picks().some(({ sign }) => sign));
  protected readonly half = computed(() => Math.ceil(this.picks().length / 2));
  protected t(key: AgentMessageKey) {
    return agentText(this.i.locale(), key);
  }
}
