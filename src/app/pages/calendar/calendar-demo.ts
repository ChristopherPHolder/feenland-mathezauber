import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { FilmCaption, FilmControls } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { MotionPreference } from '../../core/motion';
import { demoFilm } from '../../shared/demo-film';
import { type CalendarDemoKey, calendarDemoText } from './calendar-demo-text';
import { CalendarFists } from './calendar-fists';
import { filmFrame, filmOf } from './calendar-films';
import { layoutFor, middle } from './calendar-layout';
import type { DemoKind } from './calendar-levels';
import { monthName } from './calendar-names';
import { CalendarPicture } from './calendar-picture';
import { cardText, question } from './calendar-question';
import { CalendarScene } from './calendar-scene';
import { meaningOf } from './calendar-tasks';

/** The film's scene is laid out for this size and then drawn as big as there is room. */
const SIZE = { width: 400, height: 300 } as const;

/**
 * A short film of the game on the flat scene: a visitor asks, a finger counts its way over
 * made-up days and taps, and the door opens. It plays once by itself, rests on the last picture
 * and holds while it is scrolled away. Under calm motion it does not play: the button shows the
 * next still.
 */
@Component({
  selector: 'app-calendar-demo',
  imports: [CalendarFists, CalendarPicture, CalendarScene, FilmCaption, FilmControls],
  template: `
    <div class="film" aria-hidden="true">
      <div class="ask">
        <app-calendar-picture [picture]="{ is: 'visitor', who: film().task.visitor }" />
        <span>{{ asked() }}</span>
      </div>
      <div class="stage">
        <app-calendar-scene [frame]="frame()" [layout]="layout()" />
        @if (shot().knuckle; as month) {
          <div class="fists">
            <b>{{ monthNamed(month) }}</b>
            <app-calendar-fists [at]="month" />
          </div>
        }
        @for (hop of counts(); track $index) {
          <span class="hop" [style.left.%]="hop.x" [style.top.%]="hop.y">{{ hop.n }}</span>
        }
        @if (finger(); as at) {
          <svg
            class="finger"
            viewBox="0 0 28 37"
            [class.tap]="shot().tap"
            [style.left.%]="at.x"
            [style.top.%]="at.y"
          >
            <path [attr.d]="hand" />
          </svg>
        }
      </div>
      @if (cards().length) {
        <div class="cards">
          @for (card of cards(); track card.text) {
            <span
              class="card"
              [class.chosen]="card.finger && shot().tap"
              [class.right]="card.right"
            >
              {{ card.text }}
              @if (card.finger) {
                <svg class="finger" viewBox="0 0 28 37" [class.tap]="shot().tap">
                  <path [attr.d]="hand" />
                </svg>
              }
            </span>
          }
        </div>
      }
    </div>
    <div class="film-foot">
      <ui-film-caption
        class="film-caption"
        aria-hidden="true"
        [text]="t(shot().caption)"
        [all]="captions()"
      />
      <ui-film-controls
        [count]="captions().length"
        [current]="chapter()"
        [playing]="playing()"
        [playLabel]="t(calm() ? 'demoNext' : 'demoReplay')"
        [pauseLabel]="t('demoPause')"
        (toggle)="toggle()"
      />
    </div>
    <p class="sr-only">{{ t(cards().length ? 'summaryCards' : 'summaryDoors') }}</p>
  `,
  styleUrl: './calendar-demo.css',
})
export class CalendarDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<DemoKind>();

  protected readonly hand =
    'M10 18V4a3.5 3.5 0 0 1 7 0v10l7 1.6a4 4 0 0 1 2.8 4.5L25.4 30a7 7 0 0 1-7 5.8H12a7 7 0 0 1-5.6-3L1 26a3 3 0 0 1 4.6-3.9L10 26z';
  protected readonly film = computed(() => filmOf(this.kind()));
  private readonly shots = computed(() => this.film().shots);
  protected readonly asked = computed(() => question(this.i.locale(), this.film().task));
  protected readonly captions = computed(() =>
    [...new Set(this.shots().map((shot) => shot.caption))].map((key) => this.t(key)),
  );
  /** One dot per caption, not per picture, counted from 1. */
  protected readonly chapter = computed(
    () => this.captions().indexOf(this.t(this.shot().caption)) + 1,
  );

  private readonly reduced = signal(false);
  protected readonly calm = computed(() => this.motion.calm() || this.reduced());
  private readonly player = demoFilm(() => this.shots().map((shot) => shot.ms), {
    autoplay: false,
  });
  private readonly still = signal(0);
  protected readonly playing = computed(() => !this.calm() && this.player.playing());
  protected readonly shot = computed(() => {
    const at = this.calm() ? this.still() : this.player.step();
    return this.shots()[Math.min(at, this.shots().length - 1)]!;
  });
  protected readonly frame = computed(() => filmFrame(this.i.locale(), this.film(), this.shot()));
  protected readonly layout = computed(() => {
    const { board, page } = this.frame();
    return layoutFor(board, page, SIZE.width, SIZE.height);
  });
  private share(point: { x: number; y: number }) {
    return { x: (point.x / SIZE.width) * 100, y: (point.y / SIZE.height) * 100 };
  }
  /** Where the finger is, in shares of the scene; null over a card. */
  protected readonly finger = computed(() => {
    const { finger } = this.shot();
    if (!finger) return null;
    const { cells, heads } = this.layout();
    const meaning = meaningOf(finger);
    const box = cells.get(finger) ?? (meaning.is === 'weekday' ? heads[meaning.weekday - 1] : null);
    return box ? this.share(middle(box)) : null;
  });
  protected readonly counts = computed(() => {
    const { cells } = this.layout();
    return this.film()
      .task.hops.slice(0, this.shot().counted)
      .flatMap(({ at, n }) => {
        const box = cells.get(at);
        return box && n !== null
          ? [{ n, ...this.share({ x: box.x + box.w * 0.82, y: box.y + box.h * 0.2 }) }]
          : [];
      });
  });
  protected readonly cards = computed(() => {
    const { cards, kind, right } = this.film().task;
    const { finger, found, picked } = this.shot();
    return cards.map((card) => ({
      text: cardText(this.i.locale(), kind, card),
      finger: finger === card,
      right: picked.includes(card) || (found && right.includes(card)),
    }));
  });
  constructor() {
    const destroyRef = inject(DestroyRef);
    let seen: DemoKind | null = null;
    effect(() => {
      const kind = this.kind();
      if (seen !== null && seen !== kind) {
        this.still.set(0);
        untracked(() => {
          if (!this.calm()) this.player.replayFrom(0);
        });
      }
      seen = kind;
    });
    // Calm motion switched on while the film runs: it stops where it is, as a still.
    effect(() => {
      if (!this.calm()) return;
      untracked(() => {
        this.still.set(this.player.step());
        if (this.player.playing()) this.player.toggle();
      });
    });
    afterNextRender(() => {
      const element = this.host.nativeElement;
      const view = element.ownerDocument.defaultView;
      const query = view?.matchMedia?.('(prefers-reduced-motion: reduce)');
      const onMotion = () => this.reduced.set(!!query?.matches);
      onMotion();
      query?.addEventListener?.('change', onMotion);
      // Scrolled out of view the film holds, and plays on when it is back.
      let held = false;
      const views =
        typeof IntersectionObserver === 'undefined'
          ? undefined
          : new IntersectionObserver(([entry]) => {
              const visible = entry?.isIntersecting ?? true;
              if (!visible && this.player.playing()) {
                held = true;
                this.player.toggle();
              } else if (visible && held) {
                held = false;
                if (!this.calm()) this.player.play();
              }
            });
      views?.observe(element);
      if (!this.calm()) this.player.play();
      destroyRef.onDestroy(() => {
        query?.removeEventListener?.('change', onMotion);
        views?.disconnect();
      });
    });
  }

  protected monthNamed(month: Parameters<typeof monthName>[1]) {
    return monthName(this.i.locale(), month);
  }
  protected t(key: CalendarDemoKey) {
    return calendarDemoText(this.i.locale(), key);
  }
  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((shot) => (shot + 1) % this.shots().length);
    else this.player.toggle();
  }
}
