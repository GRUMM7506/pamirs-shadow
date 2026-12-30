import {expect,test} from 'vitest';
import {EXPEDITION} from '../src/world/expedition';
import {pamirGlacier} from '../src/world/expedition-pamir-glacier';
import {pamirIce} from '../src/world/expedition-pamir-ice';
import {boundaries,ownsCell,type RoomDef} from '../src/world/room';
import {validateWorld} from '../src/world/validator';
import {WATCH_ROUTE} from '../src/world/pamir-watch-route';

const shrine=EXPEDITION.find(r=>r.id==='p_shrine')!,ledge=EXPEDITION.find(r=>r.id==='v_ledge')!;
const section=[pamirIce,pamirGlacier,shrine,ledge];
const geometry=(rooms:RoomDef[])=>rooms.map(r=>{
  const rows=r.rows.map(row=>row.split(''));
  for(const b of boundaries(r)){
    const x=r.x+b.i+b.dx,y=r.y+b.j+b.dy;
    if(rooms.some(d=>ownsCell(d,x-d.x,y-d.y)))continue;
    for(let i=0;i<b.length;i++)rows[b.y+(b.dx?i:0)][b.x+(b.dy?i:0)]='#';
  }
  return {...r,rows:rows.map(row=>row.join(''))};
});

test('bounded atlas body graph keeps no-kit Ice and Glacier current, then admits Shrine and V_ledge independently',()=>{
  const rooms=geometry(section),ice=rooms[0]!;
  // Simulate campaign proof from a physically attainable glacier floor, not
  // a shipped trigger, and preserve the existing actual shrine source of Hook.
  const g=rooms[1]!;
  g.ents=[...g.ents!,{type:'lever',x:45,y:98,flag:WATCH_ROUTE.ready},
    {type:'lever',x:55,y:10,flag:'boss:dark'},
    {type:'lever',x:4,y:10,flag:'boss:leopard'}];
  ice.ents=[...ice.ents!,...(['dash','double','pogo','wall','light','swim'] as const).map((ability,i)=>({
    type:'shrine',x:86+i,y:29,ability,need:'boss:leopard',
  }))];
  let before=false,after=false;
  const report=validateWorld(rooms,{start:ice.id,final:ledge.id,onReach(keys,stand){
    expect(stand.has(g.id)).toBe(true);
    expect(stand.has(shrine.id)).toBe(keys.has('flag:'+WATCH_ROUTE.ready)&&keys.has('flag:boss:dark'));
    expect(stand.has(ledge.id)).toBe(keys.has('flag:boss:leopard')&&keys.has('ab:hook'));
    for(const point of ['44,98','43,95','42,92','42,89','40,86','44,83','46,80','47,77',
      '48,74','46,71','45,68','43,65','41,62','42,59','44,56','46,53','46,50','47,47',
      '47,44','42,41','40,38','33,36','24,33','23,30','21,27','20,24','18,21','18,18','18,16',
      '18,13','7,10','18,10','33,12','36,14','55,10',
    ])expect(stand.get(g.id)?.has(point),point).toBe(true);
    before||=!keys.has('ab:hook')&&!keys.has('ab:double');
    after||=stand.has(ledge.id)&&stand.has(shrine.id);
  }});
  expect(report.errors).toEqual([]);
  expect(report.reachableRooms).toBe(4);
  expect([before,after]).toEqual([true,true]);
},60_000);
