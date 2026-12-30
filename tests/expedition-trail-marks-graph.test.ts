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
const section=[arrival,caveMouth,batHall,trailMarks,crystalWalk,maze];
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

test('real Marks and its four neighboring authored cave bodies have no reachable trap before or after Double',()=>{
  const rooms=section.map(sealedOutside);
  const mouth=rooms.find(r=>r.id===caveMouth.id)!;
  mouth.ents=[
    ...mouth.ents??[],
    // The fragment uses a gated gift to sample both attainable movement
    // balls: this room is encounterable before the real gift in the Shrine.
    {type:'shrine',ability:'double',need:F.chalk,x:30,y:10},
    {type:'lever',flag:FANN_ECHO_FLAG,x:32,y:10},
  ];
  // Standable cells use body tile y, one above the walking support.
  const critical=[[84,10],[68,10],[62,8],[22,10],[22,13],[22,16],[22,19],
    [22,22],[22,25],[22,26],[16,26],[12,26]];
  let withoutScheme=false,early=false,late=false;
  const report=validateWorld(rooms,{
    start:arrival.id,final:maze.id,
    onReach(keys,stand){
      expect(keys.has('flag:boss:dark')).toBe(false);
      if(stand.has(batHall.id)&&!keys.has('flag:'+F.quest)){
        expect(stand.has(trailMarks.id)).toBe(false);
        withoutScheme=true;
      }
      const poses=stand.get(trailMarks.id);
      if(poses){
        expect(keys.has('flag:'+F.quest)).toBe(true);
        for(const [x,y] of critical)expect(poses.has(x+','+y),x+','+y).toBe(true);
        early||=keys.has('ab:wall')&&keys.has('ab:pogo')&&keys.has('ab:light')&&!keys.has('ab:double');
        late||=keys.has('ab:double')&&keys.has('flag:'+FANN_ECHO_FLAG)&&keys.has('flag:'+F.chalk);
      }
    },
  });
  expect(report.errors).toEqual([]);
  expect(report.reachableRooms).toBe(6);
  expect([withoutScheme,early,late]).toEqual([true,true,true]);
},120_000);
