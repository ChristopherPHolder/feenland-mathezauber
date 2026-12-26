import { Component, computed, input } from '@angular/core';
import { cornerOf, type Mark, signed, sumText } from './agent-code';

/** The secret signs, 24 x 24 each, filled with one colour. */
export const SIGN_ART: readonly string[] = [
  // Star, moon, sun
  'M12 2l3 6.700 7.300.8-5.400 5 1.500 7.200L12 18l-6.400 3.700 1.500-7.200-5.400-5 7.300-.8z',
  'M15 2a10.300 10.300 0 1 0 7 14.500A8.600 8.600 0 0 1 15 2z',
  'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM10.700 1h2.600v4h-2.600zM10.700 19h2.600v4h-2.600zM1 10.700h4v2.600H1zM19 10.700h4v2.600h-4zM3.300 5.100l1.800-1.800L8 6.200 6.200 8zM16 17.800l1.800-1.800 2.900 2.900-1.800 1.800zM18.900 3.300l1.800 1.800L17.800 8 16 6.200zM6.200 16L8 17.800l-2.900 2.900-1.800-1.800z',
  // Heart, key, umbrella
  'M12 21.500C4 15.500 1.500 12 1.500 8.200 1.500 5 4 2.800 6.800 2.800c2.200 0 4 1.200 5.200 3 1.200-1.800 3-3 5.200-3 2.800 0 5.300 2.200 5.300 5.400 0 3.800-2.500 7.300-10.500 13.300z',
  'M7.500 2a6 6 0 0 0 0 12 6 6 0 0 0 3.400-1.100L19.500 22l2.500-2.500-1.800-1.800 1.600-1.600-2.300-2.300-1.600 1.600-5-5A6 6 0 0 0 7.500 2zm0 3.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5z',
  'M13.300 3.100V1.500h-2.600v1.600C5.500 3.700 1.500 8 1.500 13c1.200-1.400 2.300-2 3.500-2s2.300.7 3.500 2.200c.6-.8 1.300-1.400 2.200-1.800v7.800c0 .9-.5 1.400-1.200 1.400s-1.200-.5-1.200-1.300H5.700c0 2.300 1.600 3.900 3.800 3.900s3.800-1.600 3.800-4v-7.800c.9.400 1.600 1 2.200 1.800C16.700 11.700 17.800 11 19 11s2.300.6 3.500 2c0-5-4-9.300-9.200-9.900z',
  // Fish, house, tree
  'M1 5.500l5.500 4C8.300 6.700 11 5 14.200 5 18.500 5 21.500 8 23 12c-1.500 4-4.500 7-8.800 7-3.200 0-5.900-1.700-7.700-4.500l-5.500 4L3 12zM17.500 9a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3z',
  'M12 1.500L1 11.500h3V22h6v-6.500h4V22h6V11.500h3z',
  'M12 1L5 9.500h2.800L3 16h7.200v7h3.600v-7H21l-4.800-6.500H19z',
  // Bell, cup, boat
  'M12 1.500a1.800 1.800 0 0 0-1.800 1.900C6.900 4.200 5 7 5 10.500c0 4.500-1.300 6-3 7.500h20c-1.700-1.500-3-3-3-7.500 0-3.500-1.900-6.300-5.200-7.100A1.800 1.800 0 0 0 12 1.500zM9 19.500a3 3 0 0 0 6 0z',
  'M2.500 5v8.500c0 3.600 2.800 6.500 6.300 6.500h2c2.700 0 5-1.700 5.900-4.200h1.100a5 5 0 0 0 0-10h-.8V5zm14.500 3.700h.7a2.100 2.100 0 0 1 0 4.200H17z',
  'M11 1.500v13H2.500zM13 4.500c4 2.500 6.500 6 7.500 10H13zM1 16.500h22c-1.200 4-3.500 6-6.500 6h-9c-3 0-5.300-2-6.500-6z',
  // Bolt, cloud, flower
  'M14.500 1L3.500 13.500h6L8 23l12.500-13.500h-7z',
  'M6.500 20a5.500 5.500 0 0 1-.8-10.900A7 7 0 0 1 19 8.700 5.700 5.700 0 0 1 18 20z',
  'M12 1a4.200 4.200 0 0 0-4.100 5.100 4.200 4.200 0 1 0-1 8 4.200 4.200 0 1 0 5.100 6 4.200 4.200 0 1 0 5.100-6 4.200 4.200 0 1 0-1-8A4.200 4.200 0 0 0 12 1zm0 8.500a3 3 0 1 1 0 6 3 3 0 0 1 0-6z',
  // Mushroom, crown, anchor
  'M12 2C6 2 1.500 6.500 1.500 12c0 1.300 1 2 2.200 2H9l-1 6c-.2 1.300.7 2.300 2 2.300h4c1.300 0 2.200-1 2-2.300l-1-6h5.300c1.200 0 2.200-.7 2.200-2C22.500 6.500 18 2 12 2zM8 6a1.900 1.900 0 1 1 0 3.800A1.900 1.900 0 0 1 8 6zm7.500-.5a2.200 2.200 0 1 1 0 4.400 2.200 2.200 0 0 1 0-4.400z',
  'M1.500 6l5.500 4.500L12 3l5 7.500L22.500 6 20 17H4zM4 18.500h16V21.500H4z',
  'M12 1a3.500 3.500 0 0 0-1.400 6.700v1.800H6.500v2.800h4.100v7.500c-2.900-.4-5-2-5.700-4.200l1.900-.9L2.500 11 1 17.500l1.500-.6C3.800 20.600 7.400 23 12 23s8.200-2.400 9.500-6.100l1.500.6-1.500-6.500-4.300 3.700 1.900.9c-.7 2.200-2.800 3.800-5.700 4.200v-7.500h4.100V9.500h-4.100V7.700A3.500 3.500 0 0 0 12 1zm0 2.300a1.300 1.300 0 1 1 0 2.600 1.300 1.300 0 0 1 0-2.600z',
];

/** The lines round a place of the corner code, 24 x 24. */
export function cornerArt(letter: string): { readonly path: string; readonly dot: string } {
  const { walls, wedge, dot } = cornerOf(letter);
  const [top, right, bottom, left] = walls;
  const path =
    wedge === null
      ? [top && 'M4 4H20', right && 'M20 4V20', bottom && 'M4 20H20', left && 'M4 4V20']
          .filter(Boolean)
          .join('')
      : ['M4 5l8 13 8-13', 'M5 4l13 8-13 8', 'M19 4L6 12l13 8', 'M4 19l8-13 8 13'][wedge]!;
  const [x, y] = wedge === null ? [12, 12] : [[12, 6], [6, 12], [18, 12], [12, 18]][wedge]!; // prettier-ignore
  return { path, dot: dot ? `M${x! - 2} ${y}a2 2 0 1 0 4 0a2 2 0 1 0-4 0` : '' };
}

/** One place of a message: a sign, a corner, a number, a sum, a jump along the alphabet, or a letter. */
@Component({
  selector: 'app-agent-mark',
  template: `
    @let one = mark();
    @switch (one.kind) {
      @case ('sign') {
        <svg viewBox="0 0 24 24"><path [attr.d]="signs[one.sign]" /></svg>
      }
      @case ('corner') {
        <svg viewBox="0 0 24 24">
          <path class="walls" [attr.d]="corner()!.path" />
          <path [attr.d]="corner()!.dot" />
        </svg>
      }
      @case ('number') {
        <span class="text" [style.--long]="2">{{ one.n }}</span>
      }
      @case ('sum') {
        <span class="text" [style.--long]="sum().length * 0.82">{{ sum() }}</span>
      }
      @case ('jump') {
        <span class="text jump" [style.--long]="3">
          <svg viewBox="0 0 24 12" [class.back]="one.by < 0">
            <path class="walls" d="M2 11Q11-3 20 8M20 8l-.5-6M20 8l-6 .5" />
          </svg>
          {{ jump() }}
        </span>
      }
      @case ('letter') {
        <span class="text" [style.--long]="1.7">{{ one.letter }}</span>
      }
    }
  `,
  styles: `
    :host {
      display: grid;
      place-items: center;
      container-type: size;
      min-width: 0;
      min-height: 0;
      color: inherit;
    }
    svg {
      display: block;
      width: min(86cqw, 86cqh);
      fill: currentColor;
      fill-rule: evenodd;
      overflow: visible;
    }
    .walls {
      fill: none;
      stroke: currentColor;
      stroke-width: 2.8;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .text {
      font-size: min(calc(150cqw / var(--long)), 72cqh);
      font-weight: 700;
      line-height: 1;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }
    .jump {
      display: grid;
      justify-items: center;
      font-size: min(50cqw, 50cqh);
    }
    .jump svg {
      width: min(66cqw, 72cqh);
    }
    .jump .back {
      scale: -1 1;
    }
  `,
  host: { 'aria-hidden': 'true' },
})
export class AgentMark {
  readonly mark = input.required<Mark>();
  protected readonly signs = SIGN_ART;
  protected readonly corner = computed(() => {
    const mark = this.mark();
    return mark.kind === 'corner' ? cornerArt(mark.letter) : null;
  });
  protected readonly sum = computed(() => {
    const mark = this.mark();
    return mark.kind === 'sum' ? sumText(mark.a, mark.b) : '';
  });
  protected readonly jump = computed(() => {
    const mark = this.mark();
    return mark.kind === 'jump' ? signed(mark.by) : '';
  });
}
