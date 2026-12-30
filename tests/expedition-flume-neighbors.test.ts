import { expect,test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { makeMillSluice } from '../src/world/expedition-mill-sluice';
import { makeMillStore } from '../src/world/expedition-mill-store';
import { makeShoreStrand } from '../src/world/expedition-shore';
import { parseRoom } from '../src/world/room';

test.each([
  [() => makeMillStore(true),() => makeMillStore(true,true),6,10,10,'ab:swim'],
  [() => makeMillSluice(true,true),() => makeMillSluice(true,true,true),23,27,9,'all:mill_return,ab:double'],
] as const)('the dry mill entrance preserves the previous shaft and actor locations', (old,current,t,b,end,flag)=>{
  const base=old(), now=current(),{map}=parseRoom(now);
  for(let y=t;y<=b;y++)for(let x=0;x<=end;x++)expect(map.get(x,y)).toBe(T.EMPTY);
  for(let x=0;x<=end;x++)expect(map.get(x,b+1)).toBe(T.SOLID);
  expect((now.ents??[]).filter(e=>e.x===0&&e.y===t)).toEqual([
    {type:'gate',x:0,y:t,w:1,h:5,flag,style:'shutter'},
  ]);
  expect((now.ents??[]).filter(e=>e.x!==0||e.y!==t)).toEqual(base.ents);
  for(let y=0;y<now.rows.length;y++) {
    if(y>=t&&y<=b)expect(now.rows[y]?.slice(end+1)).toBe(base.rows[y]?.slice(end+1));
    else expect(now.rows[y]).toBe(base.rows[y]);
  }
});

test('only the true upper Shore hatch and dry access treads change',()=>{
  const before=makeShoreStrand(), after=makeShoreStrand(true);
  expect((after.ents??[]).filter(e=>e.x!==43||e.y!==0)).toEqual(before.ents);
  expect((after.ents??[]).find(e=>e.x===43&&e.y===0)).toEqual({
    type:'gate',x:43,y:0,w:4,h:1,flag:'all:ab:swim,v_upper_lantern',style:'shutter',
  });
  const authorizedRows=new Map([[0,43],[2,43],[5,43],[8,39],[11,43]]);
  const {map}=parseRoom(after);
  for(let y=0;y<after.rows.length;y++){
    const x=authorizedRows.get(y);
    if(x===undefined)expect(after.rows[y]).toBe(before.rows[y]);
    else{
      expect(after.rows[y]?.slice(0,x)).toBe(before.rows[y]?.slice(0,x));
      expect(after.rows[y]?.slice(x+4)).toBe(before.rows[y]?.slice(x+4));
      for(let i=x;i<x+4;i++)expect(map.get(i,y)).toBe(y===0?T.EMPTY:T.ONEWAY);
    }
  }
});
