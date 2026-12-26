import { Component, input } from '@angular/core';

/** What races along a time track: each game sends the thing its own time runs out on. */
export type TimeFigureKind =
  | 'alarm'
  | 'ant'
  | 'balloon'
  | 'bell'
  | 'worm'
  | 'firefly'
  | 'bubble'
  | 'candle'
  | 'cloud'
  | 'comet'
  | 'flame'
  | 'gull'
  | 'heron'
  | 'monster'
  | 'moon'
  | 'sand'
  | 'snail'
  | 'snow'
  | 'steps'
  | 'storm'
  | 'sun'
  | 'torch'
  | 'train'
  | 'wave'
  | 'wind'
  | 'yawn'
  | 'shark';

/** A figure of `ui-time-track`, 40 x 40, looking to the right. Decoration: the track speaks. */
@Component({
  selector: 'ui-time-figure',
  template: `<svg viewBox="0 0 40 40" aria-hidden="true">
    @switch (kind()) {
      @case ('alarm') {
        <g class="legs">
          <path d="M14 31l-4 6M25 31l5 6" />
        </g>
        <path d="M20 3v5" stroke="#7a1f33" stroke-width="3" stroke-linecap="round" />
        <path d="M4 12a7 7 0 0 1 11-6zM36 12a7 7 0 0 0-11-6z" fill="#ffd257" />
        <circle cx="20" cy="21" r="14" fill="#ef5a72" />
        <circle cx="20" cy="21" r="10.500" fill="#fff8e8" />
        <circle cx="19" cy="18.500" r="1.900" fill="#2a2140" />
        <circle cx="26.500" cy="18.500" r="1.900" fill="#2a2140" />
        <path class="smile" d="M19 24.500q4 3.500 8 0" />
      }
      @case ('ant') {
        <g class="legs">
          <path d="M13 26l-4 8M20 27v8M26 26l4 8" />
          <path d="M30 14q1-7 6-8M27 13q0-6 4-9" />
        </g>
        <ellipse cx="10" cy="22" rx="8" ry="6.5" fill="#4a3026" />
        <ellipse cx="20" cy="22" rx="5.5" ry="4.8" fill="#6a4636" />
        <circle cx="29" cy="18" r="7.5" fill="#4a3026" />
        <circle cx="31.5" cy="16.5" r="2.6" fill="#fff" />
        <circle cx="32.4" cy="16.6" r="1.3" fill="#1d1420" />
        <path class="smile" d="M29 21.5q3 2 5-.5" />
      }
      @case ('balloon') {
        <path
          d="M20 3c9 0 13 6 13 13 0 8-7 12-9 16h-8C14 28 7 24 7 16 7 9 11 3 20 3z"
          fill="#e2526e"
        />
        <path d="M20 3c4 0 6 6 6 13 0 8-3 12-4 16h-4c-1-4-4-8-4-16 0-7 2-13 6-13z" fill="#ffd86b" />
        <path d="M16 32l1 3M24 32l-1 3" stroke="#7c5128" stroke-width="1.5" />
        <path d="M15 34h10v3q0 2-2 2h-6q-2 0-2-2z" fill="#b57a3c" />
      }
      @case ('firefly') {
        <g class="gust">
          <circle cx="9" cy="25" r="8.500" fill="#fff2a8" opacity=".7" />
          <ellipse cx="11" cy="24" rx="6.500" ry="5.500" fill="#ffd23e" />
          <ellipse cx="17" cy="11" rx="8" ry="4.500" fill="#dff6ff" transform="rotate(38 17 11)" />
          <ellipse cx="18.500" cy="21" rx="6.500" ry="5.800" fill="#5b4a86" />
          <circle cx="28" cy="18" r="8.500" fill="#7a68ad" />
          <circle cx="31.500" cy="17" r="3.200" fill="#fff" stroke="#3a2a55" stroke-width="1.500" />
          <circle cx="32.500" cy="17.200" r="1.400" fill="#2a2140" />
          <path
            d="M26 10l-2-6M30 9.500l2-5.500"
            fill="none"
            stroke="#5b4a86"
            stroke-width="2"
            stroke-linecap="round"
          />
          <path class="mouth" d="M28 22.500q2.500 2 5 0" />
        </g>
      }
      @case ('worm') {
        <g class="gust">
          <circle cx="8" cy="29" r="5.500" fill="#5c9a35" />
          <circle cx="14.500" cy="25.500" r="6.500" fill="#7cc04b" />
          <path
            d="M20 10l-3-6M28 10l3-6"
            stroke="#4d8a2c"
            stroke-width="2.200"
            stroke-linecap="round"
          />
          <circle cx="24" cy="19" r="10.500" fill="#8fd05a" />
          <circle cx="20.500" cy="17.500" r="4" fill="#fff" stroke="#3a2a55" stroke-width="1.700" />
          <circle cx="29" cy="17.500" r="4" fill="#fff" stroke="#3a2a55" stroke-width="1.700" />
          <circle cx="21.500" cy="17.800" r="1.600" fill="#2a2140" />
          <circle cx="30" cy="17.800" r="1.600" fill="#2a2140" />
          <path class="mouth" d="M21.500 24.500q3.500 2.800 7 0" />
        </g>
      }
      @case ('bell') {
        <g class="gust">
          <path d="M20 3v5" stroke="#8a5a00" stroke-width="4" stroke-linecap="round" />
          <circle cx="20" cy="34" r="4.500" fill="#a86a12" />
          <path d="M6 32q4-4 4-12a10 10 0 0 1 20 0q0 8 4 12z" fill="#ffc93d" />
          <path d="M5 31h30v3H5z" fill="#e09a14" />
          <circle cx="17.500" cy="20" r="1.900" fill="#2a2140" />
          <circle cx="25.500" cy="20" r="1.900" fill="#2a2140" />
          <path class="mouth" d="M17.500 25q4 3.500 8 0" />
        </g>
      }
      @case ('bubble') {
        <path d="M6 22h28q0 14-9 15H15Q6 36 6 22z" fill="#3b3350" />
        <path d="M3 21h34" stroke="#574c74" stroke-width="4" stroke-linecap="round" />
        <circle cx="13" cy="15" r="5" fill="#9b7bd8" />
        <circle cx="22" cy="11" r="6.5" fill="#b79cf0" />
        <circle cx="29" cy="16" r="4" fill="#9b7bd8" />
        <circle cx="20" cy="8.5" r="1.8" fill="#fff" />
      }
      @case ('shark') {
        <path d="M11 25Q13 9 24 4q-2 12 9 21z" fill="#5d7fa8" />
        <path d="M24 4q-2 12 9 21h-6Q20 15 24 4z" fill="#46658c" />
        <path
          d="M2 27q4.500-5 9 0t9 0 9 0 9 0v8H2z"
          fill="#4db4e2"
          stroke="#2583bd"
          stroke-width="2"
          stroke-linejoin="round"
        />
      }
      @case ('candle') {
        <path d="M13 20q7-3 14 0v14H13z" fill="#fff3d6" />
        <path d="M13 20q7 5 14 0v5q-2 4-4 0-2 5-5 0-3 3-5-1z" fill="#ffd9a0" />
        <path class="flick" d="M20 2q8 8 5 14-5 5-10 0Q12 9 20 2z" fill="#ff9b2e" />
        <path class="flick" d="M20 9q4 4 2 7-2 2-4 0-2-3 2-7z" fill="#fff2a8" />
        <path d="M8 34h24v3H8z" fill="#c98b2b" />
      }
      @case ('cloud') {
        <g fill="#7d8fb0">
          <circle cx="13" cy="19" r="8" />
          <circle cx="23" cy="15" r="10" />
          <circle cx="31" cy="21" r="7" />
          <rect x="7" y="18" width="30" height="10" rx="5" />
        </g>
        <g class="drops" stroke="#4aa3e8" stroke-width="3" stroke-linecap="round">
          <path d="M14 32l-1 4M22 31l-1 5M30 32l-1 4" />
        </g>
        <path
          d="M17 19l3 1.5M29 19l-3 1.5"
          stroke="#1d2a48"
          stroke-width="2"
          stroke-linecap="round"
        />
        <circle cx="19" cy="22" r="1.6" fill="#1d2a48" />
        <circle cx="27" cy="22" r="1.6" fill="#1d2a48" />
      }
      @case ('comet') {
        <path d="M2 14q12 3 20 6-9 3-20 8 7-7 0-14z" fill="#ffd86b" />
        <path d="M27 6l3.6 8.4 9 .8-6.8 6 2 8.8-7.8-4.7-7.8 4.7 2-8.8-6.8-6 9-.8z" fill="#ffb52e" />
        <circle cx="25" cy="18.5" r="1.5" fill="#5a3a00" />
        <circle cx="30" cy="18.5" r="1.5" fill="#5a3a00" />
      }
      @case ('flame') {
        <path
          class="flick"
          d="M20 1q3 8 9 13 6 7 2 16-4 8-11 8T9 30q-4-9 3-16 2 4 4 4-1-9 4-17z"
          fill="#f2582c"
        />
        <path class="flick" d="M20 15q7 7 6 14-1 7-6 7t-6-6q-1-6 6-15z" fill="#ffb52e" />
        <circle cx="17" cy="28" r="1.7" fill="#5a1d00" />
        <circle cx="23" cy="28" r="1.7" fill="#5a1d00" />
      }
      @case ('gull') {
        <path class="flick" d="M17 20Q10 4 1 7q3 10 12 17z" fill="#8fa3b8" />
        <path d="M5 25l-4 4 9 1z" fill="#8fa3b8" />
        <path d="M6 27q4-9 15-9 4-7 10-5 5 2 4 8-3 11-16 11-9 0-13-5z" fill="#fff" />
        <path class="flick" d="M22 21Q21 3 9 1q-1 13 7 21z" fill="#c3d0dd" />
        <path d="M34 15l6 3-6 3z" fill="#f2a03d" />
        <circle cx="30.5" cy="16.5" r="1.6" fill="#1d2a48" />
      }
      @case ('heron') {
        <path d="M12 30l-9 5M15 31l-8 6" stroke="#e08a2e" stroke-width="2" fill="none" />
        <ellipse cx="15" cy="25" rx="11" ry="6" fill="#8fa8c4" />
        <path d="M23 24q8-2 5-9 0-5 5-5" stroke="#8fa8c4" stroke-width="4" fill="none" />
        <circle cx="32" cy="10" r="4.4" fill="#a9bed6" />
        <path d="M35 8l10 3-10 2.6z" fill="#f2a03d" />
        <path d="M29 7q-6-4-9-1" stroke="#33475f" stroke-width="2.2" fill="none" />
        <circle cx="33" cy="9.4" r="1.2" fill="#0f1a3a" />
        <path class="flick" d="M22 24Q18 4 2 4q2 14 10 21z" fill="#5f7ca3" />
      }
      @case ('monster') {
        <path d="M8 15Q1 13 2 4q3 6 11 6zM32 15q7-2 6-11-3 6-11 6z" fill="#efe2c4" />
        <path d="M13 34l-3 5h7zM27 34l-4 5h7z" fill="#a82a24" />
        <path
          d="M33.0 22.0L36.7 25.9L31.9 27.3L33.7 32.4L28.7 31.7L28.3 37.1L24.0 34.4L21.4 39.1L18.6 34.9L14.3 38.2L13.5 33.3L8.2 34.5L9.5 29.6L4.1 28.7L7.3 24.7L2.8 21.6L7.3 19.3L4.4 14.7L9.5 14.4L8.8 9.0L13.5 10.7L15.0 5.5L18.6 9.1L22.2 4.9L24.0 9.6L28.9 7.3L28.7 12.3L34.1 12.2L31.9 16.7L36.9 18.8z"
          fill="#d63f31"
        />
        <path
          d="M29.8 25.0L31.3 28.8L27.8 29.6L27.4 33.6L24.0 32.6L21.8 36.0L19.3 33.5L15.8 35.4L14.7 31.9L10.8 31.9L11.4 28.3L7.8 26.4L10.0 23.5L7.7 20.2L10.9 18.6L10.4 14.6L13.9 14.7L15.2 10.9L18.3 12.6L21.2 10.0L23.1 13.0L26.9 12.0L27.2 15.7L31.0 16.6L29.6 20.0L32.6 22.7z"
          fill="#ee6248"
        />
        <circle cx="15.500" cy="18" r="4" fill="#fff" />
        <circle cx="25.500" cy="18" r="4" fill="#fff" />
        <circle cx="17" cy="18.500" r="1.900" fill="#26121a" />
        <circle cx="27" cy="18.500" r="1.900" fill="#26121a" />
        <path
          d="M10 13.500l8 2M31 13.500l-8 2"
          stroke="#8d1f1b"
          stroke-width="2.400"
          stroke-linecap="round"
        />
        <path class="flick" d="M12.500 25.500h16q-1 6.500-8 6.500t-8-6.500z" fill="#5a0f1c" />
        <path d="M15 32v-4.500l2.500 4.500zM26 32v-4.500l-2.500 4.500z" fill="#fff" />
      }
      @case ('moon') {
        <path d="M25 3a17 17 0 1 0 12 25A15 15 0 0 1 25 3z" fill="#f6d878" />
        <path
          d="M13 22q3 3 6 0"
          stroke="#7a5a10"
          stroke-width="2"
          fill="none"
          stroke-linecap="round"
        />
        <path
          d="M28 8h7l-7 8h7"
          stroke="#fff"
          stroke-width="2.6"
          fill="none"
          stroke-linejoin="round"
        />
      }
      @case ('sand') {
        <path d="M9 3h22M9 37h22" stroke="#a06a2c" stroke-width="4" stroke-linecap="round" />
        <path d="M12 5h16q0 10-6 15 6 5 6 15H12q0-10 6-15-6-5-6-15z" fill="#e9f4fb" />
        <path d="M14 12h12q-2 5-6 8-4-3-6-8zM13 35q1-6 7-8 6 2 7 8z" fill="#f2b544" />
        <path d="M20 19v10" stroke="#f2b544" stroke-width="2" />
      }
      @case ('snail') {
        <path
          d="M3 34q10-3 20-3 6-1 7-11 0-5 4-5 5 0 4 8-1 11-9 11z"
          fill="#f4c98a"
          stroke="#8a5a2c"
          stroke-width="1.5"
          stroke-linejoin="round"
        />
        <path class="legs" d="M33 15l-2-8M36 15l2-8" stroke="#8a5a2c" />
        <circle cx="31" cy="7" r="2" fill="#1d1420" />
        <circle cx="38" cy="7" r="2" fill="#1d1420" />
        <circle cx="16" cy="20" r="12" fill="#c9708f" stroke="#7a2f52" stroke-width="1.5" />
        <path
          d="M16 20q3-3 5 0t-2 6-9-1 1-12 13 2"
          fill="none"
          stroke="#7a2f52"
          stroke-width="2.4"
          stroke-linecap="round"
        />
      }
      @case ('snow') {
        <g fill="#d5e3f5">
          <circle cx="13" cy="17" r="8" />
          <circle cx="23" cy="13" r="10" />
          <circle cx="31" cy="19" r="7" />
          <rect x="7" y="16" width="30" height="10" rx="5" />
        </g>
        <g class="drops" fill="#fff" stroke="#8fb4dd">
          <circle cx="12" cy="32" r="2.6" />
          <circle cx="21" cy="34" r="2.6" />
          <circle cx="30" cy="32" r="2.6" />
        </g>
        <circle cx="19" cy="19" r="1.6" fill="#31507c" />
        <circle cx="27" cy="19" r="1.6" fill="#31507c" />
      }
      @case ('steps') {
        <path d="M10 9h9l3 14 10 3q5 2 4 8H10z" fill="#c2552f" />
        <path d="M8 34h29v4H8z" fill="#5b2c1a" />
        <path d="M21 17l4-2M22 21l4-2" stroke="#ffe9c9" stroke-width="2" stroke-linecap="round" />
        <path
          class="gust"
          d="M1 15h6M0 22h6M1 29h5"
          stroke="#fff"
          stroke-width="2.4"
          stroke-linecap="round"
        />
      }
      @case ('storm') {
        <g class="gust">
          <path
            d="M4 6q16-5 32 0-2 5-7 7 2 4-3 7 1 4-3 6 0 5-5 11-2-6-1-11-5-1-4-6-5-2-3-7-5-2-6-7z"
            fill="#d9a45e"
          />
          <path
            d="M7 9q13 4 26 0M13 17q7 3 14 0M16 25q4 2 8 0"
            fill="none"
            stroke="#a5673a"
            stroke-width="2.5"
            stroke-linecap="round"
          />
        </g>
        <circle cx="16" cy="13" r="2" fill="#3a2a20" />
        <circle cx="24" cy="13" r="2" fill="#3a2a20" />
      }
      @case ('sun') {
        <g class="flick" stroke="#f0962b" stroke-width="3.500" stroke-linecap="round">
          <path
            d="M20 2v4M20 34v4M2 20h4M34 20h4M7.300 7.300l2.800 2.800M29.900 29.900l2.800 2.800"
          />
          <path d="M32.700 7.300l-2.800 2.800M10.100 29.900l-2.800 2.800" />
        </g>
        <circle cx="20" cy="20" r="11.500" fill="#ffd23e" />
        <circle cx="17.500" cy="18.500" r="1.900" fill="#5a3a10" />
        <circle cx="25.500" cy="18.500" r="1.900" fill="#5a3a10" />
        <path class="mouth" d="M17.500 23.500q4 3.500 8 0" />
      }
      @case ('torch') {
        @if (!out()) {
          <path class="flick" d="M27 12l12-8v32l-12-8z" fill="#ffe27a" opacity="0.8" />
        }
        <path d="M3 15h13v10H3z" fill="#4a5072" />
        <path d="M15 14l8-4h4v20h-4l-8-4z" fill="#ff9331" />
        <path d="M25 9h3v22h-3z" [attr.fill]="out() ? '#8b91a8' : '#fff3bd'" />
        <circle cx="11" cy="17.500" r="1.700" fill="#fff" />
        <circle cx="19.500" cy="18" r="1.800" fill="#2a2140" />
        <path class="smile" d="M17 23.500q2.500 2 5 0" />
      }
      @case ('train') {
        <path d="M3 15h13v17H3z" fill="#c33a4c" />
        <path d="M6 18h7v6H6z" fill="#d8f0ff" />
        <path d="M16 20h17q4 0 4 6v6H16z" fill="#2f8f63" />
        <path d="M27 11h6v9h-6z" fill="#27455e" />
        <path d="M2 12h16v4H2z" fill="#7c2130" />
        <g fill="#27455e" stroke="#f6d878" stroke-width="2">
          <circle cx="9" cy="33" r="4.4" />
          <circle cx="20" cy="33" r="4.4" />
          <circle cx="31" cy="33" r="4.4" />
        </g>
        <g class="gust" fill="#fff">
          <circle cx="27" cy="6" r="3.4" />
          <circle cx="20" cy="4" r="2.6" />
        </g>
      }
      @case ('wave') {
        <path d="M2 36Q2 12 21 7q14-3 16 9-7-5-11 0-4 6 5 9 3 6 8 11z" fill="#2f8fd0" />
        <path d="M8 36q0-16 14-20-4 9 5 13 3 4 6 7z" fill="#7ccaf0" />
        <g fill="#fff">
          <circle cx="35" cy="17" r="3.4" />
          <circle cx="29" cy="12" r="3" />
          <circle cx="37" cy="23" r="2" />
        </g>
      }
      @case ('wind') {
        <g class="gust" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round">
          <path d="M3 14h20q7 0 7-5t-5-5-5 4" />
          <path d="M3 22h28q6 0 6 6t-6 5-5-4" />
          <path d="M6 30h12" />
        </g>
      }
      @case ('yawn') {
        <circle cx="20" cy="21" r="16" fill="#f2b36b" />
        <path
          d="M9 17q3 3 7 0M24 17q3 3 7 0"
          stroke="#5b2c1a"
          stroke-width="2.4"
          fill="none"
          stroke-linecap="round"
        />
        <ellipse class="flick" cx="20" cy="28" rx="5.5" ry="6.5" fill="#6d1f2b" />
        <path
          d="M31 3h6l-6 7h6"
          stroke="#fff"
          stroke-width="2.4"
          fill="none"
          stroke-linejoin="round"
        />
      }
    }
  </svg>`,
  host: { '[class.is-out]': 'out()' },
  styles: `
    :host {
      display: block;
    }
    :host(.is-out) .flick {
      filter: grayscale(1) brightness(0.8);
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    .legs,
    .smile {
      fill: none;
      stroke: #4a3026;
      stroke-width: 2.4;
      stroke-linecap: round;
    }
    .smile {
      stroke: #f1c9b2;
      stroke-width: 1.6;
    }
    .mouth {
      fill: none;
      stroke: #2a2140;
      stroke-width: 1.8;
      stroke-linecap: round;
    }
    .flick {
      transform-box: fill-box;
      transform-origin: 50% 100%;
    }
    @media (prefers-reduced-motion: no-preference) {
      .flick {
        animation: figure-flick 0.45s ease-in-out infinite alternate;
      }
      .gust {
        animation: figure-gust 0.6s ease-in-out infinite alternate;
      }
      .drops {
        animation: figure-drops 0.5s linear infinite;
      }
    }
    :host-context(.calm-motion) .flick,
    :host-context(.calm-motion) .gust,
    :host-context(.calm-motion) .drops {
      animation: none;
    }
    @keyframes figure-flick {
      to {
        transform: scale(0.88, 1.1);
      }
    }
    @keyframes figure-gust {
      to {
        transform: translateX(-3px);
      }
    }
    @keyframes figure-drops {
      from {
        transform: translateY(-3px);
      }
      to {
        transform: translateY(3px);
      }
    }
  `,
})
export class TimeFigure {
  readonly kind = input.required<TimeFigureKind>();
  /** The time is up: a flame or a candle has burnt out and smokes. */
  readonly out = input(false);
}
