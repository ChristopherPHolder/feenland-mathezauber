import type { DragonElement } from '../../core/dragons/dragons';

/** The colours each element's attack flies in. */
export const ATTACK_COLORS: Readonly<Record<DragonElement, readonly string[]>> = {
  fire: ['#ff7a2f', '#ffd43f', '#ff5a1f'],
  water: ['#3da5df', '#cdf1ff', '#86d3f6'],
  leaf: ['#5bb860', '#a3da72', '#2f7d3a'],
  star: ['#ffd43f', '#fff3b0', '#c8adf6'],
  cloud: ['#fffefc', '#d6e6f8', '#a9c6e8'],
  rainbow: ['#ff6f91', '#ffb347', '#ffe066', '#7ddf9b', '#7cc7ff', '#b79bff'],
};
