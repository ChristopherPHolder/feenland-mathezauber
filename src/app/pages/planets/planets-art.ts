import { Component, computed, input } from '@angular/core';
import { INK, LOOKS, SUN_LOOK } from './planets-looks';
import type { Body, Fact } from './planets-sky';

export type Mood = 'happy' | 'hot' | 'cold' | 'ouch';

let clips = 0;

/** A planet, or the Sun, as a small friend with a face. It fills its box, whatever its true size. */
@Component({
  selector: 'app-planet',
  template: `
    <svg viewBox="-50 -50 100 100" aria-hidden="true">
      <defs>
        <clipPath [attr.id]="clip"><circle r="34" /></clipPath>
      </defs>
      @if (body() === 'sun') {
        <g [attr.fill]="sun.edge">
          @for (ray of rays; track ray) {
            <path d="M-7 -36L0 -49 7 -36z" [attr.transform]="'rotate(' + ray + ')'" />
          }
        </g>
        <circle r="35" [attr.fill]="sun.base" />
        <circle cx="-9" cy="-10" r="20" [attr.fill]="sun.light" opacity=".55" />
      } @else {
        @let c = look();
        <g [attr.transform]="turn()">
          @if (body() === 'saturn') {
            <path d="M-48 0A48 13 0 0 1 48 0" fill="none" stroke="#cfa75c" stroke-width="7" />
          }
          @if (body() === 'uranus') {
            <path d="M-44 0A44 7 0 0 1 44 0" fill="none" stroke="#d2f6f5" stroke-width="1.8" />
          }
          <circle r="34" [attr.fill]="c.base" />
          <g [attr.clip-path]="'url(#' + clip + ')'">
            @switch (body()) {
              @case ('mercury') {
                <g [attr.fill]="c.spots">
                  <circle cx="-17" cy="-19" r="7" />
                  <circle cx="16" cy="-24" r="5" />
                  <circle cx="24" cy="4" r="6" />
                  <circle cx="-25" cy="9" r="5" />
                  <circle cx="4" cy="27" r="7" />
                </g>
              }
              @case ('venus') {
                <g fill="none" stroke-linecap="round" stroke-width="8">
                  <path [attr.stroke]="c.light" d="M-36 -20Q-12 -30 8 -20T38 -23" />
                  <path [attr.stroke]="c.spots" d="M-36 -4Q-20 -12 -2 -6" />
                  <path [attr.stroke]="c.light" d="M-36 21Q-10 11 10 22T38 17" />
                </g>
              }
              @case ('earth') {
                <g [attr.fill]="c.spots">
                  <path d="M-34 -18Q-26 -36 -8 -30 -4 -20 -13 -14 -14 -6 -22 -3 -30 -8 -34 -4z" />
                  <path d="M-16 6Q-4 6 -5 17 -9 30 -14 34 -20 22 -20 14z" />
                  <path d="M10 -31Q30 -30 36 -8L34 12Q22 8 23 -2 9 -6 8 -16z" />
                </g>
                <path d="M-14 -37Q0 -28 16 -37zM-14 36Q0 28 14 36z" fill="#fff" />
              }
              @case ('mars') {
                <g [attr.fill]="c.spots">
                  <path d="M-36 6Q-16 -6 -2 6T36 2L36 14Q14 22 -4 15T-36 18z" opacity=".75" />
                  <circle cx="-14" cy="-20" r="6" />
                  <circle cx="20" cy="-17" r="4" />
                </g>
                <path d="M-14 -37Q0 -27 14 -37z" fill="#fff" />
              }
              @case ('jupiter') {
                <g [attr.fill]="c.spots">
                  <rect x="-36" y="-25" width="72" height="7" />
                  <rect x="-36" y="-9" width="72" height="8" />
                  <rect x="-36" y="21" width="72" height="6" />
                </g>
                <rect x="-36" y="9" width="72" height="7" [attr.fill]="c.light" />
                <ellipse cx="19" cy="17" rx="10" ry="6.500" fill="#d9543a" />
              }
              @case ('saturn') {
                <rect x="-36" y="-24" width="72" height="7" [attr.fill]="c.light" />
                <rect x="-36" y="-9" width="72" height="6" [attr.fill]="c.spots" />
                <rect x="-36" y="17" width="72" height="7" [attr.fill]="c.spots" />
              }
              @case ('uranus') {
                <path d="M-36 -19Q0 -27 36 -19V-36H-36z" [attr.fill]="c.light" />
                <path d="M-36 21Q0 27 36 21V36H-36z" [attr.fill]="c.spots" />
              }
              @case ('neptune') {
                <g fill="none" stroke-linecap="round" stroke-width="5">
                  <path [attr.stroke]="c.light" d="M-30 -19Q-14 -26 0 -20M12 22Q22 18 32 21" />
                  <path [attr.stroke]="c.spots" d="M-34 18Q-14 25 4 19" />
                </g>
                <ellipse cx="-18" cy="-7" rx="7" ry="4" [attr.fill]="c.dark" />
              }
            }
            <path
              d="M34 0A34 34 0 1 1 -12 -32 40 40 0 0 0 34 0z"
              transform="rotate(38)"
              [attr.fill]="c.dark"
              opacity=".22"
            />
          </g>
          @if (body() === 'saturn') {
            <path d="M-48 0A48 13 0 0 0 48 0" fill="none" stroke="#e2bf77" stroke-width="7" />
            <path d="M-48 0A48 13 0 0 0 48 0" fill="none" stroke="#fbeebf" stroke-width="1.8" />
          }
          @if (body() === 'uranus') {
            <path d="M-44 0A44 7 0 0 0 44 0" fill="none" stroke="#d2f6f5" stroke-width="1.8" />
          }
        </g>
      }
      @if (face()) {
        <g [attr.transform]="body() === 'saturn' ? 'translate(0 -7)' : ''">
          @if (mood() === 'happy') {
            <g fill="#fff">
              <circle cx="-10" cy="-2" r="7" />
              <circle cx="10" cy="-2" r="7" />
            </g>
            <g [attr.fill]="ink">
              <circle cx="-9" cy="-1" r="4" />
              <circle cx="11" cy="-1" r="4" />
            </g>
          } @else {
            <path
              d="M-15 -6L-6 -2-15 2M15 -6L6 -2 15 2"
              fill="none"
              [attr.stroke]="ink"
              stroke-width="3.500"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          }
          <path
            [attr.d]="mood() === 'happy' ? 'M-6 9Q0 15 6 9' : 'M-6 13Q0 7 6 13'"
            fill="none"
            [attr.stroke]="ink"
            stroke-width="3"
            stroke-linecap="round"
          />
        </g>
      }
      @if (mood() === 'hot') {
        <path d="M-28 -34q7 9 0 13-7-4 0-13zM30 -26q6 8 0 11-6-3 0-11z" fill="#6fc9ff" />
      }
      @if (mood() === 'cold') {
        <path
          d="M-30 -33v14M-37 -26h14M31 -35v12M25 -29h12"
          stroke="#e8fbff"
          stroke-width="3"
          stroke-linecap="round"
        />
      }
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
      overflow: visible;
    }
  `,
})
export class PlanetArt {
  readonly body = input.required<Body>();
  readonly mood = input<Mood>('happy');
  readonly face = input(true);
  protected readonly clip = `planet-clip-${++clips}`;
  protected readonly ink = INK;
  protected readonly sun = SUN_LOOK;
  protected readonly rays = Array.from({ length: 12 }, (_, n) => n * 30);
  protected readonly look = computed(() => {
    const body = this.body();
    return LOOKS[body === 'sun' ? 'earth' : body];
  });
  protected readonly turn = computed(() => {
    const body = this.body();
    // The rings of Uranus stand upright: it has tipped over.
    return body === 'saturn'
      ? 'rotate(-18) scale(.8)'
      : body === 'uranus'
        ? 'rotate(82) scale(.88)'
        : '';
  });
}

/** The rocket, its nose pointing upwards. */
@Component({
  selector: 'app-rocket',
  template: `<svg viewBox="0 0 40 60" aria-hidden="true">
    @if (flies()) {
      <path class="fire" d="M14 45q6 22 12 0z" fill="#ffb52e" />
      <path class="fire" d="M17 45q3 11 6 0z" fill="#fff2a8" />
    }
    <path d="M10 30L2 43l9-2zM30 30l8 13-9-2z" fill="#ec3f6c" />
    <path d="M20 2q12 12 10 30l-3 13H13l-3-13Q8 14 20 2z" fill="#f7f4ff" />
    <path d="M20 2q7 7 9 16H11q2-9 9-16z" fill="#ec3f6c" />
    <circle cx="20" cy="26" r="6" fill="#7cc7ff" stroke="#46407a" stroke-width="2" />
    <path d="M13 40h14l-1 5H14z" fill="#46407a" />
  </svg>`,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
      overflow: visible;
    }
  `,
})
export class RocketArt {
  readonly flies = input(false);
}

/** Zip the comet, racing to the lower left. */
@Component({
  selector: 'app-zip',
  template: `<svg viewBox="0 0 120 80" aria-hidden="true">
    <path d="M118 2Q70 14 26 34 34 60 52 66 86 38 118 2z" fill="#7fd8ff" opacity=".55" />
    <path d="M118 2Q76 22 34 40 40 56 50 60 84 36 118 2z" fill="#c9f1ff" opacity=".8" />
    <circle cx="32" cy="52" r="22" fill="#e9fbff" />
    <circle cx="25" cy="45" r="10" fill="#fff" />
    <path d="M17 38l-5-9 10 4zM40 33l3-10 5 9z" fill="#9adcf5" />
    <circle cx="24" cy="50" r="4" fill="#1d1740" />
    <circle cx="38" cy="50" r="4" fill="#1d1740" />
    <path
      d="M24 59q7 8 14 0"
      fill="#ec3f6c"
      stroke="#1d1740"
      stroke-width="2.500"
      stroke-linejoin="round"
    />
  </svg>`,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
    }
  `,
})
export class ZipArt {}

/** Somebody wrapped in a cloud. What stands on the cloud says who it is. */
@Component({
  selector: 'app-veil',
  template: `
    <svg viewBox="-50 -50 100 100" aria-hidden="true">
      <path
        d="M-28 34a17 17 0 0 1-9-32 16 16 0 0 1 13-25 20 20 0 0 1 36-8 17 17 0 0 1 24 20 17 17 0 0 1 2 32 15 15 0 0 1-22 13q-12 8-24 1-9 6-20-1z"
        fill="#aaa2dd"
        stroke="#5d54a8"
        stroke-width="3"
        stroke-linejoin="round"
      />
      <ellipse cx="0" cy="2" rx="29" ry="27" fill="#fff" />
    </svg>
    <span><ng-content /></span>
  `,
  styles: `
    :host {
      position: relative;
      display: block;
    }
    svg {
      display: block;
      width: 100%;
      overflow: visible;
    }
    span {
      position: absolute;
      inset: 28% 28% 24%;
      display: grid;
      place-items: center;
    }
  `,
})
export class VeilArt {}

/** A pump: whoever lands beside it fills up the tank. */
@Component({
  selector: 'app-pump',
  template: `<svg viewBox="0 0 40 44" aria-hidden="true">
    <path
      d="M27 16h5q4 0 4 5v11q0 4-3 4t-3-4v-6h-4"
      fill="none"
      stroke="#46407a"
      stroke-width="3"
      stroke-linejoin="round"
    />
    <path d="M32 9v8" stroke="#46407a" stroke-width="4" stroke-linecap="round" />
    <path d="M6 7q0-5 5-5h11q5 0 5 5v32H6z" fill="#2f9e6b" stroke="#14532f" stroke-width="2" />
    <path d="M3 38h27v5H3z" fill="#46407a" />
    <circle cx="16.500" cy="18" r="9" fill="#fff" />
    <path d="M16.500 10q5 6.500 5 9.500a5 5 0 0 1-10 0q0-3 5-9.500z" fill="#f39a1c" />
  </svg>`,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
    }
  `,
})
export class PumpArt {}

/** A card of the space album: the Sun, the planets, and what else there is. */
@Component({
  selector: 'app-space-card',
  imports: [PlanetArt, ZipArt],
  template: `
    @if (body(); as body) {
      <app-planet class="body" [body]="body" />
    } @else if (card() === 13) {
      <app-zip class="zip" />
    } @else {
      <svg viewBox="-50 -50 100 100" aria-hidden="true">
        @switch (card()) {
          @case (5) {
            <circle r="34" fill="#d9d6e2" />
            <g fill="#b5b0c4">
              <circle cx="-14" cy="-14" r="9" />
              <circle cx="14" cy="-20" r="5" />
              <circle cx="18" cy="8" r="8" />
              <circle cx="-8" cy="18" r="6" />
            </g>
            <g fill="#8d87a3">
              <ellipse cx="-24" cy="4" rx="2.600" ry="4" />
              <ellipse cx="-17" cy="8" rx="2.600" ry="4" />
            </g>
          }
          @case (7) {
            <path
              d="M-46 26A60 60 0 0 1 46 26"
              fill="none"
              stroke="#6a62b8"
              stroke-width="22"
              opacity=".5"
            />
            <g fill="#a89a8c" stroke="#6e6259" stroke-width="2" stroke-linejoin="round">
              <path d="M-42 14l6-9 9 3 2 9-8 6z" />
              <path d="M-20 -8l9-7 10 5-2 10-11 3z" />
              <path d="M8 -12l10-3 7 8-6 8-10-3z" />
              <path d="M28 8l8-3 7 7-5 8-9-2z" />
              <path d="M-14 -30l5-3 5 4-4 6z" />
              <path d="M12 -34l6-1 2 6-6 3z" />
            </g>
          }
          @case (12) {
            <circle r="30" fill="#d8b898" />
            <path
              d="M0 24Q-26 6 -14 -8 -5 -14 0 -3 6 -15 15 -8 26 6 0 24z"
              fill="#fdf1e0"
              transform="translate(0 2)"
            />
            <path d="M-26 -14Q-10 -30 8 -28 -4 -20 -12 -20z" fill="#a9795a" />
          }
          @case (14) {
            <g fill="none" stroke-linecap="round">
              <path
                d="M-40 6Q-34 -30 2 -28 30 -24 28 0 24 18 4 16"
                stroke="#b9a8ff"
                stroke-width="8"
              />
              <path
                d="M40 -6Q34 30 -2 28 -30 24 -28 0 -24 -18 -4 -16"
                stroke="#8fb8ff"
                stroke-width="8"
              />
            </g>
            <circle r="12" fill="#fff0b8" />
            <g fill="#fff">
              <circle cx="-32" cy="-24" r="2.200" />
              <circle cx="34" cy="26" r="2.200" />
              <circle cx="-8" cy="-27" r="2" />
              <circle cx="8" cy="27" r="2" />
              <circle cx="38" cy="-30" r="1.600" />
              <circle cx="-38" cy="32" r="1.600" />
            </g>
            <circle cx="26" cy="10" r="3" fill="#ffc531" />
          }
          @case (15) {
            <circle r="42" fill="#fff3c4" opacity=".16" />
            <g fill="#fff3c4" opacity=".75">
              <path
                d="M0-47L7-24-7-24zM0 47L7 24-7 24zM-47 0L-24-7-24 7zM47 0L24-7 24 7zM-33-33L-14-22-22-14zM33 33L14 22 22 14zM33-33L22-14 14-22zM-33 33L-22 14-14 22z"
              />
            </g>
            <circle r="29" fill="#ffe08a" />
            <circle r="26" fill="#120f2c" />
            <circle cx="21" cy="-17" r="5" fill="#fff" />
          }
          @case (16) {
            <path d="M42-40Q0-22-28 14L-14 28Q14-6 42-40z" fill="#7fb8ff" opacity=".6" />
            <path d="M42-40Q6-14-24 16L-16 24Q14-8 42-40z" fill="#fff3c4" />
            <circle cx="-22" cy="22" r="9" fill="#fff" />
            <path d="M-44 50q8-16 18-8 6-12 18-2 8-9 18 0 10-8 18 2 10-5 16 8z" fill="#2f2870" />
            <g fill="#fff">
              <circle cx="-30" cy="-30" r="2" />
              <circle cx="-6" cy="-38" r="1.600" />
              <circle cx="32" cy="8" r="2" />
              <circle cx="16" cy="22" r="1.600" />
            </g>
          }
          @case (17) {
            <circle r="38" fill="#f2b45c" opacity=".35" />
            <circle r="33" fill="#e59a3c" />
            <g fill="#a85f1e">
              <path d="M-22-12q10-8 18-2 4 6-6 8-10 2-12-6zM4 10q12-6 18 2-2 9-12 8-8-3-6-10z" />
              <path d="M-14 14q6-3 9 2-2 6-7 4-4-3-2-6z" />
            </g>
            <path d="M-29-15A33 33 0 0 1 10-31Q-14-28-29-15z" fill="#ffd894" />
          }
          @case (18) {
            <circle cy="6" r="32" fill="#f0dc6a" />
            <g fill="#e08a34">
              <circle cx="-16" cy="-2" r="6" />
              <circle cx="10" cy="22" r="7" />
              <circle cx="20" cy="4" r="4" />
              <circle cx="-8" cy="22" r="3" />
            </g>
            <g fill="#5b3b22">
              <circle cx="-16" cy="-2" r="2.600" />
              <circle cx="10" cy="22" r="3" />
              <circle cx="20" cy="4" r="1.800" />
            </g>
            <path d="M-8-24l8-6 8 6z" fill="#7d4f2b" />
            <path d="M-3-29Q-8-44-22-44q8 6 12 17zM3-29Q8-44 22-44q-8 6-12 17z" fill="#ffb14a" />
            <path d="M-2-29Q-4-46 0-48 4-46 2-29z" fill="#ff7a3a" />
          }
          @case (19) {
            <g stroke="#cdd3e4" stroke-width="3" stroke-linecap="round">
              <path d="M6 10L42 34M-2 12l-34 24M6-2L30-34" />
            </g>
            <path d="M-12 2h24l4 12h-32z" fill="#e0a83a" stroke="#7d5a12" stroke-width="2" />
            <ellipse cy="-8" rx="30" ry="12" fill="#f4f6ff" stroke="#8a92b8" stroke-width="2" />
            <path d="M-14-9L0-28 14-9" fill="none" stroke="#8a92b8" stroke-width="2.500" />
            <circle cy="-28" r="3.500" fill="#ec3f6c" />
            <path d="M36 28l9 6-5 7-9-6z" fill="#8a92b8" />
            <g fill="#fff">
              <circle cx="-36" cy="-34" r="2" />
              <circle cx="38" cy="-14" r="1.600" />
              <circle cx="4" cy="38" r="2" />
            </g>
          }
          @case (20) {
            <g transform="rotate(-28)">
              <ellipse rx="45" ry="17" fill="#7a86e8" opacity=".5" />
              <ellipse rx="35" ry="11" fill="#b9c2ff" opacity=".75" />
              <path
                d="M-40 2Q-20 14 8 11M40-2Q20-14-8-11"
                fill="none"
                stroke="#3b3a86"
                stroke-width="2.500"
                stroke-linecap="round"
              />
              <ellipse rx="13" ry="7" fill="#fff3c4" />
            </g>
            <g fill="#fff">
              <circle cx="-34" cy="-30" r="2.200" />
              <circle cx="-12" cy="-38" r="1.600" />
              <circle cx="34" cy="32" r="2.200" />
              <circle cx="8" cy="36" r="1.600" />
              <circle cx="40" cy="6" r="1.600" />
            </g>
          }
        }
      </svg>
    }
  `,
  styles: `
    :host {
      display: grid;
      place-items: center;
      aspect-ratio: 1;
      box-sizing: border-box;
      padding: 9%;
      border-radius: 14%;
      background: radial-gradient(circle at 40% 30%, #4a3f98, #1a1642);
      overflow: hidden;
    }
    .body,
    svg {
      display: block;
      width: 100%;
    }
    .zip {
      width: 100%;
    }
  `,
})
export class SpaceCard {
  /** The number of its level. */
  readonly card = input.required<number>();
  protected readonly body = computed(() => CARD_BODIES[this.card()] ?? null);
}
const CARD_BODIES: Readonly<Record<number, Body>> = {
  1: 'sun',
  2: 'mercury',
  3: 'venus',
  4: 'earth',
  6: 'mars',
  8: 'jupiter',
  9: 'saturn',
  10: 'uranus',
  11: 'neptune',
};

/** A drawn sign for what makes a planet special: the same on every device. */
@Component({
  selector: 'app-fact-sign',
  template: `<svg viewBox="0 0 32 32" aria-hidden="true">
    @switch (fact()) {
      @case ('closest') {
        <path d="M-4 32A20 20 0 0 1 20 12" fill="#ffc531" />
        <path d="M0 34A18 18 0 0 1 16 14L16 34z" fill="#ffc531" />
        <circle cx="24" cy="9" r="5" fill="#b7aca2" />
      }
      @case ('smallest') {
        <circle cx="13" cy="19" r="11" fill="#cdc6e8" />
        <circle cx="27" cy="27" r="3.500" fill="#ec3f6c" />
      }
      @case ('fastest') {
        <path d="M4 6l11 10L4 26zM16 6l11 10-11 10z" fill="#2f9e6b" />
      }
      @case ('hottest') {
        <path
          d="M16 1q3 7 8 11 5 6 2 13-4 6-10 6T6 25Q3 17 9 12q1 4 4 4-1-8 3-15z"
          fill="#f2582c"
        />
        <path d="M16 14q6 6 5 11-1 5-5 5t-5-5q-1-5 5-11z" fill="#ffd23f" />
      }
      @case ('clouds') {
        <path
          d="M8 25a6 6 0 0 1 0-12 8 8 0 0 1 15-2 7 7 0 0 1 1 14z"
          fill="#fff"
          stroke="#8a84ad"
          stroke-width="2"
        />
      }
      @case ('slowSpin') {
        <path
          d="M2 26h24q4-1 4-7"
          fill="none"
          stroke="#7a9a4a"
          stroke-width="5"
          stroke-linecap="round"
        />
        <circle cx="14" cy="16" r="9" fill="#c98a4b" />
        <path
          d="M14 16a3 3 0 1 1 3 3 6 6 0 1 1 3-6"
          fill="none"
          stroke="#7d4f2b"
          stroke-width="2"
        />
        <circle cx="30" cy="15" r="2" fill="#7a9a4a" />
      }
      @case ('home') {
        <path d="M3 16L16 4l13 12v13H3z" fill="#ffb35c" />
        <path
          d="M1 17L16 3l15 14"
          fill="none"
          stroke="#b3422e"
          stroke-width="3.500"
          stroke-linecap="round"
        />
        <path d="M13 20h6v9h-6z" fill="#7d4f2b" />
      }
      @case ('sea') {
        <g fill="none" stroke="#2f7fe0" stroke-width="4" stroke-linecap="round">
          <path d="M3 10q4-5 9 0t9 0 8 0M3 18q4-5 9 0t9 0 8 0M3 26q4-5 9 0t9 0 8 0" />
        </g>
      }
      @case ('oneMoon') {
        <path d="M20 3a13 13 0 1 0 9 19A11 11 0 0 1 20 3z" fill="#f2c94c" />
      }
      @case ('red') {
        <circle cx="16" cy="16" r="13" fill="#e0482a" />
      }
      @case ('rovers') {
        <path d="M6 14h18v7H6zM22 14V6h5" fill="#cdd3e4" stroke="#46407a" stroke-width="2.200" />
        <g fill="#46407a">
          <circle cx="8" cy="25" r="4" />
          <circle cx="16" cy="25" r="4" />
          <circle cx="24" cy="25" r="4" />
        </g>
      }
      @case ('volcano') {
        <path d="M11 13h10l10 17H1z" fill="#8a5a44" />
        <path d="M11 13h10l2 4-4 3-3-3-3 4-4-4z" fill="#f2582c" />
        <path d="M16 11Q12 6 16 1q5 5 0 10z" fill="#ffb52e" />
      }
      @case ('biggest') {
        <circle cx="16" cy="17" r="14" fill="#c98f66" />
        <circle cx="16" cy="28" r="2.500" fill="#fff" />
      }
      @case ('spot') {
        <ellipse cx="16" cy="16" rx="14" ry="9" fill="#d9543a" />
        <path
          d="M7 17q3-6 10-5t6 5-7 4-3-4"
          fill="none"
          stroke="#ffd9c7"
          stroke-width="2.200"
          stroke-linecap="round"
        />
      }
      @case ('shortDay') {
        <circle cx="16" cy="17" r="12" fill="#fff" stroke="#46407a" stroke-width="3" />
        <path d="M16 17L16 8A9 9 0 0 1 24 14z" fill="#ffc531" />
        <path d="M13 3h6" stroke="#46407a" stroke-width="3" stroke-linecap="round" />
      }
      @case ('rings') {
        <circle cx="16" cy="16" r="8" fill="#eed28a" />
        <ellipse
          cx="16"
          cy="16"
          rx="14"
          ry="4.500"
          fill="none"
          stroke="#b8944a"
          stroke-width="3"
          transform="rotate(-18 16 16)"
        />
      }
      @case ('floats') {
        <circle cx="16" cy="14" r="8" fill="#eed28a" />
        <path
          d="M2 17h28q0 12-10 12h-8Q2 29 2 17z"
          fill="#8fd0ff"
          stroke="#46407a"
          stroke-width="2"
        />
      }
      @case ('lying') {
        <path d="M3 8v20M3 22h26v6M29 22" stroke="#7d4f2b" stroke-width="3" fill="none" />
        <circle cx="10" cy="16" r="5" fill="#9fe3e6" />
        <path d="M15 21q0-7 14-6v7z" fill="#7a6cc0" />
      }
      @case ('found') {
        <path d="M5 17l18-9 4 7-18 9z" fill="#46407a" />
        <path d="M21 6l5-2 5 9-5 2z" fill="#ffc531" />
        <path
          d="M14 21l-5 10M16 20l5 11"
          stroke="#7d4f2b"
          stroke-width="2.800"
          stroke-linecap="round"
        />
      }
      @case ('farthest') {
        <path d="M7 30V3" stroke="#7d4f2b" stroke-width="3" stroke-linecap="round" />
        <path d="M8 4h20v15H8z" fill="#fff" stroke="#1d1740" stroke-width="1.500" />
        <path
          d="M8 4h5v5H8zM18 4h5v5h-5zM13 9h5v5h-5zM23 9h5v5h-5zM8 14h5v5H8zM18 14h5v5h-5z"
          fill="#1d1740"
        />
      }
      @case ('longYear') {
        <path d="M3 17h26v12H3z" fill="#f59ab8" />
        <path d="M3 17h26v4q-3 4-6 0-4 4-7 0-3 4-7 0-3 4-6 0z" fill="#fff" />
        <path d="M9 16V9M16 16V9M23 16V9" stroke="#7a6cc0" stroke-width="3" />
        <g fill="#ffb52e">
          <circle cx="9" cy="6" r="2.200" />
          <circle cx="16" cy="6" r="2.200" />
          <circle cx="23" cy="6" r="2.200" />
        </g>
      }
      @case ('wind') {
        <g fill="none" stroke="#5a7fd0" stroke-width="3.200" stroke-linecap="round">
          <path d="M3 11h16q5 0 5-4t-4-3M3 17h23q4 0 4 4t-4 4M3 23h11q4 0 4 3t-3 3" />
        </g>
      }
    }
  </svg>`,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
    }
  `,
})
export class FactSign {
  readonly fact = input.required<Fact>();
}
