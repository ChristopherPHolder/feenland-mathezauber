import { Component, computed, inject, input, model } from '@angular/core';
import { AvatarBuilder, type AvatarBuilderLabels, type AvatarSpec } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { AVATAR_COLOURS, defaultAvatar } from '../../core/players/player-colours';
import { playerText, type PlayerMessageKey } from '../../core/players/player-messages';
import type { PlayerColour, PlayerGender } from '../../core/players/player-storage';

/** What a player is while it is being made or changed. */
export interface PlayerDraft {
  readonly name: string;
  readonly age: number | null;
  readonly gender: PlayerGender | null;
  readonly colour: PlayerColour | null;
  readonly avatar: AvatarSpec;
}

export type PlayerField = 'name' | 'age' | 'gender' | 'colour' | 'avatar';

export const FIELD_QUESTIONS: Readonly<Record<PlayerField, PlayerMessageKey>> = {
  name: 'stepName',
  age: 'stepAge',
  gender: 'stepGender',
  colour: 'stepColour',
  avatar: 'stepAvatar',
};

export const AGES = [4, 5, 6, 7, 8, 9, 10, 11] as const;

/**
 * One question about a player, with big picture-card answers a child can tap: used one at a
 * time by the new-player steps and all together on the player page. The question itself is
 * the legend (or the label, for the name), so screen readers hear it with every choice.
 */
@Component({
  selector: 'app-player-field',
  imports: [AvatarBuilder],
  template: `@switch (field()) {
    @case ('name') {
      <div class="name">
        <label [attr.for]="id('name')" [class]="questionClass()">{{ t('stepName') }}</label>
        <input
          [id]="id('name')"
          type="text"
          autocomplete="off"
          maxlength="30"
          [value]="draft().name"
          (input)="set({ name: value($event) })"
          [attr.aria-describedby]="id('name-help')"
          [attr.aria-invalid]="nameMissing() ? 'true' : null"
        />
        <p class="help" [id]="id('name-help')">
          {{ nameMissing() ? t('nameMissing') : t('nameHelp') }}
        </p>
      </div>
    }
    @case ('age') {
      <fieldset>
        <legend [class]="questionClass()">{{ t('stepAge') }}</legend>
        <div class="choices ages">
          @for (age of ages; track age) {
            <label class="choice">
              <input
                type="radio"
                [name]="id('age')"
                [checked]="draft().age === age"
                (change)="set({ age })"
              /><span class="big" aria-hidden="true">{{ i.format(age) }}</span
              ><span class="sr-only">{{ t('ageOption', { n: age }) }}</span>
            </label>
          }
        </div>
      </fieldset>
    }
    @case ('gender') {
      <fieldset>
        <legend [class]="questionClass()">{{ t('stepGender') }}</legend>
        <div class="choices wide">
          @for (option of genders; track option.key) {
            <label class="choice">
              <input
                type="radio"
                [name]="id('gender')"
                [checked]="draft().gender === option.value"
                (change)="set({ gender: option.value })"
              /><span>{{ t(option.key) }}</span>
            </label>
          }
        </div>
      </fieldset>
    }
    @case ('colour') {
      <fieldset>
        <legend [class]="questionClass()">{{ t('stepColour') }}</legend>
        <div class="choices colours">
          @for (colour of colours; track colour.name) {
            <label class="choice swatch" [style.--swatch]="colour.hex">
              <input
                type="radio"
                [name]="id('colour')"
                [checked]="draft().colour === colour.name"
                (change)="pickColour(colour.name)"
              /><span class="dot" aria-hidden="true"></span><span>{{ t(colour.name) }}</span>
            </label>
          }
        </div>
      </fieldset>
    }
    @case ('avatar') {
      <div class="avatar">
        @if (questionClass() === 'question') {
          <p class="question" aria-hidden="true">{{ t('stepAvatar') }}</p>
        }
        <ui-avatar-builder
          [spec]="draft().avatar"
          (specChange)="set({ avatar: $event })"
          [colours]="swatches()"
          [labels]="builderLabels()"
        />
      </div>
    }
  }`,
  styleUrl: './player-field.css',
})
export class PlayerFieldView {
  readonly field = input.required<PlayerField>();
  readonly draft = model.required<PlayerDraft>();
  /** On the player page the section heading asks the question, so it stays small here. */
  readonly compact = input(false);
  /** The new-player steps ask the question in their own heading. */
  readonly questionHidden = input(false);
  /** While making a player, picking a colour repaints the avatar to match. */
  readonly followColour = input(false);
  readonly nameMissing = input(false);
  /** Keeps ids unique when several fields share a page. */
  readonly idPrefix = input('player');

  protected readonly i = inject(LocaleService);
  protected readonly questionClass = computed(() =>
    this.questionHidden() ? 'sr-only' : this.compact() ? '' : 'question',
  );
  protected readonly ages = AGES;
  protected readonly colours = AVATAR_COLOURS;
  protected readonly genders: readonly { key: PlayerMessageKey; value: PlayerGender | null }[] = [
    { key: 'girl', value: 'girl' },
    { key: 'boy', value: 'boy' },
    { key: 'noSay', value: null },
  ];
  protected readonly swatches = computed(() =>
    AVATAR_COLOURS.map(({ name, hex }) => ({ hex, label: this.t(name) })),
  );
  protected readonly builderLabels = computed<AvatarBuilderLabels>(() => ({
    preview: this.t('avatarPreview'),
    creature: this.t('avatarCreature'),
    creatures: {
      fairy: this.t('fairy'),
      unicorn: this.t('unicorn'),
      dragon: this.t('dragon'),
      otter: this.t('otter'),
    },
    body: this.t('avatarBody'),
    accent: this.t('avatarAccent'),
    hat: this.t('avatarHat'),
    hats: {
      none: this.t('hatNone'),
      flower: this.t('hatFlower'),
      crown: this.t('hatCrown'),
      wizard: this.t('hatWizard'),
      bow: this.t('hatBow'),
      cap: this.t('hatCap'),
      star: this.t('hatStar'),
    },
  }));

  protected t(key: PlayerMessageKey, values: Record<string, string | number> = {}) {
    return playerText(this.i.locale(), key, values);
  }

  protected id(part: string) {
    return `${this.idPrefix()}-${part}`;
  }

  protected set(change: Partial<PlayerDraft>) {
    this.draft.update((draft) => ({ ...draft, ...change }));
  }

  protected pickColour(colour: PlayerColour) {
    if (!this.followColour()) return this.set({ colour });
    const avatar = this.draft().avatar;
    this.set({ colour, avatar: { ...defaultAvatar(colour, avatar.creature), hat: avatar.hat } });
  }

  protected value(event: Event) {
    return (event.target as HTMLInputElement).value;
  }
}
