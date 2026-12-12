import { TestBed } from '@angular/core/testing';
import { Avatar } from './avatar';
import {
  AVATAR_CAPES,
  AVATAR_DRAGONS,
  AVATAR_GLASSES,
  AVATAR_HAIRS,
  AVATAR_HATS,
  AVATAR_TOPS,
  AVATAR_WINGS,
  type AvatarSpec,
  startingAvatar,
} from './avatar/spec';

const FAIRY = startingAvatar('girl');
const RIDER = startingAvatar('boy', 'rider');

function render(spec: AvatarSpec, label = '', mood: 'idle' | 'cheer' = 'idle') {
  const fixture = TestBed.createComponent(Avatar);
  fixture.componentRef.setInput('spec', spec);
  fixture.componentRef.setInput('label', label);
  fixture.componentRef.setInput('mood', mood);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

const fills = (el: Element) =>
  [...el.querySelectorAll('path')].map((path) => path.getAttribute('fill'));
const outline = (el: Element) =>
  [...el.querySelectorAll('path')].map((path) => path.getAttribute('d')).join();

describe('Avatar', () => {
  it('draws the child in their own colours', () => {
    const el = render({
      ...FAIRY,
      skin: '#A2663F',
      hairColour: '#123456',
      eyes: '#3d8c4e',
      topColour: '#abcdef',
    });
    expect(el.querySelectorAll('svg path').length).toBeGreaterThan(20);
    expect(fills(el)).toEqual(expect.arrayContaining(['#a2663f', '#123456', '#3d8c4e', '#abcdef']));
  });

  it('gives a fairy wings and a rider a baby dragon', () => {
    const fairy = fills(render({ ...FAIRY, wingColour: '#ffffff', dragonColour: '#010203' }));
    const rider = fills(render({ ...RIDER, wingColour: '#ffffff', dragonColour: '#010203' }));
    expect(rider).toContain('#010203');
    expect(fairy).not.toContain('#010203');
    expect(outline(render(FAIRY))).not.toBe(outline(render({ ...FAIRY, kind: 'rider' })));
  });

  it('draws every part of the creator differently', () => {
    const parts: [keyof AvatarSpec, readonly string[]][] = [
      ['hair', AVATAR_HAIRS],
      ['glasses', AVATAR_GLASSES],
      ['top', AVATAR_TOPS],
      ['cape', AVATAR_CAPES],
      ['wings', AVATAR_WINGS],
    ];
    for (const [part, options] of parts) {
      const drawings = options.map((option) => outline(render({ ...FAIRY, [part]: option })));
      expect(new Set(drawings).size, part).toBe(options.length);
    }
    const dragons = AVATAR_DRAGONS.map((dragon) => {
      const el = render({ ...RIDER, dragon });
      return outline(el) + fills(el).join();
    });
    expect(new Set(dragons).size).toBe(AVATAR_DRAGONS.length);
  });

  it('adds freckles and lashes', () => {
    const plain = render({ ...FAIRY, freckles: false }).querySelectorAll('path').length;
    expect(render({ ...FAIRY, freckles: true }).querySelectorAll('path').length).toBeGreaterThan(
      plain,
    );
    expect(outline(render({ ...FAIRY, figure: 'boy' }))).not.toBe(outline(render(FAIRY)));
  });

  it('puts the hat on top, and none for no hat', () => {
    expect(render({ ...FAIRY, hat: 'none' }).querySelector('.hat')).toBeNull();
    const hats = new Set<string>();
    for (const hat of AVATAR_HATS.filter((hat) => hat !== 'none')) {
      const group = render({ ...FAIRY, hat }).querySelector('.hat')!;
      expect(group.querySelectorAll('path').length).toBeGreaterThan(0);
      expect(group.parentElement!.lastElementChild).toBe(group);
      hats.add(outline(group));
    }
    expect(hats.size).toBe(AVATAR_HATS.length - 1);
  });

  it('lifts a hat onto high hair and zooms out to fit a tall one', () => {
    const frame = (spec: AvatarSpec) =>
      render(spec).querySelector('svg > g')!.getAttribute('transform');
    expect(frame({ ...FAIRY, hair: 'long', hat: 'none' })).toBeNull();
    expect(frame({ ...FAIRY, hat: 'wizard' })).toContain('scale(');
    expect(
      render({ ...FAIRY, hair: 'afro', hat: 'crown' })
        .querySelector('.hat')!
        .getAttribute('transform'),
    ).toContain('translate(0 -');
  });

  it('is a named image with a label and hidden decoration without one', () => {
    const named = render(FAIRY, 'Your avatar');
    expect(named.getAttribute('role')).toBe('img');
    expect(named.getAttribute('aria-label')).toBe('Your avatar');
    expect(named.getAttribute('aria-hidden')).toBeNull();

    const plain = render(FAIRY);
    expect(plain.getAttribute('role')).toBeNull();
    expect(plain.getAttribute('aria-label')).toBeNull();
    expect(plain.getAttribute('aria-hidden')).toBe('true');
  });

  it('cheers with an open smile', () => {
    const idle = render(FAIRY);
    const cheer = render(FAIRY, '', 'cheer');
    expect(idle.classList).not.toContain('is-cheer');
    expect(cheer.classList).toContain('is-cheer');
    expect(fills(cheer)).toContain('#a5304f');
    expect(fills(idle)).not.toContain('#a5304f');
  });

  it('shows a picture instead of the drawing when it has one', () => {
    const fixture = TestBed.createComponent(Avatar);
    fixture.componentRef.setInput('spec', FAIRY);
    fixture.componentRef.setInput('picture', 'data:image/png;base64,AAAA');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('svg')).toBeNull();
    expect(el.querySelector('img')!.getAttribute('src')).toBe('data:image/png;base64,AAAA');
    expect(el.querySelector('img')!.getAttribute('alt')).toBe('');
  });

  it('falls back to a colour for a value that is not a hex colour', () => {
    const el = render({ ...FAIRY, topColour: 'not a colour' });
    expect(fills(el).every((fill) => fill === 'none' || /^#[0-9a-f]{6}$/.test(fill!))).toBe(true);
    expect(fills(el)).toContain('#b9a3d6');
  });
});
