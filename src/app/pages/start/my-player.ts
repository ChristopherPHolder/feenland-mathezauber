import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Avatar, Icon } from '@feenland/ui';
import { needsName } from '../../core/accounts/guest-saves';
import { loginText, type LoginMessageKey } from '../../core/accounts/login-messages';
import { PlayerAccounts } from '../../core/accounts/player-accounts';
import { LocaleService } from '../../core/locale';
import { defaultAvatar } from '../../core/players/player-colours';
import { playerText, type PlayerMessageKey } from '../../core/players/player-messages';
import { Players } from '../../core/players/players';
import { skillText, type SkillMessageKey } from '../../core/skills/skill-messages';
import {
  FIELD_QUESTIONS,
  type PlayerDraft,
  type PlayerField,
  PlayerFieldView,
} from './player-field';
import { AvatarPicturePipe } from '../../shared/three/hero/avatar-picture.pipe';
import { ChangePattern } from './change-pattern';

const SECTIONS: readonly PlayerField[] = ['avatar', 'name', 'colour', 'age', 'gender'];
/** A child with an account changes their look here; a grown-up changes the rest. */
const LINKED_SECTIONS: readonly PlayerField[] = ['avatar', 'colour'];

/**
 * The player page (issue #514): the child changes their name, colour, avatar and the rest any
 * time, and a guest can be removed from the device with everything they saved. A child with an
 * account changes their own pattern lock here too (issue #603).
 */
@Component({
  selector: 'app-my-player',
  imports: [AvatarPicturePipe, Avatar, ChangePattern, Icon, PlayerFieldView, RouterLink],
  template: `@if (players.current(); as player) {
    <section class="me" aria-labelledby="me-title">
      <div class="head">
        <ui-avatar [spec]="draft().avatar" [picture]="(draft().avatar | avatarPicture)()" />
        <div>
          <h1 id="me-title">{{ t('editTitle') }}</h1>
          <p class="lead">{{ t('editHelp') }}</p>
          @if (player.account; as account) {
            @if (account.username) {
              <p class="username">{{ l('username', { username: account.username }) }}</p>
            }
            <p class="note">{{ l('grownUpFields') }}</p>
          }
        </div>
      </div>
      @if (player.account?.username && accounts.needsLogIn(player.id)) {
        <p class="again">
          {{ l('logInAgainHelp') }}
          <a
            class="button secondary"
            routerLink="/start/login"
            [queryParams]="{ username: player.account?.username }"
            >{{ l('logInAgain') }}</a
          >
        </p>
      }
      <form (submit)="save($event)">
        @for (field of player.account ? linkedSections : sections; track field) {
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
      @if (
        player.account?.kind === 'child' &&
        player.account?.username &&
        !accounts.needsLogIn(player.id)
      ) {
        <app-change-pattern />
      }
      @if (!player.account && !accounts.classroom()) {
        <section class="panel keep" aria-labelledby="keep-title">
          <div class="keep-art" aria-hidden="true">
            <ui-avatar
              [spec]="player.avatar ?? draft().avatar"
              [picture]="(player.avatar ?? draft().avatar | avatarPicture)()"
            />
            <ui-icon kind="arrow" />
            <svg viewBox="0 0 96 64" class="devices">
              <rect x="4" y="6" width="36" height="52" rx="6" />
              <circle cx="22" cy="51" r="2.5" />
              <rect x="50" y="14" width="38" height="28" rx="4" />
              <path d="M44 48h50l-4 6H48z" />
            </svg>
          </div>
          <div>
            <h2 id="keep-title">{{ l('keepTitle') }}</h2>
            <p>{{ l('keepText') }}</p>
            @if (canKeep()) {
              <a
                class="button primary"
                routerLink="/account/keep"
                [queryParams]="{ players: player.id }"
                ><ui-icon kind="star" />{{ l('keepButton') }}</a
              >
            } @else {
              <p class="note">{{ l('keepNameFirst') }}</p>
            }
          </div>
        </section>
      }
      <a class="report-link" routerLink="/account/progress">
        <span>
          <strong>{{ player.name ? s('link', { name: player.name }) : s('linkPlain') }}</strong>
          <span>{{ s('linkHelp') }}</span>
        </span>
        <ui-icon kind="arrow" />
      </a>
      @if (player.account) {
        <button type="button" class="remove" (click)="logOutDialog.showModal()">
          {{ l('logOut') }}
        </button>
        <dialog #logOutDialog aria-labelledby="logout-title" aria-describedby="logout-text">
          <h2 id="logout-title">{{ l('logOutTitle', { name: player.name }) }}</h2>
          <p id="logout-text">{{ l('logOutText') }}</p>
          <p class="problem" role="alert">{{ logOutFailed() ? l('logOutOffline') : '' }}</p>
          <button
            type="button"
            class="button primary"
            [disabled]="loggingOut()"
            (click)="logOut(logOutDialog)"
          >
            {{ l('logOut') }}
          </button>
          <button type="button" class="button secondary" (click)="logOutDialog.close()" autofocus>
            {{ t('cancel') }}
          </button>
        </dialog>
      } @else {
        <button type="button" class="remove" (click)="removeDialog.showModal()">
          {{ t('removePlayer') }}
        </button>
      }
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
  protected readonly accounts = inject(PlayerAccounts);
  protected readonly sections = SECTIONS;
  protected readonly linkedSections = LINKED_SECTIONS;
  protected readonly loggingOut = signal(false);
  protected readonly logOutFailed = signal(false);
  protected readonly questions = FIELD_QUESTIONS;
  protected readonly nameMissing = signal(false);
  protected readonly savedNote = signal(false);
  protected readonly draft = signal<PlayerDraft>(this.fromPlayer());
  private readonly current = computed(() => this.players.current());
  /** A guest from older saves names themselves first; then a grown-up can keep their progress. */
  protected readonly canKeep = computed(() => {
    const player = this.current();
    return !!player && !needsName(player);
  });

  constructor() {
    if (!this.current()) void this.router.navigateByUrl('/start');
  }

  protected t(key: PlayerMessageKey, values: Record<string, string | number> = {}) {
    return playerText(this.i.locale(), key, values);
  }

  protected l(key: LoginMessageKey, values: Record<string, string | number> = {}) {
    return loginText(this.i.locale(), key, values);
  }

  protected s(key: SkillMessageKey, values: Record<string, string | number> = {}) {
    return skillText(this.i.locale(), key, values);
  }

  protected async logOut(dialog: HTMLDialogElement) {
    this.loggingOut.set(true);
    this.logOutFailed.set(false);
    const outcome = await this.accounts.logOut();
    this.loggingOut.set(false);
    if (outcome === 'offline') this.logOutFailed.set(true);
    else dialog.close();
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
    if (player.account) {
      // Name, age and the rest belong to the grown-up's side; the child keeps their look.
      this.players.update(player.id, { avatar: draft.avatar, colour: draft.colour });
      void this.accounts.updateLook({ avatar: draft.avatar, colour: draft.colour });
    } else {
      this.players.update(player.id, { ...draft, name: draft.name.trim() });
    }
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
