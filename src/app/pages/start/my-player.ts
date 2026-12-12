import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Avatar, Icon } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { defaultAvatar } from '../../core/players/player-colours';
import { playerText, type PlayerMessageKey } from '../../core/players/player-messages';
import { Players } from '../../core/players/players';
import {
  FIELD_QUESTIONS,
  type PlayerDraft,
  type PlayerField,
  PlayerFieldView,
} from './player-field';

const SECTIONS: readonly PlayerField[] = ['avatar', 'name', 'colour', 'age', 'gender'];

/**
 * The player page (issue #514): the child changes their name, colour, avatar and the rest any
 * time, and a guest can be removed from the device with everything they saved.
 */
@Component({
  selector: 'app-my-player',
  imports: [Avatar, Icon, PlayerFieldView, RouterLink],
  template: `@if (players.current(); as player) {
    <section class="me" aria-labelledby="me-title">
      <div class="head">
        <ui-avatar [spec]="draft().avatar" />
        <div>
          <h1 id="me-title">{{ t('editTitle') }}</h1>
          <p class="lead">{{ t('editHelp') }}</p>
        </div>
      </div>
      <form (submit)="save($event)">
        @for (field of sections; track field) {
          <section class="panel" [attr.aria-labelledby]="'me-' + field">
            <h2 [id]="'me-' + field">{{ t(questions[field]) }}</h2>
            <app-player-field
              [field]="field"
              [(draft)]="draft"
              [compact]="true"
              [questionHidden]="true"
              [nameMissing]="nameMissing()"
              idPrefix="me"
            />
          </section>
        }
        <div class="actions">
          <a class="button secondary" routerLink="/start"
            ><ui-icon kind="swap" />{{ t('switchPlayer') }}</a
          >
          <button type="submit" class="button primary">
            <ui-icon kind="check" />{{ t('save') }}
          </button>
        </div>
        <p class="status" role="status">{{ savedNote() ? t('saved') : '' }}</p>
      </form>
      <button type="button" class="remove" (click)="removeDialog.showModal()">
        {{ t('removePlayer') }}
      </button>
      <dialog #removeDialog aria-labelledby="remove-title" aria-describedby="remove-text">
        <h2 id="remove-title">{{ t('removeTitle', { name: player.name }) }}</h2>
        <p id="remove-text">{{ t('removeText', { name: player.name }) }}</p>
        <button
          type="button"
          class="button primary"
          (click)="removeDialog.close(); remove(player.id)"
        >
          {{ t('removeYes') }}
        </button>
        <button type="button" class="button secondary" (click)="removeDialog.close()" autofocus>
          {{ t('cancel') }}
        </button>
      </dialog>
    </section>
  }`,
  styleUrl: './my-player.css',
})
export class MyPlayer {
  protected readonly i = inject(LocaleService);
  protected readonly players = inject(Players);
  private readonly router = inject(Router);
  protected readonly sections = SECTIONS;
  protected readonly questions = FIELD_QUESTIONS;
  protected readonly nameMissing = signal(false);
  protected readonly savedNote = signal(false);
  protected readonly draft = signal<PlayerDraft>(this.fromPlayer());
  private readonly current = computed(() => this.players.current());

  constructor() {
    if (!this.current()) void this.router.navigateByUrl('/start');
  }

  protected t(key: PlayerMessageKey, values: Record<string, string | number> = {}) {
    return playerText(this.i.locale(), key, values);
  }

  protected save(event: Event) {
    event.preventDefault();
    const player = this.current();
    const draft = this.draft();
    if (!player) return;
    if (!draft.name.trim()) {
      this.nameMissing.set(true);
      return;
    }
    this.nameMissing.set(false);
    this.players.update(player.id, { ...draft, name: draft.name.trim() });
    this.savedNote.set(true);
  }

  protected remove(id: string) {
    this.players.remove(id);
  }

  private fromPlayer(): PlayerDraft {
    const player = this.players.current();
    return {
      name: player?.name ?? '',
      age: player?.age ?? null,
      gender: player?.gender ?? null,
      colour: player?.colour ?? null,
      avatar: player?.avatar ?? defaultAvatar(player?.colour ?? null),
    };
  }
}
