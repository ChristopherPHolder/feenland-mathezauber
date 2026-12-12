import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { Avatar } from '@feenland/ui';
import type { Kid } from '../../core/accounts/accounts-api';
import { GrownUpApi } from '../../core/accounts/grown-up-api';
import { loginCardUrl } from '../../core/accounts/login-card';
import { avatarLook } from '../../core/players/player-colours';
import { loadable } from './loadable';
import { accountTranslator, errorMessage } from './account-text';
import { FreshPictures } from './fresh-pictures';
import { PictureRow } from './picture-row';
import { QrCode } from './qr-code';
import { AvatarPicturePipe } from '../../shared/three/hero/avatar-picture.pipe';

/**
 * Printable login cards (issue #514): per kid their avatar, name, username, a QR code that opens
 * the login with the username filled in, and their three pictures in order. The pictures are
 * known only right after a kid was added or got a new picture password; any other card offers to
 * make new ones.
 */
@Component({
  selector: 'app-login-cards',
  imports: [AvatarPicturePipe, Avatar, PictureRow, QrCode, RouterLink],
  templateUrl: './login-cards.html',
  styleUrl: './login-cards.css',
})
export class LoginCards {
  protected readonly t = accountTranslator();
  private readonly api = inject(GrownUpApi);
  private readonly document = inject(DOCUMENT);
  private readonly fresh = inject(FreshPictures);
  protected readonly errorKey = errorMessage;
  private readonly route = inject(ActivatedRoute);
  protected readonly groupId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('group') ?? '')),
    { initialValue: '' },
  );
  /** `?new=<id>,<id>`: only the kids just added or reset. */
  protected readonly only = toSignal(
    this.route.queryParamMap.pipe(
      map((query) => (query.get('new') ?? '').split(',').filter((id) => id.length > 0)),
    ),
    { initialValue: [] as string[] },
  );
  protected readonly group = loadable({
    params: () => this.groupId() || undefined,
    loader: ({ params }) => this.api.group(params),
  });
  protected readonly failure = signal<ReturnType<typeof errorMessage> | null>(null);
  protected readonly cards = computed(() => {
    const kids = this.group.value()?.kids ?? [];
    const only = this.only();
    const shown = only.length ? kids.filter((kid) => only.includes(kid.id)) : kids;
    const origin = this.document.location.origin;
    return shown.map((kid) => ({
      kid,
      url: loginCardUrl(origin, kid.username ?? ''),
      pictures: this.fresh.all().get(kid.id) ?? null,
    }));
  });

  protected look(kid: Kid) {
    return avatarLook(kid.avatar, kid.colour);
  }

  protected print() {
    this.document.defaultView?.print();
  }

  protected async newPictures(kid: Kid) {
    this.failure.set(null);
    try {
      this.fresh.remember(kid.id, await this.api.resetPictures(kid.id));
    } catch (error) {
      this.failure.set(errorMessage(error));
    }
  }
}
