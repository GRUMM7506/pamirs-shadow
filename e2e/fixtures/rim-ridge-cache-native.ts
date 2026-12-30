import {installPureObservers} from './preview-source-observers';
/** Recovered card 215 native browser controller. Only read observations + actual held input. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {RimRidgeCacheClaim} from '../../src/game/entities/rim-ridge-cache';
import {bootRigger} from './rigger-native';
import {OLD_VISITS} from './brake-native';
import {trackTenRead,untilTen} from './pamir-track-ten-native';
import {type TrackNative,type Stroke} from './pamir-track-native';
import {RIBS,ROAD,CACHE,D,J,L,R,U,sixFine,sixHop,stay,drop,ridgeKeys,roadBoot} from './rim-ridge-native';
export {RIBS,ROAD,CACHE,D,J,L,R,U,sixFine,sixHop,stay,drop,ridgeKeys,roadBoot};
export const RECEIPT='design:rim_ridge_cache',PASS='pass:rim_ridge_cache|rim_ridge_road@x6,-416.5',GATE='all:boss:dev,ab:wall';
type W=Window&{__game:Game};
export async function cacheBoot(page:Page,extra:Partial<SaveData>={}){
 const j=await bootRigger(page,{room:CACHE,saveId:CACHE,abilities:['wall','swim','double'],bosses:['serpent','dev','nahang','bronze','dark'],visited:[...OLD_VISITS,ROAD,CACHE],flags:{v_upper_lantern:1,'design:net':1,[PASS]:1,[RECEIPT]:1},...extra});await j.boot();return j;
}
export async function cacheRead(page:Page,render=false){
 await installPureObservers(page);const s=await trackTenRead(page,[],render),a=await page.evaluate(async()=>{const p=(window as unknown as W).__game.scene as Play,q=p.player,seam=p.ridgeCacheSeam;
 const c=p.ents.find(e=>'entered'in e&&'earned'in e) as RimRidgeCacheClaim|undefined;
 const wp='/__pamir_e2e_pure_observers.js',mp='/__pamir_e2e_pure_observers.js';const [w,m]=await Promise.all([import(/* @vite-ignore */wp),import(/* @vite-ignore */mp)]) as [typeof import('../../src/world/world'),typeof import('../../src/ui/worldmap')];const room=w.getRoom('rim_ridge_cache');
 return {seam:seam?{gripTicks:seam.gripTicks,launchTicks:seam.launchTicks,gateReady:seam.gateReady,canCross:seam.canCross(p)}:null,claim:c?{entered:c.entered,earned:c.earned}:null,mapKnown:room?m.known(p,room):null,secret:room?.secret===true,
  hiddenEdge:m.roomInfos().get('rim_ridge_road')?.hidden.some(h=>h.to==='rim_ridge_cache'&&h.key==='pass:rim_ridge_cache|rim_ridge_road@x6,-416.5'),ordinaryEdge:m.roomInfos().get('rim_ridge_road')?.doors.some(h=>h.to==='rim_ridge_cache'),body:{left:q.x/16,right:(q.x+q.body.w)/16,top:q.y/16,bottom:q.bottom/16},hasWall:p.has('wall')};});return {...s,...a};
}
export type CState=Awaited<ReturnType<typeof cacheRead>>;
export async function untilCache(j:TrackNative,h:Stroke,keys:string[],want:(s:CState)=>boolean,n=160){let s=await cacheRead(j.page);for(let t=0;t<n&&!want(s);t++){await h(keys,1);s=await cacheRead(j.page);}expect(want(s),JSON.stringify(s)).toBe(true);return s;}
export async function cacheControl(j:TrackNative,h:Stroke){await sixFine(j,44.5,30,h);for(const f of [27,24,21,18,15])await sixHop(j,44.5,f,h);await sixFine(j,38.5,15,h);}
export async function gripCache(j:TrackNative,h:Stroke,hold=4){await sixFine(j,34.5,15,h);await h([],2);await h([J],7);await untilCache(j,h,[R,J],s=>s.wallDir===1,80);await h([R],hold);return cacheRead(j.page);}
export async function cacheEnter(j:TrackNative,h:Stroke){const grip=await gripCache(j,h);expect(grip.seam?.gripTicks).toBeGreaterThanOrEqual(4);await h([L,J],1);const launched=await cacheRead(j.page);expect(launched.seam).toMatchObject({gateReady:true});expect(launched.ground).toBe(false);await untilCache(j,h,[L,J],s=>s.room===CACHE,65);await stay(j,h,28);expect(await cacheRead(j.page)).toMatchObject({room:CACHE,mapKnown:'visited',claim:{entered:true},flags:{[PASS]:1},hp:5});}
export async function cacheClaim(j:TrackNative,h:Stroke){
 await sixFine(j,42.5,28,h);await h([],2);await untilTen(j,[J],s=>s.f<=25.95,50,h,1);await untilTen(j,[L,J],s=>s.x<=39.5,80,h,1);await stay(j,h,26);
 await sixFine(j,32.5,26,h);await h([],2);await untilTen(j,[J],s=>s.f<=23.95,50,h,1);await untilTen(j,[L,J],s=>s.x<=29.5,80,h,1);await stay(j,h,24);await sixFine(j,22.5,24,h);for(const f of [23,20,17,14,11])await sixHop(j,22.5,f,h);await sixFine(j,12.5,11,h);
}
export async function cacheBack(j:TrackNative,h:Stroke,fromClaim=true){if(fromClaim){await sixFine(j,22.5,11,h);for(const f of [14,17,20,23,24])await drop(j,h,f);await untilTen(j,[R],s=>s.x>=32.5,100,h,1);await stay(j,h,26);await untilTen(j,[R],s=>s.x>=42.5,120,h,1);await stay(j,h,28);}await sixFine(j,57.5,28,h);}
export async function cacheLeave(j:TrackNative,h:Stroke,dash=false){if(dash)await h([R,'KeyC'],1);await untilCache(j,h,[R],s=>s.room===ROAD,130);await untilCache(j,h,[R],s=>s.x>=38.5,130);await stay(j,h,15);await sixFine(j,38.5,15,h);expect(await cacheRead(j.page)).toMatchObject({room:ROAD,hp:5,seam:{gateReady:false}});expect((await cacheRead(j.page)).gates).toContainEqual(expect.objectContaining({flag:GATE,closed:true,physical:true,overlaps:false}));}
