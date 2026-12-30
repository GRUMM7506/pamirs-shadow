import {installPureObservers} from './preview-source-observers';
/** Cards 217/218: native browser controllers. Observe only existing model state.
 * Keys and physical CDP touch are supplied by the independent fixture. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {RimMirrorEndTrial} from '../../src/game/entities/rim-mirror-end-trial';
import type {RimMirrorCacheTrial} from '../../src/game/entities/rim-mirror-cache-trial';
import type {Current} from '../../src/game/entities/mech';
import {T} from '../../src/engine/tilemap';
import {RIM_MIRROR_END_RECEIPT as LENS_PAYOFF} from '../../src/world/mirror-end-route';
import {RIM_MIRROR_CACHE_RECEIPT as CACHE_PAYOFF} from '../../src/world/mirror-cache-route';
import {mirrorCachePassKey} from '../../src/story/expedition-mirror-cache-route';
import {type TrackNative,type Stroke} from './pamir-track-native';
import {trackTenRead} from './pamir-track-ten-native';
import {ROAD,END,CACHE,RECEIPT,D,J,L,R,U,drop,stay,up,down} from './rim-mirror-road-native';
export {ROAD,END,CACHE,RECEIPT,D,J,L,R,U,LENS_PAYOFF,CACHE_PAYOFF};
export const CACHE_PASS=mirrorCachePassKey(),QUIET='quiet_water';
type W=Window&{__game:Game};
export function livePayoff(page:Page){
 return page.evaluate(water=>{
  const p=(window as unknown as W).__game.scene as Play,q=p.player;
  const lens=p.ents.find(e=>'clearanceWitness'in e&&'reverseWitness'in e) as RimMirrorEndTrial|undefined;
  const cache=p.ents.find(e=>'opposedDistance'in e&&'floatPosition'in e) as RimMirrorCacheTrial|undefined;
  const currents=p.ents.filter(e=>'readable'in e&&'flow'in e&&e.readable===true) as Current[];
  return {room:p.def.id,x:q.cx/16,y:q.cy/16,f:q.bottom/16,right:(q.x+q.body.w)/16,ground:q.onGround,vx:q.body.vx,vy:q.body.vy,wet:q.inWater,air:q.air,hp:p.hp,roomTime:p.roomTime,clip:p.map.solidRect(q.x,q.y,q.body.w,q.body.h),
   headClear:p.map.at(q.cx,q.y+2)!==water,torsoWet:p.map.at(q.cx,q.cy)===water,doubleAvail:q.doubleAvail,swimming:q.swimming,
   lens:lens?{phase:lens.phase,clearanceWitness:lens.clearanceWitness,reverseWitness:lens.reverseWitness,doubleWitness:lens.doubleWitness,earned:lens.earned}:null,
   cache:cache?{phase:cache.phase,opposedDistance:cache.opposedDistance,refillWitness:cache.refillWitness,earned:cache.earned,floatPosition:cache.floatPosition,floatPhase:cache.floatPhase}:null,
   currents:currents.map(c=>({flow:c.flow,t:c.t})),actualFlow:p.current(q.cx,q.cy),
   quiet:p.quietWaterAir,amulets:[...p.save.amulets],equipped:[...p.save.equipped]};
 },T.WATER);
}
export type PayoffState=Awaited<ReturnType<typeof livePayoff>>;
export async function payoffRead(page:Page,render=false){const state=await trackTenRead(page,[],render),live=await livePayoff(page);await installPureObservers(page);const map=await page.evaluate(async()=>{
 const p=(window as unknown as W).__game.scene as Play,wp='/__pamir_e2e_pure_observers.js',mp='/__pamir_e2e_pure_observers.js';
 const [w,m]=await Promise.all([import(/* @vite-ignore */wp),import(/* @vite-ignore */mp)]) as [typeof import('../../src/world/world'),typeof import('../../src/ui/worldmap')];
 const room=w.getRoom('rim_mirror_cache');return {cacheKnown:room?m.known(p,room):null,cacheMarkers:p.ents.filter(e=>'to'in e&&e.to==='rim_mirror_cache').length};
 });return {...state,...live,...map};}
export async function untilPayoff(j:TrackNative,h:Stroke,keys:string[]|((s:PayoffState)=>string[]),want:(s:PayoffState)=>boolean,limit=160){let s=await livePayoff(j.page);for(let n=0;n<limit&&!want(s);n++){await h(typeof keys==='function'?keys(s):keys,1);s=await livePayoff(j.page);}expect(want(s),JSON.stringify(s)).toBe(true);return s;}
const supported=(s:PayoffState,f:number)=>s.ground&&s.vy>=0&&s.f===f;
export async function payoffFine(j:TrackNative,h:Stroke,x:number,f:number){for(let n=0;n<600;n++){const s=await livePayoff(j.page);if(Math.abs(s.x-x)<.125&&supported(s,f)&&Math.abs(s.vx)<.7){await h([],3);return;}await h(Math.abs(s.x-x)<.125?[]:[s.x<x?R:L],1);}throw Error('Native fine position failed '+JSON.stringify(await livePayoff(j.page)));}
async function hop(j:TrackNative,h:Stroke,x:number,f:number){await h([],2);for(let n=0;n<110;n++){const s=await livePayoff(j.page);if(n>0&&supported(s,f)&&Math.abs(s.x-x)<.26){await h([],5);return;}const keys=Math.abs(s.x-x)<.2?[]:[s.x<x?R:L];if(n<24)keys.push(J);await h(keys,1);}throw Error('Native hop failed '+JSON.stringify(await livePayoff(j.page)));}
export async function roadUpper(j:TrackNative,h:Stroke,high=false){await payoffFine(j,h,19.5,25);await untilPayoff(j,h,[L],s=>s.x<=14.5,110);await untilPayoff(j,h,[],s=>supported(s,26),90);for(const f of high?[23,21,18,15,12]:[23,21,18,15])await hop(j,h,14.5,f);}
export async function lensMouth(j:TrackNative,h:Stroke){await roadUpper(j,h);await payoffFine(j,h,44.5,15);for(const f of [12,9,6,3])await hop(j,h,44.5,f);}
export async function lensEnter(j:TrackNative,h:Stroke){await lensMouth(j,h);await up(j,h,END,32);await payoffFine(j,h,104.5,32);for(const f of [29,26,23,20,17,14])await hop(j,h,104.5,f);await hop(j,h,100.5,13);await payoffFine(j,h,67.5,13);}
export async function lensControl(j:TrackNative,h:Stroke){if((await livePayoff(j.page)).x>102.5){await untilPayoff(j,h,[L],s=>s.x<=104.5,100);await untilPayoff(j,h,[],s=>supported(s,14),90);await hop(j,h,100.5,13);}await payoffFine(j,h,67.5,13);}
export async function lensLeap(j:TrackNative,h:Stroke,kind:'good'|'early'|'late'='good',witness?:(n:string)=>Promise<unknown>){
 await payoffFine(j,h,67.5,13);await untilPayoff(j,h,s=>Math.abs(s.x-67.5)<.063?[]:[s.x<67.5?R:L],s=>Math.abs(s.x-67.5)<.063&&Math.abs(s.vx)<.15&&supported(s,13),150);const launch=await untilPayoff(j,h,[L],s=>s.x<=63.75,110);console.log('Lens actual launch',kind,launch.x,launch.vx,launch.f);await h([L,J],1);
 if(kind==='early'){await h([L,J],1);await h([L],1);await h([L,J],9);await h([R],12);return untilPayoff(j,h,[],s=>supported(s,16),100);}
 let s=await untilPayoff(j,h,[L,J],s=>s.right<=63,40);expect(s.lens?.clearanceWitness).toBe(true);if(witness)await witness('actual-full-body-clear-left');
 await untilPayoff(j,h,[R],s=>s.vx>=.1,45);s=await untilPayoff(j,h,[R],v=>v.lens?.reverseWitness===true,5);console.log('Lens actual turn',kind,JSON.stringify(s));expect(s.lens).toMatchObject({reverseWitness:true,doubleWitness:false});if(witness)await witness('actual-airborne-rightward-turn');
 if(kind==='late'){await untilPayoff(j,h,[],v=>v.f>=13.2,80);await h([R,J],17);return untilPayoff(j,h,[],v=>supported(v,13),100);}
 expect(s.doubleAvail).toBe(true);await h([R,J],1);expect((await livePayoff(j.page)).lens?.doubleWitness).toBe(true);
 await untilPayoff(j,h,[R,J],v=>supported(v,9),90);await payoffFine(j,h,68.5,9);return livePayoff(j.page);
}
export async function lensRecover(j:TrackNative,h:Stroke){await untilPayoff(j,h,[R],s=>s.x>=61.4,100);await h([],2);await untilPayoff(j,h,[R,J],s=>s.x>=64.5,100);await untilPayoff(j,h,[],s=>supported(s,13),100);await payoffFine(j,h,67.5,13);}
export async function lensLeave(j:TrackNative,h:Stroke){if((await livePayoff(j.page)).f===9){await untilPayoff(j,h,[R],s=>s.x>=72.5,100);await untilPayoff(j,h,[],s=>supported(s,13),100);}
 await untilPayoff(j,h,[R],s=>s.x>=104.5,330);await untilPayoff(j,h,[],s=>supported(s,14),90);await payoffFine(j,h,104.5,14);for(const f of [17,20,23,26,29,32])await drop(j,h,f);await down(j,h,ROAD,3);for(const f of [6,9,12,15])await drop(j,h,f);await payoffFine(j,h,44.5,15);}
export async function cacheMouth(j:TrackNative,h:Stroke){await roadUpper(j,h,true);await hop(j,h,9.5,11);}
export async function cacheEnter(j:TrackNative,h:Stroke){await cacheMouth(j,h);await untilPayoff(j,h,[L],s=>s.room===CACHE,120);await untilPayoff(j,h,[],s=>supported(s,28),90);await payoffFine(j,h,45.5,28);}
export async function cacheDive(j:TrackNative,h:Stroke,reverse=true,low=false,witness?:(n:string)=>Promise<unknown>){
 await untilPayoff(j,h,[],s=>s.currents[0]?.t%440===(reverse?220:0),480);
 await untilPayoff(j,h,[L],s=>s.x<=40.5,90);await untilPayoff(j,h,[D],s=>s.y>=29.5,90);
 const opposed=await untilPayoff(j,h,s=>[L,...(s.y<29.5?[D]:s.y>30.6?[U]:[])],s=>s.x<=31.5,200);
 if(reverse)expect(opposed.cache?.opposedDistance).toBeGreaterThanOrEqual(80);
 if(low){await untilPayoff(j,h,[D],s=>s.f>=32.99,100);const s=await untilPayoff(j,h,[D],s=>s.air<=80,850);expect(s.air).toBeGreaterThan(0);expect(s.headClear).toBe(false);if(witness)await witness('actual-low-oxygen-under-sill');}
 const before=await untilPayoff(j,h,s=>[U,...(s.x<30.3?[R]:s.x>31.8?[L]:[])],s=>s.headClear&&s.wet,110);
 await h([],1);const after=await livePayoff(j.page);expect(after.wet).toBe(true);expect(after.air).toBe(Math.min(600,before.air+6));if(low)expect(before.air).toBeLessThan(80);
 if(reverse)expect(after.cache?.refillWitness).toBe(true);if(witness)await witness('actual-head-clear-wet-body-six-air');
 await untilPayoff(j,h,s=>[...(s.x>29.5?[L]:s.x<29.2?[R]:[]),...(s.f>29.15?[U]:s.f<28.55?[D]:[])],s=>s.x>=28.9&&s.x<=30&&s.headClear&&s.wet&&s.f<=29.15,150);
 await h([L,J],1);await untilPayoff(j,h,[L,J],s=>s.x<=26.6,90);await untilPayoff(j,h,[],s=>supported(s,27),100);await payoffFine(j,h,20.5,27);return untilPayoff(j,h,[],s=>s.air===600,100);
}
export async function cacheLeave(j:TrackNative,h:Stroke){await payoffFine(j,h,17.5,27);await hop(j,h,14.5,24);await hop(j,h,14.5,21);await payoffFine(j,h,54.5,21);await drop(j,h,24);await drop(j,h,27);await untilPayoff(j,h,[R],s=>s.room===ROAD,130);await stay(j,h,11);await payoffFine(j,h,9.5,11);}
export async function cacheDryBypass(j:TrackNative,h:Stroke){await payoffFine(j,h,57.5,28);await hop(j,h,54.5,27);await hop(j,h,54.5,24);await hop(j,h,54.5,21);await payoffFine(j,h,14.5,21);await drop(j,h,24);await drop(j,h,26);await payoffFine(j,h,20.5,27);}
