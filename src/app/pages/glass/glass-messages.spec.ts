import { describe, expect, it } from 'vite-plus/test';
import { glassText } from './glass-messages';

describe('The customer’s thank-you note', () => {
  it('is signed in the nominative in German, though orders are made for them', () => {
    const name = (key: 'signed_frog' | 'signed_dragon' | 'customer_frog') => glassText('de', key);
    expect(name('signed_frog')).toBe('der Froschkönig');
    expect(name('signed_dragon')).toBe('der Drache');
    expect(name('customer_frog')).toBe('den Froschkönig');
  });
});
