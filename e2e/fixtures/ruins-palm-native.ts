import {installPureObservers} from './preview-source-observers';
/** Card205 actual secret passage and native fixed lamp projection. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {AdjacentCells} from '../../src/gfx/adjacent-cells';
import {bootRigger} from './rigger-native';
import {continuousTrackKeys,type TrackNative,type Stroke} from './pamir-track-native';
import {sixFine,sixHop} from './pamir-track-six-native';
import {trackTenRead,untilTen,D,J,L,R,U,T} from './pamir-track-ten-native';
export {D,J,L,R,U,T};
export const V='KeyV',SHRINE='r_shrine',PALM='r_palm',HALL='r_frescoes',ENTRY='ab:light',DISCOVER='design:discover_r_palm';
export const oldVisits=['l_cave','r_hall1',SHRINE],oldFlags={r_threshold_witnessed:1,r_threshold_lifted:1};
export const F={shrine:[0,6,1,5],east:[59,23,1,5],bottom:[13,16,4,1],hall:[73,0,4,1]} as const;
type W=Window&{__game:Game};
export async function palmBoot(page:Page,room=SHRINE,extra:Partial<SaveData>={},star=false){
 if(star)await page.addInitScript(()=>{localStorage.setItem('expedition4:pamir_shadow_ach',JSON.stringify(['allstars']));localStorage.setItem('expedition4:pamir_shadow_skin','star');});
 const j=await bootRigger(page,{room,saveId:room,abilities:['swim','light'],visited:room===SHRINE?oldVisits:[...oldVisits,PALM],flags:oldFlags,...extra});await j.boot();return j;
}
export async function palmState(page:Page){
 const s=await trackTenRead(page);
 await installPureObservers(page);const e=await page.evaluate(async()=>{
  const p=(window as unknown as W).__game.scene as Play,q=p.player;
  const mp='/__pamir_e2e_pure_observers.js',wp='/__pamir_e2e_pure_observers.js';
  const [m,w]=await Promise.all([import(/* @vite-ignore */ mp),import(/* @vite-ignore */ wp)]) as [typeof import('../../src/ui/worldmap'),typeof import('../../src/world/world')];
  const room=w.getRoom('r_palm'),adj=(p as unknown as {adjacent:AdjacentCells}).adjacent;
  const margin=adj?.margin(false,p.save.visited,f=>p.ents.some(e=>'flag'in e&&e.flag===f&&'isOpen'in e&&(e as unknown as {isOpen(p:Play):boolean}).isOpen(p)),q.cx,q.cy);
  const actor=p.ents.find(e=>'beamWitness'in e&&'stableTicks'in e) as unknown as {phase:string;stableTicks:number;beamWitness:boolean;earned:boolean;projection(p:Play):number|null}|undefined;
  return {actor:actor?{phase:actor.phase,stableTicks:actor.stableTicks,beamWitness:actor.beamWitness,earned:actor.earned,projection:actor.projection(p)}:null,mapKnown:room?m.known(p,room):null,secret:p.def.secret===true,margin:margin?{x:margin.x,y:margin.y}:null,star:p.perk('starjump'),facing:q.facing,
   heldLight:p.input.down('light'),frescoes:[...p.save.frescoes],
   markers:p.ents.filter(e=>'to'in e&&e.to==='r_palm').length,
   projected:536+(q.cx-7-536)*(170-72)/(q.y+6-72),
   oldFrescoB:p.ents.filter(e=>'id'in e&&e.id==='ruins_hall_b').map(e=>[e.cx/16,e.cy/16])};
 });return {...s,...e};
}
export const stay=(j:TrackNative,h:Stroke,f:number,n=120)=>untilTen(j,[],s=>s.ground&&!s.wet&&s.f===f,n,h,1);
export async function drop(j:TrackNative,h:Stroke,f:number){await h([],2);await h([D,J],1);await stay(j,h,f);}
export async function shrineToPalm(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await sixFine(j,7.5,11,h);await h([],3);await untilTen(j,[L],s=>s.room===PALM,180,h,1);await h([],25);
 expect(await trackTenRead(j.page)).toMatchObject({room:PALM,f:28,ground:true,hp:5,wet:false,clip:false,deaths:0});await sixFine(j,54.5,28,h);
}
export async function palmRise(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await sixFine(j,40.5,28,h);for(const f of [26,23,20,17,14,11])await sixHop(j,40.5,f,h);
}
export async function palmDescend(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await sixFine(j,40.5,11,h);for(const f of [14,17,20,23,26,28])await drop(j,h,f);
}
export async function palmToShrine(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await untilTen(j,[R],s=>s.room===SHRINE,200,h,1);await h([],25);expect(await trackTenRead(j.page)).toMatchObject({room:SHRINE,f:11,ground:true,hp:5,wet:false,clip:false,deaths:0});await sixFine(j,7.5,11,h);
}
export async function palmBottom(j:TrackNative,h:Stroke=continuousTrackKeys(j)){await sixFine(j,14.5,11,h);await drop(j,h,14);}
export async function palmToHall(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await h([],3);await h([D,J],2);await untilTen(j,[],s=>s.room===HALL,120,h,1);await h([],45);expect(await trackTenRead(j.page)).toMatchObject({room:HALL,f:3,ground:true,hp:5,clip:false});
}
export async function hallPanel(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 for(const f of [6,8,11])await drop(j,h,f);await sixFine(j,76.5,11,h);
}
export async function hallRoof(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await sixFine(j,74.5,11,h);for(const f of [8,6,3])await sixHop(j,74.5,f,h);
}
export async function hallToPalm(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await h([],3);await untilTen(j,[J],s=>s.room===PALM,110,h,1);await h([],45);expect(await trackTenRead(j.page)).toMatchObject({room:PALM,f:14,ground:true,hp:5,clip:false});await sixHop(j,14.5,11,h);
}
export async function alignPalm(j:TrackNative,h:Stroke,desired=19.5){
 let s=await palmState(j.page);
 // Native calibrated coasting: from right, maintain actual left face.
 if(s.x<=desired+.6)await sixFine(j,21.5,11,h);
 await untilTen(j,[L],s=>s.x<=desired+.45,150,h,1);
 await h([],12);s=await palmState(j.page);
 expect(s).toMatchObject({room:PALM,ground:true,f:11,facing:-1,hp:5});
 expect(Math.abs(s.x-desired)).toBeLessThan(.29);
 return s;
}
