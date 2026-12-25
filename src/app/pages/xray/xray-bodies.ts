import { child } from './xray-child';
import { cat, dog, elephant, giraffe, rabbit } from './xray-four';
import type { Body, PatientId } from './xray-parts';
import { bat, fish, frog, parrot, penguin, snake, turtle } from './xray-wild';

const DRAW: Readonly<Record<PatientId, () => Body>> = {
  dog,
  cat,
  child,
  rabbit,
  fish,
  elephant,
  snake,
  frog,
  bat,
  giraffe,
  turtle,
  parrot,
  penguin,
};
const drawn = new Map<PatientId, Body>();

/** Everything there is to see of a patient. Drawn once, when somebody first needs it. */
export function bodyOf(id: PatientId): Body {
  const known = drawn.get(id);
  if (known) return known;
  const body = DRAW[id]();
  drawn.set(id, body);
  return body;
}
