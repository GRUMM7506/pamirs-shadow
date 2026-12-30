import './helpers/archive169';
import { describe, expect, it } from 'vitest';
import { checkPack, emptyPack, readPack, type GamePack } from '../src/mod/pack';
import { toDef, toModel } from '../src/mod/roommodel';
import { parseRoom } from '../src/world/room';
import { getRoom } from '../src/world/world';

const errors = (p: GamePack) => checkPack(p).filter(i => i.level === 'error').map(i => `${i.at}: ${i.text}`);
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

describe('Исторический мир · 169 комнат', () => {
  it('визуальная правка Под западными воротами сохраняет кладку и сцену свидетельства', () => {
    const room = getRoom('r_sogd_gate_inside')!;
    const draft = toModel(room);
    draft.def = { ...draft.def, scenerySeed: 103, sceneryDensity: 0.5 };
    const pack = emptyPack();
    pack.rooms[room.id] = toDef(draft);
    const decoded = readPack(clone(pack))!;
    const edited = decoded.rooms[room.id]!;
    expect(errors(decoded)).toEqual([]);
    expect(edited.scenerySeed).toBe(103);
    expect(edited.sceneryDensity).toBe(0.5);
    const before = parseRoom(room);
    const after = parseRoom(edited);
    expect(after.map.data).toEqual(before.map.data);
    expect(after.back).toEqual(before.back);
    expect(after.ents).toEqual(before.ents);
    expect(after.ents.some((e) => e.type === 'sogdEvacuation')).toBe(true);
  });

  it('комнаты 4.0 сохраняют новые механизмы в наборе без предупреждений о неизвестных сущностях', () => {
    const p = emptyPack();
    for (const id of ['c_address_storehouse', 'l_pier', 'l_pier_caissons', 'l_pier_spillway', 'v_mill_store', 'v_mill_drive', 'v_mill_drying', 'v_mill_bag_chute', 'k_root']) {
      const r = getRoom(id)!;
      expect(r, id).toBeDefined();
      p.rooms[id] = clone(r);
    }
    expect(checkPack(p).filter((i) => i.text.includes('игра не знает такой сущности'))).toEqual([]);
    expect(errors(p)).toEqual([]);
  });
});
