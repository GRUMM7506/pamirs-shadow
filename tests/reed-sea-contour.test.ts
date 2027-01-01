import {createHash} from 'node:crypto';
import {expect,test} from 'vitest';
import {T} from '../src/engine/tilemap';
import {makeReedSea,REED_SEA_MASK,REED_SEA_LEGACY_MASK,isAuthoredReedSea,reedServiceMounted} from '../src/world/expedition-reed-sea';
import {boundaries,checkRoomShape,ownsCell,parseRoom,type RoomDef} from '../src/world/room';

test('only the remaining false western cell retires; both service-loop modules and all 32 native variants preserve exact physical data',()=>{
  const variants:RoomDef[]=[];
  const faces=[0,5,5,10,4,9,9,14,5,10,10,15,9,14,14,19,0,5,5,10,4,9,9,14,5,10,10,15,9,14,14,19];
  for(let i=0;i<32;i++){
    const room=makeReedSea(!!(i&1),!!(i&2),!!(i&4),!!(i&8),!!(i&16));
    expect(room.footprint).toEqual(REED_SEA_MASK);
    expect(checkRoomShape(room)).toEqual([]);
    expect(ownsCell(room,0,2)).toBe(false);
    expect(ownsCell(room,1,3)).toBe(true);
    expect(ownsCell(room,2,3)).toBe(true);
    const {map}=parseRoom(room);
    for(let y=34;y<51;y++)for(let x=0;x<30;x++)expect(map.get(x,y)).toBe(T.SOLID);
    const openings=new Set<string>();
    for(const b of boundaries(room))for(let k=0;k<b.length;k++){
      const x=b.x+(b.dx?0:k),y=b.y+(b.dx?k:0);
      if(map.get(x,y)!==T.SOLID)openings.add(x+','+y);
    }
    expect(openings.size).toBe(faces[i]);
    expect(reedServiceMounted(room)).toBe(!!(i&4)&&!!(i&16));
    expect(isAuthoredReedSea(room)).toBe(true);
    expect(isAuthoredReedSea({...room,footprint:[...REED_SEA_LEGACY_MASK]})).toBe(true);
    expect(isAuthoredReedSea({...room,x:room.x+1})).toBe(false);
    expect(isAuthoredReedSea({...room,zone:'city'})).toBe(false);
    expect(isAuthoredReedSea({...room,footprint:['00100','11111','01001','00111']})).toBe(false);
    const record={...room};delete record.footprint;variants.push(record);
  }
  expect(createHash('sha256').update(JSON.stringify(variants)).digest('hex')).toBe('fea845870dda860a152b3626586785cfd1225c2b7f05c2da70c36c712ff2dde7');
});
