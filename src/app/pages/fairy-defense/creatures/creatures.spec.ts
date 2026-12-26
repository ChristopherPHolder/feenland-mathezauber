import { Box3, Object3D, Vector3 } from 'three';
import { Kit } from '../../../shared/three/toy-kit';
import { createWave, TOTAL_WAVES } from '../waves';
import { buildCreature, COATS, type Mood, RESTING } from '.';
import { Attacker } from './attacker';

const KINDS = ['monster-red', 'monster-blue', 'monster-green', 'monster-purple', 'boss'];
const MOODS: readonly Partial<Mood>[] = [
  {},
  { calm: false, walk: 1, stride: 2 },
  { calm: false, eager: 1 },
  { calm: false, tease: 1 },
  { calm: false, hit: 1, tumble: 1 },
  { calm: false, dance: 1 },
];

describe('the castle creatures', () => {
  it.each(KINDS)('models %s about one metre tall, its feet on the ground', (kind) => {
    const creature = buildCreature(new Kit(), kind);
    for (let n = 0; n < 20; n++) creature.act({ ...RESTING, dt: 0.05 });
    creature.root.updateMatrixWorld(true);
    const box = new Box3().setFromObject(creature.root);
    expect(box.max.y).toBeGreaterThan(0.8);
    expect(box.max.y).toBeLessThan(1.6);
    expect(box.min.y).toBeGreaterThan(-0.12);
  });

  it.each(KINDS)('keeps %s whole in every mood', (kind) => {
    const creature = buildCreature(new Kit(), kind);
    for (const mood of MOODS)
      for (let n = 0; n < 30; n++) {
        creature.act({ ...RESTING, ...mood, t: n * 0.05, dt: 0.05 });
        creature.root.updateMatrixWorld(true);
        creature.root.traverse((part) => {
          expect(part.matrixWorld.elements.every(Number.isFinite)).toBe(true);
        });
        const size = new Box3().setFromObject(creature.root).getSize(new Vector3());
        expect(Math.max(size.x, size.y, size.z)).toBeLessThan(3);
      }
  });

  it('has a coat for every creature the waves send', () => {
    for (let wave = 1; wave <= TOTAL_WAVES; wave++)
      for (const { appearance } of createWave(wave).encounters)
        expect(COATS).toHaveProperty(appearance);
  });

  it('gives the plaster to whichever creature stands in the place', () => {
    const plaster = new Object3D();
    const place = new Attacker(new Kit(), 'monster-red', 1.75, plaster);
    const seen = () => place.root.children.filter((child) => child.visible).length;
    expect(seen()).toBe(1);
    place.wear('monster-blue');
    expect(seen()).toBe(1);
    let top: Object3D | null = plaster;
    while (top && top.parent !== place.root) top = top.parent;
    expect(top?.visible).toBe(true);
  });
});
