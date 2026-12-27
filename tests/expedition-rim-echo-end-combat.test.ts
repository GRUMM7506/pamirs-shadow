import {expect,test} from 'vitest';
import {makeRimEchoRoad} from '../src/world/expedition-rim-echo-road';
import {makeRimEchoEnd} from '../src/world/expedition-rim-echo-end';
import {replayEchoEndCombat} from '../src/world/echo-end-combat-replay';
import {RIM_ECHO_END_LAYOUT as L,RIM_ECHO_END_RECEIPT} from '../src/world/echo-rim-end-route';
import {RIM_ECHO_ROAD_RECEIPT} from '../src/world/echo-rim-road-route';
import {echoEndArchive,echoEndHasPattern,echoEndPaid,ECHO_PATTERN_KEY} from '../src/story/expedition-echo-end-route';
import {parseRoom,type RoomDef} from '../src/world/room';
import {newSave} from '../src/game/save';
import type {Ability} from '../src/game/player';
function change(d:RoomDef,x:number,y:number,ch:string){d.rows[y]=d.rows[y]!.slice(0,x)+ch+d.rows[y]!.slice(x+1);}
test('true native recorded route, delayed copy evade, real Hook opposite bank and ordinary melee both phases; +85 only normal slot',()=>{
 const road=makeRimEchoRoad(true,true),end=makeRimEchoEnd(true),kit=new Set<Ability>(['hook']);
 expect(replayEchoEndCombat(end,parseRoom(end).map,road,kit)).toBe(true);
 expect(replayEchoEndCombat(end,parseRoom(end).map,road,kit,false)).toBe(true);
 expect(replayEchoEndCombat(end,parseRoom(end).map,road,new Set())).toBe(false);
},120000);
test('strict cosmetics and archive, no legacy or corrupted receipt makes a new skin',()=>{
 const road=makeRimEchoRoad(true,true),end=makeRimEchoEnd(true),s=newSave();
 s.visited=[road.id,end.id];s.flags[RIM_ECHO_ROAD_RECEIPT]=1;
 expect(echoEndArchive(s,end,road,false)).toBe(false);expect(echoEndArchive(s,end,road,true)).toBe(true);
 expect(echoEndPaid(s)).toBe(false);s.collected.push(ECHO_PATTERN_KEY);expect(echoEndHasPattern(s)).toBe(false);
 s.flags[RIM_ECHO_END_RECEIPT]='1' as unknown as number;expect(echoEndHasPattern(s)).toBe(false);
 s.flags[RIM_ECHO_END_RECEIPT]=1;expect(echoEndHasPattern(s)).toBe(true);s.collected=[];expect(echoEndHasPattern(s)).toBe(false);
 s.flags[RIM_ECHO_ROAD_RECEIPT]=true as unknown as number;expect(echoEndArchive(s,end,road,true)).toBe(false);
});
test('mutated true ring, false extra anchor or changed physical gap cannot validate combat',()=>{
 const road=makeRimEchoRoad(true,true),kit=new Set<Ability>(['hook']);
 const broken=makeRimEchoEnd(true);change(broken,L.rings[0][0],L.rings[0][1],'#');expect(replayEchoEndCombat(broken,parseRoom(broken).map,road,kit)).toBe(false);
 const fake=makeRimEchoEnd(true);fake.ents!.push({type:'anchor',x:42,y:25});expect(replayEchoEndCombat(fake,parseRoom(fake).map,road,kit)).toBe(false);
 const floor=makeRimEchoEnd(true);change(floor,L.gap[0],L.gap[2],'#');expect(replayEchoEndCombat(floor,parseRoom(floor).map,road,kit)).toBe(false);
});
