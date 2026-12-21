import { trailRope } from '../src/world/expedition-trail-rope';
import { trailMirror } from '../src/world/expedition-trail-mirror';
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
const section=[arrival,caveMouth,batHall,trailMarks,trailFault,trailMirror,trailRope,crystalWalk,maze];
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

test('Rope, Mirror, the Fault subfloor, and all six adjacent test-world bodies have no reachable trap before or after Double',()=>{
  const rooms=section.map(sealedOutside);
  const mouth=rooms.find(r=>r.id===caveMouth.id)!;
  mouth.ents=[
    ...mouth.ents??[],
    // The fragment uses a gated gift to sample both attainable movement
    // balls: this room is encounterable before the real gift in the Shrine.
    {type:'shrine',ability:'double',need:F.aligned,x:30,y:10},
    {type:'lever',flag:FANN_ECHO_FLAG,x:32,y:10},
  ];
  // Standable cells use body tile y, one above the walking support.
  const bypass=[[32,27],[32,30],[32,33],[32,36],[32,39],[32,42],[32,45],[32,48],[44,48]];
  const optics=[[74,2],[74,5],[74,8],[74,10],[74,13],[74,16],[74,19],[74,22],[74,25],
    [74,26],[65,26],[48,10]];
  const shaft=[[3,27],[9,30],[9,32],[9,34],[23,31],[23,28],[23,25],[23,22],[23,19],[34,22],[40,24],[44,24],[44,21],[24,13]];
  let beforeRim=false,beforeDouble=false,beforeTie=false,late=false;
  const report=validateWorld(rooms,{
    start:arrival.id,final:maze.id,
    onReach(keys,stand){
      expect(keys.has('flag:boss:dark')).toBe(false);
      const fault=stand.get(trailFault.id);
      if(fault){
        for(const [x,y] of bypass)expect(fault.has(x+','+y),x+','+y).toBe(true);
        if(!keys.has('flag:'+F.rim)){
          expect(stand.has(trailMirror.id)).toBe(false);
          beforeRim=true;
        }
      }
      const rope=stand.get(trailRope.id);
      if (rope) {
        expect(keys.has('flag:'+F.aligned)).toBe(true);
        for(const [x,y] of shaft)expect(rope.has(x+','+y),x+','+y).toBe(true);
        if(keys.has('flag:'+F.rope))expect(rope.has('44,18')).toBe(true);
        else beforeTie=true;
      }
      const mirror=stand.get(trailMirror.id);
      if(mirror){
        expect(keys.has('flag:'+F.rim)).toBe(true);
        if(!keys.has('flag:'+F.aligned))expect(stand.has(trailRope.id)).toBe(false);
        for(const [x,y] of optics)expect(mirror.has(x+','+y),x+','+y).toBe(true);
        beforeDouble||=keys.has('ab:wall')&&keys.has('ab:pogo')&&keys.has('ab:light')&&!keys.has('ab:double');
        late||=keys.has('ab:double')&&keys.has('flag:'+FANN_ECHO_FLAG)&&keys.has('flag:'+F.aligned);
      }
    },
  });
  expect(report.errors).toEqual([]);
  expect(report.reachableRooms).toBe(9);
  expect([beforeRim,beforeDouble,beforeTie,late]).toEqual([true,true,true,true]);
},120_000);
