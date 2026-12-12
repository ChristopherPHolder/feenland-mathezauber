import { inject, Pipe, type PipeTransform, type Signal } from '@angular/core';
import type { AvatarSpec } from '@feenland/ui';
import { AvatarPictures } from './avatar-pictures';
import type { AvatarFraming } from './avatar-render';

/**
 * The 3D picture of an avatar, for `ui-avatar`'s `picture`: a signal that is empty until the
 * picture is drawn (and for good without WebGL, when the flat portrait stays). Call it in the
 * template: `[picture]="(spec | avatarPicture)()"`.
 */
@Pipe({ name: 'avatarPicture' })
export class AvatarPicturePipe implements PipeTransform {
  private readonly pictures = inject(AvatarPictures);

  transform(spec: AvatarSpec, framing: AvatarFraming = 'head'): Signal<string | null> {
    return this.pictures.picture(spec, framing);
  }
}
