import { Component, computed, inject, input } from '@angular/core';
import { AnimalFace } from '../../shared/animals/animal-face';
import { LocaleService } from '../../core/locale';
import { STONE, TurtleField } from './turtle-art';
import { ANIMAL_OF, MOST_ANIMALS, type TurtleFrame } from './turtle-frame';
import { coveredBy, isField, type Shell } from './turtle-land';
import { layoutFor, project, RIM, spotBox } from './turtle-layout';

/** The turtle without WebGL: the same land at the same places, drawn flat. */
@Component({
  selector: 'app-turtle-scene',
  imports: [AnimalFace, TurtleField],
  template: `
    <svg [attr.viewBox]="'0 0 ' + at().width + ' ' + at().height" aria-hidden="true">
      @for (turtle of turtles(); track turtle.key) {
        <g [attr.transform]="turtle.transform">
          <g fill="#5fb36a" stroke="#2f6b45" stroke-width="0.060">
            <ellipse
              [attr.cx]="turtle.head.x"
              [attr.cy]="turtle.head.y"
              [attr.rx]="turtle.head.rx"
              [attr.ry]="turtle.head.ry"
            />
            @for (fin of turtle.fins; track $index) {
              <ellipse
                rx="0.720"
                ry="0.360"
                [attr.transform]="'translate(' + fin.x + ' ' + fin.y + ') rotate(' + fin.turn + ')'"
              />
            }
          </g>
          <rect
            [attr.x]="-turtle.w"
            [attr.y]="-turtle.h"
            [attr.width]="turtle.w * 2"
            [attr.height]="turtle.h * 2 + 0.16"
            rx="0.700"
            fill="#8a5a2c"
          />
          <rect
            [attr.x]="-turtle.w"
            [attr.y]="-turtle.h"
            [attr.width]="turtle.w * 2"
            [attr.height]="turtle.h * 2"
            rx="0.700"
            fill="#d29a55"
          />
          <g fill="#1d1a33">
            <circle [attr.cx]="turtle.head.x - 0.2" [attr.cy]="turtle.head.y + 0.1" r="0.090" />
            <circle [attr.cx]="turtle.head.x + 0.2" [attr.cy]="turtle.head.y + 0.1" r="0.090" />
          </g>
          @for (cell of turtle.cells; track cell.at) {
            <g [attr.transform]="cell.transform">
              @if (cell.field; as field) {
                <g appTurtleField [field]="field" [round]="8" [outlined]="cell.lit" />
              } @else if (cell.stone) {
                <rect width="100" height="100" rx="10" fill="#c08a4a" />
                <path d="M14 70q4-44 36-46 34 2 38 46-36 16-74 0z" [attr.fill]="stone" />
                <path d="M30 44q10-14 26-10" fill="none" stroke="#c3c7d1" stroke-width="6" />
              } @else {
                <rect x="4" y="4" width="92" height="92" rx="14" fill="#e8b06a" />
              }
            </g>
          }
        </g>
      }
      @if (held(); as held) {
        <g class="held">
          @for (half of held; track $index) {
            <g [attr.transform]="half.transform">
              <rect width="100" height="100" y="14" rx="12" fill="#0003" />
              <g appTurtleField [field]="half.field" transform="translate(0 -8)" />
            </g>
          }
        </g>
      }
    </svg>
    @for (one of animals(); track one.key) {
      <app-animal-face
        class="animal"
        [kind]="one.kind"
        [style.left.px]="one.x"
        [style.top.px]="one.y"
        [style.width.px]="one.size"
        [style.height.px]="one.size"
      />
    }
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      height: 100%;
      overflow: hidden;
      background: linear-gradient(#a6e6ee, #4fb8d6 60%, #2c93bf);
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .animal {
      position: absolute;
    }
    @media (prefers-reduced-motion: no-preference) {
      .animal {
        animation: hop-out 0.45s cubic-bezier(0.3, 1.7, 0.5, 1) both;
      }
    }
    @keyframes hop-out {
      from {
        transform: scale(0);
      }
    }
    :host-context(.calm-motion) .animal {
      animation: none;
    }
  `,
})
export class TurtleScene {
  protected readonly i = inject(LocaleService);
  protected readonly stone = STONE;
  readonly frame = input.required<TurtleFrame>();
  readonly timed = input(false);
  readonly width = input(0);
  readonly height = input(0);

  protected readonly at = computed(() => {
    const { shell, rival } = this.frame();
    return layoutFor(this.width(), this.height(), shell, { timed: this.timed(), rival: !!rival });
  });

  protected readonly turtles = computed(() => {
    const at = this.at();
    const { shell, rival, counting, held } = this.frame();
    const lit = counting?.fields ?? held?.joins ?? [];
    const own = this.draw('own', shell, lit, project(at, 0, 0, 0), at.scale, at.aside ? 1 : 0);
    if (!rival || !at.rival) return [own];
    const { x, z, size } = at.rival;
    return [
      this.draw('rival', rival, [], project(at, x, 0, z), at.scale * size, at.aside ? 1 : 0),
      own,
    ];
  });

  /** A turtle in units of its fields, squeezed as the camera sees it. */
  private draw(
    key: string,
    shell: Shell,
    lit: readonly number[],
    middle: { x: number; y: number },
    scale: number,
    aside: number,
  ) {
    const { cols, rows, spots } = shell;
    const w = cols / 2 + RIM;
    const h = rows / 2 + RIM;
    return {
      key,
      w,
      h,
      transform: `translate(${middle.x} ${middle.y}) scale(${scale} ${scale * 0.83})`,
      head: aside
        ? { x: w + 0.5, y: 0, rx: 0.72, ry: 0.62 }
        : { x: 0, y: h + 0.55, rx: 0.62, ry: 0.72 },
      fins: [
        { x: -w, y: -h + 0.4, turn: 40 },
        { x: w, y: -h + 0.4, turn: -40 },
        { x: -w, y: h - 0.4, turn: -35 },
        { x: w, y: h - 0.4, turn: 35 },
      ],
      cells: spots.map((spot, index) => ({
        at: index,
        field: isField(spot) ? spot : null,
        stone: spot === 'stone',
        lit: lit.includes(index),
        transform: `translate(${(index % cols) - cols / 2} ${Math.floor(index / cols) - rows / 2}) scale(.01)`,
      })),
    };
  }

  protected readonly held = computed(() => {
    const { held, shell } = this.frame();
    const covered = held && coveredBy(shell, held.place);
    if (!covered) return null;
    return covered.map((spot, half) => {
      const box = spotBox(this.at(), spot);
      return {
        field: held.tile.halves[half]!,
        transform: `translate(${box.x} ${box.y}) scale(${box.width / 100} ${box.height / 100})`,
      };
    });
  });

  protected readonly animals = computed(() => {
    const { animals, shell } = this.frame();
    return animals.flatMap((count, spot) => {
      const field = shell.spots[spot]!;
      if (!count || !isField(field)) return [];
      const box = spotBox(this.at(), spot);
      const shown = Math.min(count, MOST_ANIMALS);
      const size = box.width * (shown > 2 ? 0.44 : 0.52);
      return Array.from({ length: shown }, (_, n) => ({
        key: `${spot} ${n}`,
        kind: ANIMAL_OF[field.land],
        size,
        x: box.x + box.width * (shown === 1 ? 0.5 : n % 2 ? 0.74 : 0.26) - size / 2,
        y: box.y + box.height * (shown < 3 ? 0.42 : n < 2 ? 0.26 : 0.66) - size / 2,
      }));
    });
  });
}
