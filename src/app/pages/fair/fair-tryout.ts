import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Icon } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { ThreeStage, type WorldLoader } from '../../shared/three/three-stage';
import { FairBagMaker } from './fair-bag-maker';
import { drawSeconds, type FairFrame } from './fair-frame';
import { NO_WORK, QUIET, stallView } from './fair-frames';
import { FairLabels } from './fair-labels';
import { fairText, type FairMessageKey } from './fair-messages';
import { FairScene } from './fair-scene';
import { FairScores } from './fair-scores';
import { FairSounds } from './fair-sounds';
import { drawFrom, MOST_BALLS, type Draw, type FillTask } from './fair-tasks';
import { bagSize, EMPTY_BAG, KINDS, type Bag } from './fair-things';
import { FairWords } from './fair-words';

const START: Bag = { ...EMPTY_BAG, red: 3, blue: 1 };
const AT_ONCE = 10;
const MOST_DRAWS = 100;
/** Any bag at all: nothing is ordered here, so nothing can be wrong. */
const FREE: FillTask = {
  kind: 'fill',
  order: { is: 'same', kinds: KINDS },
  size: null,
  kinds: KINDS,
  start: START,
};

/**
 * The try-out stall: the child fills a bag of its own, draws from it as often as it likes and
 * watches the bars. No question, no points, no stars; another bag starts new bars.
 */
@Component({
  selector: 'app-fair-tryout',
  imports: [FairBagMaker, FairLabels, FairScene, Icon, ThreeStage],
  template: `<section class="tryout" aria-labelledby="tryout-title">
    <div class="head">
      <button type="button" class="back button secondary" (click)="back.emit()">
        <ui-icon kind="back" />{{ t('back') }}
      </button>
      <h2 id="tryout-title">{{ t('tryTitle') }}</h2>
    </div>
    <div class="work">
      <div class="board">
        <app-three-stage #scene class="scene" [world]="loadWorld" [state]="frame()">
          <app-fair-scene [frame]="frame()" [width]="size().width" [height]="size().height" />
        </app-three-stage>
        <app-fair-labels [frame]="frame()" [width]="size().width" [height]="size().height" />
      </div>
      <div class="desk">
        <p class="lead">{{ t('tryHelp') }}</p>
        <app-fair-bag-maker
          [kinds]="kinds"
          [bag]="bag()"
          [limit]="most"
          [disabled]="drawing()"
          (bagChange)="fill($event)"
        />
        <button
          type="button"
          class="button primary draw"
          [disabled]="drawing() || !balls() || shown() >= mostDraws"
          (click)="draw()"
        >
          {{ t('tryDraw') }}
        </button>
        <div class="row">
          <p class="drawn">{{ t('tryCount', { n: shown() }) }}</p>
          <button
            type="button"
            class="button secondary"
            [disabled]="drawing() || !shown()"
            (click)="clear()"
          >
            {{ t('tryClear') }}
          </button>
        </div>
        <p class="sr-only" role="status">{{ said() }}</p>
      </div>
    </div>
  </section>`,
  styleUrl: './fair-tryout.css',
})
export class FairTryout {
  private readonly i = inject(LocaleService);
  private readonly sounds = inject(FairSounds);
  private readonly scores = inject(FairScores);
  readonly back = output<void>();

  protected readonly kinds = KINDS;
  protected readonly most = MOST_BALLS;
  protected readonly mostDraws = MOST_DRAWS;
  protected readonly bag = signal<Bag>(START);
  private readonly draws = signal<readonly Draw[]>([]);
  protected readonly shown = signal(0);
  protected readonly drawing = signal(false);
  private readonly turn = signal(0);
  protected readonly balls = computed(() => bagSize(this.bag()));

  protected readonly size = signal({ width: 0, height: 0 });
  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  private timer?: ReturnType<typeof setTimeout>;

  protected readonly frame = computed<FairFrame>(() => ({
    ...QUIET,
    ...stallView(FREE, {
      ...NO_WORK,
      bag: this.bag(),
      solved: this.draws().length > 0,
      draws: this.draws(),
      shown: this.shown(),
    }),
    // There is always a next draw here: nobody cheers and the stall stays as it is.
    solved: false,
    turn: this.turn(),
    lit: this.scores.lit(),
  }));
  protected readonly loadWorld: WorldLoader<FairFrame> = () =>
    import('./fair-world').then((m) => m.FairWorld);

  protected readonly said = computed(() => {
    const words = new FairWords(this.i.locale());
    const { tally } = this.frame();
    const bag = this.t('srBag', { list: words.counts(this.bag()) });
    if (!tally || this.drawing()) return bag;
    return `${bag} ${this.t('srBars', { list: tally.bars.map((bar) => words.bar(bar)).join(', ') })}`;
  });

  constructor() {
    effect((onCleanup) => {
      const box = this.sceneBox()?.nativeElement;
      if (!box || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(([entry]) => {
        if (entry)
          this.size.set({ width: entry.contentRect.width, height: entry.contentRect.height });
      });
      observer.observe(box);
      onCleanup(() => observer.disconnect());
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected t(key: FairMessageKey, values: Record<string, string | number> = {}) {
    return fairText(this.i.locale(), key, values);
  }

  /** Other balls, other chances: the bars start again. */
  protected fill(bag: Bag) {
    if (this.drawing()) return;
    this.sounds.play('put', bagSize(bag));
    this.bag.set(bag);
    this.empty();
  }
  protected clear() {
    if (this.drawing()) return;
    this.sounds.play('tap');
    this.empty();
  }
  private empty() {
    if (!this.draws().length) return;
    this.draws.set([]);
    this.shown.set(0);
  }

  protected draw() {
    if (this.drawing() || !this.balls() || this.shown() >= MOST_DRAWS) return;
    this.sounds.unlock();
    this.draws.update((draws) => [...draws, ...drawFrom(FREE, AT_ONCE, [], this.bag())]);
    this.drawing.set(true);
    const step = () => {
      const shown = this.shown() + 1;
      this.shown.set(shown);
      const [kind] = this.draws()[shown - 1].kinds;
      this.sounds.drawn(kind, 0.12);
      if (shown >= this.draws().length) this.drawing.set(false);
      else this.timer = setTimeout(step, drawSeconds('fill') * 700);
    };
    this.timer = setTimeout(step, 100);
  }
}
