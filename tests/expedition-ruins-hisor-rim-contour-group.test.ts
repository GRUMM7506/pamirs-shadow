import {createHash} from 'node:crypto';
import {expect,test} from 'vitest';
import {T} from '../src/engine/tilemap';
import {makeLine} from '../src/world/expedition-line';
import {makeRail} from '../src/world/expedition-rail';
import {makeDye} from '../src/world/expedition-dye';
import {makeVault} from '../src/world/expedition-vault';
import {makeRimRiverEnd} from '../src/world/expedition-rim-river-end';
import {LINE_MASK,LINE_LEGACY_MASK,isAuthoredLine} from '../src/world/line-route';
import {SOGD_RAIL_MASK,SOGD_RAIL_LEGACY_MASK,isAuthoredSogdRail} from '../src/world/sogd-shutters';
import {DYE_MASK,DYE_LEGACY_MASK,isAuthoredDye} from '../src/world/dye-route';
import {VAULT_MASK,VAULT_LEGACY_MASK,isAuthoredVault} from '../src/world/vault-route';
import {HISOR_DUNGEON_MASK,HISOR_DUNGEON_LEGACY_MASK,isAuthoredHisorDungeon,makeHisorDungeon} from '../src/world/expedition-hisor-dungeon';
import {HISOR_OPEN_LEDGER_MASK,HISOR_OPEN_LEDGER_LEGACY_MASK,isAuthoredHisorOpenLedger,makeHisorOpenLedger} from '../src/world/expedition-hisor-ledger';
import {RIM_RIVER_END_MASK,RIM_RIVER_END_LEGACY_MASK,isAuthoredRimRiverEnd} from '../src/world/river-rim-end-route';
import {boundaries,checkRoomShape,ownsCell,parseRoom,type RoomDef} from '../src/world/room';

const groups=[
  {rooms:Array.from({length:16},(_,i)=>makeLine(!!(i&1),!!(i&2),!!(i&4),!!(i&8))),mask:LINE_MASK,legacy:LINE_LEGACY_MASK,authored:isAuthoredLine,cell:[1,0],faces:[0,5,4,9,4,9,8,13,5,10,9,14,9,14,13,18],digest:'ffecaf7da91e3ac2200f602f52e753d1ce459fc0d4bab70a6ae1678485a70a32'},
  {rooms:[makeRail(false),makeRail(true)],mask:SOGD_RAIL_MASK,legacy:SOGD_RAIL_LEGACY_MASK,authored:isAuthoredSogdRail,cell:[1,0],faces:[9,13],digest:'b0402bafdbea9ea77ac725af4e7a3da660e3308e95db5bcfca05858d159c6c7d'},
  {rooms:Array.from({length:4},(_,i)=>makeDye(!!(i&1),!!(i&2))),mask:DYE_MASK,legacy:DYE_LEGACY_MASK,authored:isAuthoredDye,cell:[0,1],faces:[0,4,5,9],digest:'717aefad1362ce527f19966730f6f0bd6b1c868bf81a11e38858c5b693df2946'},
  {rooms:Array.from({length:4},(_,i)=>makeVault(!!(i&1),!!(i&2))),mask:VAULT_MASK,legacy:VAULT_LEGACY_MASK,authored:isAuthoredVault,cell:[3,2],faces:[0,5,4,9],digest:'1cd356b07eaa82e98d94b0365ee95a677bbca506efec4a833cc0dc1c52a2675f'},
  {rooms:Array.from({length:4},(_,i)=>makeHisorDungeon(!!(i&1),!!(i&2))),mask:HISOR_DUNGEON_MASK,legacy:HISOR_DUNGEON_LEGACY_MASK,authored:isAuthoredHisorDungeon,cell:[3,1],faces:[0,5,5,10],digest:'09cf61ee1f524fc8a97ffac8806f019515d96cdefb04872f4491b7571091108d'},
  {rooms:Array.from({length:8},(_,i)=>makeHisorOpenLedger(!!(i&1),!!(i&2),!!(i&4))),mask:HISOR_OPEN_LEDGER_MASK,legacy:HISOR_OPEN_LEDGER_LEGACY_MASK,authored:isAuthoredHisorOpenLedger,cell:[4,0],faces:[0,4,4,8,5,9,9,13],digest:'1df65ef70a67c48f981d3b264c3cc5d63eb563755277e0dde371fda0f6d266ed'},
  {rooms:[makeRimRiverEnd(false),makeRimRiverEnd(true)],mask:RIM_RIVER_END_MASK,legacy:RIM_RIVER_END_LEGACY_MASK,authored:isAuthoredRimRiverEnd,cell:[0,1],faces:[0,4],digest:'e596215f9e4af8507b03a55492171c149b3307088a8b74e24da2fc7958083bf8'},
] as const;
for(const group of groups){
  test(group.rooms[0]!.id+' retains exact a207e5e geometry and physical builder variants',()=>{
    const variants:RoomDef[]=[];
    for(const [index,room] of group.rooms.entries()){
      expect(room.footprint).toEqual(group.mask);
      expect(checkRoomShape(room)).toEqual([]);
      const {map}=parseRoom(room),[i,j]=group.cell;
      expect(ownsCell(room,i,j)).toBe(false);
      for(let y=j*17;y<(j+1)*17;y++)for(let x=i*30;x<(i+1)*30;x++)expect(map.get(x,y)).toBe(T.SOLID);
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
