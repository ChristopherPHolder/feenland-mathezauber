import { Component, computed, inject, input, output } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { ClueIcon, PartIcon } from './solid-icon';
import { askedPart, type SolidGuide, type SolidWork } from './solid-play';
import { partCount } from './solid-shapes';
import type { SolidTask } from './solid-tasks';
import { solidWords } from './solid-words';

/**
 * What stands under the ask of a solids order: the numbers to say, the clues of a riddle, the
 * parts counted so far, and the button that says "that is all of them".
 */
@Component({
  selector: 'app-solid-panel',
  imports: [ClueIcon, PartIcon],
  host: { '[attr.data-guide]': 'guide()' },
  template: `
    @if (tally(); as tally) {
      <ul class="tally" aria-hidden="true">
        @for (item of tally; track item.part) {
          <li [class.now]="item.now">
            <app-part-icon [part]="item.part" />
            <strong>{{ item.count ?? '?' }}</strong>
          </li>
        }
      </ul>
    }
    @if (clues(); as clues) {
      <ul class="clues" [attr.aria-label]="t('cluesLabel')">
        @for (clue of clues; track $index) {
          <li><app-clue-icon [clue]="clue.clue" />{{ clue.text }}</li>
        }
      </ul>
    }
    @if (numbers(); as numbers) {
      <div class="numbers" role="group" [attr.aria-label]="ask()">
        @for (n of numbers; track n) {
          <button type="button" class="number" (click)="say.emit(n)">{{ n }}</button>
        }
      </div>
    }
    @if (commitText(); as text) {
      <button type="button" class="button primary commit" (click)="commit.emit()">
        {{ text }}
      </button>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .tally {
      display: flex;
      justify-content: center;
      gap: 8px;
    }
    .tally li {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 4px 12px 4px 8px;
      border: 2px solid #d3c6ea;
      border-radius: var(--radius-pill);
      background: var(--paper);
    }
    .tally li.now {
      border-color: var(--violet);
    }
    .tally app-part-icon {
      width: 28px;
    }
    .tally strong {
      font-size: 20px;
    }
    .clues {
      display: grid;
      gap: 6px;
    }
    .clues li {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 6px 12px;
      border-radius: var(--radius-surface);
      background: var(--paper);
      box-shadow: var(--shadow-rest);
      font-size: 17px;
      font-weight: 600;
      line-height: 1.25;
    }
    .numbers {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 8px;
    }
    .number {
      min-height: 56px;
      border: 3px solid #b9a6dc;
      border-radius: var(--radius-surface);
      background: var(--paper);
      color: var(--ink);
      font: 600 26px var(--font-sans);
      cursor: pointer;
    }
    .number:hover {
      background: #f6f2fc;
    }
    .number:focus-visible {
      outline: 3px solid var(--focus);
      outline-offset: 3px;
    }
    .commit {
      align-self: center;
      min-width: 180px;
    }
    @media (max-width: 520px), (max-height: 520px) {
      :host {
        gap: 6px;
      }
      .number {
        min-height: 48px;
      }
      .clues {
        gap: 4px;
      }
      .clues li {
        padding: 2px 10px;
        font-size: 15px;
      }
    }
    @media (max-height: 400px) {
      :host,
      .clues {
        gap: 3px;
      }
      .clues li {
        padding: 0 8px;
        font-size: 14px;
      }
      app-clue-icon {
        zoom: 0.8;
      }
      .tally li {
        padding: 0 8px 0 4px;
      }
      .tally app-part-icon {
        width: 20px;
      }
      .tally strong {
        font-size: 16px;
        line-height: 1.3;
      }
    }
    :host([data-guide='numbers']) .number,
    :host([data-guide='commit']) .commit {
      box-shadow: 0 0 0 4px var(--sun);
    }
    @media (prefers-reduced-motion: no-preference) {
      :host([data-guide='numbers']) .number,
      :host([data-guide='commit']) .commit {
        animation: panel-tap-me 1.6s ease-in-out infinite;
      }
    }
    @keyframes panel-tap-me {
      0%,
      60%,
      100% {
        transform: none;
      }
      70% {
        transform: translateY(-8px);
      }
      80% {
        transform: none;
      }
      88% {
        transform: translateY(-3px);
      }
    }
    :host-context(.calm-motion) :is(.number, .commit) {
      animation: none !important;
    }
  `,
})
export class SolidPanel {
  private readonly i = inject(LocaleService);
  readonly task = input.required<SolidTask>();
  readonly work = input.required<SolidWork>();
  readonly ask = input('');
  readonly guide = input<SolidGuide>(null);
  /** A number was said. */
  readonly say = output<number>();
  /** "They all glow!", "That is all of them!" */
  readonly commit = output();

  private readonly words = computed(() => solidWords(this.i.locale()));
  /** Three kinds of parts on one solid: what is counted already stays in sight. */
  protected readonly tally = computed(() => {
    const task = this.task();
    if (task.kind !== 'light' || task.parts.length < 2) return null;
    const { step } = this.work();
    return task.parts.map((part, index) => ({
      part,
      now: index === step,
      count: index < step ? partCount(task.solid, part) : null,
    }));
  });
  protected readonly clues = computed(() => {
    const task = this.task();
    if (task.kind !== 'riddle') return null;
    return task.clues.map((clue) => ({ clue, text: this.words().clue(clue) }));
  });
  protected readonly numbers = computed(() => {
    const task = this.task();
    if (task.kind !== 'light' || !task.choices) return null;
    return task.choices[task.parts.indexOf(askedPart(task, this.work()))]!;
  });
  protected readonly commitText = computed(() => {
    const task = this.task();
    if (task.kind === 'light' && !task.choices) return this.t('allLit');
    return task.kind === 'print' && task.all && this.work().found.length
      ? this.t('allFound')
      : null;
  });

  protected t(key: string) {
    return this.words().text(key);
  }
}
