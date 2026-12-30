import { build } from './expedition-build';
import type { EntDef, RoomDef } from './room';
import { TUGAI_NET_LAYOUT as N } from './net-route';
import { WAVES_GATE, WAVES_LAYOUT as L, WAVES_MASK, WAVES_ROOM } from './waves-route';

type Box = [number, number, number, number];
type Span = [number, number, number];

export function makeTugaiWaves(spoorLink = false,netLink = false): RoomDef {
  const [x, top, bottom] = L.spoor.waves;
  const U = L.underpass;
  const openings: Box[] = spoorLink ? [[x, top, x, bottom]] : [];
  const [nl,nr,ny]=N.waves;
  if(netLink)openings.push([nl,ny,nr,ny]);
  const ents: EntDef[] = [
    { type: 'start', x: L.start[0], y: L.start[1] },
    { type: 'tugaiWaves', x: L.gong[0], y: L.gong[1] },
  ];
  if (spoorLink) ents.push({ type: 'gate', x, y: top, w: 1, h: bottom - top + 1, style: 'shutter', flag: WAVES_GATE });
  return build(WAVES_ROOM, 'Двор загонщиков', 8, 18, [...WAVES_MASK], {
    piers: [[1, 88, 1]], sealBoundaries: true, openings,
    shafts: [
      [28, 4, 88, 10],
      ...(netLink?[[13,1,18,4],[19,2,21,7],[22,4,27,10]] as Box[]:[]),
      [U.west[0], 11, U.west[1], U.floor - 1],
      [U.east[0], 11, U.east[1], U.floor - 1],
      [U.west[0], 18, U.east[1], U.floor - 1],
    ],
    steps: [
      [...L.refuge], [...U.bridge],
      ...(netLink?[[13,16,3]] as Span[]:[]),
      ...[U.west, U.east].flatMap(([a, z]) => U.treads.map((f): Span => [a, z, f])),
    ],
    blocks: [[65, 22, 67, 22], [79, 22, 81, 22]],
    water: [[...U.wet]],
  }, ents, { zone: 'tugai', indoor: false, dark: .08, sceneryDensity: 0, platformRating: 5, puzzleRating: 2 });
}
