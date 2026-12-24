import { Component, DestroyRef, effect, inject, input, signal, untracked } from '@angular/core';
import { CoachDialog } from '@feenland/ui';
import { LocaleService } from '../core/locale';
import { Offline } from '../core/offline/offline';
import { type OfflineMessageKey, offlineText } from '../core/offline/offline-messages';

/** How long the note about the missing internet stays. */
export const NOTE_MS = 8000;

/**
 * What a family sees without internet (issue #640): a short note that goes away by itself, never
 * over a game, and a friendly way on from a game that is not on this device yet.
 */
@Component({
  selector: 'app-offline-notice',
  imports: [CoachDialog],
  template: `<p role="status" [class.is-shown]="note()">
      @if (note()) {
        {{ t('offlineNow') }}
      }
    </p>
    @if (offline.missing()) {
      <ui-coach-dialog
        [heading]="t('missingTitle')"
        [goLabel]="t('missingGo')"
        (done)="offline.leaveMissing()"
      >
        <p class="missing">{{ t('missingText') }}</p>
      </ui-coach-dialog>
    }`,
  styles: `
    :host {
      position: fixed;
      /* Under the menu: the buttons to play lie at the bottom of most pages. */
      inset: calc(84px + env(safe-area-inset-top)) 0 auto;
      z-index: 50;
      display: grid;
      justify-items: center;
      padding: 0 16px;
      pointer-events: none;
    }
    [role='status'] {
      margin: 0;
    }
    [role='status'].is-shown {
      max-width: 520px;
      padding: 12px 20px;
      border-radius: 22px;
      background: #07193e;
      box-shadow: var(--shadow-float);
      color: #fff;
      font-weight: 600;
      line-height: 1.35;
      text-align: center;
    }
    .missing {
      margin: 0;
      font-size: 18px;
      line-height: 1.4;
      text-align: center;
    }
    ui-coach-dialog {
      pointer-events: auto;
    }
  `,
})
export class OfflineNotice {
  protected readonly offline = inject(Offline);
  private readonly i = inject(LocaleService);
  /** A game fills the screen: the note waits until the child comes back out. */
  readonly playing = input(false);
  protected readonly note = signal(false);
  private told = false;
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    effect(() => {
      const online = this.offline.online();
      const playing = this.playing();
      untracked(() => this.update(online, playing));
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected t(key: OfflineMessageKey) {
    return offlineText(this.i.locale(), key);
  }

  private update(online: boolean, playing: boolean) {
    if (online || playing) {
      if (online) this.told = false;
      clearTimeout(this.timer);
      this.note.set(false);
    } else if (!this.told) {
      this.told = true;
      this.note.set(true);
      this.timer = setTimeout(() => this.note.set(false), NOTE_MS);
    }
  }
}
