import { DOCUMENT } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LocaleService } from '../../core/locale';
import { type MoveMessageKey, moveText } from '../../core/site/move-messages';
import { decodeMove, type MovePackage, unpackMove } from '../../core/site/move-package';

type Step = 'reading' | 'ask' | 'busy' | 'done' | 'failed' | 'nothing';

/**
 * scoluna.com/move: the far end of "Keep my progress" (issue #597). The old address sends its
 * players and saves in the link's fragment; this page drops the fragment from the address bar
 * at once, shows who is coming and writes them in only after a yes. Starting to play reloads
 * the app, so the players are picked up the way every start picks them up.
 */
@Component({
  selector: 'app-move-page',
  imports: [RouterLink],
  template: `<section class="page narrow move" aria-labelledby="move-title">
    <h1 id="move-title">{{ t('moveTitle') }}</h1>
    @switch (step()) {
      @case ('ask') {
        <p>{{ t('moveWho') }}</p>
        <ul class="who">
          @for (player of pack()!.players; track player.id) {
            <li>{{ player.name || '…' }}</li>
          }
        </ul>
        <div class="actions">
          <button class="button primary" type="button" (click)="bring()">
            {{ t('moveYes') }}
          </button>
          <a class="button secondary" routerLink="/">{{ t('moveNo') }}</a>
        </div>
        <p class="safe">{{ t('moveSafe') }}</p>
      }
      @case ('busy') {
        <p role="status">{{ t('moveBusy') }}</p>
      }
      @case ('done') {
        <p role="status">{{ added() ? t('moveDone') : t('moveDoneNone') }}</p>
        @if (alreadyHere()) {
          <p>{{ t('moveAlready', { n: alreadyHere() }) }}</p>
        }
        <div class="actions">
          <button class="button primary" type="button" (click)="play()">{{ t('movePlay') }}</button>
        </div>
      }
      @case ('failed') {
        <p role="alert">{{ t('moveFailed') }}</p>
      }
      @case ('nothing') {
        <p>{{ t('moveNothing') }}</p>
        <div class="actions">
          <a class="button primary" routerLink="/">{{ t('movePlay') }}</a>
        </div>
      }
    }
  </section>`,
  styles: `
    .who {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      padding: 0;
      list-style: none;
    }
    .who li {
      padding: 8px 16px;
      border-radius: 999px;
      background: var(--page-cream);
      color: var(--night-sky);
      font-weight: 600;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin-top: 20px;
    }
    .safe {
      margin-top: 18px;
      color: var(--muted);
    }
  `,
})
export class MovePage {
  private readonly document = inject(DOCUMENT);
  private readonly i = inject(LocaleService);
  protected readonly step = signal<Step>('reading');
  protected readonly pack = signal<MovePackage | null>(null);
  protected readonly added = signal(0);
  protected readonly alreadyHere = signal(0);

  constructor() {
    const location = this.document.location;
    const text = location.hash.slice(1);
    // The saves (and any login tokens) never stay in the address bar or the history.
    if (text) this.document.defaultView?.history.replaceState(null, '', location.pathname);
    void this.read(text);
  }

  protected t(key: MoveMessageKey, values: Record<string, string | number> = {}) {
    return moveText(this.i.locale(), key, values);
  }

  protected bring() {
    const pack = this.pack();
    const local = this.storage();
    if (!pack || !local) {
      this.step.set('failed');
      return;
    }
    this.step.set('busy');
    const outcome = unpackMove(local, pack);
    if (!outcome.ok) {
      this.step.set('failed');
      return;
    }
    this.added.set(outcome.added.length);
    this.alreadyHere.set(outcome.alreadyHere);
    this.step.set('done');
  }

  /** A full start, so the moved players are read the way every start reads them. */
  protected play() {
    this.document.location.assign('/');
  }

  private async read(text: string) {
    const pack = text ? await decodeMove(text) : null;
    if (!pack || pack.players.length === 0) {
      this.step.set(text ? 'failed' : 'nothing');
      return;
    }
    this.pack.set(pack);
    this.step.set('ask');
  }

  private storage(): Storage | undefined {
    try {
      return this.document.defaultView?.localStorage;
    } catch {
      return undefined;
    }
  }
}
