import { Component, computed, inject } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { Offline } from '../../core/offline/offline';
import { type OfflineMessageKey, offlineText } from '../../core/offline/offline-messages';

/** "Without internet": takes every game along for a journey (issue #640). */
@Component({
  selector: 'app-offline-settings',
  template: `<section class="panel switches" aria-labelledby="offline-title">
    <h2 id="offline-title">{{ t('title') }}</h2>
    <p id="offline-help">{{ t('help') }}</p>
    <label class="switch-row">
      <span>{{ t('takeAll') }}</span>
      <input
        #all
        type="checkbox"
        switch
        role="switch"
        aria-describedby="offline-help"
        [checked]="offline.all()"
        (change)="offline.takeAll(all.checked)"
      />
    </label>
    @if (offline.all() && !offline.ready() && offline.progress(); as progress) {
      <progress
        [value]="progress.done"
        [max]="progress.total"
        aria-labelledby="offline-title"
      ></progress>
    }
    <p class="state" role="status">{{ state() }}</p>
  </section>`,
  styleUrls: ['./settings.css'],
  styles: `
    h2 {
      margin: 0 0 8px;
      font-size: 22px;
    }
    progress {
      appearance: none;
      display: block;
      width: 100%;
      height: 14px;
      border: 0;
      border-radius: 7px;
      overflow: hidden;
      background: #e6dfc8;
    }
    progress::-webkit-progress-bar {
      background: #e6dfc8;
    }
    progress::-webkit-progress-value {
      border-radius: 7px;
      background: var(--success);
    }
    progress::-moz-progress-bar {
      border-radius: 7px;
      background: var(--success);
    }
    .state:not(:empty) {
      margin-top: 8px;
      font-weight: 600;
    }
  `,
})
export class OfflineSettings {
  protected readonly offline = inject(Offline);
  private readonly i = inject(LocaleService);
  /** The line under the switch; steps of ten, so a screen reader is not read every file. */
  protected readonly state = computed(() => {
    if (!this.offline.all()) return '';
    if (this.offline.ready()) return this.t('ready');
    const progress = this.offline.progress();
    if (!progress) return this.t(this.offline.packing() ? 'packingSoon' : 'waiting');
    return this.t('packing', {
      done: Math.floor(progress.done / 10) * 10,
      total: progress.total,
    });
  });

  constructor() {
    void this.offline.check();
  }

  protected t(key: OfflineMessageKey, values: Record<string, string | number> = {}) {
    return offlineText(this.i.locale(), key, values);
  }
}
