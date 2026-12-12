import { TestBed } from '@angular/core/testing';
import type { AvatarSpec } from '@feenland/ui';
import { Mesh } from 'three';
import { describe, expect, it } from 'vite-plus/test';
import { Kit } from '../../shared/three/toy-kit';
import { stillFrame } from './market-frame';
import { buildOlli } from './market-models';
import { MarketShop } from './market-shop';

const OTTER: AvatarSpec = { creature: 'otter', body: '#9a6b47', accent: '#2fa37a', hat: 'cap' };
const UNICORN: AvatarSpec = {
  creature: 'unicorn',
  body: '#f4c6e4',
  accent: '#8e6cf0',
  hat: 'none',
};

function geometries(root: Mesh['parent']) {
  const found = new Set<unknown>();
  root?.traverse((object) => {
    if (object instanceof Mesh) found.add(object.geometry);
  });
  return found;
}

describe('The market keeper', () => {
  it('is Olli the otter, or Olli the badger with the same rig', () => {
    const kit = new Kit();
    const otter = buildOlli(kit);
    const badger = buildOlli(kit, 'badger');
    expect(otter.kind).toBe('otter');
    expect(badger.kind).toBe('badger');
    expect(badger.arms).toHaveLength(2);
    // Its own shapes, not the otter's in another colour.
    const shared = [...geometries(badger.head)].filter((shape) =>
      geometries(otter.head).has(shape),
    );
    expect(shared).toHaveLength(0);
    kit.dispose();
  });

  it('draws a badger behind the flat counter when the hero is an otter', () => {
    const draw = (hero: AvatarSpec) => {
      const fixture = TestBed.createComponent(MarketShop);
      fixture.componentRef.setInput('frame', stillFrame({ hero }));
      fixture.detectChanges();
      return (fixture.nativeElement as HTMLElement).innerHTML;
    };
    // The badger's white face, and the otter's brown one.
    expect(draw(OTTER)).toContain('#fbf8f2');
    expect(draw(UNICORN)).not.toContain('#fbf8f2');
    expect(draw(UNICORN)).toContain('#8a5a36');
  });
});
