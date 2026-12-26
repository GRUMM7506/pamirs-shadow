import {expect,it} from 'vitest';
import {makeHisorWatchChange} from '../src/world/expedition-hisor-watch-change';
import {makeRimCourtRoad} from '../src/world/expedition-rim-court-road';
import {RIM_COURT_ROAD_GATE as gate,RIM_COURT_ROAD_LAYOUT as L} from '../src/world/court-rim-road-route';
import {previewOpenings} from '../src/world/preview-passages';
import {boundaries,checkRoomShape} from '../src/world/room';
it('preserves all old Watch cells and actors outside the exact roof collar; future court branches stay stone',()=>{
 const old=makeHisorWatchChange(true,true),watch=makeHisorWatchChange(true,true,true),road=makeRimCourtRoad(true),sealed=makeRimCourtRoad(false);
 expect(checkRoomShape(watch)).toEqual([]);expect(checkRoomShape(road)).toEqual([]);
 expect(watch.ents?.filter(e=>e.flag!==gate)).toEqual(old.ents);
 for(let y=0;y<watch.rows.length;y++)for(let x=0;x<watch.rows[y]!.length;x++)if(watch.rows[y]![x]!==old.rows[y]![x])expect(x>=13&&x<=16&&y>=0&&y<=11).toBe(true);
 const out=previewOpenings(watch,road,0,-1),back=previewOpenings(road,watch,0,2);expect(out).toHaveLength(3);expect(back).toHaveLength(3);expect([...out,...back].every(p=>p.verticalTravel&&p.gates.join('|')===gate)).toBe(true);
 for(const d of [road,sealed])for(const b of boundaries(d))for(let i=0;i<b.length;i++){const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);expect(d.rows[y]![x]).toBe(d===road&&y===L.bottom[2]&&x>=L.bottom[0]&&x<=L.bottom[1]?'.':'#');}
});
