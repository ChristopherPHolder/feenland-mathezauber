import { Component, computed, effect, inject, input, untracked } from '@angular/core';
import { FilmCaption } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { demoFilm } from '../../shared/demo-film';
import { FireworkBurst } from './firework-burst';
import type { FireworkPhase } from './firework-frame';
import {
  askFor,
  createPattern,
  hasSecondPart,
  Pattern,
  PatternKind,
  seeded,
  sentenceOf,
} from './firework-levels';
import { fireworkText, FireworkMessageKey } from './firework-messages';
import { FireworkSign, SIGNS } from './firework-sign';
import { CHANGE } from './firework-story';

interface Shot {
  readonly phase: FireworkPhase;
  readonly step: 0 | 1;
  readonly ms: number;
  readonly caption: FireworkMessageKey;
  /** How many keys of the answer are tapped by now. */
  readonly taps: number;
}

/** A firework for the film that is neither the smallest nor the biggest of its kind. */
function made(kind: PatternKind): Pattern {
  let pattern!: Pattern;
  for (let seed = 7; seed < 60; seed++) {
    pattern = createPattern(kind, {}, seeded(seed));
    const { answer, parts } = pattern;
    if (kind === 'tens' ? answer < 40 : answer > 2 && answer !== parts[0] && parts.length > 1)
      break;
    if (parts.length === 1 && answer > 2) break;
  }
  return { ...pattern, hue: 0 };
}

/** The film's shots: the rocket rises, the sparks glow, they fade, a tap, the re-bloom. */
function shots(pattern: Pattern, split: boolean): Shot[] {
  const ask = askFor(pattern);
  const own = ask !== 'ask';
  const twoParts = hasSecondPart(pattern);
  const first: FireworkMessageKey = twoParts
    ? pattern.story === 'turns'
      ? 'watchTurns'
      : 'watchCloud'
    : own
      ? ask
      : 'demoWatch';
  const look = { phase: 'look', step: 0, ms: 1700, caption: first, taps: 0 } as const;
  const dark = {
    phase: 'fade',
    step: 0,
    ms: 1100,
    caption: own ? first : 'demoFade',
    taps: 0,
  } as const;
  const second: Shot[] =
    pattern.story === 'turns'
      ? [
          dark,
          { ...look, phase: 'launch', step: 1, ms: 900 },
          { ...look, step: 1, caption: ask },
          { ...dark, step: 1, caption: ask },
        ]
      : twoParts
        ? [{ ...look, phase: 'change', step: 1, ms: CHANGE * 1000, caption: ask }]
        : [dark];
  const tap = { phase: 'gone', step: twoParts ? 1 : 0, caption: own ? ask : 'demoTap' } as const;
  return [
    { ...look, phase: 'idle', ms: 600 },
    { ...look, phase: 'launch', ms: 900 },
    look,
    ...second,
    ...(split ? [{ ...tap, ms: 1100, taps: 1 }] : []),
    { ...tap, ms: 1300, taps: 2 },
    { ...tap, phase: 'bloom', ms: 2600, caption: 'demoGroups', taps: 2 },
  ];
}

/**
 * A tiny "how to play" film in the game's own pieces: a rocket rises and bursts into a firework of
 * the level's kind, it does what this kind does (a cloud comes, a second rocket follows), a finger
 * taps the answer on a little spark pad, and the firework blooms again with its groups outlined.
 * The firework is made up, so it shows how to play without giving an answer away. It plays once by
 * itself and then waits on the last picture; the button plays it again or pauses it.
 */
@Component({
  selector: 'app-firework-demo',
  imports: [FilmCaption, FireworkBurst, FireworkSign],
  template: `
    <div class="film" [attr.data-phase]="shot().phase" aria-hidden="true">
      <div class="sky">
        <span class="rocket"></span>
        <app-firework-burst
          class="burst"
          [class.is-signed]="signed()"
          [pattern]="pattern()"
          [phase]="shot().phase"
          [step]="shot().step"
          [outlines]="shot().phase === 'bloom'"
        />
        @if (shot().phase !== 'bloom') {
          <app-firework-sign class="sign" [pattern]="pattern()" [step]="shot().step" />
        }
        <span class="sentence">{{ sentence() }}</span>
      </div>
      <div class="pad" [class.is-split]="split()">
        @for (key of keys(); track $index) {
          <span
            class="key"
            [class.hit]="key.hit > 0 && key.hit <= shot().taps"
            [attr.data-tone]="key.tone"
          >
            {{ key.n }}
            @if (key.hit > 0) {
              <svg class="finger" [class.on]="finger() === key.hit" viewBox="0 0 40 50">
                <path
                  d="M15 25V7a4.5 4.5 0 0 1 9 0v13l9.5 2.2A5 5 0 0 1 37 27.6L35 40a9 9 0 0 1-9 7.5h-8.6a9 9 0 0 1-7.3-3.8L4 35.4a4 4 0 0 1 6-5.2l5 4.3z"
                />
              </svg>
            }
          </span>
        }
      </div>
    </div>
    <div class="controls">
      <p class="caption" aria-hidden="true">
        <ui-film-caption [text]="say(shot().caption)" [all]="captions()" />
      </p>
      <button
        type="button"
        class="replay"
        [attr.aria-label]="t(playing() ? 'demoPause' : 'demoReplay')"
        [title]="t(playing() ? 'demoPause' : 'demoReplay')"
        (click)="film.toggle()"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          @if (playing()) {
            <path d="M8 5v14M16 5v14" />
          } @else {
            <path d="M7 4v16l13-8z" />
          }
        </svg>
      </button>
    </div>
    <p class="sr-only">{{ t('demoSummary') }}</p>
  `,
  styleUrl: './firework-demo.css',
})
export class FireworkDemo {
  private readonly i = inject(LocaleService);
  /** The kind of firework the film shows: the level's own. */
  readonly kind = input<PatternKind>('tenFrame');

  protected readonly pattern = computed(() => made(this.kind()));
  protected readonly signed = computed(() => SIGNS.includes(this.kind()));
  protected readonly split = computed(() => this.pattern().answer > 20);
  private readonly shots = computed(() => shots(this.pattern(), this.split()));
  protected readonly film = demoFilm(() => this.shots().map((shot) => shot.ms));
  protected readonly playing = this.film.playing;
  protected readonly shot = computed(() => {
    const all = this.shots();
    return all[Math.min(this.film.step(), all.length - 1)];
  });
  protected readonly sentence = computed(() => sentenceOf(this.pattern(), this.i.t('timesSign')));
  /** Every caption, so the box can hold the tallest one and the page never moves. */
  protected readonly captions = computed(() => [
    ...new Set(this.shots().map((shot) => this.say(shot.caption))),
  ]);
  /** The little pad: the row of ten the answer is in, or five tens and the ones. */
  protected readonly keys = computed(() => {
    const { answer } = this.pattern();
    if (this.split())
      return [
        ...[10, 20, 30, 40, 50].map((n) => ({
          n,
          tone: 1,
          hit: n === answer - (answer % 10) ? 1 : 0,
        })),
        ...Array.from({ length: 10 }, (_, n) => ({ n, tone: 0, hit: n === answer % 10 ? 2 : 0 })),
      ];
    const low = answer > 10 ? 11 : answer === 0 ? 0 : 1;
    return Array.from({ length: 10 }, (_, i) => ({
      n: low + i,
      tone: (answer > 10 ? 2 : 0) + (i > 4 ? 1 : 0),
      hit: low + i === answer ? 2 : 0,
    }));
  });
  /** Which key the finger is on. */
  protected readonly finger = computed(() => this.shot().taps);

  constructor() {
    // Another level is another firework: the film starts over.
    let seen: PatternKind | undefined;
    effect(() => {
      const kind = this.kind();
      if (seen !== undefined && seen !== kind) untracked(() => this.film.replayFrom(0));
      seen = kind;
    });
  }

  protected t(key: FireworkMessageKey, values: Record<string, string | number> = {}) {
    return fireworkText(this.i.locale(), key, values);
  }
  protected say(key: FireworkMessageKey) {
    return this.t(key, { sentence: this.sentence(), n: this.pattern().total ?? 0 });
  }
}
