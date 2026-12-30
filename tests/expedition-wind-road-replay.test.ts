import {expect,test} from 'vitest';
import {makePamirTrack07} from '../src/world/expedition-pamir-track07';
import {makeRimWindRoad} from '../src/world/expedition-rim-wind-road';
import {replayWindRoad,replayWindRoadEntrance,replayWindRoadReturn} from '../src/world/wind-road-replay';
import {windRoadLinked,windRoadTraversal,windRoadCrossing,windRoadArchive,windRoadEarned} from '../src/story/expedition-wind-road-route';
import {RIM_WIND_ROAD_RECEIPT as receipt} from '../src/world/wind-rim-road-route';
import {parseRoom} from '../src/world/room';
import {newSave} from '../src/game/save';
import type {Ability} from '../src/game/player';
const kit=new Set<Ability>(['hook']);
test('actual native two phase windows, real lower/middle/upper support and fresh read; native boot/calm/strong force profiles',()=>{
 const d=makeRimWindRoad(true);
 for(const scale of [0,.25,1,1.5])expect(replayWindRoad(d,parseRoom(d).map,kit,scale),String(scale)).toBe(true);
 expect(replayWindRoad(d,parseRoom(d).map,new Set())).toBe(false);
 const extra={...d,ents:[...(d.ents??[]),{type:'rimWindRoadTrial',x:15,y:23}]};expect(replayWindRoad(extra,parseRoom(extra).map,kit)).toBe(false);
 const wrong={...d,ents:d.ents?.map(e=>e.type==='anchor'&&e.x===21?{...e,y:e.y+1}:e)};expect(replayWindRoad(wrong,parseRoom(wrong).map,kit)).toBe(false);
});
test('actual independent supplied Track07 pair, own Hook and strict canonical Leopard outbound, physical no-kit reverse',()=>{
 const p=makePamirTrack07(true,true,true),r=makeRimWindRoad(true),s=newSave();s.abilities=['hook'];s.bosses=['leopard'];expect(windRoadLinked(r,p)).toBe(true);expect(windRoadLinked(r,makePamirTrack07(true,true))).toBe(false);
 expect(windRoadTraversal(p,r,s)).toBe(true);expect(windRoadCrossing(p,r,s,'r',90,8)).toBe(true);expect(windRoadCrossing(p,r,s,'r',90,11)).toBe(false);expect(replayWindRoadEntrance(p,r,kit)).toBe(true);
 s.abilities=[];expect(windRoadTraversal(p,r,s)).toBe(false);expect(windRoadTraversal(r,p,s)).toBe(true);expect(replayWindRoadReturn(r,p)).toBe(true);
 s.abilities=['hook'];s.bosses=[];s.flags['boss:leopard']='1' as unknown as number;expect(windRoadTraversal(p,r,s)).toBe(false);
 expect(windRoadArchive(s,r,p,true)).toBe(false);s.bosses=['leopard'];s.visited=[r.id,p.id];expect(windRoadArchive(s,r,p,true)).toBe(true);expect(windRoadArchive(s,r,p,false)).toBe(false);
 for(const v of [2,-1,true,'1']){s.flags[receipt]=v as number;expect(windRoadEarned(s)).toBe(false);}s.flags[receipt]=1;expect(windRoadEarned(s)).toBe(true);
});
