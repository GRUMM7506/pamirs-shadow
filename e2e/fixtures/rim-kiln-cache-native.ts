import {installPureObservers} from './preview-source-observers';
/** Card221. Entire positive route uses genuine keyboard/CDP input. Observations read real actor/colliders. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {RimKilnCacheTrial} from '../../src/game/entities/rim-kiln-cache-trial';
import {RIM_KILN_CACHE_ROOM as CACHE,RIM_KILN_CACHE_GATE as GATE,RIM_KILN_CACHE_RECEIPT as RECEIPT} from '../../src/world/kiln-rim-cache-route';
import {kilnCachePassKey} from '../../src/story/expedition-kiln-cache-route';
import {type TrackNative,type Stroke} from './pamir-track-native';
import {ROAD,APPROACH,PAYOFF,V,R,L,A,U,kilnRead,untilKiln,sixFine,sixHop,stay,drop} from './rim-kiln-native';
export {CACHE,GATE,RECEIPT,ROAD,APPROACH,PAYOFF};export const PASS=kilnCachePassKey();
type W=Window&{__game:Game};
export async function cacheRead(page:Page,render=false){await installPureObservers(page);const base=await kilnRead(page),extra=await page.evaluate(async({render,id})=>{
 const g=(window as unknown as W).__game,p=g.scene as Play;if(render){g.render(1);g.render(1);}
 const a=p.ents.find(e=>'slabs'in e&&'revealed'in e&&'removedCount'in e) as RimKilnCacheTrial|undefined,
  wp='/__pamir_e2e_pure_observers.js',mp='/__pamir_e2e_pure_observers.js';
 const [world,map]=await Promise.all([import(/* @vite-ignore */wp),import(/* @vite-ignore */mp)]) as [typeof import('../../src/world/world'),typeof import('../../src/ui/worldmap')];
 const def=world.getRoom(id),adjacent=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null;
 return {known:def?map.known(p,def):null,cacheMarkers:p.ents.filter(e=>'to'in e&&e.to===id&&'exitShown'in e&&e.exitShown===true).length,preview:adjacent,
  cache:a?{hold:a.holdTicks,revealed:a.revealed,rays:[...a.rays],count:a.removedCount,earned:a.earned,slabs:a.slabs.map(s=>({x:s.x/16,y:s.y/16,w:s.w/16,h:s.h/16,active:s.active,physical:p.map.solidRect(s.x+1,s.y+1,s.w-2,s.h-2)}))}:null};
 },{render,id:CACHE});return {...base,...extra};}
export async function cacheMouth(j:TrackNative,h:Stroke){await sixFine(j,19.5,27,h);await untilKiln(j,h,[L],s=>s.x<=14.5,130);await stay(j,h,29);await sixFine(j,14.5,29,h);for(const f of [26,23,20,17,14,11])await sixHop(j,14.5,f,h);await sixFine(j,9.5,11,h);}
export async function cacheEnter(j:TrackNative,h:Stroke){await cacheMouth(j,h);await untilKiln(j,h,[L],s=>s.room===CACHE,130);await stay(j,h,28);await sixFine(j,55.5,28,h);}
export async function cacheLower(j:TrackNative,h:Stroke){await sixFine(j,41.5,28,h);await sixHop(j,39.5,27,h);await sixFine(j,31.5,27,h);await sixHop(j,29.5,25,h);}
export async function cacheUpper(j:TrackNative,h:Stroke){await sixFine(j,22.5,25,h);for(const f of [23,20,17,14,11])await sixHop(j,22.5,f,h);await sixFine(j,17.5,11,h);}
export async function cacheCrystal(j:TrackNative,h:Stroke){await sixFine(j,25.5,25,h);await h([R],1);await h([],4);const before=(await cacheRead(j.page)).light;await h([A],1);await h([],28);expect((await cacheRead(j.page)).light-before).toBeGreaterThanOrEqual(1);}
export async function orient(j:TrackNative,h:Stroke,x=17.5,face=-1){await sixFine(j,x,11,h);await h([face<0?L:R],1);await h([],5);expect((await cacheRead(j.page)).facing).toBe(face);}
export async function reveal(j:TrackNative,h:Stroke){await orient(j,h);await h([V],17);expect((await cacheRead(j.page)).cache).toMatchObject({hold:17,rays:[true,true],revealed:false,count:0});await h([],1);expect((await cacheRead(j.page)).cache?.hold).toBe(0);await h([V],18);expect((await cacheRead(j.page)).cache).toMatchObject({hold:18,revealed:true,rays:[true,true],count:0,slabs:[expect.objectContaining({active:true,physical:true}),expect.objectContaining({active:true,physical:true})]});await h([],2);}
export async function removeFirst(j:TrackNative,h:Stroke){await sixFine(j,11.5,11,h);await h([U],1);expect((await cacheRead(j.page)).cache).toMatchObject({count:1,slabs:[expect.objectContaining({active:false,physical:false}),expect.objectContaining({active:true,physical:true})]});await h([U],30);expect((await cacheRead(j.page)).cache?.count).toBe(1);await h([L],30);const blocked=await cacheRead(j.page);expect(blocked.x).toBeGreaterThan(10.9);expect(blocked.cache?.count).toBe(1);}
export async function removeSecond(j:TrackNative,h:Stroke){await sixFine(j,11.5,11,h);await h([],2);await h([U],1);expect((await cacheRead(j.page)).cache).toMatchObject({count:2,slabs:[expect.objectContaining({active:false,physical:false}),expect.objectContaining({active:false,physical:false})]});await h([],2);await sixFine(j,7.5,11,h);}
export async function cacheLeave(j:TrackNative,h:Stroke){await sixFine(j,17.5,11,h);await sixFine(j,22.5,11,h);for(const f of [14,17,20,23,25])await drop(j,h,f);await untilKiln(j,h,[R],s=>s.x>=31.5,110);await stay(j,h,27);await untilKiln(j,h,[R],s=>s.x>=41.5,120);await stay(j,h,28);await sixFine(j,55.5,28,h);await untilKiln(j,h,[R],s=>s.room===ROAD,130);await stay(j,h,11);await sixFine(j,9.5,11,h);}
