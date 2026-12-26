/** Something written on the globe: `turn` points to a mark that is round the corner. */
export interface Label {
  readonly key: string;
  readonly text: string;
  readonly kind: 'name' | 'tip' | 'miss' | 'edge' | 'goal' | 'grid' | 'ring';
  readonly x: number;
  readonly y: number;
  readonly turn: number | null;
  readonly fade: number;
}

/** Roughly the box a label takes; `least` is the shorter side of the board. */
const boxOf = ({ kind, text }: Label, least: number) => {
  const size =
    kind === 'edge'
      ? 26
      : kind === 'tip'
        ? Math.max(15, Math.min(25, least * 0.044))
        : Math.max(12, Math.min(19, least * 0.033));
  return kind === 'edge'
    ? { wide: 38, high: 38 }
    : { wide: Math.max(size * 1.2, text.length * size * 0.56) + 22, high: size * 1.15 + 11 };
};

/**
 * Pushes the marks of the travel guide apart where neighbours would cover each other, up and down
 * only, so that each stays at its place on the map. Everything else gives way to them.
 */
export function apart(labels: readonly Label[], least: number): readonly Label[] {
  const placed: { label: Label; wide: number; high: number }[] = [];
  const marks = labels.filter(({ kind }) => kind === 'tip').sort((a, b) => a.y - b.y);
  for (const label of marks) {
    const box = boxOf(label, least);
    let { y } = label;
    for (const other of placed)
      if (
        Math.abs(other.label.x - label.x) < (other.wide + box.wide) / 2 &&
        y - other.label.y < (other.high + box.high) / 2
      )
        y = other.label.y + (other.high + box.high) / 2;
    placed.push({ label: { ...label, y }, ...box });
  }
  const moved = new Map(placed.map(({ label }) => [label.key, label]));
  return labels.flatMap((label) => {
    const mark = moved.get(label.key);
    if (mark) return [mark];
    if (label.kind !== 'miss') return [label];
    const box = boxOf(label, least);
    const covered = placed.some(
      (other) =>
        Math.abs(other.label.x - label.x) < (other.wide + box.wide) / 2 &&
        Math.abs(other.label.y - label.y) < (other.high + box.high) / 2,
    );
    return covered ? [] : [label];
  });
}
