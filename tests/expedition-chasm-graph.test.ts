import { expect,test } from 'vitest';
import { chasmPass } from '../src/world/expedition-chasm';
import { glowGrotto } from '../src/world/expedition-glow';
import { undergroundPool } from '../src/world/expedition-underground-pool';
import { boundaries,ownsCell,type RoomDef } from '../src/world/room';
import { validateWorld } from '../src/world/validator';

const section=[undergroundPool,chasmPass,glowGrotto];
function sealOutside(d:RoomDef):RoomDef {
  const rows=d.rows.map(row=>row.split(''));
  for(const b of boundaries(d)){
    const cx=d.x+b.i+b.dx,cy=d.y+b.j+b.dy;
    if(section.some(r=>ownsCell(r,cx-r.x,cy-r.y)))continue;
    for(let i=0;i<b.length;i++)rows[b.y+(b.dx?i:0)][b.x+(b.dy?i:0)]='#';
  }
  return {...d,rows:rows.map(row=>row.join(''))};
}
test('none of the body poses in the dry return or older lake approaches trap an early or late kit',()=>{
  const rooms=section.map(sealOutside);
  rooms[0].ents=[...rooms[0].ents??[],{type:'save',x:5,y:10},
    // Model the late-game movement set without imposing these grants on
    // authored world data or on any earlier traversal in the fragment.
    ...(['dash','double','wall','pogo','swim','light','hook'] as const).map((ability,i)=>({
      type:'shrine',ability,x:2+i,y:10,need:'chasm_test_late',
    })),
  ];
  rooms[2].ents=[...rooms[2].ents??[],{type:'lever',x:127,y:10,flag:'chasm_test_late'}];
  const shaft=[[103,1],[103,4],[103,7],[103,10],[103,13],[103,16],[103,19],
    [94,16],[94,13],[80,13],[56,11],[39,8],[39,13],[32,10],[14,12]];
  const lake=[[152,10],[152,13],[152,16],[152,19],[152,22],[152,25],
    [152,28],[152,30],[152,32],[160,32],[162,32]];
  const shore=[[128,10],[134,7],[134,4],[134,1],[114,25],[57,10]];
  let early=false,late=false;
  const report=validateWorld(rooms,{start:undergroundPool.id,final:glowGrotto.id,onReach(keys,stand){
    for(const [room,targets] of [[chasmPass,shaft],[undergroundPool,lake],[glowGrotto,shore]] as const){
      const cells=stand.get(room.id);
      expect(cells,room.id).toBeDefined();
      for(const [x,y] of targets)expect(cells?.has(x+','+y),room.id+' '+x+','+y).toBe(true);
    }
    early||=!keys.has('ab:double')&&!keys.has('ab:swim');
    late||=['ab:dash','ab:double','ab:wall','ab:pogo','ab:swim','ab:light','ab:hook'].every(key=>keys.has(key));
  }});
  expect(report.errors).toEqual([]);
  expect(report.reachableRooms).toBe(3);
  expect([early,late]).toEqual([true,true]);
},60_000);
