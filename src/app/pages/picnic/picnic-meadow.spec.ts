import { Box3 } from 'three';
import { PicnicMeadow } from './picnic-meadow';

describe('the clearing round the picnic', () => {
  it('goes on far to the right, where a wide screen looks behind the work', () => {
    const meadow = new PicnicMeadow();
    const [wood] = meadow.root.children.filter(({ castShadow }) => castShadow);
    const { min, max } = new Box3().setFromObject(wood!);
    expect(max.x).toBeGreaterThan(35);
    expect(min.x).toBeLessThan(-12);
    // Nothing of it stands where the blanket lies.
    expect(max.z).toBeLessThan(0);
    meadow.dispose();
  });
});
