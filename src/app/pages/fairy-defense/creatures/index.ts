import type { Kit } from '../../../shared/three/toy-kit';
import type { Creature } from './creature';
import { Flutter } from './flutter';
import { Jelly } from './jelly';
import { King } from './king';
import { Rumbler } from './rumbler';
import { Snapper } from './snapper';

export { Butterfly } from './butterfly';
export type { Creature, Mood } from './creature';
export { RESTING } from './creature';

/** The coat of each kind, which its butterfly keeps. */
export const COATS: Record<string, string> = {
  'monster-red': '#ff7358',
  'monster-blue': '#37b6ff',
  'monster-green': '#6fcf52',
  'monster-purple': '#b487f5',
  boss: '#8259dc',
};

/** The creature that goes by `appearance` in the waves. */
export function buildCreature(kit: Kit, appearance: string): Creature {
  switch (appearance) {
    case 'monster-blue':
      return new Jelly(kit);
    case 'monster-green':
      return new Snapper(kit);
    case 'monster-purple':
      return new Flutter(kit);
    case 'boss':
      return new King(kit);
    default:
      return new Rumbler(kit);
  }
}
