import * as ui from '@feenland/ui';
import { describe, expect, it } from 'vite-plus/test';
import * as api from './accounts-api';

describe('accounts API avatar lists', () => {
  it('offers exactly the avatar parts the design system draws', () => {
    expect(api.AVATAR_KINDS).toEqual(ui.AVATAR_KINDS);
    expect(api.AVATAR_FIGURES).toEqual(ui.AVATAR_FIGURES);
    expect(api.AVATAR_HAIRS).toEqual(ui.AVATAR_HAIRS);
    expect(api.AVATAR_GLASSES).toEqual(ui.AVATAR_GLASSES);
    expect(api.AVATAR_TOPS).toEqual(ui.AVATAR_TOPS);
    expect(api.AVATAR_BOTTOMS).toEqual(ui.AVATAR_BOTTOMS);
    expect(api.AVATAR_SHOES).toEqual(ui.AVATAR_SHOES);
    expect(api.AVATAR_CAPES).toEqual(ui.AVATAR_CAPES);
    expect(api.AVATAR_HELD).toEqual(ui.AVATAR_HELD);
    expect(api.AVATAR_HATS).toEqual(ui.AVATAR_HATS);
    expect(api.AVATAR_WINGS).toEqual(ui.AVATAR_WINGS);
    expect(api.AVATAR_DRAGONS).toEqual(ui.AVATAR_DRAGONS);
  });

  it('types an avatar as the design system does, both ways', () => {
    const fromUi: api.Avatar = ui.startingAvatar('boy', 'rider');
    const toUi: ui.AvatarSpec = fromUi;
    expect(toUi).toBe(fromUi);
  });
});
