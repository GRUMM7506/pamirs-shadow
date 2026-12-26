import {expect,test} from 'vitest';
import {makeRimRiverRoad} from '../src/world/expedition-rim-river-road';
import {makeRimRiverEnd} from '../src/world/expedition-rim-river-end';
import {parseRoom,type RoomDef} from '../src/world/room';
import {replayRiverEnd,replayRiverEndEntrance,replayRiverEndReturn} from '../src/world/river-end-replay';
import {riverEndLinked,riverEndCrossing,riverEndSaveMounted} from '../src/story/expedition-river-end-route';
import {RIM_RIVER_ROAD_RECEIPT as approach} from '../src/world/river-rim-road-route';
const change=(d:RoomDef,x:number,y:number,ch:string)=>{d.rows[y]=d.rows[y]!.slice(0,x)+ch+d.rows[y]!.slice(x+1);};
test('real approach read to roof, reciprocal drop, native rest on dry bank, preview and ordinary slots',()=>{
 const road=makeRimRiverRoad(true,true),end=makeRimRiverEnd(true);
 expect(riverEndLinked(end,road)).toBe(true);expect(riverEndSaveMounted(end)).toBe(true);
 expect(replayRiverEndEntrance(road,end)).toBe(true);expect(replayRiverEndReturn(end,road)).toBe(true);
 expect(replayRiverEnd(end,parseRoom(end).map,road,true)).toBe(true);expect(replayRiverEnd(end,parseRoom(end).map,road,false)).toBe(true);
});
test('deck safely catches both real facing directions and does not fill the return throat',()=>{
 const road=makeRimRiverRoad(true,true),end=makeRimRiverEnd(true);
 expect(end.rows[31]!.slice(73,77)).toBe('====');expect(end.rows[32]!.slice(73,77)).toBe('....');expect(end.rows[33]!.slice(73,77)).toBe('....');
 expect(replayRiverEndEntrance(road,end,true)).toBe(true);
 const missing=structuredClone(end);for(let x=73;x<=76;x++)change(missing,x,31,'.');expect(replayRiverEndEntrance(road,missing)).toBe(false);
});
test('strict numeric approach, actual aligned faces, no extra ability, free reverse',()=>{
 const road=makeRimRiverRoad(true,true),end=makeRimRiverEnd(true);
 for(const value of [true,2,'1',NaN,0,-1])expect(riverEndCrossing(road,end,{flags:{[approach]:value as number}},'u',44,-1)).toBe(false);
 expect(riverEndCrossing(road,end,{flags:{[approach]:1}},'u',44,-1)).toBe(true);
 expect(riverEndCrossing(road,end,{flags:{[approach]:1}},'u',47,-1)).toBe(false);
 expect(riverEndCrossing(end,road,{flags:{}},'d',74,34)).toBe(true);expect(riverEndCrossing(end,road,{flags:{}},'u',74,34)).toBe(false);
 const bad=structuredClone(road);change(bad,43,1,'#');expect(riverEndLinked(end,bad)).toBe(false);expect(replayRiverEndEntrance(bad,end)).toBe(false);expect(replayRiverEndReturn(end,bad)).toBe(false);
 for(const mutate of [(d:RoomDef)=>change(d,80,33,'.'),(d:RoomDef)=>d.ents!.push({type:'save',x:81,y:32}),(d:RoomDef)=>change(d,73,32,'#')]){
  const wrong=structuredClone(end);mutate(wrong);expect(replayRiverEnd(wrong,parseRoom(wrong).map,road)).toBe(false);
 }
});
