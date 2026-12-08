import { Component, computed, inject, input } from '@angular/core';
import { LocaleService } from '../../core/locale';
import { demoFilm } from '../../shared/demo-film';
import { GardenDemoKey, gardenDemoText } from './garden-demo-text';

/** The film's three stones: the one with its number, the one to its right, the one below. */
type Spot = 'given' | 'right' | 'down';
type Press = Spot | 'ok' | number | null;

interface Shot {
  readonly caption: GardenDemoKey;
  /** What the finger taps in this shot: a stone, a digit of the pad, or OK. */
  readonly press: Press;
  /** The stone being written, with the digits typed on it so far. */
  readonly selected: Exclude<Spot, 'given'> | null;
  readonly typed: string;
  /** Stones written right so far. */
  readonly done: readonly Spot[];
  /** The stone Momo sits by. */
  readonly momo: Spot;
  /** The rule on screen once a stone is right. */
  readonly rule: 'right' | 'down' | null;
  readonly ms: number;
}

/** The film: look, tap the stone on the right, type it, OK, hop; then the stone below. */
function shots(start: number): Shot[] {
  const digits = (n: number) => [...String(n)].map(Number);
  const list: Shot[] = [];
  const base = { selected: null, typed: '', done: [] as Spot[], momo: 'given' as Spot, rule: null };
  list.push({ ...base, caption: 'demoLook', press: null, ms: 1700 });
  const write = (spot: 'right' | 'down', value: number, done: Spot[], momo: Spot) => {
    const rule = done.includes('right') ? ('right' as const) : null;
    list.push({
      ...base,
      done,
      momo,
      rule,
      caption: 'demoTap',
      press: spot,
      selected: spot,
      ms: 1000,
    });
    let typed = '';
    for (const digit of digits(value)) {
      typed += digit;
      list.push({
        ...base,
        done,
        momo,
        rule,
        caption: 'demoType',
        press: digit,
        selected: spot,
        typed,
        ms: 700,
      });
    }
    list.push({
      ...base,
      done: [...done, spot],
      momo: spot,
      rule: spot,
      caption: spot === 'right' ? 'demoRight' : 'demoDown',
      press: 'ok',
      ms: 2200,
    });
  };
  write('right', start + 1, [], 'given');
  write('down', start + 10, ['right'], 'right');
  // The film rests with the finger out of the way and the last rule on show.
  list.push({ ...list[list.length - 1], press: null, ms: 0 });
  return list;
}

const STONE = { given: [34, 30], right: [100, 30], down: [34, 96] } as const;
const KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
const keyPlace = (digit: number) => {
  const index = KEYS.indexOf(digit);
  return [184 + (index % 5) * 25, 44 + Math.floor(index / 5) * 27] as const;
};

/**
 * A tiny "how to play" film in the game's own pieces: a cut-out of three stepping stones with
 * a made-up number on one, a finger that taps the blank stone to its right, types its number
 * on the pad and presses OK, Momo hopping over, and the rule ("+1"); then the stone below
 * ("+10"). The numbers are 34, 35 and 44, or 62, 63 and 72 when `alternate` is set because the
 * turn on screen uses the first ones, so the film never gives an answer away. It plays once and
 * waits on the last picture; the button plays it again or pauses it.
 */
@Component({
  selector: 'app-garden-demo',
  template: `
    <svg class="film" viewBox="0 0 320 180" aria-hidden="true">
      <rect class="grass" width="320" height="180" rx="16" />
      <circle class="mote" cx="150" cy="24" r="2.5" />
      <circle class="mote" cx="24" cy="150" r="2" />
      <circle class="mote" cx="142" cy="150" r="2.2" />
      @for (ghost of ghosts; track $index) {
        <rect class="ghost" [attr.x]="ghost[0]" [attr.y]="ghost[1]" width="56" height="52" rx="9" />
      }
      @for (stone of stones(); track stone.spot) {
        <g
          class="stone"
          [class.known]="stone.known"
          [class.selected]="stone.selected"
          [attr.transform]="'translate(' + stone.x + ' ' + stone.y + ')'"
        >
          <rect class="side" y="8" width="56" height="52" rx="9" />
          <rect class="top" width="56" height="52" rx="9" />
          <text class="number" [class.asking]="stone.label === '?'" x="28" y="27">
            {{ stone.label }}
          </text>
        </g>
      }
      @if (shot().rule; as rule) {
        <g
          class="rule"
          [attr.transform]="rule === 'right' ? 'translate(95 16)' : 'translate(50 91)'"
        >
          <rect x="-19" y="-12" width="38" height="24" rx="12" />
          <text y="1">{{ rule === 'right' ? '+1' : '+10' }}</text>
        </g>
      }
      <g class="momo" [style.transform]="momo()">
        <g class="momo-jump" [class.up]="shot().press === 'ok'">
          <ellipse class="momo-shadow" cx="0" cy="0" rx="9" ry="2.5" />
          <circle class="fur" cx="-7.5" cy="-5" r="3" />
          <ellipse class="fur" cx="0" cy="-7" rx="8.4" ry="7" />
          <ellipse class="fur" cx="0.7" cy="-24.5" rx="2.5" ry="7" transform="rotate(-9 0.7 -18)" />
          <ellipse class="fur" cx="7" cy="-24" rx="2.5" ry="7" transform="rotate(15 7 -17.5)" />
          <ellipse
            class="ear"
            cx="0.7"
            cy="-24.5"
            rx="1.2"
            ry="4.9"
            transform="rotate(-9 0.7 -18)"
          />
          <ellipse class="ear" cx="7" cy="-24" rx="1.2" ry="4.9" transform="rotate(15 7 -17.5)" />
          <circle class="fur" cx="4.2" cy="-14" r="6" />
          <circle class="eye" cx="2.1" cy="-14.4" r="1" />
          <circle class="eye" cx="7" cy="-14.4" r="1" />
          <ellipse class="nose" cx="4.5" cy="-12" rx="1" ry="0.7" />
        </g>
      </g>
      <g class="pad">
        <rect class="pad-back" x="176" y="24" width="134" height="124" rx="12" />
        @for (key of keys; track key.digit) {
          <g
            class="key"
            [class.pressed]="shot().press === key.digit"
            [attr.transform]="'translate(' + key.x + ' ' + key.y + ')'"
          >
            <rect width="21" height="23" rx="5" />
            <text x="10.5" y="12">{{ key.digit }}</text>
          </g>
        }
        <g class="key ok" [class.pressed]="shot().press === 'ok'" transform="translate(246 102)">
          <rect width="59" height="27" rx="7" />
          <text x="29.5" y="14">OK</text>
        </g>
      </g>
      <path
        class="finger"
        [style.transform]="finger()"
        d="M10 18V4a3.5 3.5 0 0 1 7 0v10l7 1.6a4 4 0 0 1 2.8 4.5L25.4 30a7 7 0 0 1-7 5.8H12a7 7 0 0 1-5.6-3L1 26a3 3 0 0 1 4.6-3.9L10 26z"
      />
    </svg>
    <div class="controls">
      <p class="caption" aria-hidden="true">{{ t(shot().caption) }}</p>
      <button
        type="button"
        class="replay"
        [attr.aria-label]="t(playing() ? 'demoPause' : 'demoReplay')"
        [title]="t(playing() ? 'demoPause' : 'demoReplay')"
        (click)="toggle()"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          @if (playing()) {
            <path d="M8 5v14M16 5v14" />
          } @else {
            <path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5" />
          }
        </svg>
      </button>
    </div>
  `,
  styleUrl: './garden-demo.css',
})
export class GardenDemo {
  private readonly i = inject(LocaleService);
  /** The turn on screen uses the film's usual numbers: show the other set. */
  readonly alternate = input(false);
  private readonly start = computed(() => (this.alternate() ? 62 : 34));
  private readonly film = computed(() => shots(this.start()));
  private readonly player = demoFilm(() => this.film().map((shot) => shot.ms));
  protected readonly playing = this.player.playing;
  protected readonly shot = computed(
    () => this.film()[Math.min(this.player.step(), this.film().length - 1)],
  );
  /** Blank garden stones around the cut-out, so it reads as a piece of something bigger. */
  protected readonly ghosts = [
    [100, 96],
    [-32, 30],
    [-32, 96],
    [34, -36],
    [100, -36],
    [34, 162],
    [100, 162],
  ];
  protected readonly keys = KEYS.map((digit) => {
    const [x, y] = keyPlace(digit);
    return { digit, x, y };
  });

  protected readonly stones = computed(() => {
    const shot = this.shot();
    const value = { given: this.start(), right: this.start() + 1, down: this.start() + 10 };
    return (['given', 'right', 'down'] as const).map((spot) => {
      const known = spot === 'given' || shot.done.includes(spot);
      const selected = shot.selected === spot;
      return {
        spot,
        x: STONE[spot][0],
        y: STONE[spot][1],
        known,
        selected,
        label: known ? String(value[spot]) : selected ? shot.typed || '?' : '',
      };
    });
  });
  /** Momo sits at the top right corner of her stone. */
  protected readonly momo = computed(() => {
    const [x, y] = STONE[this.shot().momo];
    return `translate(${x + 50}px, ${y + 6}px)`;
  });
  protected readonly finger = computed(() => {
    const press = this.shot().press;
    if (press === null) return 'translate(150px, 140px)';
    if (press === 'ok') return 'translate(262px, 112px)';
    if (typeof press === 'number') {
      const [x, y] = keyPlace(press);
      return `translate(${x - 1}px, ${y + 8}px)`;
    }
    return `translate(${STONE[press][0] + 14}px, ${STONE[press][1] + 30}px)`;
  });

  protected t(key: GardenDemoKey) {
    return gardenDemoText(this.i.locale(), key);
  }

  protected toggle() {
    this.player.toggle();
  }
}
