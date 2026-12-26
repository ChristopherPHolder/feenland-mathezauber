import { NgOptimizedImage } from '@angular/common';
import {
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  inject,
  output,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { LocaleService } from '../core/locale';
import { type MoveMessageKey, moveText } from '../core/site/move-messages';
import { MoveNotice, RETIREMENT_DATE } from '../core/site/move-notice';
import { hasProgress } from '../core/site/move-package';

/**
 * "We've moved to scoluna.com!" on the old address (issue #597). Not a dialog: it sits at the
 * top of the page and never blocks play. A device with saves is led to keep its progress first;
 * one without is sent straight to the new address.
 */
@Component({
  selector: 'app-move-notice',
  imports: [NgOptimizedImage, RouterLink],
  template: `<section class="move-notice" aria-labelledby="move-notice-title" tabindex="-1">
    <img ngSrc="/logo.svg" width="64" height="64" alt="" />
    <div class="body">
      <h2 id="move-notice-title">{{ t('noticeTitle') }}</h2>
      <p>{{ dateLine() }}</p>
      @if (saves) {
        <p>{{ t('noticeSaves') }}</p>
      }
      <div class="actions">
        @if (saves) {
          <button class="button primary" type="button" [disabled]="packing()" (click)="keep()">
            {{ packing() ? t('packing') : t('keep') }}
          </button>
        } @else {
          <a class="button primary" [href]="notice.newAddress()">{{ t('go') }}</a>
        }
        <button class="button secondary" type="button" (click)="later()">{{ t('later') }}</button>
      </div>
      @if (saves && guests) {
        <a class="account" routerLink="/account/keep">{{ t('keepAccount') }}</a>
      }
      @if (failed()) {
        <p class="failed" role="alert">{{ t('packFailed') }}</p>
      }
    </div>
  </section>`,
  styles: `
    :host {
      display: block;
      padding: 12px 20px 0;
    }
    .move-notice {
      display: flex;
      gap: 18px;
      align-items: flex-start;
      max-width: 860px;
      margin: 0 auto;
      padding: 20px 22px;
      border-radius: 24px;
      border: 1px solid #fff6d633;
      background: var(--night-sky);
      color: var(--page-cream);
      box-shadow: var(--shadow-rest);
    }
    .move-notice:focus-visible {
      outline: 3px solid var(--moon-gold);
      outline-offset: 3px;
    }
    img {
      flex: none;
      border-radius: 50%;
    }
    h2 {
      margin: 0 0 6px;
      color: #fff;
      font-size: clamp(21px, 2.6vw, 26px);
      line-height: 1.2;
    }
    p {
      margin: 0 0 8px;
      line-height: 1.4;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 12px;
    }
    .account {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      color: #ffdc67;
      font-weight: 600;
    }
    .failed {
      margin-top: 10px;
      color: #ffd2dc;
      font-weight: 600;
    }
    @media (max-width: 540px) {
      .move-notice {
        flex-direction: column;
        gap: 10px;
      }
      img {
        width: 48px;
        height: 48px;
      }
      .actions .button {
        flex: 1 1 100%;
      }
    }
  `,
})
export class MoveNoticeCard {
  protected readonly notice = inject(MoveNotice);
  private readonly i = inject(LocaleService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** The notice went away; the shell moves focus back to the page. */
  readonly closed = output();
  /** Whether the device holds players or saves that would stay behind. */
  protected readonly saves = hasProgress(this.notice.storage());
  protected readonly guests = this.notice.hasGuests();
  protected readonly packing = signal(false);
  protected readonly failed = signal(false);
  protected readonly dateLine = computed(() =>
    this.t('noticeDate', {
      date: new Intl.DateTimeFormat(this.i.locale(), {
        dateStyle: 'long',
        timeZone: 'UTC',
      }).format(RETIREMENT_DATE),
    }),
  );

  protected t(key: MoveMessageKey, values: Record<string, string | number> = {}) {
    return moveText(this.i.locale(), key, values);
  }

  constructor() {
    // The footer's link opened it: the notice is at the top of the page, so go there.
    afterRenderEffect(() => {
      if (this.notice.asked()) {
        this.host.nativeElement.querySelector<HTMLElement>('.move-notice')?.focus();
      }
    });
  }

  protected async keep() {
    this.packing.set(true);
    this.failed.set(false);
    if (!(await this.notice.keepProgress())) {
      this.packing.set(false);
      this.failed.set(true);
    }
  }

  protected later() {
    this.notice.later();
    this.closed.emit();
  }
}
