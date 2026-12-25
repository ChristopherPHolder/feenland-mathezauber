import { Box3 } from 'three';
import { Kit } from '../../shared/three/toy-kit';
import { buildShelves, SHELF_FROM } from './glass-shelves';

describe('the shelves of the workshop', () => {
  it('stand right of the window, on the floor and against the wall', () => {
    const kit = new Kit();
    const { min, max } = new Box3().setFromObject(buildShelves(kit));
    expect(min.x).toBeGreaterThanOrEqual(SHELF_FROM);
    expect(min.y).toBeGreaterThanOrEqual(0);
    expect(min.z).toBeGreaterThanOrEqual(0);
    expect(max.y).toBeGreaterThan(5);
    kit.dispose();
  });
});
