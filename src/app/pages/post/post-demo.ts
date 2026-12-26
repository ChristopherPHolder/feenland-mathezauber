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
import { type CardFace, PostCard } from './post-card';
import { type PostDemoKey, postDemoText } from './post-demo-text';
import { filmFrame, filmOf } from './post-films';
import { PostHouse } from './post-house-icon';
import type { DemoKind } from './post-levels';
import { PostMap } from './post-map';
import { postText } from './post-messages';
import { fieldName, houseOf, isClosing, timesOf, type Token, type Villager } from './post-village';

/**
 * A short film of the game: a finger lays a made-up way, the dragon flies it on the flat village
 * and the card being flown is lit. It plays once by itself, rests on the last picture and holds
 * while it is scrolled away. Under calm motion it does not play: the button shows the next still.
 */
@Component({
  selector: 'app-post-demo',
  imports: [FilmCaption, FilmControls, PostCard, PostHouse, PostMap],
  template: `
    <div class="film" aria-hidden="true" [attr.data-side]="film().side">
      <app-post-map class="film-map" [frame]="frame()" [still]="calm()" />
      <div class="side">
        @switch (film().side) {
          @case ('pile') {
            @if (film().named) {
              <span class="letter field">{{ field() }}</span>
            } @else if (film().stops.length) {
              <span class="round">
                @for (who of [...film().stops, film().to]; track who) {
                  <span class="letter"
                    ><app-post-house [who]="who" /><b class="nr">{{ $index + 1 }}</b></span
                  >
                }
              </span>
            } @else {
              <span class="letter"><app-post-house [who]="film().to" /></span>
            }
            <span class="pile">
              @for (card of film().pile; track card) {
                <span class="card" [attr.data-card]="card" [class.tapped]="shot().finger === card">
                  <app-post-card [card]="card" [face]="face()" />
                  @if (shot().finger === card) {
                    <svg class="finger" viewBox="0 0 28 37"><path [attr.d]="hand" /></svg>
                  }
                </span>
              }
            </span>
            <span class="go" [class.tapped]="shot().finger === 'fly'">
              <svg viewBox="0 0 24 24"><path d="M3 11L21 3L15 21L11.5 13.5z" /></svg>
              @if (shot().finger === 'fly') {
                <svg class="finger" viewBox="0 0 28 37"><path [attr.d]="hand" /></svg>
              }
            </span>
          }
          @case ('houses') {
            @for (who of doors; track who) {
              <span class="letter" [class.chosen]="shot().chosen && who === film().to">
                <app-post-house [who]="who" />
                @if (shot().finger === 'house' && who === film().to) {
                  <svg class="finger" viewBox="0 0 28 37"><path [attr.d]="hand" /></svg>
                }
              </span>
            }
          }
          @case ('plan') {
            <span class="letter"><app-post-house [who]="film().to" /></span>
            <span class="paper">
              <app-post-map [frame]="frame()" [plan]="true" [still]="true" />
              @if (shot().finger === 'plan' || shot().chosen) {
                <span class="spot" [style.left.%]="spot().x" [style.top.%]="spot().y"></span>
              }
              @if (shot().finger === 'plan') {
                <svg
                  class="finger"
                  viewBox="0 0 28 37"
                  [style.left.%]="spot().x"
                  [style.top.%]="spot().y"
                >
                  <path [attr.d]="hand" />
                </svg>
              }
            </span>
          }
        }
      </div>
      @if (film().side !== 'plan') {
        <div class="way">
          @for (token of shot().tokens; track $index) {
            <span
              class="card"
              [attr.data-card]="token"
              [class.lit]="shot().lit === $index"
              [class.marked]="shot().marked === $index"
              [class.in-loop]="loops($index)"
            >
              @if (ending(token); as end) {
                <b>{{ end }}</b>
              } @else {
                <app-post-card [card]="token" [face]="face()" />
              }
              @if (shot().finger === 'way' && $index === 1) {
                <svg class="finger" viewBox="0 0 28 37"><path [attr.d]="hand" /></svg>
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
    <p class="sr-only">{{ t(summary()) }}</p>
  `,
  styleUrl: './post-demo.css',
})
export class PostDemo {
  private readonly i = inject(LocaleService);
  private readonly motion = inject(MotionPreference);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly kind = input.required<DemoKind>();

  protected readonly hand =
    'M10 18V4a3.5 3.5 0 0 1 7 0v10l7 1.6a4 4 0 0 1 2.8 4.5L25.4 30a7 7 0 0 1-7 5.8H12a7 7 0 0 1-5.6-3L1 26a3 3 0 0 1 4.6-3.9L10 26z';
  protected readonly doors: readonly Villager[] = ['fox', 'bear', 'frog'];
  protected readonly film = computed(() => filmOf(this.kind()));
  private readonly shots = computed(() => this.film().shots);
  protected readonly field = computed(() =>
    fieldName(houseOf(this.frame().village, this.film().to).at),
  );
  protected readonly spot = computed(() => {
    const { x, y } = houseOf(this.frame().village, this.film().to).at;
    return { x: 2 + x * 19.2 + 9.6, y: 2 + y * 19.2 + 9.6 };
  });
  protected readonly captions = computed(() =>
    [...new Set(this.shots().map((shot) => shot.caption))].map((key) => this.t(key)),
  );
  /** One dot per caption, not per picture, counted from 1. */
  protected readonly chapter = computed(
    () => this.captions().indexOf(this.t(this.shot().caption)) + 1,
  );
  protected readonly summary = computed((): PostDemoKey => {
    switch (this.kind()) {
      case 'mend':
        return 'summaryMend';
      case 'where':
        return 'summaryWhere';
      case 'plan':
        return 'summaryPlan';
      case 'stops':
        return 'summaryStops';
      case 'compass':
        return 'summaryCompass';
      case 'without':
        return 'summaryAround';
      case 'rainbow':
        return 'summaryRainbow';
      case 'pack':
        return 'summaryPack';
      case 'times':
        return 'summaryTimes';
      default:
        return 'summary';
    }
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
  protected readonly frame = computed(() => filmFrame(this.film(), this.shot(), this.letters()));
  private readonly letters = computed(() =>
    (['pointNorth', 'pointEast', 'pointSouth', 'pointWest'] as const).map((key) =>
      postText(this.i.locale(), key),
    ),
  );
  protected readonly face = computed<CardFace>(() => ({
    letters: this.letters(),
    pack: this.film().rules.pack ?? [],
    count: this.kind() !== 'times' ? '3' : this.shot().tokens.includes('gap') ? '?' : '3',
  }));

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

  protected loops(index: number) {
    const tokens = this.shot().tokens;
    const open = tokens.indexOf('open');
    const close = tokens.findIndex((one) => one === 'gap' || isClosing(one));
    return open >= 0 && index >= open && index <= close;
  }
  protected ending = (token: Token | 'gap') =>
    token !== 'gap' && isClosing(token) ? `×${timesOf(token)}` : '';
  protected t(key: PostDemoKey) {
    return postDemoText(this.i.locale(), key);
  }
  /** Pauses or plays the film; under calm motion, shows the next still (and starts over). */
  protected toggle() {
    if (this.calm()) this.still.update((shot) => (shot + 1) % this.shots().length);
    else this.player.toggle();
  }
}
