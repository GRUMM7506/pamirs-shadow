import {expect,it} from 'vitest';
import {makeSill} from '../src/world/expedition-sill';
import type {RoomDef} from '../src/world/room';
import {SILL_LAYOUT as S,SILL_ROOM,SILL_WATERMARK} from '../src/world/sill-route';
import {validateWorld} from '../src/world/validator';

const mark='flag:'+SILL_WATERMARK+' ('+SILL_ROOM+')';
const withEntities=(room:RoomDef,keep:NonNullable<RoomDef['ents']>):RoomDef=>({...room,ents:keep});
const testRoom=(room:RoomDef)=>validateWorld([room],{start:SILL_ROOM});
const tile=(room:RoomDef,x:number,y:number,char:string):RoomDef=>{
  const rows=[...room.rows];
  rows[y]=rows[y]!.slice(0,x)+char+rows[y]!.slice(x+1);
  return {...room,rows};
};

it('learns the lock only after reaching every grounded contact but does not fake the Dash payout',()=>{
  const room=makeSill();
  const result=testRoom(room);
  expect(result.errors).toEqual([]);
  expect(result.order).toContain(mark);
  expect(result.warnings).toContain('Предмет недостижим: coins@k_sill_01 (27,31)');
});

it('does not mint a solved lock for a missing, misplaced or duplicate station',()=>{
  const room=makeSill(),ents=room.ents!,actor=ents.find(e=>e.type==='sillEchoes')!;
  const other=ents.filter(e=>e!==actor);
  for(const altered of [other,[...other,{...actor,x:actor.x+1}],[...ents,actor]])
    expect(testRoom(withEntities(room,altered)).order).not.toContain(mark);
});

it('rejects a divided or unfounded sounding bank even when the room can be visited',()=>{
  const room=makeSill();
  for(const altered of [tile(room,4,S.floor-1,'#'),tile(room,S.echoes[2][0],S.floor,'.'),tile(room,S.echoes[0][0],S.floor-2,'#')])
    expect(testRoom(altered).order).not.toContain(mark);
});

it('does not manufacture a lock proof with missing or mislabeled bars',()=>{
  const room=makeSill(),ents=room.ents!,bar=ents.find(e=>e.flag===SILL_WATERMARK)!;
  const other=ents.filter(e=>e!==bar);
  for(const altered of [other,[...other,{...bar,need:'ab:double'}],[...other,{...bar,h:Number(bar.h)-1}]])
    expect(testRoom(withEntities(room,altered)).order).not.toContain(mark);
});

it('records the real late burst only with both moves and never bypasses a missing contact or stone',()=>{
  const room=makeSill(), warning='Предмет недостижим: coins@k_sill_01 (27,31)';
  const withKit=(r:RoomDef,kit:readonly string[])=>withEntities(r,[
    ...r.ents!,...kit.map((ability,i)=>({type:'shrine',x:2+i,y:10,ability})),
  ]);
  for(const k of [['double'],['dash']])expect(testRoom(withKit(room,k)).warnings).toContain(warning);
  const skilled=withKit(room,['double','dash']);
  const exact=testRoom(skilled);
  expect(exact.errors).toEqual([]);
  expect(exact.warnings).toEqual([]);
  const blocked=testRoom(withEntities(skilled,skilled.ents!.filter(e=>e.type!=='sillEchoes')));
  expect(blocked.order).not.toContain(mark);
  expect(blocked.warnings).toContain(warning);
  const seal=Array.from({length:S.floor-S.lip[1]+9},(_,i)=>S.lip[1]-8+i)
    .reduce((r,y)=>tile(r,S.lip[0]-1,y,'#'),skilled);
  expect(testRoom(seal).warnings).toContain(warning);
});
