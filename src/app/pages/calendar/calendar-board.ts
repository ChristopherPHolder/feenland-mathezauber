import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { LocaleService } from '../../core/locale';
import { ThreeStage, type WorldLoader } from '../../shared/three/three-stage';
import { daysInMonth, type Month, seasonOf, weekdayOf } from './calendar-dates';
import type { CalendarFrame } from './calendar-frame';
import { type Box, layoutFor, middle } from './calendar-layout';
import { type CalendarMessageKey, calendarText } from './calendar-messages';
import { dateName, fullDate, pageName, seasonName, weekdayName } from './calendar-names';
import { placeName } from './calendar-question';
import { CalendarScene } from './calendar-scene';
import { type Answer, meaningOf, monthAnswer, type Task } from './calendar-tasks';

interface Place {
  readonly answer: Answer;
  readonly box: Box;
  readonly name: string;
  readonly tried: boolean;
  readonly open: boolean;
}

/** The game fetches it early, while the level card shows. */
export const loadCalendarWorld: WorldLoader<CalendarFrame> = () =>
  import('./calendar-world').then((m) => m.CalendarWorld);

/**
 * The wheel, the house or the page, in 3D or flat, and a real button over every place that can
 * be tapped. All of them take their boxes from `calendar-layout`.
 */
@Component({
  selector: 'app-calendar-board',
  imports: [CalendarScene, ThreeStage],
  template: `<app-three-stage #stage class="stage" behindPage [world]="loadWorld" [state]="frame()">
      <app-calendar-scene [frame]="frame()" [layout]="layout()" />
    </app-three-stage>
    @if (spoken(); as spoken) {
      <p class="sr-only">{{ spoken }}</p>
    }
    <div class="places" [attr.role]="places().length ? 'group' : null" [attr.aria-label]="label()">
      @for (place of places(); track place.answer) {
        <button
          type="button"
          class="place"
          [class.round]="frame().board === 'wheel'"
          [class.tried]="place.tried"
          [style.left.px]="place.box.x"
          [style.top.px]="place.box.y"
          [style.width.px]="place.box.w"
          [style.height.px]="place.box.h"
          [attr.tabindex]="$index === current() ? 0 : -1"
          [attr.aria-label]="place.name"
          [attr.aria-disabled]="busy() || place.tried || place.open || null"
          (focus)="current.set($index)"
          (keydown)="move($event, $index)"
          (click)="tap(place)"
        ></button>
      }
    </div>
    @for (hop of bubbles(); track hop.key) {
      <span
        class="hop"
        aria-hidden="true"
        [class.last]="$last"
        [style.left.px]="hop.x"
        [style.top.px]="hop.y"
        [style.--i]="hop.nr"
        >{{ hop.n }}</span
      >
    }
    @if (slipLabel(); as slip) {
      <span class="slip" aria-hidden="true" [style.left.px]="slip.x" [style.top.px]="slip.y">{{
        slip.text
      }}</span>
    }`,
  styleUrl: './calendar-board.css',
})
export class CalendarBoard {
  private readonly i = inject(LocaleService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly frame = input.required<CalendarFrame>();
  readonly task = input.required<Task>();
  /** Nothing can be tapped just now. */
  readonly busy = input(false);
  readonly pick = output<Answer>();

  protected readonly loadWorld = loadCalendarWorld;
  private readonly stage = viewChild.required<ThreeStage<CalendarFrame>>('stage');
  readonly in3d = computed(() => this.stage().ready());

  private readonly size = signal({ width: 0, height: 0 });
  protected readonly layout = computed(() => {
    const { board, page, timed } = this.frame();
    const { width, height } = this.size();
    return layoutFor(board, page, width, height, timed);
  });
  /** The one place the Tab key stops at; the arrow keys go from place to place. */
  protected readonly current = linkedSignal<number, number>({
    // With every new question it starts where the child starts to count.
    source: () => this.frame().task,
    computation: () =>
      untracked(() => {
        const { start, today } = this.frame();
        return Math.max(
          0,
          this.places().findIndex(({ answer }) => answer === (start ?? today)),
        );
      }),
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const element = this.host.nativeElement;
      const measure = () =>
        this.size.set({ width: element.clientWidth, height: element.clientHeight });
      measure();
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(measure);
      observer.observe(element);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  private t(key: CalendarMessageKey, values: Record<string, string | number> = {}) {
    return calendarText(this.i.locale(), key, values);
  }

  protected readonly label = computed(() => {
    const { board, page } = this.frame();
    if (!this.places().length) return null;
    if (board === 'wheel') return this.t('boardWheel');
    if (board === 'house') return this.t('boardHouse');
    return this.t('boardPage', { page: pageName(this.i.locale(), page!) });
  });

  /** What a child who cannot see the board needs of it: its first day, or its signs in order. */
  protected readonly spoken = computed(() => {
    const locale = this.i.locale();
    const { board, page, signs, asked } = this.frame();
    if (board === 'page') {
      const { year, month } = page!;
      const first = { ...page!, day: 1 };
      if (!signs.page)
        return this.t('pageLost', {
          season: seasonName(locale, seasonOf(month)),
          n: daysInMonth(year, month),
        });
      if (!signs.short[0]) return `${pageName(locale, first)}. ${this.t('headsLost')}`;
      return `${pageName(locale, first)}. ${fullDate(locale, first, weekdayOf(first))}.`;
    }
    if (board === 'house' && this.task().kind === 'sign')
      return signs.months
        .map((name, index) => {
          const n = index + 1;
          return (
            name || this.t(asked === monthAnswer(n as Month) ? 'windowAsked' : 'windowBlank', { n })
          );
        })
        .join(', ');
    return null;
  });

  protected readonly places = computed((): Place[] => {
    const { tap } = this.task();
    if (tap === 'cards') return [];
    const { cells, heads, doors } = this.layout();
    const { open, tried, signs, page } = this.frame();
    const locale = this.i.locale();
    const spots = new Map(doors.map((door) => [door.answer, door]));
    const boxes: (readonly [Answer, Box])[] =
      tap === 'heads'
        ? heads.map((box, index) => [`w${index + 1}` as Answer, box] as const)
        : [...cells];
    return boxes.map(([answer, box]) => {
      const meaning = meaningOf(answer);
      const found = open.includes(answer);
      let name = placeName(locale, answer);
      if (!found && meaning.is === 'month' && !signs.months[meaning.month - 1])
        name = this.t('windowBlank', { n: meaning.month });
      if (!found && meaning.is === 'date' && page?.blank.includes(answer))
        name = this.t('doorBlank', {
          weekday: weekdayName(locale, weekdayOf(meaning.date)),
          n: spots.get(answer)!.row + 1,
        });
      // Nothing on top says it, so nothing else does.
      if (!found && meaning.is === 'date' && !signs.short[0]) name = dateName(locale, meaning.date);
      const was = tried.includes(answer);
      const state = found ? this.t('opened') : was ? this.t('tried') : '';
      return { answer, box, name: state ? `${name} (${state})` : name, tried: was, open: found };
    });
  });

  /** The way to the answer, counted out on the doors. */
  protected readonly bubbles = computed(() => {
    const { hops, happy } = this.frame();
    if (!happy) return [];
    const { cells } = this.layout();
    return this.task().hops.flatMap(({ at, n }, nr) => {
      const box = cells.get(at);
      if (n === null || !box || !hops.includes(at)) return [];
      // In a corner, so the number, the sign and what is behind the door can still be seen.
      const [across, down] = this.frame().board === 'house' ? [0.14, 0.13] : [0.8, 0.86];
      // Two birthdays in one month stand side by side.
      const before = this.task()
        .hops.slice(0, nr)
        .filter((hop) => hop.at === at).length;
      return [
        { key: `${nr}`, nr, n, x: box.x + box.w * across + before * 34, y: box.y + box.h * down },
      ];
    });
  });

  protected readonly slipLabel = computed(() => {
    const { slip, signs } = this.frame();
    if (!slip) return null;
    const { cells, heads, width } = this.layout();
    const meaning = meaningOf(slip.at);
    // A window that has its sign says it already.
    if (meaning.is === 'month' && signs.months[meaning.month - 1]) return null;
    const box =
      cells.get(slip.at) ?? (meaning.is === 'weekday' ? heads[meaning.weekday - 1] : null);
    if (!box) return null;
    const x = Math.max(74, Math.min(width - 74, middle(box).x));
    return { x, y: box.y + box.h, text: placeName(this.i.locale(), slip.at) };
  });

  protected tap(place: Place) {
    if (this.busy() || place.tried || place.open) return;
    this.pick.emit(place.answer);
  }

  protected move(event: KeyboardEvent, index: number) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const count = this.places().length;
    const { board } = this.frame();
    const across =
      board === 'house' ? (this.layout().narrow ? 3 : 4) : board === 'page' && count > 7 ? 7 : 1;
    const by = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: across, ArrowUp: -across }[event.key];
    if (by === undefined && event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    let next = event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : index + by!;
    // The wheel is a ring; a wall of doors ends at its edges.
    if (board === 'wheel') next = (next + count) % count;
    if (next < 0 || next >= count) return;
    this.current.set(next);
    this.host.nativeElement.querySelectorAll<HTMLElement>('.place')[next]?.focus();
  }
}
