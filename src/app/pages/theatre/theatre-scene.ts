import { Component, computed, input } from '@angular/core';
import { PLACE_LOOKS, puppetArt, thingArt, TRAY_LOOKS } from './theatre-art';
import type { TheatreFrame } from './theatre-frame';
import type { ThingKind } from './theatre-plays';
import { type BoardSpot, type ClothSpot, pilesOf, STAGE, type TraySpot } from './theatre-script';

/** One stage unit is 100 drawing units; the boards of the stage are at this height. */
const FLOOR = 486;
const px = (x: number) => 500 + x * 100;
const py = (y: number) => FLOOR - y * 100;

/**
 * The puppet theatre as a flat picture: the painted cloth, the troupe, the things they count,
 * the number boards on their ropes and the striped cloth over what nobody knows. It only draws
 * the frame it is given and lets CSS ease from one tableau to the next. It is the fallback under
 * the 3D stage, and the film and the story cards are made from it.
 */
@Component({
  selector: 'app-theatre-scene',
  template: `<svg
    [attr.viewBox]="viewBox()"
    [attr.preserveAspectRatio]="bare() ? 'xMidYMid meet' : 'xMidYMax meet'"
    aria-hidden="true"
    focusable="false"
  >
    <rect x="-400" y="-300" width="1800" height="800" [attr.fill]="look().sky" />
    <ellipse cx="500" cy="420" rx="760" ry="190" [attr.fill]="look().low" />
    @switch (frame().place) {
      @case ('kitchen') {
        <g class="props">
          <rect x="330" y="96" width="340" height="190" rx="12" fill="#fff6df" />
          <rect x="346" y="110" width="308" height="162" fill="#bfe3ee" />
          <path d="M500 104V276M340 190H660" stroke="#fff6df" stroke-width="12" />
          <path d="M322 92h356l-26 60q-60-34-152-34t-152 34z" fill="#e4678f" />
          <path d="M60 210h190M750 210h190" stroke="#b06f3a" stroke-width="12" />
          <path
            d="M92 204v-36h40v36zM160 204v-52h34v52zM790 204v-46h38v46zM860 204v-30h46v30z"
            fill="#c2587f"
          />
        </g>
      }
      @case ('night') {
        <g class="props">
          <circle cx="742" cy="150" r="46" fill="#fff0b8" />
          <circle cx="724" cy="140" r="40" [attr.fill]="look().sky" />
          @for (star of nightStars; track $index) {
            <circle [attr.cx]="star[0]" [attr.cy]="star[1]" [attr.r]="star[2]" fill="#ffe9a8" />
          }
          <path
            d="M-100 480Q60 270 240 380Q420 250 600 390Q800 260 1100 470V500H-100z"
            [attr.fill]="look().far"
          />
        </g>
      }
      @default {
        <g class="props">
          <circle cx="770" cy="130" r="42" fill="#ffd75e" />
          <path
            d="M-100 460Q100 250 330 370Q520 240 720 360Q900 270 1100 440V500H-100z"
            [attr.fill]="look().far"
          />
          @if (frame().place === 'forest') {
            @for (tree of trees; track tree) {
              <path [attr.d]="'M' + tree + ' 210l-52 92h26l-44 78h140l-44-78h26z'" fill="#4d8f55" />
            }
          } @else if (frame().place === 'pond') {
            <ellipse cx="500" cy="440" rx="470" ry="62" [attr.fill]="look().near" />
            <path
              d="M90 420v-120M120 424v-96M905 420v-130M875 424v-90"
              stroke="#4d8f55"
              stroke-width="7"
            />
          } @else {
            <path d="M20 330h960" stroke="#fff6df" stroke-width="12" />
            @for (post of posts; track post) {
              <path [attr.d]="'M' + post + ' 390v-86l15-18l15 18v86z'" fill="#fff6df" />
            }
          }
        </g>
      }
    }
    <path d="M-400 440H1400V700H-400z" fill="#b9783f" />
    <path d="M-400 440H1400V452H-400z" fill="#d9a062" />
    <path
      d="M120 452L40 640M310 452L270 640M500 452V640M690 452L730 640M880 452L960 640"
      stroke="#9b6230"
      stroke-width="4"
    />

    @for (board of frame().tableau.boards; track board.id) {
      <g class="moves board" [style.transform]="boardAt(board)">
        <path d="M-38 -34V-560M38 -34V-560" stroke="#e9d3a4" stroke-width="5" />
        @if (board.before) {
          <path
            d="M-52 34q-28-2-24-28q-6-28 22-32q10-26 38-20q22-16 42 2q32-4 34 24q22 16 2 38q-8 20-34 14q-24 16-44 2q-20 8-36 0z"
            fill="#fff"
            stroke="#8aa0c8"
            stroke-width="5"
          />
          <circle cx="-62" cy="58" r="8" fill="#fff" stroke="#8aa0c8" stroke-width="4" />
        } @else {
          <rect
            x="-62"
            y="-38"
            width="124"
            height="76"
            rx="14"
            [attr.fill]="board.y < 3 || board.text ? '#ffe28a' : '#fff6df'"
            [attr.stroke]="board.value === null && !board.text ? '#c4285f' : '#9b6230'"
            stroke-width="6"
          />
        }
        @if (board.icon; as icon) {
          <g transform="translate(-32 0) scale(1.05)">
            @for (shape of thing(icon, board.tint); track $index) {
              <path
                [attr.d]="shape.d"
                [attr.fill]="shape.fill"
                [attr.stroke]="shape.stroke"
                [attr.stroke-width]="shape.width"
                [attr.opacity]="shape.opacity"
              />
            }
          </g>
        }
        <text
          class="number"
          [class.asks]="board.value === null && !board.text"
          [attr.x]="board.icon ? 22 : 0"
          [attr.y]="board.wedge || board.times ? 6 : board.text ? 11 : 17"
          [attr.font-size]="textSize(board)"
        >
          {{ board.text ?? board.value ?? frame().asked }}
        </text>
        @if (board.arrow; as arrow) {
          <path
            [attr.d]="
              arrow === 'in' ? 'M34 62H-34m22-15l-22 15l22 15' : 'M-34 62H34m-22-15l22 15l-22 15'
            "
            class="arrow"
          />
        }
        @if (board.times) {
          <path [attr.d]="pilesPath(board)" fill="#c4285f" />
        }
        @if (board.wedge; as wedge) {
          <path
            [attr.d]="wedge === 'left' ? 'M-46 14L46 30H-46z' : 'M46 14L-46 30H46z'"
            fill="#c4285f"
          />
        }
      </g>
    }

    @for (puppet of frame().tableau.puppets; track puppet.id) {
      <g
        class="moves puppet"
        [attr.data-act]="puppet.act"
        [style.transform]="at(puppet.x, puppet.y, puppet.scale)"
      >
        <g class="body">
          @for (shape of puppetShapes(puppet.kind); track $index) {
            <path
              [attr.d]="shape.d"
              [attr.fill]="shape.fill"
              [attr.stroke]="shape.stroke"
              [attr.stroke-width]="shape.width"
              [attr.opacity]="shape.opacity"
              stroke-linecap="round"
            />
          }
        </g>
      </g>
    }

    @for (tray of trays(); track tray.id) {
      <g class="moves tray" [style.transform]="at(tray.x, tray.up ? 0 : -3.2, 1)">
        <rect
          [attr.x]="-tray.width * 50"
          [attr.y]="-tray.height * 100 - 12"
          [attr.width]="tray.width * 100"
          [attr.height]="tray.height * 100 + 16"
          rx="16"
          [attr.fill]="trayLook(tray).fill"
          [attr.stroke]="trayLook(tray).edge"
          stroke-width="7"
        />
      </g>
    }
    @for (item of frame().tableau.things; track item.id) {
      <g class="moves" [style.transform]="at(item.x, item.y, item.scale)">
        @for (shape of thing(item.kind, item.tint); track $index) {
          <path
            [attr.d]="shape.d"
            [attr.fill]="shape.fill"
            [attr.stroke]="shape.stroke"
            [attr.stroke-width]="shape.width"
            [attr.opacity]="shape.opacity"
          />
        }
      </g>
    }
    @for (dish of dishes(); track dish.id) {
      <g class="moves" [style.transform]="at(dish.x, dish.up ? 0 : -3.2, 1)">
        <path
          [attr.d]="
            dish.kind === 'vase'
              ? 'M-34 -34H34Q44 -8 26 4H-26Q-44 -8 -34 -34z'
              : 'M-52 -30H52Q40 4 0 4Q-40 4 -52 -30z'
          "
          [attr.fill]="trayLook(dish).fill"
          [attr.stroke]="trayLook(dish).edge"
          stroke-width="5"
        />
      </g>
    }
    @for (basket of frame().tableau.baskets; track basket.id) {
      <g class="moves" [style.transform]="at(basket.x, 0, basket.scale)">
        @for (spot of heap; track $index) {
          <g [attr.transform]="'translate(' + spot[0] + ' ' + spot[1] + ') scale(1.15)'">
            @for (shape of thing(basket.kind, null); track $index) {
              <path [attr.d]="shape.d" [attr.fill]="shape.fill" [attr.stroke]="shape.stroke" />
            }
          </g>
        }
        <path
          d="M-84 -84H84L66 0H-66z"
          fill="#cf9a55"
          stroke="#7f5123"
          stroke-width="6"
          stroke-linejoin="round"
        />
        <path d="M-76 -56H76M-71 -28H71" stroke="#7f5123" stroke-width="4" />
      </g>
    }
    @for (cloth of frame().tableau.cloths; track cloth.id) {
      <g class="moves cloth" [style.transform]="at(cloth.x, cloth.down ? 0 : 6.4, 1)">
        <path [attr.d]="clothPath(cloth)" fill="#c4285f" />
        <path [attr.d]="stripes(cloth)" fill="#f7e3bd" />
        <path
          [attr.d]="'M' + -cloth.width * 50 + ' ' + -cloth.height * 100 + 'h' + cloth.width * 100"
          stroke="#8c1a42"
          stroke-width="9"
          stroke-linecap="round"
        />
        @if (cloth.ask) {
          <g [attr.transform]="'translate(0 ' + -cloth.height * 50 + ')'">
            <circle [attr.r]="askSize(cloth)" fill="#fffaf0" stroke="#8c1a42" stroke-width="5" />
            <text class="number asks" y="0" dy="0.35em" [attr.font-size]="askSize(cloth) * 1.25">
              {{ frame().asked }}
            </text>
          </g>
        }
      </g>
    }

    @if (!bare()) {
      <g class="house">
        <path d="M-400 -300H96Q70 160 30 500H-400z" fill="#9e1f3f" />
        <path d="M1400 -300H904Q930 160 970 500H1400z" fill="#9e1f3f" />
        <path
          d="M20 -40Q18 240 0 500M60 -40Q50 240 22 480M980 -40Q982 240 1000 500M940 -40Q950 240 978 480"
          stroke="#7a1430"
          stroke-width="8"
          fill="none"
        />
        <path
          d="M-400 -300H1400V18Q1300 70 1200 20Q1100 70 1000 20Q900 72 800 20Q700 72 600 20Q500 72 400 20Q300 72 200 20Q100 72 0 20Q-100 70 -200 20Q-300 70 -400 20z"
          fill="#b92a4c"
          stroke="#ffd35c"
          stroke-width="7"
        />
      </g>
      @if (gone() > 0) {
        <rect
          class="dim"
          x="-400"
          y="-300"
          width="1800"
          height="800"
          fill="#5a1a00"
          [attr.opacity]="gone() * 0.3"
        />
      }
      <g class="curtain" [class.closed]="frame().curtain" [class.slips]="frame().restless">
        <path class="half left" d="M-420 -60H502V500H-420z" fill="#b92a4c" />
        <path class="half right" d="M498 -60H1420V500H498z" fill="#a92444" />
      </g>
      @if (gone() > 0.75) {
        <g class="corn">
          @for (flake of corn; track $index) {
            @if (frame().restless || $index % 4 === 0) {
              <path
                [style.--i]="$index % 7"
                [attr.transform]="'translate(' + flake[0] + ' ' + flake[1] + ')'"
                d="M-9 2a7 7 0 0 1 3-11a7 7 0 0 1 12 0a7 7 0 0 1 3 11a7 7 0 0 1-9 5a7 7 0 0 1-9-5z"
                fill="#fff6dc"
                stroke="#e2b04a"
                stroke-width="2.5"
              />
            }
          }
        </g>
      }
      <g class="house">
        @for (head of audience; track $index) {
          <g
            class="guest"
            [class.claps]="frame().cheers > 0 && happy()"
            [class.bored]="gone() > 0.3"
            [class.restless]="gone() > 0.75"
            [style.--i]="$index"
          >
            <circle [attr.cx]="head[0]" cy="610" r="46" [attr.fill]="head[1]" />
            <circle [attr.cx]="+head[0] - 30" cy="572" r="16" [attr.fill]="head[1]" />
            <circle [attr.cx]="+head[0] + 30" cy="572" r="16" [attr.fill]="head[1]" />
            @if (gone() > 0.3 + $index * 0.13) {
              <g [attr.transform]="'translate(' + (+head[0] + 62) + ' 540)'">
                <path
                  d="M-24 34L-30 14A32 25 0 1 1-12 22z"
                  fill="#fff"
                  stroke="#6d1730"
                  stroke-width="4"
                />
                <path
                  [attr.d]="
                    gone() > 0.75
                      ? 'M-19 3l7-12 7 18 7-18 7 18 8-14'
                      : 'M-12-8H0L-12 8H0M8-4h9L8 6h9'
                  "
                  fill="none"
                  stroke="#6d1730"
                  stroke-width="4"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </g>
            }
          </g>
        }
      </g>
    }
  </svg>`,
  styleUrl: './theatre-scene.css',
  host: { '[class.is-still]': 'still()', '[class.is-bare]': 'bare()' },
})
export class TheatreScene {
  readonly frame = input.required<TheatreFrame>();
  /** Without the house around it: only the stage, for small pictures. */
  readonly bare = input(false);
  /** Everything stands where it is; for a picture on a card. */
  readonly still = input(false);

  protected readonly viewBox = computed(() =>
    this.bare()
      ? `${px(-STAGE.half)} 60 ${STAGE.half * 200} 470`
      : this.frame().timed
        ? '0 -56 1000 676'
        : '0 -20 1000 640',
  );
  protected readonly look = computed(() => PLACE_LOOKS[this.frame().place]);
  protected readonly trays = computed(() =>
    this.frame().tableau.trays.filter((tray) => !isDish(tray)),
  );
  protected readonly dishes = computed(() => this.frame().tableau.trays.filter(isDish));
  protected readonly happy = computed(() =>
    this.frame().tableau.puppets.some((puppet) => puppet.act === 'happy'),
  );
  /** How bored the audience is: 0 without a timer, 1 when its patience is over. */
  protected readonly gone = computed(() => {
    const { restless, patience } = this.frame();
    return restless ? 1 : patience === null ? 0 : 1 - patience;
  });
  /** Popcorn on the front edge of the stage. */
  protected readonly corn = Array.from({ length: 34 }, (_, n) => [
    70 + ((n * 263) % 860),
    496 + ((n * 37) % 4) * 9,
  ]);
  protected readonly puppetShapes = puppetArt;
  protected readonly nightStars = [
    [120, 120, 5],
    [250, 70, 4],
    [340, 170, 6],
    [470, 90, 5],
    [590, 160, 4],
    [860, 80, 6],
    [910, 220, 4],
  ] as const;
  protected readonly trees = [90, 235, 640, 800, 930] as const;
  protected readonly posts = [70, 180, 290, 400, 510, 620, 730, 840] as const;
  protected readonly heap = [
    [-46, -92],
    [0, -98],
    [46, -92],
    [-24, -120],
    [24, -120],
  ] as const;
  protected readonly audience = [
    [110, '#7a5134'],
    [300, '#8d8790'],
    [500, '#5c4330'],
    [700, '#9a5a32'],
    [890, '#6d7f4a'],
  ] as const;

  protected thing(kind: ThingKind, tint: string | null) {
    return thingArt(kind, tint);
  }
  protected trayLook(tray: TraySpot) {
    return TRAY_LOOKS[tray.kind];
  }
  protected at(x: number, y: number, scale: number): string {
    return `translate(${px(x).toFixed(1)}px, ${py(y).toFixed(1)}px) scale(${scale})`;
  }
  protected boardAt(board: BoardSpot): string {
    return this.at(board.x, board.y + (board.down ? 0 : 3), board.scale);
  }
  protected textSize(board: BoardSpot): number {
    if (board.text) return 30;
    const length = `${board.value ?? this.frame().asked}`.length;
    return (length > 2 ? 32 : 50) * (board.wedge || board.times ? 0.86 : 1);
  }
  protected pilesPath(board: BoardSpot): string {
    return pilesOf(board)
      .map((x) => `M${x} 14h12v14h-12z`)
      .join('');
  }
  protected askSize(cloth: ClothSpot): number {
    return Math.min(56, cloth.height * 40, cloth.width * 38);
  }
  /** A cloth with a wavy hem. */
  protected clothPath({ width, height }: ClothSpot): string {
    const w = width * 100;
    const waves = Math.max(2, Math.round(width / 0.5));
    const step = w / waves;
    const hem = Array.from({ length: waves }, () => `q${-step / 2} 14 ${-step} 0`).join('');
    return `M${-w / 2} ${-height * 100}H${w / 2}V0${hem}z`;
  }
  protected stripes({ width, height }: ClothSpot): string {
    const w = width * 100;
    const count = Math.max(3, Math.round(width / 0.3) | 1);
    const step = w / count;
    return Array.from({ length: Math.floor(count / 2) }, (_, index) => {
      const x = -w / 2 + (index * 2 + 1) * step;
      return `M${x.toFixed(1)} ${-height * 100}h${step.toFixed(1)}V2h${(-step).toFixed(1)}z`;
    }).join('');
  }
}

const isDish = (tray: TraySpot) =>
  tray.kind === 'nest' || tray.kind === 'plate' || tray.kind === 'vase';
