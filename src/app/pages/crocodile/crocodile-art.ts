import { NgTemplateOutlet } from '@angular/common';
import { Component, input } from '@angular/core';
import type { HatId } from './crocodile-score';
/**
 * Decorative crocodile: a side view whose jaws open toward the bigger number, a content front
 * view, or just a hat for the wardrobe. Hats are drawn with their brim at the origin.
 */
@Component({
  selector: 'app-crocodile',
  template: `@if (kind() === 'front') {
      <svg viewBox="0 0 160 100" aria-hidden="true" class="front">
        <circle cx="52" cy="34" r="15" class="skin" />
        <circle cx="108" cy="34" r="15" class="skin" />
        <rect x="26" y="36" width="108" height="58" rx="29" class="skin" />
        <circle cx="52" cy="32" r="8" fill="#fff" />
        <circle cx="108" cy="32" r="8" fill="#fff" />
        <circle cx="54" cy="33" r="4" class="ink" />
        <circle cx="110" cy="33" r="4" class="ink" />
        <circle cx="68" cy="58" r="3" class="dark" />
        <circle cx="92" cy="58" r="3" class="dark" />
        <path d="M46 72 Q80 92 114 72" class="smile" />
        <path d="M58 76 l3 6 3-6M96 76 l3 6 3-6" class="smile thin" />
        <svg:g class="hat" transform="translate(80 22) scale(1.1)">
          <ng-container *ngTemplateOutlet="hatArt" />
        </svg:g>
      </svg>
    } @else if (kind() === 'waiting') {
      <svg viewBox="0 0 160 100" aria-hidden="true" class="waiting">
        <circle cx="52" cy="34" r="15" class="skin" />
        <circle cx="108" cy="34" r="15" class="skin" />
        <rect x="26" y="36" width="108" height="58" rx="29" class="skin" />
        <circle cx="52" cy="32" r="8" fill="#fff" />
        <circle cx="108" cy="32" r="8" fill="#fff" />
        <circle cx="52" cy="36" r="4" class="ink" />
        <circle cx="108" cy="36" r="4" class="ink" />
        <path d="M42 24 Q52 20 62 24M98 24 Q108 20 118 24" class="brow" />
        <circle cx="68" cy="58" r="3" class="dark" />
        <circle cx="92" cy="58" r="3" class="dark" />
        <path d="M56 76 Q80 80 104 76" class="smile" />
        <svg:g class="hat" transform="translate(80 22) scale(1.1)">
          <ng-container *ngTemplateOutlet="hatArt" />
        </svg:g>
      </svg>
    } @else if (kind() === 'hat') {
      <svg viewBox="-24 -34 48 46" aria-hidden="true" class="only-hat">
        <svg:g class="hat" transform="translate(0 2)">
          <ng-container *ngTemplateOutlet="hatArt" />
        </svg:g>
      </svg>
    } @else {
      <svg
        viewBox="0 0 160 100"
        aria-hidden="true"
        class="profile"
        [class.flip]="facing() === 'left'"
        [class.open]="open()"
        [class.chomp]="chomping()"
      >
        <path d="M28 66 Q6 56 2 76 Q20 72 32 78z" class="dark" />
        <rect x="22" y="44" width="80" height="40" rx="20" class="skin" />
        <circle cx="40" cy="44" r="6" class="dark" />
        <circle cx="58" cy="42" r="7" class="dark" />
        <circle cx="76" cy="44" r="6" class="dark" />
        <rect x="34" y="76" width="16" height="16" rx="8" class="dark" />
        <rect x="74" y="76" width="16" height="16" rx="8" class="dark" />
        <rect x="34" y="62" width="60" height="18" rx="9" class="belly" />
        <g class="lower">
          <path d="M96 64 H152 Q158 64 158 70 V72 Q158 78 152 78 H96 Z" class="dark" />
          <path d="M106 64 l4-6 4 6 4-6 4 6 4-6 4 6 4-6 4 6 4-6 4 6z" fill="#fff" />
        </g>
        <g class="upper">
          <path d="M96 50 H150 Q158 50 158 58 V64 H96 Z" class="skin" />
          <circle cx="150" cy="55" r="1.8" class="dark" />
          <path d="M104 64 l4 6 4-6 4 6 4-6 4 6 4-6 4 6 4-6 4 6 4-6 4 6z" fill="#fff" />
        </g>
        <circle cx="96" cy="46" r="11" class="skin" />
        <circle cx="98" cy="45" r="6" fill="#fff" />
        <circle cx="100" cy="45" r="3" class="ink" />
        <svg:g class="hat" transform="translate(94 36) scale(0.85)">
          <ng-container *ngTemplateOutlet="hatArt" />
        </svg:g>
      </svg>
    }
    <ng-template #hatArt>
      @switch (hat()) {
        @case ('party') {
          <svg:path d="M-12 4 L0 -24 L12 4z" fill="#e0457b" />
          <svg:circle cx="0" cy="-24" r="3.5" fill="#f4b740" />
          <svg:path d="M-8 -4 l4 -4 4 4 4-4 4 4" fill="none" stroke="#fff" stroke-width="2" />
        }
        @case ('crown') {
          <svg:path d="M-13 4 L-13 -12 L-6 -4 L0 -16 L6 -4 L13 -12 L13 4z" fill="#f4b740" />
          <svg:circle cx="0" cy="-2" r="2.5" fill="#e0457b" />
        }
        @case ('pirate') {
          <svg:path d="M-18 2 Q0 -8 18 2 L14 -4 Q0 -22 -14 -4z" fill="#172555" />
          <svg:circle cx="0" cy="-8" r="3" fill="#fff" />
          <svg:path d="M-3 -4 l6 0 M-2 -4 l0 3 M2 -4 l0 3" stroke="#fff" stroke-width="1.5" />
        }
        @case ('wizard') {
          <svg:path d="M-14 4 L0 -28 L14 4z" fill="#5a4fcf" />
          <svg:path d="M-17 4 L17 4" stroke="#5a4fcf" stroke-width="5" stroke-linecap="round" />
          <svg:path d="M-3 -10 l2 -5 2 5 -5 -3 6 0z" fill="#f4b740" />
        }
        @case ('flower') {
          <svg:circle cx="-10" cy="-2" r="4" fill="#ff8fb6" />
          <svg:circle cx="-3" cy="-6" r="4" fill="#ffd166" />
          <svg:circle cx="4" cy="-6" r="4" fill="#ff8fb6" />
          <svg:circle cx="11" cy="-2" r="4" fill="#ffd166" />
          <svg:path d="M-13 1 Q0 -4 13 1" fill="none" stroke="#3a8f55" stroke-width="2.5" />
        }
        @case ('gold') {
          <svg:path d="M-15 4 L-15 -14 L-8 -6 L0 -20 L8 -6 L15 -14 L15 4z" fill="#f4b740" />
          <svg:path d="M-15 4 L15 4" stroke="#c98a00" stroke-width="3" />
          <svg:circle cx="-8" cy="-2" r="2" fill="#e0457b" />
          <svg:circle cx="0" cy="-4" r="2.4" fill="#4aa3ff" />
          <svg:circle cx="8" cy="-2" r="2" fill="#e0457b" />
        }
        @case ('top') {
          <svg:path d="M-17 4 L17 4" stroke="#172555" stroke-width="5" stroke-linecap="round" />
          <svg:rect x="-10" y="-22" width="20" height="25" rx="2" fill="#172555" />
          <svg:rect x="-10" y="-6" width="20" height="5" fill="#e0457b" />
          <svg:path
            d="M0 -17 l1.6 3.4 3.6 .3 -2.8 2.4 .9 3.6 -3.3 -2 -3.3 2 .9 -3.6 -2.8 -2.4 3.6 -.3z"
            fill="#f4b740"
          />
        }
        @case ('lily') {
          <svg:path
            d="M-17 2 A17 5 0 1 0 17 2 A17 5 0 0 0 3 -2.6 L0 2 L-3 -2.6 A17 5 0 0 0 -17 2z"
            fill="#8fd36a"
            stroke="#2d7a46"
            stroke-width="1.2"
          />
          <svg:path d="M0 -1 Q-9 -6 -10 -14 Q-3 -10 0 -1z" fill="#ff8fb6" />
          <svg:path d="M0 -1 Q9 -6 10 -14 Q3 -10 0 -1z" fill="#ff8fb6" />
          <svg:path d="M0 -1 Q-5 -10 0 -20 Q5 -10 0 -1z" fill="#ffb3cd" />
          <svg:circle cx="0" cy="-4" r="2.6" fill="#f4b740" />
        }
        @case ('explorer') {
          <svg:ellipse cx="0" cy="2" rx="19" ry="4.5" fill="#b9853f" />
          <svg:path d="M-12 1 Q-12 -19 0 -19 Q12 -19 12 1z" fill="#e2bd78" />
          <svg:rect x="-12" y="-5" width="24" height="4.5" fill="#7a4a1c" />
          <svg:circle cx="0" cy="-19" r="2.2" fill="#b9853f" />
        }
        @case ('bobble') {
          <svg:path d="M-13 1 Q-14 -18 0 -18 Q14 -18 13 1z" fill="#4aa3ff" />
          <svg:path d="M-11 -9 H11 M-12.5 -4 H12.5" stroke="#bfe0ff" stroke-width="2" />
          <svg:rect x="-14.5" y="-2" width="29" height="7" rx="3.5" fill="#2d6fc2" />
          <svg:circle cx="0" cy="-20" r="5.5" fill="#ffd166" />
        }
        @case ('sailor') {
          <svg:path
            d="M-15 3 L-13 -7 Q0 -13 13 -7 L15 3z"
            fill="#ffffff"
            stroke="#172555"
            stroke-width="1.5"
          />
          <svg:rect x="-14.5" y="-2" width="29" height="5" fill="#2d6fc2" />
          <svg:path d="M10 3 l3 7 M13 3 l4 6" stroke="#2d6fc2" stroke-width="2.2" />
          <svg:path
            d="M0 -10 v6 M-2.5 -8 h5 M-3 -5.5 Q0 -3 3 -5.5"
            fill="none"
            stroke="#e0457b"
            stroke-width="1.4"
            stroke-linecap="round"
          />
        }
        @case ('viking') {
          <svg:path
            d="M-11 -6 Q-23 -8 -21 -24 Q-17 -13 -9 -12z"
            fill="#f3e3c3"
            stroke="#a8916a"
            stroke-width="1.2"
          />
          <svg:path
            d="M11 -6 Q23 -8 21 -24 Q17 -13 9 -12z"
            fill="#f3e3c3"
            stroke="#a8916a"
            stroke-width="1.2"
          />
          <svg:path d="M-12 3 Q-12 -16 0 -16 Q12 -16 12 3z" fill="#9aa7b8" />
          <svg:path d="M-2 -16 h4 v19 h-4z" fill="#7d8a9c" />
          <svg:rect x="-13" y="-1" width="26" height="4.5" rx="1.5" fill="#f4b740" />
          <svg:circle cx="-7" cy="1.2" r="1.1" fill="#c98a00" />
          <svg:circle cx="7" cy="1.2" r="1.1" fill="#c98a00" />
        }
        @case ('chef') {
          <svg:rect
            x="-10"
            y="-9"
            width="20"
            height="12"
            rx="1.5"
            fill="#ffffff"
            stroke="#9fb0c6"
            stroke-width="1.5"
          />
          <svg:path
            d="M-10 -8 Q-17 -10 -14 -17 Q-12 -24 -5 -21 Q0 -28 5 -21 Q12 -24 14 -17 Q17 -10 10 -8z"
            fill="#ffffff"
            stroke="#9fb0c6"
            stroke-width="1.5"
          />
          <svg:path d="M-5 -8 v10 M0 -8 v10 M5 -8 v10" stroke="#dbe3ee" stroke-width="1.2" />
        }
        @case ('jester') {
          <svg:path d="M-13 -2 Q-18 -14 -22 -21 Q-8 -17 0 -2z" fill="#e0457b" />
          <svg:path d="M13 -2 Q18 -14 22 -21 Q8 -17 0 -2z" fill="#5a4fcf" />
          <svg:path d="M-6 -2 Q-1 -18 1 -28 Q6 -14 6 -2z" fill="#3a8f55" />
          <svg:path
            d="M-14 -3 H14 V3 H-14z M-14 3 l3.5 -6 3.5 6 3.5 -6 3.5 6 3.5 -6 3.5 6 3.5 -6 3.5 6"
            fill="#f4b740"
          />
          <svg:circle cx="-22" cy="-21" r="2.6" fill="#f4b740" />
          <svg:circle cx="22" cy="-21" r="2.6" fill="#f4b740" />
          <svg:circle cx="1" cy="-28" r="2.6" fill="#f4b740" />
        }
        @case ('cowboy') {
          <svg:path d="M-9 0 L-9 -12 Q-5 -16 0 -12 Q5 -16 9 -12 L9 0z" fill="#a0612b" />
          <svg:rect x="-9" y="-5" width="18" height="3.5" fill="#5a3415" />
          <svg:path d="M-22 -4 Q-17 3 0 3 Q17 3 22 -4 Q19 6 0 6.5 Q-19 6 -22 -4z" fill="#7d4a1f" />
          <svg:path d="M-3 -4.5 l1.2 -1.6 1.8 1.6 1.8 -1.6 1.2 1.6" fill="none" stroke="#f4b740" />
        }
        @case ('cake') {
          <svg:ellipse cx="0" cy="3" rx="15" ry="3" fill="#dfe6f2" />
          <svg:rect x="-11" y="-9" width="22" height="12" rx="2" fill="#f6c28b" />
          <svg:rect x="-11" y="-3.5" width="22" height="2" fill="#c97b3e" />
          <svg:path
            d="M-11 -9 H11 V-6 Q9.5 -3 8 -6 Q6 -2.5 4 -6 Q2 -3 0 -6 Q-2 -2.5 -4 -6 Q-6 -3 -8 -6 Q-9.5 -3 -11 -6z"
            fill="#ff8fb6"
          />
          <svg:rect x="-1.5" y="-18" width="3" height="9" rx="1" fill="#4aa3ff" />
          <svg:path d="M0 -25 Q3.5 -21 0 -18.5 Q-3.5 -21 0 -25z" fill="#f4b740" />
          <svg:circle cx="-6" cy="-10" r="1.8" fill="#e0457b" />
          <svg:circle cx="6" cy="-10" r="1.8" fill="#e0457b" />
        }
        @case ('unicorn') {
          <svg:path
            d="M-14 -7 L-16 -17 L-8 -10z"
            fill="#ffffff"
            stroke="#c9b6e8"
            stroke-width="1.2"
          />
          <svg:path d="M14 -7 L16 -17 L8 -10z" fill="#ffffff" stroke="#c9b6e8" stroke-width="1.2" />
          <svg:path d="M-15 3 Q0 -12 15 3" fill="none" stroke="#a78bfa" stroke-width="4" />
          <svg:path d="M-5 -3 L0 -32 L5 -3z" fill="#f4b740" />
          <svg:path
            d="M-4.4 -8 L4.6 -11 M-3.4 -15 L3.6 -18 M-2.2 -22 L2.4 -24.5"
            stroke="#c98a00"
            stroke-width="1.4"
          />
          <svg:circle cx="-9" cy="-3.5" r="2.6" fill="#ff8fb6" />
          <svg:circle cx="9" cy="-3.5" r="2.6" fill="#ff8fb6" />
          <svg:circle cx="-9" cy="-3.5" r="1" fill="#ffd166" />
          <svg:circle cx="9" cy="-3.5" r="1" fill="#ffd166" />
        }
        @case ('leaf') {
          <svg:path
            d="M-19 4 Q-15 -13 3 -15 Q15 -16 21 -9 Q19 3 5 5 Q-7 7 -19 4z"
            fill="#6fbf4b"
            stroke="#2d7a46"
            stroke-width="1.4"
          />
          <svg:path
            d="M-19 4 Q0 -4 21 -9 M-7 0 L-6 -10 M2 -3 L5 -13 M-4 -1 L2 4 M7 -5 L13 2"
            fill="none"
            stroke="#2d7a46"
            stroke-width="1.3"
            stroke-linecap="round"
          />
          <svg:path
            d="M-19 4 q-5 1 -6 6"
            fill="none"
            stroke="#2d7a46"
            stroke-width="2.4"
            stroke-linecap="round"
          />
          <svg:ellipse cx="9" cy="-11" rx="4" ry="3" fill="#e0457b" />
          <svg:path d="M9 -14 v6 M7 -11.5 h.1 M11 -11.5 h.1" stroke="#172555" stroke-width="1.4" />
        }
        @case ('builder') {
          <svg:path d="M-14 1 Q-14 -18 0 -18 Q14 -18 14 1z" fill="#ffc93c" />
          <svg:rect x="-3" y="-20" width="6" height="21" rx="2.5" fill="#f4a21e" />
          <svg:path d="M-19 4 Q0 -4 19 4 Q0 1 -19 4z" fill="#f4a21e" />
          <svg:rect x="-18" y="0" width="36" height="4" rx="2" fill="#f4a21e" />
          <svg:rect x="7" y="-14" width="5" height="7" rx="1" fill="#ffffff" opacity="0.7" />
        }
        @case ('detective') {
          <svg:path d="M-13 1 Q-13 -17 0 -17 Q13 -17 13 1z" fill="#b98a56" />
          <svg:path
            d="M-12 1 Q-24 3 -22 7 Q-14 8 -8 1z M12 1 Q24 3 22 7 Q14 8 8 1z"
            fill="#8a5a2b"
          />
          <svg:path
            d="M-7 1 V-15 M0 1 V-17 M7 1 V-15 M-12.6 -5 H12.6 M-10.6 -11 H10.6"
            stroke="#8a5a2b"
            stroke-width="1.3"
          />
          <svg:rect x="-13" y="-2" width="26" height="4" fill="#5a3415" />
          <svg:path d="M0 -17 l-6 -4 v6z M0 -17 l6 -4 v6z" fill="#5a3415" />
        }
      }
    </ng-template>`,
  imports: [NgTemplateOutlet],
  styles: `
    :host {
      display: inline-flex;
      width: 100%;
      aspect-ratio: 1.6;
    }
    :host(.hat-only) {
      aspect-ratio: 1.05;
    }
    svg {
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    .skin {
      fill: #52b36b;
    }
    .dark {
      fill: #3a8f55;
    }
    .belly {
      fill: #c7eaa9;
    }
    .ink {
      fill: #172555;
    }
    .smile {
      fill: none;
      stroke: #2d7a46;
      stroke-width: 4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .thin {
      stroke: #fff;
      stroke-width: 2.5;
    }
    .brow {
      fill: none;
      stroke: #3a8f55;
      stroke-width: 3;
      stroke-linecap: round;
    }
    .flip {
      transform: scaleX(-1);
    }
    .upper,
    .lower {
      transition: transform 0.3s ease-out;
    }
    .upper {
      transform-origin: 96px 62px;
    }
    .lower {
      transform-origin: 96px 64px;
    }
    .open .upper {
      transform: rotate(-26deg);
    }
    .open .lower {
      transform: rotate(12deg);
    }
    .chomp .upper {
      animation: chomp-upper 0.45s ease-in-out 2;
    }
    .chomp .lower {
      animation: chomp-lower 0.45s ease-in-out 2;
    }
    @keyframes chomp-upper {
      50% {
        transform: rotate(-4deg);
      }
    }
    @keyframes chomp-lower {
      50% {
        transform: rotate(2deg);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .upper,
      .lower {
        transition: none;
        animation: none !important;
      }
    }
  `,
  host: { '[class.hat-only]': "kind() === 'hat'" },
})
export class CrocodileArt {
  readonly kind = input<'profile' | 'front' | 'waiting' | 'hat'>('profile');
  readonly facing = input<'left' | 'right'>('right');
  readonly open = input(true);
  readonly chomping = input(false);
  readonly hat = input<HatId | 'none'>('none');
}
