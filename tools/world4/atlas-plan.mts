import { readFileSync, writeFileSync } from 'node:fs';
import type { RoomDef } from '../../src/world/room';

type Plan = Pick<RoomDef, 'id' | 'zone' | 'name' | 'x' | 'y'> & {
  shape: string[];
  doors: { side: 'l'|'r'|'u'|'d'; at: [number, number]; to: string }[];
};
const { rooms } = JSON.parse(readFileSync('docs/WORLD_4_EXPEDITION.json', 'utf8')) as { rooms: Plan[] };
// Keep the archived tiles, unused scripts and quest spoilers out of the client.
const compact = rooms.map(({ id, name, zone, x, y, shape, doors }) => ({
  id, name, zone, x, y, shape, doors: doors.map(({side, at, to}) => [side, ...at, to]),
}));
writeFileSync('src/world/atlas-plan.json', '[\n' + compact.map(r => JSON.stringify(r)).join(',\n') + '\n]\n');
