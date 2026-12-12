import { Component, computed, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { Avatar, Icon } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { defaultAvatar } from '../../core/players/player-colours';
import { safeNext } from '../../core/players/player-guard';
import { playerText, type PlayerMessageKey } from '../../core/players/player-messages';
import { Players } from '../../core/players/players';
import {
  FIELD_QUESTIONS,
  type PlayerDraft,
  type PlayerField,
  PlayerFieldView,
} from './player-field';
import { AvatarPicturePipe } from '../../shared/three/hero/avatar-picture.pipe';

const STEPS: readonly PlayerField[] = ['name', 'age', 'gender', 'colour', 'avatar'];

/**
 * Making a player, one question at a time (issue #514): name, age, girl or boy, favourite
 * colour and the avatar. Every question but the name can be skipped, and the last step starts
 * the game.
 *
 * With `?setup=1` it finishes the guest made from saves older than players instead of making a
 * new one; the welcome screen's "Keep playing as a guest" leads here.
 */
@Component({
  selector: 'app-new-player',
  imports: [AvatarPicturePipe, Avatar, Icon, PlayerFieldView, RouterLink],
  template: `<section
    class="steps"
    [class.is-avatar]="step() === 'avatar'"
    aria-labelledby="step-title"
  >
    <div class="top">
      @if (index() === 0) {
        <a class="ui-pill" routerLink="/start" [queryParams]="nextQuery()"
          ><ui-icon kind="back" /><span>{{ t('back') }}</span></a
        >
      } @else {
        <button type="button" class="ui-pill" (click)="go(-1)">
          <ui-icon kind="back" /><span>{{ t('back') }}</span>
        </button>
      }
      <p class="progress">
        <span class="sr-only">{{ t('stepOf', { n: index() + 1, total: steps.length }) }}</span>
        @for (step of steps; track step; let n = $index) {
          <span class="dot" [class.is-done]="n <= index()" aria-hidden="true"></span>
        }
      </p>
      <ui-avatar
        class="mini"
        [spec]="draft().avatar"
        [picture]="(draft().avatar | avatarPicture)()"
      />
    </div>
    @if (setUp() && index() === 0) {
      <p class="kept">{{ t('keptStars') }}</p>
    }
    <div class="question-row">
      <h1 id="step-title" tabindex="-1" #title>{{ t(question()) }}</h1>
    </div>
    <app-player-field
      [field]="step()"
      [(draft)]="draft"
      [followColour]="true"
      [questionHidden]="true"
      [nameMissing]="nameMissing()"
      (keydown.enter)="step() === 'name' && go(1)"
    />
    <div class="actions">
      @if (step() !== 'name' && !last()) {
        <button type="button" class="button secondary" (click)="go(1)">{{ t('skip') }}</button>
      }
      <button type="button" class="button primary" (click)="last() ? finish() : go(1)">
        {{ last() ? t('done') : t('next') }}<ui-icon [kind]="last() ? 'play' : 'arrow'" />
      </button>
    </div>
  </section>`,
  styleUrl: './new-player.css',
})
export class NewPlayer {
  protected readonly i = inject(LocaleService);
  private readonly players = inject(Players);
  private readonly router = inject(Router);
  private readonly query = inject(ActivatedRoute).queryParamMap;
  protected readonly steps = STEPS;
  protected readonly index = signal(0);
  protected readonly step = computed(() => STEPS[this.index()]!);
  protected readonly last = computed(() => this.index() === STEPS.length - 1);
  protected readonly question = computed(() => FIELD_QUESTIONS[this.step()]);
  protected readonly nameMissing = signal(false);
  private readonly next = toSignal(this.query.pipe(map((query) => safeNext(query.get('next')))), {
    initialValue: '/',
  });
  protected readonly nextQuery = computed(() => (this.next() === '/' ? {} : { next: this.next() }));
  private readonly setUpAsked = toSignal(
    this.query.pipe(map((query) => query.get('setup') === '1')),
    { initialValue: false },
  );
  /** Finishing the guest made from older saves, rather than making a new one. */
  protected readonly setUp = computed(() => this.setUpAsked() && !!this.players.unclaimed());
  protected readonly draft = signal<PlayerDraft>(this.initialDraft());
  private readonly title = viewChild<ElementRef<HTMLElement>>('title');

  constructor() {
    // Each new question gets the focus, so a screen reader announces it.
    effect(() => {
      const index = this.index();
      const title = this.title()?.nativeElement;
      if (title && index > 0) title.focus({ preventScroll: true });
    });
  }

  protected t(key: PlayerMessageKey, values: Record<string, string | number> = {}) {
    return playerText(this.i.locale(), key, values);
  }

  protected go(by: number) {
    if (by > 0 && this.step() === 'name' && !this.draft().name.trim()) {
      this.nameMissing.set(true);
      return;
    }
    this.nameMissing.set(false);
    this.index.update((index) => Math.min(STEPS.length - 1, Math.max(0, index + by)));
  }

  protected finish() {
    const draft = this.draft();
    const details = { ...draft, name: draft.name.trim(), setUp: true };
    const unclaimed = this.players.unclaimed();
    if (this.setUp() && unclaimed) {
      this.players.update(unclaimed.id, details);
      if (this.players.active() === unclaimed.id) void this.router.navigateByUrl(this.next());
      else this.players.switchTo(unclaimed.id, this.next());
      return;
    }
    const startsNow = this.players.active() === null;
    this.players.create(details, this.next());
    if (startsNow) void this.router.navigateByUrl(this.next());
  }

  private initialDraft(): PlayerDraft {
    return {
      name: '',
      age: null,
      gender: null,
      colour: null,
      avatar: defaultAvatar(null),
    };
  }
}
