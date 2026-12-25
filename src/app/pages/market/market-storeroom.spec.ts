import { Box3, Texture, Vector3 } from 'three';
import { Kit } from '../../shared/three/toy-kit';
import { buildStoreroom } from './market-storeroom';

describe("the rest of Olli's shop", () => {
  /** The counter with the customer beside it: what the camera frames ends here. */
  const FRAMED = 3.4;

  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });
  afterEach(() => vi.restoreAllMocks());

  it('stands beside the counter, never in front of it', () => {
    const kit = new Kit();
    const [, , stock, ...goods] = buildStoreroom(kit, new Texture()).children;
    for (const thing of [stock, ...goods]) {
      thing.updateMatrixWorld(true);
      const { min, max } = new Box3().setFromObject(thing);
      expect(max.x).toBeGreaterThan(FRAMED);
      expect(min.y).toBeGreaterThan(-1.2);
      expect(new Vector3().subVectors(max, min).length()).toBeGreaterThan(0.1);
    }
    expect(goods).toHaveLength(6);
    kit.dispose();
  });
});
