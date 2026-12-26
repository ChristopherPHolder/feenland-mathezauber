import { Component, computed, input } from '@angular/core';
import { type Place, placesOf, type Resident, type Single } from './awake-house';
import {
  BAT,
  BAT_DARK,
  BAT_LIGHT,
  CAP,
  CREAM,
  furOf,
  GOLD,
  INK,
  PYJAMA_LOOKS,
  starPath,
  STORIES,
} from './awake-looks';

let clips = 0;

/** What somebody looks like; on a card for an animal the hands are empty. */
type Looks = Pick<Resident, 'animal' | 'hat' | 'glasses' | 'pyjamas'> &
  Partial<Pick<Resident, 'thing'>>;

/** Somebody from the house, down to the chest. Decoration: the words name them. */
@Component({
  selector: 'app-awake-resident',
  template: `<svg viewBox="-50 -56 100 106" aria-hidden="true">
    @let fur = look();
    @let one = who();
    <clipPath [attr.id]="clip"><path [attr.d]="body" /></clipPath>
    <g [attr.clip-path]="'url(#' + clip + ')'">
      <path [attr.d]="body" [attr.fill]="cloth().base" />
      @switch (one.pyjamas) {
        @case ('stripes') {
          <path d="M-50 25h100v6h-100zM-50 37h100v6h-100z" [attr.fill]="cloth().mark" />
        }
        @case ('dots') {
          @for (dot of dots; track $index) {
            <circle [attr.cx]="dot[0]" [attr.cy]="dot[1]" r="4.200" [attr.fill]="cloth().mark" />
          }
        }
        @case ('stars') {
          <path [attr.d]="stars" [attr.fill]="cloth().mark" />
        }
      }
    </g>
    @switch (fur.ears) {
      @case ('long') {
        <g [attr.stroke]="ink" stroke-width="2" [attr.fill]="fur.fur">
          <ellipse cx="-17" cy="-36" rx="8" ry="19" transform="rotate(-14 -17 -36)" />
          <ellipse cx="17" cy="-36" rx="8" ry="19" transform="rotate(14 17 -36)" />
        </g>
        <ellipse
          cx="-17"
          cy="-36"
          rx="3.500"
          ry="13"
          transform="rotate(-14 -17 -36)"
          [attr.fill]="fur.dark"
        />
        <ellipse
          cx="17"
          cy="-36"
          rx="3.500"
          ry="13"
          transform="rotate(14 17 -36)"
          [attr.fill]="fur.dark"
        />
      }
      @case ('round') {
        <g [attr.stroke]="ink" stroke-width="2">
          <circle cx="-23" cy="-21" r="10" [attr.fill]="fur.fur" />
          <circle cx="23" cy="-21" r="10" [attr.fill]="fur.fur" />
        </g>
        <circle cx="-23" cy="-21" r="5" [attr.fill]="fur.dark" />
        <circle cx="23" cy="-21" r="5" [attr.fill]="fur.dark" />
      }
      @case ('pointy') {
        <g [attr.stroke]="ink" stroke-width="2" stroke-linejoin="round" [attr.fill]="fur.fur">
          <path d="M-30-6L-29-37-6-24zM30-6L29-37 6-24z" />
        </g>
        <path d="M-25-16L-25-29-14-22zM25-16L25-29 14-22z" [attr.fill]="fur.dark" />
      }
    }
    <ellipse cy="-3" rx="30" ry="25" [attr.fill]="fur.fur" [attr.stroke]="ink" stroke-width="2" />
    @if (one.animal === 'frog') {
      <g [attr.fill]="fur.fur" [attr.stroke]="ink" stroke-width="2">
        <circle cx="-15" cy="-24" r="10" />
        <circle cx="15" cy="-24" r="10" />
      </g>
      <circle cx="-15" cy="-24" r="6" fill="#fff" />
      <circle cx="15" cy="-24" r="6" fill="#fff" />
      <path
        d="M-15 5q15 11 30 0"
        fill="none"
        stroke="#1f3a1a"
        stroke-width="3"
        stroke-linecap="round"
      />
    } @else {
      @if (one.animal === 'fox') {
        <path
          d="M-29 0q14-3 20 10 4 9 9 12-22 1-29-22zM29 0q-14-3-20 10-4 9-9 12 22 1 29-22z"
          [attr.fill]="fur.light"
        />
      }
      <ellipse cy="9" rx="13" ry="9.500" [attr.fill]="fur.light" />
      <ellipse
        cy="4"
        rx="4.500"
        ry="3.200"
        [attr.fill]="one.animal === 'bunny' ? '#e0708c' : ink"
      />
      <path
        d="M-6 11q3 4 6 0 3 4 6 0"
        fill="none"
        [attr.stroke]="ink"
        stroke-width="2"
        stroke-linecap="round"
      />
      @if (one.animal === 'cat') {
        <path
          d="M-14 8l-18-3M-14 12l-17 3M14 8l18-3M14 12l17 3"
          fill="none"
          [attr.stroke]="ink"
          stroke-width="1.600"
          stroke-linecap="round"
        />
      }
    }
    <g [attr.transform]="'translate(0 ' + eyes() + ')'">
      <circle cx="-13" r="4" [attr.fill]="ink" />
      <circle cx="13" r="4" [attr.fill]="ink" />
      <circle cx="-11.700" cy="-1.400" r="1.400" fill="#fff" />
      <circle cx="14.300" cy="-1.400" r="1.400" fill="#fff" />
      @if (one.glasses) {
        <g fill="#e8f8ff66" [attr.stroke]="ink" stroke-width="3.400">
          <circle cx="-13" r="10" />
          <circle cx="13" r="10" />
          <path d="M-3.500 0h7M-23 0l-6-2M23 0l6-2" />
        </g>
      }
    </g>
    @switch (one.hat) {
      @case ('cap') {
        <g transform="translate(0 -23)">
          <path
            d="M-19 0Q-17-26 8-27q25 0 29 24q-12-14-19-12l1 15z"
            [attr.fill]="cap"
            [attr.stroke]="ink"
            stroke-width="2"
            stroke-linejoin="round"
          />
          <rect
            x="-22"
            y="-4"
            width="44"
            height="9"
            rx="4.500"
            fill="#fff"
            [attr.stroke]="ink"
            stroke-width="2"
          />
          <circle cx="37" cy="1" r="6" fill="#fff" [attr.stroke]="ink" stroke-width="2" />
        </g>
      }
      @case ('crown') {
        <path
          transform="translate(0 -22)"
          d="M-20 4l-3-24 13 10L0-27l10 17 13-10-3 24z"
          [attr.fill]="gold"
          [attr.stroke]="ink"
          stroke-width="2.400"
          stroke-linejoin="round"
        />
      }
    }
    <g transform="translate(27 30)">
      @switch (one.thing) {
        @case ('teddy') {
          <g fill="#b9763f" [attr.stroke]="ink" stroke-width="2">
            <circle cx="-9" cy="-11" r="5" />
            <circle cx="9" cy="-11" r="5" />
            <ellipse cy="13" rx="10" ry="9" />
            <circle cy="-2" r="12" />
          </g>
          <ellipse cy="2" rx="5" ry="4" fill="#f2d3a8" />
          <path
            d="M-5-5v1M5-5v1M0 1v1"
            [attr.stroke]="ink"
            stroke-width="3"
            stroke-linecap="round"
          />
        }
        @case ('mug') {
          <g [attr.stroke]="ink" stroke-width="2.400" fill="#fff">
            <path d="M10-3q11-2 10 7t-11 6" fill="none" stroke-width="6" />
            <path d="M10-3q11-2 10 7t-11 6" fill="none" stroke="#fff" stroke-width="2.500" />
            <path d="M-13-9h24v23q0 5-5 5h-14q-5 0-5-5z" />
          </g>
          <path d="M-13 0h24v7h-24z" fill="#4a90d9" />
          <path
            d="M-6-14q-4-4 0-8M3-14q-4-4 0-8"
            fill="none"
            [attr.stroke]="ink"
            stroke-width="2"
            stroke-linecap="round"
          />
        }
        @case ('book') {
          <g [attr.stroke]="ink" stroke-width="2.200" stroke-linejoin="round">
            <path d="M0-9q-9-6-19-3v25q10-3 19 3 9-6 19-3v-25q-10-3-19 3z" fill="#e5486d" />
            <path d="M0-7q-8-5-15-3v20q8-2 15 3 7-5 15-3v-20q-7-2-15 3z" fill="#fff" />
            <path d="M0-7v20" fill="none" />
          </g>
          <path
            d="M-11-3l7 1M-11 3l7 1M11-3l-7 1M11 3l-7 1"
            fill="none"
            stroke="#8a8aa0"
            stroke-width="1.800"
          />
        }
      }
    </g>
  </svg>`,
  styles: `
    :host {
      display: block;
    }
    svg {
      display: block;
      width: 100%;
      overflow: visible;
    }
  `,
})
export class AwakeResident {
  readonly who = input.required<Looks>();
  protected readonly look = computed(() => furOf(this.who().animal));
  protected readonly cloth = computed(() => PYJAMA_LOOKS[this.who().pyjamas]);
  protected readonly eyes = computed(() => (this.who().animal === 'frog' ? -24 : -6));
  protected readonly body = 'M-40 52q0-32 40-32t40 32z';
  protected readonly dots = [
    [-24, 32],
    [-12, 43],
    [-7, 28],
    [5, 39],
    [16, 29],
    [-34, 46],
    [28, 42],
  ] as const;
  protected readonly stars = starPath(-26, 38, 8) + starPath(-8, 34, 8) + starPath(10, 41, 8);
  protected readonly ink = INK;
  protected readonly cap = CAP;
  protected readonly gold = GOLD;
  protected readonly clip = `awake-body-${++clips}`;
}

/** What a question is about: a picture for a feature, signs for a number. */
@Component({
  selector: 'app-awake-ask',
  imports: [AwakeResident],
  template: `
    @let one = question();
    @switch (one.kind) {
      @case ('animal') {
        <span class="crop"><app-awake-resident class="face" [who]="plain(one.is)" /></span>
      }
      @case ('hat') {
        <svg viewBox="-28 -32 60 44" aria-hidden="true">
          @if (one.is === 'crown') {
            <path
              d="M-20 8l-4-28 14 12L0-29l10 21 14-12-4 28z"
              [attr.fill]="gold"
              [attr.stroke]="ink"
              stroke-width="2.800"
              stroke-linejoin="round"
            />
          } @else {
            <path
              d="M-21 3Q-19-25 6-28q22-2 24 22q-10-10-13-8l3 17z"
              [attr.fill]="cap"
              [attr.stroke]="ink"
              stroke-width="2.400"
              stroke-linejoin="round"
            />
            <rect
              x="-24"
              y="-1"
              width="46"
              height="10"
              rx="5"
              fill="#fff"
              [attr.stroke]="ink"
              stroke-width="2.400"
            />
            <circle cx="28" cy="-2" r="5" fill="#fff" [attr.stroke]="ink" stroke-width="2.400" />
          }
        </svg>
      }
      @case ('glasses') {
        <svg viewBox="-32 -16 64 32" aria-hidden="true">
          <g fill="#dff5ff" [attr.stroke]="ink" stroke-width="4.200" stroke-linecap="round">
            <circle cx="-14" cy="1" r="11" />
            <circle cx="14" cy="1" r="11" />
            <path d="M-3 0h6M-25-1l-5-4M25-1l5-4" fill="none" />
          </g>
        </svg>
      }
      @case ('pyjamas') {
        <svg viewBox="-30 -26 60 52" aria-hidden="true">
          <clipPath [attr.id]="clip"><path [attr.d]="shirt" /></clipPath>
          <g [attr.clip-path]="'url(#' + clip + ')'">
            <path [attr.d]="shirt" [attr.fill]="cloth(one.is).base" />
            @switch (one.is) {
              @case ('stripes') {
                <path d="M-40-12h80v7h-80zM-40 2h80v7h-80zM-40 16h80v7h-80z" fill="#fff" />
              }
              @case ('dots') {
                @for (dot of dots; track $index) {
                  <circle [attr.cx]="dot[0]" [attr.cy]="dot[1]" r="4" fill="#fff" />
                }
              }
              @case ('stars') {
                <path [attr.d]="stars" [attr.fill]="cloth(one.is).mark" />
              }
            }
          </g>
          <path
            [attr.d]="shirt"
            fill="none"
            [attr.stroke]="ink"
            stroke-width="2.800"
            stroke-linejoin="round"
          />
        </svg>
      }
      @case ('thing') {
        <svg viewBox="-24 -26 48 50" aria-hidden="true">
          @switch (one.is) {
            @case ('teddy') {
              <g fill="#b9763f" [attr.stroke]="ink" stroke-width="2.400">
                <circle cx="-11" cy="-14" r="6" />
                <circle cx="11" cy="-14" r="6" />
                <ellipse cy="13" rx="12" ry="10" />
                <circle cy="-4" r="14" />
              </g>
              <ellipse cy="1" rx="6" ry="4.500" fill="#f2d3a8" />
              <path
                d="M-6-7v1M6-7v1M0-1v1"
                [attr.stroke]="ink"
                stroke-width="3.600"
                stroke-linecap="round"
              />
            }
            @case ('mug') {
              <path d="M9-5q12-2 11 7t-12 7" fill="none" [attr.stroke]="ink" stroke-width="7" />
              <path d="M9-5q12-2 11 7t-12 7" fill="none" stroke="#fff" stroke-width="2.600" />
              <path
                d="M-16-11h26v26q0 5-5 5h-16q-5 0-5-5z"
                fill="#fff"
                [attr.stroke]="ink"
                stroke-width="2.600"
              />
              <path d="M-14.700 0h23.400v8h-23.400z" fill="#4a90d9" />
              <path
                d="M-8-15q-4-4 0-8M2-15q-4-4 0-8"
                fill="none"
                [attr.stroke]="ink"
                stroke-width="2.400"
                stroke-linecap="round"
              />
            }
            @case ('book') {
              <g [attr.stroke]="ink" stroke-width="2.400" stroke-linejoin="round">
                <path d="M0-11q-10-6-21-3v28q11-3 21 3 10-6 21-3v-28q-11-3-21 3z" fill="#e5486d" />
                <path d="M0-9q-9-5-17-3v23q9-2 17 3 8-5 17-3v-23q-8-2-17 3z" fill="#fff" />
                <path d="M0-9v23" fill="none" />
              </g>
              <path
                d="M-13-4l8 1M-13 2l8 1M13-4l-8 1M13 2l-8 1"
                fill="none"
                stroke="#8a8aa0"
                stroke-width="2"
              />
            }
          }
        </svg>
      }
      @case ('place') {
        <svg viewBox="-31 -34 62 62" aria-hidden="true">
          <path
            d="M-22-14v40h44v-40M-29-12l15-19h28l15 19z"
            fill="#c98aa8"
            [attr.stroke]="ink"
            stroke-width="2.600"
            stroke-linejoin="round"
          />
          @for (window of panes(one.is); track $index) {
            <rect
              [attr.x]="window.x"
              [attr.y]="window.y"
              width="8"
              height="10"
              rx="1.500"
              [attr.fill]="window.on ? '#ffe680' : '#3a3f78'"
              [attr.stroke]="ink"
              stroke-width="1.400"
            />
          }
        </svg>
      }
      @case ('inside') {
        <span class="digits" [class.two]="one.is === 'sum'" aria-hidden="true"
          ><span><i></i>{{ one.is === 'sum' ? '+' : '&gt;' }}<i></i></span
          >{{ one.is === 'sum' ? '&gt; 9' : '' }}</span
        >
      }
      @case ('over') {
        <span class="sign wide" aria-hidden="true">&gt;&#8202;{{ one.n }}</span>
      }
      @case ('even') {
        <span class="list" aria-hidden="true" data-top="2 4" data-end="6 8"></span>
      }
      @case ('table') {
        <span
          class="list"
          aria-hidden="true"
          [attr.data-top]="one.n + ' ' + one.n * 2"
          [attr.data-end]="one.n * 3 + ' …'"
        ></span>
      }
      @case ('ones') {
        <span class="sign" aria-hidden="true"><i></i>{{ one.n }}</span>
      }
      @case ('guess') {
        <svg viewBox="-20 -20 40 40" aria-hidden="true">
          <path
            d="M-13-15h26v30h-26z"
            fill="#ffd977"
            [attr.stroke]="ink"
            stroke-width="2.600"
            stroke-linejoin="round"
          />
          <path d="M0-15v30M-13 0h26" [attr.stroke]="ink" stroke-width="2.400" />
        </svg>
      }
    }
  `,
  styles: `
    :host {
      display: grid;
      place-items: center;
      width: 100%;
      height: 100%;
      min-width: 0;
      min-height: 0;
      container-type: size;
      color: var(--ink);
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
      min-height: 0;
    }
    .crop {
      display: block;
      width: min(100cqw, 116cqh);
    }
    .sign {
      font-size: min(58cqh, 40cqw);
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      line-height: 1;
      white-space: nowrap;
    }
    /* Two lines of numbers, as a picture: the card's name says it in words. */
    .list {
      font-size: min(38cqh, 36cqw);
      font-weight: 700;
      line-height: 1.1;
      text-align: center;
    }
    .list::before {
      display: block;
      content: attr(data-top);
    }
    .list::after {
      display: block;
      content: attr(data-end);
    }
    /* Two digits side by side, whatever they are. */
    .digits {
      display: grid;
      justify-items: center;
      font-size: min(50cqh, 41cqw);
      font-weight: 700;
      line-height: 1.1;
      white-space: nowrap;
    }
    .digits.two {
      font-size: min(40cqh, 38cqw);
    }
    .digits i {
      border: max(1.5px, 0.07em) solid #6a5f86;
      border-radius: 0.12em;
    }
    .digits i + i,
    .digits i:last-child {
      margin: 0 0 0 0.08em;
    }
    /* The place of the tens stays open. */
    i {
      display: inline-block;
      width: 0.62em;
      height: 0.8em;
      margin-right: 0.06em;
      border: 2.5px dashed #6a5f86;
      border-radius: 4px;
      vertical-align: -0.08em;
    }
  `,
})
export class AwakeAsk {
  readonly question = input.required<Single>();
  protected readonly ink = INK;
  protected readonly cap = CAP;
  protected readonly gold = GOLD;
  protected readonly clip = `awake-shirt-${++clips}`;
  protected readonly shirt = 'M-10-22q10 8 20 0l18 9-6 15-7-3v24h-30v-24l-7 3-6-15z';
  protected readonly dots = [
    [-20, -10],
    [-7, -9],
    [7, -9],
    [20, -10],
    [0, 2],
    [-9, 13],
    [9, 13],
  ] as const;
  protected readonly stars =
    starPath(-8, -5, 7) + starPath(8, 4, 7) + starPath(-7, 15, 7) + starPath(20, -10, 6);
  /** The windows of a small house, those lit where the place is. */
  protected panes(is: Place) {
    return Array.from({ length: 12 }, (_, id) => ({
      x: -20 + (id % 4) * 10.7,
      y: 14 - Math.floor(id / 4) * 12.4,
      on: placesOf(id, 3, 4).includes(is),
    }));
  }
  protected cloth(is: 'stripes' | 'dots' | 'stars') {
    return PYJAMA_LOOKS[is];
  }
  protected plain(animal: Resident['animal']): Looks {
    return { animal, hat: 'none', glasses: false, pyjamas: 'stripes' };
  }
}

/** Flora the bat with her book. Decoration: the words name her. */
@Component({
  selector: 'app-awake-flora',
  template: `<svg viewBox="-60 -40 120 84" aria-hidden="true">
    <g [attr.fill]="wing" [attr.stroke]="ink" stroke-width="2.400" stroke-linejoin="round">
      <path class="left" d="M-14-4Q-30-30-57-24q-4 18 3 34 8-8 14-3 6-6 13 0 6-4 13 2z" />
      <path class="right" d="M14-4Q30-30 57-24q4 18-3 34-8-8-14-3-6-6-13 0-6-4-13 2z" />
      <path d="M-17-14l-3-24 17 13zM17-14l3-24-17 13z" [attr.fill]="body" />
      <ellipse cy="2" rx="22" ry="22" [attr.fill]="body" />
    </g>
    <ellipse cy="9" rx="13" ry="12" [attr.fill]="light" />
    <circle cx="-8" cy="-5" r="6.500" fill="#fff" />
    <circle cx="8" cy="-5" r="6.500" fill="#fff" />
    <circle cx="-6.500" cy="-4.500" r="3.400" [attr.fill]="ink" />
    <circle cx="6.500" cy="-4.500" r="3.400" [attr.fill]="ink" />
    <path
      d="M-5 5q5 5 10 0"
      fill="none"
      [attr.stroke]="ink"
      stroke-width="2.200"
      stroke-linecap="round"
    />
    <path d="M-4 6l1.500 4 1.500-3zM4 6l-1.500 4-1.500-3z" fill="#fff" />
    @if (book(); as cover) {
      <g transform="translate(0 27)" [attr.stroke]="ink" stroke-width="2" stroke-linejoin="round">
        <path d="M0-8q-10-5-20-3v20q10-2 20 4 10-6 20-4v-20q-10-2-20 3z" [attr.fill]="cover" />
        <path d="M0-8v21" fill="none" />
      </g>
    }
  </svg>`,
  styles: `
    :host {
      display: block;
    }
    svg {
      display: block;
      width: 100%;
      overflow: visible;
    }
  `,
})
export class AwakeFlora {
  /** The number of a level: she holds its story. */
  readonly story = input<number>();
  protected readonly book = computed(() => {
    const story = this.story();
    return story ? STORIES[story - 1]!.cover : null;
  });
  protected readonly ink = INK;
  protected readonly body = BAT;
  protected readonly wing = BAT_DARK;
  protected readonly light = BAT_LIGHT;
}

/** The book of a level. Decoration: the words say its title. */
@Component({
  selector: 'app-awake-book',
  template: `<svg viewBox="-34 -40 70 82" aria-hidden="true">
    <path
      d="M-28-36h56q5 0 5 5v64q0 5-5 5h-56z"
      [attr.fill]="cream"
      [attr.stroke]="ink"
      stroke-width="2"
    />
    <path
      d="M-26-38h52q5 0 5 5v61q0 5-5 5h-52q-5 0-5-5v-61q0-5 5-5z"
      [attr.fill]="cover().cover"
      [attr.stroke]="ink"
      stroke-width="2.400"
    />
    <path d="M-23-38v71" stroke="#0004" stroke-width="3" />
    <g transform="translate(4 -3) scale(.82)">
      @for (patch of cover().patches; track $index) {
        <path [attr.d]="patch.d" [attr.fill]="patch.fill" />
      }
    </g>
  </svg>`,
  styles: `
    :host {
      display: block;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
  `,
})
export class AwakeBook {
  readonly story = input.required<number>();
  protected readonly cover = computed(() => STORIES[this.story() - 1]!);
  protected readonly ink = INK;
  protected readonly cream = CREAM;
}
