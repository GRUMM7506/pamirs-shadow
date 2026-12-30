import {expect,test} from 'vitest';
import {makeUnderCut} from '../src/world/expedition-under-cut';
import {makeRimEchoRoad} from '../src/world/expedition-rim-echo-road';
import {RIM_ECHO_ROAD_LAYOUT as L,RIM_ECHO_ROAD_RECEIPT} from '../src/world/echo-rim-road-route';
import {echoRoadAllows,echoRoadArchive,echoRoadCrossing,echoRoadEarned,echoRoadLinked} from '../src/story/expedition-echo-road-route';
import {replayEchoRoad,replayEchoRoadEntrance,replayEchoRoadReturn,replayEchoRoadRetreat,replayEchoRoadBlocked} from '../src/world/echo-road-replay';
import {parseRoom,type RoomDef} from '../src/world/room';
import type {Ability} from '../src/game/player';
import {newSave} from '../src/game/save';
import {T} from '../src/engine/tilemap';
const kit=new Set<Ability>(['light','hook']);
function change(d:RoomDef,x:number,y:number,ch:string){d.rows[y]=d.rows[y]!.slice(0,x)+ch+d.rows[y]!.slice(x+1);}
test('native old Cut dip and lower seam, real light samples and native released Hook, exact landing/read and free return',()=>{
 const cut=makeUnderCut(true,true,true,true),road=makeRimEchoRoad(true),map=()=>parseRoom(road).map;
 expect(echoRoadLinked(road,cut)).toBe(true);
 expect(replayEchoRoadEntrance(cut,road,kit)).toBe(true);
 expect(replayEchoRoad(road,map(),kit)).toBe(true);
 expect(replayEchoRoad(road,map(),kit,false)).toBe(true);
 expect(replayEchoRoad(road,map(),kit,true,true)).toBe(true);
 expect(replayEchoRoadRetreat(road,map())).toBe(true);
 expect(replayEchoRoadReturn(road,cut)).toBe(true);
},100000);
test('each missing owned ability closes physical old gate; forged ability flags do not count; free reciprocal',()=>{
 const cut=makeUnderCut(true,true,true,true),road=makeRimEchoRoad(true),s=newSave();
 for(const missing of [new Set<Ability>(['light']),new Set<Ability>(['hook'])]){
  expect(replayEchoRoadBlocked(cut,road,missing)).toBe(true);s.abilities=[...missing];s.flags['ab:light']=1;s.flags['ab:hook']=1;expect(echoRoadAllows(s)).toBe(false);expect(echoRoadCrossing(cut,road,s,'d',74,17)).toBe(false);
 }
 s.abilities=['light','hook'];expect(echoRoadCrossing(cut,road,s,'d',74,17)).toBe(true);expect(echoRoadCrossing(cut,road,s,'d',77,17)).toBe(false);
 s.abilities=[];expect(echoRoadCrossing(road,cut,s,'u',14,-1)).toBe(true);
 s.flags[RIM_ECHO_ROAD_RECEIPT]='1' as unknown as number;expect(echoRoadEarned(s)).toBe(false);s.flags[RIM_ECHO_ROAD_RECEIPT]=1;expect(echoRoadEarned(s)).toBe(true);
},100000);
test('old Cut geometry changed only exact shaft, future doors sealed; mutated collar/extra fake Anchor and opaque true ring deny proof',()=>{
 const old=makeUnderCut(true,true,true),cut=makeUnderCut(true,true,true,true),road=makeRimEchoRoad(true),s=newSave();
 for(let y=0;y<cut.rows.length;y++)for(let x=0;x<cut.rows[y]!.length;x++)if(x<73||x>76||y<11||y>16)expect(cut.rows[y]![x]).toBe(old.rows[y]![x]);
 expect(road.ents!.filter(e=>e.type==='anchor').map(e=>[e.x,e.y])).toEqual([L.ring]);
 const map=parseRoom(road).map;for(let x=L.end[0];x<=L.end[1];x++)expect(map.raw(x,L.end[2])).toBe(T.SOLID);for(let y=L.cache[1];y<=L.cache[2];y++)expect(map.raw(L.cache[0],y)).toBe(T.SOLID);
 const collar=structuredClone(cut);change(collar,74,15,'#');expect(echoRoadLinked(road,collar)).toBe(false);expect(replayEchoRoadEntrance(collar,road,kit)).toBe(false);
 const fake=structuredClone(road);fake.ents!.push({type:'anchor',x:L.fake[0],y:L.fake[1]});expect(replayEchoRoad(fake,parseRoom(fake).map,kit)).toBe(false);
 const blocked=structuredClone(road);change(blocked,L.ring[0],L.ring[1],'#');expect(replayEchoRoad(blocked,parseRoom(blocked).map,kit)).toBe(false);
 s.abilities=['light','hook'];s.visited=[cut.id,road.id];expect(echoRoadArchive(s,road,cut,false)).toBe(false);expect(echoRoadArchive(s,road,cut,true)).toBe(true);s.visited=[road.id];expect(echoRoadArchive(s,road,cut,true)).toBe(false);
});
