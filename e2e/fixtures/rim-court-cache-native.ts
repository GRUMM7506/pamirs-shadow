import {installPureObservers} from './preview-source-observers';
import {expect,type Page,type BrowserContext} from '@playwright/test';
import {BIT} from '../../src/engine/input';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {RimCourtCacheClaim} from '../../src/game/entities/rim-court-cache';
import {TILE} from '../../src/config';
import {RIM_COURT_CACHE_LAYOUT} from '../../src/world/court-rim-cache-route';
import {FannTouch,type FannWindow} from '../fann-input';
import {ROAD,WATCH,HATCH,oldCourtFlags,oldCourtVisits,courtBoot,courtRead,windFine,sixHop,drop,D,L,R,J,U,C} from './rim-court-road-native';
import type {TrackNative,Stroke} from './pamir-track-native';
export {ROAD,WATCH,HATCH,oldCourtFlags,oldCourtVisits,windFine,D,L,R,J,U,C,sixHop,drop};
export const CACHE='rim_court_cache',GATE='all:h_hatch,ab:hook',RECEIPT='design:rim_court_cache',PASS='pass:rim_court_cache|rim_court_road@x-7,25.5',PATCH='find:rim_court_cache:repair_slip',V='KeyV';
type W=Window&{__game:Game};
export async function cacheBoot(page:Page,room=ROAD,extra:Partial<SaveData>={}){return courtBoot(page,room,{abilities:['hook','light'],visited:[...oldCourtVisits,...(room!==WATCH?[ROAD]:[]),...(room===CACHE?[CACHE]:[])],flags:{...oldCourtFlags},...extra});}
export async function cacheRead(page:Page,render=false){
 await installPureObservers(page);const base=await courtRead(page,render),extra=await page.evaluate(async({CACHE,ROAD,render,claim,tile})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,a=p.courtCacheSeam;
  // Constructor names are minified in production. Require exactly one live
  // actor at the authored claim mount, with the original two state witnesses.
  const claims=p.def.id===CACHE?p.ents.filter(e=>e.x===claim[0]*tile&&e.y===claim[1]*tile&&'entered' in e&&'earned' in e):[];
  const c=claims[0] as RimCourtCacheClaim|undefined;
  if(p.def.id===CACHE&&(claims.length!==1||typeof c?.entered!=='boolean'||typeof c?.earned!=='boolean'))
   throw new Error(CACHE+': expected exactly one mounted live claim actor with boolean entered/earned; found '+claims.length);
  if(render){g.render(1);g.render(1);}
  const wp='/__pamir_e2e_pure_observers.js',mp='/__pamir_e2e_pure_observers.js';const [world,map]=await Promise.all([import(/* @vite-ignore */wp),import(/* @vite-ignore */mp)]) as [typeof import('../../src/world/world'),typeof import('../../src/ui/worldmap')];
  const d=world.getRoom(CACHE),road=map.roomInfos().get(ROAD),hidden=map.roomInfos().get(CACHE);
  return {seam:a?{phase:a.phase,hook:a.hookWitness,pop:a.hookReleased,landing:a.landingWitness,ready:a.gateReady,light:a.lightWitness,lit:a.rivetLit,canCross:a.canCross(p)}:null,
   claim:p.def.id===CACHE&&c?{entered:c.entered,earned:c.earned}:null,known:d?map.known(p,d):null,hiddenPair:!!road?.hidden.some(e=>e.to===CACHE)&&!!hidden?.hidden.some(e=>e.to===ROAD),publicPair:!!road?.doors.some(e=>e.to===CACHE)||!!hidden?.doors.some(e=>e.to===ROAD),cacheMarkers:p.ents.filter(e=>'to'in e&&e.to===CACHE&&'exitShown'in e&&e.exitShown===true).length};
 },{CACHE,ROAD,render,claim:RIM_COURT_CACHE_LAYOUT.claim,tile:TILE});return {...base,...extra};
}
type State=Awaited<ReturnType<typeof cacheRead>>;
export async function cacheWait(j:TrackNative,h:Stroke,keys:string[],ok:(s:State)=>boolean,max=180){let s=await cacheRead(j.page);for(let i=0;i<max&&!ok(s);i++){await h(keys,1);s=await cacheRead(j.page);}expect(ok(s),JSON.stringify(s)).toBe(true);return s;}
export async function cacheControl(j:TrackNative,h:Stroke){await windFine(j,h,17.5,33);await sixHop(j,12.5,31,h);await windFine(j,h,11.5,31);for(const f of [29,26,23,20,17,14,11])await sixHop(j,11.5,f,h);await windFine(j,h,9.5,11);}
export async function cacheHook(j:TrackNative,h:Stroke,shot?:(n:string)=>Promise<unknown>){
 await windFine(j,h,9.5,11);await h([U],1);expect((await cacheRead(j.page)).seam).toMatchObject({phase:'ready',ready:false});await h([L,C],1);expect(await cacheRead(j.page)).toMatchObject({state:'hook',target:[5.5,5.5],seam:{hook:true,pop:false}});if(shot)await shot('third-actual-hook');
 await cacheWait(j,h,[L],s=>s.seam?.pop===true,65);await cacheWait(j,h,[L],s=>s.x<=2.5,100);await cacheWait(j,h,[],s=>s.seam?.landing===true,100);await windFine(j,h,2.5,7);expect(await cacheRead(j.page)).toMatchObject({ground:true,f:7,seam:{landing:true,ready:false}});
 await h([L],1);await h([],4);await h([V],20);const lit=await cacheRead(j.page);expect(lit.seam).toMatchObject({ready:true,landing:true});expect(lit.seam!.light).toBeGreaterThanOrEqual(18);if(shot)await shot('lit-real-rivet-before-crossing');
}
export async function cacheCross(j:TrackNative,h:Stroke){await drop(j,h,11);await cacheWait(j,h,[L],s=>s.room===CACHE,100);await cacheWait(j,h,[],s=>s.ground&&s.f===28,100);expect(await cacheRead(j.page)).toMatchObject({room:CACHE,claim:{entered:true,earned:false},known:'visited'});}
export async function cacheGallery(j:TrackNative,h:Stroke){await windFine(j,h,42.5,28);await sixHop(j,40.5,26,h);await windFine(j,h,27.5,26);await sixHop(j,25.5,24,h);await windFine(j,h,14.5,24);for(const f of [21,18,15,13,11])await sixHop(j,14.5,f,h);await windFine(j,h,9.5,11);}
export async function cacheLeave(j:TrackNative,h:Stroke){await windFine(j,h,14.5,11);for(const f of [13,15,18,21,24])await drop(j,h,f);await windFine(j,h,25.5,24);await cacheWait(j,h,[R],s=>s.x>=28.5,100);await cacheWait(j,h,[],s=>s.ground&&s.f===26,100);await windFine(j,h,41.5,26);await cacheWait(j,h,[R],s=>s.x>=43.5,100);await cacheWait(j,h,[],s=>s.ground&&s.f===28,100);await windFine(j,h,54.5,28);await cacheWait(j,h,[R],s=>s.room===ROAD,100);await cacheWait(j,h,[R],s=>s.gates.some(g=>g.flag===GATE&&g.closed),100);await windFine(j,h,9.5,11);}
export async function cacheTouch(j:TrackNative,c:BrowserContext):Promise<Stroke>{const touch=new FannTouch(j.page,await c.newCDPSession(j.page));let held=0;return async(keys,n)=>{const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0)|(keys.includes(C)?BIT.dash:0)|(keys.includes(V)?BIT.light:0);if(bits!==held){if(held)await touch.releaseAtNextFrame();await j.page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(keys.includes(C))await touch.button('dash');if(keys.includes(V))await touch.button('light');if(bits)await touch.mask(bits);held=bits;}await j.drive([],n);};}
