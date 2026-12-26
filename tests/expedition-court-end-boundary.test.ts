import {expect,it} from 'vitest';
import {makeRimCourtRoad} from '../src/world/expedition-rim-court-road';
import {makeRimCourtEnd} from '../src/world/expedition-rim-court-end';
import {RIM_COURT_END_LAYOUT as L,RIM_COURT_END_GATE as gate} from '../src/world/court-rim-end-route';
import {courtEndLinked} from '../src/story/expedition-court-end-route';
import {previewOpenings} from '../src/world/preview-passages';
import {boundaries,checkRoomShape} from '../src/world/room';
it('229 alters only exact old Road roof, preserves other actors and prior unlinked source, and adds no future gate',()=>{
 const old=makeRimCourtRoad(true),road=makeRimCourtRoad(true,true),end=makeRimCourtEnd(true),sealed=makeRimCourtEnd(false);
 expect(checkRoomShape(road)).toEqual([]);expect(checkRoomShape(end)).toEqual([]);expect(courtEndLinked(end,road)).toBe(true);expect(courtEndLinked(sealed,road)).toBe(false);
 expect(road.ents?.filter(e=>e.flag!==gate)).toEqual(old.ents);
 for(let y=0;y<road.rows.length;y++)for(let x=0;x<road.rows[y]!.length;x++)if(road.rows[y]![x]!==old.rows[y]![x])expect((x>=L.road[0]&&x<=L.road[1]&&y<=4)||L.roadTreads.some(([l,r,f])=>x>=l&&x<=r&&y===f)).toBe(true);
 const out=previewOpenings(road,end,1,-1),back=previewOpenings(end,road,2,2);expect(out).toHaveLength(3);expect(back).toHaveLength(3);expect([...out,...back].every(v=>v.verticalTravel&&v.gates.join('|')===gate)).toBe(true);
 for(const d of [end,sealed])for(const b of boundaries(d))for(let i=0;i<b.length;i++){const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);expect(d.rows[y]![x]).toBe(d===end&&y===L.bottom[2]&&x>=L.bottom[0]&&x<=L.bottom[1]?'.':'#');}
});
