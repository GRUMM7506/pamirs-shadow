import { expect,test } from 'vitest';
import { build } from '../src/world/expedition-build';
import { batHall } from '../src/world/expedition-bat-hall';
import { caveMouth } from '../src/world/expedition-cave-mouth';
import { crystalWalk } from '../src/world/expedition-crystal';
import { maze } from '../src/world/expedition-maze';
import { FANN_ECHO_FLAG } from '../src/world/fann-echo';
import { boundaries,ownsCell,type RoomDef } from '../src/world/room';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
import { validateWorld } from '../src/world/validator';

// Keep the real arches between these four rooms. The replacement room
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
const section=[arrival,caveMouth,batHall,crystalWalk,maze];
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

test('no trap on the four-room native cave graph before and after acquiring Double and answering Echo',()=>{
  const rooms=section.map(sealedOutside);
  const mouth=rooms.find(r=>r.id===caveMouth.id)!;
  mouth.ents=[
    ...mouth.ents??[],
    {type:'shrine',ability:'double',x:30,y:10},
    {type:'lever',flag:FANN_ECHO_FLAG,x:32,y:10},
  ];
  let before=false,after=false;
  const report=validateWorld(rooms,{
    start:arrival.id,final:maze.id,
    onReach(keys,stand){
      if(!stand.has(batHall.id))return;
      before||=keys.has('ab:wall')&&!keys.has('ab:double');
      after||=keys.has('ab:double')&&keys.has('flag:'+FANN_ECHO_FLAG);
    },
  });
  expect(report.errors).toEqual([]);
  expect(report.reachableRooms).toBe(5);
  expect([before,after]).toEqual([true,true]);
},120_000);
