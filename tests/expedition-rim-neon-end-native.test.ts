import {expect,test} from 'vitest';
import {makeRimNeonRoad} from '../src/world/expedition-rim-neon-road';
import {makeRimNeonEnd} from '../src/world/expedition-rim-neon-end';
import {replayNeonEnd,replayNeonEndEntrance,replayNeonEndPreviewEntrance,replayNeonEndReturn,replayNeonEndTeaReturn,replayNeonEndBlocked} from '../src/world/neon-end-replay';
import {parseRoom} from '../src/world/room';
import {EXPEDITION} from '../src/world/expedition';
import {newSave} from '../src/game/save';
import {neonEndLinked,neonEndTravelReady,neonEndCrossing,neonEndLocalPaid,neonEndSaveMounted} from '../src/story/expedition-neon-end-route';
import {RIM_NEON_ROAD_RECEIPT} from '../src/world/neon-rim-road-route';
import {RIM_NEON_END_RECEIPT} from '../src/world/neon-rim-end-route';
const rooms=()=>[makeRimNeonRoad(true,true),makeRimNeonEnd(true)] as const;
test('native actual samovar approach, fresh rest, restored health/light/air, ordinary once-only payoff',()=>{
 const [r,e]=rooms();expect(replayNeonEnd(e,parseRoom(e).map,r,'ordinary')).toBe(true);
});
test('preview slot and positive disposable preview cannot persist, even with actual previous preview route',()=>{
 const [r,e]=rooms();expect(replayNeonEnd(e,parseRoom(e).map,r,'preview')).toBe(true);
 expect(replayNeonEnd(e,parseRoom(e).map,r,'disposable',null,true)).toBe(true);
 expect(replayNeonEnd(e,parseRoom(e).map,r,'preview',null,true)).toBe(true);
 // Actual preview witness passed to ordinary slot cannot bypass saved route.
 expect(replayNeonEnd(e,parseRoom(e).map,r,'ordinary',null,true)).toBe(true);
});
test.each([null,0,2,true,'1'])('malformed/missing numeric approach denies physical gate and rest %j',flag=>{
 const [r,e]=rooms();expect(replayNeonEndBlocked(r,e,flag)).toBe(true);
 expect(replayNeonEnd(e,parseRoom(e).map,r,'ordinary',flag)).toBe(true);
});
test('physical entrance and return with no abilities from both foyer and top',()=>{
 const [r,e]=rooms();expect(replayNeonEndEntrance(r,e)).toBe(true);expect(replayNeonEndPreviewEntrance(r,e)).toBe(true);
 expect(replayNeonEndReturn(e,r)).toBe(true);expect(replayNeonEndTeaReturn(e,r)).toBe(true);
});
test('rooted travel needs exact paid+approach+visits and canonical city ancestry, not old caller met',()=>{
 const [r,e]=rooms(),call=EXPEDITION.find(r=>r.id==='c_last_call'),s=newSave(),lookup=(id:string)=>id===r.id?r:id===e.id?e:id==='c_last_call'?call:undefined;
 expect(neonEndLinked(e,r)).toBe(true);expect(neonEndSaveMounted(e)).toBe(true);
 s.flags[RIM_NEON_ROAD_RECEIPT]=1;s.flags[RIM_NEON_END_RECEIPT]=1;s.flags.c_dispatch_done=1;s.abilities=['double'];s.visited=[r.id,e.id];
 expect(neonEndLocalPaid(s)).toBe(true);expect(neonEndTravelReady(s,lookup)).toBe(false);
 s.visited.push('c_last_call');expect(neonEndTravelReady(s,lookup)).toBe(true);
 s.flags[RIM_NEON_END_RECEIPT]=true as unknown as number;expect(neonEndTravelReady(s,lookup)).toBe(false);
 s.flags[RIM_NEON_END_RECEIPT]=1;s.flags[RIM_NEON_ROAD_RECEIPT]='1' as unknown as number;expect(neonEndCrossing(r,e,s,'r',60,42)).toBe(false);
 s.abilities=[];expect(neonEndCrossing(e,r,s,'l',-1,59)).toBe(true);
 e.ents=e.ents?.filter(x=>x.type!=='save');expect(neonEndSaveMounted(e)).toBe(false);expect(neonEndTravelReady(s,lookup)).toBe(false);
});
