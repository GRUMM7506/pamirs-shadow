import {expect,test} from 'vitest';
import {makePostBasket} from '../src/world/expedition-post-basket';
import {REED_GATE,REED_LAYOUT as R} from '../src/world/reed-bundles-route';
import {validateWorld} from '../src/world/validator';

test('the Post Basket west deck stays walkable, and its old Hook and survey are unchanged',()=>{
  const old=makePostBasket(true,true),live=makePostBasket(true,true,true);
  expect(live.rows[11]?.slice(13,17)).toBe('====');
  expect(live.rows[48]?.slice(13,21)).toBe('====####');
  expect(live.rows[50]?.slice(13,17)).toBe('....');
  const changes=live.rows.flatMap((row,y)=>[...row].flatMap((tile,x)=>tile===old.rows[y]?.[x]?[]:[{x,y}]));
  expect(changes.length).toBeGreaterThan(100);
  expect(changes.every(({x,y})=>x>=13&&x<=16&&y>=11&&y<=50||x>=17&&x<=20&&y>=12&&y<=47)).toBe(true);
  expect((live.ents??[]).filter(e=>e.flag!==REED_GATE&&e.x!==R.basketCabin.x)).toEqual(old.ents);
});

test('the newly authored Basket carrier gives its actual dry return without abilities',()=>{
  const base=makePostBasket(false,false,true);
  const [l,r,f]=R.basket.basket;
  // Seal the distant seam as in the no-Double state; make this local
  // chamber independent of the existing earned-Hook story crossings.
  const rows=base.rows.map((row,y)=>y===f?row.slice(0,l)+'#'.repeat(r-l+1)+row.slice(r+1):row);
  const ents=(base.ents??[]).filter(e=>e.type==='platform');
  const room={...base,rows,ents:[...ents,{type:'start',x:14,y:10}]};
  const checked=validateWorld([room],{start:room.id,final:room.id,debugNode:/^t_basket \(18,32\) \[g\]$/});
  const graph=checked.warnings.find(s=>s.startsWith('edges t_basket (18,32) [g]'));
  expect(graph).toContain('t_basket (18,13) [g]');
  expect(graph).toContain('t_basket (18,46) [g]');
  expect(checked.errors.filter(s=>s.startsWith('Софтлок'))).toEqual([]);
  expect(checked.order).toEqual([]);
});
