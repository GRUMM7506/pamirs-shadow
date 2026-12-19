import { afterEach, expect, test, vi } from 'vitest';
vi.mock('../src/ui/frame', () => ({ drawFrame: vi.fn(), UI: {} }));
import { T } from '../src/engine/tilemap';
import type { Play } from '../src/game/play';
import { newSave } from '../src/game/save';
import { decorationIssues } from '../src/gfx/scenery';
import { expeditionConversation } from '../src/story/expedition-dialogue';
import { EXPEDITION } from '../src/world/expedition';
import { previewPassages } from '../src/world/preview-passages';
import { parseRoom } from '../src/world/room';

const spring = EXPEDITION.find(r => r.id === 'v_spring')!;
const pass = EXPEDITION.find(r => r.id === 'v_pass')!;
const channel = EXPEDITION.find(r => r.id === 'v_upper_channel')!;
const crags = EXPEDITION.find(r => r.id === 'v_top')!;
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

test('the Spring has three dry open seams', () => {
  expect([spring.x,spring.y,spring.footprint]).toEqual([2,-10,['011','111']]);
  const p = parseRoom(pass).map, s = parseRoom(spring).map;
  for (let y=6; y<=10; y++) expect([p.get(89,y),s.get(0,y+17)]).toEqual([T.EMPTY,T.EMPTY]);
  expect([p.get(89,11),s.get(0,28)]).toEqual([T.SOLID,T.SOLID]);
  for (const [a,b,x,y] of [[pass,spring,3,0],[spring,pass,-1,1],[spring,channel,1,-1],[channel,spring,2,2],[spring,crags,3,1],[crags,spring,-1,0]] as const) {
    const r = previewPassages(a,b,x,y);
    expect(r.length).toBeGreaterThan(0);
    expect(r.every(keys => keys.length === 0)).toBe(true);
  }
  expect(spring.rows[0]).toBe('#'.repeat(42)+'.'.repeat(6)+'#'.repeat(42));
  for (let x=42; x<=47; x++) expect(s.get(x,2)).toBe(T.ONEWAY);
  expect(spring.rows.flatMap((row,y) => row[89]=== '.' ? [y] : [])).toEqual([23,24,25,26,27]);
  const ents = parseRoom(spring).ents;
  expect(ents.some(e => ['gate','lever','lamp','save','start'].includes(e.type))).toBe(false);
  expect(decorationIssues(spring)).toEqual([]);
});

test('the support, heat and hidden reward occupy separate usable spaces', () => {
  const { map, ents } = parseRoom(spring);
  expect(ents.filter(e => e.type === 'spring')).toEqual([{type:'spring',x:28,y:28,w:13,h:1}]);
  for (let x=28; x<=40; x++) expect([map.get(x,27),map.get(x,28),map.get(x,29)]).toEqual([T.EMPTY,T.WATER,T.SOLID]);
  for (const [type,id,x] of [['npc','chashma',22],['fresco','varzob_spring',50]] as const) {
    expect(ents.filter(e => e.type === type)).toEqual([{type,id,x,y:27}]);
    expect([map.get(x,25),map.get(x,26),map.get(x,27),map.get(x,28)]).toEqual([T.EMPTY,T.EMPTY,T.EMPTY,T.SOLID]);
  }
  expect(ents.filter(e => e.type === 'coins')).toEqual([
    {type:'coins',key:'coins:v_spring:14,9',x:41,y:3,amount:5,purse:true},
    {type:'coins',key:'coins:v_spring:travellers_purse',x:11,y:23,amount:20,purse:true},
  ]);
  expect([map.get(11,22),map.get(11,23),map.get(11,24)]).toEqual([T.FAKE,T.FAKE,T.SOLID]);
  expect([map.get(15,24),map.get(15,25),map.get(15,26)]).toEqual([T.EMPTY,T.SOLID,T.EMPTY]);
});

test('Chashma retains original gift keys, restores an interrupted song and goes quiet after it', async () => {
  vi.stubEnv('PAMIR_WORLD','expedition');
  vi.resetModules();
  const { pickTalk } = await import('../src/game/entities/npcs');
  const s = newSave();
  const play = { save:s, def:spring, game:{settings:{lang:'tg'}} } as unknown as Play;
  expect(expeditionConversation(s,'chashma','en','v_pass')).toBeNull();
  s.flags.v_upper_lantern = 1;
  expect(expeditionConversation(s,'chashma','en','v_spring')?.lines.at(-1)?.[1]).toContain('grille at the Pass is open');
  delete s.flags.v_upper_lantern;
  const first = pickTalk(play,'chashma');
  expect(first).toMatchObject({key:'talk:c1',gift:{light:true}});
  expect(first.lines[0]?.[1]).toContain('Чароғ');
  s.flags['talk:c1'] = s.flags['talk:c2'] = 1;
  const song = pickTalk(play,'chashma');
  expect(song).toMatchObject({key:'talk:c2',gift:{light:true,song:'water'}});
  expect(song.lines.some(([,line]) => line.includes('Оташро чун об'))).toBe(true);
  s.flags['song:water'] = 1;
  expect(pickTalk(play,'chashma')).toMatchObject({key:null,gift:undefined});
  expect(expeditionConversation(s,'chashma','en','v_spring')?.lines[0]?.[1]).toContain('stone’s still warm');
});
