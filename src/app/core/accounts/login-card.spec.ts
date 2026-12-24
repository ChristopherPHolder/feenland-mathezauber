import { describe, expect, it } from 'vite-plus/test';
import { loginCardUrl, normaliseUsername, parseLoginCard } from './login-card';

describe('login cards', () => {
  it('reads the username from a card’s link or from the bare username', () => {
    const url = loginCardUrl('https://scoluna.com', 'otter-427');
    expect(url).toBe('https://scoluna.com/start/login?username=otter-427');
    expect(parseLoginCard(url)).toBe('otter-427');
    expect(parseLoginCard(' Otter-427 ')).toBe('otter-427');
  });

  it('ignores anything else', () => {
    expect(parseLoginCard('https://example.com/elsewhere?username=otter-427')).toBeNull();
    expect(parseLoginCard('hello')).toBeNull();
    expect(normaliseUsername('otter427')).toBeNull();
  });
});
