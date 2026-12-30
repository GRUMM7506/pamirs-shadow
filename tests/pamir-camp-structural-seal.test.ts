import {expect,test} from 'vitest';
import {EXPEDITION} from '../src/world/expedition';
import {CAMP_LEDGE_SEAL_FLAG} from '../src/world/pamir-camp-route';
import {boundaries,ownsCell,type EntDef,type RoomDef} from '../src/world/room';
import {validateWorld} from '../src/world/validator';

const room=(id:string)=>EXPEDITION.find(d=>d.id===id)!;
function isolate(rooms:readonly RoomDef[]):RoomDef[]{
  return rooms.map(d=>{
    const rows=d.rows.map(r=>r.split(''));
    for(const b of boundaries(d)){
      const x=d.x+b.i+b.dx,y=d.y+b.j+b.dy;
      if(rooms.some(n=>ownsCell(n,x-n.x,y-n.y)))continue;
      for(let i=0;i<b.length;i++)rows[b.y+(b.dx?i:0)]![b.x+(b.dy?i:0)]='#';
    }
    return {...d,rows:rows.map(r=>r.join(''))};
  });
}
function tile(room:RoomDef,x:number,y:number,value:string):RoomDef{
  return {...room,rows:room.rows.map((r,i)=>i===y?r.slice(0,x)+value+r.slice(x+1):r)};
}
function edit(room:RoomDef,select:(e:EntDef)=>boolean,patch:Partial<EntDef>):RoomDef{
  return {...room,ents:room.ents?.map(e=>select(e)?{...e,...patch}:e)};
}
const gate=(e:EntDef)=>e.type==='gate'&&e.flag===CAMP_LEDGE_SEAL_FLAG;
const seal=(e:EntDef)=>e.type==='seal';
const ledge=room('v_ledge'),camp=room('p_camp');
const stop='Нет стартовой комнаты structural-only';
const malformed='v_ledge → p_camp: не совпадают обе стороны скрытой печати';
function issues(...rooms:RoomDef[]):string[]{
  // The missing start lets these targeted tests inspect structural errors
  // from validateWorld itself without starting the full physics graph.
  return validateWorld(isolate(rooms),{start:'structural-only'}).errors.filter(s=>s!==stop);
}

test('exact authored whole-height Camp passage agrees despite closed BREAK and masked FAKE faces',()=>{
  expect(issues(ledge,camp)).toEqual([]);
});

test.each([
  ['one sealed western tile',tile(ledge,89,7,'#'),camp],
  ['one missing eastern break tile',ledge,tile(camp,0,42,'.')],
  ['upper bypass',tile(ledge,89,5,'?'),tile(camp,0,39,'%')],
  ['wrong proof',edit(ledge,gate,{flag:'a_different_flag'}),camp],
  ['simulation-only proof override',edit(ledge,gate,{need:'ab:hook'}),camp],
  ['missing actual gate', {...ledge,ents:ledge.ents?.filter(e=>!gate(e))},camp],
  ['duplicate gate', {...ledge,ents:[...ledge.ents!,ledge.ents!.find(gate)!]},camp],
  ['nonconcealed gate',edit(ledge,gate,{concealedCampSeal:false}),camp],
  ['short gate',edit(ledge,gate,{h:4}),camp],
  ['inverted seal',ledge,edit(camp,seal,{side:'left'})],
  ['no Wings requirement',ledge,edit(camp,seal,{need:undefined})],
  ['no directional seal',ledge,{...camp,ents:camp.ents?.filter(e=>!seal(e))}],
] satisfies [string, RoomDef, RoomDef][])('rejects a corrupt Camp passage: %s',(_name,left,right)=>{
  const errors=issues(left,right);
  expect(errors).toContain(malformed);
  expect(errors.some(e=>e.includes('несогласованный проход'))).toBe(true);
});

test('an ordinary Glacier passage with one broken face still fails the old structural check',()=>{
  const glacier=room('p_glacier');
  expect(issues(glacier,camp)).toEqual([]);
  expect(issues(tile(glacier,13,0,'%'),camp)).toContain('p_camp → p_glacier несогласованный проход 13,50');
});
