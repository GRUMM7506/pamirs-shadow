import {describe,it,expect} from 'vitest';
import {makeFannPaper} from '../src/world/expedition-fann-paper';
import {parseRoom,type RoomDef} from '../src/world/room';
import {replayPaper} from '../src/world/paper-replay';
import {FANN_PAPER_LAYOUT as L} from '../src/world/paper-route';
function tile(r:RoomDef,x:number,y:number,t:string){r.rows[y]=r.rows[y]!.slice(0,x)+t+r.rows[y]!.slice(x+1);}
describe('actual Paper witness',()=>{
 it('replays native movement with no owned skills',()=>{
  const r=makeFannPaper(true,true);expect(replayPaper(r,parseRoom(r).map)).toBe(true);
 });
 it('rejects absent or moved actor, blocked actual beam, missing seam backing or actual ground',()=>{
  const original=makeFannPaper(true,true);
  const removed=structuredClone(original);removed.ents=removed.ents?.filter(e=>e.type!=='fannPaperTrial');expect(replayPaper(removed,parseRoom(removed).map)).toBe(false);
  const moved=structuredClone(original);const a=moved.ents?.find(e=>e.type==='fannPaperTrial');if(!a)throw Error('actor');a.x++;expect(replayPaper(moved,parseRoom(moved).map)).toBe(false);
  for(const [x,y,t] of [[29,9,'#'],[29,9,'='],[35,8,'.'],[L.control[0],11,'.'],[L.page[0],11,'.'],[L.latch[0],29,'.']] as const){
   const bad=structuredClone(original);tile(bad,x,y,t);expect(replayPaper(bad,parseRoom(bad).map),x+'/'+y+'/'+t).toBe(false);
  }
 });
});
