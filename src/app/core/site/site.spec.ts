import { describe, expect, it } from 'vite-plus/test';
import { canonicalUrl } from './site';

describe('canonicalUrl', () => {
  it('points every page at scoluna.com without query or fragment', () => {
    expect(canonicalUrl('/')).toBe('https://scoluna.com/');
    expect(canonicalUrl('/games?test')).toBe('https://scoluna.com/games');
    expect(canonicalUrl('/start/device#token=abc')).toBe('https://scoluna.com/start/device');
    expect(canonicalUrl('')).toBe('https://scoluna.com/');
  });
});
