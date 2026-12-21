import {expect,test} from 'vitest';
import {pamirIce} from '../src/world/expedition-pamir-ice';
import {pamirRoad} from '../src/world/expedition-pamir-road';
import {kishlak} from '../src/world/expedition-kishlak';
import {boundaries,ownsCell,type RoomDef} from '../src/world/room';
import {validateWorld} from '../src/world/validator';

const village=kishlak[0]!;
const section=[pamirRoad,pamirIce,village];
function sealOutside(r:RoomDef,connected=section):RoomDef{
  const rows=r.rows.map(row=>row.split(''));
  for(const b of boundaries(r)){
    const x=r.x+b.i+b.dx,y=r.y+b.j+b.dy;
    if(connected.some(d=>ownsCell(d,x-d.x,y-d.y)))continue;
    for(let i=0;i<b.length;i++)rows[b.y+(b.dx?i:0)][b.x+(b.dy?i:0)]='#';
  }
  return {...r,rows:rows.map(row=>row.join(''))};
}

test('native stand graph reverses the interior ice mouth, failed school landings, and both higher shelves',()=>{
  const rooms=section.map(r=>sealOutside(r)),road=rooms[0]!,ice=rooms[1]!,camp=rooms[2]!;
  // This optional room opens after Double. Model the genuine prior item in
  // old Kishlak BEFORE the real gated mouth, not inside the Road trial.
  camp.ents=[...camp.ents!,{type:'shrine',x:15,y:7,ability:'double'}];
  ice.ents=[...ice.ents!,...(['dash','pogo','swim','wall','light','double','hook'] as const).filter(a=>a!=='double').map((ability,i)=>({
    type:'shrine',ability,x:96+i,y:29,
  }))];
  let before=false,after=false;
  const report=validateWorld(rooms,{start:camp.id,final:ice.id,onReach(keys,stand){
    if(!keys.has('ab:double')){
      expect(stand.has(road.id)||stand.has(ice.id)).toBe(false);
      before=true;
      return;
    }
    for(const p of ['44,10','44,7','44,4','44,1','40,23','41,31','49,31'])
      expect(stand.get(road.id)?.has(p),p+' Road').toBe(true);
    for(const p of ['8,47','14,47','18,47','21,44','28,44','34,44','37,46','37,48',
      '42,44','47,41','53,44','62,41','63,38','68,35','69,32','74,29','84,29','85,26','105,29'])
      expect(stand.get(ice.id)?.has(p),p+' Ice').toBe(true);
    after||=['dash','pogo','swim','wall','light','double','hook'].every(a=>keys.has('ab:'+a));
  }});
  expect(report.errors).toEqual([]);
  expect(report.reachableRooms).toBe(3);
  expect([before,after]).toEqual([true,true]);
},60_000);

test('scope the ungated no-kit physics graph to the genuine Ice route and separate upper Road roof collar',()=>{
  const excerpt=[pamirRoad,pamirIce];
  const rooms=excerpt.map(r=>sealOutside(r,excerpt)),road=rooms[0]!,ice=rooms[1]!;
  // Deliberately cut off the already-published lower Road in this NO-kit
  // excerpt: its independent Wings-shaped stair needs the actual ability.
  // No source row above the collar is changed, including the three treads.
  road.rows=road.rows.map((row,y)=>y===12?'#'.repeat(row.length):row);
  road.ents=[{type:'start',x:44,y:10}];
  const report=validateWorld(rooms,{start:road.id,final:ice.id,onReach(keys,stand){
    expect(keys.size).toBe(0);
    expect(stand.get(road.id)?.has('44,1')).toBe(true);
    for(const p of ['14,47','21,44','34,44','37,48','42,44','47,41','63,38','69,32','74,29','105,29'])
      expect(stand.get(ice.id)?.has(p),p).toBe(true);
  }});
  expect(report.errors).toEqual([]);
  expect(report.reachableRooms).toBe(2);
},60_000);
