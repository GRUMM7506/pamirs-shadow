import {createHash} from 'node:crypto';
import {expect,test} from 'vitest';
import {T} from '../src/engine/tilemap';
import {makeOiler} from '../src/world/expedition-oiler';
import {makeFannScale} from '../src/world/expedition-fann-scale';
import {makeFannBellows} from '../src/world/expedition-fann-bellows';
import {OILER_MASK,OILER_LEGACY_MASK,isAuthoredOiler} from '../src/world/oiler-route';
import {FANN_SCALE_MASK,FANN_SCALE_LEGACY_MASK,isAuthoredFannScale} from '../src/world/fann-scale';
import {FANN_BELLOWS_MASK,FANN_BELLOWS_LEGACY_MASK,isAuthoredFannBellows} from '../src/world/fann-bellows';
import {boundaries,checkRoomShape,ownsCell,parseRoom,type RoomDef} from '../src/world/room';

const records=[
  {build:makeOiler,mask:OILER_MASK,legacy:OILER_LEGACY_MASK,authored:isAuthoredOiler,cell:[0,1],faces:[0,4],
    digest:'c848e78d9b2a656d133af1b43a7333a28b62c90b7fd2612b8d0dade357413b2e'},
  {build:makeFannScale,mask:FANN_SCALE_MASK,legacy:FANN_SCALE_LEGACY_MASK,authored:isAuthoredFannScale,cell:[1,0],faces:[8,13],
    digest:'0f1e8111e2df17dccdbd28890fc6c6fdf1fc13c95608a9ee83d474ba3a83a16e'},
  {build:makeFannBellows,mask:FANN_BELLOWS_MASK,legacy:FANN_BELLOWS_LEGACY_MASK,authored:isAuthoredFannBellows,cell:[7,2],faces:[10,14],
    digest:'e2906917ebb406b7ae33e0e531a1c3964d01eec5a41f626bdaeaf4ef00d9a7f5'},
] as const;
for(const group of records){
  test(group.build.name+' retains both exact a207e5e physical variants and canonical old mask',()=>{
    const variants:RoomDef[]=[];
    for(const connected of [false,true]){
      const room=group.build(connected),{map}=parseRoom(room),[i,j]=group.cell;
      expect(room.footprint).toEqual(group.mask);
      expect(checkRoomShape(room)).toEqual([]);
      expect(ownsCell(room,i,j)).toBe(false);
      for(let y=j*17;y<(j+1)*17;y++)for(let x=i*30;x<(i+1)*30;x++)expect(map.get(x,y)).toBe(T.SOLID);
      const faces=new Set<string>();
      for(const b of boundaries(room))for(let k=0;k<b.length;k++){
        const x=b.x+(b.dx?0:k),y=b.y+(b.dx?k:0);
        if(map.get(x,y)!==T.SOLID)faces.add(x+','+y);
      }
      expect(faces.size).toBe(group.faces[+connected]);
      expect(group.authored(room)).toBe(true);
      expect(group.authored({...room,footprint:[...group.legacy]})).toBe(true);
      expect(group.authored({...room,x:room.x+1})).toBe(false);
      expect(group.authored({...room,zone:'city'})).toBe(false);
      expect(group.authored({...room,footprint:room.footprint?.map(row=>'0'.repeat(row.length))})).toBe(false);
      const record={...room};delete record.footprint;variants.push(record);
    }
    expect(createHash('sha256').update(JSON.stringify(variants)).digest('hex')).toBe(group.digest);
  });
}
