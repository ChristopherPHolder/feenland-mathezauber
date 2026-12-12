import type { AvatarSpec } from '@feenland/ui';
import { mixColour } from '@feenland/ui';
import { Group, type Mesh } from 'three';
import type { Kit } from '../../toy-kit';
import { buildFace, type Face } from './face';
import { buildHair } from './hair';
import { buildOutfit, type Limbs } from './outfit';
import { HEAD } from './shapes';
import { buildGlasses, buildHat, HAT_COVER } from './wear';
import { buildWings } from './wings';

/** Where the head turns, and how far above that its centre is. */
export const NECK_Y = 0.985;
export const HEAD_LIFT = 0.175;

/**
 * The avatar as a person (issue #514): the child the player made, about 1.45 tall with their
 * feet at the origin, facing +z. A fairy has wings on her back; a rider is dressed to ride and
 * gets their dragon from the caller.
 */
export interface Person extends Limbs {
  readonly body: Group;
  /** Turns at the neck. */
  readonly head: Group;
  readonly face: Face;
  /** Empty for a rider. */
  readonly wings: readonly Mesh[];
  /**
   * Blinks, glances and smiles at scene time `t`: `joy` (0 to 1) opens the smile into a laugh,
   * `look` turns the eyes (−1 to 1 each way). Under `calm` the eyes stay open and still.
   */
  live(t: number, calm: boolean, joy?: number, look?: { x: number; y: number }): void;
}

export function buildPerson(kit: Kit, spec: AvatarSpec): Person {
  const body = new Group();
  const limbs = buildOutfit(kit, spec, body);

  const head = new Group();
  head.position.set(0, NECK_Y, 0);
  body.add(head);
  const skull = new Group();
  skull.position.set(0, HEAD_LIFT, 0.005);
  head.add(skull);
  const face = buildFace(kit, spec, skull);
  const cover = HAT_COVER[spec.hat] ?? null;
  const fit = buildHair(kit, spec, skull, cover);
  const hat = buildHat(kit, spec, cover ? { top: HEAD.ry, grow: 0 } : fit);
  if (hat) skull.add(hat);
  const frame = spec.glasses === 'star' ? '#ff6fae' : mixColour(spec.topColour, '#1a1424', 0.55);
  const glasses = buildGlasses(kit, spec.glasses, frame);
  if (glasses) skull.add(glasses);

  const wings =
    spec.kind === 'fairy' ? buildWings(kit, spec.wings, spec.wingColour, body, 0.86) : [];

  for (const mesh of collect(body)) {
    mesh.castShadow = !(mesh.material as { transparent?: boolean }).transparent;
  }

  // Blinks come every few seconds, now and then twice.
  let nextBlink = 1.2;
  let blinkAt = -1;
  let doubled = false;
  return {
    ...limbs,
    body,
    head,
    face,
    wings,
    live(t, calm, joy = 0, look = { x: 0, y: 0 }) {
      if (!calm && t > nextBlink) {
        blinkAt = t;
        doubled = !doubled && Math.sin(t * 13.7) > 0.5;
        nextBlink = t + (doubled ? 0.28 : 2.2 + Math.abs(Math.sin(t * 7.1)) * 2.6);
      }
      const since = t - blinkAt;
      const blink = calm || since < 0 || since > 0.16 ? 0 : Math.sin((since / 0.16) * Math.PI);
      // A happy squint while laughing.
      const shut = Math.max(blink, joy * 0.35);
      for (const eye of face.eyes) {
        eye.lid.rotation.x = eye.open + (eye.shut - eye.open) * shut;
        eye.gaze.rotation.y = calm ? 0 : look.x * 0.35;
        eye.gaze.rotation.x = calm ? 0 : -look.y * 0.25;
      }
      // A big open grin, wider still when laughing.
      face.smile.visible = false;
      face.laugh.visible = true;
      face.laugh.scale.set(1 + joy * 0.1, 1 + joy * 0.3, 1);
      for (const [index, brow] of face.brows.entries())
        brow.position.y = joy * 0.008 + (index ? 0 : 0);
    },
  };
}

function collect(root: Group): Mesh[] {
  const meshes: Mesh[] = [];
  root.traverse((object) => {
    if ((object as Mesh).isMesh) meshes.push(object as Mesh);
  });
  return meshes;
}
