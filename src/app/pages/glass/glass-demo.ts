import { Component, computed, inject, input } from '@angular/core';
import { FilmCaption } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { demoFilm } from '../../shared/demo-film';
import type { GlassTopic } from './glass-levels';
import { glassText, GlassMessageKey } from './glass-messages';
import { BoardPiece, GlassOutline } from './glass-outline';
import { GlassPane } from './glass-pane';
import { parseTower, Pose } from './glass-shapes';
import { FILMS, SOLID_SHOTS, SolidDemo, type SolidFilm } from './solid-demo';
import { TowerPicture } from './tower-picture';
import { TowerSketch } from './tower-sketch';

interface Step {
  readonly caption: GlassMessageKey;
  readonly ms: number;
}

/** A made-up half window: the film's own, never a window from a level. */
const DEMO_HALF = [3, 0, 0, 0, 0, 3, 0, 0, 0, 3, 0, 0];
/** The panes the finger glazes, in order, and the full window they make. */
const DEMO_TAPS = [3, 6, 10] as const;
const DEMO_FULL = [3, 0, 0, 3, 0, 3, 3, 0, 0, 3, 3, 0];
const DEMO_TOWER = parseTower(['21', '11']);
/** Cubes appear one square at a time while the film stacks. */
const STACKS = [
  [0, 0, 0, 0],
  [1, 0, 0, 0],
  [2, 0, 1, 0],
  [2, 1, 1, 1],
];

/** Mending: one pane too many and one missing in the full window, and the finger's taps. */
const MEND_START = [3, 0, 3, 3, 0, 3, 0, 0, 0, 3, 3, 0];
const MEND_TAPS = [6, 2] as const;
/** The box fills up, the missing cubes one by one. */
const FILLS = [
  [2, 1, 1, 1],
  [2, 2, 1, 1],
  [2, 2, 2, 1],
  [2, 2, 2, 2],
];

export function mendSteps(): readonly Step[] {
  return [
    { caption: 'demoMend', ms: 1600 },
    ...MEND_TAPS.map(() => ({ caption: 'demoMendTap' as const, ms: 1300 })),
    { caption: 'demoFire', ms: 1100 },
    { caption: 'demoSun', ms: 2000 },
  ];
}
export function fillSteps(): readonly Step[] {
  return [
    { caption: 'demoBox', ms: 1800 },
    { caption: 'demoMissing', ms: 900 },
    { caption: 'demoMissing', ms: 900 },
    { caption: 'demoMissing', ms: 1200 },
    { caption: 'demoFull', ms: 2200 },
  ];
}

export function demoSteps(topic: GlassTopic, flip: boolean): readonly Step[] {
  if (topic === 'pieces')
    return [
      { caption: 'demoNew', ms: 900 },
      { caption: 'demoDrag', ms: 1500 },
      { caption: flip ? 'demoFlip' : 'demoTurn', ms: 1500 },
      { caption: 'demoClink', ms: 1300 },
      { caption: 'demoSun', ms: 2000 },
    ];
  if (topic === 'towers')
    return [
      { caption: 'demoPlan', ms: 1300 },
      { caption: 'demoStack', ms: 900 },
      { caption: 'demoStack', ms: 900 },
      { caption: 'demoStack', ms: 1200 },
      { caption: 'demoLook', ms: 2000 },
    ];
  return [
    { caption: 'demoNew', ms: 900 },
    ...DEMO_TAPS.map(() => ({ caption: 'demoTwin' as const, ms: 1200 })),
    { caption: 'demoFire', ms: 1100 },
    { caption: 'demoSun', ms: 2000 },
  ];
}

/**
 * A tiny "how to glaze" film made from the workshop's own pieces, with a made-up window: a
 * finger glazes each pane's twin and fires it; a glass piece slides in, turns (or flips) and
 * clinks home; cubes stack up from a plan and the tower turns. It plays once and then waits on
 * the last picture; the button plays it again or pauses it.
 */
@Component({
  selector: 'app-glass-demo',
  imports: [FilmCaption, GlassPane, GlassOutline, SolidDemo, TowerPicture, TowerSketch],
  template: `
    <div class="film" [attr.data-topic]="film()" [class.sunny]="sunny()" aria-hidden="true">
      @switch (film()) {
        @case ('pieces') {
          <app-glass-outline
            class="demo-outline"
            [rows]="outlineRows()"
            [pieces]="setPieces()"
            [held]="held()"
          />
        }
        @case ('towers') {
          <div class="towers">
            @if (!fill()) {
              <app-tower-picture class="demo-plan" [plan]="tower" />
            }
            <app-tower-sketch
              class="demo-tower"
              [tower]="stacked()"
              [turn]="looked() ? 1 : 0"
              [glow]="false"
              [boxed]="fill() ? tower : null"
            />
          </div>
        }
        @case ('solids') {
          <app-solid-demo class="demo-solids" [film]="solidFilm()" [step]="step()" />
        }
        @default {
          <div class="mirror">
            <app-glass-pane
              class="demo-pane"
              [grid]="{ w: 4, h: 3, cells: cells() }"
              line="vertical"
            />
            @if (finger(); as finger) {
              <svg class="finger-layer" viewBox="0 0 40 30">
                <path
                  class="finger"
                  [style.transform]="'translate(' + finger.x + 'px, ' + finger.y + 'px) scale(0.2)'"
                  d="M15 25V7a4.5 4.5 0 0 1 9 0v13l9.5 2.2A5 5 0 0 1 37 27.6L35 40a9 9 0 0 1-9 7.5h-8.6a9 9 0 0 1-7.3-3.8L4 35.4a4 4 0 0 1 6-5.2l5 4.3z"
                />
              </svg>
            }
          </div>
        }
      }
    </div>
    <div class="controls">
      <ol class="steps" aria-hidden="true">
        @for (n of numbers(); track n) {
          <li [class.on]="step() === n" [class.done]="step() > n">{{ n }}</li>
        }
      </ol>
      <button
        type="button"
        class="replay"
        [attr.aria-label]="t(playing() ? 'demoPause' : 'demoReplay')"
        [title]="t(playing() ? 'demoPause' : 'demoReplay')"
        (click)="toggle()"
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
    <p class="caption" aria-hidden="true">
      <ui-film-caption [text]="t(steps()[step()].caption)" [all]="captions()" />
    </p>
    <p class="sr-only">{{ t(summary()) }}</p>
  `,
  styleUrl: './glass-demo.css',
})
export class GlassDemo {
  private readonly i = inject(LocaleService);
  readonly topic = input.required<GlassTopic>();
  /** The level, so the pieces film flips on the flipping level. */
  readonly stage = input(1);
  protected readonly tower = DEMO_TOWER;

  /** The master level shows the first film; each topic shows its own. */
  protected readonly film = computed<'mirror' | 'pieces' | 'towers' | 'solids'>(() => {
    const topic = this.topic();
    return topic === 'master' ? 'mirror' : topic;
  });
  private readonly flip = computed(() => this.stage() === 7);
  private readonly mend = computed(() => this.stage() === 19);
  protected readonly fill = computed(() => this.stage() === 20);
  protected readonly solidFilm = computed<SolidFilm>(() => FILMS[this.stage()] ?? 'sort');
  protected readonly steps = computed(() =>
    this.film() === 'solids'
      ? (SOLID_SHOTS[this.solidFilm()] as readonly Step[])
      : this.mend()
        ? mendSteps()
        : this.fill()
          ? fillSteps()
          : demoSteps(this.film(), this.flip()),
  );
  private readonly player = demoFilm(() => this.steps().map((s) => s.ms));
  /** Every caption, so the box can hold the tallest one and the page never moves. */
  protected readonly captions = computed(() => this.steps().map((step) => this.t(step.caption)));
  protected readonly step = this.player.step;
  protected readonly playing = this.player.playing;
  protected readonly numbers = computed(() =>
    this.steps()
      .map((_, index) => index)
      .slice(1),
  );
  protected readonly summary = computed(() => {
    const film = this.film();
    if (this.mend()) return 'demoSummary_mend';
    if (this.fill()) return 'demoSummary_fill';
    return `demoSummary_${film === 'solids' ? this.solidFilm() : film}` as GlassMessageKey;
  });
  private readonly name = computed(() => this.steps()[this.step()].caption);
  protected readonly sunny = computed(() => this.name() === 'demoSun');

  // Mirror film: the finger taps each twin in turn (or each wrong pane), then the kiln.
  private readonly taps = computed<readonly number[]>(() => (this.mend() ? MEND_TAPS : DEMO_TAPS));
  protected readonly cells = computed(() => {
    const taps = Math.max(0, this.step());
    if (taps > this.taps().length) return DEMO_FULL;
    const cells = [...(this.mend() ? MEND_START : DEMO_HALF)];
    for (const index of this.taps().slice(0, taps)) cells[index] = DEMO_FULL[index];
    return cells;
  });
  protected readonly finger = computed(() => {
    const step = this.step();
    if (step < 1 || step > this.taps().length) return null;
    const index = this.taps()[step - 1];
    return { x: (index % 4) * 10 + 3, y: Math.floor(index / 4) * 10 + 4 };
  });

  // Pieces film: two squares are set; the roof comes in the wrong way round, turns, clinks.
  protected readonly outlineRows = computed(() => (this.flip() ? ['JF', '##'] : ['JL', '##']));
  private readonly roof = computed(() => (this.flip() ? 'para' : 'medium') as 'para' | 'medium');
  private readonly fitPose: Pose = { turn: 0, flip: false };
  private readonly wrongPose = computed<Pose>(() =>
    this.flip() ? { turn: 0, flip: true } : { turn: 3, flip: false },
  );
  private readonly settled = computed(() => this.step() >= 3);
  protected readonly setPieces = computed<BoardPiece[]>(() => [
    { index: 1, placement: { kind: 'square', pose: this.fitPose, x: 0, y: 1 } },
    { index: 3, placement: { kind: 'square', pose: this.fitPose, x: 1, y: 1 } },
    ...(this.settled()
      ? [{ index: 0, placement: { kind: this.roof(), pose: this.fitPose, x: 0, y: 0 } }]
      : []),
  ]);
  protected readonly held = computed<BoardPiece | null>(() => {
    const step = this.step();
    if (this.settled()) return null;
    const pose = step >= 2 ? this.fitPose : this.wrongPose();
    const x = step === 0 ? 2 : 0;
    return { index: 0, placement: { kind: this.roof(), pose, x, y: step === 0 ? 0 : -1 } };
  });

  // Towers film: the plan, cubes stacking square by square, then a turn to look.
  protected readonly stacked = computed(() => {
    const step = Math.min(this.step(), STACKS.length - 1);
    return { ...DEMO_TOWER, heights: (this.fill() ? FILLS : STACKS)[step] };
  });
  protected readonly looked = computed(() => this.name() === 'demoLook');

  protected t(key: GlassMessageKey) {
    return glassText(this.i.locale(), key);
  }

  protected toggle() {
    this.player.toggle();
  }
}
