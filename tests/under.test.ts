/** Изнанка: её нет в счёте и в разговорах — о ней узнают, только провалившись. */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
// Run the original secrecy and completion contract against each real Classic registry.
async function profile(mode: string) {
  vi.stubEnv('PAMIR_WORLD', mode);
  vi.resetModules();
  return {
    ...(await import('../src/world/world-selection')),
    ...(await import('../src/game/completion')),
    ...(await import('../src/game/lore')),
    ...(await import('../src/game/save')),
    ...(await import('../src/ui/news')),
    ...(await import('../src/world/world')),
    ...(await import('../src/world/zones')),
    ...(await import('../src/world/rooms/sharif')),
  };
}

describe.each([
  { mode: 'classic', world: 'classic95', total: 95, counted: 92, hasPilots: false },
  { mode: 'archive169', world: 'archive169', total: 169, counted: 162, hasPilots: true },
])('изнанка • $world', ({ mode, world, total, counted, hasPilots }) => {
  let actual: Awaited<ReturnType<typeof profile>>;
  beforeAll(async () => { actual = await profile(mode); });
  afterAll(() => { vi.unstubAllEnvs(); vi.resetModules(); });

  it('скрытая зона не стоит в ряду зон и не входит в «все комнаты»', () => {
    const {worldProfile, allRooms, HIDDEN_ZONES, ZONE_ORDER, newSave, roomsSeen, completion, SHARIF} = actual;
    expect(worldProfile).toBe(world);
    expect(allRooms()).toHaveLength(total);
    const hidden = allRooms().filter((r) => HIDDEN_ZONES.includes(r.zone));
    const pilots = SHARIF.map(r => r.id).sort();
    expect(pilots).toEqual(['k_resonance_01', 'k_sharif_arch', 'k_sharif_shop', 'k_sill_01']);
    expect(allRooms().filter(r => pilots.includes(r.id)).map(r => r.id).sort()).toEqual(hasPilots ? pilots : []);
    expect(hidden.length).toBe(3);
    for (const z of HIDDEN_ZONES) expect(ZONE_ORDER as readonly string[]).not.toContain(z);
    const s = newSave();
    s.visited = allRooms()
      .filter((r) => !HIDDEN_ZONES.includes(r.zone))
      .map((r) => r.id);
    // The four Sharif pilots are excluded only in the interim registry that contains them.
    expect(roomsSeen(s)).toEqual([counted, counted]);
    const base = completion(s);
    s.visited.push(...hidden.map((r) => r.id));
    if (!hasPilots) s.visited.push(...pilots); // Imported interim history cannot inflate Classic95.
    expect(roomsSeen(s)[0]).toBe(counted);
    expect(completion(s)).toBe(base);
  });
  it('тот, кто там стоит, не нужен ни для песни, ни для процентов', () => {
    const {HIDDEN_BOSSES, BOSS_IDS, OPTIONAL_BOSSES, newSave, completion} = actual;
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
    const {NPCS, NEWS, allRooms, HIDDEN_ZONES} = actual;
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
    const {NEWS} = actual;
    const text = NEWS.flatMap((n) => [n.title, ...n.lines])
      .join('\n')
      .toLowerCase();
    // автор: «никаких упоминаний о секретной локации — игрок должен попасть совершенно случайно»
    const hints = ['карт', 'пещер', 'глубин', 'провал', 'тайн', 'секрет', 'скрыт', 'неспокойн', 'молчит', 'овертайм', 'мяч', 'раунд', 'ничего не скажем', 'найд'];
    for (const word of hints) expect(text, word).not.toContain(word);
  });
});
