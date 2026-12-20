import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { PatternLock } from '@feenland/ui';
import {
  loginText,
  patternCount,
  patternDotNames,
  type LoginMessageKey,
} from '../../core/accounts/login-messages';
import { OwnPattern } from '../../core/accounts/own-pattern';
import { PATTERN_MIN_LENGTH, type Pattern } from '../../core/accounts/pattern-lock';
import { LocaleService } from '../../core/locale';

type Step = 'closed' | 'current' | 'new' | 'again' | 'done';
type Problem = 'short' | 'mismatch' | 'wrong' | 'locked' | 'offline' | 'failed' | null;

const PROMPTS: Record<'current' | 'new' | 'again', LoginMessageKey> = {
  current: 'changeCurrent',
  new: 'changeNew',
  again: 'changeAgain',
};
const STEP_NUMBERS = { current: 1, new: 2, again: 3 } as const;

/**
 * A child changes their own pattern lock (issue #603), in three steps on one grid: the pattern
 * they have now, a new one, and the new one again. Lifting the finger after four dots or more
 * goes on by itself; dots tapped one by one go on with Next. The server checks the current
 * pattern only at the end; a wrong one starts over from step 1.
 */
@Component({
  selector: 'app-change-pattern',
  imports: [PatternLock],
  template: `<section class="panel change" aria-labelledby="pattern-title">
    <h2 id="pattern-title">{{ t('changeTitle') }}</h2>
    @switch (step()) {
      @case ('closed') {
        <p>{{ t('changeHelp') }}</p>
        <button type="button" class="button secondary" (click)="open()">
          {{ t('changeButton') }}
        </button>
      }
      @case ('done') {
        <p class="done" tabindex="-1" #prompt>{{ t('changeDone') }}</p>
      }
      @default {
        <p class="prompt" tabindex="-1" #prompt>
          <span class="step">{{ t('changeStep', { n: stepNumber() }) }}</span>
          <strong>{{ promptText() }}</strong>
        </p>
        <ui-pattern-lock
          [pattern]="drawing()"
          (patternChange)="changed($event)"
          [label]="promptText()"
          [dotLabels]="dotNames()"
          [disabled]="busy() || problem() === 'locked'"
          [wrong]="shake()"
          (drawn)="drawn($event)"
        />
        <p class="problem" role="alert">{{ problemText() }}</p>
        <div class="buttons">
          <button type="button" class="button secondary" (click)="close()">
            {{ t('cancel') }}
          </button>
          <button
            type="button"
            class="button secondary"
            [disabled]="!drawing().length || busy()"
            (click)="changed([])"
          >
            {{ t('startAgain') }}
          </button>
          <button
            type="button"
            class="button primary"
            [disabled]="drawing().length < minLength || busy() || problem() === 'locked'"
            (click)="next()"
          >
            {{ t('next') }}
          </button>
        </div>
      }
    }
    <p class="sr-only" role="status">{{ status() }}</p>
  </section>`,
  styles: `
    .change h2 {
      margin: 0 0 var(--space-small);
      font-size: 24px;
    }
    .change > p {
      margin: 0 0 var(--space-medium);
    }
    .prompt {
      display: grid;
      gap: 2px;
      font-size: 20px;
    }
    .prompt:focus,
    .done:focus {
      outline: none;
    }
    .step {
      color: var(--muted);
      font-size: 16px;
      font-weight: 600;
    }
    .done {
      color: var(--success-strong);
      font-size: 20px;
      font-weight: 600;
    }
    ui-pattern-lock {
      width: min(100%, 360px);
      margin-inline: auto;
    }
    .problem {
      min-height: 1.5em;
      margin: var(--space-small) 0;
      color: var(--pink-deep);
      font-weight: 600;
      text-align: center;
    }
    .buttons .button:disabled {
      opacity: 0.45;
      box-shadow: none;
      cursor: default;
    }
    .buttons {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--space-small) var(--space-medium);
    }
  `,
})
export class ChangePattern {
  private readonly i = inject(LocaleService);
  private readonly own = inject(OwnPattern);
  protected readonly minLength = PATTERN_MIN_LENGTH;
  protected readonly step = signal<Step>('closed');
  protected readonly drawing = signal<Pattern>([]);
  protected readonly busy = signal(false);
  protected readonly problem = signal<Problem>(null);
  protected readonly shake = signal(false);
  private readonly lockedMinutes = signal(0);
  private current: Pattern = [];
  private chosen: Pattern = [];
  private timers: ReturnType<typeof setTimeout>[] = [];

  protected readonly dotNames = computed(() => patternDotNames(this.i.locale()));
  protected readonly stepNumber = computed(() => {
    const step = this.step();
    return step === 'current' || step === 'new' || step === 'again' ? STEP_NUMBERS[step] : 0;
  });
  protected readonly promptText = computed(() => {
    const step = this.step();
    return step === 'current' || step === 'new' || step === 'again' ? this.t(PROMPTS[step]) : '';
  });
  protected readonly status = computed(() => {
    const step = this.step();
    if (step === 'closed') return '';
    if (step === 'done') return this.t('changeDone');
    return patternCount(this.i.locale(), this.drawing().length);
  });
  protected readonly problemText = computed(() => {
    switch (this.problem()) {
      case 'short':
        return this.t('patternShort');
      case 'mismatch':
        return this.t('changeMismatch');
      case 'wrong':
        return this.t('changeWrong');
      case 'locked':
        return this.lockedMinutes() === 1
          ? this.t('lockedMinute')
          : this.t('lockedMinutes', { n: this.lockedMinutes() });
      case 'offline':
        return this.t('offline');
      case 'failed':
        return this.t('failed');
      default:
        return '';
    }
  });
  private readonly prompt = viewChild<ElementRef<HTMLElement>>('prompt');

  constructor() {
    inject(DestroyRef).onDestroy(() => this.timers.forEach(clearTimeout));
    // Each new step's prompt takes the focus, so a screen reader hears what to draw now.
    effect(() => {
      if (this.step() !== 'closed') this.prompt()?.nativeElement.focus();
    });
  }

  protected t(key: LoginMessageKey, values: Record<string, string | number> = {}) {
    return loginText(this.i.locale(), key, values);
  }

  protected open() {
    this.reset();
    this.step.set('current');
  }

  protected close() {
    this.reset();
    this.step.set('closed');
  }

  protected changed(pattern: Pattern) {
    this.drawing.set(pattern);
    this.shake.set(false);
    const problem = this.problem();
    if (problem !== 'locked' && problem !== null) this.problem.set(null);
  }

  protected drawn(pattern: Pattern) {
    if (pattern.length < PATTERN_MIN_LENGTH) this.problem.set('short');
    else void this.next();
  }

  protected async next() {
    const pattern = this.drawing();
    if (this.busy() || pattern.length < PATTERN_MIN_LENGTH) return;
    const step = this.step();
    if (step === 'current') {
      this.current = pattern;
      this.moveTo('new');
    } else if (step === 'new') {
      this.chosen = pattern;
      this.moveTo('again');
    } else if (step === 'again') {
      if (pattern.join() !== this.chosen.join()) {
        this.wrongLine('mismatch');
        return;
      }
      await this.save();
    }
  }

  private async save() {
    this.busy.set(true);
    const outcome = await this.own.change(this.current, this.chosen);
    this.busy.set(false);
    switch (outcome.kind) {
      case 'ok':
        this.reset();
        this.step.set('done');
        return;
      case 'wrong':
        this.moveTo('current');
        this.problem.set('wrong');
        return;
      case 'locked':
        this.moveTo('current');
        this.lockedMinutes.set(Math.max(1, Math.ceil(outcome.seconds / 60)));
        this.problem.set('locked');
        this.timers.push(setTimeout(() => this.problem.set(null), outcome.seconds * 1000));
        return;
      default:
        this.problem.set(outcome.kind);
    }
  }

  /** The drawn line was not the one asked for: it shakes a moment, then clears. */
  private wrongLine(problem: Problem) {
    this.problem.set(problem);
    this.shake.set(true);
    this.timers.push(
      setTimeout(() => {
        if (!this.shake()) return;
        this.shake.set(false);
        this.drawing.set([]);
      }, 700),
    );
  }

  private moveTo(step: Step) {
    this.drawing.set([]);
    this.problem.set(null);
    this.shake.set(false);
    this.step.set(step);
  }

  private reset() {
    this.current = [];
    this.chosen = [];
    this.drawing.set([]);
    this.problem.set(null);
    this.shake.set(false);
  }
}
