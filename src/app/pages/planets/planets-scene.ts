import { Component, computed, input } from '@angular/core';
import { seeded } from '../../core/random';
import { type Mood, PlanetArt, PumpArt, RocketArt, VeilArt, ZipArt } from './planets-art';
import { cometLane, cometPlace } from './planets-comet-way';
import type { PlanetsFrame } from './planets-frame';
import type { Verdict } from './planets-game';
import {
  MAP_SIZE,
  pumpSpot,
  sizeLayout,
  skyLayout,
  trackInset,
  wideLayout,
} from './planets-layout';
import { PATH, PATH_OPEN, SUN_LOOK } from './planets-looks';
import { type Body, EARTHS, pathOf, PLANETS, YEAR_DAYS } from './planets-sky';

/** The drawn planets keep some room round them for rings and drops; this makes up for it. */
const ART = 50 / 34;
const artWidth = (body: Body, r: number): number =>
  2 * r * ART * (body === 'saturn' ? 1.25 : body === 'uranus' ? 1.13 : 1);
export const moodOf = (verdict: Verdict): Mood =>
  verdict === 'fits' ? 'happy' : verdict === 'big' || verdict === 'small' ? 'ouch' : verdict;

/** The sky without WebGL: the same planets at the same places, drawn flat. */
@Component({
  selector: 'app-planets-scene',
  imports: [PlanetArt, PumpArt, RocketArt, VeilArt, ZipArt],
  template: `
    <svg
      class="back"
      [attr.viewBox]="'0 0 ' + size().width + ' ' + size().height"
      aria-hidden="true"
    >
      @for (star of stars(); track $index) {
        <circle [attr.cx]="star.x" [attr.cy]="star.y" [attr.r]="star.r" fill="#fff6d8" />
      }
      @if (sky(); as at) {
        @for (path of at.paths; track $index) {
          <circle
            [attr.cx]="at.sun.x"
            [attr.cy]="at.sun.y"
            [attr.r]="path"
            fill="none"
            [attr.stroke]="pathColor"
            stroke-width="1.800"
            opacity=".7"
          />
        }
        <circle
          [attr.cx]="at.sun.x"
          [attr.cy]="at.sun.y"
          [attr.r]="at.sun.r * 1.06"
          [attr.fill]="sun.edge"
          opacity=".5"
        />
        <circle
          [attr.cx]="at.sun.x"
          [attr.cy]="at.sun.y"
          [attr.r]="at.sun.r"
          [attr.fill]="sun.base"
        />
      }
      @if (comet(); as at) {
        <g class="comet" [style.transform]="at.place">
          <g [attr.transform]="at.tail">
            <path d="M0-46Q-190-34-300 0-190 34 0 46z" fill="#4fb4ff" opacity=".35" />
            <path d="M0-34Q-130-22-200 0-130 22 0 34z" fill="#c9f1ff" opacity=".6" />
          </g>
          <g [attr.transform]="at.head">
            <path d="M-24-40l-12-24 26 12zM8-46l10-24 12 28z" fill="#9adcf5" />
            <circle r="50" fill="#e9fbff" />
            <circle cx="-14" cy="-16" r="20" fill="#fff" />
            <circle cx="-6" cy="-4" r="8" fill="#1d1740" />
            <circle cx="26" cy="-4" r="8" fill="#1d1740" />
            <path
              d="M-4 16q14 16 28 0"
              fill="#ec3f6c"
              stroke="#1d1740"
              stroke-width="5"
              stroke-linejoin="round"
            />
          </g>
        </g>
      }
      @for (place of places(); track $index) {
        @if (place.open || place.ring) {
          <circle
            class="place"
            [class.open]="place.open"
            [attr.cx]="place.x"
            [attr.cy]="place.y"
            [attr.r]="place.r"
            [attr.fill]="place.open ? '#ffffff1f' : 'none'"
            [attr.stroke]="place.open ? openColor : pathColor"
            stroke-width="2.500"
            [attr.stroke-dasharray]="place.ring ? null : '6 6'"
          />
        }
        @if (place.open && place.ring && place.r < 14) {
          <circle
            [attr.cx]="place.x"
            [attr.cy]="place.y"
            r="22"
            fill="none"
            [attr.stroke]="openColor"
            stroke-dasharray="3 6"
            opacity=".6"
          />
        }
      }
    </svg>
    @for (one of bodies(); track one.key) {
      <app-planet
        class="body"
        [class.new]="one.fresh"
        [class.away]="one.away"
        [class.trades]="!one.orbit"
        [class.orbits]="one.orbit"
        [style.--a.rad]="one.orbit?.angle"
        [style.--path.px]="one.orbit?.path"
        [style.--year.s]="one.orbit?.year"
        [body]="one.body"
        [style.left.px]="one.x"
        [style.top.px]="one.y"
        [style.width.px]="one.width"
      />
    }
    @for (one of tries(); track one.key) {
      @if (one.veiled) {
        <app-veil
          class="body tries"
          [style.left.px]="one.x"
          [style.top.px]="one.y"
          [style.width.px]="one.width"
        />
      } @else {
        <app-planet
          class="body tries"
          [body]="one.body"
          [mood]="one.mood"
          [style.left.px]="one.x"
          [style.top.px]="one.y"
          [style.width.px]="one.width"
        />
      }
    }
    @for (pump of pumps(); track $index) {
      <app-pump
        class="body"
        [style.left.px]="pump.x"
        [style.top.px]="pump.y"
        [style.width.px]="pump.r * 1.8"
      />
    }
    @if (rocket(); as at) {
      <app-rocket class="rocket" [style.width.px]="at.width" [style.translate]="at.place" />
    }
    @if (frame().sweeps) {
      @for (n of [frame().sweeps]; track n) {
        <app-zip class="zip" />
      }
    }
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      height: 100%;
      overflow: hidden;
      background: radial-gradient(circle at 30% 20%, #3a2f7d, #141233 75%);
    }
    .back {
      display: block;
      width: 100%;
      height: 100%;
    }
    .body {
      position: absolute;
      translate: -50% -50%;
    }
    .orbits {
      transform: rotate(var(--a)) translateX(var(--path)) rotate(calc(-1 * var(--a)));
    }
    .rocket {
      position: absolute;
      top: 0;
      left: 0;
    }
    .zip {
      position: absolute;
      top: 10%;
      left: 0;
      width: 34%;
      max-width: 220px;
      translate: -110% 0;
      visibility: hidden;
    }
    .tries {
      visibility: hidden;
    }
    @media (prefers-reduced-motion: no-preference) {
      .away {
        animation: away 1.3s step-end;
      }
      .rocket {
        transition: translate 0.9s ease-in-out;
      }
      /* The clock ticks four times a second. */
      .comet {
        transition: transform 0.26s linear;
      }
      .trades {
        transition:
          left 0.6s ease-in-out,
          top 0.6s ease-in-out;
      }
      .new {
        animation: swell 0.5s cubic-bezier(0.3, 1.6, 0.5, 1) both;
      }
      .orbits {
        animation: orbit var(--year) linear infinite;
      }
      .tries {
        animation: tries 1.3s ease-in-out both;
      }
      .zip {
        animation: zip 1.5s ease-in both;
      }
    }
    @keyframes orbit {
      from {
        transform: rotate(var(--a)) translateX(var(--path)) rotate(calc(-1 * var(--a)));
      }
      to {
        transform: rotate(calc(var(--a) - 1turn)) translateX(var(--path))
          rotate(calc(1turn - var(--a)));
      }
    }
    @keyframes away {
      from {
        visibility: hidden;
      }
    }
    @keyframes swell {
      from {
        scale: 0.2;
      }
    }
    @keyframes tries {
      from {
        visibility: visible;
        scale: 0.2;
      }
      18%,
      80% {
        visibility: visible;
        scale: 1;
      }
      30%,
      50%,
      70% {
        transform: translateX(-4px);
      }
      40%,
      60% {
        transform: translateX(4px);
      }
      to {
        visibility: hidden;
        scale: 0.2;
      }
    }
    @keyframes zip {
      from {
        visibility: visible;
        translate: 320% -60%;
      }
      to {
        visibility: hidden;
        translate: -110% 160%;
      }
    }
    :host-context(.calm-motion) .comet,
    :host-context(.calm-motion) .trades,
    :host-context(.calm-motion) .rocket {
      transition: none;
    }
    :host-context(.calm-motion) .orbits,
    :host-context(.calm-motion) .new,
    :host-context(.calm-motion) .away,
    :host-context(.calm-motion) .tries,
    :host-context(.calm-motion) .zip {
      animation: none;
    }
  `,
})
export class PlanetsScene {
  readonly frame = input.required<PlanetsFrame>();
  readonly timed = input(false);
  readonly width = input(0);
  readonly height = input(0);
  protected readonly pathColor = PATH;
  protected readonly openColor = PATH_OPEN;
  protected readonly sun = SUN_LOOK;

  protected readonly sky = computed(() => {
    const { kind, seats, mood } = this.frame();
    if (kind !== 'sky') return null;
    const near = skyLayout(this.width(), this.height(), seats.length, { timed: this.timed() });
    const far = mood === 'done' || mood === 'party';
    return far ? wideLayout(near, this.timed() ? trackInset(near.height) : 0) : near;
  });
  private readonly rows = computed(() =>
    this.frame().kind === 'sizes'
      ? sizeLayout(this.width(), this.height(), this.frame().rings, { timed: this.timed() })
      : null,
  );
  protected readonly size = computed(() => {
    const { width, height } = (this.sky() ?? this.rows())!;
    return { width, height };
  });
  private readonly spots = computed(() => (this.sky() ?? this.rows())!.spots);
  /** How big somebody shows in the sky, or in its ring. */
  private radius(body: Body): number {
    const sky = this.sky();
    if (!sky) return (EARTHS[body] * this.rows()!.earth) / 2;
    return sky.unit * (body === 'sun' ? 1 : MAP_SIZE[body]);
  }
  /** The comet on its way along the edge of the sky. */
  protected readonly comet = computed(() => {
    const { near } = this.frame();
    if (near === null) return null;
    const { x, y, r, turn } = cometPlace(
      cometLane(this.frame(), this.width(), this.height()),
      near,
    );
    return {
      place: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${(r / 50).toFixed(3)})`,
      head: Math.cos(turn) < -0.3 ? 'scale(-1 1)' : null,
      tail: `rotate(${((-turn * 180) / Math.PI).toFixed(1)}) scale(${(0.5 + near * 0.8).toFixed(2)} 1)`,
    };
  });
  protected readonly stars = computed(() => {
    const { width, height } = this.size();
    const random = seeded(7);
    return Array.from({ length: 60 }, (_, n) => ({
      x: random() * width,
      y: random() * height,
      r: 0.8 + (n % 4) * 0.4,
    }));
  });
  protected readonly places = computed(() => {
    const { seats, kind, mood } = this.frame();
    return this.spots().map(({ x, y, r }, n) => ({
      x,
      y,
      r: kind === 'sizes' ? Math.max(2, r + 2) : r,
      ring: kind === 'sizes',
      open: seats[n]!.open && mood === 'play',
    }));
  });
  protected readonly bodies = computed(() => {
    const { seats, put, mood, miss, misses } = this.frame();
    const sky = this.sky();
    // Once all are back, they go round the Sun: the inner ones faster, as in the 3D world.
    const turns = sky && (mood === 'done' || mood === 'party') ? sky : null;
    return this.spots().flatMap(({ x, y }, n) => {
      const { body } = seats[n]!;
      if (!body) return [];
      const orbit = turns && {
        path: turns.paths[n]!,
        angle: -turns.angles[n]!,
        year: 3.3 * Math.sqrt(YEAR_DAYS[PLANETS[n]!] / YEAR_DAYS.mercury),
      };
      const at = turns ? turns.sun : { x, y };
      const width = artWidth(body, this.radius(body));
      // Two who try each other's path are not at home for that long.
      const away = miss?.from !== undefined && (miss.from === n || miss.place === n);
      const key = away ? `${body} ${misses}` : body;
      return [{ key, body, away, x: at.x, y: at.y, width, orbit, fresh: put === n && !orbit }];
    });
  });
  protected readonly tries = computed(() => {
    const { miss, misses, mood, seats } = this.frame();
    if (!miss || mood !== 'play') return [];
    const spots = this.spots();
    const at = (body: Body, place: number, feels: Mood) => ({
      key: `${misses} ${body}`,
      body,
      veiled: !!miss.veiled,
      mood: feels,
      x: spots[place]!.x,
      y: spots[place]!.y,
      width: artWidth(body, this.radius(body)) * (miss.veiled ? 1.2 : 1),
    });
    const one = at(miss.body, miss.place, moodOf(miss.verdict));
    const { from } = miss;
    const other = seats[miss.place]?.body;
    if (from === undefined || !other || other === 'sun') return [one];
    // They try each other's path, and go back.
    return [one, at(other, from, from < pathOf(other) ? 'hot' : 'cold')];
  });
  protected readonly pumps = computed(() => {
    const sky = this.sky();
    const { pumps, mood } = this.frame();
    if (!sky || mood !== 'play') return [];
    return pumps.map((planet) => pumpSpot(sky.spots[pathOf(planet)]!, planet, sky.unit));
  });
  protected readonly rocket = computed(() => {
    const { rocket } = this.frame();
    const sky = this.sky();
    if (!rocket || !sky) return null;
    const { x, y } = sky.spots[pathOf(rocket)]!;
    const width = Math.max(14, sky.unit * 0.85);
    // It has landed on top of the planet.
    const top = y - sky.unit * MAP_SIZE[rocket] * 0.9 - width * 1.5;
    return { width, place: `${x - width / 2}px ${Math.max(2, top)}px` };
  });
}
