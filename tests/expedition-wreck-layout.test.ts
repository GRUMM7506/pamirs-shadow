import { expect, test } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { Player } from '../src/game/player';
import { deep } from '../src/world/expedition-deep';
import { previewPassages } from '../src/world/preview-passages';
import { parseRoom } from '../src/world/room';
import { mask, run, TestHost } from './helpers';

const wreck = deep.find(room => room.id === 'l_wreck')!;
const tunnel = deep.find(room => room.id === 'l_tunnel')!;
const depth = deep.find(room => room.id === 'l_deep')!;

test('the three bell refuges and the two real doors survive the keel trim', () => {
  const { map } = parseRoom(wreck);
  expect(wreck.footprint).toEqual(['100','111','011']);
  for (const [x,y] of [[17,9],[37,20],[80,21]]) expect(map.get(x!,y!)).toBe(T.EMPTY);
  for (const [x,y] of [[16,12],[41,24],[79,24]]) expect(map.get(x!,y!)).toBe(T.WATER);
  for (let y=6;y<=10;y++) expect(map.get(0,y)).toBe(T.WATER);
  for (let y=23;y<=27;y++) expect(map.get(89,y)).toBe(T.WATER);
  expect(previewPassages(wreck,tunnel,-1,0)).not.toHaveLength(0);
  expect(previewPassages(wreck,depth,3,1)).not.toHaveLength(0);
  expect(previewPassages(tunnel,wreck,wreck.x-tunnel.x,wreck.y-tunnel.y)).not.toHaveLength(0);
  expect(previewPassages(depth,wreck,wreck.x+2-depth.x,wreck.y+1-depth.y)).not.toHaveLength(0);
});

test('the stern is closed below the east exit, not across the original manifest recess', () => {
  const { map, ents } = parseRoom(wreck);
  for(let y=36;y<=41;y++) expect(map.get(88,y)).toBe(T.SOLID);
  for(let y=42;y<=49;y++) for(let x=71;x<=88;x++) expect(map.get(x,y)).toBe(T.SOLID);
  for(let y=46;y<=49;y++) for(let x=52;x<=56;x++) expect(map.get(x,y)).toBe(T.SOLID);
  expect(map.get(54,45)).toBe(T.WATER);
  for(let y=37;y<=39;y++) {
    for(let x=74;x<=76;x++) expect(map.get(x,y)).toBe(T.WATER);
    for(let x=77;x<=86;x++) expect(map.get(x,y)).toBe(T.FAKE);
  }
  expect(ents.filter(e=>String(e.key).includes('l_wreck:manifest'))).toEqual([
    { type:'secret', key:'secret:l_wreck:manifest', x:79, y:38, w:7, h:2 },
    { type:'coins', key:'coins:l_wreck:manifest', x:82, y:39, amount:65, purse:true },
  ]);
});

function swim(x: number, feet: number) {
  const player = new Player();
  const host = Object.assign(new TestHost(parseRoom(wreck).map,['swim','dash','pogo']),{lakeCurrents:true});
  player.place(x*TILE-player.body.w/2, feet*TILE-player.body.h);
  const step = (frames: number, keys: Parameters<typeof mask>) => run(player,host,frames,()=>mask(...keys));
  const through = (limit: number, keys: Parameters<typeof mask>, stop: () => boolean) => {
    for(let i=0; i<limit && !stop(); i++) step(1,keys);
    expect(stop()).toBe(true);
  };
  return {player,host,step,through};
}

test('real swimmer can enter and retreat from the manifest and turn up from both shortened depths', () => {
  const hold = swim(75,39.25);
  hold.through(95,['right'],()=>hold.player.cx>=82*TILE);
  expect([hold.player.bottom/TILE,hold.player.onGround,hold.player.air]).toEqual([40,true,600]);
  hold.through(125,['left'],()=>hold.player.cx<=73.75*TILE);
  expect(hold.player.air).toBeGreaterThan(500);

  const stern = swim(88.5,34.5);
  stern.step(105,['down']);
  expect([stern.player.bottom/TILE,stern.player.onGround]).toEqual([36,true]);
  stern.through(130,['up'],()=>stern.player.bottom<=26.65*TILE);
  stern.through(35,['right'],()=>stern.player.cx>=90.05*TILE);
  expect(stern.player.air).toBeGreaterThan(350);

  const keel = swim(54.5,42);
  keel.step(95,['down']);
  expect([keel.player.bottom/TILE,keel.player.onGround]).toEqual([46,true]);
  keel.through(120,['up'],()=>keel.player.bottom<=38*TILE);
  expect(keel.player.air).toBeGreaterThan(400);
  expect([...hold.host.events,...stern.host.events,...keel.host.events].filter(e=>['deep','drown','hazard'].includes(e))).toEqual([]);
});
