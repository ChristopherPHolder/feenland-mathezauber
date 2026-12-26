import { Group, type Mesh } from 'three';
import { approach } from '../../shared/three/motion';
import { Snores } from '../../shared/three/snores';
import type { Kit } from '../../shared/three/toy-kit';
import { dozeOf, snoreAt, TURNS } from './theatre-doze';
import { type Guest, HEAD_AT, makeGuest, nightcap } from './theatre-guests';
import type { PuppetKind } from './theatre-plays';

const KINDS: readonly PuppetKind[] = ['bear', 'rabbit', 'hedgehog', 'mouse', 'fox', 'frog', 'owl'];
const CAPS = ['#4f9fd8', '#f0b93a', '#6fbf73', '#e8637f'] as const;
const SCALE = 0.92;
const PAWS_DOWN = -0.75;

/** What the audience is up to. */
export interface Mood {
  /** The share of its patience that is used up, 0 without a timer. */
  readonly gone: number;
  /** It waits against the clock: wide awake it sits up straight. */
  readonly timed: boolean;
  readonly joy: boolean;
  /** Seconds since something went wrong on the stage. */
  readonly sigh: number;
  readonly calm: boolean;
}

/**
 * The row before the stage, seen from behind. While it waits for an answer, one after the other
 * puts a nightcap on, nods off and snores; at the end the whole row breathes in and out together.
 */
export class Audience extends Group {
  private readonly guests: readonly (Guest & { readonly cap: Mesh })[];
  private readonly snores = new Snores(KINDS.length, { color: '#fff3d6' });
  private floor = -1.5;
  private tight = false;
  /** How straight they sit. */
  private straight = 0;

  constructor(kit: Kit) {
    super();
    this.guests = KINDS.map((kind, index) => {
      const guest = makeGuest(kit, kind);
      const cap = nightcap(kit, CAPS[index % CAPS.length]!, index % 2 ? 1 : -1);
      // Over the spikes.
      if (kind === 'hedgehog') cap.position.y += 0.17;
      guest.head.add(cap);
      guest.root.scale.setScalar(SCALE);
      this.add(guest.root);
      return { ...guest, cap };
    });
    this.add(this.snores);
  }

  /** `tight`: there is no room under the stage, the heads are right before it. */
  place(gap: number, floor: number, z: number, tight: boolean) {
    this.floor = floor;
    this.tight = tight;
    this.guests.forEach(({ root }, index) => root.position.set((index - 3) * gap, floor, z));
  }

  play(dt: number, t: number, { gone, timed, joy, sigh, calm }: Mood) {
    const { tight, floor } = this;
    const goal = timed ? (tight ? 0.16 : 0.28) : 0;
    this.straight = calm ? goal : approach(this.straight, goal, 4, dt);
    const sag = !calm && sigh >= 0 && sigh < 0.9 ? Math.sin((sigh / 0.9) * Math.PI) : 0;
    // All asleep: they breathe as one, deep in and long out.
    const together = calm ? 0 : Math.max(0, (gone - 0.94) / 0.06);
    const chorus = snoreAt(t);
    this.guests.forEach(({ root, head, paws, cap }, index) => {
      const { cap: on, sunk, nods } = dozeOf(gone, TURNS[index]!, KINDS.length);
      const side = index % 2 ? 1 : -1;
      const beat = t * 9 + index * 1.7;
      const lift = joy && !calm ? Math.abs(Math.sin(beat * 0.5)) * 0.16 : 0;
      const own = calm ? 0 : Math.sin(t * 1.7 + index * 2.3) * 0.5;
      const breath = sunk * (own * (1 - together) + chorus * 1.7 * together);
      const row = floor + (index % 2 ? 0.1 : 0);
      root.position.y = row + lift - sag * 0.06 + this.straight * (1 - sunk) + breath * 0.045;
      root.rotation.z = calm
        ? 0
        : (Math.sin(t * 0.8 + index * 2.1) * 0.025 + Math.sin(sigh * 9) * 0.05 * sag) * (1 - sunk);
      // The head tips to the neighbour's shoulder. On its way it nods and starts up again.
      const nod = calm ? 0 : Math.max(0, Math.sin(t * 2.4 + index)) * nods;
      const tip = Math.min(1, sunk + nod * 0.3);
      head.rotation.set(-tip * 0.3, 0, -side * tip * 0.42);
      head.position.y = HEAD_AT - tip * (tight ? 0.04 : 0.16);
      cap.visible = on > 0.01;
      cap.scale.setScalar(Math.max(0.001, on));
      paws.forEach((paw, at) => {
        const y = joy && !calm ? 0.42 : PAWS_DOWN;
        paw.position.y = calm ? y : approach(paw.position.y, y, 10, dt);
        const claps = joy && !calm ? 0.3 + 0.16 * Math.sin(beat * 1.6) : 0;
        paw.position.x = (at ? 1 : -1) * (0.62 - claps);
      });
      const loud = (tight ? 0.32 : 0.52) * (1 + together * (0.25 + chorus * 0.2));
      this.snores.at(
        index,
        root.position.x + side * 0.12,
        root.position.y + (tight ? 0.42 : 0.4),
        root.position.z + 0.3,
        sunk > 0.6 ? loud * Math.min(1, (sunk - 0.6) / 0.3) : 0,
      );
    });
    this.snores.update(t, calm);
  }

  override dispose() {
    super.dispose();
    this.snores.dispose();
  }
}
