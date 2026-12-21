import { expect,test } from 'vitest';
import { EXPEDITION } from '../src/world/expedition';
import { PAMIR_ROAD_ROOM,pamirRoad } from '../src/world/expedition-pamir-road';
import { boundaries, ownsCell, type RoomDef } from '../src/world/room';
import { CLIFF } from '../src/world/varzob-cliff';
import { validateWorld } from '../src/world/validator';

const ids=['v_camp','p_kishlak','c_tower',PAMIR_ROAD_ROOM];
const section=ids.map(id=>EXPEDITION.find(r=>r.id===id)!);
function sealOutside(r:RoomDef):RoomDef {
  const rows=r.rows.map(row=>row.split(''));
  for(const b of boundaries(r)){
    const x=r.x+b.i+b.dx,y=r.y+b.j+b.dy;
    if(section.some(d=>ownsCell(d,x-d.x,y-d.y)))continue;
    for(let i=0;i<b.length;i++)rows[b.y+(b.dx?i:0)][b.x+(b.dy?i:0)]='#';
  }
  return {...r,rows:rows.map(row=>row.join(''))};
}

test('closed early route and exact permissive late masks return all reachable feet, not just the doorway centroids',()=>{
  const rooms=section.map(sealOutside);
  const village=rooms[1]!;
  // Test excerpt: past equipment and the secured Camp deck are modelled
  // as sources on the true Murghab floor, never packed into gameplay.
  village.ents=[...village.ents??[],{type:'lever',x:14,y:7,flag:CLIFF.crossing},
    {type:'shrine',x:15,y:7,ability:'dash'},
    {type:'shrine',x:16,y:7,ability:'double',need:CLIFF.crossing},
  ];
  const roadFixture=rooms[3]!;
  roadFixture.ents=[...roadFixture.ents??[],...(['pogo','swim','wall','light','hook'] as const)
    .map((ability,i)=>({type:'shrine',x:11+i,y:23,ability}))];
  let early=false,late=false;
  const report=validateWorld(rooms,{start:village.id,final:pamirRoad.id,onReach(keys,stand){
    const double=keys.has('ab:double');
    expect(stand.has(PAMIR_ROAD_ROOM)).toBe(double);
    expect(stand.has('c_tower')).toBe(double);
    if(!double){early=true;return;}
    const road=stand.get(PAMIR_ROAD_ROOM);
    for(const p of ['1,23','8,23','25,23','36,23','40,23','39,18','40,14','40,10','31,10',
      '40,27','40,31','43,31','49,31','54,31','50,26','54,26','45,17','48,17',
    ])expect(road?.has(p),p).toBe(true);
    for(const p of ['52,10','53,4','57,4','58,6','54,7'])expect(stand.get('c_tower')?.has(p),p).toBe(true);
    for(const p of ['17,7','25,10','23,13','24,16','23,19','25,22','22,25','28,27'])
      expect(stand.get(village.id)?.has(p),p).toBe(true);
    late||=['ab:dash','ab:pogo','ab:wall','ab:swim','ab:light','ab:hook'].every(key=>keys.has(key));
  }});
  expect(report.errors).toEqual([]);
  expect(report.reachableRooms).toBe(4);
  expect([early,late]).toEqual([true,true]);
},60_000);
