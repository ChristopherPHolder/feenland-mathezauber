import {
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
} from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { LocaleService } from '../../core/locale';
import {
  BrickId,
  canTap,
  isMissing,
  sameBrick,
  valueOf,
  Wall,
  WALLS_PER_WORLD,
} from './number-wall';
import { hasBrick, WallMarks } from './wall-frame';
import { brickLabel } from './wall-label';
import { WallKey, wallText } from './wall-text';
import { WallTroll } from './wall-troll';
/**
 * The castle scene: bricks, the dragon, the growing towers, and the troll marching down the
 * road that ends at the wall. Every head-butt leaves a crack; the third tumbles the wall.
 */
@Component({
  selector: 'app-wall-scene',
  imports: [NgOptimizedImage, WallTroll],
  templateUrl: './wall-scene.html',
  styleUrls: ['./wall-scene.css', './wall-scene-kinds.css', './wall-scene-motion.css'],
  host: {
    '[class.celebrating]': 'built()',
    '[class.three-rows]': 'wall().rows.length === 3',
    '[class.four-rows]': 'wall().rows.length === 4',
    '[class.five-rows]': 'wall().rows.length === 5',
    '[class.is-times]': '!!marks()?.times',
    '[class.has-hat]': '!!marks()?.crown || marks()?.wish !== undefined',
    '[style.--cols]': 'wall().rows[0]?.length ?? 2',
    // Towers grow on the same scale whether a level has four walls or eight.
    '[style.--built]': '(wallsDone() * 5) / total()',
    '[style.--p]': 'trollProgress() ?? 0',
    '[class.danger]': 'danger()',
    '[class.combo]': 'combo()',
    '[class.is-hinting]': 'hinting()',
  },
})
export class WallScene {
  readonly wall = input.required<Wall>();
  readonly filled = input<readonly BrickId[]>([]);
  readonly golden = input<readonly BrickId[]>([]);
  readonly selected = input<BrickId | undefined>(undefined);
  readonly justFilled = input<BrickId | undefined>(undefined);
  readonly entry = input('');
  /** What this kind of wall shows besides its numbers. */
  readonly marks = input<WallMarks | undefined>(undefined);
  readonly wobbling = input(false);
  readonly built = input(false);
  readonly wallsDone = input(0);
  /** Walls in this run; the flag goes up when the last one stands. */
  readonly total = input(WALLS_PER_WORLD);
  readonly trollProgress = input<number | undefined>(undefined);
  readonly trollAsleep = input(false);
  /** The share of the stardust nap still to come (1 = just fell asleep). */
  readonly sleepLeft = input(0);
  readonly trollBump = input(false);
  /** Head-butts the wall has taken so far; each one leaves a crack. */
  readonly cracks = input(0);
  readonly crumbled = input(false);
  readonly combo = input(false);
  /** The child has missed this brick twice: the pair to add pulses harder. */
  readonly hinting = input(false);
  readonly select = output<BrickId>();
  protected readonly i = inject(LocaleService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  constructor() {
    // The dragon flies from its perch to the brick that was just placed: measure the trip once
    // the brick is on screen and hand it to the dive animation as two custom properties.
    afterRenderEffect({
      write: () => {
        const brick = this.justFilled();
        const root = this.host.nativeElement;
        const dragon = root.querySelector<HTMLElement>('.dragon');
        const target =
          brick && root.querySelector(`.brick[data-row="${brick.row}"][data-col="${brick.col}"]`);
        if (!dragon || !target) return;
        const from = dragon.getBoundingClientRect();
        const to = target.getBoundingClientRect();
        // The new brick is still dropping in, so its row tells where it will land.
        const row = (target.parentElement ?? target).getBoundingClientRect();
        // Her wand is on the right of the picture: land its tip on the brick's top left.
        const x = to.left + to.width * 0.25 - (from.left + from.width * 0.86);
        const y = row.top + row.height * 0.15 - (from.top + from.height * 0.32);
        dragon.style.setProperty('--fly-x', `${Math.round(x)}px`);
        dragon.style.setProperty('--fly-y', `${Math.round(y)}px`);
      },
    });
  }

  /** The wall from the top row down, each brick with everything its picture needs. */
  protected readonly rows = computed(() => {
    const wall = this.wall();
    return wall.rows
      .map((row, rowIndex) => ({
        rowIndex,
        cells: row.map((_, col) => this.cell(wall, { row: rowIndex, col })),
      }))
      .reverse();
  });
  protected readonly confetti = ['✦', '★', '✦', '✧', '★', '✦'];
  protected readonly gems = [0, 1, 2];
  /** The sparkle burst that puts the troll to sleep when stardust lands on him. */
  protected readonly frost = ['✨', '❄️', '✨', '⭐', '❄️', '✨', '⭐', '✨'];
  protected readonly crackList = computed(() => [1, 2].slice(0, Math.min(2, this.cracks())));
  private cell(wall: Wall, brick: BrickId) {
    const marks = this.marks();
    const taps = marks?.taps ?? 'gaps';
    const filled = hasBrick(this.filled(), brick);
    const gap = isMissing(wall, brick) && !filled;
    const selected = this.selected();
    const picked =
      (!!selected && sameBrick(selected, brick)) || hasBrick(marks?.picked ?? [], brick);
    const just = this.justFilled();
    return {
      brick,
      gap,
      filled,
      picked,
      tap: canTap(taps, brick, gap),
      loose: taps === 'bottom' && brick.row === 0,
      /** A toggle picks a gap or a loose brick; a wrong brick is simply tapped. */
      pressed: taps === 'all' ? null : picked,
      golden: hasBrick(this.golden(), brick),
      lit: hasBrick(marks?.lit ?? [], brick),
      twin: hasBrick(marks?.twins ?? [], brick),
      shaking: this.wobbling() && hasBrick(marks?.shaking ?? [], brick),
      crown: !!marks?.crown && brick.row === wall.rows.length - 1,
      sparkle: !!just && sameBrick(just, brick),
      /** The sign in the mortar to its left. */
      sign: marks?.signs.find(({ row, col }) => row === brick.row && col + 1 === brick.col),
      text: gap ? (picked && this.entry()) || '?' : this.i.format(valueOf(wall, brick)),
      label: brickLabel(this.i, wall, brick, taps, { gap, entry: picked ? this.entry() : '' }),
    };
  }
  protected readonly trollPercent = computed(() => Math.round((this.trollProgress() ?? 0) * 100));
  /** The troll is nearly at the wall and awake. */
  protected readonly danger = computed(
    () => (this.trollProgress() ?? 0) > 0.7 && !this.trollAsleep(),
  );
  protected t(key: WallKey, params?: Record<string, string | number>) {
    return wallText(this.i, key, params);
  }
}
