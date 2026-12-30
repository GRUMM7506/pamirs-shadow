import {installPureObservers} from './preview-source-observers';
/** Card207 real dry archive and physical native swimming/Double. */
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
export const POOL='k_pool',GLASS='k_glass',GLOW='k_glow',ENTRY='all:ab:double,ab:swim',DISCOVER='design:discover_k_glass';
export const flags={'sogd_public:open':1,r_threshold_witnessed:1,'crypt:open':1,r_sogd_shutters:1};
export const poolVisits=['l_cave','r_sogd_names','k_crystal','k_drip',POOL],glowVisits=['l_cave','r_sogd_names','k_maze','k_shrine',GLOW];
export const F={pool:[43,16,4,1],roof:[43,0,4,1],bottom:[13,33,4,1],glow:[73,0,4,1]} as const;
type W=Window&{__game:Game};
export async function glassBoot(page:Page,room=POOL,extra:Partial<SaveData>={},star=false){
 if(star)await page.addInitScript(()=>{localStorage.setItem('expedition4:pamir_shadow_ach',JSON.stringify(['allstars']));localStorage.setItem('expedition4:pamir_shadow_skin','star');});
 const j=await bootRigger(page,{room,saveId:room,abilities:['swim','double'],bosses:['nahang','bronze'],visited:room===POOL?poolVisits:room===GLOW?glowVisits:[...poolVisits,GLASS],flags,...extra});await j.boot();return j;
}
export async function glassState(page:Page){
 const s=await trackTenRead(page);
 await installPureObservers(page);const e=await page.evaluate(async()=>{
  const p=(window as unknown as W).__game.scene as Play,q=p.player;
  const mp='/__pamir_e2e_pure_observers.js',wp='/__pamir_e2e_pure_observers.js';
  const [m,w]=await Promise.all([import(/* @vite-ignore */ mp),import(/* @vite-ignore */ wp)]) as [typeof import('../../src/ui/worldmap'),typeof import('../../src/world/world')];
  const room=w.getRoom('k_glass'),adj=(p as unknown as {adjacent:AdjacentCells}).adjacent;
  const margin=adj?.margin(false,p.save.visited,f=>p.ents.some(e=>'flag'in e&&e.flag===f&&'isOpen'in e&&(e as unknown as {isOpen(p:Play):boolean}).isOpen(p)),q.cx,q.cy);
  const actor=p.ents.find(e=>'submergedWitness'in e&&'clearanceWitness'in e) as unknown as {phase:string;submergedTicks:number;submergedWitness:boolean;surfaceWitness:boolean;clearanceWitness:boolean;doubleWitness:boolean;earned:boolean}|undefined;
  return {actor:actor?{phase:actor.phase,submergedTicks:actor.submergedTicks,submergedWitness:actor.submergedWitness,surfaceWitness:actor.surfaceWitness,clearanceWitness:actor.clearanceWitness,doubleWitness:actor.doubleWitness,earned:actor.earned}:null,
   mapKnown:room?m.known(p,room):null,mapRoom:room?.id??null,mapRoomSecret:room?.secret??false,margin:margin?{x:margin.x,y:margin.y}:null,star:p.perk('starjump'),starAvail:q.starAvail,doubleAvail:q.doubleAvail,
   headClear:p.map.at(q.cx,q.y+2)!==4,surfaceClear:p.map.at(q.cx,q.y+4)!==4,headY:q.y/16,bodyLeft:q.x/16,bodyRight:(q.x+q.body.w)/16,
   frescoes:[...p.save.frescoes],secret:p.def.secret===true,markers:p.ents.filter(e=>'to'in e&&e.to==='k_glass').length};
 });return {...s,...e};
}
export async function untilGlass(j:TrackNative,h:Stroke,keys:string[],want:(s:Awaited<ReturnType<typeof glassState>>)=>boolean,n=180){
 let s=await glassState(j.page);for(let t=0;t<n&&!want(s);t++){await h(keys,1);s=await glassState(j.page);}
 expect(want(s),JSON.stringify(s)).toBe(true);return s;
}
export const stay=(j:TrackNative,h:Stroke,f:number,n=150)=>untilTen(j,[],s=>s.ground&&!s.wet&&s.f===f,n,h,1);
export async function glassDrop(j:TrackNative,h:Stroke,f:number){await h([],2);await h([D,J],1);await stay(j,h,f);}
export async function poolMouth(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await sixFine(j,20.2,11,h);
 // Ordinary horizontal jump on the same floor, not sixHop's same-floor walk.
 await h([],2);await h([R,J],1);await untilTen(j,[R,J],s=>s.x>=25.5,100,h,1);await stay(j,h,11);await sixFine(j,44.5,11,h);
 await glassDrop(j,h,13);await glassDrop(j,h,15);
}
export async function poolToGlass(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await h([],2);await h([D,J],1);await untilTen(j,[],s=>s.room===GLASS,100,h,1);await stay(j,h,3);
 for(const f of [6,8,11])await glassDrop(j,h,f);
}
export async function glassLower(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await sixFine(j,55.5,11,h);for(const f of [14,17,20,22])await glassDrop(j,h,f);
 await sixFine(j,28.5,22,h);for(const f of [25,27,29])await glassDrop(j,h,f);await sixFine(j,31.5,29,h);
}
export async function glassBottom(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await sixFine(j,28.5,29,h);for(const f of [27,25,22])await sixHop(j,28.5,f,h);
 await sixFine(j,14.5,22,h);for(const f of [25,28,31])await glassDrop(j,h,f);
}
export async function glassToGlow(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await h([],2);await h([D,J],1);await untilTen(j,[],s=>s.room===GLOW,100,h,1);await stay(j,h,3);
 for(const f of [6,8,11])await glassDrop(j,h,f);await sixFine(j,79.5,11,h);
}
export async function glowRoof(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await sixFine(j,74.5,11,h);for(const f of [8,6,3])await sixHop(j,74.5,f,h);
}
export async function glowToGlass(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await h([],2);await untilTen(j,[J],s=>s.room===GLASS,100,h,1);await stay(j,h,31);
}
export async function glassRoof(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await sixFine(j,14.5,31,h);for(const f of [28,25,22])await sixHop(j,14.5,f,h);
 await sixFine(j,55.5,22,h);for(const f of [20,17,14,11])await sixHop(j,55.5,f,h);
 await sixFine(j,44.5,11,h);for(const f of [8,6,3])await sixHop(j,44.5,f,h);
}
export async function glassToPool(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 await h([],2);await untilTen(j,[J],s=>s.room===POOL,100,h,1);await stay(j,h,11);
 await sixFine(j,25.5,11,h);await h([],2);await h([L,J],1);await untilTen(j,[L,J],s=>s.x<=20.5,100,h,1);await stay(j,h,11);await sixFine(j,5.5,11,h);
}
export async function glassDive(j:TrackNative,h:Stroke,proof=true){
 await sixFine(j,31.5,29,h);await untilTen(j,[R],s=>s.x>=40.2,180,h,1);
 await untilGlass(j,h,[D],s=>s.y>=30.6&&s.wet,100);await h([D],8);
 let s=await glassState(j.page);for(let i=0;i<180&&!(Math.abs(s.x-40.75)<.15&&Math.abs(s.vx)<.2&&s.wet);i++){await h(s.x<40.6?[D,R]:s.x>40.9?[D,L]:[D],1);s=await glassState(j.page);}
 expect(s.wet&&Math.abs(s.x-40.75)<.15&&Math.abs(s.vx)<.2,JSON.stringify(s)).toBe(true);
 if(proof){expect(s.actor).toMatchObject({submergedWitness:true});expect(s.actor!.submergedTicks).toBeGreaterThanOrEqual(6);}expect(s.air).toBeLessThan(600);
 return s;
}
export async function glassBreach(j:TrackNative,h:Stroke,when:'early'|'late'|'exact'|'none'='exact'){
 await untilGlass(j,h,[U],s=>s.wet&&s.headClear&&s.f<=29.5625,160);await h([R],1);
 await h([R,J],1);
 if(when==='early'){
  await untilGlass(j,h,[R,J],s=>!s.wet&&s.x>=41,100);await h([R],1);await h([R,J],1);await untilGlass(j,h,[R,J],s=>s.wet,120);
 }else{
  await untilTen(j,[R,J],s=>s.x>=42.3125,100,h,1);await h([R],1);
  const clear=await glassState(j.page);expect(clear).toMatchObject({wet:false,actor:{surfaceWitness:true,clearanceWitness:true}});
  expect(clear.bodyLeft).toBeGreaterThanOrEqual(42);
  if(when==='late'){await untilTen(j,[R],s=>s.f>=28.75,100,h,1);await h([R,J],1);await untilGlass(j,h,[R,J],s=>s.wet,120);}
  else if(when==='none'){await untilGlass(j,h,[R],s=>s.wet,160);}
  else{await h([R,J],1);await untilGlass(j,h,[R,J],s=>s.ground&&s.f===25&&!s.wet,110);await h([],4);await sixFine(j,48.5,25,h);expect((await glassState(j.page)).actor).toMatchObject({phase:'landed',submergedWitness:true,surfaceWitness:true,clearanceWitness:true,doubleWitness:true});}
 }
 return glassState(j.page);
}
export async function glassRetry(j:TrackNative,h:Stroke){
 const before=await glassState(j.page);
 if(!before.wet)await untilGlass(j,h,[L],s=>s.wet,180);
 await untilGlass(j,h,[L,U],s=>s.x<=34.5,180);
 await untilGlass(j,h,[U],s=>s.wet&&s.headClear,120);
 await h([L,J],1);await untilTen(j,[L,J],s=>s.x<=32.5,100,h,1);await stay(j,h,29);await sixFine(j,31.5,29,h);
 const s=await glassState(j.page);expect(s).toMatchObject({room:GLASS,ground:true,f:29,hp:5,wet:false,deaths:0,air:600});
 expect(s.roomTime-before.roomTime).toBeLessThan(270);console.log('Actual wet retry ticks',s.roomTime-before.roomTime);
}
