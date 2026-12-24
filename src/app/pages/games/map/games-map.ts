import { DOCUMENT, Location } from '@angular/common';
import {
  afterRenderEffect,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  linkedSignal,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Emblem, Icon, StarRating, Loader } from '@feenland/ui';
import { entryLevel } from '../../../core/catalog';
import { LocaleService } from '../../../core/locale';
import { PagePreload } from '../../../core/page-preload';
import type { MessageKey } from '../../../core/messages';
import { MotionPreference } from '../../../core/motion';
import { Hero } from '../../../core/players/hero';
import { ProgressService } from '../../../core/progress';
import { togetherText } from '../../../core/together';
import { TogetherPicture } from '../../../shared/together-picture';
import { ThreeStage, type WorldLoader } from '../../../shared/three/three-stage';
import { CampaignStore } from '../../fairy-defense/campaign';
import { TOTAL_WAVES } from '../../fairy-defense/waves';
import { GameCards, type GameEntry, type LevelCard } from '../game-cards';
import { GamesViewChoice } from '../games-view-choice';
import { TOP } from '../../../shared/archipelago/heights';
import { type Island, reach } from '../../../shared/archipelago/island';
import { levelLayout } from '../../../shared/archipelago/level-layout';
import { MapGestures } from '../../../shared/archipelago/map-gestures';
import { type MapKey, mapText } from './map-messages';
import type { MapState } from '../../../shared/archipelago/map-scene';
import { MapView } from '../../../shared/archipelago/map-view';
import { boundsOf, worldIslands } from '../../../shared/archipelago/world-layout';

/** One island of the world map: a game, or one of the app's other places. */
interface Place {
  readonly id: string;
  readonly title: string;
  readonly help: string;
  /** The game; the school book and the dragons have a page of their own instead. */
  readonly game?: GameEntry;
  readonly link: readonly string[];
  readonly query: Readonly<Record<string, number>> | null;
  readonly levels: number;
  readonly stars: number;
  readonly maxStars: number;
}

/** A level's stone, with the topic it lies in. */
interface Stone {
  readonly card: LevelCard;
  readonly topic: MessageKey;
}

/** How long the map takes to dive into a game's island before its level map shows. */
const DIVE = 420;
const GLIDE = 0.75;
/** Below this many pixels per unit the islands lie too close together for their names. */
const FAR = 10.5;

const loadWorld: WorldLoader<MapState> = () =>
  import('../../../shared/archipelago/map-world').then((m) => m.MapWorld);

/**
 * The games hub as a map: an archipelago with one island per game, and behind each island a map
 * of its own with a stone per level. The 3D world only draws; every island and stone is a real
 * button lying over it, and the panel always holds the way to play, so the map never has to be
 * dragged.
 *
 * `/games` is the archipelago and `/games?game=<chapter id>` a game's level map, so the back
 * button works. Fragments keep their old meaning: a chapter's id picks its island, and a level's
 * id opens its game's map with that stone picked.
 */
@Component({
  selector: 'app-games-map',
  imports: [Emblem, Icon, MapGestures, RouterLink, StarRating, ThreeStage, Loader, TogetherPicture],
  templateUrl: './games-map.html',
  styleUrls: ['../../../shared/archipelago/map-page.css', './games-map.css'],
  host: { '[class.is-veiled]': 'diving() || waiting()', '(keydown.escape)': 'open() && back()' },
})
export class GamesMap {
  protected readonly i = inject(LocaleService);
  protected readonly choice = inject(GamesViewChoice);
  protected readonly campaign = inject(CampaignStore);
  protected readonly waves = TOTAL_WAVES;
  private readonly cards = inject(GameCards);
  private readonly progress = inject(ProgressService);
  private readonly hero = inject(Hero);
  private readonly motion = inject(MotionPreference);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly document = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly loadWorld = loadWorld;
  protected readonly view = new MapView();
  protected readonly stage = viewChild.required<ThreeStage<MapState>>(ThreeStage);
  private readonly clear = viewChild.required<ElementRef<HTMLElement>>('clear');
  private readonly spots = viewChildren<ElementRef<HTMLElement>>('spot');
  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');
  private readonly signs = viewChildren<ElementRef<HTMLElement>>('sign');

  private readonly fragment = toSignal(this.route.fragment, { initialValue: null });
  private readonly query = toSignal(this.route.queryParamMap);

  protected readonly places = computed<readonly Place[]>(() => [
    ...this.cards.games().map((game) => this.gamePlace(game)),
    {
      ...EXTRA,
      id: 'book',
      title: this.i.t('schoolWorld'),
      help: this.m('bookHelp'),
      link: ['/book'],
    },
    {
      ...EXTRA,
      id: 'dragons',
      title: this.i.t('dragons'),
      help: this.m('dragonsHelp'),
      link: ['/hatchery'],
    },
  ]);
  private readonly ids = this.places().map((place) => place.id);
  private readonly islands = worldIslands(this.ids);

  /** The game whose level map the address asks for. */
  protected readonly open = computed<GameEntry | null>(() => {
    const id = this.query()?.get('game');
    const games = this.cards.games();
    return (
      games.find((game) => game.chapter.id === id) ??
      games.find((game) => stonesOf(game).some((stone) => stone.card.id === this.fragment())) ??
      null
    );
  });
  /** The map on screen: it follows `open` once the dive into the island is over. */
  private readonly shownId = signal(this.open()?.chapter.id ?? null);
  protected readonly shown = computed(
    () => this.cards.games().find((game) => game.chapter.id === this.shownId()) ?? null,
  );
  protected readonly diving = signal(false);
  /** The 3D world is still on its way: clouds lie over the map until it draws. */
  protected readonly waiting = computed(() => this.stage().covered());

  /** The island picked on the world map. */
  protected readonly place = linkedSignal<string, number>({
    source: () => this.open()?.chapter.id ?? this.fragment() ?? '',
    computation: (id, previous) => {
      const found = this.ids.indexOf(id);
      if (found >= 0) return found;
      return previous?.value ?? Math.max(0, this.ids.indexOf(this.startingGame()));
    },
  });
  protected readonly stones = computed<readonly Stone[]>(() => {
    const game = this.shown();
    return game ? stonesOf(game) : [];
  });
  /** The stone picked on the level map: the linked level, else the one to play next. */
  protected readonly stone = linkedSignal<{ game: string | null; level: string | null }, number>({
    source: () => ({ game: this.shownId(), level: this.fragment() }),
    computation: ({ level }) => {
      const stones = untracked(this.stones);
      const linked = stones.findIndex(({ card }) => card.id === level);
      if (linked >= 0) return linked;
      const next = stones.findIndex(({ card }) => card.recommended && !card.hero);
      if (next >= 0) return next;
      return Math.max(
        0,
        stones.findIndex(({ card }) => !card.stars && !card.hero),
      );
    },
  });
  protected readonly pickedPlace = computed(() => this.places()[this.place()]!);
  protected readonly pickedStone = computed(() => this.stones()[this.stone()]);
  protected readonly topics = computed(() => this.shown()?.topics ?? []);

  private readonly layout = computed(() => {
    const id = this.shownId();
    const game = untracked(this.shown);
    return game && id
      ? levelLayout(
          id,
          game.topics.map((topic) => topic.cards.length),
        )
      : null;
  });
  private readonly bestStars = computed(() => this.stones().map((stone) => stone.card.stars), {
    equal: (a, b) => a.join() === b.join(),
  });
  private readonly scene = computed<MapState['scene']>(() => {
    const layout = this.layout();
    const id = this.shownId();
    if (!layout || !id)
      return { kind: 'world', key: 'world', ids: this.ids, islands: this.islands };
    const stars = this.bestStars();
    return { kind: 'levels', key: `${id} ${stars.join('')}`, id, layout, stars };
  });
  protected readonly state = computed<MapState>(() => ({
    scene: this.scene(),
    selected: this.shownId() ? this.stone() : this.place(),
    avatar: this.hero.avatar(),
    view: this.view,
  }));

  /** Where each button lies on the ground, in the order of the buttons. */
  private readonly spotPoints = computed(() => {
    const layout = this.layout();
    return layout
      ? layout.stones.flat().map(({ x, z }) => ({ x, y: TOP + 0.36, z }))
      : this.islands.map((island) => ({ x: island.x, y: TOP, z: island.z + island.rz * 1.02 }));
  });
  private readonly signPoints = computed(
    () => this.layout()?.signs.map(({ x, z }) => ({ x, y: TOP, z })) ?? [],
  );

  private readonly pages = inject(PagePreload);

  constructor() {
    // Once the map stands still, the game that is picked is fetched, so Play leads straight to it.
    effect((cleanup) => {
      if (this.waiting()) return;
      const link = this.shown() ? this.pickedStone()?.card.link : this.pickedPlace().link;
      if (link) cleanup(this.pages.soon(link.join('/')));
    });
    const view = this.document.defaultView;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const destroyed = inject(DestroyRef);
    destroyed.onDestroy(() => clearTimeout(timer));
    this.view.moved = () => this.placeButtons();

    // The address changed: dive into the island (or climb out of it), then swap the maps.
    effect(() => {
      const id = this.open()?.chapter.id ?? null;
      untracked(() => {
        clearTimeout(timer);
        if (id === this.shownId()) {
          // Back again before the dive was over: stay here and float up to where we were.
          if (this.diving()) {
            this.diving.set(false);
            const spot = this.target();
            if (spot) this.view.fly({ ...spot, zoom: 1 }, GLIDE);
          }
          return;
        }
        if (this.calm()) {
          this.diving.set(false);
          this.shownId.set(id);
          return;
        }
        this.diving.set(true);
        const island = this.islands[this.place()];
        if (id && island) this.view.fly({ x: island.x, z: island.z, zoom: 1.9 }, DIVE / 1000);
        else this.view.fly({ zoom: 0.55 }, DIVE / 1000);
        timer = setTimeout(() => {
          this.shownId.set(id);
          // One frame for the new map to build behind the clouds.
          timer = setTimeout(() => this.diving.set(false), 90);
        }, DIVE);
      });
    });
    // A new map, or a new size of the screen: how close the camera is and where it may go.
    let framed: string | null | undefined;
    effect(() => {
      const box = this.box();
      const id = this.shownId();
      const layout = this.layout();
      if (!box) return;
      untracked(() => {
        const islands = layout ? [layout.home, ...layout.topics, layout.end] : this.islands;
        const base = layout
          ? Math.max(24, Math.min(46, box.width / 12.6, box.height / 9.5))
          : Math.max(13.5, Math.min(27, Math.sqrt(box.width * box.height) / 30));
        this.view.setSize(box.fullWidth, box.fullHeight);
        const bounds = boundsOf(islands, layout ? -1 : -3.5);
        // The front row's names lie before their islands: let the camera come all the way down.
        const front = layout ? bounds.maxZ : boundsOf(islands, 0.5).maxZ;
        this.view.setMap({ ...bounds, maxZ: front }, base);
        const now = framed === undefined || this.calm() || !this.stage().ready();
        this.view.setClear(box.offsetX, box.offsetY, now);
        if (framed !== id) {
          const first = framed === undefined;
          framed = id;
          const spot = this.target();
          if (this.calm() || !spot) return this.view.jump({ ...spot, zoom: 1 });
          // Arrive from a little higher up (or, back on the world map, from close by).
          this.view.jump({ ...spot, zoom: id || first ? 0.72 : 1.7 });
          this.view.fly({ ...spot, zoom: 1 }, 1.1);
        }
      });
    });
    // While nothing draws (loading, no WebGL left) nobody ticks the view: settle it at once.
    effect(() => {
      if (this.stage().ready()) return;
      this.box();
      this.shownId();
      untracked(() => this.view.tick(10));
    });
    afterRenderEffect(() => {
      this.spotPoints();
      this.signPoints();
      this.spots();
      this.signs();
      this.placeButtons();
    });
    // The link that changed the map left with the old one: the new map's title takes the focus.
    let before = this.shownId();
    afterRenderEffect(() => {
      const id = this.shownId();
      if (id === before) return;
      before = id;
      const focused = this.document.activeElement;
      if (!focused || focused === this.document.body)
        this.title().nativeElement.focus({ preventScroll: true });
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

  private readonly box = signal<{
    readonly fullWidth: number;
    readonly fullHeight: number;
    readonly width: number;
    readonly height: number;
    readonly offsetX: number;
    readonly offsetY: number;
  } | null>(null, { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) });

  /** The screen, and the part of it the header and the panel leave clear. */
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

  private calm(): boolean {
    return (
      this.motion.calm() ||
      !!this.document.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    );
  }

  /** Where the picked island or stone lies. */
  private target(): { x: number; z: number } | undefined {
    const layout = this.layout();
    return layout ? layout.stones.flat()[this.stone()] : this.islands[this.place()];
  }

  /** Lays every button over its island or stone; runs in each frame the camera moves. */
  private placeButtons() {
    // From high up the names would cover each other: only the picked island keeps its own.
    this.host.classList.toggle('is-far', this.view.unit < FAR);
    const put = (elements: readonly ElementRef<HTMLElement>[], points: readonly Point3[]) =>
      elements.forEach(({ nativeElement }, index) => {
        const point = points[index];
        const at = point && this.view.project(point.x, point.y, point.z);
        if (!at) return;
        nativeElement.style.setProperty('--size', String(at.scale));
        nativeElement.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px)`;
      });
    put(untracked(this.spots), untracked(this.spotPoints));
    put(untracked(this.signs), untracked(this.signPoints));
  }

  protected readonly togetherLabel = computed(() => togetherText(this.i.locale(), 'title'));
  protected m(key: MapKey, values?: Record<string, string | number>) {
    return mapText(this.i.locale(), key, values);
  }

  /** Picks an island; picking it once more goes to its levels. */
  protected pickPlace(index: number) {
    if (index === this.place()) {
      const { game, link } = this.pickedPlace();
      if (game) void this.router.navigate([], { queryParams: { game: game.chapter.id } });
      else void this.router.navigate([...link]);
      return;
    }
    this.place.set(index);
    this.glide();
    this.remember(`/games#${this.ids[index]}`);
  }

  /** Picks a level's stone. */
  protected pickStone(index: number) {
    this.stone.set(index);
    this.glide();
    const card = this.pickedStone()?.card;
    if (card) this.remember(`/games?game=${this.shownId()}#${card.id}`);
  }

  protected step(by: 1 | -1) {
    if (this.shown()) {
      const count = this.stones().length;
      this.pickStone((this.stone() + by + count) % count);
    } else this.pickPlace((this.place() + by + this.places().length) % this.places().length);
  }

  protected pickTopic(key: MessageKey) {
    const stones = this.stones();
    const inTopic = (stone: Stone) => stone.topic === key;
    const open = stones.findIndex((stone) => inTopic(stone) && !stone.card.stars);
    this.pickStone(open >= 0 ? open : stones.findIndex(inTopic));
  }

  protected glide() {
    const spot = this.target();
    if (!spot) return;
    const zoom = Math.max(0.8, this.view.at.zoom);
    this.view.fly({ ...spot, zoom }, this.calm() || !this.stage().ready() ? 0 : GLIDE);
  }

  /** A button got the keyboard focus: bring it into view. */
  protected show(index: number, event: FocusEvent) {
    if (!(event.target as HTMLElement).matches(':focus-visible')) return;
    const point = this.spotPoints()[index];
    if (point) this.view.fly({ x: point.x, z: point.z }, this.calm() ? 0 : GLIDE);
  }

  /** A tap on the ground beside the buttons still means the island or stone under it. */
  protected tapGround(at: { x: number; y: number }) {
    const ground = this.view.ground(at.x, at.y);
    if (!ground) return;
    const layout = this.layout();
    if (layout) {
      const stones = layout.stones.flat();
      const near = stones.findIndex(({ x, z }) => Math.hypot(x - ground.x, z - ground.z) < 1.35);
      if (near >= 0) this.pickStone(near);
      return;
    }
    // A landmark is tall: a tap on its roof lands on the water behind the island.
    const hit = (island: Island) =>
      reach(island, ground.x, ground.z) < 1.05 || reach(island, ground.x, ground.z + 1.4) < 0.8;
    const island = this.islands.findIndex(hit);
    if (island >= 0) this.pickPlace(island);
  }

  protected zoom(by: number) {
    const { zoom } = this.view.at;
    this.view.fly({ zoom: zoom * by }, this.calm() || !this.stage().ready() ? 0 : 0.3);
  }

  protected back() {
    const id = this.open()?.chapter.id;
    void this.router.navigate(['/games'], { fragment: id });
  }

  protected showList() {
    this.choice.show('list');
  }

  /** Keeps the address on what is picked, so coming back from a game lands here again. */
  private remember(url: string) {
    this.location.replaceState(url, '', this.location.getState());
  }

  private startingGame(): string {
    const next = this.progress.next()?.id;
    return (
      this.cards.games().find((game) => game.chapter.levels.some((level) => level.id === next))
        ?.chapter.id ?? ''
    );
  }

  private gamePlace(game: GameEntry): Place {
    const { chapter, topics } = game;
    const cards = topics.flatMap((topic) => topic.cards);
    const entry = entryLevel(chapter, this.progress.progress())?.id ?? chapter.levels[0]!.id;
    const card = cards.find(({ id }) => id === entry);
    return {
      id: chapter.id,
      title: this.i.t(chapter.title),
      help: this.i.t(chapter.description),
      game,
      link: card?.link ?? ['/adventure', entry],
      query: null,
      levels: cards.length,
      stars: cards.reduce((sum, { stars }) => sum + stars, 0),
      maxStars: cards.length * 3,
    };
  }
}

interface Point3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** The app's own places have no levels and no stars. */
const EXTRA = { query: null, levels: 0, stars: 0, maxStars: 0 } as const;

function stonesOf(game: GameEntry): readonly Stone[] {
  return game.topics.flatMap((topic) => topic.cards.map((card) => ({ card, topic: topic.key })));
}
