import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Icon } from '@feenland/ui';
import { dragonById } from '../../core/dragons/dragons';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
import { LocaleService } from '../../core/locale';
import { shuffle } from '../../core/random';
import { ThreeStage, type WorldLoader } from '../../shared/three/three-stage';
import { WILD } from './pasture-dragons';
import type { PastureFrame } from './pasture-frame';
import { PastureGrid, type Stroke } from './pasture-grid';
import { PastureIcon } from './pasture-icon';
import { pastureText, type PastureMessageKey } from './pasture-messages';
import { nameOf } from './pasture-names';
import { PastureScene } from './pasture-scene';
import { allCells, fenceLength, fenceOf, rectCells, type Cells, type Grid } from './pasture-shapes';
import { PastureSounds } from './pasture-sounds';
import { funIn } from './pasture-tasks';
import { PastureWords } from './pasture-words';

const GROUND: Grid = { cols: 6, rows: 5 };
const START = rectCells(GROUND, { col: 1, row: 2, wide: 3, high: 2 });

/**
 * A plot to build on freely. The two numbers run along, so a child can find out what one tile
 * more does to the fence. No order, no points; a dragon tries the meadow out whenever it is asked.
 */
@Component({
  selector: 'app-pasture-free',
  imports: [Icon, PastureGrid, PastureIcon, PastureScene, ThreeStage],
  template: `<section class="free" aria-labelledby="free-title">
    <div class="head">
      <button type="button" class="back button secondary" (click)="back.emit()">
        <ui-icon kind="back" />{{ t('back') }}
      </button>
      <h2 id="free-title">{{ t('freeTitle') }}</h2>
    </div>
    <div class="work">
      <div class="board">
        <app-three-stage #scene class="scene" [world]="loadWorld" [state]="frame()">
          <app-pasture-scene [frame]="frame()" [width]="size().width" [height]="size().height" />
        </app-three-stage>
        @if (!home()) {
          <app-pasture-grid
            mode="cell"
            [grid]="ground"
            [plot]="plot"
            [laid]="laid()"
            [width]="size().width"
            [height]="size().height"
            (stroke)="stroke($event)"
          />
        }
      </div>
      <div class="desk">
        <p class="lead">{{ t('freeHelp') }}</p>
        <div class="numbers" role="status" [attr.aria-label]="counted()">
          <span><app-pasture-icon kind="tile" />{{ laid().length }}</span>
          <span><app-pasture-icon kind="fence" />{{ fence() }}</span>
        </div>
        <div class="row">
          <button
            type="button"
            class="button primary go"
            [disabled]="!laid().length"
            (click)="move()"
          >
            {{ t(home() ? 'freeMore' : 'freeGo') }}
          </button>
          <button
            type="button"
            class="button secondary"
            [disabled]="home() || !laid().length"
            (click)="clear()"
          >
            {{ t('freeClear') }}
          </button>
        </div>
        <p class="sr-only">{{ said() }}</p>
      </div>
    </div>
  </section>`,
  styleUrl: './pasture-free.css',
})
export class PastureFree {
  private readonly i = inject(LocaleService);
  private readonly hatchery = inject(HatcheryStore);
  private readonly sounds = inject(PastureSounds);
  readonly back = output<void>();

  protected readonly ground = GROUND;
  protected readonly plot = allCells(GROUND);
  protected readonly laid = signal<Cells>(START);
  /** The dragon has moved in and tries the meadow out. */
  protected readonly home = signal(false);
  private readonly turn = signal(0);
  protected readonly size = signal({ width: 0, height: 0 });
  protected readonly fence = computed(() => fenceLength(GROUND, this.laid()));

  /** The child's own dragons take turns, then the little hill dragons. */
  private readonly guests = [
    ...shuffle(
      Math.random,
      this.hatchery
        .hatchery()
        .hatched.map((id) => dragonById(id))
        .filter((dragon) => dragon !== undefined),
    ),
    ...shuffle(Math.random, WILD),
  ];
  private readonly who = computed(() => this.guests[this.turn() % this.guests.length]);
  private readonly fun = computed(() => (this.home() ? funIn(GROUND, this.laid()) : null));
  protected readonly frame = computed<PastureFrame>(() => ({
    turn: this.turn(),
    grid: GROUND,
    things: [],
    plot: this.plot,
    cells: this.laid(),
    mown: false,
    cloud: [],
    fence: fenceOf(GROUND, this.laid()),
    pegs: false,
    dragon: { who: this.who(), stage: this.hatchery.stage(this.who()) },
    fun: this.fun(),
    finale: false,
    mood: this.home() ? 'happy' : 'wait',
    sun: null,
    misses: 0,
  }));
  protected readonly loadWorld: WorldLoader<PastureFrame> = () =>
    import('./pasture-world').then((m) => m.PastureWorld);

  protected readonly counted = computed(
    () =>
      `${this.t('nowTiles', { n: this.laid().length })}, ${this.t('nowFence', { n: this.fence() })}`,
  );
  protected readonly said = computed(() => {
    const words = new PastureWords(this.i.locale());
    const fun = this.fun();
    const grass = this.t('srMeadow', { list: words.places(GROUND, this.laid()) });
    return fun
      ? `${grass} ${words.play(fun, nameOf(this.who(), this.hatchery, this.i.locale()))}`
      : grass;
  });

  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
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
  }

  protected t(key: PastureMessageKey, values: Record<string, string | number> = {}) {
    return pastureText(this.i.locale(), key, values);
  }
  protected stroke({ id, on }: Stroke) {
    const rest = this.laid().filter((cell) => cell !== id);
    const next = on ? [...rest, id].sort((a, b) => a - b) : rest;
    this.sounds.play(on ? 'lay' : 'lift', next.length);
    this.laid.set(next);
  }
  /** Moves the dragon in, or the next one comes and the child builds on. */
  protected move() {
    if (this.home()) {
      this.home.set(false);
      this.turn.update((turn) => turn + 1);
      this.sounds.play('tap');
    } else {
      this.home.set(true);
      this.sounds.play('home');
    }
  }
  protected clear() {
    this.laid.set([]);
    this.sounds.play('lift');
  }
}
