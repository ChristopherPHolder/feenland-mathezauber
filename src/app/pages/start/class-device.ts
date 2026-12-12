import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Icon } from '@feenland/ui';
import { loginText, type LoginMessageKey } from '../../core/accounts/login-messages';
import { PlayerAccounts } from '../../core/accounts/player-accounts';
import { LocaleService } from '../../core/locale';

type State = 'working' | 'ready' | 'invalid' | 'offline' | 'none';

/**
 * A classroom device (issue #514). A grown-up's "use this device for the class" opens
 * `/start/device#token=<device token>` here (a link or its QR code; `?token=` works too, but the
 * fragment never reaches a server or a referrer); the token is checked
 * against the class roster, kept on the device and taken out of the address at once. From then
 * on "Who's playing?" shows the class. Without a token the page says which class the device
 * belongs to and lets a grown-up stop using it for the class.
 */
@Component({
  selector: 'app-class-device',
  imports: [Icon, RouterLink],
  template: `<section class="device" aria-labelledby="device-title">
    <h1 id="device-title">{{ t('deviceTitle') }}</h1>
    <p class="state" role="status">
      @switch (state()) {
        @case ('working') {
          {{ t('deviceWorking') }}
        }
        @case ('ready') {
          {{ t('deviceReady', { name: accounts.classroom()?.group?.name ?? '' }) }}
        }
        @case ('invalid') {
          {{ t('deviceInvalid') }}
        }
        @case ('offline') {
          {{ t('offline') }}
        }
        @default {
          {{ t('deviceNone') }}
        }
      }
    </p>
    @if (state() !== 'working') {
      <a class="button primary" routerLink="/start"><ui-icon kind="play" />{{ t('devicePlay') }}</a>
    }
    @if (state() === 'ready') {
      <div class="grown-ups">
        <p>{{ t('deviceForgetHelp') }}</p>
        <button type="button" class="link" (click)="forget()">
          {{ t('deviceForget', { name: accounts.classroom()?.group?.name ?? '' }) }}
        </button>
      </div>
    }
  </section>`,
  styles: `
    :host {
      display: block;
    }
    .device {
      max-width: 720px;
      margin: 0 auto;
      padding: var(--space-large) 20px var(--space-section);
    }
    h1 {
      margin: 0 0 var(--space-medium);
      font-size: clamp(28px, 4.4vw, 42px);
    }
    .state {
      margin: 0 0 var(--space-large);
      font-size: 21px;
    }
    .button ui-icon {
      margin-right: 6px;
    }
    .grown-ups {
      margin-top: var(--space-section);
      color: var(--muted);
    }
    .grown-ups p {
      margin: 0;
    }
    .link {
      min-height: 46px;
      padding: 8px 0;
      border: 0;
      background: none;
      color: var(--pink-deep);
      font-size: 17px;
      text-align: left;
      text-decoration: underline;
      text-underline-offset: 4px;
    }
    .link:focus-visible {
      outline: 3px solid var(--focus);
      outline-offset: 3px;
    }
  `,
})
export class ClassDevice {
  protected readonly i = inject(LocaleService);
  protected readonly accounts = inject(PlayerAccounts);
  private readonly router = inject(Router);
  protected readonly state = signal<State>(this.accounts.classroom() ? 'ready' : 'none');

  constructor() {
    const route = inject(ActivatedRoute).snapshot;
    const token =
      new URLSearchParams(route.fragment ?? '').get('token') ?? route.queryParamMap.get('token');
    if (token) void this.pair(token);
  }

  protected t(key: LoginMessageKey, values: Record<string, string | number> = {}) {
    return loginText(this.i.locale(), key, values);
  }

  protected forget() {
    this.accounts.forgetDevice();
    this.state.set('none');
  }

  private async pair(token: string) {
    this.state.set('working');
    // The token must not stay in the address bar or the history.
    void this.router.navigate(['/start/device'], { replaceUrl: true });
    const result = await this.accounts.pairDevice(token);
    this.state.set(result === 'ok' ? 'ready' : result);
  }
}
