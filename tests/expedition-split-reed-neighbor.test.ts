import {expect,test} from 'vitest';
import {makeReedBundles,REED_SPLIT_HATCHES} from '../src/world/expedition-reed-bundles';
import {makeSplitChannels} from '../src/world/expedition-split-channels';
import {SPLIT_GATE,SPLIT_LAYOUT as S,SPLIT_ROOM} from '../src/world/split-route';
import {ownsTile,type EntDef} from '../src/world/room';
import {validateWorld} from '../src/world/validator';

test('Reed service galleries do not cut the drawing or the unowned rock',()=>{
  const old=makeReedBundles(true),live=makeReedBundles(true,true);
  const touched=live.rows.flatMap((row,y)=>[...row].flatMap((tile,x)=>tile===old.rows[y]?.[x]?[]:[{x,y}]));
  expect(touched.length).toBeGreaterThan(200);
  expect(touched.every(({x,y})=>ownsTile(live,x,y)&&(y<54?x>=58:x>=43))).toBe(true);
  for(let y=0;y<17;y++)expect(live.rows[y]?.slice(0,58)).toEqual(old.rows[y]?.slice(0,58));
  expect((live.ents??[]).filter(e=>e.type!=='platform'&&(e.flag!==SPLIT_GATE||e.y===0))).toEqual(old.ents);
  for(const [l,r,f] of REED_SPLIT_HATCHES)expect(live.rows[f]?.slice(l,r+1)).toBe('='.repeat(r-l+1));
});

test('Double-only Split loop uses true dry falls and both existing rider endpoints',()=>{
  const reed=makeReedBundles(false,true);
  const shrine:EntDef={type:'shrine',ability:'double',x:17,y:7};
  const t=validateWorld([{...reed,ents:[...(reed.ents??[]),shrine]},makeSplitChannels(true)],{
    start:reed.id,final:SPLIT_ROOM,debugNode:/^t_reed \((68,40|48,72|64,8|44,59)\) /,
  });
  expect(t.errors).toEqual([]);
  expect(t.reachableRooms).toBe(2);
  expect(t.order).toEqual(['ab:double (t_reed)']);
  const edges=(at:string)=>t.warnings.find(w=>w.startsWith('edges t_reed '+at+' -> '));
  expect(edges('(64,8) [air]')).toContain('t_reed (64,58) [g]');
  expect(edges('(44,59) [air]')).toContain('t_reed (44,81) [g]');
  expect(edges('(68,40) [g]')).toContain('t_reed (68,10) [g]');
  expect(edges('(48,72) [g]')).toContain('t_reed (48,61) [g]');
  expect(S.reed.reed[2]).toBe(84);
});
