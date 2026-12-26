import {expect,test} from 'vitest';
import {makeCloudPasture} from '../src/world/expedition-cloud-pasture';
import {makeRimCloudRoad} from '../src/world/expedition-rim-cloud-road';
import {cloudRoadLinked,cloudRoadAllows,cloudRoadCrossing,cloudRoadEarned} from '../src/story/expedition-cloud-road-route';
import {replayCloudRoad,replayCloudRoadEntrance,replayCloudRoadReturn,replayCloudRoadRetreat} from '../src/world/cloud-road-replay';
import {parseRoom,type RoomDef} from '../src/world/room';
import {RIM_CLOUD_ROAD_LAYOUT as L,RIM_CLOUD_ROAD_RECEIPT} from '../src/world/cloud-rim-road-route';
import {T} from '../src/engine/tilemap';
import {cloudRoadTrialMounted} from '../src/game/entities/rim-cloud-road-trial';
import {WIND_CHECKS} from '../src/world/validator';
import {newSave} from '../src/game/save';
import type {Ability} from '../src/game/player';
const kit=new Set<Ability>(['double']);
function change(d:RoomDef,x:number,y:number,ch:string){d.rows[y]=d.rows[y]!.slice(0,x)+ch+d.rows[y]!.slice(x+1);}
test('actual native cloud seam, real timed second jump and dry no-ability retreat',()=>{
 const cloud=makeCloudPasture(true,true,true),road=makeRimCloudRoad(true);expect(cloudRoadLinked(road,cloud)).toBe(true);
 for(const gust of new Set([1,.5,.25,...WIND_CHECKS.map(w=>w.gust)])){expect(replayCloudRoadEntrance(cloud,road,kit,gust)).toBe(true);expect(replayCloudRoadReturn(road,cloud,gust)).toBe(true);}
 expect(replayCloudRoad(road,parseRoom(road).map,kit)).toBe(true);expect(replayCloudRoad(road,parseRoom(road).map,new Set())).toBe(false);expect(replayCloudRoadRetreat(road,parseRoom(road).map)).toBe(true);
});
test('strict canonical owned Double and Khurshed, no rematch or lamb/water receipt reliance; actual matching face and proof',()=>{
 const cloud=makeCloudPasture(true,true,true),road=makeRimCloudRoad(true),s=newSave();s.abilities=['double'];s.flags['design:west']=1;
 for(const v of ['1',0,-1,NaN,Infinity,false]){s.flags['boss:khurshed']=v as number;expect(cloudRoadAllows(s)).toBe(false);expect(cloudRoadCrossing(cloud,road,s,'u',104,-1)).toBe(false);}
 s.flags['boss:khurshed']=1;expect(cloudRoadAllows(s)).toBe(true);expect(cloudRoadCrossing(cloud,road,s,'u',104,-1)).toBe(true);expect(cloudRoadCrossing(cloud,road,s,'u',107,-1)).toBe(false);s.flags['boss:khurshed']=0;s.bosses=['khurshed'];expect(cloudRoadAllows(s)).toBe(true);s.abilities=[];expect(cloudRoadAllows(s)).toBe(false);expect(cloudRoadCrossing(road,cloud,s,'d',44,34)).toBe(true);
 s.flags[RIM_CLOUD_ROAD_RECEIPT]=true as unknown as number;expect(cloudRoadEarned(s)).toBe(false);s.flags[RIM_CLOUD_ROAD_RECEIPT]=1;expect(cloudRoadEarned(s)).toBe(true);
 const blocked=structuredClone(cloud);change(blocked,103,1,'#');expect(cloudRoadLinked(road,blocked)).toBe(false);expect(replayCloudRoadReturn(road,blocked)).toBe(false);
 const mutated=structuredClone(road);change(mutated,32,20,'#');expect(replayCloudRoad(mutated,parseRoom(mutated).map,kit)).toBe(false);
 // Existing pasture geometry outside the exact new roof collar is byte-identical.
 const old=makeCloudPasture(true,true);for(let y=0;y<old.rows.length;y++)for(let x=0;x<old.rows[y]!.length;x++)if(x<103||x>106||y>9)expect(cloud.rows[y]![x]).toBe(old.rows[y]![x]);
});

test('updraft stays entirely in the owned open shaft, exterior wall and sealed future doors remain solid',()=>{
 const def=makeRimCloudRoad(true),{map}=parseRoom(def);expect(cloudRoadTrialMounted({def,map})).toBe(true);
 const[l,t,r,b]=L.draft;for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)expect(map.raw(x,y)).toBe(T.EMPTY);
 for(let y=14;y<=16;y++)expect(map.raw(30,y)).toBe(T.SOLID);
 for(let y=19;y<=24;y++)for(let x=25;x<=29;x++)expect(map.raw(x,y)).toBe(T.EMPTY);
 for(let x=L.end[0];x<=L.end[1];x++)expect(map.raw(x,L.end[2])).toBe(T.SOLID);
 for(let y=L.cache[1];y<=L.cache[2];y++)expect(map.raw(L.cache[0],y)).toBe(T.SOLID);
});

test('actual early and late consumed second jump fail, each safe recovery uses the new short ledge before a genuine successful retry',()=>{
 const road=makeRimCloudRoad(true),{map}=parseRoom(road);
 for(let x=L.retryTread[0];x<=L.retryTread[1];x++)expect(map.raw(x,L.retryTread[2])).toBe(T.ONEWAY);
 expect(replayCloudRoad(road,map,kit,[0,95])).toBe(true);
});
