import { expect, test } from 'vitest';
import { FRESCO_HALL_HATCH } from '../src/world/expedition-frescoes';
import { T } from '../src/engine/tilemap';
import { hall, HALL_CACHE, HALL_MOUTHS, HALL_SHRINE_MOUTH } from '../src/world/expedition-hall';
import { stair } from '../src/world/expedition-stair';
import { watch } from '../src/world/expedition-watch';
import { yard } from '../src/world/expedition-yard';
import { THRESHOLD } from '../src/world/panjakent-threshold';
import { boundaries, parseRoom } from '../src/world/room';

test('all three dry Hall seams require a witnessed record and have nearby recovery boards', () => {
  const h=parseRoom(hall);
  for (const [r,x,iy,gy,fy,m] of [[yard,73,50,48,45,13],[watch,13,67,65,62,43],[stair,43,67,65,62,133]] as const) {
    const p=parseRoom(r);
    expect(p.ents).toContainEqual({type:'gate',x,y:gy,w:4,h:1,flag:THRESHOLD.witnessed,style:'shutter'});
    expect(h.ents).toContainEqual({type:'gate',x:m,y:1,w:4,h:1,flag:THRESHOLD.witnessed,style:'shutter'});
    for(let i=0;i<4;i++) {
      expect(p.map.get(x+i,iy)).toBe(T.EMPTY);
      expect(p.map.get(x+i,fy)).toBe(T.ONEWAY);
      expect(h.map.get(m+i,0)).toBe(T.EMPTY);
      expect(h.map.get(m+i,2)).toBe(T.ONEWAY);
    }
    expect(gy-fy).toBe(3); // no pit trap when a curious player drops before witnessing
  }
});

test('Hall archive reward stays separate from future exits and its deliberate western start is safe', () => {
  const {map,ents}=parseRoom(hall);
  expect(ents).toContainEqual({type:'start',x:7,y:10});
  expect([map.get(7,9),map.get(7,10),map.get(7,11)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect(ents).toContainEqual({type:'coins',key:'coins:'+HALL_CACHE,purse:true,x:8,y:44,amount:30});
  expect(map.get(8,44)).toBe(T.FAKE);
  for (const b of boundaries(hall)) for(let i=0;i<b.length;i++) {
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    if(y===0&&HALL_MOUTHS.some(m=>x>=m&&x<m+4)) continue;
    if(y===50&&[HALL_SHRINE_MOUTH,FRESCO_HALL_HATCH].some(m=>x>=m&&x<m+4)) continue;
    if(x===0&&y>=6&&y<=10) continue;
    expect(map.get(x,y),`${x},${y}`).toBe(T.SOLID);
  }
});
