import { describe, expect, it } from 'vite-plus/test';
import { loginCardUrl } from './login-card';
import { qrDrawing } from './qr-drawing';

describe('qrDrawing', () => {
  it('draws a login card’s QR code as one path of whole modules', () => {
    const { size, path } = qrDrawing(loginCardUrl('https://feenland.example', 'otter-427'));
    // A version 3 or 4 code: 29 or 33 modules wide, with the three finder squares.
    expect(size).toBeGreaterThanOrEqual(29);
    expect(path.startsWith('M0 0h7v1h-7z')).toBe(true);
    expect(path).toMatch(/^(M\d+ \d+h\d+v1h-\d+z)+$/);
  });
});
