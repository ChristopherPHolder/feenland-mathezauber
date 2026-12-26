import { Component, computed, input } from '@angular/core';
import type { SpriteId } from './duel';
import type { FarSpriteId } from '../../shared/three/sprites/sprite-looks';
import { FAR_BACKDROPS } from './duel-backdrop-shapes';
import { DUEL_PLACES } from './duel-places';

/**
 * The sprite's home as a flat picture, in the colours of the 3D arena: for devices without
 * WebGL, for the tests and behind the start screen's film. It covers its box from the floor up.
 */
@Component({
  selector: 'app-duel-backdrop',
  host: { 'aria-hidden': 'true', '[style.background]': 'sky()' },
  template: `
    <svg viewBox="0 0 400 262" preserveAspectRatio="xMidYMax slice">
      @switch (sprite()) {
        @case ('pebble') {
          <path d="M0 96h52v20h46v22h40v66H0ZM400 80h-60v26h-44v24h-36v74h140Z" fill="#c99559" />
          <path d="M0 130h34v22h44v52H0ZM400 122h-42v24h-50v58h92Z" fill="#e5bd84" />
          <path d="M262 206V104M282 110l-76-10" stroke="#8a5f3c" stroke-width="6" />
          <path d="M212 102v26" stroke="#5c4a3c" stroke-width="2" />
          <rect x="199" y="126" width="26" height="22" rx="3" fill="#f0dcb2" />
          <path d="M84 182h46l-6 22H90Z" fill="#a0693c" />
          <path d="M88 182l8-13 12 4 10-7 10 16Z" fill="#a7a3ad" />
          <g fill="#4c4452">
            <circle cx="96" cy="207" r="6" />
            <circle cx="118" cy="207" r="6" />
          </g>
        }
        @case ('puddle') {
          <path d="M0 176q70-52 150-14t140-10 110 16v40H0Z" fill="#7cc6a0" />
          <ellipse cx="205" cy="206" rx="196" ry="30" fill="#5bb6de" />
          <ellipse cx="214" cy="204" rx="150" ry="18" fill="#86d3ec" />
          <g fill="#3f9a5c">
            <ellipse cx="150" cy="200" rx="18" ry="5" />
            <ellipse cx="262" cy="208" rx="20" ry="6" />
            <ellipse cx="304" cy="194" rx="14" ry="4" />
          </g>
          <g fill="#ff9fc4">
            <path d="M262 206q-12-6-8-14 8 2 8 6 0-8 6-10 4 6 1 10 4-4 8-3 2 8-9 11Z" />
          </g>
          <path
            d="M40 214v-70M52 214v-54M28 214v-48M362 214v-62M374 214v-78M350 214v-46"
            stroke="#4f9a56"
            stroke-width="4"
          />
          <g fill="#8a5a34">
            <rect x="37" y="132" width="7" height="20" rx="3" />
            <rect x="49" y="148" width="7" height="18" rx="3" />
            <rect x="359" y="140" width="7" height="20" rx="3" />
            <rect x="371" y="124" width="7" height="22" rx="3" />
          </g>
        }
        @case ('bramble') {
          <path
            d="M0 104q22-16 44 0 22-16 44 0 22-14 42 2 16 10 16 26v82H0ZM400 104q-22-16-44 0-22-16-44 0-22-14-42 2-16 10-16 26v82h146Z"
            fill="#4b8f4c"
          />
          <path
            d="M152 214v-66a48 48 0 0 1 96 0v66"
            fill="none"
            stroke="#3f7f45"
            stroke-width="18"
          />
          <path
            d="M20 214a42 42 0 0 1 84 0M298 214a44 44 0 0 1 88 0"
            fill="none"
            stroke="#5a7a35"
            stroke-width="7"
          />
          @for (rose of roses; track $index) {
            <g [attr.transform]="rose">
              <circle r="12" fill="#ff8fb0" />
              <circle r="7" fill="#e0415e" />
              <circle r="3" fill="#ffc4dc" />
            </g>
          }
        }
        @case ('gusty') {
          <g fill="#fff">
            <ellipse cx="70" cy="190" rx="74" ry="24" />
            <ellipse cx="190" cy="196" rx="90" ry="20" />
            <ellipse cx="96" cy="60" rx="38" ry="12" />
            <ellipse cx="120" cy="52" rx="24" ry="13" />
          </g>
          <path d="M0 196q70-34 160 4 90-52 240-6v30H0Z" fill="#9cc65f" />
          <path d="M296 196l8-84h20l8 84Z" fill="#fff4e0" />
          <path d="M300 114a14 14 0 0 1 28 0Z" fill="#e06a5c" />
          <g class="sails">
            <path
              d="M314 116l44-30M314 116l30 44M314 116l-44 30M314 116l-30-44"
              stroke="#8a5f3c"
              stroke-width="3"
            />
            <path
              d="m320 102 32-22 6 9-32 22ZM328 122l22 32-9 6-22-32ZM308 130l-32 22-6-9 32-22ZM300 110l-22-32 9-6 22 32Z"
              fill="#fffefc"
            />
          </g>
          <path d="m76 92 18 22-10 26-18-26Z" fill="#ff6f91" />
          <path d="M84 140q-10 20 8 30t0 30" fill="none" stroke="#ffd43f" stroke-width="2" />
        }
        @case ('cinder') {
          <path d="M60 214 142 84h30l84 130Z" fill="#4e2f3c" />
          <path d="M142 84h30l-6 14 10 26-8 40-8-46-6-12-6 34-6-34Z" fill="#ff7a2f" />
          <g fill="#a87480">
            <circle cx="166" cy="64" r="16" />
            <circle cx="186" cy="42" r="22" />
            <circle cx="214" cy="18" r="28" />
          </g>
          <path
            d="m0 214 22-74 24 74ZM36 214l18-46 20 46ZM400 214l-24-86-26 86ZM360 214l-20-54-20 54Z"
            fill="#432836"
          />
          <path d="M0 202q90-14 190 0t210-4v16H0Z" fill="#ff6a1f" />
          <path d="M0 206q90-10 190 0t210-4v6H0Z" fill="#ffc54a" />
        }
        @case ('moth') {
          <path d="M260 40a22 22 0 1 0 20 34 26 26 0 0 1-20-34Z" fill="#fff0c4" />
          <g fill="#e9dff2">
            <rect x="44" y="120" width="16" height="94" rx="6" />
            <rect x="96" y="160" width="11" height="54" rx="5" />
            <rect x="338" y="112" width="18" height="102" rx="6" />
            <rect x="290" y="158" width="11" height="56" rx="5" />
          </g>
          <path d="M6 126a46 40 0 0 1 92 0Z" fill="#c86adf" />
          <path d="M72 164a29 26 0 0 1 58 0Z" fill="#5fc4d8" />
          <path d="M296 118a51 44 0 0 1 102 0Z" fill="#8a7cf0" />
          <path d="M266 162a29 26 0 0 1 58 0Z" fill="#ff8cbf" />
          <path d="M94 104q100 60 206 0" fill="none" stroke="#3a2d6b" stroke-width="2" />
          <g fill="#ffe08a">
            <ellipse cx="146" cy="136" rx="9" ry="11" />
            <ellipse cx="196" cy="146" rx="9" ry="11" />
            <ellipse cx="248" cy="137" rx="9" ry="11" />
          </g>
        }
        @case ('frost') {
          <path
            d="M20 70q90-44 180-8t190-20v18q-100 36-190 16T20 92Z"
            fill="#7df0c0"
            opacity=".45"
          />
          <path
            d="M40 44q100-30 180 0t170-22v12q-90 34-170 18T40 58Z"
            fill="#c8a0ff"
            opacity=".45"
          />
          <path d="M0 176q80-40 170-6t230-10v54H0Z" fill="#cfe8f6" />
          <path
            d="m24 214 14-84 16 84ZM58 214l10-52 12 52ZM376 214l-16-92-14 92ZM340 214l-10-56-12 56Z"
            fill="#9fdcf2"
          />
          <path d="m38 130 16 84H40ZM360 122l16 92h-14Z" fill="#7cc4e6" />
          <path d="M164 214a38 36 0 0 1 76 0Z" fill="#fff" />
          <path d="M190 214v-10a12 12 0 0 1 24 0v10Z" fill="#3f78b8" />
        }
        @case ('grumble') {
          <g fill="#524e80">
            <ellipse cx="80" cy="34" rx="70" ry="20" />
            <ellipse cx="300" cy="28" rx="90" ry="22" />
          </g>
          <path
            d="M34 214V96h14v-12h12v12h12v-12h12v12h14v46h14v-12h16v12h16v-12h20v12h72v-12h20v12h16v-12h16v12h14V96h14v-12h12v12h12v-12h12v12h14v118Z"
            fill="#6f6c96"
          />
          <path d="m30 84 36-44 36 44ZM298 84l36-44 36 44Z" fill="#4a3a86" />
          <path d="M176 214v-34a24 24 0 0 1 48 0v34Z" fill="#2b2850" />
          <path d="M134 146h22v38l-11-9-11 9ZM244 146h22v38l-11-9-11 9Z" fill="#8a4fc0" />
          <g fill="#ffd97a">
            <circle cx="66" cy="112" r="5" />
            <circle cx="334" cy="112" r="5" />
          </g>
        }
      }
      @for (shape of far(); track $index) {
        @if (shape[2]; as width) {
          <path
            class="line"
            [attr.d]="shape[1]"
            [attr.stroke]="shape[0]"
            [attr.stroke-width]="width"
          />
        } @else {
          <path [attr.d]="shape[1]" [attr.fill]="shape[0]" />
        }
      }
      <path d="M-200 206q400-14 800 0v120h-800Z" [attr.fill]="place().ground" />
      <ellipse cx="200" cy="232" rx="186" ry="20" [attr.fill]="place().floor" />
    </svg>
  `,
  styles: `
    :host {
      display: block;
      overflow: hidden;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .line {
      fill: none;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    @media (prefers-reduced-motion: no-preference) {
      .sails {
        transform-origin: 314px 116px;
        animation: turn 9s linear infinite;
      }
    }
    @keyframes turn {
      to {
        transform: rotate(-360deg);
      }
    }
    :host-context(.calm-motion) .sails {
      animation: none;
    }
  `,
})
export class DuelBackdrop {
  readonly sprite = input.required<SpriteId>();
  protected readonly place = computed(() => DUEL_PLACES[this.sprite()]);
  /** The homes of the later sprites are lists of shapes. */
  protected readonly far = computed(() => {
    const id = this.sprite();
    return id in FAR_BACKDROPS ? FAR_BACKDROPS[id as FarSpriteId] : [];
  });
  protected readonly sky = computed(() => {
    const [top, middle, low] = this.place().sky;
    return `linear-gradient(${top}, ${middle} 45%, ${low} 75%)`;
  });
  protected readonly roses = [
    [34, 174],
    [94, 184],
    [148, 148],
    [200, 100],
    [252, 148],
    [308, 182],
    [374, 172],
  ].map(([x, y]) => `translate(${x} ${y})`);
}
