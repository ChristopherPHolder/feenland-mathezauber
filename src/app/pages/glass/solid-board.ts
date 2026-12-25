import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { trackInset } from './glass-frame';
import { LocaleService } from '../../core/locale';
import { PartIcon, SolidIcon } from './solid-icon';
import { SolidMotion } from './solid-motion';
import { lightPlace, type Size, solidPicture } from './solid-picture';
import { askedPart, type SolidGuide, type SolidWork, thingNow } from './solid-play';
import { type PartKind, type SolidId } from './solid-shapes';
import { type Crate, CRATES, type SolidTask } from './solid-tasks';
import {
  DEG,
  edgeGrips,
  nearestRest,
  partSpots,
  partUnder,
  pathOf,
  printPath,
  shelfLayout,
  sortLayout,
  type Turn,
} from './solid-view';
import { solidWords } from './solid-words';

/** Pixels a finger may wobble and still tap instead of drag. */
const TAP_SLOP = 9;
/** Half a tap target: buttons never stick out of the stage. */
const REACH = 22;

/**
 * The buttons over the solids: a corner, an edge or a face to tap, crates to sort into, the
 * shelf to choose from, and the turn buttons. It draws no solid itself. The flat scene and the
 * 3D world underneath show the same picture (`SolidMotion`), so each button lies on its part.
 */
@Component({
  selector: 'app-solid-board',
  imports: [PartIcon, SolidIcon],
  templateUrl: './solid-board.html',
  styleUrl: './solid-board.css',
  host: {
    '[attr.data-guide]': 'guide()',
    '[attr.data-kind]': 'task().kind',
    '(document:pointermove)': 'dragMove($event)',
    '(document:pointerup)': 'dragEnd($event)',
    '(document:pointercancel)': 'dragStop()',
  },
})
export class SolidBoard {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(SolidMotion);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly task = input.required<SolidTask>();
  readonly work = input.required<SolidWork>();
  /** Which order this is, so the stage starts each one fresh. */
  readonly order = input.required<number>();
  /** The order is finished: the solid glows and nothing can be tapped. */
  readonly done = input(false);
  readonly guide = input<SolidGuide>(null);
  /** The time track lies over the top of the stage. */
  readonly timed = input(false);

  readonly part = output<{ kind: PartKind; index: number }>();
  readonly turned = output<{ quarter: number; below: boolean }>();
  readonly crate = output<Crate>();
  readonly solid = output<SolidId>();

  private readonly box = signal({ width: 0, height: 0 });
  private readonly size = computed<Size>(() => {
    const box = this.box();
    return { ...box, top: this.timed() ? trackInset(box.height) : 0 };
  });
  protected readonly words = computed(() => solidWords(this.i.locale()));
  protected readonly live = this.motion.live;
  private readonly target = computed(() =>
    solidPicture(this.task(), this.work(), this.size(), this.done()),
  );
  private shownOrder = -1;

  constructor() {
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(([entry]) => {
        const { width, height } = entry!.contentRect;
        this.box.set({ width, height });
      });
      observer.observe(this.host);
      inject(DestroyRef).onDestroy(() => observer.disconnect());
    }
    effect(() => {
      const target = this.target();
      const order = this.order();
      untracked(() => {
        this.motion.aim(target, order !== this.shownOrder);
        this.shownOrder = order;
      });
    });
    inject(DestroyRef).onDestroy(() => this.motion.aim(null));
  }

  protected t(key: string, values: Record<string, string | number> = {}) {
    return this.words().text(key, values);
  }

  // ---- Corners, edges and faces -----------------------------------------------------------------

  protected readonly light = computed(() => {
    const task = this.task();
    return task.kind === 'light' ? task : null;
  });
  protected readonly asked = computed(() => {
    const task = this.light();
    return task ? askedPart(task, this.work()) : 'corner';
  });
  private readonly grips = computed(() => {
    const task = this.light();
    if (!task) return [];
    const { lens, at } = lightPlace(task, this.work(), this.size());
    return edgeGrips(lens, at, task.solid);
  });
  /** The parts in view once the solid has come to rest; where they are follows the picture. */
  private readonly inView = computed(() => {
    const task = this.light();
    if (!task) return [];
    const { lens, at } = lightPlace(task, this.work(), this.size());
    return partSpots(lens, at, task.solid, this.asked())
      .filter((spot) => spot.inView)
      .map((spot) => spot.index);
  });
  protected readonly spots = computed(() => {
    const task = this.light();
    const picture = this.live();
    const thing = picture?.things[0];
    if (!task || !picture || !thing) return [];
    const all = partSpots(picture.lens, thing.at, task.solid, this.asked(), this.grips());
    const lit = this.work().lit;
    const within = (value: number, end: number) => Math.max(REACH, Math.min(end - REACH, value));
    return this.inView().map((index, n) => {
      const { x, y } = all[index]!.at;
      return {
        index,
        n: n + 1,
        x: within(x, picture.width),
        y: within(y, picture.height),
        count: lit.indexOf(index) + 1,
      };
    });
  });
  protected readonly resting = computed(() => {
    const at = this.live()?.things[0]?.at;
    const want = this.target().things[0]?.at;
    return (
      !!at &&
      !!want &&
      Math.abs(at.yaw - want.yaw) < 6 * DEG &&
      Math.abs(at.pitch - want.pitch) < 6 * DEG
    );
  });
  /** The part a finger landed on that was not asked for: its outline blinks. */
  protected readonly probe = computed(() => {
    const task = this.light();
    const probe = this.work().probe;
    const picture = this.live();
    const thing = picture?.things[0];
    if (!task || !probe || !picture || !thing) return null;
    const spot = partSpots(picture.lens, thing.at, task.solid, probe.kind)[probe.index]!;
    return {
      n: probe.n,
      kind: probe.kind,
      at: spot.at,
      d: pathOf(spot.shape, probe.kind === 'face'),
    };
  });
  /** Rings show where the parts are while a kind of part is new. */
  protected readonly marked = computed(() => !!this.light()?.marks && !this.done());

  protected partLabel(spot: { n: number; count: number }) {
    const label = this.t(`${spot.count ? 'partLit' : 'partDark'}_${this.asked()}`, { n: spot.n });
    // The number on a glowing part is said too: it is what a sighted child counts by.
    return spot.count ? `${label}, ${spot.count}` : label;
  }

  /** A tap anywhere on the solid: on a part's button, or near enough to a part. */
  protected tap(event: MouseEvent) {
    const task = this.light();
    // Letting go of a drag also clicks. Enter and Space click too, but with no pointer (detail 0).
    if (!task || this.done() || (this.dragged && event.detail > 0)) return;
    const button = (event.target as Element).closest<HTMLElement>('[data-part]');
    if (button)
      return this.part.emit({ kind: this.asked(), index: Number(button.dataset['part']) });
    const picture = this.live();
    const thing = picture?.things[0];
    if (!picture || !thing) return;
    const box = (event.currentTarget as Element).getBoundingClientRect();
    const finger = { x: event.clientX - box.left, y: event.clientY - box.top };
    const found = partUnder(picture.lens, thing.at, task.solid, this.asked(), finger);
    if (found) this.part.emit(found);
  }

  // Dragging turns the solid freely; let go, and it settles where every part has room.

  protected readonly dragging = signal(false);
  private dragged = false;
  private grab: { pointer: number; x: number; y: number; turn: Turn } | null = null;

  protected dragStart(event: PointerEvent) {
    this.dragged = false;
    const turn = this.motion.turn();
    if (event.button > 0 || !this.light() || this.done() || !turn) return;
    this.grab = { pointer: event.pointerId, x: event.clientX, y: event.clientY, turn };
  }

  protected dragMove(event: PointerEvent) {
    const { grab } = this;
    if (!grab || event.pointerId !== grab.pointer) return;
    const [dx, dy] = [event.clientX - grab.x, event.clientY - grab.y];
    if (!this.dragged && Math.hypot(dx, dy) < TAP_SLOP) return;
    this.dragged = true;
    this.dragging.set(true);
    this.motion.hold(this.pulled(grab.turn, dx, dy));
  }

  protected dragEnd(event: PointerEvent) {
    const { grab } = this;
    if (!grab || event.pointerId !== grab.pointer) return;
    const [dx, dy] = [event.clientX - grab.x, event.clientY - grab.y];
    const moved = this.dragged;
    this.dragStop();
    if (!moved) return;
    const { quarter, below } = this.work();
    const next = nearestRest(this.pulled(grab.turn, dx, dy));
    // A short flick is meant as a turn too.
    const flick = Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy) && next.quarter === quarter;
    const tilt = Math.abs(dy) > 36 && Math.abs(dy) > Math.abs(dx);
    this.turned.emit({
      quarter: flick ? quarter + Math.sign(dx) : next.quarter,
      below: tilt ? dy < 0 : below,
    });
  }

  protected dragStop() {
    if (!this.grab) return;
    this.grab = null;
    this.dragging.set(false);
    this.motion.hold(null);
  }

  /** Half the stage's width is half a turn; up and down tip it. */
  private pulled(turn: Turn, dx: number, dy: number): Turn {
    const unit = Math.PI / Math.max(240, this.size().width * 0.8);
    const pitch = Math.max(-60 * DEG, Math.min(60 * DEG, turn.pitch + dy * unit));
    return { yaw: turn.yaw + dx * unit, pitch };
  }

  protected spin(step: number) {
    const { quarter, below } = this.work();
    this.turned.emit({ quarter: quarter + step, below });
  }
  protected tip() {
    const { quarter, below } = this.work();
    this.turned.emit({ quarter, below: !below });
  }

  /** Arrow keys turn the solid from any of its buttons. */
  protected key(event: KeyboardEvent) {
    if (!this.light() || this.done()) return;
    const { quarter, below } = this.work();
    const turns: Record<string, { quarter: number; below: boolean }> = {
      ArrowLeft: { quarter: quarter - 1, below },
      ArrowRight: { quarter: quarter + 1, below },
      ArrowUp: { quarter, below: true },
      ArrowDown: { quarter, below: false },
    };
    const turn = turns[event.key];
    if (!turn) return;
    event.preventDefault();
    if (turn.quarter === quarter && turn.below === below) return;
    this.turned.emit(turn);
    // The part in focus may have turned out of view: the keys stay with the parts.
    afterNextRender(
      () => {
        if (!this.host.contains(document.activeElement))
          this.host.querySelector<HTMLElement>('.part')?.focus();
      },
      { injector: this.injector },
    );
  }

  // ---- Crates -----------------------------------------------------------------------------------

  protected readonly crates = computed(() => {
    const task = this.task();
    if (task.kind !== 'sort') return null;
    const { placed } = this.work();
    const { width, height } = this.size();
    return {
      height: sortLayout(width, height, 'cube').crates,
      left: task.things.map((_, index) => index < this.work().step),
      list: CRATES[task.rule].map((crate) => ({
        crate,
        name: this.words().crate(task.rule, crate),
        sign: SIGNS[crate],
        things: task.things.filter((_, index) => placed[index] === crate),
      })),
    };
  });
  protected readonly thingName = computed(() => {
    const task = this.task();
    const thing = task.kind === 'sort' ? thingNow(task, this.work()) : null;
    return thing ? this.words().thing(thing) : '';
  });

  protected sort(crate: Crate) {
    this.crate.emit(crate);
  }

  // ---- The shelf --------------------------------------------------------------------------------

  protected readonly shelf = computed(() => {
    const task = this.task();
    if (task.kind !== 'print' && task.kind !== 'riddle') return null;
    const { width, height, top } = this.size();
    const { cells } = shelfLayout(width, height, task.solids, top);
    const { found, tried } = this.work();
    const words = this.words();
    return {
      // The shelf's name says what a sighted child sees next to it: the print, or the clues.
      label:
        task.kind === 'print'
          ? this.t(`print_${task.print.shape}`)
          : task.clues.map((clue) => words.clue(clue)).join(' '),
      cells: task.solids.map((id, index) => {
        const name = words.exact(id);
        const state = found.includes(id) ? 'fits' : tried.includes(id) ? 'tried' : 'new';
        const label =
          state === 'fits'
            ? this.t('solidFits', { name })
            : state === 'tried'
              ? this.t('solidTried', { name })
              : name;
        return { id, name: words.thing(id), label, state, ...cells[index]! };
      }),
    };
  });
  protected readonly paper = computed(() => {
    const paper = this.live()?.paper;
    if (!paper) return null;
    const side = paper.room * 0.94;
    return {
      x: paper.x - side / 2,
      y: paper.y - side / 2,
      side,
      d: printPath(paper.print, paper, paper.size),
    };
  });
  protected readonly match = computed(() => {
    const match = this.live()?.match;
    return match ? { fits: match.fits, d: printPath(match.print, match, match.size) } : null;
  });
  protected readonly cloth = computed(() => {
    const cloth = this.live()?.cloth;
    if (!cloth || cloth.off > 0.97) return null;
    const { off, room } = cloth;
    const scale = room / 100;
    return {
      transform: `translate(${cloth.x + off * room * 0.7} ${cloth.y - off * room * 1.1}) scale(${scale}) rotate(${off * 40})`,
      opacity: 1 - off,
    };
  });
}

/** The pictures on the crates, for children who do not read yet. */
const SIGNS: Readonly<Record<Crate, 'square' | 'cube' | 'rolls' | 'stays'>> = {
  flat: 'square',
  solid: 'cube',
  rolls: 'rolls',
  stays: 'stays',
};
