import { expect, test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { newSave } from '../src/game/save';
import { expeditionLakeGoal } from '../src/story/expedition-lake-route';
import { EXPEDITION } from '../src/world/expedition';
import { previewPassages } from '../src/world/preview-passages';
import { parseRoom } from '../src/world/room';

const room = (id: string) => EXPEDITION.find(r => r.id === id)!;
const inlet = room('l_guide_inlet'), cave = room('l_cave'), current = room('l_guide_current');

test('the actual Cove uses the same swim condition on both dry faces and keeps the wet Current ungated', () => {
  for (const [a,b,x,y,keys] of [
    [cave,inlet,-1,0,['ab:swim']], [inlet,cave,2,1,['ab:swim']],
    [inlet,current,-1,1,[]], [current,inlet,3,0,[]],
  ] as const) {
    const routes=previewPassages(a,b,x,y);
    expect(routes.length).toBeGreaterThan(0);
    for (const route of routes) expect(route).toEqual(keys);
  }
  const p=parseRoom(inlet), c=parseRoom(cave), w=parseRoom(current);
  expect(p.ents.filter(e=>e.type==='gate')).toEqual([{type:'gate',x:59,y:23,h:5,flag:'ab:swim',style:'bars'}]);
  expect(c.ents.some(e=>e.type==='gate' && e.x===1 && e.y===6 && e.flag==='ab:swim')).toBe(true);
  for (let y=23;y<=27;y++) {
    expect([p.map.get(59,y), c.map.get(0,y-17)]).toEqual([T.EMPTY,T.EMPTY]);
    expect([p.map.get(0,y),w.map.get(89,y-17)]).toEqual([T.WATER,T.WATER]);
  }
  expect(inlet.rows[0]).toBe('#'.repeat(60));
  expect(inlet.rows[33]).toBe('#'.repeat(60));
});

test('the Cove current never covers accessible dry floors, and its dry checkpoint and original secret coexist', () => {
  const {map,ents}=parseRoom(inlet);
  const jet=ents.find(e=>e.type==='current')!;
  expect(jet).toMatchObject({x:1,y:25,w:23,h:4,flow:.8,readable:true});
  for (let y=jet.y;y<jet.y+Number(jet.h);y++) for (let x=jet.x;x<jet.x+Number(jet.w);x++)
    expect([T.WATER,T.SOLID]).toContain(map.get(x,y));
  expect(ents.filter(e=>e.type==='save')).toEqual([{type:'save',id:'l_guide_inlet',x:49,y:27}]);
  expect([map.get(49,26),map.get(49,27),map.get(49,28)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect(ents.filter(e=>e.type==='coins')).toEqual([{type:'coins',key:'coins:l_guide_inlet:keel',x:44,y:31,amount:35,purse:true}]);
  expect([map.get(44,30),map.get(44,31),map.get(44,32)]).toEqual([T.FAKE,T.FAKE,T.SOLID]);
});

test('the living bell is the only route reward, and the Cove does not reenact the archival Zebo errands', () => {
  const inletEnts = parseRoom(inlet).ents;
  const bellEnts = parseRoom(room('l_guide_bell')).ents;
  expect(inletEnts.some(e=>e.type==='npc' || e.type==='lever' || e.flag==='l_guide_line')).toBe(false);
  expect(inletEnts.filter(e=>e.type==='sign' && e.x===41 && e.y===23).map(e=>[e.dir,e.afterFlag,e.unlessFlag]))
    .toEqual([['left',undefined,'l_guide_done'],['right','l_guide_done',undefined]]);
  expect(bellEnts.filter(e=>e.type==='lever' && e.flag==='l_guide_done')).toHaveLength(1);
  expect(parseRoom(cave).ents.filter(e=>e.type==='gate' && e.flag==='all:ab:swim,l_guide_done')).toHaveLength(1);
});

test('a Cove swimmer from the upper shortcut is not sent back to the Aqueduct switch', () => {
  const s = newSave();
  s.room = 'v_camp';
  s.abilities.push('swim');
  s.flags.v_upper_lantern = 1;
  expect(expeditionLakeGoal(s,'l_guide_inlet')).toMatchObject({room:'l_guide_current',text:expect.stringContaining('влево')});
  s.flags.l_guide_done = 1;
  expect(expeditionLakeGoal(s,'l_guide_inlet')).toMatchObject({room:'l_cave',text:expect.stringContaining('направо')});
  expect(s.flags.l_supply_live).toBeUndefined();
  expect(s.flags.l_lantern_lit).toBeUndefined();
});
