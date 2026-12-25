import {expect,test} from 'vitest';
import {T} from '../src/engine/tilemap';
import {replayTrackSled} from '../src/world/pamir-track-replay';
import {makePamirTrack} from '../src/world/expedition-pamir-track';
import {parseRoom,type RoomDef} from '../src/world/room';
import type {Ability} from '../src/game/player';
const room=makePamirTrack(true),hook=new Set<Ability>(['hook']);
const prove=(d:RoomDef)=>replayTrackSled(d,parseRoom(d).map,hook);
test('the validator replays native winch, sled carry, actual fresh jump and folded deck with both basic and complete movement kits',()=>{
 expect(prove(room)).toBe(true);
 expect(replayTrackSled(room,parseRoom(room).map,new Set<Ability>(['hook','double','dash','wall','swim','pogo']))).toBe(true);
 expect(replayTrackSled(room,parseRoom(room).map,new Set<Ability>())).toBe(false);
});
test('missing, duplicated or displaced native trial actors cannot license the replay',()=>{
 const actor=room.ents!.find(e=>e.type==='pamirTrackTrial')!;
 const without=room.ents!.filter(e=>e!==actor);
 expect(prove({...room,ents:without})).toBe(false);
 expect(prove({...room,ents:[...room.ents!,actor]})).toBe(false);
 expect(prove({...room,ents:[...without,{...actor,x:actor.x+1}]})).toBe(false);
});
test('a blocked real trajectory, absent landing, or unsupported far point refuses proof',()=>{
 for(const [x,y,t] of [[38,38,T.SOLID],[41,40,T.EMPTY],[54,40,T.EMPTY],[46,40,T.SOLID]] as const){
   const map=parseRoom(room).map;map.set(x,y,t);
   expect(replayTrackSled(room,map,hook),`${x}/${y}`).toBe(false);
 }
});
