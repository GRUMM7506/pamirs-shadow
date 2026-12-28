import {createHash} from 'node:crypto';
import {expect,test} from 'vitest';
import {T} from '../src/engine/tilemap';
import {makeWaterGauge,WATER_GAUGE_MASK,WATER_GAUGE_LEGACY_MASK,isAuthoredWaterGauge} from '../src/world/expedition-water-gauge';
import {makeBrokenSpur,BROKEN_SPUR_MASK,BROKEN_SPUR_LEGACY_MASK,isAuthoredBrokenSpur} from '../src/world/expedition-broken-spur';
import {diver,EXPEDITION_PIER_MASK,EXPEDITION_PIER_LEGACY_MASK,isAuthoredExpeditionPier} from '../src/world/expedition-diver';
import {ordinaryLadder,ORDINARY_LADDER_MASK,ORDINARY_LADDER_LEGACY_MASK,isAuthoredOrdinaryLadder,ladderDropOnly} from '../src/world/expedition-ordinary-ladder';
import {boundaries,checkRoomShape,ownsCell,parseRoom,type RoomDef} from '../src/world/room';

const records=[
  {rooms:[makeWaterGauge(false),makeWaterGauge(true)],mask:WATER_GAUGE_MASK,legacy:WATER_GAUGE_LEGACY_MASK,authored:isAuthoredWaterGauge,cells:[[2,0],[1,3]],faces:[8,13],digest:'fc44c51c24ce3bda83f3f3090368b6099534670d9283376b96a640aebb2c29f6'},
  {rooms:[diver.find(r=>r.id==='l_cave')!],mask:['111','100'],legacy:null,authored:null,cells:[[2,1]],faces:[14],digest:'c79a790770643102e65c67aa3814d60bce01f2f76b6632b72e0c97a6f16092ba'},
  {rooms:[diver.find(r=>r.id==='l_pier')!],mask:EXPEDITION_PIER_MASK,legacy:EXPEDITION_PIER_LEGACY_MASK,authored:isAuthoredExpeditionPier,cells:[[2,1]],faces:[22],digest:'87f3e833afa4fa0ee3c7f9ca67d5fbf969356c31658555ac9711ddc7656896a6'},
  {rooms:Array.from({length:4},(_,i)=>makeBrokenSpur(!!(i&2),!!(i&1))),mask:BROKEN_SPUR_MASK,legacy:BROKEN_SPUR_LEGACY_MASK,authored:isAuthoredBrokenSpur,cells:[[0,2]],faces:[9,13,14,18],digest:'4b4f5f5bfbd2dfc80944542827215104302333182879b57e9699a58a771432a6'},
  {rooms:[ordinaryLadder],mask:ORDINARY_LADDER_MASK,legacy:ORDINARY_LADDER_LEGACY_MASK,authored:isAuthoredOrdinaryLadder,cells:[[1,2]],faces:[11],digest:'aca31b1de8f7d89c5a5b2cbb26b81aaa5493f0addb9a2ff6b6a1545495651f89'},
] as const;
for(const group of records){
  test(group.rooms[0]!.id+' retains exact a207e5e physical variants, decor and real faces',()=>{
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
      if(group.authored&&group.legacy){
        expect(group.authored(room)).toBe(true);
        expect(group.authored({...room,footprint:[...group.legacy]})).toBe(true);
        expect(group.authored({...room,x:room.x+1})).toBe(false);
        expect(group.authored({...room,zone:'city'})).toBe(false);
        expect(group.authored({...room,footprint:room.footprint?.map(row=>'0'.repeat(row.length))})).toBe(false);
      }
      const record={...room};delete record.footprint;variants.push(record);
    }
    expect(createHash('sha256').update(JSON.stringify(variants)).digest('hex')).toBe(group.digest);
  });
}
test('nearby Grotto untouched and both Ladder top mouths preserve exact directional semantics',()=>{
  const grotto=diver.find(r=>r.id==='l_ruinsub')!;
  const old={...grotto};delete old.footprint;
  expect(grotto.footprint).toEqual(['110','111','010']);
  expect(createHash('sha256').update(JSON.stringify([old])).digest('hex')).toBe('ad4b8447e116881c89aa5cd660977d6cba471c9f8076bd5784a80961f9d8776a');
  for(const room of [ordinaryLadder,{...ordinaryLadder,footprint:[...ORDINARY_LADDER_LEGACY_MASK]}]){
    for(let x=13;x<=16;x++)expect(ladderDropOnly(room,x)).toBe(false);
    for(let x=22;x<=24;x++)expect(ladderDropOnly(room,x)).toBe(true);
  }
});
