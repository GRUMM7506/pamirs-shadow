import {expect,test,vi} from 'vitest';
import {EXPEDITION} from '../src/world/expedition';
import {validateWorld} from '../src/world/validator';
import {KITCHEN_GUIDE_ROOM,KITCHEN_ROOM} from '../src/world/expedition-home-kitchen';
import {STAIRS_ROOM,makeHomeStairs} from '../src/world/expedition-home-stairs';
import {HOME} from '../src/world/flooded-home';
import type {RoomDef} from '../src/world/room';
import {LAKE_DOOR_LAYOUT as L} from '../src/world/lake-door';
import {LAKE_DOOR_ROOM_PROOF,lakeDoorHookMounted} from '../src/story/expedition-lake-door-route';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
const bell=EXPEDITION.find(r=>r.id===KITCHEN_GUIDE_ROOM)!;
const kitchen=EXPEDITION.find(r=>r.id===KITCHEN_ROOM)!;
const stairs=makeHomeStairs(true,true);
// Same bounded original household course: the actual quest-giver,
// Swim shrine and real old two-way Kitchen path are all preserved.
const guide={...bell,
  rows:bell.rows.map((r,y)=>y>=40&&y<=44?r.slice(0,29)+'#'+r.slice(30)
    :y===84?r.slice(0,13)+'####'+r.slice(17):r),
  ents:[...bell.ents!.filter(e=>e.type!=='gate'||e.flag===HOME.quest),{type:'shrine',x:49,y:10,ability:'swim'}],
};
const key='flag:'+LAKE_DOOR_ROOM_PROOF;
function prove(room:RoomDef){
  let keys:ReadonlySet<string>=new Set();
  const bounded={...room,rows:room.rows.map((r,y)=>y>=6&&y<=10?'#'+r.slice(1):r),ents:room.ents?.filter(e=>!(e.type==='gate'&&e.x===0&&e.y===6))};
  const result=validateWorld([guide,kitchen,bounded],{start:KITCHEN_GUIDE_ROOM,final:STAIRS_ROOM,onReach:k=>{keys=k;}});
  return {result,keys};
}
test('actual reachable interior hook is a new witnessed dry action after the real flooded-home quest, not West',()=>{
  expect(lakeDoorHookMounted(stairs)).toBe(true);
  const {result,keys}=prove(stairs);
  expect(result.errors).toEqual([]);expect(result.reachableRooms).toBe(3);
  for(const k of [HOME.quest,HOME.kitchen,HOME.raised,HOME.rubbing,LAKE_DOOR_ROOM_PROOF])expect(keys.has('flag:'+k),k).toBe(true);
  expect(keys.has('flag:design:west')).toBe(false);
  expect(result.order.indexOf('flag:'+HOME.quest+' ('+KITCHEN_GUIDE_ROOM+')')).toBeLessThan(result.order.indexOf(key+' ('+STAIRS_ROOM+')'));
},120000);
test('validator denies misplaced, unsupported and duplicate hook even with actual old quest reachable',()=>{
  const [x,y]=L.hook;
  const misplaced={...stairs,ents:stairs.ents!.map(e=>e.type==='lakeDoorHook'?{...e,x:x+1}:e)};
  const unsupported={...stairs,rows:stairs.rows.map((r,i)=>i===y+1?r.slice(0,x)+'.'+r.slice(x+1):r)};
  const duplicate={...stairs,ents:[...stairs.ents!,{type:'lakeDoorHook',x,y}]};
  for(const room of [misplaced,unsupported,duplicate]){
    expect(lakeDoorHookMounted(room)).toBe(false);
    const {keys}=prove(room);
    expect(keys.has('flag:'+HOME.quest)).toBe(true);
    expect(keys.has(key)).toBe(false);
  }
},180000);
test('reachable dry hook without actual quest source still cannot grant design:room; historical room unchanged',()=>{
  const [x,y]=L.hook;
  const noQuest={...stairs,ents:stairs.ents!.map(e=>e.type==='start'?{...e,x,y}:e)};
  let keys:ReadonlySet<string>=new Set();
  validateWorld([noQuest],{start:STAIRS_ROOM,final:STAIRS_ROOM,onReach:k=>{keys=k;}});
  expect(keys.has('flag:'+HOME.quest)).toBe(false);expect(keys.has(key)).toBe(false);
  expect(lakeDoorHookMounted(makeHomeStairs(true,false))).toBe(false);
},60000);
