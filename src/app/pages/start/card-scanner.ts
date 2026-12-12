import { DOCUMENT } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Icon } from '@feenland/ui';
import { parseLoginCard } from '../../core/accounts/login-card';

interface DetectedBarcode {
  readonly rawValue: string;
}
interface BarcodeDetectorLike {
  detect(source: HTMLVideoElement): Promise<DetectedBarcode[]>;
}
type BarcodeDetectorClass = new (options: { formats: string[] }) => BarcodeDetectorLike;

/** How often a camera frame is checked for the card's QR code. */
const SCAN_EVERY_MS = 250;

/** Whether this browser can read a QR code from the camera (Chrome on Android, for one). */
export function canScanCards(view: (Window & typeof globalThis) | null): boolean {
  return (
    !!view &&
    'BarcodeDetector' in view &&
    typeof view.navigator.mediaDevices?.getUserMedia === 'function'
  );
}

/**
 * "Scan my card": a camera view in a dialog that reads the QR code of a printed login card and
 * emits the username in it. Shown only where the browser can read QR codes; typing the username
 * stays the way everywhere else, and the fallback when the camera does not start.
 */
@Component({
  selector: 'app-card-scanner',
  imports: [Icon],
  template: `<button type="button" class="button secondary scan" (click)="open()">
      <ui-icon kind="grid" />{{ label() }}
    </button>
    <dialog #dialog aria-labelledby="scan-title" (close)="stop()">
      <h1 id="scan-title">{{ title() }}</h1>
      <div class="frame">
        <video #video muted playsinline aria-hidden="true"></video>
      </div>
      <p class="problem" role="alert">{{ failed() ? noCamera() : '' }}</p>
      <button type="button" class="button secondary" (click)="dialog.close()" autofocus>
        {{ closeLabel() }}
      </button>
    </dialog>`,
  styles: `
    :host {
      display: contents;
    }
    .scan ui-icon {
      margin-right: 6px;
    }
    dialog {
      width: min(520px, calc(100% - 32px));
    }
    dialog:modal {
      overscroll-behavior: contain;
    }
    dialog::backdrop {
      overflow: hidden;
      overscroll-behavior: contain;
    }
    h1 {
      margin: 0 0 var(--space-medium);
      font-size: 26px;
    }
    .frame {
      overflow: hidden;
      border-radius: var(--radius-surface);
      background: #1d2b36;
      aspect-ratio: 4 / 3;
    }
    video {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .problem {
      min-height: 1.5em;
      margin: var(--space-small) 0;
      color: var(--pink-deep);
      font-weight: 600;
    }
    dialog .button {
      width: 100%;
    }
  `,
})
export class CardScanner {
  readonly label = input.required<string>();
  readonly title = input.required<string>();
  readonly closeLabel = input.required<string>();
  readonly noCamera = input.required<string>();
  /** The username on the card. */
  readonly scanned = output<string>();
  /** The camera could not start: the child types instead. */
  readonly unavailable = output<void>();

  private readonly view = inject(DOCUMENT).defaultView;
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly video = viewChild.required<ElementRef<HTMLVideoElement>>('video');
  protected readonly failed = signal(false);
  private stream?: MediaStream;
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  protected async open() {
    this.failed.set(false);
    this.dialog().nativeElement.showModal();
    const view = this.view;
    if (!view || !canScanCards(view)) return this.cameraFailed();
    try {
      this.stream = await view.navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      const video = this.video().nativeElement;
      video.srcObject = this.stream;
      await video.play();
    } catch {
      return this.cameraFailed();
    }
    const Detector = (view as unknown as { BarcodeDetector: BarcodeDetectorClass }).BarcodeDetector;
    const detector = new Detector({ formats: ['qr_code'] });
    const look = async () => {
      if (!this.stream) return;
      try {
        for (const code of await detector.detect(this.video().nativeElement)) {
          const username = parseLoginCard(code.rawValue);
          if (username) {
            this.dialog().nativeElement.close();
            this.scanned.emit(username);
            return;
          }
        }
      } catch {
        /* A frame that could not be read: try the next one. */
      }
      this.timer = setTimeout(look, SCAN_EVERY_MS);
    };
    void look();
  }

  protected stop() {
    clearTimeout(this.timer);
    for (const track of this.stream?.getTracks() ?? []) track.stop();
    this.stream = undefined;
  }

  private cameraFailed() {
    this.stop();
    this.failed.set(true);
    this.unavailable.emit();
  }
}
