import { TestBed } from '@angular/core/testing';
import { Avatar, AVATAR_CREATURES, AVATAR_HATS, type AvatarSpec } from './avatar';

const FAIRY: AvatarSpec = { creature: 'fairy', body: '#9ee6c0', accent: '#f2c65a', hat: 'none' };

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

describe('Avatar', () => {
  it('draws every creature in the given colours', () => {
    for (const creature of AVATAR_CREATURES) {
      const el = render({ ...FAIRY, creature, body: '#123456', accent: '#ABCDEF' });
      expect(el.querySelectorAll('svg path').length).toBeGreaterThan(10);
      expect(fills(el)).toContain('#123456');
      expect(fills(el)).toContain('#abcdef');
    }
  });

  it('gives each creature its own portrait', () => {
    const outlines = AVATAR_CREATURES.map((creature) =>
      [...render({ ...FAIRY, creature }).querySelectorAll('path')]
        .map((path) => path.getAttribute('d'))
        .join(),
    );
    expect(new Set(outlines).size).toBe(AVATAR_CREATURES.length);
  });

  it('puts the hat on top, and none for no hat', () => {
    expect(render(FAIRY).querySelector('.hat')).toBeNull();
    for (const hat of AVATAR_HATS.filter((hat) => hat !== 'none')) {
      const el = render({ ...FAIRY, hat });
      const group = el.querySelector('.hat')!;
      expect(group.querySelectorAll('path').length).toBeGreaterThan(0);
      expect(group.parentElement!.lastElementChild).toBe(group);
    }
  });

  it('zooms out to fit a tall hat inside the portrait', () => {
    const frame = (hat: AvatarSpec['hat']) =>
      render({ ...FAIRY, hat })
        .querySelector('svg > g')!
        .getAttribute('transform');
    expect(frame('none')).toBeNull();
    expect(frame('wizard')).toContain('scale(');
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

  it('paints token colours as styles, which read var()', () => {
    const gold = [...render({ ...FAIRY, hat: 'crown' }).querySelectorAll('.hat path')].find(
      (path) => path.getAttribute('fill') === 'var(--gold)',
    ) as SVGPathElement;
    expect(gold.style.fill).toBe('var(--gold)');
  });

  it('cheers with an open smile', () => {
    const idle = render(FAIRY);
    const cheer = render(FAIRY, '', 'cheer');
    expect(idle.classList).not.toContain('is-cheer');
    expect(cheer.classList).toContain('is-cheer');
    expect(fills(cheer)).toContain('#a5304f');
    expect(fills(idle)).not.toContain('#a5304f');
  });

  it('falls back to a colour for a value that is not a hex colour', () => {
    const el = render({ ...FAIRY, body: 'not a colour' });
    expect(
      fills(el).every(
        (fill) => fill === 'none' || /^(#[0-9a-f]{6}|var\(--[a-z-]+\))$/i.test(fill!),
      ),
    ).toBe(true);
    expect(fills(el)).toContain('#b9a3d6');
  });
});
