import {
  Component,
  computed,
  ElementRef,
  inject,
  input,
  model,
  type Signal,
  signal,
  viewChildren,
} from '@angular/core';
import {
  asKind,
  Avatar,
  AVATAR_BOTTOMS,
  AVATAR_CAPES,
  AVATAR_DRAGONS,
  AVATAR_FIGURES,
  AVATAR_GLASSES,
  AVATAR_HAIRS,
  AVATAR_HATS,
  AVATAR_HELD,
  AVATAR_KINDS,
  AVATAR_TOPS,
  AVATAR_WINGS,
  type AvatarFigure,
  type AvatarShoes,
  type AvatarSpec,
  EYE_COLOURS,
  HAIR_COLOURS,
  OUTFIT_COLOURS,
  sameAvatar,
  SKIN_TONES,
  startingAvatar,
  surpriseAvatar,
} from '@feenland/ui';
import { LocaleService } from '../../../core/locale';
import { AvatarPictures } from '../../../shared/three/hero/avatar-pictures';
import type { AvatarFraming } from '../../../shared/three/hero/avatar-render';
import { ThreeStage, type WorldLoader } from '../../../shared/three/three-stage';
import { type AvatarMessageKey, avatarText } from './avatar-messages';
import { CreatorIcon, type CreatorIconKind } from './creator-icon';
import type { StandFocus, StandState } from './avatar-stand-world';

/** The shoes the avatar kit has: its legs come with boots, plain or with a leaf cuff. */
const KIT_SHOES: readonly AvatarShoes[] = ['boots', 'leafBoots'];

type Tab = 'who' | 'face' | 'hair' | 'top' | 'bottom' | 'shoes' | 'gear' | 'hat' | 'pet';

/** One answer: a picture card of the avatar wearing it, or a colour swatch. */
interface Choice {
  readonly id: string;
  readonly label: string;
  readonly checked: boolean;
  readonly change: Partial<AvatarSpec>;
  /** A swatch's colour. */
  readonly fill?: string;
  /** A card's avatar, and its 3D picture once drawn. */
  readonly look?: AvatarSpec;
  readonly picture?: Signal<string | null>;
  /** A card that shows its name under the picture. */
  readonly named?: boolean;
}

/** One question of a tab, as a group of radio buttons. */
interface Group {
  readonly id: string;
  readonly title: string;
  readonly style: 'cards' | 'swatches' | 'eyes';
  readonly choices: readonly Choice[];
}

const TABS: readonly { readonly id: Tab; readonly icon: CreatorIconKind }[] = [
  { id: 'who', icon: 'who' },
  { id: 'face', icon: 'face' },
  { id: 'hair', icon: 'hair' },
  { id: 'top', icon: 'top' },
  { id: 'bottom', icon: 'bottom' },
  { id: 'shoes', icon: 'shoes' },
  { id: 'gear', icon: 'gear' },
  { id: 'hat', icon: 'hat' },
  { id: 'pet', icon: 'wings' },
];
/** Where the stand's camera looks for each tab. */
const FOCUS: Readonly<Record<Tab, StandFocus>> = {
  who: 'full',
  face: 'face',
  hair: 'face',
  top: 'full',
  bottom: 'full',
  shoes: 'full',
  gear: 'full',
  hat: 'face',
  pet: 'full',
};
const loadWorld: WorldLoader<StandState> = () =>
  import('./avatar-stand-world').then((m) => m.AvatarStandWorld);
/**
 * The avatar as a girl or a boy: the kind's look for them (a girl fairy's petal dress, a boy
 * fairy's leaves) and its hairstyle, keeping the skin, eyes and the colours the child chose.
 */
function asFigure(spec: AvatarSpec, figure: AvatarFigure): AvatarSpec {
  const start = startingAvatar(figure, spec.kind);
  return {
    ...asKind({ ...spec, figure }, spec.kind),
    hair: start.hair,
    hat: start.hat,
    topColour: spec.topColour,
    capeColour: spec.capeColour,
  };
}
const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/**
 * The avatar creator: the child makes themselves as a fairy or a dragon rider, on a 3D stand
 * that turns, hops and laughs with every change (the flat portrait without WebGL). Tabs hold
 * the questions; each answer is a radio button, shown as a 3D picture of the child wearing it
 * or as a colour swatch. It fills the box it is given, with no scrolling: the stand on top (or
 * on the left when wider than tall), the tabs and the active tab's answers below it.
 */
@Component({
  selector: 'app-avatar-creator',
  imports: [ThreeStage, Avatar, CreatorIcon],
  templateUrl: './avatar-creator.html',
  styleUrls: ['./avatar-creator.css', './avatar-creator-sizes.css'],
})
export class AvatarCreator {
  readonly spec = model.required<AvatarSpec>();
  /** Keeps ids unique if two creators are ever on one page. */
  readonly idPrefix = input('avatar');

  protected readonly i = inject(LocaleService);
  private readonly pictures = inject(AvatarPictures);
  protected readonly loadWorld = loadWorld;
  protected readonly tab = signal<Tab>('who');
  protected readonly tabs = computed(() => {
    const rider = this.spec().kind === 'rider';
    return TABS.map((entry) => ({
      ...entry,
      icon: entry.id === 'pet' && rider ? ('dragon' as const) : entry.icon,
      label: this.a(
        entry.id === 'pet'
          ? rider
            ? 'tabDragon'
            : 'tabWings'
          : (`tab${capital(entry.id)}` as AvatarMessageKey),
      ),
    }));
  });
  private readonly hop = signal(0);
  private readonly spin = signal(0);
  private dragFrom: number | null = null;
  protected readonly world = computed<StandState>(() => {
    const tab = this.tab();
    const fairy = this.spec().kind === 'fairy';
    return {
      spec: this.spec(),
      hop: this.hop(),
      spin: this.spin(),
      focus: tab === 'pet' ? (fairy ? 'back' : 'dragon') : FOCUS[tab],
    };
  });
  protected readonly groups = computed<readonly Group[]>(() =>
    this.groupsFor(this.tab(), this.spec()),
  );
  private readonly tabButtons = viewChildren<ElementRef<HTMLButtonElement>>('tabButton');

  protected a(key: AvatarMessageKey, values: Record<string, string> = {}): string {
    return avatarText(this.i.locale(), key, values);
  }

  protected id(part: string): string {
    return `${this.idPrefix()}-${part}`;
  }

  /** Puts an answer on: the stand hops and laughs. */
  protected choose(change: Partial<AvatarSpec>) {
    this.spec.update((spec) => ({ ...spec, ...change }));
    this.hop.update((hop) => hop + 1);
  }

  /** A new look that keeps who they are: fairy or rider, girl or boy. */
  protected surprise() {
    const now = this.spec();
    let next = surpriseAvatar(now, Math.random);
    for (let tries = 0; tries < 5 && sameAvatar(next, now); tries++)
      next = surpriseAvatar(now, Math.random);
    this.choose(next);
  }

  protected chooseTab(tab: Tab) {
    this.tab.set(tab);
  }

  /** Tabs follow the ARIA pattern: arrows, Home and End move and select at once. */
  protected tabKey(event: KeyboardEvent, index: number) {
    const last = TABS.length - 1;
    const moves: Record<string, number> = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowDown: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      ArrowUp: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    };
    const target = moves[event.key];
    if (target === undefined) return;
    event.preventDefault();
    this.chooseTab(TABS[target]!.id);
    this.tabButtons()[target]?.nativeElement.focus();
  }

  /** Dragging across the stand turns it; the buttons on top of it keep their taps. */
  protected dragStart(event: PointerEvent) {
    if ((event.target as Element).closest('button')) return;
    this.dragFrom = event.clientX;
    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
  }
  protected dragMove(event: PointerEvent) {
    if (this.dragFrom === null) return;
    const from = this.dragFrom;
    this.spin.update((spin) => spin + (event.clientX - from) * 0.012);
    this.dragFrom = event.clientX;
  }
  protected dragEnd() {
    this.dragFrom = null;
  }
  /** An eighth of a turn per tap, the button alternative to dragging. */
  protected turn(direction: -1 | 1) {
    this.spin.update((spin) => spin + (direction * Math.PI) / 4);
  }

  private groupsFor(tab: Tab, spec: AvatarSpec): readonly Group[] {
    const rider = spec.kind === 'rider';
    switch (tab) {
      case 'who':
        return [
          this.cards(
            'kind',
            'kindTitle',
            AVATAR_KINDS.map((kind) => ({
              id: kind,
              key: `kind${capital(kind)}` as AvatarMessageKey,
              checked: spec.kind === kind,
              change: kind === spec.kind ? {} : asKind(spec, kind),
            })),
            'body',
            true,
          ),
          this.cards(
            'figure',
            'figureTitle',
            AVATAR_FIGURES.map((figure) => ({
              id: figure,
              key: `figure${capital(figure)}` as AvatarMessageKey,
              checked: spec.figure === figure,
              change: figure === spec.figure ? {} : asFigure(spec, figure),
            })),
            'head',
            true,
          ),
        ];
      case 'face':
        return [
          this.swatches(
            'skin',
            'skinTitle',
            SKIN_TONES.map((skin, index) => ({
              fill: skin,
              label: this.a('skin', { n: String(index + 1) }),
              change: { skin },
            })),
          ),
          {
            ...this.swatches(
              'eyes',
              'eyesTitle',
              Object.entries(EYE_COLOURS).map(([name, eyes]) => ({
                fill: eyes,
                label: this.a(`eye${capital(name)}` as AvatarMessageKey),
                change: { eyes },
              })),
            ),
            style: 'eyes',
          },
          this.cards(
            'freckles',
            'frecklesTitle',
            [true, false].map((freckles) => ({
              id: String(freckles),
              key: freckles ? 'frecklesOn' : 'frecklesOff',
              checked: spec.freckles === freckles,
              change: { freckles },
            })),
            'head',
          ),
          this.cards(
            'glasses',
            'glassesTitle',
            AVATAR_GLASSES.map((glasses) => ({
              id: glasses,
              key: `glasses${capital(glasses)}` as AvatarMessageKey,
              checked: spec.glasses === glasses,
              change: { glasses },
            })),
            'head',
          ),
        ];
      case 'hair':
        return [
          this.cards(
            'hair',
            'hairTitle',
            AVATAR_HAIRS.map((hair) => ({
              id: hair,
              key: `hair${capital(hair)}` as AvatarMessageKey,
              checked: spec.hair === hair,
              change: { hair },
            })),
            'head',
          ),
          this.swatches(
            'hair-colour',
            'hairColourTitle',
            Object.entries(HAIR_COLOURS).map(([name, hairColour]) => ({
              fill: hairColour,
              label: this.a(`hairColour${capital(name)}` as AvatarMessageKey),
              change: { hairColour },
            })),
          ),
        ];
      case 'top':
        return [
          this.cards(
            'top',
            'topTitle',
            AVATAR_TOPS.map((top) => ({
              id: top,
              key: `top${capital(top)}` as AvatarMessageKey,
              checked: spec.top === top,
              change: { top },
            })),
            'torso',
          ),
          this.colours('top-colour', 'topColourTitle', (topColour) => ({ topColour })),
        ];
      case 'bottom':
        return [
          this.cards(
            'bottom',
            'bottomTitle',
            AVATAR_BOTTOMS.map((bottom) => ({
              id: bottom,
              key: `bottom${capital(bottom)}` as AvatarMessageKey,
              checked: spec.bottom === bottom,
              change: { bottom },
            })),
            'legs',
          ),
          this.colours('bottom-colour', 'bottomColourTitle', (bottomColour) => ({ bottomColour })),
        ];
      case 'shoes':
        return [
          this.cards(
            'shoes',
            'shoesTitle',
            KIT_SHOES.map((shoes) => ({
              id: shoes,
              key: `shoes${capital(shoes)}` as AvatarMessageKey,
              // An avatar saved with trainers or slippers wears the plain boots.
              checked: (spec.shoes === 'leafBoots') === (shoes === 'leafBoots'),
              change: { shoes },
            })),
            'feet',
          ),
          this.colours('shoes-colour', 'shoesColourTitle', (shoesColour) => ({ shoesColour })),
        ];
      case 'gear':
        return [
          this.cards(
            'cape',
            'capeTitle',
            AVATAR_CAPES.map((cape) => ({
              id: cape,
              key: `cape${capital(cape)}` as AvatarMessageKey,
              checked: spec.cape === cape,
              change: { cape },
            })),
            'back',
          ),
          this.colours('cape-colour', 'capeColourTitle', (capeColour) => ({ capeColour })),
          this.cards(
            'gear',
            'gearTitle',
            [true, false].map((gear) => ({
              id: String(gear),
              key: gear ? 'gearOn' : 'gearOff',
              checked: spec.gear === gear,
              change: { gear },
            })),
            'torso',
          ),
          this.cards(
            'held',
            'heldTitle',
            AVATAR_HELD.map((held) => ({
              id: held,
              key: `held${capital(held)}` as AvatarMessageKey,
              checked: spec.held === held,
              change: { held },
            })),
            'torso',
          ),
        ];
      case 'hat':
        return [
          this.cards(
            'hat',
            'hatTitle',
            AVATAR_HATS.map((hat) => ({
              id: hat,
              key: `hat${capital(hat)}` as AvatarMessageKey,
              checked: spec.hat === hat,
              change: { hat },
            })),
            'head',
          ),
        ];
      case 'pet':
        return rider
          ? [
              this.cards(
                'dragon',
                'dragonTitle',
                AVATAR_DRAGONS.map((dragon) => ({
                  id: dragon,
                  key: `dragon${capital(dragon)}` as AvatarMessageKey,
                  checked: spec.dragon === dragon,
                  change: { dragon },
                })),
                // The dragon on its own, big enough to tell the families apart.
                'buddy',
              ),
              this.colours('dragon-colour', 'dragonColourTitle', (dragonColour) => ({
                dragonColour,
              })),
            ]
          : [
              this.cards(
                'wings',
                'wingsTitle',
                AVATAR_WINGS.map((wings) => ({
                  id: wings,
                  key: `wings${capital(wings)}` as AvatarMessageKey,
                  checked: spec.wings === wings,
                  change: { wings },
                })),
                'back',
              ),
              this.colours('wing-colour', 'wingColourTitle', (wingColour) => ({ wingColour })),
            ];
    }
  }

  /** Picture cards: the child as they would look with each answer, drawn in `framing`. */
  private cards(
    id: string,
    title: AvatarMessageKey,
    answers: readonly {
      id: string;
      key: AvatarMessageKey;
      checked: boolean;
      change: Partial<AvatarSpec>;
    }[],
    framing: AvatarFraming,
    named = false,
  ): Group {
    const spec = this.spec();
    return {
      id,
      title: this.a(title),
      style: 'cards',
      choices: answers.map((answer) => {
        const look = { ...spec, ...answer.change };
        return {
          id: answer.id,
          label: this.a(answer.key),
          checked: answer.checked,
          change: answer.change,
          look,
          picture: this.pictures.picture(look, framing),
          named,
        };
      }),
    };
  }

  /** Colour swatches for one part; the one it has now is ticked. */
  private swatches(
    id: string,
    title: AvatarMessageKey,
    answers: readonly { fill: string; label: string; change: Partial<AvatarSpec> }[],
  ): Group {
    const spec = this.spec();
    return {
      id,
      title: this.a(title),
      style: 'swatches',
      choices: answers.map((answer) => ({
        id: answer.fill,
        label: answer.label,
        fill: answer.fill,
        change: answer.change,
        checked: Object.entries(answer.change).every(
          ([part, value]) => spec[part as keyof AvatarSpec] === value,
        ),
      })),
    };
  }

  /** The clothes colours as swatches, `change` saying which part they paint. */
  private colours(
    id: string,
    title: AvatarMessageKey,
    change: (colour: string) => Partial<AvatarSpec>,
  ): Group {
    return this.swatches(
      id,
      title,
      Object.entries(OUTFIT_COLOURS).map(([name, colour]) => ({
        fill: colour,
        label: this.a(`colour${capital(name)}` as AvatarMessageKey),
        change: change(colour),
      })),
    );
  }
}
