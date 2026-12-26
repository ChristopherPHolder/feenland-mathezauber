import { Component, computed, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { MotionPreference } from '../../core/motion';
import { Bits } from '../../shared/bits/bits-art';
import {
  crabBits,
  crewBits,
  duckBits,
  type Feels,
  hatBits,
  mouseBits,
  sharkBits,
} from './tub-animals';
import { type Cargo, drySeats, kilosOf } from './tub-boards';
import { type TubFrame } from './tub-frame';
import { FOAM, foamAt, foamGone, foamHeap } from './tub-foam';
import { BEFORE, BOAT, CUBE, DECK, GLASS, HOLD, LINE, SEAT, type TubLayout } from './tub-layout';
import { LOOK } from './tub-look';
import { Tub } from './tub-motion';
import { bankBits, boatBits, cargoBits, cargoSign, leakBits, markOf, pieceBits, saltBits, stuffBits } from './tub-pictures'; // prettier-ignore
import { weightOf } from './tub-stuff';

const DEG = 180 / Math.PI;
const round = (n: number) => Math.round(n * 1000) / 1000;

/** The bath without WebGL: the same things in the same places, drawn flat. */
@Component({
  selector: 'app-tub-scene',
  imports: [Bits],
  template: `
    @let at = layout();
    <svg [attr.viewBox]="'0 0 ' + at.width + ' ' + at.height" aria-hidden="true">
      <rect [attr.width]="at.width" [attr.height]="at.height" [attr.fill]="look.tile2" />
      <g [attr.transform]="plane()">
        @for (line of tiles(); track $index) {
          <path [attr.d]="line" [attr.stroke]="look.grout" stroke-width="0.05" />
        }
        @let ground = floor();
        <rect [attr.x]="-30" width="60" height="30" [attr.y]="ground.y" [attr.fill]="look.floor" />
        @if (rises()) {
          @for (ball of foam(); track $index) {
            <circle
              [attr.cx]="ball.x"
              [attr.cy]="ball.y"
              [attr.r]="ball.r"
              [attr.fill]="ball.fill"
              class="foam"
            />
          }
        }
        @for (shelf of at.shelves; track $index) {
          <rect
            [attr.x]="shelf.from"
            [attr.y]="-shelf.y"
            [attr.width]="shelf.to - shelf.from"
            height="0.16"
            rx="0.05"
            [attr.fill]="look.wood"
          />
        }
        @if (rises()) {
          <path [attr.d]="behind()" [attr.fill]="look.deep" />
          @if (frame().late) {
            <g [attr.transform]="'translate(' + (at.glass + 2.3) + ' 0.95)'">
              <g [appBits]="shark"></g>
              <g [appBits]="hat"></g>
            </g>
          }
          <rect
            [attr.x]="at.glass - 1.7"
            y="0"
            width="3.4"
            height="0.2"
            rx="0.08"
            [attr.fill]="look.wood2"
          />
          <rect
            [attr.x]="at.glass + glassHalf"
            [attr.y]="-at.ledge"
            [attr.width]="at.half - at.glass - glassHalf + 0.6"
            height="0.24"
            [attr.fill]="look.wood"
          />
          <g [attr.transform]="'translate(' + (at.glass + glassHalf + 2.2) + ' ' + -at.ledge + ')'">
            <g transform="scale(-1 1)"><g [appBits]="mother()"></g></g>
          </g>
        } @else {
          <path
            [attr.d]="bath()"
            [attr.fill]="look.enamel"
            [attr.stroke]="look.tub"
            stroke-width="0.34"
          />
          @for (ball of foam(); track $index) {
            <circle
              [attr.cx]="ball.x"
              [attr.cy]="ball.y"
              [attr.r]="ball.r"
              [attr.fill]="ball.fill"
              class="foam"
            />
          }
          @if (frame().late) {
            <g [attr.transform]="'translate(' + (at.half - 1.5) + ' 0.1)'">
              <g [appBits]="shark"></g>
              <g [appBits]="hat"></g>
            </g>
          }
        }
        <path [attr.d]="water().back" [attr.fill]="look.water" opacity="0.75" />
        @if (raft(); as raft) {
          <g [attr.transform]="raft.at">
            <rect
              [attr.x]="-raft.half"
              y="0"
              [attr.width]="raft.half * 2"
              height="0.36"
              rx="0.16"
              [attr.fill]="look.wood2"
            />
            <path [attr.d]="'M0 0V-1.850'" [attr.stroke]="look.wood2" stroke-width="0.1" />
            <path d="M.06 -1.800L.95 -1.520 .06 -1.240z" [attr.fill]="look.sail2" />
            @for (seat of raft.seats; track seat.n) {
              <circle
                [attr.cx]="seat.x"
                cy="0.16"
                r="0.13"
                [attr.fill]="seat.open ? '#fff3b0' : look.wood3"
              />
              @if (seat.wet) {
                <g [attr.transform]="'translate(' + seat.x + ' 0)'"><g [appBits]="leak"></g></g>
              }
              @if (seat.open) {
                <ellipse [attr.cx]="seat.x" cy="-0.04" rx="0.42" ry="0.12" class="ring" />
              }
            }
          </g>
        }
        @for (gap of places(); track $index) {
          <ellipse [attr.cx]="gap.x" [attr.cy]="gap.y" rx="0.6" ry="0.14" class="ring" />
        }
        @for (one of things(); track one.key) {
          <g [attr.transform]="one.at" [class.held]="one.held">
            <g [appBits]="one.bits"></g>
            @if (one.says) {
              <g [attr.transform]="one.tag">
                <rect
                  [attr.x]="-one.wide / 2"
                  y="-0.2"
                  [attr.width]="one.wide"
                  height="0.4"
                  rx="0.2"
                  fill="#fff"
                />
                <text y="0.12">{{ one.says }}</text>
              </g>
            }
          </g>
        }
        <path [attr.d]="water().front" [attr.fill]="look.deep" opacity="0.32" />
        <path
          [attr.d]="water().top"
          fill="none"
          [attr.stroke]="look.shine"
          stroke-width="0.07"
          stroke-linecap="round"
        />
        @if (rises()) {
          <path [attr.d]="glass()" fill="#ffffff22" stroke="#fff" stroke-width="0.12" />
          @for (tick of ticks(); track $index) {
            <path
              [attr.d]="tick.d"
              [attr.stroke]="tick.goal ? look.line : '#fff'"
              [attr.stroke-width]="tick.goal ? 0.09 : 0.05"
            />
          }
        }
      </g>
      @if (frame().late) {
        <rect class="dark" [attr.width]="at.width" [attr.height]="at.height" />
      }
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .dark {
      fill: #22305c;
      opacity: 0.24;
    }
    .foam {
      stroke: #b9d6ea;
      stroke-width: 0.025;
    }
    .ring {
      fill: #fff3b066;
      stroke: #fff3b0;
      stroke-width: 0.06;
    }
    .held {
      filter: drop-shadow(0 0 3px #ffd23e);
    }
    text {
      fill: #2b2140;
      font-size: 0.36px;
      font-weight: 700;
      text-anchor: middle;
    }
  `,
})
export class TubScene {
  readonly layout = input.required<TubLayout>();
  readonly frame = input.required<TubFrame>();
  /** How much of the time is gone, 0 to 1. */
  readonly evening = input(0);
  /** The films tell when they stand still. */
  readonly still = input(false);
  protected readonly look = LOOK;
  protected readonly glassHalf = GLASS / 2 + 0.08;
  protected readonly shark = sharkBits();
  protected readonly hat = hatBits();
  protected readonly leak = leakBits();

  private readonly motion = inject(MotionPreference);
  private readonly tub = new Tub();
  /** Goes on with every picture. */
  private readonly tick = signal(0);
  private last = 0;
  private request = 0;

  constructor() {
    effect((onCleanup) => {
      const calm = this.motion.calm() || this.still() || typeof requestAnimationFrame === 'undefined'; // prettier-ignore
      this.tub.take(this.frame(), this.layout(), calm);
      this.tick.update((n) => n + 1);
      if (calm) return;
      this.last = 0;
      const go = (now: number) => {
        const seconds = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0;
        this.last = now;
        this.tub.step(seconds);
        this.tub.happened.splice(0);
        this.tick.update((n) => n + 1);
        this.request = requestAnimationFrame(go);
      };
      this.request = requestAnimationFrame(go);
      onCleanup(() => cancelAnimationFrame(this.request));
    });
    inject(DestroyRef).onDestroy(() => {
      if (this.request) cancelAnimationFrame(this.request);
    });
  }

  private readonly heap = computed(() => foamHeap(this.layout(), this.frame().board));
  /** The foam grows while the time runs out. */
  protected readonly foam = computed(() => {
    const gone = foamGone(this.frame(), this.evening());
    if (gone <= 0) return [];
    return this.heap().map((ball) => {
      const { y, size } = foamAt(ball, gone);
      return { x: round(ball.x), y: round(-y), r: round(size), fill: FOAM[ball.tone] };
    });
  });
  protected readonly rises = computed(() => this.frame().board.kind === 'rise');
  protected readonly plane = computed(() => {
    const { place, unit } = this.layout();
    const { x, y } = place({ x: 0, y: 0 });
    return `translate(${x} ${y}) scale(${unit})`;
  });
  protected readonly tiles = computed(() => {
    const { width, unit, top, low } = this.layout();
    const side = width / unit / 2 + 1;
    const lines: string[] = [];
    for (let y = Math.ceil(low); y < top + 1; y++) lines.push(`M${-side} ${-y}H${side}`);
    for (let x = -Math.ceil(side); x < side; x++) lines.push(`M${x} ${-top}V${-low}`);
    return lines;
  });
  protected readonly floor = computed(() => ({ y: -this.layout().floor + 0.75 }));
  protected readonly bath = computed(() => {
    const { half, floor } = this.layout();
    const [side, low] = [half + 0.17, -floor + 0.17];
    return `M${-side} -0.5V${low - 0.8}q0 .8 .8 .8H${side - 0.8}q.8 0 .8 -.8V-0.5`;
  });
  /** The bath behind the glass. */
  protected readonly behind = computed(() => {
    const { width, unit, low } = this.layout();
    const side = width / unit / 2 + 1;
    return `M${-side} 0.750H${side}V${-low + 1}H${-side}z`;
  });
  protected readonly water = computed(() => {
    this.tick();
    const { floor, glass } = this.layout();
    const { water, level } = this.tub;
    const rises = this.rises();
    const [from, to] = [water.from, water.to];
    const calm = this.motion.calm();
    const top = Array.from({ length: 41 }, (_, n) => {
      const x = from + ((to - from) * n) / 40;
      return `${round(x)} ${round(-(level + water.at(x, calm)))}`;
    });
    const low = rises ? 0 : -floor;
    const d = `M${top.join('L')}L${to} ${low}L${from} ${low}z`;
    return { back: d, front: d, top: `M${top.join('L')}`, glass };
  });
  protected readonly glass = computed(() => {
    const { glass, ledge } = this.layout();
    const side = GLASS / 2 + 0.04;
    return `M${glass - side} ${-(ledge + 0.55)}V0H${glass + side}V${-(ledge + 0.55)}`;
  });
  protected readonly ticks = computed(() => {
    const { board } = this.frame();
    const { glass } = this.layout();
    if (board.kind !== 'rise') return [];
    return Array.from({ length: board.goal + 1 }, (_, n) => {
      const goal = n === board.goal;
      const x = glass - GLASS / 2;
      return { d: `M${x} ${-(BEFORE + n * LINE)}h${goal ? GLASS : 0.34}`, goal };
    });
  });
  protected readonly mother = computed(() => duckBits(this.frame().solved ? 'glad' : 'waits', false)); // prettier-ignore
  protected readonly raft = computed(() => {
    this.tick();
    const { board, hold, goals, solved } = this.frame();
    if (board.kind !== 'raft') return null;
    const y = -(DECK + this.tub.water.at(0, this.motion.calm()) * 0.7);
    return {
      at: `translate(0 ${round(y)}) rotate(${round(this.tub.lean * DEG)})`,
      half: board.seats * SEAT + 0.62,
      seats: Array.from({ length: board.seats * 2 }, (_, n) => {
        const seat = n < board.seats ? n - board.seats : n - board.seats + 1;
        const open = (hold !== null || (!!board.take && !solved)) && !goals.some((goal) => goal.at === 'seat' && goal.seat === seat); // prettier-ignore
        const wet = !drySeats(board).includes(seat);
        return { n: seat, x: seat * SEAT, open: open && !wet, wet };
      }),
    };
  });
  /** Where the next thing goes. */
  protected readonly places = computed(() => {
    const { board, goals, solved } = this.frame();
    const { gaps, floor } = this.layout();
    if (board.kind !== 'hop' || solved) return [];
    const at = board.wants === 'float' ? 'float' : 'sink';
    return gaps
      .filter((x) => !goals.some((goal) => goal.at === at && Math.abs(goal.x - x) < 0.01))
      .slice(0, board.wants === 'float' ? 1 : undefined)
      .map((x) => ({ x, y: board.wants === 'float' ? 0 : -floor - 0.04 }));
  });
  protected readonly things = computed(() => {
    this.tick();
    const { board, hold, start } = this.frame();
    const { glass, half, floor } = this.layout();
    const { bodies, hero } = this.tub;
    const feels: Feels = hero.mood === 'oh' ? 'oh' : hero.mood === 'waits' ? 'waits' : 'glad';
    const at = (x: number, y: number, turn = 0) => `translate(${round(x)} ${round(-y)}) rotate(${round(turn * DEG)})`; // prettier-ignore
    const plain = { says: '', tag: '', wide: 0.5, held: false };
    const cargo = <T extends object>({ kilos, look }: Cargo, one: T) => ({ ...one, bits: cargoBits(look), says: `${kilos} kg`, wide: 0.92, tag: `translate(0 ${-cargoSign[look]})` }); // prettier-ignore
    const all = bodies.map((body, n) => {
      const one = { ...plain, key: `${n}`, at: at(body.x, body.y, body.turn) };
      if (board.kind === 'hop') return { ...one, bits: stuffBits(board.things[n]!) };
      if (board.kind === 'rise') {
        const piece = board.pieces[n]!;
        const tag = `translate(0 ${piece.cubes > 2 ? -CUBE : -CUBE / 2})`;
        return { ...one, bits: pieceBits(piece, body.flip), says: board.kilos ? `${kilosOf(piece)} kg` : '', wide: 1.05, tag }; // prettier-ignore
      }
      if (board.kind === 'load') return cargo(board.cargo[n]!, one);
      const who = board.crew[n] ?? board.aboard[n - board.crew.length]!.who;
      const wet = body.phase === 'water' || (body.phase === 'arc' && body.goal.at === 'float');
      return { ...one, bits: crewBits(who, wet ? 'oh' : feels === 'oh' ? 'oh' : feels), says: `${weightOf(who)}`, tag: 'translate(0 -0.100)', wide: 0.42, held: hold === n }; // prettier-ignore
    });
    const before = start.map((goal, n) => ({
      ...plain,
      key: `start ${n}`,
      at: at(glass + goal.x, goal.y),
      bits: board.kind === 'rise' ? pieceBits(board.start[n]!, goal.flip) : [],
    }));
    const bits = board.kind === 'rise' ? duckBits(feels) : board.kind === 'hop' && board.wants === 'sink' ? crabBits(feels) : mouseBits(feels); // prettier-ignore
    const me = { ...plain, key: 'hero', at: at(hero.x, hero.y, hero.turn), bits };
    if (board.kind === 'load') {
      const deck = this.tub.deck + this.tub.water.at(0, this.motion.calm()) * 0.5;
      const boat = { ...plain, key: 'boat', at: at(0, deck), bits: boatBits(board.goal), says: `${board.goal} kg`, wide: 0.95, tag: `translate(${BOAT - 0.8} ${markOf(board.goal)})` }; // prettier-ignore
      const there = board.start.map((one, n) => cargo(one, { ...plain, key: `start ${n}`, at: at(HOLD[n]!, deck) })); // prettier-ignore
      return [boat, ...there, ...all, me];
    }
    const banks =
      board.kind === 'hop' && board.wants === 'float'
        ? [-1, 1].map((side) => ({ ...plain, key: `bank ${side}`, at: at(side * (half - 0.72), 0), bits: bankBits(side) })) // prettier-ignore
        : [];
    if (board.kind === 'hop' && board.salt) banks.push({ ...plain, key: 'salt', at: at(half - 1.1, floor), bits: saltBits() }); // prettier-ignore
    return [...banks, ...before, ...all, me];
  });
}
