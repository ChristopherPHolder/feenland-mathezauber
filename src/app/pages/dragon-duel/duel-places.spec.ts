import { describe, expect, it } from 'vite-plus/test';
import { TestBed } from '@angular/core/testing';
import { InstancedMesh } from 'three';
import { SPRITES } from './duel';
import { DuelBackdrop } from './duel-backdrop';
import { DuelCrowd } from './duel-crowd';
import { DUEL_PLACES } from './duel-places';
import { DuelScenery } from './duel-scenery';

const ids = SPRITES.map((sprite) => sprite.id);

/** Where every part of a place stands, as text. */
function pose(scenery: DuelScenery) {
  const at: number[] = [];
  scenery.root.updateMatrixWorld(true);
  scenery.root.traverse((part) => {
    at.push(...part.matrixWorld.elements);
    if (part instanceof InstancedMesh) at.push(...part.instanceMatrix.array);
  });
  return at.map((value) => value.toFixed(4)).join();
}

describe('the places of the Dragon Duels', () => {
  it('gives every sprite its own sky and ground', () => {
    const looks = ids.map((id) => `${DUEL_PLACES[id].sky.join()} ${DUEL_PLACES[id].ground}`);
    expect(new Set(looks).size).toBe(SPRITES.length);
  });

  it.each(ids)('builds the home of %s with something that moves, and holds it when calm', (id) => {
    const scenery = new DuelScenery(id);
    scenery.update(0, false);
    const first = pose(scenery);
    expect(first).not.toContain('NaN');
    scenery.update(1.3, false);
    expect(pose(scenery)).not.toBe(first);
    scenery.update(2.9, true);
    expect(pose(scenery)).toBe(first);
    scenery.dispose();
  });

  it('draws a different flat picture for every sprite', () => {
    const pictures = ids.map((id) => {
      const fixture = TestBed.createComponent(DuelBackdrop);
      fixture.componentRef.setInput('sprite', id);
      fixture.detectChanges();
      return (fixture.nativeElement as HTMLElement).innerHTML;
    });
    expect(new Set(pictures).size).toBe(SPRITES.length);
  });
});

describe('the small creatures that watch', () => {
  const heights = (crowd: DuelCrowd) => crowd.root.children.map((seat) => seat.position.y);
  const sizes = (crowd: DuelCrowd) => crowd.root.children.map((seat) => seat.scale.y);

  it('jump at a hit and stay down when calm', () => {
    const crowd = new DuelCrowd('puddle');
    crowd.cheer(1);
    crowd.update(1.25, 0.1, false, false, false);
    expect(Math.max(...heights(crowd))).toBeGreaterThan(0.05);
    crowd.update(1.25, 0.1, false, false, true);
    expect(Math.max(...heights(crowd))).toBe(0);
    crowd.dispose();
  });

  it('duck while the bolt is nearly ready', () => {
    const crowd = new DuelCrowd('frost');
    crowd.update(1, 0.1, false, false, true);
    const before = sizes(crowd);
    for (let frame = 0; frame < 10; frame++) crowd.update(1, 0.1, true, false, true);
    sizes(crowd).forEach((size, index) => expect(size).toBeLessThan(before[index] * 0.7));
    crowd.dispose();
  });
});
