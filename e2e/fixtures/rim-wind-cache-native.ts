import {installPureObservers} from './preview-source-observers';
/** Card227: third distinct native Hook and physically discovered hidden branch. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {RimWindCacheClaim} from '../../src/game/entities/rim-wind-cache';
import {RIM_WIND_CACHE_GATE as GATE,RIM_WIND_CACHE_RECEIPT as RECEIPT} from '../../src/world/wind-rim-cache-route';
import {windCachePassKey,WIND_CACHE_PATCH_KEY as PATCH} from '../../src/story/expedition-wind-cache-route';
import {BEACON} from './pamir-track-seven-native';
import {ROAD,END,CACHE,RECEIPT as APPROACH,TRACK7,history,windRoadBoot,windRoadRead,windFine,windWait,windControl,windEnter,windTouch,continuousTrackKeys,D,L,R,J,U,C} from './rim-wind-road-native';
import {sixHop} from './pamir-track-six-native';
import {drop} from './rim-kiln-native';
import type {TrackNative,Stroke} from './pamir-track-native';
export {ROAD,END,CACHE,APPROACH,RECEIPT,GATE,PATCH,TRACK7,BEACON,history,windFine,windEnter,windTouch,continuousTrackKeys,D,L,R,J,U,C,sixHop,drop};
export const PASS=windCachePassKey(),PAYOFF='design:rim_wind_payoff';
type W=Window&{__game:Game};
export async function cacheBoot(page:Page,room=TRACK7,extra:Partial<SaveData>={}){
 return windRoadBoot(page,room,{abilities:['hook'],bosses:['leopard'],visited:[BEACON,...history,...(room!==TRACK7?[ROAD]:[]),...(room===CACHE?[CACHE]:[])],flags:{p_observatory_shutter:1},...extra});
}
export async function cacheRead(page:Page,render=false){
 const base=await windRoadRead(page,render);
 await installPureObservers(page);const extra=await page.evaluate(async({render,CACHE,ROAD})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,a=p.windCacheSeam,c=p.ents.find(e=>'entered'in e&&'earned'in e) as RimWindCacheClaim|undefined;
  if(render){g.render(1);g.render(1);}
  const wp='/__pamir_e2e_pure_observers.js',mp='/__pamir_e2e_pure_observers.js';
  const [world,map]=await Promise.all([import(/* @vite-ignore */wp),import(/* @vite-ignore */mp)]) as [typeof import('../../src/world/world'),typeof import('../../src/ui/worldmap')];
  const d=world.getRoom(CACHE),road=map.roomInfos().get(ROAD),hidden=map.roomInfos().get(CACHE);
  return {seam:a?{phase:a.phase,hook:a.hookWitness,pop:a.hookReleased,landing:a.landingWitness,ready:a.gateReady,canCross:a.canCross(p)}:null,
   claim:p.def.id===CACHE&&c?{entered:c.entered,earned:c.earned}:null,known:d?map.known(p,d):null,
   hiddenPair:!!road?.hidden.some(e=>e.to===CACHE)&&!!hidden?.hidden.some(e=>e.to===ROAD),
   publicPair:!!road?.doors.some(e=>e.to===CACHE)||!!hidden?.doors.some(e=>e.to===ROAD),
   cacheMarkers:p.ents.filter(e=>'to'in e&&e.to===CACHE&&'exitShown'in e&&e.exitShown===true).length};
 },{render,CACHE,ROAD});
 return {...base,...extra};
}
export type CState=Awaited<ReturnType<typeof cacheRead>>;
export async function cacheWait(j:TrackNative,h:Stroke,keys:string[]|((s:CState)=>string[]),ok:(s:CState)=>boolean,max=180){let s=await cacheRead(j.page);for(let i=0;i<max&&!ok(s);i++){await h(typeof keys==='function'?keys(s):keys,1);s=await cacheRead(j.page);}expect(ok(s),JSON.stringify(s)).toBe(true);return s;}
const ground=(s:CState,f:number)=>s.ground&&s.f===f&&s.vy>=0;
/** Real dry access without either earlier Road Hook or tea receipt. */
export async function cacheControl(j:TrackNative,h:Stroke){
 await windControl(j,h);await windWait(j,h,[R],s=>s.x>=23.5,150);await windWait(j,h,[],s=>s.ground&&s.f===29,100);await windFine(j,h,42.5,29);await sixHop(j,45.5,26,h);
 for(const f of [23,20,17,14,11])await sixHop(j,45.5,f,h);await windFine(j,h,53.5,11);
}
export async function cacheHook(j:TrackNative,h:Stroke,shot?:(n:string)=>Promise<unknown>){
 await windFine(j,h,53.5,11);await h([U],1);expect((await cacheRead(j.page)).seam).toMatchObject({phase:'ready',hook:false,pop:false,landing:false,ready:false});await h([L,J],5);await h([L,C],1);
 const pull=await cacheRead(j.page);expect(pull).toMatchObject({state:'hook',target:[49.5,4.5],seam:{phase:'hook',hook:true,pop:false,landing:false}});expect(pull.hookT).toBeLessThan(50);if(shot)await shot('actual-third-native-hook');
 const pop=await cacheWait(j,h,[L],s=>s.seam?.pop===true,65);expect(pop).toMatchObject({state:'normal',vy:-5,seam:{phase:'flight',hook:true,pop:true,landing:false}});if(shot)await shot('actual-third-native-pop');
 await cacheWait(j,h,[L],s=>s.x<=45.5,100);await cacheWait(j,h,[],s=>s.seam?.landing===true,100);await windFine(j,h,45.5,5);expect(await cacheRead(j.page)).toMatchObject({f:5,ground:true,seam:{phase:'landed',hook:true,pop:true,landing:true,ready:true}});if(shot)await shot('actual-deep-supported-shelf');
}
export async function cacheCross(j:TrackNative,h:Stroke){
 await cacheWait(j,h,[],s=>s.gates.some(g=>g.flag===GATE&&g.y===0&&g.allowed&&!g.physical),100);await sixHop(j,43.5,3,h);await h([],2);
 await cacheWait(j,h,[J],s=>s.room===CACHE,100);await cacheWait(j,h,[],s=>[31,28,25,22,19,16,13,11].some(f=>ground(s,f)&&s.x>=13&&s.x<17)||ground(s,33)&&s.x>=17&&s.x<21,100);
 expect(await cacheRead(j.page)).toMatchObject({room:CACHE,claim:{entered:true,earned:false},known:'visited'});
}
const floors=[31,28,25,22,19,16,13,11];
export async function cacheGallery(j:TrackNative,h:Stroke){
 const s=await cacheRead(j.page);let i=floors.findIndex(f=>ground(s,f)&&s.x>=13&&s.x<17);
 if(i<0){expect(s).toMatchObject({ground:true,f:33});expect(s.x).toBeGreaterThanOrEqual(17);expect(s.x).toBeLessThan(21);await sixHop(j,14.5,31,h);i=0;}
 for(const f of floors.slice(i+1))await sixHop(j,14.5,f,h);await windFine(j,h,43.5,11);
}
export async function cacheLeave(j:TrackNative,h:Stroke){
 await windFine(j,h,14.5,11);for(const f of [13,16,19,22,25,28,31])await drop(j,h,f);
 await h([],2);await cacheWait(j,h,[D,J],s=>s.room===ROAD,100);await cacheWait(j,h,[],s=>ground(s,3)||ground(s,5),100);
 await cacheWait(j,h,[],s=>s.gates.some(g=>g.flag===GATE&&g.y===0&&g.closed),100);if((await cacheRead(j.page)).f===3)await drop(j,h,5);await drop(j,h,11);await windFine(j,h,53.5,11);
}
export async function cacheArchiveGallery(j:TrackNative,h:Stroke){await sixHop(j,14.5,31,h);await cacheGallery(j,h);}
export async function coldRoof(j:TrackNative,h:Stroke){
 await windFine(j,h,45.5,11);
 await h([],2);await h([J],32);await h([],50);expect(await cacheRead(j.page)).toMatchObject({room:ROAD,ground:true,known:null});await windFine(j,h,53.5,11);
}
