import { DYE_GATE, DYE_LAYOUT as D, DYE_MASK, DYE_ROOM } from './dye-route';
import { build } from './expedition-build';
import type { EntDef, RoomDef } from './room';

type Box = [number, number, number, number];
type Span = [number, number, number];

export function makeDye(clayLink = false, insideLink = false): RoomDef {
  const [left, right, y] = D.clay.dye, [east, top, bottom] = D.inside.dye;
  const openings: Box[] = [];
  const ents: EntDef[] = [
    { type: 'start', x: D.start[0], y: D.start[1] },
    { type: 'dyeTable', x: D.frame[0], y: D.frame[1] },
  ];
  if (clayLink) {
    openings.push([left, y, right, y]);
    ents.push({ type: 'gate', x: left, y, w: right - left + 1, h: 1, flag: DYE_GATE, style: 'stone' });
  }
  if (insideLink) {
    openings.push([east, top, east, bottom]);
    ents.push({ type: 'gate', x: east, y: top, w: 1, h: bottom - top + 1, flag: DYE_GATE, style: 'stone' });
  }
  return build(DYE_ROOM, 'Стол красильщика', -30, 10, [...DYE_MASK], {
    piers: [[1, 58, 1]], sealBoundaries: true, openings,
    shafts: [[9,4,58,D.floor-1], ...(clayLink ? [[left,1,right,3] as Box] : [])],
    steps: clayLink ? D.roofTreads.map((f): Span => [left, right, f]) : [],
  }, ents, { zone: 'ruins', indoor: true, dark: .22, sceneryDensity: 0, platformRating: 3, puzzleRating: 2 });
}
