import { Component, computed, inject, input, model, output } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { AwakeAsk } from './awake-art';
import { type Question, questionId, type Single } from './awake-house';
import { type AwakeMessageKey, awakeText, questionText } from './awake-messages';

/** A question lying on the desk. */
export interface Card {
  readonly question: Single;
  /** What the house has answered already. */
  readonly reply: boolean | null;
  /** The answer that is being worked on. */
  readonly now: boolean;
  /** Taken for a question of two cards, or for the letter; null where one tap asks. */
  readonly picked: boolean | null;
  /** While the lamp is on: how many would say yes, and how many no. */
  readonly split: readonly [yes: number, no: number] | null;
}

/** The questions under the house, a picture on every card. */
@Component({
  selector: 'app-awake-cards',
  imports: [AwakeAsk],
  template: `
    <ul
      role="list"
      [class.many]="cards().length > 11"
      [attr.aria-label]="t('cards')"
      [style.--n]="cards().length"
      [style.--half]="half()"
      [style.--third]="third()"
    >
      @for (card of cards(); track id(card.question)) {
        <li>
          <button
            type="button"
            class="card"
            [attr.data-ask]="id(card.question)"
            [class.asked]="card.reply !== null"
            [class.now]="card.now"
            [class.picked]="card.picked"
            [attr.aria-pressed]="card.reply === null ? card.picked : null"
            [class.calls]="calls() && card.reply === null && !card.picked"
            [style.--i]="$index"
            [attr.aria-label]="label(card)"
            [disabled]="disabled() || card.reply !== null"
            (click)="chosen.emit(card.question)"
          >
            <span class="picture"><app-awake-ask [question]="card.question" /></span>
            @if (card.reply !== null) {
              <svg class="stamp" [class.yes]="card.reply" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="11" />
                <path [attr.d]="card.reply ? 'M7 12.500l3.500 4L17 8' : 'M8 8l8 8M16 8l-8 8'" />
              </svg>
            } @else if (card.split; as split) {
              <span class="split" aria-hidden="true">
                <b [style.flex-grow]="split[0]">{{ split[0] || '' }}</b>
                <i [style.flex-grow]="split[1]">{{ split[1] || '' }}</i>
              </span>
            }
          </button>
        </li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
      container-type: size;
    }
    /* One, two or three rows of cards, whichever makes them biggest. */
    ul {
      --gap: 6px;
      --one: min((100cqw + var(--gap)) / var(--n) - var(--gap), 100cqh - 4px);
      --two: min((100cqw + var(--gap)) / var(--half) - var(--gap), (100cqh - 7px - var(--gap)) / 2);
      --three: min(
        (100cqw + var(--gap)) / var(--third) - var(--gap),
        (100cqh - 10px - 2 * var(--gap)) / 3
      );

      --size: calc(min(104px, max(var(--one), var(--two), var(--three))) - 0.5px);

      display: flex;
      flex-wrap: wrap;
      align-content: center;
      justify-content: center;
      gap: calc(var(--gap) + 3px) var(--gap);
      height: 100%;
      box-sizing: border-box;
      margin: 0 auto;
      padding: 0;
      list-style: none;
    }
    /* Many cards on an upright screen lie in two rows of the same length, beside the house in three. */
    @media (orientation: portrait) {
      ul.many {
        max-width: calc(var(--half) * (var(--size) + var(--gap)));
      }
    }
    /* On a tablet on its side the desk is high: four rows are possible too. */
    @media (min-height: 521px) and (orientation: landscape) {
      ul {
        --four: min(
          (100cqw + var(--gap)) / round(up, var(--n) / 4, 1) - var(--gap),
          (100cqh - 13px - 3 * var(--gap)) / 4
        );
        --size: calc(min(104px, max(var(--one), var(--two), var(--three), var(--four))) - 0.5px);
      }
    }
    @media (max-height: 520px) and (orientation: landscape) {
      ul.many {
        max-width: calc(var(--third) * (var(--size) + var(--gap)));
      }
    }
    .card {
      position: relative;
      display: block;
      box-sizing: border-box;
      width: var(--size);
      aspect-ratio: 1;
      padding: 6%;
      border: 0;
      border-radius: min(14px, 24%);
      background: var(--paper);
      box-shadow:
        inset 0 0 0 2px #7a6cc0,
        0 3px 0 #7a6cc0;
      color: var(--ink);
      font: inherit;
      cursor: pointer;
    }
    .picture {
      display: block;
      width: 100%;
      height: 100%;
    }
    .card:active:not([disabled]) {
      translate: 0 2px;
      box-shadow:
        inset 0 0 0 2px #7a6cc0,
        0 1px 0 #7a6cc0;
    }
    .card:focus-visible {
      outline: 4px solid var(--focus);
      outline-offset: 1px;
    }
    .card[disabled] {
      cursor: default;
    }
    /* First the lights, then the next question. */
    .card[disabled] .picture {
      opacity: 0.5;
    }
    .card.asked {
      background: #ece8f7;
      box-shadow: inset 0 0 0 2px #c4bce0;
    }
    .card.now {
      background: #fff3b8;
      box-shadow:
        inset 0 0 0 3px #c98a12,
        0 0 0 3px #ffe680;
    }
    .card.picked {
      background: #fff3b8;
      box-shadow:
        inset 0 0 0 3px #c98a12,
        0 5px 0 #c98a12;
      translate: 0 -3px;
    }
    .card.now .picture {
      opacity: 1;
    }
    .stamp {
      position: absolute;
      right: -3px;
      bottom: -3px;
      width: 42%;
      max-width: 30px;
      fill: #b3261e;
      stroke: #fff;
      stroke-width: 2.5;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .stamp.yes {
      fill: #1f7a3d;
    }
    .stamp path {
      fill: none;
      stroke-width: 3.5;
    }
    .split {
      position: absolute;
      inset: auto 3px 3px;
      display: flex;
      height: 17px;
      border-radius: 8px;
      overflow: hidden;
      font-size: 13px;
      font-weight: 700;
      line-height: 17px;
      text-align: center;
    }
    .split b,
    .split i {
      flex: 0 1 0;
      min-width: 0;
      font-style: normal;
    }
    .split b {
      background: #1f7a3d;
      color: #fff;
    }
    .split i {
      background: #ffd9d2;
      color: #7a1a12;
    }
    .split b:empty,
    .split i:empty {
      display: none;
    }
    @media (prefers-reduced-motion: no-preference) {
      .card.calls {
        animation: hop 1.8s calc(var(--i) * 0.09s) ease-in-out infinite;
      }
    }
    @keyframes hop {
      0%,
      60%,
      100% {
        transform: none;
      }
      72% {
        transform: translateY(-7px);
      }
      86% {
        transform: translateY(-2px);
      }
    }
    :host-context(.calm-motion) .card.calls {
      animation: none;
    }
  `,
})
export class AwakeCards {
  private readonly i = inject(LocaleService);
  readonly cards = input.required<readonly Card[]>();
  /** They hop: "take one of us". */
  readonly calls = input(false);
  readonly disabled = input(false);
  readonly chosen = output<Single>();
  protected readonly half = computed(() => Math.ceil(this.cards().length / 2));
  protected readonly third = computed(() => Math.ceil(this.cards().length / 3));

  protected readonly id = questionId;
  protected label({ question, reply, split }: Card) {
    const ask = questionText(this.i.locale(), question, 'q');
    if (reply !== null) return this.t(reply ? 'cardYes' : 'cardNo', { ask });
    return split ? this.t('cardSplit', { ask, yes: split[0], no: split[1] }) : ask;
  }
  protected t(key: AwakeMessageKey, values: Record<string, string | number> = {}) {
    return awakeText(this.i.locale(), key, values);
  }
}

/** "Is your number bigger than …?" with a number the child sets. */
@Component({
  selector: 'app-awake-dial',
  template: `
    <div class="number">
      @for (step of [-big(), -by()]; track $index) {
        <button
          type="button"
          class="step"
          [class.long]="step < -99"
          [disabled]="disabled() || value() <= by()"
          [attr.aria-label]="t('less', { n: -step })"
          (click)="move(step)"
        >
          −{{ -step }}
        </button>
      }
      <output>&gt;&#8202;{{ value() }}<span class="ask">?</span></output>
      @for (step of [by(), big()]; track $index) {
        <button
          type="button"
          class="step"
          [class.long]="step > 99"
          [disabled]="disabled() || value() >= to() - by()"
          [attr.aria-label]="t('more', { n: step })"
          (click)="move(step)"
        >
          +{{ step }}
        </button>
      }
    </div>
    <input
      type="range"
      [min]="by()"
      [max]="to() - by()"
      [step]="by()"
      [value]="value()"
      [disabled]="disabled()"
      [attr.aria-label]="t('dial')"
      (input)="set($event)"
    />
    <button
      type="button"
      class="go"
      [class.calls]="calls()"
      [disabled]="disabled()"
      (click)="chosen.emit({ kind: 'over', n: value() })"
    >
      {{ t('askIt') }}
    </button>
  `,
  styles: `
    :host {
      display: grid;
      grid-template: 'number go' 1fr 'range range' auto / minmax(0, 1fr) auto;
      align-items: center;
      gap: 4px 10px;
      min-width: 0;
    }
    .number {
      grid-area: number;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      min-width: 0;
    }
    output {
      flex: 1 1 auto;
      max-width: 190px;
      font-size: clamp(26px, 7vw, 40px);
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      line-height: 1;
      text-align: center;
      white-space: nowrap;
    }
    .ask {
      color: #6a4fc0;
    }
    button {
      min-height: 46px;
      border: 0;
      border-radius: 13px;
      color: var(--ink);
      font: inherit;
      font-weight: 700;
      cursor: pointer;
    }
    .step {
      width: 46px;
      padding: 0;
      background: var(--paper);
      box-shadow:
        inset 0 0 0 2px #7a6cc0,
        0 3px 0 #7a6cc0;
      font-size: 17px;
    }
    .step.long {
      letter-spacing: -0.04em;
      font-size: 14px;
    }
    .go {
      grid-area: go;
      min-width: 88px;
      padding: 0 16px;
      background: linear-gradient(#ffe680, #ffc21a);
      box-shadow: 0 3px 0 #a8700a;
      font-size: 20px;
    }
    button:active:not([disabled]) {
      translate: 0 2px;
    }
    button[disabled] {
      background: #ece8f7;
      box-shadow: inset 0 0 0 2px #c4bce0;
      color: #6a6580;
      cursor: default;
    }
    button:focus-visible,
    input:focus-visible {
      outline: 4px solid var(--focus);
      outline-offset: 2px;
    }
    input {
      grid-area: range;
      width: 100%;
      height: 34px;
      margin: 0;
      accent-color: #6a4fc0;
      touch-action: pan-y;
    }
    @media (max-width: 400px), (max-height: 520px) and (orientation: landscape) {
      .step {
        width: 40px;
        min-height: 42px;
        font-size: 15px;
      }
      .number {
        gap: 4px;
      }
    }
    /* Beside the house there is little width: the button goes under the number. */
    @media (orientation: landscape) {
      :host(.cards) {
        grid-template: 'number' auto 'range' auto 'go' auto / minmax(0, 1fr);
        align-content: center;
      }
    }
    @media (min-height: 521px) and (orientation: landscape) {
      :host(.cards) {
        row-gap: 18px;
      }
      :host(.cards) .step {
        width: 44px;
      }
      :host(.cards) output {
        font-size: 34px;
      }
    }
    @media (max-height: 520px) and (orientation: landscape) {
      output {
        font-size: 25px;
      }
      .number {
        gap: 3px;
      }
      .step {
        width: 34px;
      }
      input {
        height: 28px;
      }
    }
    @media (max-height: 340px) and (orientation: landscape) {
      :host {
        gap: 2px;
      }
      input {
        height: 22px;
      }
      .step,
      .go {
        min-height: 34px;
      }
    }
    @media (prefers-reduced-motion: no-preference) {
      .go.calls:not([disabled]) {
        animation: hop 1.8s ease-in-out infinite;
      }
    }
    @keyframes hop {
      0%,
      60%,
      100% {
        transform: none;
      }
      72% {
        transform: translateY(-6px);
      }
      86% {
        transform: translateY(-2px);
      }
    }
    :host-context(.calm-motion) .go.calls {
      animation: none;
    }
  `,
})
export class AwakeDial {
  private readonly i = inject(LocaleService);
  /** The highest number in the house. */
  readonly to = input.required<number>();
  /** All numbers are in the table of this one. */
  readonly by = input(1);
  readonly value = model.required<number>();
  readonly calls = input(false);
  readonly disabled = input(false);
  readonly chosen = output<Question>();
  protected readonly big = computed(() => this.by() * (this.to() > 20 ? 10 : 5));

  protected move(step: number) {
    this.value.update((n) => Math.min(this.to() - this.by(), Math.max(this.by(), n + step)));
  }
  protected set(event: Event) {
    this.value.set(Number((event.target as HTMLInputElement).value));
  }
  protected t(key: AwakeMessageKey, values: Record<string, string | number> = {}) {
    return awakeText(this.i.locale(), key, values);
  }
}

/** The buttons beside the questions: the lamp, and "I know who!". */
@Component({
  selector: 'app-awake-tools',
  template: `
    <button
      type="button"
      class="lamp"
      [class.on]="lamp()"
      [disabled]="disabled() || lamp()"
      [attr.aria-label]="t('lampLong')"
      (click)="help.emit()"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M8 15a6.500 6.500 0 1 1 8 0v2.500H8zM9.500 21h5" />
      </svg>
      <span>{{ t('lamp') }}</span>
    </button>
    <button
      type="button"
      class="know"
      [class.on]="armed()"
      [disabled]="disabled() || !canKnow()"
      [attr.aria-pressed]="armed()"
      (click)="know.emit()"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 3h16v15H4zM12 3v15M4 10.500h16M2.500 21h19" />
      </svg>
      <span>{{ t(armed() ? 'rather' : 'know') }}</span>
    </button>
    @if (letter() !== null) {
      <button
        type="button"
        class="send"
        [class.calls]="letter() && !disabled()"
        [disabled]="disabled() || !letter()"
        [attr.aria-label]="t('sendLong')"
        (click)="send.emit()"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M2.500 5h19v14h-19zM2.500 5.500l9.500 8 9.500-8" />
        </svg>
        <span>{{ t('send') }}</span>
      </button>
    }
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr);
      gap: 8px;
    }
    :host([data-letter]) {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    .send:not([disabled]) {
      background: linear-gradient(#ffe680, #ffc21a);
      box-shadow: 0 3px 0 #a8700a;
    }
    button {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-width: 0;
      min-height: 50px;
      padding: 4px 8px;
      border: 0;
      border-radius: var(--radius-tile);
      background: var(--paper);
      box-shadow:
        inset 0 0 0 2px #7a6cc0,
        0 3px 0 #7a6cc0;
      color: var(--ink);
      font: inherit;
      font-size: 16px;
      font-weight: 600;
      line-height: 1.1;
      cursor: pointer;
    }
    button:active:not([disabled]) {
      translate: 0 2px;
    }
    button[disabled] {
      background: #f1eff6;
      box-shadow: inset 0 0 0 2px #d3cee3;
      color: #6a6580;
      cursor: default;
    }
    button:focus-visible {
      outline: 4px solid var(--focus);
      outline-offset: 2px;
    }
    svg {
      flex: none;
      width: 25px;
      height: 25px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2.4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    button:not([disabled]) svg path {
      fill: #ffe680;
    }
    button.on {
      background: #fff3b8;
    }
    @media (max-width: 520px) and (orientation: portrait),
      (max-height: 520px) and (orientation: landscape) {
      :host {
        gap: 6px;
      }
      button {
        gap: 5px;
        min-height: 46px;
        font-size: 15px;
      }
      svg {
        width: 21px;
        height: 21px;
      }
    }
    @media (min-height: 521px) and (max-width: 1000px) and (orientation: landscape) {
      button {
        gap: 5px;
        font-size: 15px;
      }
    }
    /* Beside the house three buttons are narrow: the words go under the pictures. */
    @media (min-height: 521px) and (orientation: landscape) {
      :host([data-letter]) button {
        flex-direction: column;
        gap: 2px;
        min-height: 64px;
        padding-inline: 2px;
        font-size: 15px;
        text-align: center;
      }
    }
    @media (max-height: 520px) and (orientation: landscape) {
      button {
        flex-direction: column;
        gap: 1px;
        padding: 3px 2px;
        font-size: 13px;
        text-align: center;
      }
    }
    @media (max-width: 350px), (max-height: 520px) and (max-width: 700px) {
      button {
        font-size: 13px;
      }
      svg {
        width: 18px;
        height: 18px;
      }
    }
    @media (prefers-reduced-motion: no-preference) {
      .send.calls,
      :host([data-next='lamp']) .lamp:not([disabled]) {
        animation: hop 1.6s ease-in-out infinite;
      }
    }
    @keyframes hop {
      0%,
      60%,
      100% {
        transform: none;
      }
      72% {
        transform: translateY(-8px);
      }
      86% {
        transform: translateY(-3px);
      }
    }
    :host-context(.calm-motion) .send.calls,
    :host-context(.calm-motion):host([data-next='lamp']) .lamp {
      animation: none;
    }
  `,
  host: {
    '[attr.data-next]': 'guide()',
    '[attr.data-letter]': "letter() === null ? null : ''",
  },
})
export class AwakeTools {
  private readonly i = inject(LocaleService);
  readonly lamp = input(false);
  /** The next tap on a window says "it is you". */
  readonly armed = input(false);
  /** Not while lights still have to go out. */
  readonly canKnow = input(true);
  readonly disabled = input(false);
  /** What hops to say "use me next". */
  readonly guide = input<string | null>(null);
  readonly help = output<void>();
  readonly know = output<void>();
  /** Is the letter full? Null where nobody writes one. */
  readonly letter = input<boolean | null>(null);
  readonly send = output<void>();

  protected t(key: AwakeMessageKey) {
    return awakeText(this.i.locale(), key);
  }
}
