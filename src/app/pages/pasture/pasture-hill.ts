import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { DragonFace, Icon } from '@feenland/ui';
import { HatcheryStore } from '../../core/dragons/hatchery-store';
import { LocaleService } from '../../core/locale';
import type { MessageKey } from '../../core/messages';
import { ThreeStage, type WorldLoader } from '../../shared/three/three-stage';
import { dwellerOf } from './pasture-dragons';
import { hillLayout, slotBox, tileSize } from './pasture-hill-layout';
import type { HillState } from './pasture-hill-world';
import { project } from './pasture-layout';
import { pastureStages } from './pasture-levels';
import { pastureText, type PastureMessageKey } from './pasture-messages';
import { nameOf } from './pasture-names';
import { drawFreePlot, drawLand, drawMeadow } from './pasture-scene';
import { PastureScores } from './pasture-scores';
import { homeFence } from './pasture-shapes';
import { PastureSounds } from './pasture-sounds';

/** How big a patch of a free plot is, in slots: as in the 3D hillside. */
const FREE_TILE = 0.2;

/**
 * The child's own hillside: the meadow it built last in every level, with the dragon that lives
 * there. A tap says hello, a button puts them all to bed, and a free plot leads to its level.
 */
@Component({
  selector: 'app-pasture-hill',
  imports: [DragonFace, Icon, RouterLink, ThreeStage],
  template: `<section class="hill" aria-labelledby="hill-title">
    <div class="head">
      <button type="button" class="back button secondary" (click)="back.emit()">
        <ui-icon kind="back" />{{ t('back') }}
      </button>
      <h2 id="hill-title">{{ t('hillTitle') }}</h2>
      @if (scores.built()) {
        <button type="button" class="bedtime button secondary" (click)="turnNight()">
          {{ t(night() ? 'hillMorning' : 'hillNight') }}
        </button>
      }
    </div>
    <div class="view" #view>
      <app-three-stage class="scene" [world]="loadWorld" [state]="state()">
        <svg
          class="flat"
          [attr.viewBox]="'0 0 ' + at().width + ' ' + at().height"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          @for (shape of flat(); track $index) {
            <path
              [attr.d]="shape.d"
              [attr.fill]="shape.fill"
              [attr.stroke]="shape.line"
              [attr.stroke-width]="shape.width"
              [attr.opacity]="shape.opacity"
              stroke-linejoin="round"
              stroke-linecap="round"
            />
          }
        </svg>
        @for (plot of plots(); track plot.id) {
          @if (plot.home; as home) {
            <ui-dragon-face
              class="face"
              [colors]="home.who"
              [form]="home.stage"
              [style.left.px]="plot.middle.x"
              [style.top.px]="plot.middle.y"
              [style.width.px]="at().scale * 0.4"
              [style.height.px]="at().scale * 0.4"
            />
          }
        }
      </app-three-stage>
      <ul class="plots">
        @for (plot of plots(); track plot.id) {
          <li>
            @if (plot.home) {
              <button
                type="button"
                class="plot"
                [attr.aria-label]="plot.label"
                [style.left.px]="plot.box.x"
                [style.top.px]="plot.box.y"
                [style.width.px]="plot.box.width"
                [style.height.px]="plot.box.height"
                (click)="hello(plot.slot)"
              ></button>
            } @else {
              <a
                class="plot free"
                [routerLink]="plot.route"
                [attr.aria-label]="plot.label"
                [style.left.px]="plot.box.x"
                [style.top.px]="plot.box.y"
                [style.width.px]="plot.box.width"
                [style.height.px]="plot.box.height"
                (click)="plot.id === current() && back.emit()"
              >
                <span class="sign" aria-hidden="true">{{ plot.position }}</span>
              </a>
            }
          </li>
        }
      </ul>
    </div>
    <p class="note" role="status">{{ note() }}</p>
  </section>`,
  styleUrl: './pasture-hill.css',
})
export class PastureHill {
  private readonly i = inject(LocaleService);
  private readonly hatchery = inject(HatcheryStore);
  private readonly sounds = inject(PastureSounds);
  protected readonly scores = inject(PastureScores);
  /** The level the hillside was opened from. */
  readonly current = input.required<string>();
  readonly back = output<void>();

  protected readonly night = signal(false);
  private readonly greeted = signal<{ slot: number; count: number }>({ slot: -1, count: 0 });
  private readonly size = signal({ width: 0, height: 0 });
  private readonly view = viewChild.required<ElementRef<HTMLElement>>('view');

  protected readonly at = computed(() => {
    const { width, height } = this.size();
    return hillLayout(width, height, pastureStages.length);
  });
  private readonly homes = computed(() => {
    const meadows = this.scores.meadows();
    return pastureStages.map(({ stage }) => {
      const meadow = meadows[`pasture-${stage}`];
      if (!meadow) return null;
      const who = dwellerOf(meadow.dragon);
      return { meadow, who, stage: this.hatchery.stage(who) };
    });
  });
  protected readonly state = computed<HillState>(() => ({
    homes: this.homes(),
    night: this.night(),
    hello: this.greeted(),
  }));
  protected readonly loadWorld: WorldLoader<HillState> = () =>
    import('./pasture-hill-world').then((m) => m.PastureHillWorld);

  protected readonly plots = computed(() => {
    const at = this.at();
    return this.homes().map((home, slot) => {
      const id = `pasture-${pastureStages[slot].stage}`;
      const title = this.i.t(`pasture${pastureStages[slot].stage}` as MessageKey);
      return {
        id,
        slot,
        home,
        position: slot + 1,
        route: ['/adventure', id],
        box: slotBox(at, at.slots[slot]),
        middle: project(at, at.slots[slot].x, 0, at.slots[slot].z),
        label: home
          ? this.t('plotHome', {
              name: nameOf(home.who, this.hatchery, this.i.locale()),
              n: home.meadow.cells.length,
              f: homeFence(home.meadow, home.meadow.cells).length,
            })
          : `${this.t('plotFree', { n: slot + 1 })} · ${title}`,
      };
    });
  });
  protected readonly flat = computed(() => {
    const at = this.at();
    return [
      ...drawLand(at, this.night() ? 0 : 1, this.night()),
      ...this.homes().flatMap((home, n) =>
        home
          ? drawMeadow(at, home.meadow, home.meadow.cells, {
              ...at.slots[n],
              size: tileSize(home.meadow),
            })
          : drawFreePlot(at, at.slots[n].x, at.slots[n].z, FREE_TILE),
      ),
    ];
  });

  protected readonly note = computed(() => {
    if (!this.scores.built()) return this.t('hillNone');
    if (this.night()) return this.t('hillAsleep');
    const { slot } = this.greeted();
    const home = this.homes()[slot];
    return home
      ? this.t('hillHello', { name: nameOf(home.who, this.hatchery, this.i.locale()) })
      : this.t('hillSome');
  });

  constructor() {
    effect((onCleanup) => {
      const box = this.view().nativeElement;
      if (typeof ResizeObserver === 'undefined') return;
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
  protected hello(slot: number) {
    if (this.night()) return;
    this.sounds.play('hello', slot);
    this.greeted.update(({ count }) => ({ slot, count: count + 1 }));
  }
  protected turnNight() {
    this.night.update((night) => !night);
    this.greeted.update(({ count }) => ({ slot: -1, count }));
    this.sounds.play(this.night() ? 'night' : 'morning');
  }
}
