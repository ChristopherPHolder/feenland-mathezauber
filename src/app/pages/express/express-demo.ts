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
import { isTag, type Item, itemGroups, tagRank } from './express-board';
import { ExpressCluePicture } from './express-clue-picture';
import { type ExpressDemoKey, expressDemoText } from './express-demo-text';
import { ExpressFaceIcon } from './express-face';
import { filmFrame, filmOf } from './express-films';
import { type Box, carBox, fieldBox, plateBox, viewFor, waitBox } from './express-layout';
import type { DemoKind } from './express-levels';
import { ExpressMap } from './express-map';

const SUMMARIES: Readonly<Partial<Record<DemoKind, ExpressDemoKey>>> = {
  compare: 'summaryTags',
  double: 'summaryTags',
  chase: 'summaryYou',
  spare: 'summarySpare',
  fib: 'summaryFib',
};

/** The size the film's train is laid out for; it scales with its box. */
const FILM = { width: 420, height: 252 } as const;
const FREIGHT = { width: 420, height: 292 } as const;

/**
 * A short film of the game: a made-up riddle of the same kind is solved one clue at a time, and a
 * finger shows where to tap. It plays once by itself, rests on the last picture and holds while it
 * is scrolled away. Under calm motion it does not play: the button shows the next still.
 */
@Component({
  selector: 'app-express-demo',
  imports: [ExpressCluePicture, ExpressFaceIcon, ExpressMap, FilmCaption, FilmControls],
  template: `
    <div class="film" aria-hidden="true">
      <div class="stage" [style.aspect-ratio]="size().width + ' / ' + size().height">
        <app-express-map [frame]="frame()" [width]="size().width" [height]="size().height" />
        @for (plate of plates(); track plate.key) {
          <span class="plate" [style]="at(plate.box)">{{ plate.text }}</span>
        }
        @for (tag of tags(); track tag.item) {
          <span class="tag" [class.is-picked]="tag.picked" [style]="at(tag.box)">{{
            tag.text
          }}</span>
        }
        @for (note of notes(); track note.key) {
          <span class="note" [style]="at(note.box)"
            ><app-express-face [who]="$any(note.who)"
          /></span>
        }
        @for (field of fields(); track field.at) {
          <span
            class="field"
            [class.is-middle]="field.at === 8"
            [class.is-active]="field.active"
            [style]="at(field.box)"
            >{{ field.text }}</span
          >
        }
        @if (tap(); as spot) {
          <svg class="finger" viewBox="0 0 28 37" [style.left.%]="spot.x" [style.top.%]="spot.y">
            <path [attr.d]="hand" />
          </svg>
        }
      </div>
      <div class="desk">
        @if (clue(); as clue) {
          <span class="clue" [class.is-struck]="shot().struck">
            <app-express-face class="speaker" [who]="$any(clue.who)" />
            <app-express-clue-picture
              class="picture"
              [clue]="clue"
              [theme]="film().riddle!.theme"
              [size]="film().riddle!.setting.size"
            />
            @if (shot().finger?.on === 'clue') {
              <svg class="finger" viewBox="0 0 28 37"><path [attr.d]="hand" /></svg>
            }
          </span>
        }
        <span class="go" [class.tapped]="shot().finger?.on === 'go'">
          <svg viewBox="0 0 24 24">
            <path d="M3 9h11a5 5 0 1 1-4.6 7V12H3zM17 3v2M21 5l-1.5 1.5" />
          </svg>
          @if (shot().finger?.on === 'go') {
            <svg class="finger" viewBox="0 0 28 37"><path [attr.d]="hand" /></svg>
          }
        </span>
      </div>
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
    <p class="sr-only">{{ t(summary()) }}</p>
  `,
  styleUrl: './express-demo.css',
})
export class ExpressDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<DemoKind>();

  protected readonly hand =
    'M10 18V4a3.5 3.5 0 0 1 7 0v10l7 1.6a4 4 0 0 1 2.8 4.5L25.4 30a7 7 0 0 1-7 5.8H12a7 7 0 0 1-5.6-3L1 26a3 3 0 0 1 4.6-3.9L10 26z';
  protected readonly film = computed(() => filmOf(this.kind()));
  private readonly shots = computed(() => this.film().shots);
  protected readonly size = computed(() => (this.film().riddle ? FILM : FREIGHT));
  protected readonly frame = computed(() => filmFrame(this.film(), this.shot()));
  private readonly view = computed(() => {
    const { mode, size, side, bags } = this.frame();
    return viewFor(this.size().width, this.size().height, {
      mode,
      size,
      side,
      bags: bags.length > 0,
    });
  });
  protected readonly clue = computed(() => {
    const { clue } = this.shot();
    return clue === null ? null : this.film().riddle!.clues[clue]!;
  });

  private readonly items = computed<readonly Item[]>(() => {
    const { riddle } = this.film();
    return riddle ? itemGroups(riddle).flat() : [];
  });
  private spot(item: Item): Box {
    return waitBox(this.view(), this.items().indexOf(item), this.items().length);
  }
  /** Places have a number: always in a race, and in the first picture of every other film. */
  protected readonly plates = computed(() => {
    const { riddle } = this.film();
    if (!riddle) return [];
    const race = riddle.theme === 'race' || riddle.theme === 'you';
    if (!race && this.shot().caption !== 'capFront') return [];
    return Array.from({ length: riddle.setting.size }, (_, car) => ({
      key: car,
      box: plateBox(this.view(), car),
      text: car + 1,
    }));
  });
  protected readonly tags = computed(() => {
    const { riddle } = this.film();
    const { board, picked } = this.shot();
    return this.items().flatMap((item) => {
      if (!isTag(item)) return [];
      const car = board.seats[item];
      const spot = this.spot(item);
      return [
        {
          item,
          text: `${riddle!.setting.values![tagRank(item)]} kg`,
          picked: picked === item,
          box:
            car === undefined
              ? { ...spot, top: spot.top + spot.height * 0.3, height: spot.height * 0.42 }
              : plateBox(this.view(), car),
        },
      ];
    });
  });
  protected readonly notes = computed(() =>
    [...this.shot().board.notes].map((key) => {
      const [who, car] = key.split(':');
      return { key, who, box: plateBox(this.view(), Number(car)) };
    }),
  );
  protected readonly fields = computed(() =>
    (this.shot().square ?? []).map((value, at) => ({
      at,
      text: value ?? '',
      active: this.shot().field === at,
      box: fieldBox(this.view(), at),
    })),
  );
  /** Where the finger taps in the scene, in percent. */
  protected readonly tap = computed(() => {
    const { finger } = this.shot();
    if (!finger) return null;
    let box: Box;
    if (finger.on === 'wait') box = this.spot(finger.item);
    else if (finger.on === 'car') box = carBox(this.view(), finger.at);
    else if (finger.on === 'field') box = fieldBox(this.view(), finger.at);
    else return null;
    return { x: box.left + box.width * 0.55, y: box.top + box.height * 0.62 };
  });

  protected readonly captions = computed(() =>
    [...new Set(this.shots().map((shot) => shot.caption))].map((key) => this.t(key)),
  );
  /** One dot per caption, not per picture, counted from 1. */
  protected readonly chapter = computed(
    () => this.captions().indexOf(this.t(this.shot().caption)) + 1,
  );
  protected readonly summary = computed((): ExpressDemoKey => {
    if (!this.film().riddle) return 'summarySquare';
    return SUMMARIES[this.kind()] ?? 'summary';
  });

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

  protected at({ left, top, width, height }: Box) {
    return {
      left: `${left}%`,
      top: `${top}%`,
      width: `${width}%`,
      height: `${height}%`,
    };
  }
  protected t(key: ExpressDemoKey) {
    return expressDemoText(this.i.locale(), key);
  }
  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((shot) => (shot + 1) % this.shots().length);
    else this.player.toggle();
  }
}
