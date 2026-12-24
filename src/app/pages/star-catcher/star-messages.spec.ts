import { describe, expect, it } from 'vite-plus/test';
import { pictureName } from './star-messages';

describe('Picture names in the night sky', () => {
  it('drops the article the sentences need, and nothing else', () => {
    expect(pictureName('en', 'butterfly')).toBe('butterfly');
    expect(pictureName('de', 'butterfly')).toBe('Schmetterling');
    expect(pictureName('de', 'dragon')).toBe('Drache');
    expect(pictureName('es', 'moon')).toBe('luna');
    expect(pictureName('es', 'unicorn')).toBe('unicornio');
    expect(pictureName('fr', 'crown')).toBe('couronne');
    expect(pictureName('fr', 'unicorn')).toBe('licorne');
  });
});
