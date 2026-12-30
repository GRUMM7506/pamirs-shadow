import {installPureObservers} from './preview-source-observers';
/** Unexecuted draft: all movement and proof use actual native held input. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {RimRiverCacheClaim} from '../../src/game/entities/rim-river-cache';
import {TILE} from '../../src/config';
import {RIM_RIVER_CACHE_LAYOUT} from '../../src/world/river-rim-cache-route';
import {RIM_RIVER_CACHE_ROOM as CACHE,RIM_RIVER_CACHE_GATE as GATE,RIM_RIVER_CACHE_RECEIPT as RECEIPT,RIM_RIVER_CACHE_BIRD as BIRD} from '../../src/world/river-rim-cache-route';
import {riverRead,riverController,riverArchive,riverTouch,riverVisits,riverBosses,continuousKeys,RIM,L,R,U,D,J} from './rim-river-road-native';
import {reedBoot} from './reed-native';
import {spoorArchive,type MoorNative,type Stroke} from './moor-native';
export {CACHE,GATE,RECEIPT,BIRD,riverTouch,riverVisits,riverBosses,continuousKeys,RIM,L,R,U,D,J};
export const PASS='pass:rim_river_cache|rim_river_road@x3,246.5';
type W=Window&{__game:Game};
export async function riverCacheArchive(page:Page,extra:Partial<SaveData>={},room=RIM){
 if(room===RIM)return riverArchive(page,extra);
 const j=await reedBoot(page,CACHE,{...spoorArchive,visited:[...riverVisits,CACHE],abilities:['double','swim'],bosses:riverBosses,flags:{...spoorArchive.flags,[PASS]:1,[RECEIPT]:1},collected:[BIRD],...extra},{quality:0});await j.boot();return j;
}
export async function riverCacheRead(page:Page,render=false){
 await installPureObservers(page);const base=await riverRead(page,render),extra=await page.evaluate(async({CACHE,RIM,render,claim,tile})=>{
 const g=(window as unknown as W).__game,p=g.scene as Play,a=p.riverCacheSeam;
 // Constructor names are minified in production. Require exactly one live
 // actor at the authored claim mount, with the original two state witnesses.
 const claims=p.def.id===CACHE?p.ents.filter(e=>e.x===claim[0]*tile&&e.y===claim[1]*tile&&'entered' in e&&'earned' in e):[];
 const c=claims[0] as RimRiverCacheClaim|undefined;
 if(p.def.id===CACHE&&(claims.length!==1||typeof c?.entered!=='boolean'||typeof c?.earned!=='boolean'))
  throw new Error(CACHE+': expected exactly one mounted live claim actor with boolean entered/earned; found '+claims.length);
 if(render){g.render(1);g.render(1);}
 const wp='/__pamir_e2e_pure_observers.js',mp='/__pamir_e2e_pure_observers.js';
 const [world,map]=await Promise.all([import(/* @vite-ignore */wp),import(/* @vite-ignore */mp)]) as [typeof import('../../src/world/world'),typeof import('../../src/ui/worldmap')];
 const def=world.getRoom(CACHE),road=map.roomInfos().get(RIM),hidden=map.roomInfos().get(CACHE);
 return {seam:a?{phase:a.phase,under:a.underWitness,refill:a.airRecovery,pocket:a.pocketWitness,surface:a.surfaceWitness,ready:a.gateReady,canCross:a.canCross(p)}:null,claim:p.def.id===CACHE&&c?{entered:c.entered,earned:c.earned}:null,known:def?map.known(p,def):null,hiddenPair:!!road?.hidden.some(e=>e.to===CACHE)&&!!hidden?.hidden.some(e=>e.to===RIM),publicPair:!!road?.doors.some(e=>e.to===CACHE)||!!hidden?.doors.some(e=>e.to===RIM),cacheMarkers:p.ents.filter(e=>'to'in e&&e.to===CACHE&&'exitShown'in e&&e.exitShown===true).length};
 },{CACHE,RIM,render,claim:RIM_RIVER_CACHE_LAYOUT.claim,tile:TILE});return {...base,...extra};
}
type State=Awaited<ReturnType<typeof riverCacheRead>>;
export function riverCacheControl(j:MoorNative,h:Stroke=continuousKeys(j)){
 const c=riverController(j,h),read=()=>riverCacheRead(j.page);
 const ground=(s:State,f:number)=>s.ground&&s.vy>=0&&s.f===f;
 const until=async(want:(s:State)=>boolean,limit:number,keys:string[]|((s:State)=>string[])=[])=>{let s=await read();for(let i=0;i<limit&&!want(s);i++){await h(typeof keys==='function'?keys(s):keys,1);s=await read();}expect(want(s),JSON.stringify(s)).toBe(true);return s;};
 const control=async()=>{for(const f of [31,28,25])await c.jump(14.5,f);await c.jump(9.5,23);for(const f of [20,17,14,11])await c.jump(9.5,f);await c.fine(9.5,11);};
 const begin=async()=>{await c.fine(9.5,11);await h([U],1);expect((await read()).seam?.phase).toBe('entry');await until(s=>s.x<=6.85,100,[L]);await until(s=>s.head&&s.torso&&s.swimming&&s.top>=17,150,s=>[...c.steer(s,6.85,.25),D]);await until(s=>s.seam?.under===true&&s.x<=2.65,160,s=>[L,...(s.y<18.25?[D]:s.y>18.65?[U]:[])]);expect(await read()).toMatchObject({flow:-.35,seam:{under:true,phase:'pocket'}});};
 const surface=async(low=false)=>{if(low){await until(s=>s.air<=80&&s.air>0&&s.head&&s.torso,500,s=>[...c.steer(s,2.5,.3),D]);}await until(s=>s.seam?.pocket===true&&s.seam.phase==='surface'&&!s.headLeap&&s.torso,160,s=>[...c.steer(s,2.5,.3),...(s.y<13.05?[D]:s.head||s.headLeap||s.y>13.35?[U]:[])]);expect((await read()).seam!.refill).toBeGreaterThanOrEqual(12);await h([],1);await h([J],1);expect((await read()).seam).toMatchObject({surface:true,phase:'leap'});await until(s=>s.vy>=0,60,[J]);await until(s=>ground(s,11),100,s=>c.steer(s,2.5));await c.fine(2.5,11);expect((await read()).seam?.ready).toBe(true);await h([],21);};
 const cross=async()=>{await until(s=>s.room===CACHE,100,[L]);await until(s=>ground(s,28),100);expect(await read()).toMatchObject({room:CACHE,claim:{entered:true,earned:false},known:'visited',flags:{[PASS]:1}});};
 const gallery=async()=>{await c.fine(43.5,28);await c.jump(41.5,26);await c.fine(31.5,26);await c.jump(29.5,24);await c.fine(23.5,24);await c.jump(21.5,22);await c.fine(13.5,22);for(const f of [20,18,15,12,9])await c.jump(13.5,f);await until(s=>s.x<=8.5,100,[L]);await until(s=>ground(s,11),100);await c.fine(7.5,11);};
 const leave=async()=>{await c.fine(8.5,11);await c.jump(12.5,9);for(const f of [12,15,18,20,22])await c.drop(f);await c.fine(21.5,22);await until(s=>s.x>=24.5,100,[R]);await until(s=>ground(s,24),100);await c.fine(29.5,24);await until(s=>s.x>=32.5,100,[R]);await until(s=>ground(s,26),100);await c.fine(41.5,26);await until(s=>s.x>=44.5,100,[R]);await until(s=>ground(s,28),100);await c.fine(54.5,28);await until(s=>s.room===RIM,100,[R]);await until(s=>s.gates.some(g=>g.flag===GATE&&g.x===0&&g.y===6&&g.closed&&g.physical),100,[R]);await c.fine(4.5,11);await c.jump(9.5,11);await c.fine(9.5,11);};
 return {...c,read,ground,until,control,begin,surface,cross,gallery,leave};
}
