import {installPureObservers} from './preview-source-observers';
/** 236: physical witness through held keyboard or trusted rotated touch. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {type TrackNative,type Stroke} from './pamir-track-native';
import {CLOUD,ROAD,RECEIPT as APPROACH,oldCloudVisits,cloudRoadBoot,cloudRoadRead,cw,fine,hop,launch,fly,windTouch,continuousTrackKeys,L,R,U,D,J} from './rim-cloud-road-native';
import {RIM_CLOUD_CACHE_ROOM as CACHE,RIM_CLOUD_CACHE_GATE as GATE,RIM_CLOUD_CACHE_RECEIPT as RECEIPT,RIM_CLOUD_CACHE_NOTE as NOTE,RIM_CLOUD_CACHE_LAYOUT as LAYOUT} from '../../src/world/cloud-rim-cache-route';
export {CLOUD,ROAD,CACHE,GATE,RECEIPT,NOTE,APPROACH,oldCloudVisits,windTouch,continuousTrackKeys,L,R,U,D,J};
export const PASS='pass:rim_cloud_cache|rim_cloud_road@x-25,-399.5';
type W=Window&{__game:Game};
export async function cloudCacheBoot(page:Page,extra:Partial<SaveData>={},room=ROAD){
 return cloudRoadBoot(page,room,{visited:[...oldCloudVisits,ROAD,...(room===CACHE?[CACHE]:[])],flags:{'design:west':1,...(room===CACHE?{[PASS]:1,[RECEIPT]:1}:{})},collected:room===CACHE?['older-item',NOTE]:['older-item'],...(room===CACHE?{saveId:CACHE}:{}),...extra});
}
export async function cloudCacheRead(page:Page,render=false){
 const base=await cloudRoadRead(page,render),other=await page.evaluate(({ROAD,CACHE,control,belt})=>{
  const p=(window as unknown as W).__game.scene as Play,q=p.player;
  // These real Play getters use the production bundle's own class identity,
  // exactly as the gate crossing and native jump event dispatch do.
  const candidateSeam=p.cloudCacheSeam,candidateTrial=p.cloudCacheTrial;
  const authored=(room:string,type:string,[x,y]:readonly[number,number])=>p.def.id===room&&p.def.ents?.filter(e=>e.type===type).length===1&&p.def.ents.some(e=>e.type===type&&e.x===x&&e.y===y);
  const a=candidateSeam&&!candidateSeam.dead&&candidateSeam.x===control[0]*16&&candidateSeam.y===control[1]*16&&authored(ROAD,'rimCloudCacheSeam',control)?candidateSeam:undefined;
  const t=candidateTrial&&!candidateTrial.dead&&candidateTrial.x===belt[0]*16&&candidateTrial.y===belt[1]*16&&authored(CACHE,'rimCloudCacheTrial',belt)?candidateTrial:undefined;
  return {right:(q.x+q.body.w)/16,left:q.x/16,seam:a?{ready:a.gateReady,cross:a.canCross(p)}:null,claim:t?{entered:t.entered,phase:t.phase,double:t.doubleWitness,earned:t.earned}:null};
 },{ROAD,CACHE,control:LAYOUT.control,belt:LAYOUT.belt});return {...base,...other};
}
export async function cloudCacheMap(page:Page){
 await installPureObservers(page);return page.evaluate(async({CACHE,ROAD})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play;g.render(1);g.render(1);
  const wp='/__pamir_e2e_pure_observers.js',mp='/__pamir_e2e_pure_observers.js';const [world,map]=await Promise.all([import(/* @vite-ignore */wp),import(/* @vite-ignore */mp)]) as [typeof import('../../src/world/world'),typeof import('../../src/ui/worldmap')];
  const def=world.getRoom(CACHE),r=map.roomInfos().get(ROAD),c=map.roomInfos().get(CACHE);
  return {known:def?map.known(p,def):null,hiddenPair:!!r?.hidden.some(e=>e.to===CACHE)&&!!c?.hidden.some(e=>e.to===ROAD),publicPair:!!r?.doors.some(e=>e.to===CACHE)||!!c?.doors.some(e=>e.to===ROAD),cacheMarkers:p.ents.filter(e=>'to'in e&&e.to===CACHE&&'exitShown'in e&&e.exitShown===true).length};
 },{CACHE,ROAD});
}
type State=Awaited<ReturnType<typeof cloudCacheRead>>;
export function cloudCacheControl(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 const read=()=>cloudCacheRead(j.page),g=(s:State,f:number)=>s.ground&&s.f===f&&s.vy>=0;
 const until=async(keys:string[]|((s:State)=>string[]),want:(s:State)=>boolean,max=180)=>{let s=await read();for(let i=0;i<max&&!want(s);i++){await h(typeof keys==='function'?keys(s):keys,1);s=await read();}expect(want(s),JSON.stringify(s)).toBe(true);return s;};
 const steer=(s:State,x:number,tol=.2)=>Math.abs(s.x-x)<tol?[]:[s.x<x?R:L];
 const control=async()=>{await launch(j,h);await fly(j,h);await fine(j,h,48.5,18);await hop(j,h,52.5,16);await hop(j,h,57.5,13);await hop(j,h,62.5,11);await fine(j,h,60.5,11);await cw(j,h,[L],s=>s.x<=57.5,120);await cw(j,h,s=>Math.abs(s.x-57.5)<.3?[]:[s.x<57.5?R:L],s=>s.ground&&s.f===13,120);await fine(j,h,57.5,13);await hop(j,h,54.5,11);await fine(j,h,33.5,11);};
 const arm=async()=>{await fine(j,h,33.5,11);await h([],3);await h([U],1);expect((await read()).seam?.ready).toBe(true);await until([],s=>s.gates.some(a=>a.flag===GATE&&a.x===30&&!a.closed&&!a.physical),60);};
 const enter=async()=>{await until([L],s=>s.room===CACHE,100);await until([],s=>g(s,28),120);expect(await read()).toMatchObject({room:CACHE,claim:{entered:true,earned:false},flags:{[PASS]:1}});};
 const launchCache=async()=>{await fine(j,h,54.5,28);await h([],2);const s=await until([L],s=>s.x<=48.5,100);expect(s).toMatchObject({ground:true,f:28,doubleAvail:true});expect(s.vx).toBeLessThan(-1.5);};
 const leap=async(mode:'early'|'good'|'late'='good',paidArchive=false)=>{
  await launchCache();const hold=mode==='early'?16:24,release=mode==='early'?1:mode==='late'?19:5;
  await h([L,J],hold);await h([L],release);const before=await read();
  if(mode==='good'){expect(before.doubleAvail).toBe(true);expect(before.right).toBeLessThanOrEqual(45);expect(before.vy).toBeGreaterThan(0);expect(before.ground).toBe(false);}
  await h([L,J],1);const after=await read();
  if(mode==='good'){
   expect(after.doubleAvail).toBe(false);if(!paidArchive)expect(after.claim?.double).toBe(true);
   await h([L,J],19);await until(s=>steer(s,38.875,.3),s=>g(s,29),140);await fine(j,h,38.5,29);
   if(!paidArchive)expect((await read()).claim).toMatchObject({phase:'landed',double:true,earned:false});
  }else{
   if(mode==='early')expect(after.doubleAvail).toBe(false);
   expect(after.claim?.double).toBe(false);await h([],3);
   await until(s=>steer(s,43.5,.3),s=>g(s,33),180);
   expect((await read()).claim).toMatchObject({double:false,earned:false});
  }
  return {before,after};
 };
 const retry=async()=>{expect(g(await read(),33)).toBe(true);const began=(await read()).roomTime;await fine(j,h,51.5,33);await hop(j,h,51.5,31);await hop(j,h,51.5,28);await fine(j,h,54.5,28);expect((await read()).roomTime-began).toBeLessThan(240);};
 const drop=async(f:number)=>{await h([],2);await h([D,J],1);await until([],s=>g(s,f),100);await h([],3);};
 const edgeRight=async(x:number,f:number)=>{await until([R],s=>s.x>=x,160);await until(s=>steer(s,x,.3),s=>g(s,f),160);await fine(j,h,x,f);};
 const gallery=async()=>{
  await fine(j,h,32.5,29);await hop(j,h,30.5,27);await fine(j,h,23.5,27);await hop(j,h,21.5,24);
  await fine(j,h,15.5,24);await hop(j,h,13.5,21);await fine(j,h,12.5,21);for(const f of [18,15,12])await hop(j,h,12.5,f);
  await fine(j,h,9.5,12);await hop(j,h,7.5,11);await fine(j,h,7.5,11);
 };
 const leave=async()=>{
  await edgeRight(10.5,12);await fine(j,h,12.5,12);for(const f of [15,18,21])await drop(f);
  await fine(j,h,13.5,21);await edgeRight(16.5,24);await fine(j,h,21.5,24);
  await edgeRight(24.5,27);await fine(j,h,30.5,27);await edgeRight(33.5,29);
  await fine(j,h,39.5,29);await edgeRight(43.5,33);
  await fine(j,h,51.5,33);await hop(j,h,51.5,31);await hop(j,h,51.5,28);
  await fine(j,h,56.5,28);await until([R],s=>s.room===ROAD,100);await until([R],s=>s.gates.some(a=>a.flag===GATE&&a.x===30&&a.closed&&a.physical),100);await fine(j,h,33.5,11);
 };
 return {read,g,until,steer,control,arm,enter,launchCache,leap,retry,gallery,leave};
}
