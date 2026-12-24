import { DOCUMENT } from '@angular/common';
import {
  afterRenderEffect,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Emblem, Icon, StarRating, Loader } from '@feenland/ui';
import { type AdventureKey, adventureText } from '../../core/adventure/adventure-messages';
import { AdventureStore } from '../../core/adventure/adventure-store';
import { findLevel, levelStars, WORLD_CATALOG } from '../../core/catalog';
import { LocaleService } from '../../core/locale';
import { PagePreload } from '../../core/page-preload';
import { MotionPreference } from '../../core/motion';
import { Hero } from '../../core/players/hero';
import { ProgressService } from '../../core/progress';
import { TOP } from '../../shared/archipelago/heights';
import type { Island } from '../../shared/archipelago/island';
import type { MapState } from '../../shared/archipelago/map-scene';
import { MapView } from '../../shared/archipelago/map-view';
import { trailLayout, type TrailShape } from '../../shared/archipelago/trail-layout';
import { boundsOf } from '../../shared/archipelago/world-layout';
import { ThreeStage, type WorldLoader } from '../../shared/three/three-stage';

/** The trail ends at the book the story is written in. */
const BOOK = 'book';
/** How high a landmark reaches, in world units, and how far a board hangs down, in pixels. */
const LANDMARK = 4.6;
const BOARD = 32;
const EDGE = 10;
/** From this height on, a wide screen has room for an island over the panel. */
const ROOMY = 640;
/** The beach and the foam reach out this much further than an island's own edge. */
const SHORE = 1.15;
/** The hero waits a moment at the stop just played, then flies on to the next one. */
const SET_OFF = 700;

const loadWorld: WorldLoader<MapState> = () =>
  import('../../shared/archipelago/map-world').then((m) => m.MapWorld);

/** The trail: three islands to play and the one with the story, all in view at once. */
@Component({
  selector: 'app-today-trail',
  imports: [Emblem, Icon, RouterLink, StarRating, ThreeStage, Loader],
  templateUrl: './today-trail.html',
  styleUrls: ['../../shared/archipelago/map-page.css', './today-trail.css'],
  host: { '[class.is-veiled]': 'waiting()' },
})
export class TodayTrail {
  protected readonly i = inject(LocaleService);
  protected readonly adventure = inject(AdventureStore);
  private readonly progress = inject(ProgressService);
  private readonly catalog = inject(WORLD_CATALOG);
  private readonly hero = inject(Hero);
  private readonly motion = inject(MotionPreference);
  private readonly document = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly loadWorld = loadWorld;
  private readonly view = new MapView();
  private readonly stage = viewChild.required<ThreeStage<MapState>>(ThreeStage);
  private readonly clear = viewChild.required<ElementRef<HTMLElement>>('clear');
  private readonly spots = viewChildren<ElementRef<HTMLElement>>('spot');

  protected readonly stops = computed(() =>
    this.adventure.stops().flatMap((stop) => {
      const context = findLevel(this.catalog, stop.levelId);
      if (!context) return [];
      const { chapter, level } = context;
      return [{ ...stop, chapter, level, stars: levelStars(level, this.progress.progress()) }];
    }),
  );
  /** Once the day is done: what a grown-up picked and is still waiting, for who wants more. */
  protected readonly more = computed(() =>
    this.adventure
      .morePicks()
      .slice(0, 2)
      .flatMap((id) => findLevel(this.catalog, id) ?? []),
  );
  /** Where the hero should be: at the next open stop, or at the book when all are done. */
  private readonly goal = computed(() => {
    const next = this.stops().findIndex((stop) => !stop.done);
    return next < 0 ? this.stops().length : next;
  });
  protected readonly picked = signal(Math.max(0, untracked(this.goal) - 1));
  protected readonly stop = computed(() => this.stops()[this.picked()]);

  protected readonly flat = computed(() => !this.stage().ready() && !this.stage().holding());
  protected readonly waiting = computed(() => this.stage().covered());

  private readonly box = signal<{
    readonly fullWidth: number;
    readonly fullHeight: number;
    readonly width: number;
    readonly height: number;
    readonly offsetX: number;
    readonly offsetY: number;
  } | null>(null, { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) });
  private readonly shape = computed<TrailShape>(() => {
    const box = this.box();
    if (!box || box.fullWidth < box.fullHeight) return 'tall';
    return this.beside() ? 'low' : 'climb';
  });
  /** Is there no room over the panel, so the trail has to stay beside it? */
  private readonly beside = computed(() => (this.box()?.fullHeight ?? 0) < ROOMY);
  /** Where the trail may lie: beside the panel, or all of the screen when it climbs over it. */
  private readonly room = computed(() => {
    const box = this.box();
    if (!box || this.shape() !== 'climb') return box;
    return { ...box, width: box.fullWidth, offsetX: 0 };
  });
  private readonly ids = computed(() => [...this.stops().map((stop) => stop.chapter.id), BOOK], {
    equal: (a, b) => a.join() === b.join(),
  });
  private readonly layout = computed(() => trailLayout(this.ids(), this.shape()));
  private readonly scene = computed<MapState['scene']>(() => ({
    kind: 'trail',
    key: `${this.ids().join()} ${this.shape()}`,
    ids: this.ids(),
    layout: this.layout(),
  }));
  protected readonly state = computed<MapState>(() => ({
    scene: this.scene(),
    selected: this.picked(),
    avatar: this.hero.avatar(),
    view: this.view,
  }));

  private readonly pages = inject(PagePreload);

  constructor() {
    // The stop that is picked is fetched, so Play leads straight to the game.
    effect((cleanup) => {
      const stop = this.stop();
      if (stop && !this.waiting()) cleanup(this.pages.soon(`/adventure/${stop.levelId}`));
    });
    const view = this.document.defaultView;
    const destroyed = inject(DestroyRef);
    this.view.moved = () => this.placeButtons();

    // The hero stands at the stop just played and sets off for the next one.
    if (this.calm()) this.picked.set(this.goal());
    else {
      let timer: ReturnType<typeof setTimeout> | undefined;
      destroyed.onDestroy(() => clearTimeout(timer));
      effect(() => {
        if (this.waiting() || timer) return;
        timer = setTimeout(() => {
          if (!this.touched) this.picked.set(this.goal());
        }, SET_OFF);
      });
    }

    // The whole trail fits the clear part of the screen, so nothing here has to be dragged.
    effect(() => {
      const box = this.room();
      if (!box) return;
      const { islands } = this.layout();
      untracked(() => {
        const { view } = this;
        const bounds = boundsOf(islands, 0);
        view.setSize(box.fullWidth, box.fullHeight);
        // What is near looks bigger, so measure how much the trail takes and correct for it.
        let unit = 16;
        for (let round = 0; round < 4; round++) {
          view.setMap(bounds, unit);
          view.setClear(0, 0, true);
          view.jump({
            x: (bounds.minX + bounds.maxX) / 2,
            z: (bounds.minZ + bounds.maxZ) / 2,
            zoom: 1,
          });
          const taken = this.taken(islands);
          const width = taken.right - taken.left;
          const height = taken.bottom - taken.top;
          const fit = Math.min(
            (box.width - EDGE * 2) / width,
            (box.height - EDGE - BOARD) / height,
          );
          view.setClear(
            box.offsetX - ((taken.left + taken.right) / 2 - view.width / 2),
            box.offsetY - (BOARD - EDGE) / 2 - ((taken.top + taken.bottom) / 2 - view.height / 2),
            true,
          );
          unit = Math.min(44, unit * fit);
        }
      });
    });
    afterRenderEffect(() => {
      this.spots();
      this.layout();
      this.box();
      this.placeButtons();
    });
    if (view && 'ResizeObserver' in view) {
      const observer = new ResizeObserver(() => this.measure());
      afterRenderEffect(() => {
        observer.observe(this.host);
        observer.observe(this.clear().nativeElement);
      });
      destroyed.onDestroy(() => observer.disconnect());
    }
  }
  private touched = false;

  private measure() {
    const full = this.host.getBoundingClientRect();
    const clear = this.clear().nativeElement.getBoundingClientRect();
    if (!full.width || !clear.width) return;
    this.box.set({
      fullWidth: full.width,
      fullHeight: full.height,
      width: clear.width,
      height: clear.height,
      offsetX: clear.left + clear.width / 2 - full.left - full.width / 2,
      offsetY: clear.top + clear.height / 2 - full.top - full.height / 2,
    });
  }

  /** The part of the screen the islands and their landmarks cover. */
  private taken(islands: readonly Island[]) {
    const points = islands.flatMap(({ x, z, rx, rz }) => [
      this.view.project(x - rx * SHORE, 0, z),
      this.view.project(x + rx * SHORE, 0, z),
      this.view.project(x, LANDMARK, z),
      this.view.project(x, 0, z + rz * SHORE),
    ]);
    const xs = points.map((point) => point?.x ?? 0);
    const ys = points.map((point) => point?.y ?? 0);
    return {
      left: Math.min(...xs),
      right: Math.max(...xs),
      top: Math.min(...ys),
      bottom: Math.max(...ys),
    };
  }

  private calm(): boolean {
    return (
      this.motion.calm() ||
      !!this.document.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    );
  }

  /** Lays every button over the shore of its island. */
  private placeButtons() {
    const { islands } = untracked(this.layout);
    untracked(this.spots).forEach(({ nativeElement }, index) => {
      const island = islands[index];
      const at = island && this.view.project(island.x, TOP, island.z + island.rz * 1.02);
      if (!at) return;
      nativeElement.style.setProperty('--size', String(at.scale));
      // A board may be wider than its island: keep it on the screen.
      const half = nativeElement.offsetWidth / 2 + 6;
      const width = untracked(this.room)?.width ?? 0;
      const x = width > half * 2 ? Math.max(half, Math.min(width - half, at.x)) : at.x;
      nativeElement.style.transform = `translate(${x.toFixed(1)}px, ${at.y.toFixed(1)}px)`;
    });
  }

  protected t(key: AdventureKey, values?: Record<string, string | number>) {
    return adventureText(this.i.locale(), key, values);
  }

  protected pick(index: number) {
    this.touched = true;
    this.picked.set(index);
  }
}
