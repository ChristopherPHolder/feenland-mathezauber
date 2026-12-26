import { Group, type Object3D } from 'three';
import type { Kit } from '../../../shared/three/toy-kit';
import { buildCreature, type Creature, type Mood } from '.';

/**
 * A place in the attack, in front or waiting in line: it wears one kind of creature after the
 * other. Each kind is modelled once and kept, so the next of its kind walks in at once.
 */
export class Attacker {
  readonly root = new Group();
  private readonly made = new Map<string, Creature>();
  private creature!: Creature;
  private name = '';

  constructor(
    private readonly kit: Kit,
    name: string,
    /** Height in metres. */
    public height: number,
    /** Rides on the creature's head: the plaster of one that comes back. */
    private readonly plaster: Object3D,
  ) {
    // It turns to its way first, then leans forward or back over its own feet.
    this.root.rotation.order = 'YXZ';
    this.wear(name);
  }

  wear(name: string) {
    if (name === this.name) return;
    this.name = name;
    let creature = this.made.get(name);
    if (!creature) {
      creature = buildCreature(this.kit, name);
      this.made.set(name, creature);
      this.root.add(creature.root);
    }
    for (const other of this.made.values()) other.root.visible = other === creature;
    creature.bandage.add(this.plaster);
    this.creature = creature;
  }

  act(mood: Mood) {
    this.creature.act(mood);
  }

  dispose() {
    for (const creature of this.made.values()) creature.dispose();
  }
}
