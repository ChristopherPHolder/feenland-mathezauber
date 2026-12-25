import { describe, expect, it } from 'vite-plus/test';
import { canonicalUrl, publicOrigin } from './site';

describe('canonicalUrl', () => {
  it('points every page at scoluna.com without query or fragment', () => {
    expect(canonicalUrl('/')).toBe('https://scoluna.com/');
    expect(canonicalUrl('/games?test')).toBe('https://scoluna.com/games');
    expect(canonicalUrl('/start/device#token=abc')).toBe('https://scoluna.com/start/device');
    expect(canonicalUrl('')).toBe('https://scoluna.com/');
  });

  it('counts the start screen, where every new visitor lands, as Home', () => {
    expect(canonicalUrl('/start?next=%2Fgames')).toBe('https://scoluna.com/');
  });
});

describe('publicOrigin', () => {
  it('hands out scoluna.com instead of the retiring address', () => {
    expect(publicOrigin('https://fun-math.chris-holder.workers.dev')).toBe('https://scoluna.com');
  });

  it('keeps scoluna.com, local servers and previews as they are', () => {
    expect(publicOrigin('https://scoluna.com')).toBe('https://scoluna.com');
    expect(publicOrigin('http://localhost:4200')).toBe('http://localhost:4200');
    expect(publicOrigin('https://abc123-fun-math.chris-holder.workers.dev')).toBe(
      'https://abc123-fun-math.chris-holder.workers.dev',
    );
  });
});
