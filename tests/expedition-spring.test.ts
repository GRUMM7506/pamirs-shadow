import { afterEach, expect, test, vi } from 'vitest';
vi.mock('../src/ui/frame', () => ({ drawFrame: vi.fn(), UI: {} }));
import { T } from '../src/engine/tilemap';
import type { Play } from '../src/game/play';
import { Player } from '../src/game/player';
import { newSave } from '../src/game/save';
import { decorationIssues } from '../src/gfx/scenery';
import { expeditionConversation } from '../src/story/expedition-dialogue';
import { EXPEDITION } from '../src/world/expedition';
import { previewPassages } from '../src/world/preview-passages';
import { parseRoom } from '../src/world/room';
import { mask, run, TestHost } from './helpers';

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

test('the false slit is stone without narrowing the existing climb or dry fallback', () => {
  const { map } = parseRoom(spring);
  for (let x=44; x<=47; x++) {
    expect([map.get(x,5),map.get(x,6),map.get(x,7)]).toEqual([T.SOLID,T.SOLID,T.SOLID]);
  }
  expect([map.get(48,5),map.get(48,6),map.get(48,7)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);

  const player = new Player();
  const host = new TestHost(map,['dash','pogo','wall']);
  const place = (cx: number, f: number) => player.place(cx*16-player.body.w/2,f*16-player.body.h);
  place(48.625,7);
  run(player,host,3,() => 0);
  run(player,host,13,() => mask('jump'));
  run(player,host,14,() => mask('jump','left'));
  run(player,host,25,() => 0);
  expect(player.bottom/16).toBe(4);
  expect(player.onGround).toBe(true);
  expect(player.cx/16).toBeLessThan(48);

  for (let n=0; n<15 && player.cx/16>45.5; n++) run(player,host,1,() => mask('left'));
  run(player,host,7,() => 0);
  run(player,host,35,() => mask('jump'));
  run(player,host,12,() => 0);
  expect([player.bottom/16,player.onGround]).toEqual([2,true]);
  run(player,host,1,() => mask('down','jump'));
  run(player,host,23,() => 0);
  expect([player.bottom/16,player.onGround]).toEqual([4,true]);
  run(player,host,141,() => mask('right'));
  run(player,host,65,() => 0);
  expect([player.bottom/16,player.onGround,player.inWater]).toEqual([28,true,false]);
  expect(host.events.filter(e => ['drown','deep','hazard'].includes(e))).toEqual([]);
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
