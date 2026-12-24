import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { Box3, BufferGeometry, Mesh, Object3D, Vector3 } from 'three';
import { DragonModel } from './dragon-model';
import { dragonById, DRAGONS, GRAND } from '../../../core/dragons/dragons';
import { TREASURES } from '../../../core/dragons/treasures';

const meshes = (model: DragonModel) => {
  let count = 0;
  model.root.traverse((object) => {
    if (object instanceof Mesh) count++;
  });
  return count;
};

/** How much shape a form has: merging meshes keeps every triangle. */
const triangles = (model: DragonModel) => {
  let count = 0;
  model.root.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const geometry = object.geometry as BufferGeometry;
    count += (geometry.index?.count ?? geometry.attributes['position']!.count) / 3;
  });
  return count;
};

const size = (model: DragonModel) => new Box3().setFromObject(model.root).getSize(new Vector3());

/** Plays the model from `from` to `to` seconds at 60 frames a second. */
const play = (model: DragonModel, from: number, to: number, calm = false) => {
  for (let t = from; t <= to + 1e-9; t += 1 / 60) model.update(t, false, calm);
};

const named = (model: DragonModel, test: (object: Object3D) => boolean) => {
  const found: Object3D[] = [];
  model.root.traverse((object) => {
    if (test(object)) found.push(object);
  });
  return found;
};

describe('dragon treasures', () => {
  afterEach(() => vi.restoreAllMocks());

  it('fits every treasure on every form without lifting the dragon off the ground', () => {
    // Every dragon starts its wing beat somewhere else; here they beat together.
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const dragon = dragonById('ember')!;
    const measure = (stage: number, outfit = {}) => {
      const model = new DragonModel(dragon, stage, outfit);
      model.update(0.3, false, true);
      // Exact boxes: the quick ones grow with how a merged mesh happens to be turned.
      const box = new Box3().setFromObject(model.root, true);
      return { triangles: triangles(model), bottom: box.min.y, top: box.max.y };
    };
    for (let stage = 0; stage <= GRAND; stage++) {
      const plain = measure(stage);
      for (const treasure of TREASURES) {
        const dressed = measure(stage, { [treasure.slot]: treasure.id });
        const name = `${treasure.id} on form ${stage}`;
        expect(dressed.triangles, name).toBeGreaterThan(plain.triangles);
        expect(dressed.bottom, name).toBeGreaterThan(plain.bottom - 0.05);
        if (treasure.slot === 'head') expect(dressed.top, name).toBeGreaterThan(plain.top - 0.05);
      }
    }
  });

  it('lets the tail keep its flame, fin or leaf under a hat', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const hat = TREASURES.find(({ slot }) => slot === 'head')!;
    for (const id of ['ember', 'splash', 'fern', 'puff', 'prism'])
      for (let stage = 0; stage <= GRAND; stage++) {
        const back = (head?: typeof hat.id) => {
          const model = new DragonModel(dragonById(id)!, stage, head ? { head } : {});
          model.update(0.3, false, true);
          return new Box3().setFromObject(model.root, true).min.z;
        };
        // A flame flickers by a hair at another moment; a missing one is ten times that.
        expect(back(hat.id), `${id}, form ${stage}`).toBeLessThan(back() + 0.03);
      }
  });

  it('merges what a dragon wears into its body, so a hat costs few draw calls', () => {
    const dragon = dragonById('fern')!;
    const dressed = new DragonModel(dragon, 0, { head: 'pirate', neck: 'garland' });
    expect(meshes(dressed) - meshes(new DragonModel(dragon, 0))).toBeLessThan(14);
  });
});

describe('dragon forms', () => {
  it('builds and animates every form of every dragon', () => {
    for (const dragon of DRAGONS)
      for (let stage = 0; stage <= GRAND; stage++) {
        const model = new DragonModel(dragon, stage);
        model.cheer(0);
        model.update(0.3, true, false);
        model.update(2, true, true);
        expect(triangles(model)).toBeGreaterThan(2000);
      }
  });

  it('gives each form its own body, not just a bigger one', () => {
    for (const dragon of DRAGONS) {
      const [baby, young, grand] = [0, 1, 2].map((stage) => new DragonModel(dragon, stage));
      expect(new Set([triangles(baby), triangles(young), triangles(grand)]).size).toBe(3);
      // The young form stands taller on its own legs; the final form stands taller still.
      expect(size(young).y).toBeGreaterThan(size(baby).y);
      expect(size(grand).y).toBeGreaterThan(size(young).y);
    }
  });

  it('draws each form in a few dozen meshes instead of a hundred', () => {
    for (const dragon of DRAGONS)
      for (let stage = 0; stage <= GRAND; stage++)
        expect(meshes(new DragonModel(dragon, stage))).toBeLessThan(60);
  });
});

describe('dragon motion', () => {
  const ember = dragonById('ember')!;

  it('keeps swinging its tail after a hop has landed: follow-through', () => {
    const model = new DragonModel(ember, 0);
    play(model, 0, 1);
    model.cheer(1);
    // The hop lands 0.7 s after the cheer; the tail tip is still moving after that.
    play(model, 1, 1.8, true);
    const tip = named(model, (o) => o.type === 'Group').length;
    expect(tip).toBeGreaterThan(0);
    const tail = (model as unknown as { rig: { tail: Object3D[] } }).rig.tail;
    const last = tail[tail.length - 1]!;
    const before = last.rotation.x;
    play(model, 1.8 + 1 / 60, 1.95, true);
    expect(Math.abs(last.rotation.x - before)).toBeGreaterThan(0.002);
  });

  it('crouches before it hops and squashes when it lands', () => {
    const model = new DragonModel(ember, 0);
    const body = (model as unknown as { rig: { body: Object3D } }).rig.body;
    play(model, 0, 1, true);
    model.cheer(1);
    play(model, 1, 1.1, true);
    expect(body.scale.y).toBeLessThan(0.95);
    expect(body.position.y).toBe(0);
    play(model, 1.1 + 1 / 60, 1.42, true);
    expect(body.position.y).toBeGreaterThan(0.2);
    play(model, 1.42 + 1 / 60, 1.74, true);
    expect(body.scale.y).toBeLessThan(0.97);
  });

  it('shuts its eyes in a stretch and while asleep', () => {
    const model = new DragonModel(ember, 0);
    const eyes = (model as unknown as { rig: { eyes: Object3D[] } }).rig.eyes;
    play(model, 0, 1, true);
    expect(eyes[0]!.scale.y).toBeCloseTo(eyes[0]!.scale.x);
    model.stretch(1);
    play(model, 1, 1.5, true);
    expect(eyes[0]!.scale.y).toBeLessThan(eyes[0]!.scale.x * 0.3);
    play(model, 1.5 + 1 / 60, 2.5, true);
    expect(eyes[0]!.scale.y).toBeCloseTo(eyes[0]!.scale.x);
    model.sleeping = true;
    play(model, 2.5, 2.6);
    expect(eyes[0]!.scale.y).toBeLessThan(eyes[0]!.scale.x * 0.3);
  });

  it('curls up: the head tucks down, the tail wraps round and the body settles', () => {
    for (const stage of [0, 1, GRAND]) {
      const awake = new DragonModel(ember, stage);
      const curled = new DragonModel(ember, stage);
      curled.sleeping = awake.sleeping = true;
      curled.curl = 1;
      play(awake, 0, 1, true);
      play(curled, 0, 1, true);
      const rig = (model: DragonModel) =>
        (model as unknown as { rig: { head: Object3D; tail: Object3D[]; body: Object3D } }).rig;
      const wrap = (model: DragonModel) =>
        rig(model).tail.reduce((sum, segment) => sum + segment.rotation.y, 0);
      expect(rig(curled).head.rotation.x).toBeGreaterThan(rig(awake).head.rotation.x + 0.3);
      expect(wrap(curled) - wrap(awake)).toBeGreaterThan(2.5);
      expect(rig(curled).body.scale.y).toBeLessThan(rig(awake).body.scale.y);
    }
  });

  it('turns its head where it is told to look, and back to the child after', () => {
    const model = new DragonModel(dragonById('fern')!, 1);
    const head = (model as unknown as { rig: { head: Object3D } }).rig.head;
    play(model, 0, 1, true);
    const rest = head.rotation.y;
    model.look(0.5, 0, 1, 1);
    play(model, 1, 1.9, true);
    expect(head.rotation.y - rest).toBeGreaterThan(0.35);
    play(model, 1.9 + 1 / 60, 4, true);
    expect(Math.abs(head.rotation.y - rest)).toBeLessThan(0.05);
  });

  it('holds still under calm motion when nothing happens', () => {
    const model = new DragonModel(dragonById('puff')!, 2);
    const head = (model as unknown as { rig: { head: Object3D } }).rig.head;
    play(model, 0, 2, true);
    const y = head.rotation.y;
    const x = head.rotation.x;
    play(model, 2 + 1 / 60, 4, true);
    expect(head.rotation.y).toBeCloseTo(y, 3);
    expect(head.rotation.x).toBeCloseTo(x, 3);
  });
});
