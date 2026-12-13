import { Component, input } from '@angular/core';

/** The creator's drawn icons: one per tab, and the stand's turn and surprise buttons. */
export type CreatorIconKind =
  | 'who'
  | 'face'
  | 'hair'
  | 'top'
  | 'bottom'
  | 'shoes'
  | 'gear'
  | 'hat'
  | 'wings'
  | 'dragon'
  | 'turnLeft'
  | 'turnRight'
  | 'dice';

/**
 * A small sticker in the game's style: bright shapes with an ink outline, the same on every
 * device (system emojis look different everywhere). Decoration only: the button around it
 * carries the name. It fills the box its host is given.
 */
@Component({
  selector: 'app-creator-icon',
  template: `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    @switch (kind()) {
      @case ('who') {
        <path
          fill="#ffd23f"
          d="M21 7c1.6 10.5 4.3 14.2 15.5 17.5C25.3 27.8 22.6 31.5 21 42c-1.6-10.5-4.3-14.2-15.5-17.5C16.7 21.2 19.4 17.5 21 7z"
        />
        <path
          fill="#ff7eb6"
          d="M38 4c.8 4.9 2 6.2 7 7-5 .8-6.2 2.1-7 7-.8-4.9-2-6.2-7-7 5-.8 6.2-2.1 7-7z"
        />
        <circle class="flat" fill="#59c3ff" cx="39" cy="37" r="3" />
      }
      @case ('face') {
        <circle fill="#f7c9a2" cx="24" cy="25" r="17" />
        <path fill="#8a4a24" d="M8 22C9 13 15.5 8 24 8s15 5 16 14c-5-5.5-10-6-16-6s-11 .5-16 6z" />
        <circle class="flat" cx="18" cy="25" r="2.6" />
        <circle class="flat" cx="30" cy="25" r="2.6" />
        <ellipse class="flat" fill="#ff9fb0" cx="13.5" cy="30.5" rx="3" ry="2" />
        <ellipse class="flat" fill="#ff9fb0" cx="34.5" cy="30.5" rx="3" ry="2" />
        <path fill="none" d="M18.5 32q5.5 5 11 0" />
      }
      @case ('hair') {
        <circle fill="#a0582c" cx="39" cy="14" r="6" />
        <path fill="#a0582c" d="M9 30C8 16 15 8 24 8s16 8 15 22l-4 6H13z" />
        <circle fill="#f7c9a2" cx="24" cy="30" r="11" />
        <path fill="#a0582c" d="M12 27c2-7 7-10 12-10s10 3 12 10c-4-3-8-4-12-4s-8 1-12 4z" />
        <circle class="flat" cx="20" cy="31" r="2" />
        <circle class="flat" cx="28" cy="31" r="2" />
        <path fill="none" d="M21 36q3 2.5 6 0" />
      }
      @case ('top') {
        <path
          fill="#4f8ef7"
          d="M17 8l-7 2-7 8 6 6 4-3v20h22V21l4 3 6-6-7-8-7-2c-1 3.5-3.5 5-7 5s-6-1.5-7-5z"
        />
        <path fill="none" d="M13 30h22" />
        <circle fill="#ffd23f" cx="29.5" cy="24" r="2.5" />
      }
      @case ('bottom') {
        <path fill="#5a6fd8" d="M12.5 7h23l3 35H28l-4-21-4 21H9.5z" />
        <path fill="none" d="M12 13.5h24M24 13.5v7" />
      }
      @case ('shoes') {
        <path fill="#b86b3a" d="M15 7h14v20l9.5 3.5c3.8 1.4 5.5 4 5.5 7.5v2H13v-6l2-4z" />
        <rect fill="#8a4a24" x="13" y="5" width="18" height="7" rx="2.5" />
        <rect fill="#5b331c" x="11" y="38" width="34" height="5.5" rx="2.5" />
      }
      @case ('gear') {
        <path fill="none" d="M19.5 10c0-5.5 9-5.5 9 0" />
        <path
          fill="#e8564c"
          d="M9 39V23c0-9 6.5-14 15-14s15 5 15 14v16c0 2.2-1.8 4-4 4H13c-2.2 0-4-1.8-4-4z"
        />
        <rect fill="#c8433b" x="14.5" y="27" width="19" height="12" rx="4" />
        <path fill="none" d="M14.5 32h19" />
        <rect fill="#ffd23f" x="21.5" y="29.5" width="5" height="5" rx="1.5" />
      }
      @case ('hat') {
        <path fill="#ffcf3f" d="M6 17l9 9 9-16 9 16 9-9-3.5 22h-29z" />
        <rect fill="#f2a93b" x="9" y="33" width="30" height="7" rx="2" />
        <circle fill="#ffcf3f" cx="6" cy="17" r="3" />
        <circle fill="#ffcf3f" cx="24" cy="9" r="3" />
        <circle fill="#ffcf3f" cx="42" cy="17" r="3" />
        <circle class="flat" fill="#ff5fa2" cx="24" cy="27.5" r="3" />
        <circle class="flat" fill="#59c3ff" cx="15.5" cy="29" r="2.2" />
        <circle class="flat" fill="#59c3ff" cx="32.5" cy="29" r="2.2" />
      }
      @case ('wings') {
        <ellipse fill="#d9c6ff" cx="14" cy="16" rx="10.5" ry="8" transform="rotate(-32 14 16)" />
        <ellipse fill="#d9c6ff" cx="34" cy="16" rx="10.5" ry="8" transform="rotate(32 34 16)" />
        <ellipse fill="#ffc6e2" cx="16" cy="33" rx="7.5" ry="6" transform="rotate(28 16 33)" />
        <ellipse fill="#ffc6e2" cx="32" cy="33" rx="7.5" ry="6" transform="rotate(-28 32 33)" />
        <rect fill="#7a51b0" x="21.5" y="12" width="5" height="26" rx="2.5" />
      }
      @case ('dragon') {
        <path fill="#ffd23f" d="M13 17L9 5l10 7zM35 17l4-12-10 7zM20 12l4-6 4 6z" />
        <ellipse fill="#2fbf9f" cx="24" cy="26" rx="17" ry="15" />
        <ellipse fill="#b6f0df" cx="24" cy="33.5" rx="10" ry="6.5" />
        <circle fill="#fffefb" cx="16.5" cy="23" r="4.5" />
        <circle fill="#fffefb" cx="31.5" cy="23" r="4.5" />
        <circle class="flat" cx="17.5" cy="23.5" r="2.4" />
        <circle class="flat" cx="30.5" cy="23.5" r="2.4" />
        <circle class="flat" cx="21" cy="32" r="1.2" />
        <circle class="flat" cx="27" cy="32" r="1.2" />
        <ellipse class="flat" fill="#ff9fb0" cx="10.5" cy="30" rx="2.6" ry="1.8" />
        <ellipse class="flat" fill="#ff9fb0" cx="37.5" cy="30" rx="2.6" ry="1.8" />
      }
      @case ('turnLeft') {
        <path class="line" d="M9 24a15 15 0 1 0 4.4-10.6L9 17.6M9 8v9.6h9.6" />
      }
      @case ('turnRight') {
        <path class="line" d="M39 24a15 15 0 1 1-4.4-10.6l4.4 4.2M39 8v9.6h-9.6" />
      }
      @case ('dice') {
        <g transform="rotate(-12 24 24)">
          <rect fill="#fffefb" x="7" y="7" width="34" height="34" rx="9" />
          <circle class="flat" cx="16" cy="16" r="3.2" />
          <circle class="flat" cx="32" cy="16" r="3.2" />
          <circle class="flat" fill="#ff5fa2" cx="24" cy="24" r="3.4" />
          <circle class="flat" cx="16" cy="32" r="3.2" />
          <circle class="flat" cx="32" cy="32" r="3.2" />
        </g>
      }
    }
  </svg>`,
  styles: `
    :host {
      display: block;
      width: 32px;
      aspect-ratio: 1;
      flex: none;
    }
    svg {
      display: block;
      width: 100%;
      height: auto;
      overflow: visible;
      fill: var(--ink);
      stroke: var(--ink);
      stroke-width: 2.4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .flat {
      stroke: none;
    }
    .line {
      fill: none;
      stroke-width: 4;
    }
  `,
})
export class CreatorIcon {
  readonly kind = input.required<CreatorIconKind>();
}
