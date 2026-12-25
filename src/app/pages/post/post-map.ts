import { Component, computed, input } from '@angular/core';
import { DRAGON_BODY, DRAGON_WINGS, faceArt, houseArt, OFFICE_ART } from './post-art';
import type { PostFrame } from './post-frame';
import { type Field, onPlan, SIZE, type Villager } from './post-village';

const CELL = 100;

/** Tufts and flowers, so a plain field is not an empty square. */
const TUFTS = [
  'M20 78l4-10l4 10M30 80l3-7l3 7',
  'M70 26l4-10l4 10M80 28l3-7l3 7',
  'M24 28l4-10l4 10',
  'M66 82l4-10l4 10M76 84l3-7l3 7',
] as const;

const standing = ({ x, y }: Field, spin: number) =>
  `translate(${x * CELL + 50}px, ${y * CELL + 50}px) rotate(${spin * 90}deg) scale(0.86)`;

/**
 * The village drawn flat, from above, on 5 × 5 fields. It stands in for the 3D village where
 * there is no WebGL and plays the demo film; `plan` makes it the plan of the village: every house
 * is the same roof there, and only the pond, the post office and the ways tell where one is.
 */
@Component({
  selector: 'app-post-map',
  template: `<svg [attr.viewBox]="box()" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <rect class="ground" x="-6" y="-6" [attr.width]="512" [attr.height]="512" rx="22" />
    @for (tile of tiles; track $index) {
      <g [attr.transform]="tile.at">
        <rect class="tile" [class.odd]="tile.odd" x="3" y="3" width="94" height="94" rx="12" />
        @if (tile.tuft; as tuft) {
          <path class="tuft" [attr.d]="tuft" />
        }
      </g>
    }
    @if (frame().names) {
      @for (letter of 'ABCDE'; track letter) {
        <text class="name" [attr.x]="$index * 100 + 50" y="532">{{ letter }}</text>
        <text class="name" x="-24" [attr.y]="$index * 100 + 60">{{ 5 - $index }}</text>
      }
    }
    @for (pond of ponds(); track $index) {
      <g [attr.transform]="pond">
        <path class="water" d="M8 52Q6 14 48 14Q94 10 94 50Q96 88 52 87Q10 90 8 52z" />
        <path class="ripple" d="M24 42q8-6 16 0t16 0M44 64q8-6 16 0t16 0" />
        <path class="lily" d="M34 66l12-5a13 10 0 1 1-5-8z" />
      </g>
    }
    @for (wind of winds(); track $index) {
      <g [attr.transform]="wind">
        <path class="wind" d="M30 78V54M50 84V46M70 78V54" />
        <path class="wind" d="M18 60L30 44L42 60M36 40L50 20L64 40M58 60L70 44L82 60" />
      </g>
    }
    @for (dot of trail(); track $index) {
      <circle class="dot" [attr.cx]="dot.x" [attr.cy]="dot.y" r="7" />
    }
    <g [attr.transform]="office()">
      @if (plan()) {
        <path class="office-roof" d="M14 24h72v52H14z" />
        <path class="ridge" d="M14 50h72" />
        <path class="letter" d="M33 34h34v24H33zM33 34l17 14l17-14" />
      } @else {
        <g transform="translate(6 2) scale(0.88)">
          @for (part of officeArt; track $index) {
            <path
              [attr.d]="part.d"
              [attr.fill]="part.fill ?? 'none'"
              [attr.stroke]="part.line"
              [attr.stroke-width]="part.width"
            />
          }
        </g>
      }
    </g>
    @for (house of houses(); track house.who) {
      <g [attr.transform]="house.at">
        @if (plan()) {
          <path class="roof" d="M20 20h60v60H20z" />
          <path class="ridge" d="M20 20L42 50L20 80M80 20L58 50L80 80M42 50H58" />
        } @else {
          @if (house.wanted) {
            <rect class="wanted" x="1" y="1" width="98" height="98" rx="14" />
          }
          <g transform="translate(6 4) scale(0.88)">
            @for (part of house.art; track $index) {
              <path
                [attr.d]="part.d"
                [attr.fill]="part.fill ?? 'none'"
                [attr.stroke]="part.line"
                [attr.stroke-width]="part.width"
              />
            }
          </g>
        }
      </g>
    }
    @for (cat of cats(); track $index) {
      <g [attr.transform]="cat">
        @if (plan()) {
          <path class="hut" d="M22 30h56v46H22z" />
        } @else {
          <path class="hut" d="M20 58h60v30H20zM14 60L50 40L86 60z" />
        }
        <path class="tail" d="M66 48q20-4 14-24" />
        <path class="cat" d="M32 50Q28 28 34 14L43 22H57L66 14Q72 28 68 50Q50 60 32 50z" />
        <circle cx="43" cy="33" r="3.4" fill="#ffe066" />
        <circle cx="57" cy="33" r="3.4" fill="#ffe066" />
        <path class="whisker" d="M46 42l4 3l4-3M36 40l-12-3M64 40l12-3" />
      </g>
    }
    @for (one of loose(); track $index) {
      <g class="loose" [attr.transform]="one.at" [class.taken]="one.taken">
        <path class="letter" d="M26 36h48v32H26zM26 36l24 19l24-19" />
        <circle cx="50" cy="55" r="5" fill="#d8433b" />
      </g>
    }
    @if (star(); as star) {
      <path
        class="star"
        [attr.transform]="star"
        d="M50 12l11 24l26 3l-19 18l5 26l-23-13l-23 13l5-26l-19-18l26-3z"
      />
    }
    @if (opened(); as face) {
      <g class="opened" [attr.transform]="face.at">
        @for (part of face.art; track $index) {
          <path
            [attr.d]="part.d"
            [attr.fill]="part.fill ?? 'none'"
            [attr.stroke]="part.line"
            [attr.stroke-width]="part.width"
          />
        }
        @if (face.glad) {
          <path class="heart" d="M36-12q-11-8-7-15q5-4 7 3q2-7 7-3q4 7-7 15z" />
        }
      </g>
    }
    @if (ghost(); as ghost) {
      <g class="ghost" [style.transform]="ghost">
        <path class="nose" d="M-13-56L0-72L13-56" />
        @for (part of [wings, body]; track $index) {
          @for (path of part; track $index) {
            <path
              [attr.d]="path.d"
              [attr.fill]="path.fill ?? 'none'"
              [attr.stroke]="path.line"
              [attr.stroke-width]="path.width"
            />
          }
        }
      </g>
    }
    @if (!plan()) {
      <g
        class="dragon"
        [class.home]="frame().landing === 'home'"
        [class.splash]="frame().landing === 'pond'"
        [style.transform]="dragon()"
        [style.transition-duration]="frame().ms + 'ms'"
      >
        <path class="nose" d="M-13-56L0-72L13-56" />
        <g class="wings">
          @for (part of wings; track $index) {
            <path
              [attr.d]="part.d"
              [attr.fill]="part.fill ?? 'none'"
              [attr.stroke]="part.line"
              [attr.stroke-width]="part.width"
            />
          }
        </g>
        @for (part of body; track $index) {
          <path
            [attr.d]="part.d"
            [attr.fill]="part.fill ?? 'none'"
            [attr.stroke]="part.line"
            [attr.stroke-width]="part.width"
          />
        }
      </g>
      @if (puff(); as at) {
        <g class="puff" [attr.transform]="at">
          @if (frame().landing === 'pond') {
            <path
              class="drops"
              d="M18 30q-7 12 0 14q7-2 0-14M82 30q-7 12 0 14q7-2 0-14M50 2q-7 12 0 14q7-2 0-14M34 14q-5 9 0 11q5-2 0-11M66 14q-5 9 0 11q5-2 0-11"
            />
          } @else {
            <path class="bang" d="M50 6v16M16 20l12 12M84 20l-12 12M4 54h16M96 54h-16" />
          }
        </g>
      }
    }
  </svg>`,
  styleUrl: './post-map.css',
  host: {
    '[class.is-plan]': 'plan()',
    '[class.is-still]': 'still()',
    '[class.is-timed]': 'frame().timed && !plan()',
  },
})
export class PostMap {
  readonly frame = input.required<PostFrame>();
  /** The plan: only roofs, nobody flies over it. */
  readonly plan = input(false);
  /** Quarter turns of the plan, to the right. */
  readonly turn = input(0);
  /** The field the plan asks about. */
  readonly mark = input<Field | null>(null);
  /** A picture that never moves. */
  readonly still = input(false);

  protected readonly wings = DRAGON_WINGS;
  protected readonly body = DRAGON_BODY;
  protected readonly officeArt = OFFICE_ART;
  protected readonly tiles = Array.from({ length: SIZE * SIZE }, (_, index) => ({
    at: `translate(${(index % SIZE) * CELL} ${Math.floor(index / SIZE) * CELL})`,
    odd: index % 2 === 1,
    tuft: index % 3 === 1 ? TUFTS[index % TUFTS.length]! : null,
  }));
  protected readonly box = computed(() =>
    this.frame().names ? '-52 -10 562 556' : '-10 -10 520 520',
  );

  private place(field: Field): string {
    const { x, y } = onPlan(field, this.turn());
    return `translate(${x * CELL} ${y * CELL})`;
  }
  private readonly village = computed(() => this.frame().village);
  protected readonly office = computed(() => this.place(this.village().office));
  protected readonly ponds = computed(() => this.village().ponds.map((at) => this.place(at)));
  protected readonly cats = computed(() => this.village().cats.map((at) => this.place(at)));
  protected readonly winds = computed(() =>
    this.village().winds.map(
      ({ at, to }) => `${this.place(at)} rotate(${(to + this.turn()) * 90} 50 50)`,
    ),
  );
  protected readonly houses = computed(() =>
    this.village().houses.map(({ who, at }) => ({
      who,
      at: this.place(at),
      art: houseArt(who),
      wanted: this.frame().to === who,
    })),
  );
  protected readonly loose = computed(() =>
    this.frame().loose.map(({ at, taken }) => ({ at: this.place(at), taken })),
  );
  protected readonly trail = computed(() =>
    this.plan()
      ? []
      : this.frame().trail.map(({ x, y }) => ({ x: x * CELL + 50, y: y * CELL + 50 })),
  );
  protected readonly star = computed(() => {
    const at = this.mark();
    return at && this.place(at);
  });
  protected readonly dragon = computed(() => {
    const { pose, spin } = this.frame();
    return standing(pose, spin);
  });
  protected readonly ghost = computed(() => {
    const { ghost } = this.frame();
    return ghost && !this.plan() ? standing(ghost.pose, ghost.pose.heading) : null;
  });
  protected readonly opened = computed(() => {
    const { door, landing } = this.frame();
    if (this.plan() || !door) return null;
    const { x, y } = this.at(door);
    return {
      at: `translate(${x * CELL + 50} ${Math.max(20, y * CELL - 6)}) scale(1.15)`,
      art: faceArt(door),
      glad: landing === 'home',
    };
  });
  protected readonly puff = computed(() => {
    const { landing, pose } = this.frame();
    return landing === 'pond' || landing === 'cat' || landing === 'edge' ? this.place(pose) : null;
  });
  private at(who: Villager): Field {
    return this.village().houses.find((house) => house.who === who)!.at;
  }
}
