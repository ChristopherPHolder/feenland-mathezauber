import { Box3, Mesh } from 'three';
import { BakeryShop, SHOP_WIDTH } from './bakery-shop';

describe("the rest of Bruno's shop", () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });
  afterEach(() => vi.restoreAllMocks());

  it('has a shelf and a row of baskets of the width the world places them by', () => {
    const shop = new BakeryShop();
    const wide = (mesh: Mesh) => {
      const { min, max } = new Box3().setFromObject(mesh);
      return max.x - min.x;
    };
    expect(wide(shop.shelf)).toBeCloseTo(SHOP_WIDTH, 1);
    expect(wide(shop.baskets)).toBeLessThan(SHOP_WIDTH);
    expect(new Box3().setFromObject(shop.baskets).min.y).toBeGreaterThan(-0.1);
    shop.dispose();
  });

  it('is three things to draw', () => {
    const shop = new BakeryShop();
    const triangles = [shop.shelf, shop.baskets].reduce(
      (sum, { geometry }) => sum + (geometry.index ?? geometry.getAttribute('position')).count / 3,
      0,
    );
    expect(triangles).toBeLessThan(16_000);
    shop.dispose();
  });
});
