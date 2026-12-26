import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { RacerId, RacerState } from './race';
import type { Course, RaceWorld, WorldFrame } from './race-world';
import { sameHorse } from './horse';
import { SceneCover } from '../../shared/three/scene-cover';
import { SceneLoading } from '../../shared/three/scene-loading';
import { painted, supportsWebGL } from '../../shared/three/three-stage';
/** The race's 3D world; the page fetches it while its start screen is open. */
export const loadRaceWorld = () => import('./race-world');
/**
 * The race track in 3D: lanes down a fairyland course to the rainbow castle, seen from just
 * behind Lumi. Purely presentational; the page owns the race and feeds it each tick. The world
 * itself (Three.js) loads lazily, is rebuilt when the course changes, and is skipped where
 * WebGL is missing.
 */
@Component({
  selector: 'app-race-scene',
  imports: [SceneCover],
  template: `
    <canvas #canvas aria-hidden="true"></canvas>
    <ul class="sr-only">
      @for (id of course().racers; track id) {
        <li>{{ labels()[id] }}</li>
      }
    </ul>
    @if (covered()) {
      <app-scene-cover animate.leave="is-leaving" />
    }
    @if (countdown(); as count) {
      <p class="countdown" aria-hidden="true">{{ count }}</p>
    }
    @if (photo()) {
      <div class="flash" aria-hidden="true"></div>
    }
    @if (finished()) {
      <div class="confetti" aria-hidden="true">
        @for (piece of confetti; track piece) {
          <span [style.--i]="piece"></span>
        }
      </div>
    }
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      overflow: hidden;
      border-radius: var(--radius-panel);
      background: linear-gradient(var(--race-sky, #e6e1ff), var(--race-meadow, #cfeedd));
      box-shadow: var(--shadow-panel);
      contain: strict;
    }
    canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
    }
    /* A lost GL context (memory pressure on a tablet) shows the plain track colours until the
       browser restores it and the world draws again. */
    :host(.is-lost) canvas {
      visibility: hidden;
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
      margin: 0;
      padding: 0;
    }
    .countdown {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: end center;
      margin: 0;
      padding-bottom: clamp(8px, 4%, 40px);
      font-size: clamp(64px, 18vmin, 140px);
      font-weight: 700;
      color: #fff;
      -webkit-text-stroke: 3px #4b3a70;
      paint-order: stroke fill;
      text-shadow: 0 6px 0 rgba(75, 58, 112, 0.25);
      animation: count-pop 0.8s ease-out;
      pointer-events: none;
    }
    /* Once the race is over the banner moves up, out of the way of the winner on the line. */
    :host(.finished) .countdown {
      place-items: start center;
      padding: clamp(8px, 4%, 40px) 0 0;
      font-size: clamp(48px, 13vmin, 110px);
    }
    @keyframes count-pop {
      0% {
        transform: scale(0.4);
        opacity: 0;
      }
      30% {
        transform: scale(1.15);
        opacity: 1;
      }
      100% {
        transform: scale(1);
      }
    }
    /* A photo finish: the longer banner is set smaller, and the camera flashes once. */
    :host(.photo.finished) .countdown {
      font-size: clamp(34px, 9.5vmin, 96px);
    }
    .flash {
      position: absolute;
      inset: 0;
      background: #fff;
      opacity: 0;
      pointer-events: none;
      animation: camera-flash 0.7s ease-out;
    }
    @keyframes camera-flash {
      0% {
        opacity: 0;
      }
      12% {
        opacity: 0.85;
      }
      100% {
        opacity: 0;
      }
    }
    .confetti {
      position: absolute;
      inset: 0;
      pointer-events: none;
    }
    .confetti span {
      position: absolute;
      top: -14px;
      left: calc(var(--i) * 6.2% + 2%);
      width: 10px;
      height: 16px;
      border-radius: 2px;
      background: hsl(calc(var(--i) * 40deg) 90% 65%);
      animation: fall 1.5s linear infinite;
      animation-delay: calc(var(--i) * -0.11s);
    }
    @keyframes fall {
      to {
        transform: translateY(110vh) rotate(540deg);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .countdown,
      .flash,
      .confetti span {
        animation: none;
      }
    }
  `,
  host: {
    '[class.running]': 'running()',
    '[class.finished]': 'finished()',
    '[class.photo]': 'photo()',
    '[class.rainbow]': 'rainbow()',
    '[class.stumbling]': 'stumbling()',
    '[class.is-lost]': 'lost()',
  },
})
export class RaceScene {
  readonly course = input.required<Course>();
  readonly racers = input.required<readonly RacerState[]>();
  readonly names = input.required<Readonly<Record<RacerId, string>>>();
  /** Spoken description per racer (name and how far along it is). */
  readonly labels = input.required<Readonly<Record<RacerId, string>>>();
  readonly running = input(false);
  readonly stumbling = input(false);
  readonly rainbow = input(false);
  readonly finished = input(false);
  readonly won = input(false);
  /** The race was won by a nose: the camera on the line flashes. */
  readonly photo = input(false);
  /** Running counts of right answers and stumbles, so the world can react to each one. */
  readonly pulse = input(0);
  readonly stumbles = input(0);
  readonly countdown = input<string | null>(null);
  protected readonly confetti = Array.from({ length: 16 }, (_, index) => index);
  protected readonly lost = signal(false);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly document = inject(DOCUMENT);
  /** The loading cover lies over the track until the world has drawn, or cannot. */
  protected readonly covered = signal(supportsWebGL(this.document));
  private readonly loading = inject(SceneLoading);
  private uncover?: () => void;
  private world?: RaceWorld;
  private worldClass?: typeof RaceWorld;
  /** The canvas in use; a rebuilt world gets a fresh canvas so no stale GL context lingers. */
  private canvasEl?: HTMLCanvasElement;
  private built?: Course;
  private frame: WorldFrame = {
    racers: [],
    running: false,
    stumbling: false,
    rainbow: false,
    finished: false,
    won: false,
    pulse: 0,
    stumbles: 0,
  };
  private destroyed = false;
  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.uncover?.();
      this.world?.dispose();
    });
    effect(() => {
      this.frame = {
        racers: this.racers(),
        running: this.running(),
        stumbling: this.stumbling(),
        rainbow: this.rainbow(),
        finished: this.finished(),
        won: this.won(),
        pulse: this.pulse(),
        stumbles: this.stumbles(),
      };
      this.world?.setFrame(this.frame);
    });
    effect(() => this.world?.setNames(this.names()));
    effect(() => {
      const course = this.course();
      if (this.worldClass && this.build(course) && this.world) this.cover(this.world.drawn);
    });
    afterNextRender(() => {
      if (this.covered()) this.cover(this.mount());
    });
  }
  /** Keeps the loader over the track, and the round's clocks still, until the world shows. */
  private cover(until: Promise<unknown>) {
    this.uncover?.();
    const uncover = (this.uncover = this.loading.begin());
    this.covered.set(true);
    void until
      .catch(() => undefined)
      .then(() => {
        // A newer course took over: its own cover stays.
        if (this.uncover !== uncover) return;
        this.covered.set(false);
        uncover();
      });
  }

  private async mount() {
    const { RaceWorld } = await loadRaceWorld();
    await painted(this.document);
    if (this.destroyed) return;
    this.worldClass = RaceWorld;
    this.build(this.course());
    await this.world?.drawn;
  }
  /**
   * Tears the old world down and builds the course once; the same course is kept. True when it
   * is a new one.
   */
  private build(course: Course): boolean {
    if (!this.worldClass || this.destroyed) return false;
    if (
      this.built &&
      this.built.cup === course.cup &&
      this.built.length === course.length &&
      this.built.racers.join() === course.racers.join() &&
      this.built.outfit === course.outfit &&
      sameHorse(this.built.horse, course.horse) &&
      this.built.sky === course.sky &&
      JSON.stringify(this.built.hero) === JSON.stringify(course.hero)
    )
      return false;
    const previous = this.canvasEl ?? this.canvas().nativeElement;
    if (this.world) {
      this.world.dispose();
      this.world = undefined;
      const fresh = previous.cloneNode() as HTMLCanvasElement;
      previous.replaceWith(fresh);
      this.canvasEl = fresh;
    } else this.canvasEl = previous;
    try {
      this.world = new this.worldClass(this.canvasEl, this.host.nativeElement, course);
    } catch {
      return false;
    }
    this.built = course;
    this.lost.set(false);
    this.canvasEl.addEventListener('webglcontextlost', () => this.lost.set(true));
    this.canvasEl.addEventListener('webglcontextrestored', () => this.lost.set(false));
    this.world.setNames(this.names());
    this.world.setFrame(this.frame);
    return true;
  }
}
