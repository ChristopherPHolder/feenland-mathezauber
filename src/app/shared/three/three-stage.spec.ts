import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SceneLoading } from './scene-loading';
import { StateWorld, ThreeStage, WorldLoader } from './three-stage';

const made: FakeWorld[] = [];
class FakeWorld implements StateWorld<number> {
  states: number[] = [];
  disposed = false;
  constructor(
    readonly canvas: HTMLCanvasElement,
    readonly host: HTMLElement,
  ) {
    made.push(this);
  }
  setState(state: number) {
    this.states.push(state);
  }
  dispose() {
    this.disposed = true;
  }
}

@Component({
  imports: [ThreeStage],
  template: `<app-three-stage [world]="load" [state]="value()"
    ><p class="flat">2D scene</p></app-three-stage
  >`,
})
class Harness {
  readonly value = signal(1);
  readonly load: WorldLoader<number> = async () => FakeWorld;
}

@Component({
  imports: [ThreeStage],
  template: `<app-three-stage #stage [world]="load" [state]="1" [hold]="hold"
    ><p class="flat">2D scene</p></app-three-stage
  >`,
})
class HoldHarness {
  hold = 3000;
  /** Resolves only when the test says so, like a world still downloading. */
  arrive!: (world: typeof FakeWorld) => void;
  fail!: () => void;
  readonly load: WorldLoader<number> = () =>
    new Promise((resolve, reject) => {
      this.arrive = resolve;
      this.fail = () => reject(new Error('missing chunk'));
    });
}

@Component({
  imports: [ThreeStage],
  template: `<section class="game">
    <app-three-stage behindPage [world]="load" [state]="1"
      ><p class="flat">2D scene</p></app-three-stage
    >
  </section>`,
})
class PageHarness {
  readonly load: WorldLoader<number> = async () => FakeWorld;
}

/** The cover waits for painted frames around building the world. */
const drawn = (root: HTMLElement) =>
  vi.waitFor(() => {
    if (root.querySelector('app-scene-cover:not(.is-leaving)')) throw new Error('still covered');
  });

function fakeWebGL() {
  vi.stubGlobal('WebGL2RenderingContext', class {});
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as RenderingContext);
}

describe('ThreeStage', () => {
  afterEach(() => {
    made.length = 0;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('keeps the 2D fallback where WebGL is missing', async () => {
    const fixture = TestBed.createComponent(Harness);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.flat')?.textContent).toBe('2D scene');
    expect(fixture.nativeElement.querySelector('canvas').getAttribute('aria-hidden')).toBe('true');
    expect(made).toHaveLength(0);
  });

  it('builds the world, feeds it state and disposes it', async () => {
    vi.stubGlobal('WebGL2RenderingContext', class {});
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as RenderingContext);
    const fixture = TestBed.createComponent(Harness);
    fixture.detectChanges();
    await drawn(fixture.nativeElement);
    fixture.detectChanges();
    expect(made).toHaveLength(1);
    expect(fixture.nativeElement.querySelector('.flat')).toBeNull();
    expect(fixture.nativeElement.querySelector('app-three-stage').classList).toContain('is-3d');
    fixture.componentInstance.value.set(2);
    fixture.detectChanges();
    expect(made[0]!.states).toEqual([1, 2]);
    fixture.destroy();
    expect(made[0]!.disposed).toBe(true);
  });

  it('gives the world its state at once, and shows it with its first picture', async () => {
    fakeWebGL();
    let draw!: () => void;
    const drawing = new Promise<void>((resolve) => (draw = resolve));
    class SlowWorld extends FakeWorld {
      readonly drawn = drawing;
    }
    const fixture = TestBed.createComponent(HoldHarness);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.componentInstance.arrive(SlowWorld);
    await vi.waitFor(() => expect(made[0]?.states).toEqual([1]));
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('app-three-stage')!.classList).not.toContain('is-3d');
    expect(root.querySelector('app-scene-cover')).not.toBeNull();
    draw();
    await drawn(root);
    fixture.detectChanges();
    expect(root.querySelector('app-three-stage')!.classList).toContain('is-3d');
    expect(made[0]!.states).toEqual([1]);
  });

  describe('behind the page', () => {
    const page = (fixture: { nativeElement: HTMLElement }) =>
      fixture.nativeElement.querySelector<HTMLElement>('.game')!;

    it('marks the game while its world lies behind it, from the loader on', async () => {
      fakeWebGL();
      const fixture = TestBed.createComponent(PageHarness);
      fixture.detectChanges();
      expect(page(fixture).classList).toContain('on-stage');
      await drawn(fixture.nativeElement);
      fixture.detectChanges();
      expect(page(fixture).classList).toContain('on-stage');
      const game = page(fixture);
      fixture.destroy();
      expect(game.classList).not.toContain('on-stage');
    });

    it('leaves the page as it is without 3D, so the flat scene keeps its box', () => {
      const fixture = TestBed.createComponent(PageHarness);
      fixture.detectChanges();
      expect(page(fixture).classList).not.toContain('on-stage');
      expect(fixture.nativeElement.querySelector('.is-wide')).toBeNull();
    });
  });

  describe('with a hold', () => {
    const fallback = (fixture: { nativeElement: HTMLElement }) =>
      fixture.nativeElement.querySelector<HTMLElement>('.fallback');

    it('hides the 2D fallback from the first frame while the world loads', async () => {
      fakeWebGL();
      const fixture = TestBed.createComponent(HoldHarness);
      fixture.detectChanges();
      expect(fallback(fixture)?.classList).toContain('is-held');
      await fixture.whenStable();
      const cover = () => fixture.nativeElement.querySelector('app-scene-cover');
      expect(cover()?.getAttribute('aria-hidden')).toBe('true');
      expect(TestBed.inject(SceneLoading).active()).toBe(true);
      fixture.componentInstance.arrive(FakeWorld);
      await drawn(fixture.nativeElement);
      expect(TestBed.inject(SceneLoading).active()).toBe(false);
      fixture.detectChanges();
      expect(fallback(fixture)).toBeNull();
      expect(made).toHaveLength(1);
    });

    it('shows the fallback once the hold runs out', async () => {
      vi.useFakeTimers();
      try {
        fakeWebGL();
        const fixture = TestBed.createComponent(HoldHarness);
        fixture.detectChanges();
        expect(fallback(fixture)?.classList).toContain('is-held');
        await vi.advanceTimersByTimeAsync(3000);
        fixture.detectChanges();
        expect(fallback(fixture)?.classList).not.toContain('is-held');
      } finally {
        vi.useRealTimers();
      }
    });

    it('shows the fallback at once when the world cannot load', async () => {
      fakeWebGL();
      const fixture = TestBed.createComponent(HoldHarness);
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.componentInstance.fail();
      await new Promise((settle) => setTimeout(settle));
      fixture.detectChanges();
      expect(fallback(fixture)?.classList).not.toContain('is-held');
    });

    it('never holds where WebGL is missing', () => {
      const fixture = TestBed.createComponent(HoldHarness);
      fixture.detectChanges();
      expect(fallback(fixture)?.classList).not.toContain('is-held');
      expect(fixture.nativeElement.querySelector('app-scene-cover')).toBeNull();
    });

    it('stops holding the game when it goes away while loading', async () => {
      fakeWebGL();
      const fixture = TestBed.createComponent(HoldHarness);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(TestBed.inject(SceneLoading).active()).toBe(true);
      fixture.destroy();
      expect(TestBed.inject(SceneLoading).active()).toBe(false);
    });
  });
});
