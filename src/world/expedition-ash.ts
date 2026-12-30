import { ASH_GATE, ASH_LAYOUT as A, ASH_MASK, ASH_ROOM } from './ash-route';
import { build } from './expedition-build';
import type { EntDef, RoomDef } from './room';

type Box = [number, number, number, number];
type Span = [number, number, number];

export function makeAsh(clayLink = false): RoomDef {
  const [left, right, y] = A.clay.ash;
  const { span, treads, landing } = A.shaft;
  const openings: Box[] = [];
  const ents: EntDef[] = [
    { type: 'start', x: A.start[0], y: A.start[1] },
    { type: 'ashSamples', x: A.charred[0], y: A.charred[1] },
  ];
  if (clayLink) {
    openings.push([left, y, right, y]);
    ents.push({ type: 'gate', x: left, y, w: right - left + 1, h: 1, flag: ASH_GATE, style: 'stone' });
  }
  return build(ASH_ROOM, 'Зольная', -30, 5, [...ASH_MASK], {
    piers: [[1, 58, 1]], sealBoundaries: true, openings,
    shafts: [
      [span[0], 6, span[1], y - 1],
      [landing[0], 25, landing[1], landing[2] - 1],
      ...Object.values(A.upper).map(([a, z, f]): Box => [a, 4, z, f - 1]),
    ],
    steps: treads.map((f): Span => [span[0], span[1], f]),
  }, ents, { zone: 'ruins', indoor: true, dark: .18, sceneryDensity: 0, platformRating: 4, puzzleRating: 2 });
}
