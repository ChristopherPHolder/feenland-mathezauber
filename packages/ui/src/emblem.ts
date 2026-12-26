import { Component, input } from '@angular/core';
/**
 * The illustrated emblem of a game (chapter id) or world (world id), drawn in the
 * fairyland palette with ink outlines. Unknown ids show the catalog's emoji `fallback`,
 * so a new game still gets an emblem before it has its own drawing.
 * Sized in em: the emblem is 1.25 times the surrounding font size.
 */
@Component({
  selector: 'ui-emblem',
  template: `@switch (id()) {
    @case ('friends-of-ten') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 9V2l7 2.5L32 7" class="gold" />
        <path d="M11 30h12v26H11zM41 30h12v26H41z" fill="#fff4e0" />
        <path d="M9 31 17 13l8 18zM39 31l8-18 8 18z" fill="#e8669a" />
        <path d="M21 27h22v29H21z" class="cream" />
        <path d="M19 28 32 9l13 19z" fill="#f4a0c0" />
        <path d="M27 56v-7a5 5 0 0 1 10 0v7z" fill="#a8674a" />
        <path
          d="M15 41v-3a2 2 0 0 1 4 0v3zM45 41v-3a2 2 0 0 1 4 0v3zM30 39v-3a2 2 0 0 1 4 0v3z"
          fill="#8ec5ee"
        />
        <path d="M6 56h52" />
      </svg>
    }
    @case ('compare-crocodile') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M24 36 58 16v30z" fill="#f4a0c0" />
        <path d="M8 42c-2-8 1-17 9-20l38-11c4-1 6 4 3 6L27 35z" fill="#7cc47f" />
        <path d="m8 42 19-6 31 8c3 1 2 6-1 6H19c-6 0-10-3-11-8z" fill="#7cc47f" />
        <path d="m33 32 3 4 1-6m4-3 3 4 1-6m4-2.5 2.5 4 1.5-6.5" fill="#fff" />
        <path d="m34 38 2-4 2 4.5m4 1.5 2-4 2 4.5m4 1.5 2-4 2 4.5" fill="#fff" />
        <circle cx="19" cy="17" r="7" fill="#7cc47f" />
        <circle cx="19" cy="17" r="4" fill="#fff" />
        <circle cx="20" cy="17" r="2" class="dot" />
        <circle cx="53" cy="13" r="1" class="dot" />
        <circle cx="15" cy="37" r="3" fill="#f4a0c0" stroke="none" opacity=".8" />
        <path d="M13 30c2 0 3 1 4 2m3 12h4" stroke="#3f8f55" />
      </svg>
    }
    @case ('number-walls') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="6" y="37" width="25" height="18" rx="4" fill="#f4a98a" />
        <rect x="33" y="37" width="25" height="18" rx="4" fill="#f4a98a" />
        <rect x="19.5" y="17" width="25" height="18" rx="4" fill="#f6c27a" />
        <path d="M10 42h17m10 0h17M23.5 22h17" stroke="#fff" stroke-opacity=".7" />
        <path d="m53 4 1.6 4.4L59 10l-4.4 1.6L53 16l-1.6-4.4L47 10l4.4-1.6z" class="gold" />
        <path
          d="m11 18 1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z"
          fill="#f4a0c0"
          stroke-width="1.2"
        />
      </svg>
    }
    @case ('unicorn-race') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M40 15c7 2 11 9 11 18m-7-15c6 5 8 12 8 21m-5-13c4 6 5 14 4 22" stroke-width="9" />
        <path d="M40 15c7 2 11 9 11 18" stroke="#e8669a" stroke-width="5" />
        <path d="M44 18c6 5 8 12 8 21" class="gold-line" stroke-width="5" />
        <path d="M47 26c4 6 5 14 4 22" stroke="#8ec5ee" stroke-width="5" />
        <path
          d="M42 58c-1-8-2-14-6-19l-18 3c-6 1-11-3-9-8l13-15c5-6 15-7 21-2 6 5 7 15 5 24l1 17z"
          fill="#fff"
        />
        <path d="m36 15 3-9 6 9z" fill="#fff" />
        <path d="M25 18 20 3l11 12z" class="gold" />
        <path d="m22.5 9 4-1M24 13.5l4.5-1.5" stroke-width="1.5" />
        <path d="M40 15c-3 2-4 6-3 9" stroke="#b9a3e3" stroke-width="4" />
        <path d="M27 27q3-3 6 0" />
        <circle cx="14" cy="35" r="1.2" class="dot" />
        <circle cx="24" cy="34" r="3" fill="#f4a0c0" stroke="none" opacity=".8" />
      </svg>
    }
    @case ('treasure-lock') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M10 34a22 22 0 1 1 44 0" class="violet-line" stroke-width="6" />
        <path
          d="M10 34a22 22 0 1 1 44 0"
          stroke="#fff4c2"
          stroke-width="1.5"
          stroke-dasharray="2 5"
        />
        <path d="M14 38h36v18H14z" fill="#c07a46" />
        <path d="M14 38v-4a8 8 0 0 1 8-8h20a8 8 0 0 1 8 8v4z" fill="#a8623a" />
        <path d="M14 43h36" class="gold-line" stroke-width="3" />
        <rect x="27" y="40" width="10" height="11" rx="2" class="gold" />
        <circle cx="32" cy="45" r="1.5" class="dot" />
        <circle cx="47" cy="15" r="5" class="gold" />
        <path d="M43 11c-2-3-6-2-6 0m14 0c2-3 6-2 6 0" stroke-width="1.5" />
      </svg>
    }
    @case ('fireworks') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="2" y="2" width="60" height="60" rx="14" fill="#2b2161" />
        <path d="M2 48h60v0a14 14 0 0 1-14 14H16A14 14 0 0 1 2 48z" fill="#3b4aa0" />
        <path d="M12 50h10m8 0h6m8 0h10" stroke="#ffd45c" stroke-width="1.5" opacity=".7" />
        <path d="M14 48q4-12 16-24" stroke="#ffd45c" stroke-width="2" stroke-dasharray="2 3" />
        <g fill="#ffd45c">
          <circle cx="24" cy="18" r="3" />
          <circle cx="32" cy="18" r="3" />
          <circle cx="40" cy="18" r="3" />
          <circle cx="24" cy="26" r="3" />
          <circle cx="32" cy="26" r="3" />
        </g>
        <g fill="#ff9ccf">
          <circle cx="48" cy="26" r="2.6" />
          <circle cx="40" cy="26" r="2.6" />
        </g>
        <path
          d="M32 6v4M32 34v-3M14 22h4M50 22h4M19 9l3 3M45 9l-3 3"
          stroke="#fff4c2"
          stroke-width="2"
          stroke-linecap="round"
        />
      </svg>
    }
    @case ('potions') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="25" cy="11" r="4" fill="#c9b2f2" />
        <circle cx="34" cy="6" r="3" fill="#c9b2f2" />
        <path d="M24 56h16l3 4H21z" fill="#ff8a3d" />
        <path d="M9 26h46c1 18-7 28-17 30H26C16 54 8 44 9 26z" fill="#2d2a3e" />
        <ellipse cx="32" cy="26" rx="25" ry="6" fill="#47435e" />
        <ellipse cx="32" cy="26" rx="21" ry="4" fill="#9b6ad6" />
        <circle cx="27" cy="24" r="2" fill="#e8dcff" />
        <path d="M46 10h6v6c5 2 7 6 7 10a10 10 0 0 1-20 0c0-4 2-8 7-10z" fill="#e8f4ff" />
        <path d="M39.5 27h19a9.5 9 0 0 1-19 0z" fill="#3fa65a" />
        <rect x="45" y="6" width="8" height="5" rx="2" fill="#b98a5a" />
      </svg>
    }
    @case ('bakery') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="6" y="20" width="52" height="38" rx="7" fill="#9aa1ad" />
        <rect x="10" y="24" width="44" height="30" rx="4" fill="#f3e6c8" />
        <circle cx="20" cy="32" r="6" fill="#e3a95c" />
        <circle cx="32" cy="32" r="6" fill="#e3a95c" />
        <circle cx="44" cy="32" r="6" fill="#e3a95c" />
        <circle cx="20" cy="46" r="6" fill="#e3a95c" />
        <circle cx="32" cy="46" r="6" fill="#e3a95c" />
        <circle cx="44" cy="46" r="6" fill="#e3a95c" />
        <path d="M8 39.5h48" stroke="#c98a45" stroke-width="2" stroke-dasharray="3 3" />
        <circle cx="18" cy="31" r="1.4" fill="#5a3418" />
        <circle cx="34" cy="30" r="1.4" fill="#5a3418" />
        <circle cx="43" cy="34" r="1.4" fill="#5a3418" />
        <circle cx="21" cy="47" r="1.4" fill="#5a3418" />
        <circle cx="31" cy="45" r="1.4" fill="#5a3418" />
        <circle cx="45" cy="47" r="1.4" fill="#5a3418" />
        <path
          d="M22 18h20v-4c5-1 6-8 0-9-2-5-8-5-10-1-2-4-8-4-10 1-6 1-5 8 0 9z"
          fill="#fffaf0"
          stroke="#d9cbb3"
          stroke-width="1.5"
        />
      </svg>
    }
    @case ('mushroom-drums') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M27 38h10l3 18H24z" fill="#f4ead6" />
        <path d="M6 36c0-14 12-24 26-24s26 10 26 24z" fill="#e8669a" />
        <ellipse cx="32" cy="36" rx="26" ry="5" fill="#b84a78" />
        <ellipse
          cx="32"
          cy="24"
          rx="15"
          ry="5"
          fill="#fff8e8"
          stroke="#8a5a2b"
          stroke-width="2.5"
        />
        <circle cx="16" cy="28" r="2.5" fill="#fff4e0" />
        <circle cx="47" cy="29" r="2" fill="#fff4e0" />
        <path d="M44 4 36 20M52 8 40 21" stroke="#8a5a2b" stroke-width="3" stroke-linecap="round" />
        <circle cx="44" cy="4" r="3" class="gold" />
        <circle cx="52" cy="8" r="3" class="gold" />
        <path d="M6 56h52" />
      </svg>
    }
    @case ('star-catcher') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="30" r="26" fill="#22306b" />
        <circle cx="16" cy="18" r="1.4" fill="#fff4c2" stroke="none" />
        <circle cx="45" cy="13" r="1.2" fill="#fff4c2" stroke="none" />
        <circle cx="50" cy="32" r="1.4" fill="#fff4c2" stroke="none" />
        <path d="M11 13 34 31" stroke="#8ec5ee" stroke-width="4" opacity=".7" />
        <path d="M14 11 36 28" stroke="#f4a0c0" stroke-width="2" />
        <path d="m39 23 3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6-4.5-4 6-1z" class="gold" />
        <path d="M4 50q28-6 56 0v6q-28-6-56 0z" fill="#b9a3e3" />
        <path d="M14 48v-6m18 4v-6m18 6v-6" stroke-width="2.5" />
        <circle cx="14" cy="40" r="2.5" class="gold" />
        <circle cx="32" cy="38" r="2.5" class="gold" />
        <circle cx="50" cy="40" r="2.5" class="gold" />
      </svg>
    }
    @case ('gondola') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M4 50 22 24l10 12 10-18 18 32z" fill="#e1effa" />
        <path d="m22 24-5 7 5-2 4 3zM42 18l-5 9 5-3 5 4z" fill="#fdfeff" />
        <path d="M2 14 62 4" stroke-width="2.5" />
        <path d="M33 9v10" stroke-width="2.5" />
        <rect x="20" y="19" width="26" height="22" rx="7" fill="#e2467c" />
        <rect x="23.5" y="23" width="19" height="9" rx="3" fill="#eef7ff" />
        <circle cx="28" cy="27.5" r="2.2" fill="#fffaf3" />
        <circle cx="33" cy="27.5" r="2.2" fill="#fffaf3" />
        <circle cx="38" cy="27.5" r="2.2" fill="#fffaf3" />
        <path d="M27 25l-1-4m3 4 1-4" stroke-width="1.2" />
        <path d="M4 58h56" />
      </svg>
    }
    @case ('picnic') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M4 44 32 30l28 14-28 14z" fill="#fff6ee" />
        <path
          d="m11 40.5 28 14M18 37l28 14M25 33.5l28 14M53 40.5l-28 14M46 37 18 51M39 33.5 11 47.5"
          stroke="#e2526e"
          stroke-width="3"
          opacity="0.75"
        />
        <ellipse cx="32" cy="36" rx="15" ry="7" fill="#fff" />
        <path d="M17 34a15 7 0 0 0 30 0v-3H17z" fill="#d99a4e" />
        <ellipse cx="32" cy="31" rx="15" ry="7" fill="#f4c77d" />
        <path d="M32 31 32 24M32 31l13 3M32 31l-13 3" stroke="#a86d12" stroke-width="1.6" />
        <path d="M32 31V24a15 7 0 0 1 13 3.5z" fill="#e2526e" />
        <circle cx="22" cy="14" r="5" fill="#c4234a" />
        <circle cx="30" cy="11" r="4" fill="#c4234a" />
        <path d="M22 9q2-4 6-4M30 7q1-3 4-3" stroke="#3f7d2c" stroke-width="1.6" />
      </svg>
    }
    @case ('glass-workshop') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M14 28a18 18 0 0 1 18-18v24H14z" fill="#e0445f" />
        <path d="M32 10a18 18 0 0 1 18 18v6H32z" fill="#f2a227" />
        <path d="M14 34h18v24H14z" fill="#3d9be0" />
        <path d="M32 34h18v24H32z" fill="#47b25a" />
        <path d="M14 58V28a18 18 0 0 1 36 0v30zM14 34h36M32 10v48" stroke-width="3" />
        <path d="M8 58h48" />
        <path d="m53 6 1.4 3.6L58 11l-3.6 1.4L53 16l-1.4-3.6L48 11l3.6-1.4z" class="gold" />
      </svg>
    }
    @case ('shapes') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M20 12h24l12 14-24 28L8 26z" fill="#c6b5ff" />
        <path d="M8 26h48M20 12l6 14 6 28 6-28 6-14M26 26l6-14 6 14" />
      </svg>
    }
    @case ('scales') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M24 58h16l-3-5H27z" fill="#c9a24a" />
        <path d="M32 53V14" stroke-width="3" />
        <path d="M8 18 56 12" stroke-width="3" />
        <circle cx="32" cy="14" r="3" class="gold" />
        <path d="M8 18 2 34M8 18l6 16M56 12l-6 16M56 12l6 16" stroke-width="1.5" />
        <path d="M1 34h14q-1 6-7 6t-7-6zM49 28h14q-1 6-7 6t-7-6z" class="gold" />
        <circle cx="8" cy="28" r="6" fill="#f0952e" />
        <path d="M8 22v-3" stroke-width="2" />
        <path d="M51 28l1-4h8l1 4z" fill="#c9a24a" />
      </svg>
    }
    @case ('market') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M10 30h44v26H10z" fill="#f6dcb4" />
        <path d="M6 18h52l-3 12H9z" fill="#e2467c" />
        <path d="M15 18l-2 12m14-12-1 12m12-12 1 12m12-12 2 12" stroke="#fffaf3" stroke-width="5" />
        <path d="M6 18h52l-3 12H9z" fill="none" />
        <path d="M8 18 14 8h36l6 10" fill="#f3b8cc" />
        <rect x="16" y="38" width="16" height="18" rx="2" fill="#a46b35" />
        <circle cx="44" cy="46" r="8" class="gold" />
        <path d="M44 42v8m-2.5-6.5h4" stroke-width="1.6" />
        <path d="M4 58h56" />
      </svg>
    }
    @case ('meadow') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="22" y="6" width="38" height="34" rx="4" fill="#c89b62" />
        <rect x="26" y="10" width="30" height="26" rx="2" class="cream" />
        <path d="M31 33V24m9 9V16m9 17v-6" stroke="#4f9a3a" stroke-width="4" />
        <circle cx="31" cy="22" r="3" fill="#f4a0c0" />
        <circle cx="40" cy="14" r="3" class="gold" />
        <circle cx="49" cy="25" r="3" fill="#b9a3e3" />
        <path d="M30 40v14M52 40v14" stroke="#8a5a33" stroke-width="3" />
        <path d="M2 58q30-8 60 0v4H2z" fill="#7cc46a" />
        <ellipse cx="16" cy="50" rx="12" ry="8" fill="#5fb34a" />
        <circle cx="10" cy="41" r="4.5" fill="#5fb34a" />
        <circle cx="21" cy="41" r="4.5" fill="#5fb34a" />
        <circle cx="10" cy="41" r="2" class="dot" />
        <circle cx="21" cy="41" r="2" class="dot" />
        <path d="M11 52q5 3 10 0" stroke-width="1.6" />
      </svg>
    }
    @case ('clock-tower') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M14 58V26h36v32z" fill="#e8d3b4" />
        <path d="M10 27 32 6l22 21z" fill="#7a5ac0" />
        <circle cx="32" cy="38" r="12" fill="#fff8e6" />
        <path d="M32 29v9l6 4" stroke-width="2.6" />
        <path d="M32 27.5v2m0 17v2M21.5 38h2m17 0h2" stroke-width="1.6" />
        <path d="M28 14q4-5 8 0v5h-8z" class="gold" />
        <circle cx="32" cy="38" r="1.6" fill="#2a2350" stroke="none" />
        <path d="M4 58h56" />
      </svg>
    }
    @case ('dragon-duel') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M4 56q28-10 56 0v4H4z" fill="#a8dca0" />
        <path d="M9 22 6 12l8 6zM25 22l4-10-8 6z" fill="#ffd43f" />
        <circle cx="17" cy="32" r="13" fill="#f2703f" />
        <ellipse cx="17" cy="38" rx="7" ry="5" fill="#ffd9a0" />
        <circle cx="13" cy="29" r="2.6" fill="#fffefc" />
        <circle cx="21" cy="29" r="2.6" fill="#fffefc" />
        <circle cx="13.5" cy="29.5" r="1.4" fill="#2a2148" stroke="none" />
        <circle cx="21.5" cy="29.5" r="1.4" fill="#2a2148" stroke="none" />
        <circle cx="34" cy="26" r="4.5" fill="#ff7a2f" />
        <circle cx="34" cy="26" r="2.2" class="gold" />
        <ellipse cx="49" cy="40" rx="11" ry="10.5" fill="#a89a8a" />
        <ellipse cx="49" cy="44" rx="6" ry="4.5" fill="#e6ddd0" />
        <path d="M43 33l4 1.5M55 33l-4 1.5" stroke-width="2" />
        <circle cx="45.5" cy="37.5" r="1.6" fill="#2a2148" stroke="none" />
        <circle cx="52.5" cy="37.5" r="1.6" fill="#2a2148" stroke="none" />
        <path d="M41 25l3 3m4-6v4m6-2-3 3" stroke-width="2" />
      </svg>
    }
    @case ('gem-mine') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M2 6q30-8 60 0v12H2z" fill="#3b2a52" stroke="none" />
        <path d="m10 12 3-5 3 5-3 4zm38-1 3-5 3 5-3 4z" fill="#b998ea" stroke-width="1.2" />
        <rect x="16" y="16" width="5" height="22" rx="2" fill="#8a5cc7" />
        <rect x="24" y="20" width="4.5" height="18" rx="2" fill="#3d8fe0" />
        <rect x="30.5" y="20" width="4.5" height="18" rx="2" fill="#3d8fe0" />
        <path d="m45 18 6 7-6 9-6-9z" fill="#e2467c" />
        <path d="M8 34h48l-5 16H13z" fill="#a46b35" />
        <path d="M8 34h48" stroke-width="3" />
        <circle cx="20" cy="53" r="5" fill="#5b6270" />
        <circle cx="44" cy="53" r="5" fill="#5b6270" />
        <path d="M2 60h60" />
      </svg>
    }
    @case ('hundred-garden') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M2 44q30-9 60 0v18H2z" fill="#2f7d62" stroke="none" />
        <rect x="5" y="46" width="16" height="12" rx="4" fill="#fbf5e3" />
        <rect x="24" y="46" width="16" height="12" rx="4" fill="#ffd257" />
        <rect x="43" y="46" width="16" height="12" rx="4" fill="#fbf5e3" />
        <path d="M27 22c-4-9-3-17 0-17s5 7 3 16zM34 21c0-9 3-16 6-15s2 9-2 16z" fill="#fff3df" />
        <path d="M28.5 18c-1-4-1-8 0-9M36 17c1-4 2-6 3-7" stroke="#ff9fb8" stroke-width="1.6" />
        <ellipse cx="32" cy="33" rx="11" ry="12" fill="#fff3df" />
        <circle cx="28" cy="31" r="1.7" class="dot" />
        <circle cx="36" cy="31" r="1.7" class="dot" />
        <path d="M30 36.5q2 2 4 0" stroke-width="1.6" />
        <circle cx="53" cy="13" r="6.5" class="gold" />
        <circle cx="10" cy="20" r="2" class="gold" stroke-width="1.2" />
        <circle cx="16" cy="32" r="1.6" class="gold" stroke-width="1.2" />
      </svg>
    }
    @case ('beaver-bridge') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="17" cy="13" r="5.5" fill="#8a5a33" />
        <circle cx="47" cy="13" r="5.5" fill="#8a5a33" />
        <ellipse cx="32" cy="25" rx="19" ry="17" fill="#a9713f" />
        <ellipse cx="32" cy="32" rx="10.5" ry="8" fill="#f3d9b1" stroke-width="1.6" />
        <circle cx="24" cy="22" r="2" class="dot" />
        <circle cx="40" cy="22" r="2" class="dot" />
        <ellipse cx="32" cy="27.5" rx="4" ry="2.6" fill="#3a2a22" stroke="none" />
        <path d="M28 34h4v8h-4zM32 34h4v8h-4z" fill="#f79a2e" stroke-width="1.6" />
        <rect x="5" y="43" width="54" height="9" rx="4.5" fill="#c98a4b" />
        <path d="M12 47.5h8M26 47.5h5M44 47.5h9" stroke="#8a5a33" stroke-width="1.4" />
        <rect x="3" y="54" width="58" height="8" rx="2" class="gold" />
        <path
          d="M10 54v4M17 54v2.5M24 54v2.5M31 54v4M38 54v2.5M45 54v2.5M52 54v4"
          stroke-width="1.4"
        />
      </svg>
    }
    @case ('pattern-weaver') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="4" y="30" width="56" height="24" rx="4" fill="#3f3a78" />
        <path d="M8 54v7M16 54v7M24 54v7M32 54v7M40 54v7M48 54v7M56 54v7" stroke="#d99a2b" />
        <circle cx="14" cy="42" r="5.5" fill="#ff7276" stroke="#fff" stroke-width="1.6" />
        <path d="m26 36 6 11H20z" fill="#5fe0d8" stroke="#fff" stroke-width="1.6" />
        <circle cx="38" cy="42" r="5.5" fill="#ff7276" stroke="#fff" stroke-width="1.6" />
        <path d="m50 36 6 11H44z" fill="#5fe0d8" stroke="#fff" stroke-width="1.6" />
        <rect x="2" y="25" width="60" height="6" rx="3" fill="#c98a4b" />
        <ellipse cx="32" cy="15" rx="12" ry="11.5" fill="#ffc928" />
        <path d="M43 12q8 1 9 8-8 1-12-2z" fill="#d98f1e" />
        <ellipse cx="30" cy="13" rx="9" ry="5.6" fill="#5b3423" stroke="none" />
        <circle cx="26.5" cy="12" r="2.8" fill="#fff" stroke="none" />
        <circle cx="33.5" cy="12" r="2.8" fill="#fff" stroke="none" />
        <circle cx="26.5" cy="12.3" r="1.4" class="dot" />
        <circle cx="33.5" cy="12.3" r="1.4" class="dot" />
        <path d="M27.4 16h5.2L30 21.5z" fill="#4a4451" stroke-width="1.2" />
      </svg>
    }
    @case ('wishing-fair') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 26 20 60M32 26l12 34" stroke-width="3" />
        <circle cx="32" cy="26" r="19" fill="#4f3a8c" />
        <path
          d="M32 7v38M13 26h38M18.6 12.6l26.8 26.8M45.4 12.6 18.6 39.4"
          stroke="#ffd76a"
          stroke-width="1.6"
        />
        <circle cx="32" cy="7.5" r="5" fill="#e2404e" />
        <circle cx="50.5" cy="26" r="5" fill="#2f7ce6" />
        <circle cx="32" cy="44.5" r="5" fill="#ffca2e" />
        <circle cx="13.5" cy="26" r="5" fill="#2fa35a" />
        <circle cx="45" cy="13" r="3.6" fill="#ff92b4" />
        <circle cx="19" cy="13" r="3.6" fill="#ffeeb5" />
        <circle cx="45" cy="39" r="3.6" fill="#9fe6c4" />
        <circle cx="19" cy="39" r="3.6" fill="#b48af0" />
        <path d="m32 19 2.2 4.6 5 .6-3.7 3.5 1 5-4.5-2.5-4.5 2.5 1-5-3.7-3.5 5-.6z" class="gold" />
        <path d="M12 60h40" stroke-width="3" />
      </svg>
    }
    @case ('dragon-meadows') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M21 14 17 4l9 5M43 14l4-10-9 5" fill="#ffe1a0" />
        <path d="M16 33Q15 9 32 9t16 24z" fill="#ff7a4d" />
        <circle cx="25" cy="23" r="4.6" fill="#fff" stroke-width="1.6" />
        <circle cx="39" cy="23" r="4.6" fill="#fff" stroke-width="1.6" />
        <circle cx="25.6" cy="23.6" r="2" class="dot" />
        <circle cx="38.4" cy="23.6" r="2" class="dot" />
        <path d="M27 31q5 3 10 0" stroke-width="2" />
        <path d="M4 48h14v12H4zM32 48h14v12H32z" fill="#4fae45" />
        <path d="M18 48h14v12H18zM46 48h14v12H46z" fill="#74cc5a" />
        <path d="M3 41h58" stroke="#a8713a" stroke-width="5" />
        <path
          d="M7 50V36l4-4 4 4v14zM21 50V36l4-4 4 4v14zM35 50V36l4-4 4 4v14zM49 50V36l4-4 4 4v14z"
          fill="#fbe3b4"
        />
      </svg>
    }
    @case ('discover') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path
          d="M24 42 13 60M31 42l11 18M27.5 42v18"
          stroke="#fbe9d6"
          stroke-width="4"
          stroke-linecap="round"
          fill="none"
        />
        <path d="m10 33 33-19 7 12-33 19z" fill="#6f63c9" />
        <path d="m41 12 6-3.5 10 17-6 3.5z" fill="#fbe9d6" />
        <path d="m5 38 6-3.5 4 7-6 3.5z" fill="#fbe9d6" />
        <circle cx="27.5" cy="41" r="4.5" fill="#fbe9d6" />
        <path
          d="m16 5 2 4.7 5.1.5-3.9 3.4 1.2 5-4.4-2.7-4.4 2.7 1.2-5L8.9 10.2l5.1-.5z"
          class="gold"
        />
      </svg>
    }
    @case ('memory') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path
          d="M17 41a12 12 0 0 1-3-23 13 13 0 0 1 22-8 12 12 0 0 1 17 10 11 11 0 0 1-4 21z"
          fill="#fbe9d6"
        />
        <circle cx="20" cy="49" r="4.5" fill="#fbe9d6" />
        <circle cx="12" cy="57" r="3" fill="#fbe9d6" />
        <path
          d="m32 13 3.6 8 8.4 1-6.2 5.8 1.7 8.7-7.5-4.3-7.5 4.3 1.7-8.7-6.2-5.8 8.4-1z"
          class="gold"
        />
      </svg>
    }
    @case ('pack-my-suitcase') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="19" cy="17" r="10" fill="#ff7a6b" />
        <path d="M12.5 10a10 10 0 0 1 13 0q-2 6-6.5 7-4.5-1-6.5-7z" fill="#fff3df" />
        <path d="M37 24V11q0-3 3-3h9q3 0 3 3v13z" fill="#9b72d6" />
        <path d="M41 13h7" stroke="#fff3df" stroke-width="2.4" />
        <path d="M25 28v-4q0-3 3-3h8q3 0 3 3v4" stroke-width="3.4" />
        <rect x="5" y="27" width="54" height="32" rx="7" fill="#b5662f" />
        <path d="M15 27.5v31M49 27.5v31" stroke="#7a3d1a" stroke-width="5" />
        <path d="M5 38h54" stroke-width="1.8" />
        <rect x="11.5" y="35" width="7" height="6.5" rx="2" class="gold" stroke-width="1.6" />
        <rect x="45.5" y="35" width="7" height="6.5" rx="2" class="gold" stroke-width="1.6" />
        <circle cx="32" cy="48.5" r="7.5" fill="#8fdcf2" stroke-width="1.6" />
        <path d="M25.5 51q6.5-4 13 0-2 5-6.5 5t-6.5-5z" fill="#ffe0a0" stroke-width="1.4" />
      </svg>
    }
    @case ('story-theatre') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="6" y="12" width="52" height="42" rx="3" fill="#cdeaf8" />
        <path d="M6 46h52v8H6z" fill="#c98a4b" />
        <path d="M23 54c-1-10 1-17 9-17s10 7 9 17z" fill="#5b83d6" />
        <circle cx="25.5" cy="21" r="4" fill="#f79a2e" />
        <circle cx="38.5" cy="21" r="4" fill="#f79a2e" />
        <circle cx="32" cy="28.5" r="10" fill="#f79a2e" />
        <ellipse cx="32" cy="32.5" rx="5" ry="3.8" fill="#fff1d8" stroke="none" />
        <circle cx="28" cy="27.5" r="1.7" class="dot" />
        <circle cx="36" cy="27.5" r="1.7" class="dot" />
        <path d="M30 32.5q2 2.4 4 0" stroke-width="1.6" />
        <path d="M6 12h15c0 14-4 24-15 30z" fill="#e2506b" />
        <path d="M58 12H43c0 14 4 24 15 30z" fill="#e2506b" />
        <path d="M11 13c0 10-1 18-4 25M53 13c0 10 1 18 4 25" stroke-width="1.4" />
        <path
          d="M4 5h56v8q-4.7 6-9.3 0-4.7 6-9.4 0-4.6 6-9.3 0-4.7 6-9.3 0-4.7 6-9.4 0-4.6 6-9.3 0z"
          fill="#e2506b"
        />
        <path d="M4 5h56" stroke-width="4" />
        <circle cx="13" cy="58" r="2.4" class="gold" stroke-width="1.4" />
        <circle cx="32" cy="58" r="2.4" class="gold" stroke-width="1.4" />
        <circle cx="51" cy="58" r="2.4" class="gold" stroke-width="1.4" />
      </svg>
    }
    @case ('dragon-post') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M24 27Q14 8 3 13q5 4 4 11 6-1 8 6 5-3 10 1z" fill="#ffb23e" />
        <path d="M40 27Q50 8 61 13q-5 4-4 11-6-1-8 6-5-3-10 1z" fill="#ffb23e" />
        <path d="M21 26q0-15 11-15t11 15-11 15-11-15z" fill="#2cc0b3" />
        <path d="M20 17q0-9 12-9t12 9z" fill="#2b4aa0" />
        <path d="M18 17h28" stroke-width="4" />
        <circle cx="32" cy="12.5" r="2.3" class="gold" stroke-width="1.4" />
        <circle cx="27" cy="24" r="2" class="dot" />
        <circle cx="37" cy="24" r="2" class="dot" />
        <path d="M28 31q4 4 8 0" stroke-width="2" />
        <rect x="11" y="35" width="42" height="25" rx="3" fill="#fffdf6" />
        <path d="m12 37 20 14 20-14" stroke-width="2.4" />
        <circle cx="32" cy="50" r="4.4" fill="#d3283a" stroke-width="1.6" />
        <path d="M16 38v-4M20 38v-4M44 38v-4M48 38v-4" stroke="#1d9a90" stroke-width="3" />
      </svg>
    }
    @case ('riddle-express') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M22 14q-6-1-6-6 4 1 6-3 4 4 9 1 1 6-9 8z" fill="#f4f7fb" />
        <path d="M17 17h9l-2 5v8h-5v-8z" fill="#c8372d" />
        <rect x="9" y="28" width="29" height="19" rx="9" fill="#2f7f6a" />
        <path d="M29 28a4 4 0 0 1 8 0z" class="gold" />
        <rect x="37" y="16" width="19" height="31" rx="2" fill="#c8372d" />
        <rect x="41" y="22" width="11" height="11" rx="5" fill="#cdeefd" />
        <path d="M34 16q12-7 25 0v3H34z" fill="#43332e" />
        <path d="M6 46h52v5H6z" fill="#8a5530" />
        <path d="M6 51l-3 8h9z" class="gold" />
        <circle cx="19" cy="54" r="6" fill="#43332e" />
        <circle cx="33" cy="54" r="6" fill="#43332e" />
        <circle cx="49" cy="54" r="6" fill="#43332e" />
        <circle cx="19" cy="54" r="1.8" class="gold" stroke-width="1" />
        <circle cx="33" cy="54" r="1.8" class="gold" stroke-width="1" />
        <circle cx="49" cy="54" r="1.8" class="gold" stroke-width="1" />
      </svg>
    }
    @case ('deep-dive') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M4 12h56v46H4z" fill="#2f6fae" stroke="none" />
        <path d="M4 12q7-6 14 0t14 0 14 0 14 0v14H4z" fill="#7fd0e8" stroke="none" />
        <path d="M31 24v-9h9" fill="none" />
        <path d="M25 31v-7h14v7z" fill="#ffd257" />
        <path d="M54 34v14l-9-4v-6z" fill="#e8573f" />
        <ellipse cx="30" cy="41" rx="19" ry="12" fill="#ffc22e" />
        <circle cx="22" cy="41" r="5.500" fill="#dff6ff" />
        <circle cx="36" cy="41" r="4" fill="#dff6ff" />
        <circle cx="10" cy="24" r="2.500" fill="#fff" stroke="none" />
        <circle cx="14" cy="18" r="1.600" fill="#fff" stroke="none" />
      </svg>
    }
    @case ('turtle-land') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M4 44h56v14H4z" fill="#5fc9dc" stroke="none" />
        <path d="M44 41q2-14 11-12 7 2 5 10-2 7-12 8z" fill="#5fb96b" />
        <circle cx="54.500" cy="35.500" r="2" class="dot" />
        <path d="M14 46l-8 8q9 2 14-5zM40 47q3 8 11 8 0-7-5-10z" fill="#5fb96b" />
        <path d="M6 41q0-7 7-7h26q7 0 7 7 0 8-7 8H13q-7 0-7-8z" fill="#c9762a" />
        <path d="M11 34h10v-9H11z" fill="#4fae5f" />
        <path d="M21 34h10v-9H21z" fill="#4fb4ea" />
        <path d="M31 34h10v-9H31z" fill="#a5dc5a" />
        <path d="M16 9l7 16H9z" fill="#2f9a62" />
        <path d="M33 26v-7l4.500-4 4.500 4v7z" fill="#fff1d8" />
        <path d="M31 20l6.500-6 6.500 6z" fill="#e8573f" />
        <path d="M23 29q1.500-1.500 3 0t3 0" fill="none" />
      </svg>
    }
    @case ('caterpillar-jam') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M4 38Q10 12 34 10q24-1 26 20 0 24-26 26-20 1-30-18z" fill="#8fd05c" />
        <path d="M6 38q26-4 52-12M24 35l-6 14M38 32l-3 18M26 33l-4-14M42 30l-3-15" fill="none" />
        <circle cx="16" cy="38" r="8" fill="#ff6fae" />
        <circle cx="25" cy="36" r="8.500" fill="#ff9cc8" />
        <circle cx="34" cy="35" r="8.500" fill="#ff6fae" />
        <path d="M41 22q-1-7-6-9M49 22q2-7 7-8" fill="none" />
        <circle cx="45" cy="31" r="11" fill="#ff6fae" />
        <circle cx="41" cy="29" r="2.200" class="dot" />
        <circle cx="50" cy="29" r="2.200" class="dot" />
        <path d="M41 35q4 4 9 0" fill="none" />
      </svg>
    }
    @case ('washing-day') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M3 13q29 9 58 0" fill="none" />
        <path d="M10 17h16v18q8 2 9 9 0 8-9 8H16q-7 0-7-8z" fill="#ff8fb0" />
        <path d="M37 17h15v16q8 2 8 9 0 7-8 7h-9q-7 0-7-7z" fill="#7fc4ff" />
        <path d="M10 23h16M37 23h15" fill="none" />
        <path d="M18 11v9M44 11v9" fill="none" stroke="#a8713a" stroke-width="5" />
        <path d="M15 31q3-3 6 0-1 3-6 9 4 1 7 0M43 29l4-2v11" fill="none" />
      </svg>
    }
    @case ('who-is-awake') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M46 4a10 10 0 1 0 14 13A12 12 0 0 1 46 4z" fill="#ffd95e" />
        <path d="M11 27h34l-3 33H14z" fill="#8a7bd8" />
        <path d="M5 29 26 8l25 21z" fill="#4b3f9e" />
        <path d="M18 33h8v9h-8zM31 47h8v13h-8z" fill="#3a3275" />
        <path d="M31 33h8v9h-8z" fill="#ffd95e" />
        <path d="M18 48h7v7h-7z" fill="#3a3275" />
        <path d="M35 33v9M31 37h8" fill="none" />
      </svg>
    }
    @case ('sleepy-robots') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 9v7" fill="none" stroke-width="4" />
        <circle cx="32" cy="7" r="4.500" class="gold" />
        <rect x="12" y="15" width="40" height="29" rx="9" fill="#ff8a5c" />
        <path d="M18 29q4 4 8 0M38 29q4 4 8 0M28 36.500q4 2.500 8 0" fill="none" />
        <path d="M7 24v10M57 24v10" fill="none" stroke-width="5" />
        <rect x="16" y="44" width="32" height="17" rx="5" fill="#ffb691" />
        <path d="M22 48h12v5h-6v4h-6z" fill="#6cc6ff" />
        <path d="M37 48h5v9H31v-2h6z" fill="#8fd968" />
      </svg>
    }
    @case ('meerkat-dig') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="5" y="22" width="54" height="37" rx="6" fill="#c99a63" />
        <path d="M21 25q-3-17 11-17t11 17z" fill="#e0b06f" />
        <path d="M22 12l-4-4M42 12l4-4" fill="none" stroke-width="4" />
        <circle cx="27" cy="16" r="2.500" fill="#3a2a20" />
        <circle cx="37" cy="16" r="2.500" fill="#3a2a20" />
        <path d="M29 21.500q3 2.500 6 0" fill="none" />
        <rect x="11" y="28" width="12" height="12" rx="2.500" fill="#e0454f" />
        <rect x="26" y="28" width="12" height="12" rx="2.500" fill="#ffce3a" />
        <rect x="41" y="28" width="12" height="12" rx="2.500" fill="#f6dfa8" />
        <rect x="11" y="43" width="12" height="12" rx="2.500" fill="#f6dfa8" />
        <rect x="26" y="43" width="12" height="12" rx="2.500" fill="#3673c9" />
        <rect x="41" y="43" width="12" height="12" rx="2.500" fill="#4fae57" />
      </svg>
    }
    @case ('around-the-world') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="30" cy="36" r="22" fill="#4ba3e8" />
        <path
          d="M14 24q6-9 16-8 2 5-4 8 3 5-3 8-7-1-9-8zM31 35q9-6 16 1 2 8-5 15-7 0-6-7-6-3-5-9z"
          fill="#7ed07a"
        />
        <path d="M9 30a22 9 0 0 0 42 0" fill="none" stroke="#fff" stroke-width="2" />
        <path
          d="M50 4c7 0 10 5 10 10 0 6-5 9-7 12h-6c-2-3-7-6-7-12 0-5 3-10 10-10z"
          fill="#ff7a59"
        />
        <path d="M50 4c3 0 4 5 4 10s-2 9-2 12h-4c0-3-2-7-2-12s1-10 4-10z" fill="#ffe08a" />
        <path d="M47 29h6v5h-6z" fill="#b57a3c" />
      </svg>
    }
    @case ('snow-dogs') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M3 50q29-13 58 0v11H3z" fill="#eaf4ff" stroke="none" />
        <path d="M14 29L16 5l14 13zM50 29L48 5 34 18z" fill="#5a6b8c" />
        <path
          d="M32 13c13 0 20 9 20 20 0 13-9 21-20 21s-20-8-20-21c0-11 7-20 20-20z"
          fill="#5a6b8c"
        />
        <path
          d="M32 24c3-7 13-7 16 1 3 10-5 27-16 27S13 35 16 25c3-8 13-8 16-1z"
          fill="#fff"
          stroke="none"
        />
        <circle cx="24" cy="31" r="3.300" fill="#3b9bdb" />
        <circle cx="40" cy="31" r="3.300" fill="#3b9bdb" />
        <path d="M27 38h10q0 6-5 7-5-1-5-7z" fill="#2b2430" />
        <path d="M14 50q18 11 36 0l1 7q-19 10-38 0z" fill="#e03e52" />
      </svg>
    }
    @case ('nut-machine') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M19 6h26l15 52H4z" fill="#7a4d2e" />
        <path d="M23 12h18l11 40H12z" fill="#f3dcb1" stroke="none" />
        <path d="M22 30l22-10" stroke="#2f78b7" stroke-width="6" stroke-linecap="round" />
        <path d="M18 38l13 7M37 45l10-7" stroke="#b9773d" stroke-width="5" stroke-linecap="round" />
        <circle cx="33" cy="25" r="3.500" fill="#fff" stroke="none" />
        <circle cx="39" cy="12" r="7.500" fill="#ffc21a" />
        <path
          d="M35 10q1.500-3 4-3"
          stroke="#fff0a8"
          stroke-width="2.500"
          stroke-linecap="round"
          fill="none"
        />
        <path d="M23 50h18l-3 11H26z" fill="#c98f4a" />
        <path d="M21 49h22v4H21z" fill="#a86f33" stroke="none" />
      </svg>
    }
    @case ('butterfly-ball') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="30" r="27" fill="#fff3c4" />
        <circle cx="19" cy="17" r="4" fill="#ffe18f" stroke="none" />
        <circle cx="47" cy="13" r="3" fill="#ffe18f" stroke="none" />
        <path d="M32 32q3-21 21-17 4 15-21 17z" fill="#ffb52e" />
        <path d="M32 32q-3-21-21-17-4 15 21 17z" fill="#ffb52e" />
        <path d="M32 32q17-1 15 11-8 9-15-11z" fill="#e08a00" />
        <path d="M32 32q-17-1-15 11 8 9 15-11z" fill="#e08a00" />
        <path d="M43 22h.1M21 22h.1" stroke="#fff9e6" stroke-width="6" stroke-linecap="round" />
        <path d="M32 22v22" stroke="#33284f" stroke-width="5" stroke-linecap="round" />
        <path
          d="M31 21l-5-8M33 21l5-8"
          stroke="#33284f"
          stroke-width="2.500"
          stroke-linecap="round"
        />
        <path d="M3 54q8-9 15-3 7-7 14 0 7-7 14 0 8-6 15 3v8H3z" fill="#2a6153" />
      </svg>
    }
    @case ('xray-clinic') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path
          d="M6 40q0-14 14-14h16l6-14 14 4 4 8-10 6-2 12v14h-8V44H20v12h-8V46z"
          fill="#c98a4b"
        />
        <circle cx="29" cy="33" r="19" fill="#0f2c57" />
        <path
          d="M14 30h30M20 31q-3 5 0 10M27 31q-3 6 0 12M34 31q-3 5 0 10"
          fill="none"
          stroke="#eef9ff"
          stroke-width="4"
        />
        <path d="M43 46l13 13" fill="none" stroke="#2f8f8c" stroke-width="7" />
        <circle cx="29" cy="33" r="19" fill="none" stroke="#ffd23e" stroke-width="4" />
      </svg>
    }
    @case ('little-wilderness') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M3 41q29-13 58 0v14q-29 9-58 0z" fill="#4e9a3d" />
        <path d="M3 41q29-13 58 0-29 9-58 0z" fill="#8fd05a" />
        <path d="M9 40c-1-8 0-12 3-17 1 6 2 9 2 13 2-4 4-6 8-7-1 6-3 9-6 12z" fill="#2f7d3a" />
        <path d="M27 25l-3-15q5-1 9 9l6 0q4-10 9-9l-3 15z" fill="#e8792f" />
        <path d="M22 28q0-11 14-11t14 11q0 12-14 17-14-5-14-17z" fill="#ef8a3c" />
        <path d="M22 30q9-1 14 14 5-15 14-14-2 11-14 15-12-4-14-15z" fill="#fff6ea" />
        <circle cx="30" cy="28" r="2.6" fill="#3a2a20" />
        <circle cx="42" cy="28" r="2.6" fill="#3a2a20" />
        <circle cx="36" cy="42" r="3" fill="#3a2a20" />
      </svg>
    }
    @case ('dark-dollhouse') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 3L4 26h6v32h44V26h6z" fill="#e0607a" />
        <path d="M14 26h36v28H14z" fill="#2f2b6e" />
        <path d="M32 26v28M14 41h36" stroke="#f7c9d0" stroke-width="4" />
        <path d="M34 28h16v11H34zM14 43h16v11H14z" fill="#ffe27a" />
        <circle cx="42" cy="33" r="4" fill="#fffbe0" />
        <circle cx="22" cy="48" r="4" fill="#fffbe0" />
        <path d="M34 8l-9 12h6l-2 8 9-12h-6z" fill="#ffd23e" />
      </svg>
    }
    @case ('music-box') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="3" y="3" width="58" height="58" rx="14" fill="#7b2f5e" />
        <path d="M3 46h58v1a14 14 0 0 1-14 14H17A14 14 0 0 1 3 47z" fill="#c98b2b" />
        <path
          d="M36.7 30.3L39.9 31.1L39.9 34.9L36.7 35.7L35.7 38.9L37.8 41.4L35.5 44.5L32.5 43.2L29.8 45.2L30.0 48.5L26.4 49.7L24.7 46.8L21.3 46.8L19.6 49.7L16.0 48.5L16.2 45.2L13.5 43.2L10.5 44.5L8.2 41.4L10.3 38.9L9.3 35.7L6.1 34.9L6.1 31.1L9.3 30.3L10.3 27.1L8.2 24.6L10.5 21.5L13.5 22.8L16.2 20.8L16.0 17.5L19.6 16.3L21.3 19.2L24.7 19.2L26.4 16.3L30.0 17.5L29.8 20.8L32.5 22.8L35.5 21.5L37.8 24.6L35.7 27.1z"
          fill="#ffc93c"
          stroke="#a8690c"
          stroke-width="1.500"
          stroke-linejoin="round"
        />
        <circle cx="23" cy="33" r="5" fill="#a8690c" />
        <path
          d="M55.3 39.6L57.4 40.3L57.4 43.7L55.3 44.4L54.0 47.0L54.8 49.0L52.1 51.2L50.3 49.9L47.5 50.6L46.3 52.5L43.0 51.7L42.9 49.5L40.6 47.7L38.4 48.0L36.9 45.0L38.5 43.5L38.5 40.5L36.9 39.0L38.4 36.0L40.6 36.3L42.9 34.5L43.0 32.3L46.3 31.5L47.5 33.4L50.3 34.1L52.1 32.8L54.8 35.0L54.0 37.0z"
          fill="#5ab8e8"
          stroke="#1f6c99"
          stroke-width="1.500"
          stroke-linejoin="round"
        />
        <circle cx="47" cy="42" r="3.2" fill="#1f6c99" />
        <path
          d="M40 24V9l13-3v14"
          fill="none"
          stroke="#fff"
          stroke-width="3.500"
          stroke-linejoin="round"
        />
        <ellipse cx="36.500" cy="24.500" rx="4.200" ry="3.400" fill="#fff" />
        <ellipse cx="49.500" cy="20.500" rx="4.200" ry="3.400" fill="#fff" />
      </svg>
    }
    @case ('bathtub-harbour') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="3" y="3" width="58" height="58" rx="14" fill="#a9dcd8" />
        <path d="M3 49h58v-2 0a14 14 0 0 1-14 14H17A14 14 0 0 1 3 47z" fill="#f0c9a2" />
        <path d="M15 52l-3 6M49 52l3 6" stroke="#d99a1c" stroke-width="5" stroke-linecap="round" />
        <path d="M8 31h48v9a14 14 0 0 1-14 14H22A14 14 0 0 1 8 40z" fill="#f0637f" />
        <path
          d="M12.500 33q3.300-3 6.500 0t6.500 0 6.500 0 6.500 0 6.500 0 6.500 0v7a11 11 0 0 1-11 10.500H23.500A11 11 0 0 1 12.500 40z"
          fill="#4db4e2"
        />
        <rect x="5" y="28" width="54" height="5" rx="2.500" fill="#fff" />
        <path
          d="M19 27q-1-7 6-7h1q-3-10 6-11t9 7q0 3-2 5 5 0 6-4 3 10-6 12H22q-3 0-3-2z"
          fill="#ffd23e"
        />
        <path d="M25 13l-7 1.500q1 4.500 7 3.500z" fill="#ff8a3c" />
        <circle cx="30.500" cy="13.500" r="1.900" fill="#2b2140" />
        <circle cx="22" cy="43" r="2.200" fill="#d6f3ff" />
        <circle cx="27" cy="38.500" r="1.500" fill="#d6f3ff" />
        <rect x="34" y="40" width="9" height="9" rx="1.500" fill="#747a8b" />
        <circle cx="49" cy="14" r="3" fill="#fff" />
        <circle cx="54" cy="20" r="2" fill="#fff" />
      </svg>
    }
    @case ('sunbeam-palace') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="3" y="3" width="58" height="58" rx="14" fill="#2f7a5a" />
        <path d="M8 61V30a24 24 0 0 1 48 0v31z" fill="#1f5743" />
        <path d="M8 30a24 24 0 0 1 48 0" fill="none" stroke="#d9b98a" stroke-width="5" />
        <circle cx="13" cy="13" r="8" fill="#ffd23e" />
        <path
          d="M17 17L44 44H28"
          fill="none"
          stroke="#ffe98a"
          stroke-width="6"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <path d="M17 17L44 44H28" fill="none" stroke="#fffdf0" stroke-width="2.500" />
        <path d="M45 35v19" stroke="#8b5a2b" stroke-width="7" stroke-linecap="round" />
        <path d="M43.500 36v17" stroke="#c9f1ff" stroke-width="4" stroke-linecap="round" />
        <ellipse cx="21" cy="50" rx="11" ry="8" fill="#63c74d" />
        <circle cx="15" cy="42" r="4.500" fill="#63c74d" />
        <circle cx="26" cy="42" r="4.500" fill="#63c74d" />
        <circle cx="15" cy="42" r="2.800" fill="#fff" />
        <circle cx="26" cy="42" r="2.800" fill="#fff" />
        <circle cx="16" cy="42" r="1.500" fill="#2b2140" />
        <circle cx="27" cy="42" r="1.500" fill="#2b2140" />
        <path
          d="M15 51q6 4 12 0"
          fill="none"
          stroke="#2b2140"
          stroke-width="1.800"
          stroke-linecap="round"
        />
      </svg>
    }
    @case ('agent-chameleon') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="3" y="3" width="58" height="58" rx="14" fill="#3b3a6b" />
        <circle cx="32" cy="35" r="24" fill="#e8b04a" />
        <circle cx="32" cy="35" r="20" fill="#fff8e4" />
        <path
          d="M32 15v6M32 49v6M12 35h6M46 35h6M18 21l4 4M42 45l4 4M46 21l-4 4M22 45l-4 4"
          stroke="#bd8427"
          stroke-width="3"
          stroke-linecap="round"
        />
        <path
          d="M17 41a6 6 0 1 0 6-6"
          fill="none"
          stroke="#6cc04a"
          stroke-width="5"
          stroke-linecap="round"
        />
        <ellipse cx="31" cy="38" rx="12" ry="9" fill="#6cc04a" />
        <path d="M26 45v6M36 45v6" stroke="#4e9d33" stroke-width="4.500" stroke-linecap="round" />
        <path d="M34 22q14-5 17 9 0 8-9 8-9-1-12-7z" fill="#6cc04a" />
        <path d="M27 18l19-6 1 5-20 6z" fill="#2a2140" />
        <path d="M31 16l2-9 9-2 3 7z" fill="#2a2140" />
        <circle cx="42" cy="26" r="5.500" fill="#fff" />
        <circle cx="43.500" cy="26" r="2.700" fill="#2a2140" />
        <path
          d="M43 35q4 1 7-2"
          fill="none"
          stroke="#2a2140"
          stroke-width="2"
          stroke-linecap="round"
        />
      </svg>
    }
    @case ('growing-farm') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="3" y="3" width="58" height="58" rx="14" fill="#bfe8f7" />
        <path d="M3 43q15-7 29-3t29-3v10a14 14 0 0 1-14 14H17A14 14 0 0 1 3 47z" fill="#8ccf62" />
        <path d="M31 44V24l5-9 9-5 9 5 5 9v20z" fill="#c2513e" />
        <path d="M29 26l6-12 10-6 10 6 6 12" fill="none" stroke="#8f3426" stroke-width="3.500" />
        <path d="M39 30h12v14H39z" fill="#fff6e2" />
        <path d="M39 30l12 14M51 30L39 44" stroke="#c2513e" stroke-width="2.200" />
        <ellipse cx="21" cy="41" rx="13" ry="11" fill="#fffaf0" />
        <circle cx="15" cy="29" r="7.500" fill="#fffaf0" />
        <path d="M10 22q0-5 3.500-3 1.500-4 4 0 3.500-1 2.500 4z" fill="#e2383f" />
        <path d="M8.500 28L3.500 31l6 2z" fill="#ff9a2e" />
        <circle cx="13" cy="28" r="1.700" fill="#2a2140" />
        <path d="M20 38q9-1 9 5-7 5-10-1z" fill="#efe3d3" />
        <path d="M17 51v5M24 51v5" stroke="#ff9a2e" stroke-width="2.600" stroke-linecap="round" />
        <ellipse cx="37" cy="53" rx="4.500" ry="5.500" fill="#fff4dd" />
        <ellipse cx="47" cy="54" rx="4.500" ry="5.500" fill="#fff4dd" />
      </svg>
    }
    @case ('wandering-library') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="3" y="3" width="58" height="58" rx="14" fill="#8a5836" />
        <path d="M3 22h58v20H3z" fill="#f4dfb2" />
        <path d="M22 42h20v19H22z" fill="#f4dfb2" />
        <path d="M7 8h18v14H7zM39 8h18v14H39zM7 42h15v14H7zM42 42h15v14H42z" fill="#5a3322" />
        <path d="M9 10h4v10H9zM42 10h4v10h-4zM15 44h4v10h-4zM50 44h4v10h-4z" fill="#c2475a" />
        <path d="M14 11h4v9h-4zM47 11h3v9h-3zM9 45h4v9H9z" fill="#4fa8a0" />
        <path d="M19 10h4v10h-4zM51 10h4v10h-4zM44 45h4v9h-4z" fill="#e2b04a" />
        <ellipse cx="24" cy="35" rx="11" ry="12" fill="#6d5c86" />
        <circle cx="20" cy="31" r="3.600" fill="#fff" />
        <circle cx="28" cy="31" r="3.600" fill="#fff" />
        <circle cx="20.500" cy="31.500" r="1.700" fill="#2a2140" />
        <circle cx="28.500" cy="31.500" r="1.700" fill="#2a2140" />
        <ellipse cx="25" cy="37" rx="3.400" ry="2.500" fill="#ff9db0" />
        <path d="M41 24h14v17H41z" fill="#4f7fe0" />
        <path d="M43 26h11v13H43z" fill="#fff6e2" />
        <path d="M41 24h11v15H41z" fill="#4f7fe0" />
        <path
          d="M46.500 27l1.300 2.800 3 .4-2.200 2.100.5 3-2.600-1.500-2.600 1.500.5-3-2.200-2.100 3-.4z"
          fill="#ffd23e"
        />
      </svg>
    }
    @case ('wet-paint') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="3" y="3" width="58" height="58" rx="14" fill="#f1efe4" />
        <path
          d="M12 50V29L32 12l20 17v21zM12 29h40"
          fill="none"
          stroke="#c9c6bc"
          stroke-width="9"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <g fill="none" stroke-width="7" stroke-linecap="round">
          <path d="M12 50V29" stroke="#e8433f" />
          <path d="M12 29L32 12" stroke="#f9b233" />
          <path d="M32 12l20 17" stroke="#6fbf44" />
          <path d="M52 29H34" stroke="#2f93e0" />
        </g>
        <rect x="17" y="20" width="21" height="13" rx="5" fill="#ffc21a" />
        <circle cx="21" cy="35" r="6.500" fill="#2b2140" />
        <circle cx="21" cy="35" r="2.500" fill="#ffd98a" />
        <circle cx="34" cy="35" r="5" fill="#2b2140" />
        <circle cx="34" cy="35" r="1.800" fill="#ffd98a" />
        <path d="M22 21a7.500 7.500 0 0 1 15 0z" fill="#5fb648" />
        <circle cx="34" cy="15" r="3.600" fill="#8fd66a" />
        <circle cx="35" cy="15" r="1.600" fill="#2b2140" />
      </svg>
    }
    @case ('ghost-hotel') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="4" y="2" width="56" height="60" rx="14" fill="#5a3f7d" />
        <circle cx="48" cy="14" r="6" fill="#fff1b8" />
        <path
          d="M12 50V28a17 17 0 0 1 34 0v22l-5.500-4-5.800 5-5.700-5-5.700 5-5.800-5z"
          fill="#fffaf5"
        />
        <circle cx="23.500" cy="28" r="3" fill="#2b2140" />
        <circle cx="34.500" cy="28" r="3" fill="#2b2140" />
        <path d="M25 35a4.500 4.500 0 0 0 8 0z" fill="#c9506b" />
        <path d="M35 58a12 12 0 0 1 24 0z" fill="#e3ad3f" />
        <path
          d="M33 59.500h28M47 46v-3.500"
          stroke="#a87420"
          stroke-width="3"
          stroke-linecap="round"
        />
      </svg>
    }
    @case ('time-museum') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 4L4 20v6h56v-6z" fill="#e0b14a" />
        <path d="M8 26h48v28H8z" fill="#2f6673" />
        <path d="M10 26h7v28h-7zM22 26h6v28h-6zM36 26h6v28h-6zM47 26h7v28h-7z" fill="#fff3d6" />
        <path d="M4 54h56v7H4z" fill="#fbe3ac" />
        <circle cx="32" cy="16" r="6.500" fill="#fffaf0" />
        <path
          d="M32 12.500V16l3 2"
          fill="none"
          stroke="#24525e"
          stroke-width="2"
          stroke-linecap="round"
        />
      </svg>
    }
    @case ('popup-book') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M6 8h52v32H6z" fill="#8e2f4b" />
        <path d="M10 5h44v33H10z" fill="#bfe6ff" />
        <circle cx="43" cy="14" r="5" fill="#ffd23e" stroke="none" />
        <path d="M10 38q9-15 20-6 11-9 24 1v5z" fill="#6cc070" />
        <path d="M22 34V21l9-8 9 8v13z" fill="#ffe3a3" />
        <path d="M19 22l12-11 12 11z" fill="#e2574c" />
        <path d="M28 34v-8h6v8z" fill="#8a5232" />
        <path d="M4 38h56l3 20H1z" fill="#fff8e7" />
        <path d="M10 43h12v10H9zM26 43h12v10H26zM42 43h12l1 10H42z" fill="#c9efc4" />
      </svg>
    }
    @case ('picky-monsters') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M14 17Q8 9 11 4q9 1 12 9zM50 17q6-8 3-13-9 1-12 9z" fill="#ffe3a3" />
        <path d="M8 56V32Q8 10 32 10t24 22v24z" fill="#8b5cd6" />
        <circle cx="23" cy="25" r="7" fill="#fff" />
        <circle cx="41" cy="25" r="7" fill="#fff" />
        <circle cx="24.500" cy="27" r="3" fill="#2b2140" stroke="none" />
        <circle cx="39.500" cy="27" r="3" fill="#2b2140" stroke="none" />
        <path d="M17 37h30q0 15-15 15T17 37z" fill="#5a1734" />
        <path d="M24 49q8-7 16 0-8 6-16 0z" fill="#ff7f92" stroke="none" />
        <path d="M22 38h6v5h-6zM36 38h6v5h-6z" fill="#fffdf4" stroke="none" />
        <path d="M2 56h60v6H2z" fill="#e58b6d" />
      </svg>
    }
    @case ('runaway-planets') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M10 41A25 9 0 0 1 54 23" fill="none" stroke-width="7" />
        <circle cx="32" cy="32" r="17" fill="#f3c06a" />
        <path d="M17 24q15 6 30 0M16 38q8 4 14 4" fill="none" />
        <path d="M54 23c8 4-2 15-20 20S6 48 10 41" fill="none" stroke-width="7" />
        <path d="M54 23c8 4-2 15-20 20S6 48 10 41" fill="none" stroke="#b9a8ff" stroke-width="3" />
        <circle cx="53" cy="10" r="5" fill="#7fd0ff" />
        <path d="m10 7 2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffd95e" />
      </svg>
    }
    @case ('flying-carpets') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M8 52q4-9 13-6 5-8 14-3 9-6 14 3 9 0 8 8H10z" fill="#fff" />
        <path d="M5 30q13-11 27-3t27-3v13q-13 11-27 3T5 43z" fill="#e8623f" />
        <path d="M5 33q13-11 27-3t27-3v7q-13 11-27 3T5 40z" fill="#ffc04a" stroke="none" />
        <path d="M14 27v13M23 25v12M32 27v13M41 30v13M50 28v13" />
        <path d="M27 24V14q5-6 10 0v12z" fill="#ffe9a8" />
        <path d="M25 14q7-9 14 0z" fill="#7a5bb5" />
        <path d="M32 17q3 3 0 6-3-3 0-6z" fill="#ff8a2e" stroke="none" />
      </svg>
    }
    @case ('penguin-ferry') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M4 46q7-6 14 0t14 0 14 0 14 0v12H4z" fill="#4fa9dc" />
        <path d="M22 16c0-9 20-9 20 0 0 5 4 9 4 24H18c0-15 4-19 4-24z" fill="#35426b" />
        <path d="M25 24c0-6 14-6 14 0 2 4 3 9 3 16H22c0-7 1-12 3-16z" fill="#fff" stroke="none" />
        <circle cx="27.5" cy="16" r="2.2" class="dot" />
        <circle cx="36.5" cy="16" r="2.2" class="dot" />
        <path d="M28 20h8l-4 5z" fill="#f59a2e" />
        <path d="M20 27q12 6 24 0l1 5q-13 6-26 0z" fill="#ffc83d" />
        <path d="M7 39h50l-6 15H13z" fill="#e2574c" />
        <path d="M6 38h52v5H6z" fill="#fff" />
      </svg>
    }
    @case ('lantern-lake') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <ellipse cx="32" cy="50" rx="28" ry="11" fill="#4a78c8" />
        <ellipse cx="32" cy="49" rx="20" ry="6.5" fill="#8fd47a" />
        <path
          d="M32 4l4 6 7-2 1 7 7 2-2 7 5 5-5 5 2 7-44 0 2-7-5-5 5-5-2-7 7-2 1-7 7 2z"
          fill="#f08a24"
        />
        <circle cx="32" cy="29" r="15.5" class="gold" />
        <circle cx="32" cy="29" r="8" fill="#fff6c9" stroke="none" />
        <path d="M24 46h16l-2 5H26z" fill="#c8602a" />
      </svg>
    }
    @case ('calendar-house') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M12 24h40v36H12z" fill="#fff3dc" />
        <path d="M6 26 32 5l26 21z" fill="#c8503f" />
        <path d="M43 9h6v10l-6-5z" fill="#8a5a3c" />
        <circle cx="32" cy="17.5" r="4.2" class="gold" stroke-width="1.6" />
        <path d="M17 42v-8q0-4 4-4t4 4v8z" fill="#8fc3ea" stroke-width="2" />
        <path d="M28 42v-8q0-4 4-4t4 4v8z" class="gold" stroke-width="2" />
        <path d="M39 42v-8q0-4 4-4t4 4v8z" fill="#a9d59a" stroke-width="2" />
        <path d="M36 42V32l5 2.5V44z" fill="#d9863f" stroke-width="2" />
        <path d="M17 56v-5q0-4 4-4t4 4v5z" fill="#f3b183" stroke-width="2" />
        <path d="M39 56v-5q0-4 4-4t4 4v5z" fill="#c9b8f0" stroke-width="2" />
        <path d="M27 60v-8q0-5 5-5t5 5v8z" fill="#7a4a86" />
        <circle cx="34.5" cy="54" r="1.3" class="gold" stroke-width="1" />
      </svg>
    }
    @case ('zahlenreise-2') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 16C24 10 14 10 6 12v38c8-2 18-2 26 4z" fill="#f7f1e3" />
        <path d="M32 16c8-6 18-6 26-4v38c-8-2-18-2-26 4z" fill="#e2e8f5" />
        <path d="M32 16v38" stroke-width="3" />
        <path d="M13 22h12M13 29h9M13 36h12M39 22h12M39 29h12M39 36h7" stroke-width="2" />
        <path d="M40 43h10" class="violet-line" stroke-width="3" />
        <path d="m53 2 1.4 3.6L58 7l-3.6 1.4L53 12l-1.4-3.6L48 7l3.6-1.4z" class="gold" />
      </svg>
    }
    @case ('dragons') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 5c-11 0-20 17-20 31a20 20 0 0 0 40 0C52 22 43 5 32 5Z" fill="#8fd3b4" />
        <path d="M22 20c3-5 7-8 10-8" stroke="#e9fbf2" stroke-width="3" />
        <circle cx="40" cy="25" r="4.5" fill="#f4a0c0" />
        <circle cx="23" cy="33" r="3.5" class="gold" />
        <path d="m13 42 8-5 6 6 7-6 6 6 6-6 5 4" stroke-width="2.4" />
      </svg>
    }
    @case ('sleeping-moon') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M40 7a26 26 0 1 0 17 38A22 22 0 0 1 40 7Z" class="gold" />
        <path d="M17 34q3 3 6 0M27 40q3 3 6 0" stroke-width="2.4" />
        <path d="M22 46q3 2 5 1" />
        <path d="M43 17h7l-7 8h7M53 7h5l-5 6h5" stroke="#6c74c9" stroke-width="2.4" />
      </svg>
    }
    @case ('little-cloud') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M44 25V12" stroke-width="2" />
        <ellipse cx="44" cy="8" rx="5.5" ry="6" fill="#f2545b" />
        <path
          d="M16 50a10 10 0 0 1-1-20 13 13 0 0 1 24-6 12 12 0 0 1 13 10 8.5 8.5 0 0 1-2 16Z"
          fill="#fff"
        />
        <path d="M25 35v3M38 35v3" stroke-width="3.4" />
        <path d="M28 41q3.5 3 7 0" stroke-width="2.4" />
        <circle cx="20" cy="41" r="2.6" fill="#f9b8c6" stroke="none" />
        <circle cx="43" cy="41" r="2.6" fill="#f9b8c6" stroke="none" />
      </svg>
    }
    @case ('school') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M14 10h34a4 4 0 0 1 4 4v40H18a4 4 0 0 1-4-4z" fill="#3c64b4" />
        <path d="M14 50a4 4 0 0 1 4-4h34" stroke-width="3" />
        <path d="M18 46v8M14 14v36" />
        <path d="m33 18 3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" class="gold" />
      </svg>
    }
    @case ('numbers') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 58V30" class="stem" stroke-width="5" />
        <path d="M32 34C32 20 22 12 8 13c0 14 10 21 24 21Z" fill="#7cc47f" />
        <path d="M32 30c0-12 9-19 22-18 0 12-9 18-22 18Z" fill="#a7d99a" />
      </svg>
    }
    @case ('tens') {
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="m28 6 5 14 14 5-14 5-5 14-5-14-14-5 14-5z" class="gold" />
        <path d="m49 36 3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#f4a0c0" />
      </svg>
    }
    @default {
      <span aria-hidden="true">{{ fallback() }}</span>
    }
  }`,
  styles: `
    :host {
      display: inline-grid;
      place-items: center;
      flex: none;
      width: 1.25em;
      height: 1.25em;
      line-height: 1;
    }
    svg {
      width: 100%;
      height: 100%;
      fill: none;
      stroke: var(--ink);
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
      overflow: visible;
    }
    /* Token colours go through CSS: Safari does not resolve var() in SVG attributes. */
    .gold {
      fill: var(--star-fill);
    }
    .gold-line {
      stroke: var(--star-fill);
    }
    .violet-line {
      stroke: var(--violet);
    }
    .cream {
      fill: var(--cream);
    }
    .dot {
      fill: var(--ink);
      stroke: none;
    }
    .stem {
      stroke: var(--world-numbers);
    }
  `,
})
export class Emblem {
  /** A chapter (game) id or world id from the catalog. */
  readonly id = input.required<string>();
  /** The catalog's emoji, shown when there is no drawing for this id yet. */
  readonly fallback = input('');
}
