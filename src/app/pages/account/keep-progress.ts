import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Avatar, Icon, Loader } from '@feenland/ui';
import type { GroupKind } from '../../core/accounts/accounts-api';
import { GrownUpApi } from '../../core/accounts/grown-up-api';
import { needsName } from '../../core/accounts/guest-saves';
import { GuestUpgrade, type UpgradeOutcome } from '../../core/accounts/guest-upgrade';
import { avatarLook, defaultAvatar } from '../../core/players/player-colours';
import type { PlayerProfile } from '../../core/players/player-storage';
import { Players } from '../../core/players/players';
import { accountTranslator, errorMessage } from './account-text';
import { FreshPatterns } from './fresh-patterns';
import { loadable } from '../../shared/loadable';
import { PatternPicture } from './pattern-picture';
import { AvatarPicturePipe } from '../../shared/three/hero/avatar-picture.pipe';

/** Where the players go: a group's id, or `new:family` / `new:classroom` to make one. */
type Destination = string;

interface Run {
  readonly guest: PlayerProfile;
  readonly outcome: UpgradeOutcome;
}

const MAX_GROUP_NAME = 40;

/**
 * "Keep my progress everywhere" for grown-ups (issue #514): the guests on this device move into
 * one of their families or classrooms, or a new one, with every save they have. Reached from
 * "My player", the start screen's hint, a new group, a group's "Add players from this device"
 * and the grown-ups' home. `?players=<id>,<id>` picks the guests, `?group=<id>` the group.
 * Afterwards each player's username and pattern are on screen, and their login cards print.
 */
@Component({
  selector: 'app-keep-progress',
  imports: [AvatarPicturePipe, Avatar, Icon, PatternPicture, RouterLink, Loader],
  template: `@if (kept().length === 0) {
      <h1 id="keep-title">{{ title() }}</h1>
      <p class="lead">{{ t('keepLead') }}</p>
      @if (guests().length === 0) {
        <p class="note">{{ t('keepNoGuests') }}</p>
      } @else {
        <form class="panel" aria-labelledby="keep-title" (submit)="keep($event)" novalidate>
          @if (failure(); as failure) {
            <p class="alert" role="alert">{{ t(failure) }}</p>
          }
          <fieldset class="field">
            <legend>{{ t('keepWho') }}</legend>
            <ul class="choices">
              @for (guest of guests(); track guest.id) {
                <li>
                  <label class="choice" [class.is-off]="unready(guest)">
                    <input
                      type="checkbox"
                      name="players"
                      [value]="guest.id"
                      [checked]="chosen().includes(guest.id)"
                      [disabled]="unready(guest) || working()"
                      [attr.aria-describedby]="unready(guest) ? 'needs-' + guest.id : null"
                      (change)="toggle(guest.id)"
                    />
                    <ui-avatar
                      [spec]="guest.avatar ?? fallback(guest)"
                      [picture]="(guest.avatar ?? fallback(guest) | avatarPicture)()"
                    />
                    <span class="choice-text">
                      <strong>{{ guest.name || '…' }}</strong>
                      @if (unready(guest)) {
                        <span class="help" [id]="'needs-' + guest.id">{{
                          t('keepNeedsName')
                        }}</span>
                      }
                    </span>
                  </label>
                </li>
              }
            </ul>
            @if (problem() === 'players') {
              <p class="error" role="alert">{{ t('keepPickPlayer') }}</p>
            }
          </fieldset>
          <fieldset class="field">
            <legend>{{ t('keepWhere') }}</legend>
            @if (groups.isLoading() && !groups.hasValue()) {
              <p class="loading" role="status"><ui-loader />{{ t('loading') }}</p>
            }
            <ul class="choices">
              @for (group of groups.value() ?? []; track group.id) {
                <li>
                  <label class="choice">
                    <input
                      type="radio"
                      name="destination"
                      [value]="group.id"
                      [checked]="destination() === group.id"
                      [disabled]="working()"
                      (change)="destination.set(group.id)"
                    />
                    <span class="choice-text">
                      <span class="kind">{{ t(group.kind) }}</span>
                      <strong>{{ group.name }}</strong>
                    </span>
                  </label>
                </li>
              }
              @for (kind of kinds; track kind) {
                <li>
                  <label class="choice">
                    <input
                      type="radio"
                      name="destination"
                      [value]="'new:' + kind"
                      [checked]="destination() === 'new:' + kind"
                      [disabled]="working()"
                      (change)="destination.set('new:' + kind)"
                    />
                    <span class="choice-text"
                      ><strong>{{
                        t(kind === 'family' ? 'keepNewFamily' : 'keepNewClassroom')
                      }}</strong></span
                    >
                    <ui-icon kind="plus" />
                  </label>
                </li>
              }
            </ul>
            @if (makingGroup()) {
              <div class="field new-name">
                <label for="keep-group-name">{{ t('keepNewName') }}</label>
                <input
                  #nameInput
                  id="keep-group-name"
                  name="groupName"
                  type="text"
                  autocomplete="off"
                  [maxLength]="maxGroupName"
                  [value]="groupName()"
                  [attr.aria-invalid]="problem() === 'name' ? 'true' : null"
                  aria-describedby="keep-group-name-help"
                  (input)="groupName.set(value($event))"
                />
                <p [class]="problem() === 'name' ? 'error' : 'help'" id="keep-group-name-help">
                  {{ problem() === 'name' ? t('groupNameRequired') : t(nameHelp()) }}
                </p>
              </div>
            }
            @if (problem() === 'group') {
              <p class="error" role="alert">{{ t('keepPickGroup') }}</p>
            }
          </fieldset>
          <p class="working" role="status">
            {{ moving() ? t('keepWorking', { name: moving() }) : '' }}
          </p>
          <div class="row">
            <button
              type="submit"
              class="button primary"
              [attr.aria-disabled]="working() ? 'true' : null"
            >
              <ui-icon kind="star" />{{ t('keepButton') }}
            </button>
            @if (askedGroup()) {
              <a class="text-link" [routerLink]="['/account/groups', askedGroup(), 'add']">{{
                t('keepByHand')
              }}</a>
            }
          </div>
        </form>
      }
    } @else {
      <h1 id="keep-title" tabindex="-1" #doneTitle>{{ t('keepDoneTitle') }}</h1>
      <p class="lead">{{ t('keepDoneLead') }}</p>
      <ul class="kept">
        @for (run of kept(); track run.guest.id) {
          @if (run.outcome.kind === 'ok') {
            <li class="panel">
              <div class="who">
                <ui-avatar
                  [spec]="look(run.outcome.kid.avatar, run.guest)"
                  [picture]="(look(run.outcome.kid.avatar, run.guest) | avatarPicture)()"
                />
                <div>
                  <p class="name">{{ run.outcome.kid.name }}</p>
                  <p>
                    {{ t('usernameLabel') }}:
                    <span class="username">{{ run.outcome.kid.username }}</span>
                  </p>
                </div>
              </div>
              <p class="label">{{ t('cardPattern') }}</p>
              <app-pattern-picture [pattern]="run.outcome.kid.pattern" />
              @if (!run.outcome.uploaded) {
                <p class="help later">{{ t('keepDoneLater', { name: run.outcome.kid.name }) }}</p>
              }
            </li>
          }
        }
      </ul>
    }
    @for (run of failed(); track run.guest.id) {
      <p class="alert" role="alert">
        {{ t('keepFailed', { name: run.guest.name, reason: reason(run.outcome) }) }}
      </p>
    }
    @if (kept().length > 0) {
      <div class="row">
        @if (failed().length > 0) {
          <button type="button" class="button secondary" [disabled]="working()" (click)="retry()">
            {{ t('keepRetry') }}
          </button>
        }
        <a
          class="button secondary"
          [routerLink]="['/account/groups', cardsGroup(), 'cards']"
          [queryParams]="{ new: keptIds() }"
          >{{ t('printCards') }}</a
        >
        <button type="button" class="button primary" (click)="play()">
          {{ t('keepPlay') }}
        </button>
      </div>
    }`,
  styleUrl: './account.css',
  styles: `
    form {
      max-width: 680px;
    }
    fieldset {
      margin: 0 0 var(--space-roomy);
      padding: 0;
      border: 0;
    }
    legend {
      margin-bottom: var(--space-small);
      font-size: 19px;
    }
    .choices {
      display: grid;
      gap: var(--space-small);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .choice {
      display: flex;
      gap: var(--space-compact);
      align-items: center;
      min-height: 60px;
      padding: 8px 14px;
      border: 2px solid var(--parchment-deep);
      border-radius: var(--radius-chip);
      background: var(--paper);
    }
    .choice:has(input:checked) {
      border-color: var(--pink);
      background: var(--pink-ground);
    }
    .choice.is-off {
      background: var(--cream);
    }
    .choice input {
      flex: none;
      width: 24px;
      height: 24px;
      margin: 0;
      accent-color: var(--pink);
    }
    .choice ui-avatar {
      flex: none;
      width: 52px;
      border-radius: 50%;
      background: var(--ground);
    }
    .choice ui-icon {
      flex: none;
      width: 22px;
      height: 22px;
      margin-left: auto;
    }
    .choice-text {
      display: flex;
      flex-direction: column;
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .kind {
      color: var(--lagoon);
      font-size: 14px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .new-name {
      max-width: 480px;
      margin: var(--space-medium) 0 0;
    }
    .working {
      min-height: 1.5em;
      margin: 0 0 var(--space-small);
      font-weight: 600;
    }
    .button ui-icon {
      width: 22px;
      height: 22px;
      margin-right: 8px;
    }
    .kept {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
      gap: var(--space-medium);
      margin: 0 0 var(--space-large);
      padding: 0;
      list-style: none;
    }
    .kept .panel {
      margin: 0;
    }
    .who {
      display: flex;
      gap: var(--space-compact);
      align-items: center;
      margin-bottom: var(--space-compact);
    }
    .who ui-avatar {
      flex: none;
      width: 72px;
      border-radius: 50%;
      background: var(--ground);
    }
    .who p {
      margin: 0;
      overflow-wrap: anywhere;
    }
    .name {
      font-size: 22px;
      font-weight: 600;
    }
    .label {
      margin: 0 0 var(--space-small);
    }
    .later {
      margin-top: var(--space-compact);
    }
  `,
})
export class KeepProgress {
  protected readonly t = accountTranslator();
  private readonly api = inject(GrownUpApi);
  private readonly upgrade = inject(GuestUpgrade);
  private readonly players = inject(Players);
  private readonly fresh = inject(FreshPatterns);
  private readonly query = toSignal(inject(ActivatedRoute).queryParamMap, {
    initialValue: inject(ActivatedRoute).snapshot.queryParamMap,
  });
  protected readonly kinds: readonly GroupKind[] = ['family', 'classroom'];
  protected readonly maxGroupName = MAX_GROUP_NAME;

  protected readonly guests = this.upgrade.guests;
  /** `?players=`: the guests asked for; without it every guest who is ready. */
  private readonly asked = computed(() =>
    (this.query().get('players') ?? '').split(',').filter((id) => id.length > 0),
  );
  protected readonly askedGroup = computed(() => this.query().get('group') ?? '');
  protected readonly chosen = linkedSignal<string[]>(() => {
    const ready = this.upgrade.ready().map((guest) => guest.id);
    const asked = this.asked();
    return asked.length ? ready.filter((id) => asked.includes(id)) : ready;
  });

  protected readonly groups = loadable({ loader: () => this.api.groups() });
  protected readonly destination = linkedSignal<Destination | null>(() => {
    const groups = this.groups.value();
    const asked = this.askedGroup();
    if (asked) return asked;
    if (!groups) return null;
    if (groups.length === 0) return 'new:family';
    return groups.length === 1 ? (groups[0]?.id ?? null) : null;
  });
  protected readonly makingGroup = computed(() => this.destination()?.startsWith('new:') ?? false);
  protected readonly nameHelp = computed(() =>
    this.destination() === 'new:classroom' ? 'groupNameHelpClassroom' : 'groupNameHelpFamily',
  );
  protected readonly groupName = signal('');

  protected readonly problem = signal<'players' | 'group' | 'name' | null>(null);
  protected readonly failure = signal<ReturnType<typeof errorMessage> | null>(null);
  protected readonly working = signal(false);
  /** The name of the guest whose progress is moving right now. */
  protected readonly moving = signal('');
  private readonly runs = signal<readonly Run[]>([]);
  /** The group the players went into, kept for a retry and the cards. */
  private readonly target = signal('');

  protected readonly kept = computed(() => this.runs().filter((run) => run.outcome.kind === 'ok'));
  protected readonly failed = computed(() =>
    this.runs().filter((run) => run.outcome.kind !== 'ok'),
  );
  protected readonly keptIds = computed(() =>
    this.kept()
      .map((run) => run.guest.id)
      .join(','),
  );
  protected readonly cardsGroup = computed(() => {
    const first = this.kept()[0]?.outcome;
    return first?.kind === 'ok' ? first.groupId : this.target();
  });
  protected readonly title = computed(() => {
    const asked = this.asked();
    const only =
      asked.length === 1 ? this.guests().find((guest) => guest.id === asked[0]) : undefined;
    return only?.name ? this.t('keepTitleOne', { name: only.name }) : this.t('keepTitle');
  });

  private readonly doneTitle = viewChild<ElementRef<HTMLElement>>('doneTitle');
  private readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');

  constructor() {
    // The result's heading takes the focus once the players are kept.
    effect(() => this.doneTitle()?.nativeElement.focus());
  }

  protected fallback(guest: PlayerProfile) {
    return defaultAvatar(guest.colour);
  }

  /** The kid's look as the account holds it, else the guest's colour. */
  protected look(avatar: unknown, guest: PlayerProfile) {
    return avatarLook(avatar, guest.colour);
  }

  protected unready(guest: PlayerProfile) {
    return needsName(guest);
  }

  protected value(event: Event) {
    return (event.target as HTMLInputElement).value;
  }

  protected toggle(id: string) {
    this.chosen.update((chosen) =>
      chosen.includes(id) ? chosen.filter((other) => other !== id) : [...chosen, id],
    );
  }

  protected reason(outcome: UpgradeOutcome): string {
    switch (outcome.kind) {
      case 'taken':
        return this.t('keepTaken');
      case 'needs-name':
        return this.t('keepNeedsName');
      case 'failed':
        return this.t(errorMessage(outcome.error));
      default:
        return this.t('errGeneric');
    }
  }

  protected async keep(event: Event) {
    event.preventDefault();
    if (this.working()) return;
    this.problem.set(null);
    this.failure.set(null);
    const chosen = this.guests().filter((guest) => this.chosen().includes(guest.id));
    const destination = this.destination();
    if (chosen.length === 0) return this.problem.set('players');
    if (!destination) return this.problem.set('group');
    const name = this.groupName().trim();
    if (this.makingGroup() && !name) {
      this.problem.set('name');
      this.nameInput()?.nativeElement.focus();
      return;
    }
    this.working.set(true);
    let groupId = destination;
    if (destination.startsWith('new:')) {
      try {
        const kind = destination.slice(4) as GroupKind;
        groupId = (await this.api.createGroup(kind, name.slice(0, MAX_GROUP_NAME))).id;
      } catch (error) {
        this.failure.set(errorMessage(error));
        this.working.set(false);
        return;
      }
      // A retry must not make the group again.
      this.groups.reload();
      this.destination.set(groupId);
    }
    this.target.set(groupId);
    await this.run(chosen, groupId);
  }

  protected async retry() {
    const again = this.failed().map((run) => run.guest);
    await this.run(again, this.target());
  }

  /** Back to the games; the app restarts so the linked player's saves start syncing. */
  protected play() {
    this.players.switchTo(this.players.active(), '/');
  }

  private async run(guests: readonly PlayerProfile[], groupId: string) {
    this.working.set(true);
    const runs = new Map(this.runs().map((run) => [run.guest.id, run]));
    for (const guest of guests) {
      this.moving.set(guest.name);
      const outcome = await this.upgrade.upgrade(guest.id, groupId);
      if (outcome.kind === 'ok') this.fresh.remember(outcome.kid.id, outcome.kid.pattern);
      runs.set(guest.id, { guest, outcome });
      this.runs.set([...runs.values()]);
    }
    this.moving.set('');
    this.working.set(false);
  }
}
