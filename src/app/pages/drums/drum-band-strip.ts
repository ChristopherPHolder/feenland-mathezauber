import { Component, computed, inject, input } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { BandExtra, EXTRA_IDS, nextExtra } from './drum-band';
import { drumText, DrumMessageKey } from './drum-messages';

const NAMES: Readonly<Record<BandExtra, DrumMessageKey>> = {
  cricket: 'extraCricket',
  snail: 'extraSnail',
  woodpecker: 'extraWoodpecker',
  squirrel: 'extraSquirrel',
  fireflies: 'extraFireflies',
  owl: 'extraOwl',
  hare: 'extraHare',
  mole: 'extraMole',
};

export function extraName(locale: Parameters<typeof drumText>[0], extra: BandExtra) {
  return drumText(locale, NAMES[extra]);
}

/** A round portrait of one band extra; `away` shows only its shadow until it joins. */
@Component({
  selector: 'app-drum-band-icon',
  template: `
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <circle class="disc" cx="24" cy="24" r="23" />
      <g class="figure">
        @switch (extra()) {
          @case ('cricket') {
            <path
              d="M11 21Q6 12 2 13M13 20.5Q12 11 8 9"
              stroke="#3d7a30"
              stroke-width="1.4"
              fill="none"
            />
            <ellipse cx="24" cy="29" rx="11" ry="6" fill="#5fbf4a" />
            <path
              d="M30 27L38 17L41 34"
              stroke="#3d8a2e"
              stroke-width="2.6"
              fill="none"
              stroke-linejoin="round"
            />
            <path d="M18 34l-2 6M25 35v6" stroke="#3d7a30" stroke-width="1.6" />
            <circle cx="13" cy="26" r="5.5" fill="#6fd35a" />
            <circle cx="11.5" cy="24.5" r="1.5" fill="#16202b" />
            <ellipse cx="22" cy="18" rx="4" ry="5.5" fill="#c4743a" transform="rotate(-30 22 18)" />
            <path d="M25 14L33 6" stroke="#6b3a17" stroke-width="1.6" />
            <path d="M14 9L31 22" stroke="#f1e2c0" stroke-width="1.3" />
          }
          @case ('snail') {
            <path d="M38 8L44 19H32Z" stroke="#ffd23f" stroke-width="1.8" fill="none" />
            <path d="M6 37Q10 31 18 32H38Q42 32 42 37Z" fill="#e9c9a0" />
            <path d="M10 32L7 23M13 32V23" stroke="#e9c9a0" stroke-width="2" />
            <circle cx="7" cy="22.5" r="1.8" fill="#2b2233" />
            <circle cx="13" cy="22.5" r="1.8" fill="#2b2233" />
            <circle cx="28" cy="25" r="10" fill="#f08a4b" />
            <path
              d="M28 19a6 6 0 1 1-6 6a4 4 0 1 1 4 4a2 2 0 1 1-2-2"
              stroke="#a8471f"
              stroke-width="1.6"
              fill="none"
            />
          }
          @case ('woodpecker') {
            <rect x="28" y="23" width="12" height="20" rx="2" fill="#8a5a35" />
            <ellipse cx="34" cy="23" rx="6" ry="2" fill="#c69c6d" />
            <path d="M16 37L12 44L19 40Z" fill="#2a2a33" />
            <ellipse cx="20" cy="29" rx="7" ry="11" fill="#2a2a33" />
            <ellipse cx="22" cy="31" rx="4" ry="7" fill="#f4f1ea" />
            <circle cx="22" cy="15" r="6" fill="#2a2a33" />
            <path d="M16.5 13Q20 6 26.5 10Q24 12 22 12Z" fill="#e0453a" />
            <circle cx="23" cy="16" r="2.6" fill="#f4f1ea" />
            <circle cx="24" cy="14" r="1.2" fill="#111" />
            <path d="M27 15L35 16L27 18Z" fill="#e7b53c" />
            <path d="M38 14l2-2M41 18l3-1" stroke="#ffe27a" stroke-width="1.6" />
          }
          @case ('squirrel') {
            <path d="M30 41Q44 39 42 25Q40 13 31 15Q38 19 35 27Q32 33 28 35Z" fill="#c9692e" />
            <ellipse cx="22" cy="32" rx="8" ry="9" fill="#e08a45" />
            <ellipse cx="20" cy="34" rx="4.5" ry="6" fill="#f6d2a8" />
            <path d="M16 14L15 7L20 12ZM22 13L24 7L26 13Z" fill="#c9692e" />
            <circle cx="20" cy="19" r="6.5" fill="#e08a45" />
            <circle cx="18" cy="18" r="1.3" fill="#1b1410" />
            <circle cx="14.5" cy="20" r="1" fill="#3a2418" />
            <path d="M11 31L15 35M11.5 38L16 37" stroke="#8a5a35" stroke-width="2" />
            <circle cx="9" cy="28" r="3.6" fill="#ffd23f" />
            <circle cx="9" cy="39" r="3.6" fill="#ff7ab8" />
          }
          @case ('fireflies') {
            <path d="M4 14Q24 26 44 14" stroke="#c9b2ff" stroke-width="1" fill="none" />
            <circle class="glow" cx="12" cy="18" r="7" fill="#ffe58a" opacity="0.3" />
            <circle class="glow" cx="24" cy="20" r="7" fill="#ffe58a" opacity="0.3" />
            <circle class="glow" cx="36" cy="18" r="7" fill="#ffe58a" opacity="0.3" />
            <circle cx="12" cy="19.5" r="3.6" fill="#fff1a8" />
            <circle cx="24" cy="21.5" r="3.6" fill="#ffd36b" />
            <circle cx="36" cy="19.5" r="3.6" fill="#fff1a8" />
            <circle cx="16" cy="34" r="2" fill="#d9ff8a" />
            <circle cx="30" cy="37" r="2" fill="#d9ff8a" />
            <circle cx="38" cy="30" r="1.6" fill="#d9ff8a" />
          }
          @case ('hare') {
            <path d="M18 20Q12 8 15 4Q21 6 23 19Z" fill="#b9a18a" />
            <path d="M18 17Q15 9 16 7Q19 9 20 17Z" fill="#e9a7a0" />
            <path d="M27 18Q34 8 41 12Q40 18 30 21Z" fill="#b9a18a" />
            <ellipse cx="23" cy="37" rx="9" ry="8" fill="#b9a18a" />
            <ellipse cx="22" cy="38" rx="5" ry="6" fill="#f1e6d6" />
            <circle cx="23" cy="24" r="8" fill="#b9a18a" />
            <ellipse cx="20" cy="27" rx="4.5" ry="3.5" fill="#f1e6d6" />
            <circle cx="17" cy="25.5" r="1.3" fill="#e07f78" />
            <circle cx="21" cy="22" r="1.5" fill="#1b1410" />
            <circle cx="36" cy="33" r="7" fill="#fff3d6" stroke="#c4743a" stroke-width="2.4" />
            <path
              d="M36 26v.1M42.5 31v.1M40 39v.1M32 39v.1M29.5 31v.1"
              stroke="#ffd23f"
              stroke-width="3.2"
              stroke-linecap="round"
            />
          }
          @case ('mole') {
            <ellipse cx="24" cy="33" rx="13" ry="11" fill="#5b5470" />
            <circle cx="24" cy="19" r="9" fill="#5b5470" />
            <ellipse cx="24" cy="23" rx="4.5" ry="3.6" fill="#746c8c" />
            <circle cx="24" cy="22" r="2.4" fill="#f0a3a0" />
            <circle cx="19.5" cy="17" r="3" fill="#f4f1ea" stroke="#ffd23f" stroke-width="1.2" />
            <circle cx="28.5" cy="17" r="3" fill="#f4f1ea" stroke="#ffd23f" stroke-width="1.2" />
            <circle cx="19.5" cy="17" r="1.1" fill="#1b1410" />
            <circle cx="28.5" cy="17" r="1.1" fill="#1b1410" />
            <path d="M16 29h16v10H16z" fill="#f7e3c4" />
            <path d="M19 29v10M24 29v10M29 29v10" stroke="#d8443f" stroke-width="1.6" />
            <path d="M11 28h5v12h-5zM32 28h5v12h-5z" fill="#d8443f" />
            <circle cx="10.5" cy="34" r="2.6" fill="#f0a3a0" />
            <circle cx="37.5" cy="34" r="2.6" fill="#f0a3a0" />
          }
          @case ('owl') {
            <path d="M13 19L12 10L19 16ZM35 19L36 10L29 16Z" fill="#8a6440" />
            <ellipse cx="24" cy="30" rx="12" ry="14" fill="#8a6440" />
            <ellipse cx="24" cy="34" rx="7.5" ry="9" fill="#d9b98a" />
            <circle cx="19" cy="22" r="5" fill="#f4ead2" />
            <circle cx="29" cy="22" r="5" fill="#f4ead2" />
            <circle cx="19" cy="22" r="2.4" fill="#1b1410" />
            <circle cx="29" cy="22" r="2.4" fill="#1b1410" />
            <path d="M22.5 26H25.5L24 30Z" fill="#e7b53c" />
            <ellipse cx="34" cy="34" rx="3.5" ry="6" fill="#6b4a2f" transform="rotate(-35 34 34)" />
            <path d="M34 35L44 25" stroke="#f4f1ea" stroke-width="1.8" stroke-linecap="round" />
          }
        }
      </g>
    </svg>
  `,
  styles: `
    :host {
      display: block;
      aspect-ratio: 1;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .disc {
      fill: #2b2466;
      stroke: #ffd23f;
      stroke-width: 2;
    }
    :host(.away) .disc {
      fill: #e6e1f5;
      stroke: #8f86b8;
      stroke-dasharray: 4 3;
    }
    :host(.away) .figure {
      filter: brightness(0);
      opacity: 0.28;
    }
  `,
  host: { '[class.away]': 'away()' },
})
export class DrumBandIcon {
  readonly extra = input.required<BandExtra>();
  readonly away = input(false);
}

/**
 * The band's extras in a row: who has joined, the shadows of who is still to come, and how many
 * more levels until the next one. Nothing is ever locked; finishing any level brings the next.
 */
@Component({
  selector: 'app-drum-band-strip',
  imports: [DrumBandIcon],
  template: `
    <ul class="members" role="list">
      @for (extra of extras; track extra; let index = $index) {
        <li
          class="member"
          [class.fresh]="fresh().includes(extra)"
          [attr.title]="index < joined() ? name(extra) : t('bandAway')"
        >
          <app-drum-band-icon [extra]="extra" [away]="index >= joined()" />
          <span class="sr-only">{{ index < joined() ? name(extra) : t('bandAway') }}</span>
        </li>
      }
    </ul>
    <p class="next">{{ nextLine() }}</p>
  `,
  styles: `
    :host {
      display: grid;
      gap: 6px;
    }
    .members {
      display: grid;
      grid-template-columns: repeat(8, minmax(0, 1fr));
      gap: clamp(4px, 1.5vw, 10px);
      max-width: 520px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .member {
      min-width: 0;
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    .member.fresh app-drum-band-icon {
      outline: 3px solid var(--pink-deep);
      outline-offset: 2px;
      border-radius: 50%;
    }
    .next {
      margin: 0;
      font-size: 15px;
      line-height: 1.4;
      color: var(--ink);
    }
    @media (prefers-reduced-motion: no-preference) {
      .member.fresh app-drum-band-icon {
        animation: join 0.9s cubic-bezier(0.3, 1.6, 0.5, 1) both;
      }
    }
    @keyframes join {
      0% {
        transform: scale(0.3) rotate(-20deg);
        opacity: 0;
      }
      100% {
        transform: none;
        opacity: 1;
      }
    }
    :host-context(.calm-motion) .member.fresh app-drum-band-icon {
      animation: none;
    }
  `,
})
export class DrumBandStrip {
  /** How many extras have joined so far. */
  readonly joined = input.required<number>();
  /** How many drums levels are finished, for the next-friend line. */
  readonly finished = input.required<number>();
  /** Extras who joined just now: ringed and popped in. */
  readonly fresh = input<readonly BandExtra[]>([]);
  protected readonly i = inject(LocaleService);
  protected readonly extras = EXTRA_IDS;
  protected readonly nextLine = computed(() => {
    const next = nextExtra(this.finished());
    if (!next) return this.t('bandFull');
    return next.more === 1 ? this.t('bandNextOne') : this.t('bandNext', { n: next.more });
  });

  protected t(key: DrumMessageKey, values: Record<string, string | number> = {}) {
    return drumText(this.i.locale(), key, values);
  }
  protected name(extra: BandExtra) {
    return extraName(this.i.locale(), extra);
  }
}
