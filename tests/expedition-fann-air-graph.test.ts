import { expect,test } from 'vitest';
import { fannAir } from '../src/world/expedition-fann-air';
import { fannDrain } from '../src/world/expedition-fann-drain';
import { fannReturn } from '../src/world/expedition-fann-return';
import { fannSiphon } from '../src/world/expedition-fann-siphon';
import { boundaries,ownsCell,type RoomDef } from '../src/world/room';
import { validateWorld } from '../src/world/validator';
import { FANN_ECHO_FLAG } from '../src/world/fann-echo';

const section=[fannDrain,fannAir,fannReturn,fannSiphon];
function sealOutside(d:RoomDef):RoomDef {
  const rows=d.rows.map(row=>row.split(''));
  for(const b of boundaries(d)){
    const cx=d.x+b.i+b.dx,cy=d.y+b.j+b.dy;
    if(section.some(r=>ownsCell(r,cx-r.x,cy-r.y)))continue;
    for(let i=0;i<b.length;i++)rows[b.y+(b.dx?i:0)][b.x+(b.dy?i:0)]='#';
  }
  return {...d,rows:rows.map(row=>row.join(''))};
}
test('both dry banks, old dry ladder, and wet refuge have exits before and after later gifts',()=>{
  const rooms=section.map(sealOutside);
  rooms[0].ents=[...rooms[0].ents??[],{type:'save',x:15,y:1},{type:'lever',flag:FANN_ECHO_FLAG,x:26,y:8}];
  rooms[1].ents=[...rooms[1].ents??[],
    // These gates stand in for progress from the rest of the world. Air
    // does not really grant a gift, latch or confrontation.
    {type:'lever',flag:'boss:dark',x:81,y:8},
    ...(['dash','wall','pogo','light','swim','double','hook'] as const).map((ability,i)=>({
      type:'shrine',ability,x:8+i,y:10,need:'boss:dark',
    })),
  ];
  const air=[[4,10],[27,8],[55,9],[75,8],[90,10],[94,13],[94,16],[94,19],[115,10],[115,13],[115,16],[115,19]];
  const drain=[[14,1],[14,4],[14,7],[26,8],[37,11],[37,14],[37,17],[37,20],[37,23],[37,26],[37,29],[37,32],[44,27],[54,27],[58,27]];
  let early=false,late=false;
  const report=validateWorld(rooms,{start:fannDrain.id,final:fannAir.id,onReach(keys,stand){
    for(const [room,poses] of [[fannAir,air],[fannDrain,drain]] as const){
      const reached=stand.get(room.id);
      expect(reached,room.id).toBeDefined();
      for(const [x,y] of poses)expect(reached?.has(x+','+y),room.id+' '+x+','+y).toBe(true);
    }
    const canDive=keys.has('ab:swim');
    if(!canDive&&!keys.has('ab:double'))early=true;
    if(canDive){
      expect(stand.get(fannAir.id)?.has('102,23')).toBe(true);
      expect(stand.get(fannAir.id)?.has('107,23')).toBe(true);
    }
    const canSiphon=canDive&&keys.has('ab:double')&&keys.has('flag:boss:dark');
    expect(stand.has(fannSiphon.id)).toBe(canSiphon);
    late||=canSiphon&&keys.has('ab:wall')&&keys.has('ab:hook')&&keys.has('ab:pogo');
  }});
  expect(report.errors).toEqual([]);
  expect(report.reachableRooms).toBe(4);
  expect([early,late]).toEqual([true,true]);
},60_000);
