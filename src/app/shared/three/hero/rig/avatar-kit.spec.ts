import { readFile } from 'node:fs/promises';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { type AvatarKit, loadedAvatarKit, whenAvatarKit } from './avatar-kit';

/** The kit's bytes in a buffer of this realm, as `fetch` would hand them over. */
async function kitBytes(): Promise<ArrayBuffer> {
  const file = await readFile('public/models/avatar/kit.glb');
  const bytes = new ArrayBuffer(file.byteLength);
  new Uint8Array(bytes).set(file);
  return bytes;
}

describe('The avatar kit', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('asks again after a fetch that failed, and stops asking once nobody wants it', async () => {
    const bytes = await kitBytes();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const fetched = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError('offline'))
      .mockRejectedValueOnce(new TypeError('offline'))
      .mockResolvedValue(new Response(bytes));
    vi.stubGlobal('fetch', fetched);

    // A world that is taken down while the kit is away does not keep asking.
    let wanted = true;
    const left = vi.fn();
    whenAvatarKit(left, () => wanted);
    await vi.advanceTimersByTimeAsync(0);
    expect(fetched).toHaveBeenCalledTimes(1);
    wanted = false;
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetched).toHaveBeenCalledTimes(1);
    expect(left).not.toHaveBeenCalled();

    // One that stays gets the kit when the connection is back.
    let kit: AvatarKit | undefined;
    whenAvatarKit((arrived) => (kit = arrived));
    await vi.advanceTimersByTimeAsync(0);
    expect(fetched).toHaveBeenCalledTimes(2);
    expect(loadedAvatarKit()).toBeNull();
    await vi.advanceTimersByTimeAsync(2000);
    expect(fetched).toHaveBeenCalledTimes(3);
    vi.useRealTimers();
    await vi.waitFor(() => expect(kit).toBeDefined());
    expect(kit!.parts.has('skull')).toBe(true);
    expect(loadedAvatarKit()).toBe(kit);

    // From then on it is handed over at once.
    const late = vi.fn();
    whenAvatarKit(late);
    expect(late).toHaveBeenCalledWith(kit);
  });
});
