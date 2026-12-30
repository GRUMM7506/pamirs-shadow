import {expect,test} from 'vitest';
import {makePamirObservatory} from '../src/world/expedition-observatory';
import {makeWindWhistle} from '../src/world/expedition-wind-whistle';
import {makeOpticsShaft} from '../src/world/expedition-optics-shaft';
import {LENS_GATE,LENS_LAYOUT as L,LENS_ROOM} from '../src/world/lens-route';
import type {RoomDef} from '../src/world/room';
import {validateWorld} from '../src/world/validator';

function onlyChanged(old:RoomDef,live:RoomDef,scope:(x:number,y:number)=>boolean){
  let changes=0;
  live.rows.forEach((row,y)=>[...row].forEach((tile,x)=>{
    if(tile===old.rows[y]?.[x])return;
    changes++;
    expect(scope(x,y),live.id+' '+x+','+y).toBe(true);
  }));
  expect(changes).toBeGreaterThan(12);
}

test('Whistle maintenance corridor keeps the old ledges and every prior actor',()=>{
  const old=makeWindWhistle(true,true),live=makeWindWhistle(true,true,true);
  onlyChanged(old,live,(x,y)=>x>=8&&x<=15&&y>=10&&y<=27||x>=0&&x<=15&&y>=23&&y<=27);
  expect(live.rows[10]?.slice(8,16)).toBe('========');
  expect(live.rows[28]?.slice(0,9)).toBe('#########');
  expect((live.ents??[]).filter(e=>e.flag!==LENS_GATE)).toEqual(old.ents);
});

test('Observatory roof work does not touch Farhod, the old Peak/Eaves or the old prize',()=>{
  const old=makePamirObservatory(true,true),live=makePamirObservatory(true,true,true);
  onlyChanged(old,live,(x,y)=>x>=43&&x<=46&&y>=17&&y<=40);
  const [x,y]=L.control;
  expect([live.rows[y-1]?.[x],live.rows[y]?.[x],live.rows[y+1]?.[x]]).toEqual(['.','.','#']);
  expect((live.ents??[]).filter(e=>e.flag!==LENS_GATE&&e.type!=='lensShutterControl')).toEqual(old.ents);
});

test('continuous swept optics cradle reaches either dock in the real dry column',()=>{
  const box=makeOpticsShaft();
  const r=validateWorld([box],{start:LENS_ROOM,final:LENS_ROOM,debugNode:/^p_lens \(38,55\) \[g\]$/});
  expect(r.errors).toEqual([]);
  const edges=r.warnings.find(s=>s.startsWith('edges p_lens (38,55) [g]'));
  expect(edges).toContain('p_lens (38,13) [g]');
  expect(edges).toContain('p_lens (38,94) [g]');
  expect(r.order).toEqual([]);
});
