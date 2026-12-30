import { expect, test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { buoys } from '../src/world/expedition-buoys';
import { watch } from '../src/world/expedition-watch';
import { yard, YARD } from '../src/world/expedition-yard';
import { THRESHOLD, YARD_BELL_GATE } from '../src/world/panjakent-threshold';
import { boundaries, parseRoom } from '../src/world/room';

const bell = buoys.find(r => r.id === 'l_guide_bell')!;

test('the Watch entrance is a reciprocal dry, open collar with a grounded return stair', () => {
  for (const [r,x,y] of [[watch,0,40],[yard,89,23]] as const) {
    const {map,ents} = parseRoom(r);
    for(let j=y;j<y+5;j++) expect(map.get(x,j)).toBe(T.EMPTY);
    expect(map.get(x,y+5)).toBe(T.SOLID);
    expect(ents.some(e => e.type==='gate'&&e.x===x)).toBe(false);
  }
  const w=parseRoom(watch).map;
  for (const [x,y] of [[3,42],[5,40],[7,38]] as const) expect([T.SOLID,T.ONEWAY]).toContain(w.get(x,y));
});

test('one grounded pedal opens only the local shutter, a separate grounded keeper witnesses', () => {
  const {map, ents} = parseRoom(yard);
  expect(ents.filter(e=>e.type==='threshold')).toEqual([
    {type:'threshold',x:75,y:21,weight:true},
    {type:'threshold',x:68,y:27},
  ]);
  expect(ents.filter(e=>e.type==='gate')).toEqual([
    {type:'gate',x:68,y:23,h:5,flag:THRESHOLD.lifted,style:'bars'},
    {type:'gate',x:43,y:1,w:4,h:1,flag:YARD_BELL_GATE,style:'shutter'},
    {type:'gate',x:73,y:48,w:4,h:1,flag:THRESHOLD.witnessed,style:'shutter'},
    {type:'gate',x:YARD.courtMouth,y:48,w:4,h:1,flag:THRESHOLD.witnessed,style:'shutter'},
  ]);
  expect(map.get(YARD.pedal[0],YARD.pedal[1]+1)).toBe(T.ONEWAY);
  expect(map.get(YARD.keeper[0],YARD.keeper[1]+1)).toBe(T.SOLID);
  expect(ents).toContainEqual({ type:'coins', key:'coins:'+YARD.cache, purse:true, x:9,y:10,amount:26 });
  expect(map.get(9,10)).toBe(T.FAKE);
});

test('both Bell faces require an earned witness and victory, and the bent wet bore preserves older air/secret', () => {
  expect(YARD_BELL_GATE).toBe('all:boss:nahang,r_threshold_witnessed');
  for(const [r,x,y,g] of [[yard,43,0,1],[bell,13,84,84]] as const) {
    const {map,ents} = parseRoom(r);
    expect(ents).toContainEqual({type:'gate',x,y:g,w:4,h:1,flag:YARD_BELL_GATE,style:'shutter'});
    for(let j=0;j<4;j++) expect(map.get(x+j,y)).toBe(T.WATER);
    expect(map.get(x-1,g)).toBe(T.SOLID);
    expect(map.get(x+4,g)).toBe(T.SOLID);
  }
  const m=parseRoom(bell).map;
  expect(m.get(9,71)).toBe(T.EMPTY);
  expect(m.get(9,72)).toBe(T.WATER);
  expect(m.get(13,74)).toBe(T.WATER); // two-high elbow under the old air bell
  expect(m.get(14,75)).toBe(T.FAKE); // archived launch pouch stays concealed
  expect(m.get(12,83)).toBe(T.SPIKE);
});

test('other Yard faces are all physically sealed, no witness flag can synthesize a neighbor', () => {
  const m=parseRoom(yard).map;
  for(const b of boundaries(yard)) for(let i=0;i<b.length;i++) {
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    if((x===89&&y>=23&&y<=27)||(y===0&&x>=43&&x<=46)||(y===50&&((x>=73&&x<=76)||(x>=YARD.courtMouth&&x<YARD.courtMouth+4)))) continue;
    expect(m.get(x,y),`${x},${y}`).toBe(T.SOLID);
  }
});
