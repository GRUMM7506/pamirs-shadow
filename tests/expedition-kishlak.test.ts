import { expect, test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { rafikRoom } from '../src/game/lore';
import { HISOR_GUARDIANS, newSave } from '../src/game/save';
import { decorationIssues } from '../src/gfx/scenery';
import { expeditionConversation } from '../src/story/expedition-dialogue';
import { EXPEDITION } from '../src/world/expedition';
import { previewPassages } from '../src/world/preview-passages';
import { parseRoom } from '../src/world/room';
import { CLIFF } from '../src/world/varzob-cliff';

const room = (id: string) => EXPEDITION.find(r => r.id === id)!;
const village = room('p_kishlak');
const camp = room('v_camp');

test('the Camp and Murghab seam uses only the secured deck; the separate lower eastern edge requires real Double', () => {
  for (const [from, to, direction] of [[camp, village, 1], [village, camp, -1]] as const) {
    const routes = previewPassages(from, to, direction, 0);
    expect(routes).toHaveLength(4);
    expect(routes.every(r => r.length === 1 && r[0] === CLIFF.crossing)).toBe(true);
  }
  expect(village.rows.flatMap((row,y)=>row.at(-1)==='#'?[]:[y])).toEqual([23,24,25,26,27]);
  const road=room('p_road');
  for(const [from,to,i,j] of [[village,road,1,1],[road,village,0,0]] as const)
    expect(previewPassages(from,to,i,j)).toEqual(Array.from({length:4},()=>['ab:double']));
});

test('the refuge provides separate safe interaction points and the prize is under the masonry', () => {
  const { map, ents } = parseRoom(village);
  const save = ents.find(e => e.type === 'save')!;
  const dav = ents.find(e => e.id === 'chopon')!;
  const shop = ents.find(e => e.type === 'merchant')!;
  expect(save.id).toBe('p_kishlak');
  expect(dav.type).toBe('npc');
  expect(shop.shop).toBe('pamir');
  expect(ents.filter(e => e.type === 'npc')).toEqual([dav]); // Rafik spawns at runtime, not twice.
  for (const x of [save.x - 5, save.x, dav.x, shop.x]) {
    expect(map.get(x, save.y - 1)).toBe(T.EMPTY);
    expect(map.get(x, save.y)).toBe(T.EMPTY);
    expect(map.get(x, save.y + 1)).toBe(x === shop.x ? T.ONEWAY : T.SOLID);
  }
  // The first tread below the shop must fit the player, and the final
  // jump may pass through the porch instead of catching on solid rafters.
  expect([8, 9, 10, 11].map(y => map.get(shop.x, y))).toEqual([T.ONEWAY, T.EMPTY, T.EMPTY, T.ONEWAY]);
  expect(dav.x - save.x).toBeGreaterThanOrEqual(4);
  expect(shop.x - dav.x).toBeGreaterThanOrEqual(4);
  expect(ents.some(e => ['enemy', 'boss', 'shrine', 'anchor'].includes(e.type))).toBe(false);
  expect(decorationIssues(village)).toEqual([]);
  const purse = ents.find(e => e.type === 'coins')!;
  expect(purse).toMatchObject({ purse: true, key: 'coins:p_kishlak:stone-sill', amount: 22 });
  expect(map.get(purse.x, purse.y)).toBe(T.FAKE);
  expect(map.get(purse.x, purse.y - 1)).toBe(T.FAKE);
  expect(map.get(purse.x, purse.y + 1)).toBe(T.SOLID);
});

test('Davlat’s early and late encounters keep Rafik’s real location and the authored song progression', () => {
  const s = newSave();
  s.abilities = ['dash', 'pogo'];
  s.flags[CLIFF.crossing] = 1;
  const read = (lang = 'ru') => expeditionConversation(s, 'chopon', lang, village.id);
  expect(rafikRoom(s)).toBe('v_camp');
  expect(read()?.key).toBe('talk:expedition:kishlakEarly');
  expect(read('tg')?.lines[0]?.[1]).toContain('самовор');
  expect(read('en')?.lines[0]?.[1]).toContain('samovar');
  s.flags[read()!.key!] = 1;
  expect(read()?.key).toBeNull();
  expect(s.flags['talk:h1']).toBeUndefined();
  for (const boss of ['dev', 'nahang', 'dark']) s.flags['boss:' + boss] = 1;
  expect(rafikRoom(s)).toBe(village.id);
  expect(read()?.key).toBe('talk:h1');
  s.flags['talk:r5'] = 1;
  expect(read()).toBeNull();
  delete s.flags['talk:r5'];
  for (const boss of HISOR_GUARDIANS) s.flags['boss:' + boss] = 1;
  expect(rafikRoom(s)).toBe('h_gate');
  expect(read()).toBeNull();
});
