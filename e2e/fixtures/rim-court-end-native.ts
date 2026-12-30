import {readLiveTeaModal} from './live-tea-gear';
import {installPureObservers} from './preview-source-observers';
/** Card229: old Watch/Road native approach and physical reflected sign. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {RIM_COURT_END_ROOM as END,RIM_COURT_END_RECEIPT as RECEIPT,RIM_COURT_END_LAYOUT as OPTICS} from '../../src/world/court-rim-end-route';
import {COPPER_GLINT_ID as CHARM} from '../../src/game/amulets';
import {WATCH,ROAD,RECEIPT as APPROACH,READY,HATCH,T,oldCourtFlags,oldCourtVisits,courtBoot,courtRead,courtWait,oldApron,courtRoof,courtEnterRoof,courtControl,courtFirst,courtSecond,courtToCatch,windFine,windTouch,continuousTrackKeys,D,L,R,J,U,C,sixHop,drop} from './rim-court-road-native';
import type {TrackNative,Stroke} from './pamir-track-native';
export {WATCH,ROAD,END,APPROACH,RECEIPT,CHARM,READY,HATCH,T,oldCourtFlags,oldCourtVisits,courtBoot,courtRead,courtWait,oldApron,courtRoof,courtEnterRoof,courtControl,courtFirst,courtSecond,courtToCatch,windFine,windTouch,continuousTrackKeys,D,L,R,J,U,C,sixHop,drop,COURT_END_REFLECTION_ANGLE,COURT_END_REST_ANGLE};
type W=Window&{__game:Game};
const unit=(x:number,y:number)=>[x/Math.hypot(x,y),y/Math.hypot(x,y)] as const;
const [ix,iy]=unit(OPTICS.mirror[0]-OPTICS.source[0],OPTICS.mirror[1]-OPTICS.source[1]),[ox,oy]=unit(OPTICS.glyph[0]-OPTICS.mirror[0],OPTICS.glyph[1]-OPTICS.mirror[1]);
const [nx,ny]=unit(ix-ox,iy-oy);
const COURT_END_REFLECTION_ANGLE=Math.atan2(ny,nx)+Math.PI/2,COURT_END_REST_ANGLE=COURT_END_REFLECTION_ANGLE+Math.PI/4;
export async function endBoot(page:Page,room=ROAD,extra:Partial<SaveData>={}){return courtBoot(page,room,{visited:[...oldCourtVisits,ROAD,...(room===END?[END]:[])],flags:{...oldCourtFlags,[APPROACH]:1},amulets:[],equipped:[],...extra});}
export async function endRead(page:Page,render=false){
 const base=await courtRead(page,render);
 await installPureObservers(page);const ex=await page.evaluate(async()=>{const p=(window as unknown as W).__game.scene as Play,a=p.courtEndTrial,mp='/__pamir_e2e_pure_observers.js';const m=await import(/* @vite-ignore */mp) as typeof import('../../src/game/entities/rim-court-end');
  return {end:a?{phase:a.phase,hook:a.hookWitness,pop:a.hookReleased,landing:a.landingWitness,turned:a.mirrorTurned,angle:a.angle(p),revealed:a.revealed(p),opticsClear:m.courtEndOpticsClear(p,a.angle(p)),correctRayClear:m.courtEndOpticsClear(p,m.COURT_END_REFLECTION_ANGLE),earned:a.earned}:null,
   owned:[...p.save.amulets],equipped:[...p.save.equipped],modalName:p.modal?.constructor.name??null,modalSel:(p.modal as {sel?:number}|null)?.sel??null,slots:p.save.slotsMax};
 });if(ex.modalName!==null){const tea=await readLiveTeaModal(page);ex.modalName=tea.name;ex.modalSel=tea.sel??null;}return {...base,...ex};
}
export type EState=Awaited<ReturnType<typeof endRead>>;
export async function endWait(j:TrackNative,h:Stroke,keys:string[]|((s:EState)=>string[]),ok:(s:EState)=>boolean,max=180){let s=await endRead(j.page);for(let i=0;i<max&&!ok(s);i++){await h(typeof keys==='function'?keys(s):keys,1);s=await endRead(j.page);}expect(ok(s),JSON.stringify(s)).toBe(true);return s;}
const ground=(s:EState,f:number)=>s.ground&&s.f===f&&s.vy>=0;
export async function oldVista(j:TrackNative,h:Stroke){await windFine(j,h,17.5,33);await sixHop(j,12.5,31,h);await windFine(j,h,11.5,31);for(const f of [29,26,23,20,17,14,11])await sixHop(j,11.5,f,h);await windFine(j,h,45.5,11);}
export async function endRoof(j:TrackNative,h:Stroke){await sixHop(j,43.5,9,h);for(const f of [6,3])await sixHop(j,43.5,f,h);}
export async function endEnter(j:TrackNative,h:Stroke){await h([],2);await endWait(j,h,[J],s=>s.room===END,100);await endWait(j,h,[],s=>[28,31,33].some(f=>ground(s,f)),100);if((await endRead(j.page)).f===28)await drop(j,h,31);if((await endRead(j.page)).f===31){await endWait(j,h,[R],s=>s.x>=77.5,100);await endWait(j,h,[],s=>ground(s,33),100);}await windFine(j,h,78.5,33);}
export async function endLaunch(j:TrackNative,h:Stroke){await sixHop(j,74.5,31,h);await sixHop(j,74.5,28,h);await windFine(j,h,87.5,28);}
export async function endHook(j:TrackNative,h:Stroke,shot?:(n:string)=>Promise<unknown>){
 await windFine(j,h,87.5,28);await h([],2);await h([R,C],1);
 const pull=await endRead(j.page);expect(pull).toMatchObject({state:'hook',target:[91.5,23.5],end:{phase:'hook',hook:true,pop:false,turned:false,landing:false,revealed:false}});expect(pull.hookT).toBeLessThan(50);if(shot)await shot('actual-mirror-native-hook');
 const pop=await endWait(j,h,[R],s=>s.end?.pop===true,65);expect(pop).toMatchObject({state:'normal',vy:-5,end:{phase:'flight',pop:true,turned:true,landing:false,revealed:false,angle:COURT_END_REFLECTION_ANGLE}});if(shot)await shot('actual-native-pop-mirror-turned-no-glyph');
 await endWait(j,h,[R],s=>s.x>=96.5,100);await endWait(j,h,[],s=>ground(s,24),100);await windFine(j,h,107.5,24);
 expect(await endRead(j.page)).toMatchObject({ground:true,f:24,end:{phase:'landed',pop:true,landing:true,turned:true,angle:COURT_END_REFLECTION_ANGLE,revealed:true,opticsClear:true,correctRayClear:true,earned:false}});if(shot)await shot('actual-reflected-mark-before-read');
}
export async function endRetry(j:TrackNative,h:Stroke){await windFine(j,h,94.5,33);await windFine(j,h,78.5,33);await endLaunch(j,h);}
export async function endLeave(j:TrackNative,h:Stroke,fromHigh=false){if(fromHigh){await windFine(j,h,94.5,33);await windFine(j,h,78.5,33);}await sixHop(j,74.5,31,h);await h([],2);await endWait(j,h,[D,J],s=>s.room===ROAD,100);await endWait(j,h,[],s=>ground(s,3),100);
 await endWait(j,h,[],s=>s.gates.some(g=>g.flag===APPROACH&&g.closed===(s.flags[APPROACH]!==1)),100);await windFine(j,h,43.5,3);for(const f of [6,9,11])await drop(j,h,f);await windFine(j,h,45.5,11);}
