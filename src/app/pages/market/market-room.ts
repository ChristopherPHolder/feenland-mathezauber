import { NgOptimizedImage } from '@angular/common';
import {
  Component,
  computed,
  ElementRef,
  inject,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { Icon } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { Hero } from '../../core/players/hero';
import { GameHeader } from '../../shared/game-header';
import { ThreeStage, WorldLoader } from '../../shared/three/three-stage';
import { marketLevels, type GoodId } from './market-levels';
import { capitalise, marketText } from './market-messages';
import { ItemKey, itemGood, spotOf } from './market-room-arrange';
import { RoomFrame } from './market-room-frame';
import { MarketRoomFlat } from './market-room-flat';
import { projectRoom, ROOM_SPOTS, RoomSpot, RoomSpotId } from './market-room-layout';
import { RoomMessageKey, roomText, SURFACE_KEYS } from './market-room-messages';
import { MarketSounds } from './market-sounds';
import { RoomStore } from './market-room-store';

const loadWorld: WorldLoader<RoomFrame> = () =>
  import('./market-room-world').then((m) => m.MarketRoomWorld);

/** How far a press may wander before it counts as a drag, in CSS pixels. */
const DRAG_START = 8;
/** The levels the market has: a new one is a way back too. */
const isLevel = (id: string) => marketLevels.some((level) => level.id === id);

/** A spot button's place on the stage, its name parts and what stands on it. */
interface SpotView {
  readonly spot: RoomSpot;
  readonly left: number;
  readonly top: number;
  readonly place: RoomMessageKey;
  readonly side: RoomMessageKey;
}

/** The side of each spot among the spots on the same board, from left to right. */
function spotViews(): SpotView[] {
  const row = (spot: RoomSpot) => (spot.surface === 'shelf' ? `shelf${spot.at[1]}` : spot.surface);
  return ROOM_SPOTS.map((spot) => {
    const mates = ROOM_SPOTS.filter((other) => row(other) === row(spot)).sort(
      (a, b) => a.at[0] - b.at[0],
    );
    const index = mates.indexOf(spot);
    const side: RoomMessageKey =
      index === 0 ? 'roomLeft' : index === mates.length - 1 ? 'roomRight' : 'roomMiddle';
    const top = Math.max(...ROOM_SPOTS.filter((s) => s.surface === 'shelf').map((s) => s.at[1]));
    const place: RoomMessageKey =
      spot.surface === 'shelf'
        ? spot.at[1] === top
          ? 'roomShelfTop'
          : 'roomShelfLow'
        : SURFACE_KEYS[spot.surface];
    const { x, y } = projectRoom(spot.at);
    return { spot, left: x * 100, top: y * 100, place, side };
  });
}

/** What the child is holding, and where it came from. */
interface Held {
  readonly item: ItemKey;
  /** The spot it was lifted from; undefined while it comes from the toy box. */
  readonly from?: RoomSpotId;
}

interface Press {
  readonly pointerId: number;
  readonly item: ItemKey;
  readonly from?: RoomSpotId;
  readonly x: number;
  readonly y: number;
  dragging: boolean;
}

/**
 * The hero's treehouse room: every treat they bought at the market waits in a toy box, and the child
 * puts them on the window sill, the shelves, the bed, the table or the rug. Tap a treat and then
 * a glowing spot, drag it there, or do the same with the keyboard; a placed treat moves or goes
 * back the same way. The 3D room only draws; every spot is a button over it.
 */
@Component({
  selector: 'app-market-room',
  templateUrl: './market-room.html',
  styleUrls: ['./market-room.css'],
  imports: [GameHeader, ThreeStage, MarketRoomFlat, NgOptimizedImage, RouterLink, Icon],
  providers: [MarketSounds],
  host: { '(document:keydown.escape)': 'drop()' },
})
export class MarketRoom {
  protected readonly room = inject(RoomStore);
  protected readonly sounds = inject(MarketSounds);
  private readonly i = inject(LocaleService);
  private readonly hero = inject(Hero).words;
  private readonly heroLook = inject(Hero).avatar;
  private readonly route = inject(ActivatedRoute);
  protected readonly loadWorld = loadWorld;
  protected readonly spots = spotViews();
  private readonly stage = viewChild.required(ThreeStage);
  private readonly spotButtons = viewChildren<ElementRef<HTMLButtonElement>>('spotButton');
  /** The 3D room is drawing the treats; until then the buttons show their pictures. */
  protected readonly is3d = computed(() => this.stage().ready());

  /** The market level the child came from, for the way back. */
  protected readonly from = toSignal(
    this.route.queryParamMap.pipe(
      map((params) => {
        const level = params.get('from') ?? '';
        return isLevel(level) ? level : 'market-1';
      }),
    ),
    { initialValue: 'market-1' },
  );

  protected readonly held = signal<Held | null>(null);
  /** The spot a dragged treat hovers over. */
  protected readonly hover = signal<RoomSpotId | null>(null);
  /** The dragged treat's picture, following the finger. */
  protected readonly ghost = signal<{ good: GoodId; x: number; y: number } | null>(null);
  protected readonly announcement = signal('');
  private readonly cheers = signal({ count: 0, spot: null as RoomSpotId | null });
  private press: Press | null = null;
  /** A drag just ended on this element: the click that follows it is not a tap. */
  private swallowClick = false;

  protected readonly heldGood = computed(() => {
    const held = this.held();
    return held ? itemGood(held.item) : null;
  });
  protected readonly toyCount = computed(() =>
    this.room.toyBox().reduce((sum, row) => sum + row.items.length, 0),
  );
  protected readonly freshGoods = computed(() => new Set(this.room.fresh().map(itemGood)));

  protected readonly frame = computed<RoomFrame>(() => {
    const placed = this.room.placed();
    const held = this.held();
    return {
      items: Object.entries(placed).map(([spot, key]) => ({ key, good: itemGood(key), spot })),
      lifted: held?.from ? held.item : null,
      holding: !!held,
      cheers: this.cheers().count,
      cheerSpot: this.cheers().spot,
      hero: this.heroLook(),
    };
  });

  protected readonly hint = computed<RoomMessageKey>(() => {
    const held = this.held();
    if (held?.from) return 'roomHintMove';
    if (held) return 'roomHintHolding';
    return this.room.owned().length ? 'roomHint' : 'roomEmpty';
  });

  protected t(key: RoomMessageKey, values: Record<string, string | number> = {}) {
    return roomText(this.i.locale(), this.hero(), key, values);
  }

  protected goodName(good: GoodId) {
    return marketText(
      this.i.locale(),
      this.hero(),
      `name${capitalise(good) as Capitalize<GoodId>}`,
    );
  }

  protected placeName(view: SpotView) {
    return `${this.t(view.place)}, ${this.t(view.side)}`;
  }

  protected itemAt(spot: RoomSpotId): ItemKey | undefined {
    return this.room.placed()[spot];
  }

  protected spotLabel(view: SpotView) {
    const item = this.itemAt(view.spot.id);
    const place = this.placeName(view);
    return item
      ? this.t('roomSpotHas', { place, good: this.goodName(itemGood(item)) })
      : this.t('roomSpotFree', { place });
  }

  protected toyLabel(good: GoodId, count: number) {
    return [
      this.goodName(good),
      count > 1 ? this.t('roomCopies', { n: count }) : '',
      this.freshGoods().has(good) ? this.t('roomNew') : '',
    ]
      .filter(Boolean)
      .join(', ');
  }

  /** Taps a treat in the toy box: picks up one copy, or puts it down again. */
  protected tapToy(good: GoodId, event: MouseEvent) {
    if (this.takeSwallowed()) return;
    const held = this.held();
    if (held && !held.from && itemGood(held.item) === good) {
      this.drop();
      return;
    }
    const item = this.fromBox(good);
    if (!item) return;
    this.held.set({ item });
    this.sounds.play('coin');
    this.say(this.t('roomPicked', { good: this.goodName(good) }));
    // From the keyboard, go straight to the first free spot.
    if (event.detail === 0) this.focusFreeSpot();
  }

  /** Taps a spot: puts the held treat there, or picks up the treat standing on it. */
  protected tapSpot(view: SpotView) {
    if (this.takeSwallowed()) return;
    const held = this.held();
    const occupant = this.itemAt(view.spot.id);
    if (held) {
      if (held.item === occupant) this.drop();
      else this.place(held.item, view);
      return;
    }
    if (!occupant) return;
    this.held.set({ item: occupant, from: view.spot.id });
    this.sounds.play('coin');
    this.say(this.t('roomLifted', { good: this.goodName(itemGood(occupant)) }));
  }

  /** Puts the lifted treat back in the toy box. */
  protected putBack(item = this.held()?.item) {
    if (!item || !spotOf(this.room.placed(), item)) {
      this.drop();
      return;
    }
    this.room.putBack(item);
    this.held.set(null);
    this.sounds.play('putBack');
    this.say(this.t('roomBack', { good: this.goodName(itemGood(item)) }));
  }

  /** Puts down whatever is held where it was. */
  protected drop() {
    const held = this.held();
    if (!held) return;
    this.held.set(null);
    this.say(this.t('roomDropped', { good: this.goodName(itemGood(held.item)) }));
  }

  // -------------------------------------------------------------------------------------------
  // Dragging

  protected pressToy(event: PointerEvent, good: GoodId) {
    const item = this.fromBox(good);
    if (item) this.startPress(event, item);
  }

  protected pressSpot(event: PointerEvent, spot: RoomSpotId) {
    const item = this.itemAt(spot);
    if (item) this.startPress(event, item, spot);
  }

  protected movePress(event: PointerEvent) {
    const press = this.press;
    if (!press || press.pointerId !== event.pointerId) return;
    if (!press.dragging) {
      if (Math.hypot(event.clientX - press.x, event.clientY - press.y) < DRAG_START) return;
      press.dragging = true;
      this.held.set({ item: press.item, from: press.from });
    }
    this.ghost.set({ good: itemGood(press.item), x: event.clientX, y: event.clientY });
    this.hover.set(this.target(event)?.spot ?? null);
  }

  protected endPress(event: PointerEvent) {
    const press = this.press;
    if (!press || press.pointerId !== event.pointerId) return;
    this.press = null;
    if (!press.dragging) return;
    this.swallowClick = true;
    const target = this.target(event);
    this.ghost.set(null);
    this.hover.set(null);
    if (target?.spot) {
      const view = this.spots.find((entry) => entry.spot.id === target.spot);
      if (view && this.itemAt(view.spot.id) !== press.item) this.place(press.item, view);
      else this.held.set(null);
    } else if (target?.toyBox && press.from) {
      this.putBack(press.item);
    } else {
      this.drop();
    }
    // A drag that ends off its button never gets a click: stop swallowing on the next frame.
    requestAnimationFrame(() => (this.swallowClick = false));
  }

  protected cancelPress() {
    if (!this.press) return;
    const dragging = this.press.dragging;
    this.press = null;
    this.ghost.set(null);
    this.hover.set(null);
    if (dragging) this.held.set(null);
  }

  private startPress(event: PointerEvent, item: ItemKey, from?: RoomSpotId) {
    if (event.button !== 0 || !event.isPrimary) return;
    this.press = {
      pointerId: event.pointerId,
      item,
      from,
      x: event.clientX,
      y: event.clientY,
      dragging: false,
    };
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
  }

  /** What lies under the pointer: a spot, the toy box, or nothing. */
  private target(event: PointerEvent): { spot?: RoomSpotId; toyBox?: boolean } | null {
    const element = (event.currentTarget as HTMLElement).ownerDocument.elementFromPoint(
      event.clientX,
      event.clientY,
    );
    const spot = element?.closest<HTMLElement>('[data-spot]')?.dataset['spot'];
    if (spot) return { spot };
    if (element?.closest('[data-toy-box]')) return { toyBox: true };
    return null;
  }

  // -------------------------------------------------------------------------------------------

  private place(item: ItemKey, view: SpotView) {
    const occupant = this.itemAt(view.spot.id);
    const from = spotOf(this.room.placed(), item);
    this.room.place(item, view.spot.id);
    this.held.set(null);
    this.cheers.update((cheer) => ({ count: cheer.count + 1, spot: view.spot.id }));
    this.sounds.play('chime');
    const good = this.goodName(itemGood(item));
    this.say(
      occupant && from
        ? this.t('roomSwapped', { good, other: this.goodName(itemGood(occupant)) })
        : this.t('roomPlaced', { good, place: this.placeName(view) }),
    );
  }

  /** The copy of a treat the child takes out of the toy box: a new one first. */
  private fromBox(good: GoodId): ItemKey | undefined {
    const row = this.room.toyBox().find((entry) => entry.good === good);
    const fresh = this.room.fresh();
    return row?.items.find((key) => fresh.includes(key)) ?? row?.items.at(-1);
  }

  private focusFreeSpot() {
    const free = this.spots.findIndex((view) => !this.itemAt(view.spot.id));
    this.spotButtons()[Math.max(0, free)]?.nativeElement.focus();
  }

  private takeSwallowed() {
    const swallowed = this.swallowClick;
    this.swallowClick = false;
    return swallowed;
  }

  private say(text: string) {
    // The same words twice in a row are still read out.
    this.announcement.set(this.announcement() === text ? text + ' ' : text);
  }
}
