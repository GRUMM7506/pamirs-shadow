/** Build a separate editor pack, never the draft or the published expedition. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { boundaries, CELL_H, CELL_W, checkRoomShape, type RoomDef } from '../../src/world/room';

process.env.PAMIR_WORLD = 'expedition';
const { checkPack, emptyPack, readPack } = await import('../../src/mod/pack');
const { EXPEDITION } = await import('../../src/world/expedition');
const { rooms } = JSON.parse(readFileSync('docs/WORLD_4_EXPEDITION.json', 'utf8')) as {
  rooms: (Pick<RoomDef, 'id' | 'zone' | 'name' | 'x' | 'y' | 'w' | 'h'> & { shape: string[] })[];
};
const pack = emptyPack();
pack.title = 'Экспедиция · макет регионов';
pack.note = 'Только для редактора. Двери запечатаны. Игровые комнаты в набор не входят.';
const built = new Set(EXPEDITION.map(r => r.id));
const totals = new Map<string, number>();
for (const { id, zone, name, x, y, w, h, shape } of rooms) {
  if (zone === 'city' || built.has(id)) continue;
  if (pack.rooms[id]) throw new Error('Duplicate room ' + id);
  const room: RoomDef = {
    id, zone, name, x, y, w, h, footprint: shape, rows: [], ents: [],
    note: 'Макет региона. Выходы и игровые объекты ещё не расставлены.',
  };
  const grid = Array.from({ length: h * CELL_H }, (_, j) =>
    Array.from({ length: w * CELL_W }, (_, i) =>
      shape[Math.floor(j / CELL_H)][Math.floor(i / CELL_W)] === '1' ? '.' : '#'));
  // Seal even concave elbows. No exit, item, save point or ability is invented.
  for (const b of boundaries(room)) for (let i = 0; i < b.length; i++) {
    grid[b.y + (b.dx ? i : 0)][b.x + (b.dy ? i : 0)] = '#';
  }
  room.rows = grid.map(row => row.join(''));
  const errors = checkRoomShape(room);
  if (errors.length) throw new Error(errors.join('\n'));
  pack.rooms[id] = room;
  totals.set(zone, (totals.get(zone) ?? 0) + 1);
}
const output = JSON.stringify(pack);
const decoded = readPack(JSON.parse(output));
if (!decoded || Object.keys(decoded.rooms).length !== Object.keys(pack.rooms).length)
  throw new Error('Editor pack round trip lost rooms');
const issues = checkPack(decoded);
if (issues.length) throw new Error(JSON.stringify(issues.slice(0, 5)));
const dir = resolve('.cache/world4');
mkdirSync(dir, { recursive: true });
writeFileSync(resolve(dir, 'region-shells.json'), output + '\n');
console.log(Object.keys(pack.rooms).length, Object.fromEntries(totals));
