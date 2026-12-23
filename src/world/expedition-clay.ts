import { ASH_GATE, ASH_LAYOUT as A } from './ash-route';
import { CLAY_TRACE } from '../story/expedition-clay';
import { DYE_GATE, DYE_LAYOUT as D } from './dye-route';
import { build } from './expedition-build';
import type { EntDef, RoomDef } from './room';
import { CLAY_LAYOUT as C, CLAY_LIFT_GATE, CLAY_MASK, CLAY_ROOM, CLAY_WEST_GATE } from './clay-route';

type Box = [number, number, number, number];
type Span = [number, number, number];

export function makeClay(liftLink = false, gateLink = false, ashLink = false, dyeLink = false): RoomDef {
  const [ml, mr, my] = C.lift.clay, [gx, gt, gb] = C.gate.clay;
  const R = C.receiving, E = C.eastShaft;
  const openings: Box[] = [];
  const ents: EntDef[] = [
    { type: 'start', x: C.start[0], y: C.start[1] },
    { type: 'clayMatrix', x: C.matrix[0], y: C.matrix[1] },
    { type: 'sign', x: C.trace[0], y: C.trace[1], wall: true, clayInside: true, ...CLAY_TRACE },
  ];
  if (liftLink) {
    openings.push([ml, my, mr, my]);
    ents.push({ type: 'gate', x: ml, y: my, w: mr - ml + 1, h: 1, flag: CLAY_LIFT_GATE, style: 'stone' });
  }
  if (gateLink) {
    openings.push([gx, gt, gx, gb]);
    ents.push({ type: 'gate', x: gx, y: gt, w: 1, h: gb - gt + 1, flag: CLAY_WEST_GATE, style: 'stone' });
  }
  const [al, ar, ay] = A.clay.clay;
  if (ashLink) {
    openings.push([al, ay, ar, ay]);
    ents.push({ type: 'gate', x: al, y: ay, w: ar - al + 1, h: 1, flag: ASH_GATE, style: 'stone' });
    ents.push({ type: 'ashWorkbench', x: A.gloss[0], y: A.gloss[1] });
  }
  const [dl, dr, dy] = D.clay.clay, {span, treads, shoulder, lip} = D.clayShaft;
  if (dyeLink) {
    openings.push([dl, dy, dr, dy]);
    ents.push({ type: 'gate', x: dl, y: dy, w: dr - dl + 1, h: 1, flag: DYE_GATE, style: 'stone' });
  }
  const room = build(CLAY_ROOM, 'Лоток гончаров', -31, 7, [...CLAY_MASK], {
    piers: [[1, 88, 1]], sealBoundaries: true, openings,
    shafts: [[13, 3, 20, 15], [21, 3, 65, 10],
      [E.span[0], 11, E.span[1], E.floor - 1], [61, 20, 88, E.floor - 1],
      ...(ashLink ? [[al, 1, ar, 2] as Box] : []),
      // The descent uses the occupied east spine then turns back along the owned lower cell.
      // In particular the stone below the aligned Ash opening stays untouched.
      ...(dyeLink ? [[span[0],treads[0],span[1],shoulder[2]-1], [dl,40,span[0]-1,shoulder[2]-1],
        [dl,lip[2],dr,dy-1]] as Box[] : [])],
    steps: [
      ...R.mouthTreads.map((f): Span => [ml, mr, f]),
      ...R.shoulderTreads.map((f): Span => [R.landing[0], R.landing[1], f]),
      [...R.eastStep],
      ...(ashLink ? A.clayTreads.map((f): Span => [al, ar, f]) : []),
      ...E.treads.map((f): Span => [E.span[0], E.span[1], f]),
      ...(dyeLink ? [...treads.map((f): Span => [span[0],span[1],f]), [...lip] as Span] : []),
    ],
    blocks: [
      [21, 8, 25, 8], [21, 9, 21, 10],
      [26, 7, 26, 8], // The kiln cap is the normal route above the unmarked optional repair.
    ],
  }, ents, { zone: 'ruins', indoor: true, dark: .20, sceneryDensity: 0, platformRating: 4, puzzleRating: 2 });
  const [x, top, , bottom] = C.plug;
  for (let y = top; y <= bottom; y++) {
    const row = room.rows[y]!;
    room.rows[y] = row.slice(0, x) + '%' + row.slice(x + 1);
  }
  return room;
}
