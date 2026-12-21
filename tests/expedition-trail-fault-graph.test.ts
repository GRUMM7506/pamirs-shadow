import { trailFault } from '../src/world/expedition-trail-fault';
import { expect,test } from 'vitest';
import { build } from '../src/world/expedition-build';
import { batHall } from '../src/world/expedition-bat-hall';
import { caveMouth } from '../src/world/expedition-cave-mouth';
import { crystalWalk } from '../src/world/expedition-crystal';
import { FANN_TRAIL as F } from '../src/world/fann-trail';
import { trailMarks } from '../src/world/expedition-trail-marks';
import { maze } from '../src/world/expedition-maze';
import { FANN_ECHO_FLAG } from '../src/world/fann-echo';
import { boundaries,ownsCell,type RoomDef } from '../src/world/room';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
import { validateWorld } from '../src/world/validator';

// Keep the real arches between these five rooms. The replacement room
// outside them only supplies the abilities already held at the Mouth.
const arrival=build('validation_cave_arrival','Previous approach',-20,10,['1'],{
  piers:[[0,29,11]],openings:[[29,6,29,10]],
},[
  {type:'start',x:6,y:10},
  {type:'save',x:6,y:10},
  {type:'gate',x:29,y:6,h:5,flag:SOGD_PUBLIC},
  ...(['dash','pogo','wall','swim','light'] as const).map((ability,i)=>({type:'shrine',ability,x:8+i,y:10})),
  {type:'lever',flag:SOGD_PUBLIC,x:15,y:10},
],{zone:'caves'});
const section=[arrival,caveMouth,batHall,trailMarks,trailFault,crystalWalk,maze];
function sealedOutside(room:RoomDef):RoomDef {
  const rows=room.rows.map(row=>row.split(''));
  for(const b of boundaries(room)){
    const cx=room.x+b.i+b.dx,cy=room.y+b.j+b.dy;
    if(section.some(r=>ownsCell(r,cx-r.x,cy-r.y)))continue;
    for(let k=0;k<b.length;k++)
      rows[b.y+(b.dx?k:0)][b.x+(b.dy?k:0)]='#';
  }
  return {...room,rows:rows.map(row=>row.join(''))};
}

test('real Fault and its five neighboring authored cave bodies have no reachable trap before or after Double',()=>{
  const rooms=section.map(sealedOutside);
  const mouth=rooms.find(r=>r.id===caveMouth.id)!;
  mouth.ents=[
    ...mouth.ents??[],
    // The fragment uses a gated gift to sample both attainable movement
    // balls: this room is encounterable before the real gift in the Shrine.
    {type:'shrine',ability:'double',need:F.rim,x:30,y:10},
    {type:'lever',flag:FANN_ECHO_FLAG,x:32,y:10},
  ];
  // Standable cells use body tile y, one above the walking support.
  const critical=[[84,27],[74,25],[64,27],[50,27],[50,24],[50,21],
    [50,18],[50,15],[45,15],[39,15],[33,15],[36,37],[56,37]];
  let withoutChalk=false,early=false,late=false;
  const report=validateWorld(rooms,{
    start:arrival.id,final:maze.id,
    onReach(keys,stand){
      expect(keys.has('flag:boss:dark')).toBe(false);
      if(stand.has(trailMarks.id)&&!keys.has('flag:'+F.chalk)){
        expect(stand.has(trailFault.id)).toBe(false);
        withoutChalk=true;
      }
      const poses=stand.get(trailFault.id);
      if(poses){
        expect(keys.has('flag:'+F.chalk)).toBe(true);
        for(const [x,y] of critical)expect(poses.has(x+','+y),x+','+y).toBe(true);
        early||=keys.has('ab:wall')&&keys.has('ab:pogo')&&keys.has('ab:light')&&!keys.has('ab:double');
        late||=keys.has('ab:double')&&keys.has('flag:'+FANN_ECHO_FLAG)&&keys.has('flag:'+F.rim);
      }
    },
  });
  expect(report.errors).toEqual([]);
  expect(report.reachableRooms).toBe(7);
  expect([withoutChalk,early,late]).toEqual([true,true,true]);
},120_000);
