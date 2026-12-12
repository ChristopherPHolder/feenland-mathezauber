import { Component, computed, input } from '@angular/core';

/**
 * The picture-password pictures, in the order of their ids: a picture password is three of
 * these ids in order. The accounts API keeps the same list (`PICTURES` in
 * `src/app/core/accounts/accounts-api.ts`); a spec there checks the two agree.
 */
export const LOGIN_PICTURES = [
  'sun',
  'moon',
  'star',
  'apple',
  'fish',
  'cat',
  'flower',
  'tree',
  'boat',
  'heart',
  'house',
  'ball',
] as const;

export type LoginPictureName = (typeof LOGIN_PICTURES)[number];

interface Shape {
  readonly d: string;
  readonly fill?: string;
  readonly stroke?: string;
  readonly width?: number;
}

const INK = '#3b2f2f';

/**
 * Flat, bold drawings on a 64 × 64 grid: each one a different shape and colour at a glance.
 * Colours are set as styles, so design tokens (`var(--gold)`) work alongside plain ones.
 */
const ART: Readonly<Record<LoginPictureName, readonly Shape[]>> = {
  sun: [
    {
      d: 'M51 32h8M45.4 45.4l5.7 5.7M32 51v8M18.6 45.4l-5.7 5.7M13 32H5M18.6 18.6l-5.7-5.7M32 13V5M45.4 18.6l5.7-5.7',
      stroke: '#f08c00',
      width: 4.5,
    },
    {
      d: 'M32 17a15 15 0 1 1 0 30 15 15 0 0 1 0-30z',
      fill: '#ffc933',
      stroke: '#f08c00',
      width: 2.5,
    },
    { d: 'M26 30v1M38 30v1M26.5 37q5.5 4.5 11 0', stroke: INK, width: 2.6 },
  ],
  moon: [
    {
      d: 'M38 7a25 25 0 1 0 19 37A20 20 0 0 1 38 7z',
      fill: '#ffe27a',
      stroke: '#d9a400',
      width: 2.5,
    },
    { d: 'M30 30v1M24.5 38q4 3 8 0', stroke: INK, width: 2.6 },
    { d: 'M52 12l1.2 2.8 3 .3-2.3 2 .7 3-2.6-1.6-2.6 1.6.7-3-2.3-2 3-.3z', fill: '#9b7cff' },
  ],
  star: [
    {
      d: 'M32 7l6.8 17.7 18.9 1-14.8 11.9 5 18.2L32 45.5l-15.9 10.3 5-18.2L6.3 25.7l18.9-1z',
      fill: 'var(--gold)',
      stroke: '#e09600',
      width: 2.5,
    },
    { d: 'M28 31v1M36 31v1M28.5 37q3.5 3 7 0', stroke: INK, width: 2.4 },
  ],
  apple: [
    {
      d: 'M32 20c-6-5-21-3-21 14 0 13 9 23 16 23 3 0 3.5-1.5 5-1.5s2 1.5 5 1.5c7 0 16-10 16-23 0-17-15-19-21-14z',
      fill: '#e5383b',
      stroke: '#a4161a',
      width: 2.5,
    },
    { d: 'M32 20c0-5 1-9 4-12', stroke: '#6f4518', width: 3.5 },
    { d: 'M36 13c4-6 11-6 13-4-2 5-8 7-13 4z', fill: '#57b947', stroke: '#2b7a1f', width: 2 },
    { d: 'M19 30c0-4 3-7 6-7', stroke: 'var(--paper)', width: 3 },
  ],
  fish: [
    { d: 'M44 32l15-11v22z', fill: '#ff9f1c', stroke: '#d1580c', width: 2.5 },
    {
      d: 'M5 32c7-12 20-16 30-14 6 1 10 7 12 14-2 7-6 13-12 14-10 2-23-2-30-14z',
      fill: '#ffb347',
      stroke: '#d1580c',
      width: 2.5,
    },
    { d: 'M26 20q4 12 0 24', stroke: '#d1580c', width: 2.2 },
    { d: 'M15 28a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z', fill: INK },
    { d: 'M34 27l4 3M34 34l4-3M38 38l3-3', stroke: 'var(--paper)', width: 2 },
  ],
  cat: [
    {
      d: 'M12 26L13 7l14 10M52 26 51 7 37 17',
      fill: '#a3a8b8',
      stroke: '#5b6070',
      width: 2.5,
    },
    { d: 'M16 22l1-9 6 5zM48 22l-1-9-6 5z', fill: '#ffafcc' },
    {
      d: 'M32 15c13 0 22 8 22 21 0 12-10 21-22 21S10 48 10 36c0-13 9-21 22-21z',
      fill: '#b7bccb',
      stroke: '#5b6070',
      width: 2.5,
    },
    { d: 'M23 32v3M41 32v3', stroke: INK, width: 3.4 },
    { d: 'M29.5 40h5l-2.5 3z', fill: '#ff6f91' },
    {
      d: 'M32 43q-3 4-6 2M32 43q3 4 6 2M8 38l12 1M8 44l12-2M56 38l-12 1M56 44l-12-2',
      stroke: INK,
      width: 1.8,
    },
  ],
  flower: [
    { d: 'M32 36v22', stroke: '#2b7a1f', width: 3 },
    { d: 'M32 50c-6-1-11-5-12-10 6 0 11 4 12 10z', fill: '#57b947' },
    {
      d: 'M32 9a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM41.5 16a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM37.9 27a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM26.1 27a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM22.5 16a7 7 0 1 1 0 14 7 7 0 0 1 0-14z',
      fill: '#ff70a6',
      stroke: '#c9184a',
      width: 2,
    },
    {
      d: 'M32 20a6 6 0 1 1 0 12 6 6 0 0 1 0-12z',
      fill: 'var(--gold)',
      stroke: '#e09600',
      width: 2,
    },
  ],
  tree: [
    { d: 'M28 40h8v18h-8z', fill: '#9c6644', stroke: '#6f4518', width: 2.5 },
    {
      d: 'M32 6c8 0 13 6 13 12 6 2 9 7 9 12 0 8-7 13-14 13H24c-7 0-14-5-14-13 0-5 3-10 9-12 0-6 5-12 13-12z',
      fill: '#4caf50',
      stroke: '#1b5e20',
      width: 2.5,
    },
    {
      d: 'M22 26a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM38 18a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM42 32a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z',
      fill: '#e5383b',
    },
  ],
  boat: [
    { d: 'M33 8v34', stroke: '#6f4518', width: 3 },
    { d: 'M35 10l17 28H35z', fill: 'var(--paper)', stroke: '#5b6070', width: 2.5 },
    { d: 'M31 14 16 38h15z', fill: 'var(--gold)', stroke: '#e09600', width: 2.5 },
    { d: 'M8 42h48l-7 11H15z', fill: '#e76f51', stroke: '#9c2c13', width: 2.5 },
    { d: 'M4 58c5-3 9-3 14 0s9 3 14 0 9-3 14 0 9 3 14 0', stroke: '#2f80ed', width: 3 },
  ],
  heart: [
    {
      d: 'M32 56C14 44 6 34 6 23c0-8 6-14 13-14 6 0 10 3 13 8 3-5 7-8 13-8 7 0 13 6 13 14 0 11-8 21-26 33z',
      fill: '#ff4d8d',
      stroke: '#b5004a',
      width: 2.5,
    },
    { d: 'M15 22c0-4 3-7 6-7', stroke: 'var(--paper)', width: 3 },
  ],
  house: [
    { d: 'M13 30h38v27H13z', fill: '#ffd8a8', stroke: '#9c6644', width: 2.5 },
    { d: 'M6 32 32 9l26 23z', fill: '#d62828', stroke: '#8d0801', width: 2.5 },
    { d: 'M27 42h10v15H27z', fill: '#2f80ed', stroke: '#1d4e89', width: 2.2 },
    { d: 'M17 36h7v7h-7zM40 36h7v7h-7z', fill: '#bde0fe', stroke: '#1d4e89', width: 2 },
  ],
  ball: [
    {
      d: 'M32 6a26 26 0 1 1 0 52 26 26 0 0 1 0-52z',
      fill: '#2f80ed',
      stroke: '#1d4e89',
      width: 2.5,
    },
    { d: 'M32 6c-9 8-12 18-12 26s3 18 12 26c-13 0-24-11-24-26S19 6 32 6z', fill: 'var(--gold)' },
    { d: 'M32 6c9 8 12 18 12 26s-3 18-12 26c13 0 24-11 24-26S45 6 32 6z', fill: '#e5383b' },
    { d: 'M32 6a26 26 0 1 1 0 52 26 26 0 0 1 0-52z', stroke: '#1d4e89', width: 2.5 },
    { d: 'M18 18c3-3 6-5 9-6', stroke: 'var(--paper)', width: 3 },
  ],
};

/**
 * One picture of a picture password, drawn flat and bold so a young child tells them apart at
 * a glance. It is as wide as the host's CSS width and square. With a `label` it is an image with
 * that name; without one it is decoration, hidden from screen readers.
 */
@Component({
  selector: 'ui-login-picture',
  template: `<svg
    viewBox="0 0 64 64"
    stroke-linecap="round"
    stroke-linejoin="round"
    [attr.role]="label() ? 'img' : null"
    [attr.aria-label]="label() || null"
    [attr.aria-hidden]="label() ? null : 'true'"
  >
    @for (shape of shapes(); track $index) {
      <path
        [attr.d]="shape.d"
        [style.fill]="shape.fill ?? 'none'"
        [style.stroke]="shape.stroke ?? null"
        [attr.stroke-width]="shape.width ?? null"
      />
    }
  </svg>`,
  styles: `
    :host {
      display: inline-block;
      width: 64px;
      aspect-ratio: 1;
      flex: none;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
  `,
  host: { '[attr.data-picture]': 'picture()' },
})
export class LoginPicture {
  readonly picture = input.required<LoginPictureName>();
  /** The picture's name in the child's language; empty for a decorative copy. */
  readonly label = input('');
  protected readonly shapes = computed(() => ART[this.picture()]);
}
