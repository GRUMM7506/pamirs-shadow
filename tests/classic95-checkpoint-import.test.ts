import { describe, expect, it } from 'vitest';
import { MOVE, TILE } from '../src/config';
import { ALL_ROOMS as CLASSIC95 } from '../src/world/classic95';
import { EXPEDITION } from '../src/world/expedition';
import { INTERIM_CLASSIC169 } from '../src/world/rooms/archive169';
import { CELL_H, CELL_W, parseRoom, type RoomDef } from '../src/world/room';
import { restoreClassicCheckpoint, retiredRoom, saveRoomBounds, type CheckpointWorld } from '../src/game/classic-checkpoint';
import { loadSlot, newSave, serialize, slotSnapshot, writeSlot, type Storage } from '../src/game/save';
import { decodeBundle, encodeBundle, readSaveFile, type Bundle } from '../src/game/transfer';

const world = (rooms: readonly RoomDef[], classic95: boolean): CheckpointWorld => {
  const byId = new Map(rooms.map(r => [r.id, r]));
  return { classic95, lookup: (id: string) => byId.get(id) };
};
const live = world(CLASSIC95, true), interim = world(INTERIM_CLASSIC169, false), expedition = world(EXPEDITION, false);
const lookup95 = (id: string) => saveRoomBounds(id, live);
const old = () => ({ ...newSave(), room: 'k_sharif_arch', saveId: 'k_sharif_arch', coins: 87, flags: { 'q:arch-history': 1 },
  collected: ['secret:k_sharif_arch:4,27'], visited: ['c_roof', 'k_sharif_arch'], dropped: { room: 'k_sharif_arch', x: 40, y: 120, amount: 13 } });

class Memory implements Storage {
  items = new Map<string, string>();
  getItem(k: string) { return this.items.get(k) ?? null; }
  setItem(k: string, v: string) { this.items.set(k, v); }
  removeItem(k: string) { this.items.delete(k); }
}

describe('Production Classic 95, Expedition 292 and the interim address book are distinct', () => {
  it('all original 95 are real; each of the 74 other interim room IDs has an accurately sized archive and a physical classic samovar', () => {
    expect(CLASSIC95).toHaveLength(95); expect(INTERIM_CLASSIC169).toHaveLength(169); expect(EXPEDITION).toHaveLength(292);
    expect(live.lookup('c_dispatch_room')).toBeUndefined(); expect(interim.lookup('c_dispatch_room')).toBeDefined();
    const absent = INTERIM_CLASSIC169.filter(r => !live.lookup(r.id));
    expect(absent).toHaveLength(74);
    for (const r of absent) {
      const fallback = retiredRoom(r.id, live);
      expect(fallback, r.id).toBeDefined();
      expect(lookup95(r.id), r.id).toEqual({ w: r.w, h: r.h });
      const dst = live.lookup(fallback![0])!; const room = parseRoom(dst);
      const station = room.ents.find(e => e.type === 'save')!;
      expect(station, `${r.id} -> ${dst.id}`).toBeDefined();
      const x = station.x * TILE + TILE / 2 - MOVE.hitboxW / 2, y = (station.y + 1) * TILE - MOVE.hitboxH;
      expect(room.map.solidRect(x, y, MOVE.hitboxW, MOVE.hitboxH), `${r.id} -> ${dst.id}`).toBe(false);
      const s = {...newSave(), room:r.id, saveId:r.id};
      expect(restoreClassicCheckpoint(s, live),r.id).toBe(true); expect(s.room,r.id).toBe(dst.id);
      expect(s.archivedCheckpoint).toEqual({room:r.id,saveId:r.id});
    }
    for(const r of CLASSIC95) {
      expect(interim.lookup(r.id),r.id).toBeDefined(); expect(retiredRoom(r.id,live)).toBeUndefined();
      const s={...newSave(),room:r.id}; expect(restoreClassicCheckpoint(s,live),r.id).toBe(false);
    }
    expect(retiredRoom('unknown-foreign-room',live)).toBeUndefined();
  });

  it('a real old Sharif samovar restores in memory only; normal save/reload keeps coins, death drop, flags, slot and ghost siblings', () => {
    expect(parseRoom(interim.lookup('k_sharif_arch')!).ents.some(e=>e.type==='save')).toBe(true);
    const s=old(), st=new Memory();
    expect(writeSlot(0,s,st)).toBe(true); expect(writeSlot(1,{...newSave(),coins:191},st)).toBe(true);
    st.setItem('pamir_shadow_trail_0','trail0'); st.setItem('pamir_shadow_trail_1','trail1'); st.setItem('expedition4:pamir_shadow_slot_0','separate Expedition slot');
    const bytes=slotSnapshot(0,st), sibling=slotSnapshot(1,st), kept=[...st.items];
    const read=loadSlot(0,st)!; expect(restoreClassicCheckpoint(read,live)).toBe(true);
    const expected={...s,room:'k_entry',saveId:read.saveId,archivedCheckpoint:{room:'k_sharif_arch',saveId:'k_sharif_arch'}};
    expect(read).toEqual(expected); expect([...st.items]).toEqual(kept);
    expect(slotSnapshot(0,st)).toEqual(bytes); expect(writeSlot(0,read,st)).toBe(true);
    const again=loadSlot(0,st)!; expect(restoreClassicCheckpoint(again,live)).toBe(false); expect(again).toEqual(expected);
    expect(slotSnapshot(1,st)).toEqual(sibling); expect(st.getItem('pamir_shadow_trail_0')).toBe('trail0');
    expect(st.getItem('expedition4:pamir_shadow_slot_0')).toBe('separate Expedition slot');
    const earlier={...s,archivedCheckpoint:{room:'c_dispatch_room',saveId:'prev'}};
    expect(restoreClassicCheckpoint(earlier,live)).toBe(true); expect(earlier.archivedCheckpoint).toEqual({room:'c_dispatch_room',saveId:'prev'});
    for(const other of [interim, expedition]) {
      const actual=old(); expect(retiredRoom(actual.room,other)).toBeUndefined(); expect(other.lookup(actual.room)).toBeDefined();
      expect(restoreClassicCheckpoint(actual,other)).toBe(false); expect(actual).toEqual(old());
    }
  });

  it('JSON, compressed and uncompressed transfer retain archived drops but reject unknown rooms or out-of-bounds values', async () => {
    const s=old(), b:Bundle={v:1,slots:[s,null,null],ach:['seed'],cleared:false,rush:3,last:0};
    expect(readSaveFile(serialize(s),lookup95)).toEqual(s);
    for(const compress of [true,false]) expect(await decodeBundle(await encodeBundle(b,compress),lookup95)).toEqual(b);
    for(const room of ['k_sill_01','k_resonance_01','k_sharif_shop','k_sharif_arch']) {
      const bounds=interim.lookup(room)!;
      expect(readSaveFile(serialize({...s,room,dropped:{...s.dropped,room,x:bounds.w*CELL_W*TILE-1,y:bounds.h*CELL_H*TILE-1}}),lookup95)).not.toBeNull();
      expect(readSaveFile(serialize({...s,room,dropped:{...s.dropped,room,x:bounds.w*CELL_W*TILE}}),lookup95)).toBeNull();
      expect(readSaveFile(serialize({...s,room,dropped:{...s.dropped,room,y:bounds.h*CELL_H*TILE}}),lookup95)).toBeNull();
    }
    const invalid={...s,room:'unknown-foreign-room'}; expect(readSaveFile(serialize(invalid),lookup95)).toBeNull();
    await expect(decodeBundle(await encodeBundle({...b,slots:[invalid,null,null]},false),lookup95)).rejects.toThrow();
    expect(readSaveFile(serialize({...s,dropped:{...s.dropped,room:'unknown-foreign-room'}}),lookup95)).toBeNull();
  });
});
