/** Изнанка: её нет в счёте и в разговорах — о ней узнают, только провалившись. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { BOSS_IDS, completion, HIDDEN_BOSSES, HIDDEN_ZONES, OPTIONAL_BOSSES, roomsSeen } from '../src/game/completion';
import { NPCS } from '../src/game/lore';
import { newSave } from '../src/game/save';
import { SHARIF } from '../src/world/rooms/sharif';
import { NEWS } from '../src/ui/news';
import { allRooms } from '../src/world/world';
import { ZONE_ORDER } from '../src/world/zones';

describe('изнанка', () => {
  const hidden = allRooms().filter((r) => HIDDEN_ZONES.includes(r.zone));
  it('скрытая зона не стоит в ряду зон и не входит в «все комнаты»', () => {
    expect(hidden.length).toBe(3);
    for (const z of HIDDEN_ZONES) expect(ZONE_ORDER as readonly string[]).not.toContain(z);
    const s = newSave();
    s.visited = allRooms()
      .filter((r) => !HIDDEN_ZONES.includes(r.zone))
      .map((r) => r.id);
    // пилотные комнаты Шарифа тоже вне счёта (см. completion.ts)
    const counted = allRooms().length - hidden.length - SHARIF.length;
    expect(roomsSeen(s)).toEqual([counted, counted]);
    const base = completion(s);
    s.visited.push(...hidden.map((r) => r.id));
    expect(roomsSeen(s)[0]).toBe(counted);
    expect(completion(s)).toBe(base);
  });
  it('тот, кто там стоит, не нужен ни для песни, ни для процентов', () => {
    for (const b of HIDDEN_BOSSES) {
      expect(BOSS_IDS as readonly string[]).not.toContain(b);
      expect(OPTIONAL_BOSSES as readonly string[]).not.toContain(b);
    }
    const s = newSave();
    const base = completion(s);
    s.flags['boss:tigran'] = 1;
    expect(completion(s)).toBe(base);
  });
  it('о нём никто не говорит: ни жители, ни новости, ни открытые достижения', () => {
    const said: string[] = [];
    for (const n of Object.values(NPCS)) for (const t of n.talks) said.push(JSON.stringify(t));
    for (const n of NEWS) said.push(n.title, ...n.lines);
    // достижения рисуют на холсте — читаем их как текст: всё, что не помечено скрытым
    said.push(...readFileSync('src/ui/achievements.ts', 'utf8').split('\n').filter((l) => l.includes("{ id: '") && !l.includes('hidden: true')));
    for (const r of allRooms()) if (!HIDDEN_ZONES.includes(r.zone)) said.push(JSON.stringify(r.ents ?? []), r.name ?? '');
    const text = said.join('\n').toLowerCase();
    for (const word of ['тигран', 'изнанк']) expect(text).not.toContain(word);
  });
  it('«Что нового» не намекает: ни места, ни того, кто там, ни его приёмов', () => {
    const text = NEWS.flatMap((n) => [n.title, ...n.lines])
      .join('\n')
      .toLowerCase();
    // автор: «никаких упоминаний о секретной локации — игрок должен попасть совершенно случайно»
    const hints = ['карт', 'пещер', 'глубин', 'провал', 'тайн', 'секрет', 'скрыт', 'неспокойн', 'молчит', 'овертайм', 'мяч', 'раунд', 'ничего не скажем', 'найд'];
    for (const word of hints) expect(text, word).not.toContain(word);
  });
});
