import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { CLASSROOM_DEVICE_KEY, ClassroomDevice } from './classroom-device';
import { loginCardUrl, loginCardUsername, qrDrawing } from './login-card';

describe('login cards', () => {
  it('link to the login with the username only', () => {
    const url = loginCardUrl('https://feenland.example', 'otter-427');
    expect(url).toBe('https://feenland.example/start/login?username=otter-427');
    expect(loginCardUsername(url)).toBe('otter-427');
    expect(loginCardUsername(' fox-12 ')).toBe('fox-12');
    expect(loginCardUsername('https://x.example/games?username=otter-427')).toBeNull();
    expect(loginCardUsername('https://x.example/start/login?username=Robert')).toBeNull();
    expect(loginCardUsername('not a card')).toBeNull();
  });

  it('draw a QR code as one path of whole modules', () => {
    const { size, path } = qrDrawing(loginCardUrl('https://feenland.example', 'otter-427'));
    // A version 3 or 4 code: 29 or 33 modules wide, with the three finder squares.
    expect(size).toBeGreaterThanOrEqual(29);
    expect(path.startsWith('M0 0h7v1h-7z')).toBe(true);
    expect(path).toMatch(/^(M\d+ \d+h\d+v1h-\d+z)+$/);
  });
});

describe('ClassroomDevice', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
  });

  it('keeps the classroom in device storage, never per player', () => {
    const device = TestBed.inject(ClassroomDevice);
    expect(device.current()).toBeNull();
    device.set({ id: 'd1', token: 'secret', group: { id: 'g1', name: 'Class 2b' } });
    expect(CLASSROOM_DEVICE_KEY.startsWith('feenland.device.')).toBe(true);
    expect(JSON.parse(localStorage.getItem(CLASSROOM_DEVICE_KEY) ?? 'null')).toMatchObject({
      id: 'd1',
      group: { name: 'Class 2b' },
    });
    device.clear();
    expect(device.isSet()).toBe(false);
    expect(localStorage.getItem(CLASSROOM_DEVICE_KEY)).toBeNull();
  });

  it('ignores a broken setting', () => {
    localStorage.setItem(CLASSROOM_DEVICE_KEY, '{"id":1}');
    expect(TestBed.inject(ClassroomDevice).current()).toBeNull();
  });
});
