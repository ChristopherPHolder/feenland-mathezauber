import type { Food } from './picnic-levels';
import { layTable, planTable, type TablePlan } from './picnic-table';
import { closeView, type CloseView, FOOD_TOP, pairView } from './picnic-view';
import { vesselView, type Vessel } from './picnic-vessels';

/**
 * What the camera is close to: one food, the two blankets of a comparison, the plates and the
 * basket of a deal, or a jug or clock.
 */
export type CloseUp = Food | 'pair' | 'deal' | Vessel;
export const isFood = (closeUp: CloseUp): closeUp is Food => closeUp in FOOD_TOP;

/** The camera for a close-up. The game lays its buttons and words out with the same numbers. */
export function closeUpView(
  closeUp: CloseUp,
  friends: number,
  width: number,
  height: number,
  timed: boolean,
  /** How the plates of a deal stand. */
  table: TablePlan | null = null,
): CloseView {
  switch (closeUp) {
    case 'pair':
      return pairView(width, height, timed);
    case 'deal':
      return layTable(friends, table ?? planTable(friends, width, height), width, height, timed)
        .view;
    case 'litre':
    case 'hour':
      return vesselView(closeUp, width, height, timed);
    default:
      return closeView(closeUp, friends, width, height, timed);
  }
}
