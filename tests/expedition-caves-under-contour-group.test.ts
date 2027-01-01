import {createHash} from 'node:crypto';
import {expect,test} from 'vitest';
import {T} from '../src/engine/tilemap';
import {echo} from '../src/world/expedition-echo';
import {makeSharifArch} from '../src/world/expedition-sharif-arch';
import {makeGlowGrotto} from '../src/world/expedition-glow';
import {makeUnderHall} from '../src/world/expedition-under-hall';
import {makeFrame} from '../src/world/expedition-frame';
import {FANN_ECHO_MASK,FANN_ECHO_LEGACY_MASK,isAuthoredFannEcho} from '../src/world/fann-echo';
import {SHARIF_ARCH_MASK,SHARIF_ARCH_LEGACY_MASK,isAuthoredSharifArch} from '../src/world/sharif-arch-route';
import {GLOW_MASK,GLOW_LEGACY_MASK,isAuthoredGlow} from '../src/world/glow-canonical';
import {UNDER_HALL_MASK,UNDER_HALL_LEGACY_MASK,isAuthoredUnderHall} from '../src/world/under-hall-route';
import {FRAME_MASK,FRAME_LEGACY_MASK,isAuthoredFrame} from '../src/world/frame-route';
import {boundaries,checkRoomShape,ownsCell,parseRoom,type RoomDef} from '../src/world/room';

const groups=[
  {rooms:[echo],mask:FANN_ECHO_MASK,legacy:FANN_ECHO_LEGACY_MASK,authored:isAuthoredFannEcho,cells:[[2,1]],faces:[9],digest:'2ad09b116ea182b209be6b69889e79cc99b5993eee78f0f865660ffb0cbf73ef'},
  {rooms:Array.from({length:8},(_,i)=>makeSharifArch(!!(i&1),!!(i&2),!!(i&4))),mask:SHARIF_ARCH_MASK,legacy:SHARIF_ARCH_LEGACY_MASK,authored:isAuthoredSharifArch,cells:[[0,2],[4,2]],faces:[0,5,10,15,0,5,15,20],digest:'7aea29319e33d1f062c8b84758bf2b0a9b11a1f690367347fe9a56261794bf4e'},
  {rooms:[makeGlowGrotto(false),makeGlowGrotto(true)],mask:GLOW_MASK,legacy:GLOW_LEGACY_MASK,authored:isAuthoredGlow,cells:[[3,2]],faces:[13,17],digest:'a5494348d2eb722075fe54595447fe77c9dc5d7b02436e7072673052194232dd'},
  {rooms:Array.from({length:8},(_,i)=>makeUnderHall(!!(i&1),!!(i&2),!!(i&4))),mask:UNDER_HALL_MASK,legacy:UNDER_HALL_LEGACY_MASK,authored:isAuthoredUnderHall,cells:[[3,1]],faces:[0,5,5,10,4,9,9,14],digest:'1ac7a6fb9e2a6cd26e6155865585c0a50a4440cdca29c2d00f3be832e8d2038a'},
  {rooms:Array.from({length:16},(_,i)=>makeFrame(!!(i&1),!!(i&2),!!(i&4),!!(i&8))),mask:FRAME_MASK,legacy:FRAME_LEGACY_MASK,authored:isAuthoredFrame,cells:[[0,2]],faces:[0,4,5,9,4,8,9,13,5,9,10,14,9,13,14,18],digest:'0e953dd0c41fee3983ae9b856a88c32a362d08c0ab91dbad145d89554b66dc51'},
] as const;
for(const group of groups){
  test(group.rooms[0]!.id+' keeps exact a207e5e geometry, entities, decorations and all physical builder variants',()=>{
    const variants:RoomDef[]=[];
    for(const [index,room] of group.rooms.entries()){
      expect(room.footprint).toEqual(group.mask);
      expect(checkRoomShape(room)).toEqual([]);
      const {map}=parseRoom(room);
      for(const [i,j] of group.cells){
        expect(ownsCell(room,i,j)).toBe(false);
        for(let y=j*17;y<(j+1)*17;y++)for(let x=i*30;x<(i+1)*30;x++)expect(map.get(x,y)).toBe(T.SOLID);
      }
      const faces=new Set<string>();
      for(const b of boundaries(room))for(let k=0;k<b.length;k++){
        const x=b.x+(b.dx?0:k),y=b.y+(b.dx?k:0);
        if(map.get(x,y)!==T.SOLID)faces.add(x+','+y);
      }
      expect(faces.size).toBe(group.faces[index]);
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
