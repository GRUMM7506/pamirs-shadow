/** Реестр комнат мира и поиск по клеткам карты. */
import type { RoomDef } from './room';
import { ALL_ROOMS } from './rooms';

const byId = new Map<string, RoomDef>();
const byCell = new Map<string, RoomDef>();

function index(): void {
  if (byId.size) return;
  for (const r of ALL_ROOMS) {
    byId.set(r.id, r);
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) byCell.set(`${r.x + x},${r.y + y}`, r);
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
