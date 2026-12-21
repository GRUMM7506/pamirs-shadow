import { expect,test } from 'vitest';
import { glowGrotto } from '../src/world/expedition-glow';
import { wingShrine } from '../src/world/expedition-wing';
import { fannDark } from '../src/world/expedition-fann-dark';
import { boundaries,ownsCell,type RoomDef } from '../src/world/room';
import { FANN_ECHO_FLAG } from '../src/world/fann-echo';
import { validateWorld } from '../src/world/validator';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';

const section=[wingShrine,glowGrotto,fannDark];
function sealOutside(d:RoomDef):RoomDef {
  const rows=d.rows.map(row=>row.split(''));
  for(const b of boundaries(d)){
    const cx=d.x+b.i+b.dx,cy=d.y+b.j+b.dy;
    if(section.some(r=>ownsCell(r,cx-r.x,cy-r.y)))continue;
    for(let i=0;i<b.length;i++)rows[b.y+(b.dx?i:0)][b.x+(b.dy?i:0)]='#';
  }
  return {...d,rows:rows.map(row=>row.join(''))};
}
test('grotto routes and four side landings have no trap before Echo or with later attained powers',()=>{
  const rooms=section.map(sealOutside);
  rooms[0].ents=[...rooms[0].ents??[],{type:'save',x:21,y:10},
    // Provide the abilities/proofs normally acquired outside the excerpt, on
    // the original Shrine west floor. Neither fake awards nor test floors
    // modify the live Glow, Dark or their shared gates.
    {type:'lever',flag:SOGD_PUBLIC,x:7,y:10},{type:'lever',flag:FANN_ECHO_FLAG,x:9,y:10},
    ...(['dash','wall','pogo','light'] as const).map((ability,i)=>({type:'shrine',ability,x:35+i,y:8,need:FANN_ECHO_FLAG})),
  ];
  let pre=false,late=false;
  const stable=[[3,10],[13,13],[13,16],[13,19],[13,22],[20,25],[20,28],[20,31],
    [20,34],[14,37],[14,40],[14,43],[14,46],[57,10],[100,16],[114,25]];
  const report=validateWorld(rooms,{start:wingShrine.id,final:fannDark.id,onReach(keys,stand){
    const grotto=stand.get(glowGrotto.id);
    expect(grotto).toBeDefined();
    for(const [x,y] of stable)expect(grotto?.has(x+','+y),x+','+y).toBe(true);
    const echo=keys.has('flag:'+FANN_ECHO_FLAG);
    if(!echo){expect(stand.has(fannDark.id)).toBe(false);pre=true;}
    const heart=stand.get(fannDark.id);
    if(heart){
      expect(echo).toBe(true);
      for(const [x,y] of [[104,1],[104,4],[104,7],[103,10],[83,8],[71,10]])
        expect(heart.has(x+','+y),x+','+y).toBe(true);
      late||=keys.has('ab:wall')&&keys.has('ab:double')&&keys.has('ab:pogo');
    }
  }});
  expect(report.errors).toEqual([]);
  expect(report.reachableRooms).toBe(3);
  expect([pre,late]).toEqual([true,true]);
},60_000);
