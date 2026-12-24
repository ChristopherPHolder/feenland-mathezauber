import { TestBed } from '@angular/core/testing';
import { vi } from 'vite-plus/test';
import { SceneLoading } from '../shared/three/scene-loading';

/**
 * Sets a game up as in a browser with 3D whose scene is still loading, so a spec can tap about
 * behind the loader. `show()` uncovers the scene. The world itself never loads: only the game,
 * not its stage, meets the pretended WebGL.
 */
export function behindLoader<T>(setup: () => T): { made: T; show: () => void } {
  const navigator = globalThis.navigator as Navigator & { connection?: unknown };
  // Saving data keeps `earlyWorld` from downloading the real world.
  Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true });
  vi.stubGlobal('WebGL2RenderingContext', class {});
  const context = vi
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue({} as RenderingContext);
  try {
    const made = setup();
    const shown = TestBed.inject(SceneLoading).begin();
    return {
      made,
      show: () => {
        shown();
        TestBed.tick();
        TestBed.tick();
      },
    };
  } finally {
    context.mockRestore();
    vi.unstubAllGlobals();
    delete navigator.connection;
  }
}
