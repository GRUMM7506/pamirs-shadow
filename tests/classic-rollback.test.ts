import { describe, expect, it } from 'vitest';
import { restoreClassicCheckpoint, retiredRoom } from '../src/game/classic-checkpoint';
import { completion, roomsSeen, secretsFound } from '../src/game/completion';
import { QUESTS } from '../src/game/quests';
import { deserialize, newSave, serialize } from '../src/game/save';
import { readSaveFile } from '../src/game/transfer';
import { whereNext } from '../src/ui/wherenext';
import { worldProfile } from '../src/world/world-selection';
import { isClassic95 } from '../src/world/classic-profile';
import { parseRoom } from '../src/world/room';
import { allRooms, getRoom } from '../src/world/world';

const liveClassic = { classic95: isClassic95(), lookup: getRoom };

describe('Классическая карта вместо тестовой карты 3.13', () => {
  it('95 игровых комнат, 92 на карте, 11 поручений и классические подсказки', () => {
    expect(worldProfile).toBe('classic95');
    expect(allRooms()).toHaveLength(95);
    expect(roomsSeen(newSave())).toEqual([0, 92]);
    expect(QUESTS).toHaveLength(11);
    expect(getRoom('c_dispatch_room')).toBeUndefined();
    const s = newSave();
    s.abilities = ['dash'];
    s.bosses.push('serpent');
    expect(whereNext(s).room).toBe('v_gorge');
    expect(parseRoom(getRoom('h_throne')!).ents.some((e) => e.type === 'finaleKeeper')).toBe(false);
    expect(whereNext({ ...s, flags: { 'boss:shadow': 1, hisor_watch_kept: 1 }, ending: null }).room).toBe('h_throne');
  });

  it('старые ключи из убранных комнат не попадают в счётчики классики и не удаляются', () => {
    const s = newSave();
    const classic = ['secret:p_wind:24,6'];
    const archived = ['secret:c_dispatch_room:5,12', 'heart:c_dispatch_room:17,7', 'vessel:p_watch_saddle:8,12'];
    const same = { ...s, collected: classic };
    s.collected = [...classic, ...archived];
    expect(secretsFound(s)).toEqual(secretsFound(same));
    expect(completion(s)).toBe(completion(same));
    expect(s.collected).toEqual([...classic, ...archived]);
  });

  it('смешанный слот 3.13 переносит только самовар, даже после экспорта и повторной загрузки', () => {
    const s = newSave();
    s.room = 'c_dispatch_room';
    s.saveId = 'c_dispatch_old';
    s.coins = 99;
    s.abilities = ['dash', 'pogo'];
    s.bosses = ['serpent'];
    s.flags['c_dispatch_done'] = 1;
    s.collected = ['secret:c_dispatch_room:5,12'];
    s.dropped = { room: 'c_dispatch_room', x: 70, y: 100, amount: 13 };
    const before = serialize(s);
    const read = readSaveFile(before)!;
    expect(restoreClassicCheckpoint(read, liveClassic)).toBe(true);
    expect(retiredRoom(s.room, liveClassic)).toBeDefined();
    expect(parseRoom(getRoom(read.room)!).ents.some((e) => e.type === 'save')).toBe(true);
    expect(read).toEqual({ ...s, room: read.room, saveId: read.saveId, archivedCheckpoint: { room: s.room, saveId: s.saveId } });
    const again = deserialize(serialize(read));
    expect(restoreClassicCheckpoint(again, liveClassic)).toBe(false);
    expect(again).toEqual(read);
    expect(s.room).toBe('c_dispatch_room');
    expect(readSaveFile(before.replaceAll('c_dispatch_room', 'not_a_room'))).toBeNull();
  });
});
