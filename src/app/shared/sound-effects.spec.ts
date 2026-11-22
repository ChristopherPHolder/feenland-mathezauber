import { Injectable } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PlaytestStore } from '../core/playtest-store';
import { SoundEffects } from './sound-effects';

class FakeNode extends EventTarget {
  stop = vi.fn(() => this.dispatchEvent(new Event('ended')));
}

class FakeAudioContext {
  state: AudioContextState = 'suspended';
  currentTime = 4;
  resume = vi.fn(async () => {
    this.state = 'running';
  });
  close = vi.fn(async () => undefined);
}

@Injectable()
class TestSounds extends SoundEffects {
  readonly played: number[] = [];
  readonly nodes: FakeNode[] = [];
  play() {
    this.schedule((_, at) => {
      this.played.push(at);
      this.nodes.push(this.track(new FakeNode() as unknown as AudioScheduledSourceNode) as never);
    });
  }
  hush() {
    this.silence();
  }
}

const flush = () => new Promise((resolve) => setTimeout(resolve));

describe('SoundEffects', () => {
  let context: FakeAudioContext;
  let created: number;

  beforeEach(() => {
    localStorage.clear();
    created = 0;
    context = new FakeAudioContext();
    vi.stubGlobal(
      'AudioContext',
      class {
        constructor() {
          created++;
          return context;
        }
      },
    );
    TestBed.configureTestingModule({ providers: [TestSounds] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });

  it('starts one context on the first cue and plays slightly ahead of its clock', async () => {
    const sounds = TestBed.inject(TestSounds);
    sounds.play();
    sounds.play();
    await flush();
    expect(created).toBe(1);
    expect(context.resume).toHaveBeenCalled();
    expect(sounds.played).toEqual([4.02, 4.02]);
  });

  it('follows the shared effects switch', async () => {
    const sounds = TestBed.inject(TestSounds);
    sounds.toggle();
    expect(sounds.enabled).toBe(false);
    expect(TestBed.inject(PlaytestStore).audio().effects).toBe(false);
    sounds.play();
    await flush();
    expect(created).toBe(0);
  });

  it('stops tracked sounds when the switch turns off', async () => {
    const sounds = TestBed.inject(TestSounds);
    sounds.play();
    await flush();
    sounds.toggle();
    expect(sounds.nodes[0].stop).toHaveBeenCalled();
  });

  it('drops a cue that was still waiting when sounds were silenced', async () => {
    const sounds = TestBed.inject(TestSounds);
    sounds.play();
    sounds.hush();
    await flush();
    expect(sounds.played).toEqual([]);
  });

  it('skips cues when the context will not start', async () => {
    context.resume.mockImplementation(async () => undefined);
    const sounds = TestBed.inject(TestSounds);
    sounds.play();
    await flush();
    expect(sounds.played).toEqual([]);
  });

  it('does nothing without Web Audio', async () => {
    vi.stubGlobal('AudioContext', undefined);
    const sounds = TestBed.inject(TestSounds);
    expect(() => sounds.play()).not.toThrow();
    await flush();
    expect(sounds.played).toEqual([]);
  });

  it('closes the context and plays nothing more once the game is gone', async () => {
    const sounds = TestBed.inject(TestSounds);
    sounds.play();
    await flush();
    TestBed.resetTestingModule();
    expect(context.close).toHaveBeenCalled();
    sounds.play();
    await flush();
    expect(sounds.played).toHaveLength(1);
  });
});
