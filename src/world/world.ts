/** Реестр комнат мира и поиск по клеткам карты. */
import { ownsCell, type RoomDef } from './room';
import { ALL_ROOMS } from './rooms';

export let worldRevision = 0;
const byId = new Map<string, RoomDef>();
const byCell = new Map<string, RoomDef>();

function index(): void {
  if (byId.size) return;
  for (const r of ALL_ROOMS) {
    byId.set(r.id, r);
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) if (ownsCell(r,x,y)) byCell.set(`${r.x + x},${r.y + y}`, r);
  }
}

export function getRoom(id: string): RoomDef | undefined {
  index();
  return byId.get(id);
}

export function roomAtCell(cx: number, cy: number): RoomDef | undefined {
  index();
  return byCell.get(`${cx},${cy}`);
}

export function allRooms(): readonly RoomDef[] {
  return ALL_ROOMS;
}

/**
 * Заменить комнату с таким id или добавить новую (набор игры, до старта).
 * Указатели пересобираются при следующем обращении.
 */
export function putRoom(def: RoomDef): void {
  worldRevision++;
  const i = ALL_ROOMS.findIndex((r) => r.id === def.id);
  if (i >= 0) ALL_ROOMS[i] = def;
  else ALL_ROOMS.push(def);
  byId.clear();
  byCell.clear();
}
