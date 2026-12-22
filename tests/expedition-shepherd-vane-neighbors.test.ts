import {expect,test} from 'vitest';
import {makeAvalancheRibs,RIBS_LAYOUT} from '../src/world/expedition-avalanche-ribs';
import {VANE_RIBS_GATE} from '../src/world/vane-route';

test('Vane drop is bounded to the old four-tile lip and keeps the Brake and Shelter paths',()=>{
  const old=makeAvalancheRibs(true,true,true),live=makeAvalancheRibs(true,true,true,true);
  const [l,r,edge]=RIBS_LAYOUT.vane;
  const changes=live.rows.flatMap((row,y)=>[...row].flatMap((tile,x)=>tile===old.rows[y]?.[x]?[]:[{x,y}]));
  expect(changes).toHaveLength(24);
  expect(changes.every(({x,y})=>x>=l&&x<=r&&y>=11&&y<=edge)).toBe(true);
  expect(live.rows.slice(11,edge+1).map(row=>row.slice(l,r+1))).toEqual(['====','....','....','====','....','....']);
  expect(live.rows[11]?.[l-1]).toBe('#');
  expect(live.rows[11]?.[r+1]).toBe('#');
  expect((live.ents??[]).filter(e=>e.flag!==VANE_RIBS_GATE)).toEqual(old.ents);
  expect((live.ents??[]).filter(e=>e.flag===VANE_RIBS_GATE)).toEqual([
    {type:'gate',x:l,y:edge,w:r-l+1,h:1,flag:VANE_RIBS_GATE,style:'shutter'},
  ]);
});
