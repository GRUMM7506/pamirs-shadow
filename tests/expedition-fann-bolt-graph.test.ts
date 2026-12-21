import { expect,test } from 'vitest';
import { fannAir } from '../src/world/expedition-fann-air';
import { fannBolt } from '../src/world/expedition-fann-bolt';
import { fannReturn } from '../src/world/expedition-fann-return';
import { roots } from '../src/world/expedition-roots';
import { FANN_DRAIN_LATCH } from '../src/world/fann-drain';
import { FANN_ECHO_FLAG } from '../src/world/fann-echo';
import { boundaries,ownsCell,type RoomDef } from '../src/world/room';
import { validateWorld } from '../src/world/validator';

const section=[fannAir,fannBolt,fannReturn,roots];
function sealOutside(d:RoomDef):RoomDef {
  const rows=d.rows.map(row=>row.split(''));
  for(const b of boundaries(d)){
    const cx=d.x+b.i+b.dx,cy=d.y+b.j+b.dy;
    if(section.some(r=>ownsCell(r,cx-r.x,cy-r.y)))continue;
    for(let i=0;i<b.length;i++)rows[b.y+(b.dx?i:0)][b.x+(b.dy?i:0)]='#';
  }
  return {...d,rows:rows.map(row=>row.join(''))};
}
test('the whole shaft is dry-returnable before Echo; both original mouths work only after the real bolt proof',()=>{
  const rooms=section.map(sealOutside);
  rooms[0].ents=[...rooms[0].ents??[],{type:'save',x:4,y:10},{type:'lever',flag:FANN_ECHO_FLAG,x:88,y:10},
    // Model previously acquired optional moves in a test excerpt, not
    // a new ability reward or door in the authored shelf.
    ...(['dash','wall','pogo','swim','double','light','hook'] as const).map((ability,i)=>({
      type:'shrine',ability,x:7+i,y:10,need:FANN_DRAIN_LATCH,
    })),
  ];
  const shaft=[[104,64],[104,61],[104,58],[104,55],[104,52],[96,52],[96,49],[96,46],
    [96,43],[96,40],[96,37],[104,37],[104,34],[104,31],[104,28],[104,25],[104,22],[99,22],
    [99,19],[99,16],[99,13],[55,13],[49,16],[49,19],[49,22],[49,25],[49,27],[8,27],
    [44,13],[44,10],[44,7],[44,4]];
  let beforeEcho=false,late=false;
  const report=validateWorld(rooms,{start:fannAir.id,final:fannReturn.id,onReach(keys,stand){
    const bolt=stand.get(fannBolt.id);
    expect(bolt).toBeDefined();
    for(const [x,y] of shaft)expect(bolt?.has(x+','+y),x+','+y).toBe(true);
    const echo=keys.has('flag:'+FANN_ECHO_FLAG), latch=keys.has('flag:'+FANN_DRAIN_LATCH);
    beforeEcho||=!echo;
    if(latch)expect(echo).toBe(true);
    expect(stand.has(fannReturn.id)).toBe(latch);
    expect(stand.has(roots.id)).toBe(latch);
    if(latch){
      expect(bolt?.has('44,1')).toBe(true);
      expect(stand.get(fannReturn.id)?.has('85,27')).toBe(true);
      expect(stand.get(roots.id)?.has('14,45')).toBe(true);
    }
    late||=latch&&['ab:dash','ab:wall','ab:pogo','ab:swim','ab:double','ab:light','ab:hook'].every(k=>keys.has(k));
  }});
  expect(report.errors).toEqual([]);
  expect(report.reachableRooms).toBe(4);
  // The solver automatically uses a reachable actuator in the same
  // fixed point as its Echo key; native routes test the no-strike gap.
  expect([beforeEcho,late]).toEqual([true,true]);
},60_000);
