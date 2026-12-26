import {expect,test,vi} from 'vitest';
import {makeHisorWatchChange} from '../src/world/expedition-hisor-watch-change';
import {makeRimCourtRoad} from '../src/world/expedition-rim-court-road';
import {makeRimCourtEnd} from '../src/world/expedition-rim-court-end';
import {RIM_COURT_ROAD_LAYOUT as P,RIM_COURT_ROAD_RECEIPT} from '../src/world/court-rim-road-route';
import {RIM_COURT_END_LAYOUT as L,RIM_COURT_END_RECEIPT} from '../src/world/court-rim-end-route';
import {validateWorld} from '../src/world/validator';
import type {RoomDef} from '../src/world/room';
import type {Ability} from '../src/game/player';
const receipt='flag:'+RIM_COURT_END_RECEIPT;
const rooms=()=>({watch:makeHisorWatchChange(false,false,true),road:makeRimCourtRoad(true,true),end:makeRimCourtEnd(true)});
function slice(kit:Ability[],approach:boolean,reverse=false,mutate?:(r:ReturnType<typeof rooms>)=>void){
 const r=rooms(),d=reverse?r.end:r.road,[x,y]=reverse?L.start:P.start;
 // The test injects only an isolated already-earned approach at an actual
 // supported prior rest, so the graph must still replay the new trial.
 d.ents!.push({type:'save',x,y});if(!reverse){for(const ability of kit)d.ents!.push({type:'shrine',x,y,ability});if(approach)d.ents!.push({type:'lever',x,y,flag:RIM_COURT_ROAD_RECEIPT});}
 mutate?.(r);return {r,rep:validateWorld([r.watch,r.road,r.end],{start:d.id,final:reverse?r.road.id:r.end.id})};
}
test('prior actual approach enables only new gate; own Hook must produce genuine reflection claim; no forged ending or h_hatch',()=>{
 const {r,rep}=slice(['hook'],true);expect(rep.reachableRooms,JSON.stringify(rep.errors)).toBe(3);expect(rep.order).toContain(receipt+' ('+r.end.id+')');expect(rep.order.some(k=>k.startsWith('flag:h_hatch')||k.startsWith('flag:hisor_finale_ready')||k.startsWith('flag:ending:'))).toBe(false);
},120000);
test('graph denies missing approach, kitless entry cannot mint payoff, and directed no-kit reverse stays available even before payout',()=>{
 const cold=slice(['hook'],false);expect(cold.rep.reachableRooms).toBeLessThan(3);expect(cold.rep.order.some(k=>k.startsWith(receipt))).toBe(false);
 const kitless=slice([],true);expect(kitless.rep.reachableRooms).toBe(3);expect(kitless.rep.order.some(k=>k.startsWith(receipt))).toBe(false);
 const back=slice([],false,true);expect(back.rep.reachableRooms).toBe(3);expect(back.rep.order.some(k=>k.startsWith(receipt))).toBe(false);
},120000);
test.each(['classic','expedition'])('native linked replay uses explicitly supplied rooms: %s',async mode=>{
 vi.stubEnv('PAMIR_WORLD',mode);vi.resetModules();try{
  const {EXPEDITION}=await import('../src/world/expedition'),{getRoom}=await import('../src/world/world'),{replayCourtEndEntrance:enter,replayCourtEndReturn:back}=await import('../src/world/court-end-replay');
  const road=EXPEDITION.find(r=>r.id==='rim_court_road')!,end=EXPEDITION.find(r=>r.id==='rim_court_end')!;expect(!!getRoom(end.id)).toBe(mode==='expedition');expect(enter(road,end)).toBe(true);expect(back(end,road)).toBe(true);
  const bad:RoomDef=structuredClone(end);bad.rows[L.bottom[2]]=bad.rows[L.bottom[2]]!.slice(0,L.bottom[0])+'#'+bad.rows[L.bottom[2]]!.slice(L.bottom[0]+1);expect(enter(road,bad)).toBe(false);expect(back(bad,road)).toBe(false);
 }finally{vi.unstubAllEnvs();vi.resetModules();}
},90000);
