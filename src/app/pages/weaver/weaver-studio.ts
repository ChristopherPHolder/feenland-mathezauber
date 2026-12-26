import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Icon } from '@feenland/ui';
import { LocaleService } from '../../core/locale';
import { ThreeStage, type WorldLoader } from '../../shared/three/three-stage';
import { WeaverBead } from './weaver-bead';
import { BEAD_IDS, CLOTHS, type BeadId } from './weaver-beads';
import { STAMP_SECONDS, type WeaverFrame } from './weaver-frame';
import { designBeads } from './weaver-hall';
import { RIBBON } from './weaver-tasks';
import { weaverText, type WeaverMessageKey } from './weaver-messages';
import { WeaverScene } from './weaver-scene';
import { MAX_DESIGN, WeaverScores } from './weaver-scores';
import { WeaverSounds } from './weaver-sounds';

/**
 * The child's own loom: pick beads for a piece, choose whether it repeats or turns round in the
 * mirror and the ribbon's colour, and stamp the whole ribbon. No task, no points; a ribbon the
 * child likes hangs in the festival hall.
 */
@Component({
  selector: 'app-weaver-studio',
  imports: [Icon, ThreeStage, WeaverScene, WeaverBead],
  templateUrl: './weaver-studio.html',
  styleUrl: './weaver-studio.css',
})
export class WeaverStudio {
  private readonly i = inject(LocaleService);
  private readonly sounds = inject(WeaverSounds);
  protected readonly scores = inject(WeaverScores);
  readonly back = output<void>();
  readonly hall = output<void>();

  protected readonly kinds = BEAD_IDS;
  protected readonly cloths = CLOTHS;
  protected readonly most = MAX_DESIGN;
  protected readonly beads = signal<readonly BeadId[]>([]);
  protected readonly mirror = signal(false);
  protected readonly color = signal(0);
  private readonly weaving = signal(false);
  protected readonly woven = signal(false);
  protected readonly hung = signal(false);
  private readonly turn = signal(0);
  private readonly songs = signal(0);

  protected readonly size = signal({ width: 0, height: 0 });
  private readonly sceneBox = viewChild<unknown, ElementRef<HTMLElement>>('scene', {
    read: ElementRef,
  });
  private timer?: ReturnType<typeof setTimeout>;

  protected readonly piece = computed(() =>
    designBeads({ beads: this.beads(), mirror: this.mirror() }),
  );
  protected readonly frame = computed<WeaverFrame>(() => {
    const piece = this.piece();
    const woven = this.woven();
    return {
      turn: this.turn(),
      kind: 'piece',
      slots: Array.from({ length: RIBBON }, (_, n) => {
        const shown = n < piece.length || (woven && piece.length > 0);
        return {
          key: `p${n + 1}`,
          place: n + 1,
          bead: shown ? piece[n % piece.length] : null,
          number: null,
          peg: shown ? 'full' : n === piece.length && !woven && !this.weaving() ? 'next' : 'open',
        };
      }),
      gapAfter: null,
      stairs: [],
      places: false,
      mirror: false,
      swap: null,
      pair: false,
      jumps: false,
      counted: null,
      light: false,
      piece: piece.length,
      stamp: this.weaving() ? 'stamping' : 'choose',
      clash: [],
      color: this.color(),
      cloth: [],
      solved: woven,
      golden: false,
      finale: woven,
      finished: false,
      timer: null,
      gone: false,
      mood: woven ? 'happy' : 'wait',
      miss: null,
      misses: 0,
      songs: this.songs(),
    };
  });
  protected readonly loadWorld: WorldLoader<WeaverFrame> = () =>
    import('./weaver-world').then((m) => m.WeaverWorld);
  protected readonly locked = computed(() => this.weaving());
  protected readonly pieceText = computed(() =>
    this.beads().length
      ? this.beads()
          .map((bead) => this.t(bead))
          .join(', ')
      : this.t('studioPieceEmpty'),
  );

  constructor() {
    effect((onCleanup) => {
      const box = this.sceneBox()?.nativeElement;
      if (!box || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(([entry]) => {
        if (entry)
          this.size.set({ width: entry.contentRect.width, height: entry.contentRect.height });
      });
      observer.observe(box);
      onCleanup(() => observer.disconnect());
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected t(key: WeaverMessageKey, values: Record<string, string | number> = {}) {
    return weaverText(this.i.locale(), key, values);
  }

  /** Any change to a woven ribbon starts it afresh, with the piece kept. */
  private change() {
    if (!this.woven()) return;
    this.woven.set(false);
    this.hung.set(false);
    this.turn.update((turn) => turn + 1);
  }

  protected add(bead: BeadId) {
    if (this.locked() || this.beads().length >= MAX_DESIGN) return;
    this.change();
    this.beads.update((beads) => [...beads, bead]);
    this.sounds.bead(bead);
  }
  protected remove() {
    if (this.locked() || !this.beads().length) return;
    this.change();
    this.beads.update((beads) => beads.slice(0, -1));
    this.sounds.play('tap');
  }
  protected clear() {
    if (this.locked()) return;
    this.change();
    this.beads.set([]);
    this.sounds.play('tap');
  }
  protected setMirror(mirror: boolean) {
    if (this.locked() || mirror === this.mirror()) return;
    this.change();
    this.mirror.set(mirror);
    this.sounds.play('tap');
  }
  protected setColor(color: number) {
    this.color.set(color);
    this.hung.set(false);
    this.sounds.play('tap');
  }

  protected weave() {
    const piece = this.piece();
    if (this.locked() || !piece.length) return;
    this.change();
    this.weaving.set(true);
    const copies = Math.ceil(RIBBON / piece.length);
    for (let copy = 0; copy < copies; copy++)
      this.sounds.play('stamp', copy, (copy + 0.62) * STAMP_SECONDS);
    clearTimeout(this.timer);
    this.timer = setTimeout(
      () => {
        this.woven.set(true);
        this.weaving.set(false);
        this.sounds.play('golden');
        // The ribbon plays its own tune once it is done.
        this.timer = setTimeout(() => {
          this.songs.update((songs) => songs + 1);
          this.sounds.song(Array.from({ length: RIBBON }, (_, n) => piece[n % piece.length]));
        }, 900);
      },
      (copies * STAMP_SECONDS + 0.25) * 1000,
    );
  }

  protected hang() {
    if (!this.woven() || this.hung()) return;
    const hung = this.scores.hang({
      beads: this.beads(),
      mirror: this.mirror(),
      color: this.color(),
    });
    this.hung.set(hung);
    if (hung) this.sounds.play('hang');
  }
}
