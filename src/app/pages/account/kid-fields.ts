import { Component, computed, inject, input } from '@angular/core';
import {
  FormField,
  maxLength,
  required,
  type FieldTree,
  type SchemaPathTree,
} from '@angular/forms/signals';
import { GENDERS, type Gender } from '../../core/accounts/accounts-api';
import { LocaleService } from '../../core/locale';
import { playerText } from '../../core/players/player-messages';
import { accountTranslator } from './account-text';

/** A kid's details as the form holds them: text, with `''` for "not set". */
export interface KidForm {
  name: string;
  username: string;
  age: string;
  gender: string;
  classYear: string;
  birthMonth: string;
}

export function emptyKidForm(): KidForm {
  return { name: '', username: '', age: '', gender: '', classYear: '', birthMonth: '' };
}

/** The form's text as the API's fields; `null` clears an optional one. */
export function toKidFields(form: KidForm) {
  const number = (text: string) => (text === '' ? null : Number(text));
  return {
    name: form.name.trim(),
    username: form.username.trim(),
    age: number(form.age),
    gender: GENDERS.find((gender) => gender === form.gender) ?? (null as Gender | null),
    classYear: number(form.classYear),
    birthMonth: number(form.birthMonth),
  };
}

/** The rules every kid form shares: a name of 1–30 characters, a username of up to 30. */
export function kidSchema(path: SchemaPathTree<KidForm>) {
  required(path.name);
  maxLength(path.name, 30);
  maxLength(path.username, 30);
}

let nextId = 0;

/**
 * The fields a grown-up fills in about a kid: a first name, and optionally the age, girl or
 * boy, school year and birthday month. Nothing else is asked: no surname, birth date or school.
 */
@Component({
  selector: 'app-kid-fields',
  imports: [FormField],
  template: `<div class="field">
      <label [for]="id('name')">{{ t('kidNameLabel') }}</label>
      <input
        [id]="id('name')"
        type="text"
        autocomplete="off"
        [formField]="fields().name"
        [attr.aria-invalid]="nameMissing() ? 'true' : null"
        [attr.aria-describedby]="id('name-help')"
      />
      <p [class]="nameMissing() ? 'error' : 'help'" [id]="id('name-help')">
        {{ nameMissing() ? t('kidNameRequired') : t('kidNameHelp') }}
      </p>
    </div>
    @if (withUsername()) {
      <div class="field">
        <label [for]="id('username')">{{ t('usernameLabel') }}</label>
        <input
          [id]="id('username')"
          type="text"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          class="username"
          [formField]="fields().username"
          [attr.aria-describedby]="id('username-help')"
        />
        <p class="help" [id]="id('username-help')">{{ t('errUsername') }}</p>
      </div>
    }
    <div class="grid">
      <div class="field">
        <label [for]="id('age')"
          >{{ t('ageLabel') }} <span class="optional">{{ t('optional') }}</span></label
        >
        <select [id]="id('age')" [formField]="fields().age">
          <option value="">{{ t('notSet') }}</option>
          @for (age of ages; track age) {
            <option [value]="'' + age">{{ playerT('ageOption', age) }}</option>
          }
        </select>
      </div>
      <div class="field">
        <label [for]="id('gender')"
          >{{ t('genderLabel') }} <span class="optional">{{ t('optional') }}</span></label
        >
        <select [id]="id('gender')" [formField]="fields().gender">
          <option value="">{{ playerT('noSay') }}</option>
          <option value="girl">{{ playerT('girl') }}</option>
          <option value="boy">{{ playerT('boy') }}</option>
        </select>
      </div>
      <div class="field">
        <label [for]="id('year')"
          >{{ t('classYearLabel') }} <span class="optional">{{ t('optional') }}</span></label
        >
        <select [id]="id('year')" [formField]="fields().classYear">
          <option value="">{{ t('notSet') }}</option>
          @for (year of years; track year) {
            <option [value]="'' + year">{{ t('classYearOption', { n: year }) }}</option>
          }
        </select>
      </div>
      <div class="field">
        <label [for]="id('month')"
          >{{ t('birthMonthLabel') }} <span class="optional">{{ t('optional') }}</span></label
        >
        <select [id]="id('month')" [formField]="fields().birthMonth">
          <option value="">{{ t('notSet') }}</option>
          @for (month of months(); track month.value) {
            <option [value]="'' + month.value">{{ month.label }}</option>
          }
        </select>
      </div>
    </div>`,
  styleUrl: './account.css',
})
export class KidFields {
  readonly fields = input.required<FieldTree<KidForm>>();
  readonly withUsername = input(false);
  readonly idPrefix = input(`kid-${nextId++}`);

  protected readonly t = accountTranslator();
  private readonly locale = inject(LocaleService);
  protected readonly ages = [4, 5, 6, 7, 8, 9, 10, 11];
  protected readonly years = [1, 2, 3, 4];
  protected readonly months = computed(() => {
    const format = new Intl.DateTimeFormat(this.locale.locale(), {
      month: 'long',
      timeZone: 'UTC',
    });
    return Array.from({ length: 12 }, (_, index) => ({
      value: index + 1,
      label: format.format(Date.UTC(2026, index, 15)),
    }));
  });
  protected readonly nameMissing = computed(() => {
    const name = this.fields().name();
    return name.touched() && name.invalid();
  });

  protected id(part: string) {
    return `${this.idPrefix()}-${part}`;
  }

  protected playerT(key: 'ageOption' | 'girl' | 'boy' | 'noSay', n = 0) {
    return playerText(this.locale.locale(), key, { n });
  }
}
