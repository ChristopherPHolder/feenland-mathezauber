import { type AvatarPalette, avatarPalette, type AvatarSpec, mixColour } from '@feenland/ui';
import { Group, Mesh, Object3D, Vector3 } from 'three';
import type { Kit } from '../toy-kit';

export const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** The player's two colours worked out into every shade a creature is painted with. */
export interface Look extends AvatarPalette {
  /** Part of every baked key, so two looks never share a baked part. */
  readonly key: string;
}

export function lookOf(spec: AvatarSpec): Look {
  return { ...avatarPalette(spec.body, spec.accent), key: `${spec.body}|${spec.accent}` };
}

export { mixColour };

/** Shared eye colours: every creature has the same friendly storybook eyes. */
export const EYE = '#16264f';
export const GOLD = '#f2c14e';

/**
 * What a creature builder makes. Every creature has the same rig, so a world animates a fairy,
 * a unicorn, a dragon and an otter alike (see `HeroModel` in hero.ts).
 */
export interface CreatureParts {
  readonly body: Group;
  readonly head: Group;
  /** Shoulder pivots, −x then +x; each arm hangs straight down from it. */
  readonly arms: readonly Group[];
  /** Hip pivots, −x then +x; each leg hangs straight down to the ground. */
  readonly legs: readonly Group[];
  /** Wing blades: index < half are on the −x side. They swing round y from the shoulders. */
  readonly wings: readonly Mesh[];
  /** The tail's pivot, or null (the fairy has none). */
  readonly tail: Group | null;
  /** Where on the head a hat sits (head space), how big, and how far it tips back. */
  readonly hat: { readonly at: Vector3; readonly scale: number; readonly tip: number };
  /** Where a flower or bow is clipped on, beside the hat seat (head space). */
  readonly clip: Vector3;
  /** Fairies and dragons fly; a unicorn or an otter rides a little cloud. */
  readonly flies: boolean;
}

/** Two eyes with a highlight and rosy cheeks, at `±x`, height `y` and depth `z` (head space). */
export function eyes(kit: Kit, g: Object3D, x: number, y: number, z: number, size = 1) {
  const white = kit.mat('white');
  const dark = kit.mat(EYE, { roughness: 0.2 });
  for (const side of [-1, 1]) {
    g.add(
      kit.blob(dark, 0.03 * size, 0.036 * size, 0.016 * size, side * x, y, z),
      kit.blob(
        white,
        0.009 * size,
        0.009 * size,
        0.006,
        side * x + 0.01 * size,
        y + 0.013 * size,
        z + 0.014 * size,
      ),
      kit.blob(
        kit.mat('#ff9fb2'),
        0.03 * size,
        0.016 * size,
        0.01,
        side * (x + 0.035),
        y - 0.05 * size,
        z - 0.02,
      ),
    );
  }
}

/** A pivot group at a point, holding `mesh`. */
export function pivot(x: number, y: number, z: number, ...children: Object3D[]): Group {
  const group = new Group();
  group.position.set(x, y, z);
  if (children.length) group.add(...children);
  return group;
}
