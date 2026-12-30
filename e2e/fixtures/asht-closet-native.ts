import {installPureObservers} from './preview-source-observers';
/** Card 204 actual old water route, vertical secret and native Charog/breath witnesses. */
import {expect,type Page} from '@playwright/test';
import type {Play} from '../../src/game/play';
import type {Game} from '../../src/game/game';
import type {SaveData} from '../../src/game/save';
import type {AshtClosetTrial} from '../../src/game/entities/asht-closet-trial';
import type {AdjacentCells} from '../../src/gfx/adjacent-cells';
import {bootRigger} from './rigger-native';
import {continuousTrackKeys,type TrackNative,type Stroke} from './pamir-track-native';
import {sixFine,sixHop} from './pamir-track-six-native';
import {trackTenRead,untilTen,D,J,L,R,U,T} from './pamir-track-ten-native';
export {D,J,L,R,U,T};
export const V='KeyV',STAIRS='l_home_stairs',CLOSET='a_closet',SALT='a_salt',KITCHEN='l_home_kitchen_seen',DISCOVER='design:discover_a_closet',ENTRY='all:l_home_kitchen_seen,ab:light';
export const homeVisits=['l_cave','l_home_kitchen',STAIRS],homeFlags={[KITCHEN]:1,'q:flooded_home':1,'talk:u1':1,'q:asht_water':2};
export const F={stairs:[13,0,4,1],bottom:[43,33,4,1],roof:[13,0,4,1],salt:[13,50,4,1]} as const;
type W=Window&{__game:Game};
export async function homeBoot(page:Page,room=STAIRS,extra:Partial<SaveData>={}){
 const j=await bootRigger(page,{room,saveId:room,abilities:['light','swim'],visited:room===STAIRS?homeVisits:[...homeVisits,CLOSET],flags:homeFlags,...extra});await j.boot();return j;
}
export async function closetRead(page:Page){
 const s=await trackTenRead(page);
 await installPureObservers(page);const ext=await page.evaluate(async()=>{
  const p=(window as unknown as W).__game.scene as Play,q=p.player,a=p.ents.find(e=>'hingeWitness'in e) as AshtClosetTrial|undefined;
  const mp='/__pamir_e2e_pure_observers.js',wp='/__pamir_e2e_pure_observers.js';
  const [m,w]=await Promise.all([import(/* @vite-ignore */ mp),import(/* @vite-ignore */ wp)]) as [typeof import('../../src/ui/worldmap'),typeof import('../../src/world/world')];
  const room=w.getRoom('a_closet'),adj=(p as unknown as {adjacent:AdjacentCells}).adjacent;
  const margin=adj?.margin(false,p.save.visited,f=>p.ents.some(e=>'flag'in e&&e.flag===f&&'isOpen'in e&&(e as unknown as {isOpen(p:Play):boolean}).isOpen(p)),q.cx,q.cy);
  return {mapKnown:room?m.known(p,room):null,secret:p.def.secret===true,margin:margin?{x:margin.x,y:margin.y}:null,headWet:p.map.at(q.cx,q.y+2)===4,headTile:p.map.at(q.cx,q.y+2),surfaceTile:p.map.at(q.cx,q.y+4),swimming:q.swimming,facing:q.facing,
   actor:a?{phase:a.phase,hingeProgress:a.hingeProgress,hingeWitness:a.hingeWitness,submergedWitness:a.submergedWitness,bubbleWitness:a.bubbleWitness,submergedTicks:a.submergedTicks,earned:a.earned}:null,
   markers:p.ents.filter(e=>'to'in e&&e.to==='a_closet').length};
 });return {...s,...ext};
}
type State=Awaited<ReturnType<typeof closetRead>>;
export async function untilCloset(j:TrackNative,h:Stroke,keys:string[],want:(s:State)=>boolean,cap:number){
 let s=await closetRead(j.page);for(let i=0;i<cap&&!want(s);i++){await h(keys,1);s=await closetRead(j.page);}expect(want(s),JSON.stringify(s)).toBe(true);return s;
}
export const stay=(j:TrackNative,h:Stroke,f:number,n=120)=>untilTen(j,[],s=>s.ground&&!s.wet&&s.f===f,n,h,1);
export async function drop(j:TrackNative,h:Stroke,f:number){await h([],2);await h([D,J],1);await stay(j,h,f);}
export async function stairsMouth(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await untilTen(j,[L],s=>s.x<=49.5,110,h,1);await untilTen(j,[D],s=>s.y>=9.6,120,h,1);await untilTen(j,[L],s=>s.x<=21.5,390,h,1);
 await untilTen(j,[U],s=>s.y<=6.8,120,h,1);await untilTen(j,[U,L],s=>s.x<=19.5,100,h,1);await stay(j,h,8);
 await sixFine(j,12.5,11,h);await sixFine(j,15.5,11,h);for(const f of [8,6])await sixHop(j,15.5,f,h);await sixHop(j,14.5,3,h);
}
export async function enterCloset(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await h([],3);await untilTen(j,[J],s=>s.room===CLOSET,120,h,1);await h([],40);expect(await trackTenRead(j.page)).toMatchObject({room:CLOSET,f:31,ground:true,hp:5,clip:false});
}
export async function riseShore(j:TrackNative,h:Stroke){
 await sixFine(j,54.5,31,h);for(const f of [28,26])await sixHop(j,54.5,f,h);await h([],2);
 await untilTen(j,[J],s=>s.f<=23.95,45,h,1);await untilTen(j,[L,J],s=>s.x<=50.5,65,h,1);await stay(j,h,24);await sixFine(j,51.5,24,h);
}
export async function riseChest(j:TrackNative,h:Stroke){await sixFine(j,23.5,24,h);await sixHop(j,22.5,21,h);await sixFine(j,20.5,21,h);}
export async function reachHingePool(j:TrackNative,h:Stroke){
 await untilTen(j,[R],s=>s.x>=55.5,120,h,1);await stay(j,h,26);await drop(j,h,28);await drop(j,h,31);await sixFine(j,42.5,31,h);
 await untilTen(j,[L,D],s=>s.x<=39.5,100,h,1);await swimAcross(j,h,false,20.5);
}
export async function swimAcross(j:TrackNative,h:Stroke,right:boolean,target:number){
 let s=await trackTenRead(j.page);
 for(let i=0;i<380&&(right?s.x<target:s.x>target);i++){
  await h([right?R:L,...(s.y<28.4?[D]:s.y>29.3?[U]:[])],1);s=await trackTenRead(j.page);
 }
 expect(right?s.x>=target:s.x<=target,JSON.stringify(s)).toBe(true);
}
export async function returnShore(j:TrackNative,h:Stroke){
 await untilTen(j,[D],s=>s.y>=28.4,100,h,1);await swimAcross(j,h,true,41.5);await stay(j,h,31);await riseShore(j,h);await riseChest(j,h);
}
export async function closetRoof(j:TrackNative,h:Stroke){
 await sixFine(j,14.5,21,h);for(const f of [18,15,12,9,6,3])await sixHop(j,14.5,f,h);
}
export async function closetToSalt(j:TrackNative,h:Stroke){
 await h([],3);await untilTen(j,[J],s=>s.room===SALT,120,h,1);await h([],40);expect(await trackTenRead(j.page)).toMatchObject({room:SALT,f:49,ground:true,hp:5,clip:false});
}
export async function saltToCloset(j:TrackNative,h:Stroke){
 await sixFine(j,14.5,49,h);await h([],3);await h([D,J],2);await untilTen(j,[],s=>s.room===CLOSET,120,h,1);await h([],40);expect(await trackTenRead(j.page)).toMatchObject({room:CLOSET,f:3,ground:true,hp:5,clip:false});
}
export async function closetToStairsMouth(j:TrackNative,h:Stroke){
 for(const f of [6,9,12,15,18,21])await drop(j,h,f);
 await sixHop(j,20.5,21,h);await untilTen(j,[R],s=>s.x>=24.5,110,h,1);await stay(j,h,24);
 await untilTen(j,[R],s=>s.x>=55.5,350,h,1);await stay(j,h,26);await drop(j,h,28);await drop(j,h,31);await sixFine(j,44.5,31,h);
}
export async function exitStairs(j:TrackNative,h:Stroke){
 await h([],3);await h([D,J],2);await untilTen(j,[],s=>s.room===STAIRS,120,h,1);await h([],40);expect(await trackTenRead(j.page)).toMatchObject({room:STAIRS,f:3,ground:true,hp:5,clip:false});
}
export async function stairsReturn(j:TrackNative,h:Stroke){
 for(const f of [6,8,11])await drop(j,h,f);await sixFine(j,12.5,11,h);
}

/** R2 physically separated service stair, direct ground route stays outside old wolf/cache. */
export async function saltBankAscend(j:TrackNative,h:Stroke){
 await sixFine(j,5.5,49,h);for(const f of [46,43,40,37,34,31])await sixHop(j,5.5,f,h);await sixFine(j,8.5,31,h);
 expect(await trackTenRead(j.page)).toMatchObject({room:SALT,f:31,ground:true,hp:5,wet:false,air:600,deaths:0,clip:false});
}
export async function saltBankDescend(j:TrackNative,h:Stroke){
 await sixFine(j,5.5,31,h);for(const f of [34,37,40,43,46,49])await drop(j,h,f);await sixFine(j,14.5,49,h);
}
export async function sameFloorJump(j:TrackNative,h:Stroke,x:number,f:number){
 const begin=await trackTenRead(j.page);expect(begin).toMatchObject({f,ground:true});
 await h([],3);let s=begin,airborne=false;
 for(let t=0;t<110;t++){
  s=await trackTenRead(j.page);if(s.f<f||!s.ground)airborne=true;
  if(airborne&&s.ground&&s.f===f&&Math.abs(s.x-x)<=.35){await h([],5);await sixFine(j,x,f,h);return;}
  const d=x-s.x;await h([...(d>.22?[R]:d<-.22?[L]:[]),...(t<24?[J]:[])],1);
 }
 throw Error('Actual same-floor jump '+JSON.stringify({begin,s,target:x,f}));
}
