import { Mesh } from 'three';
import { describe, expect, it } from 'vite-plus/test';
import { Kit } from '../../shared/three/toy-kit';
import { buildOlli } from './market-models';

function geometries(root: Mesh['parent']) {
  const found = new Set<unknown>();
  root?.traverse((object) => {
    if (object instanceof Mesh) found.add(object.geometry);
  });
  return found;
}

describe('The market keeper', () => {
  it('is Olli the otter, or Olli the badger with the same rig', () => {
    const kit = new Kit();
    const otter = buildOlli(kit);
    const badger = buildOlli(kit, 'badger');
    expect(otter.kind).toBe('otter');
    expect(badger.kind).toBe('badger');
    expect(badger.arms).toHaveLength(2);
    // Its own shapes, not the otter's in another colour.
    const shared = [...geometries(badger.head)].filter((shape) =>
      geometries(otter.head).has(shape),
    );
    expect(shared).toHaveLength(0);
    kit.dispose();
  });
});
