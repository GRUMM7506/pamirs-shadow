import {installPureObservers} from './preview-source-observers';
/** Card226 actual last native Hook, distinct emergency slats and real SavePoint. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {WindEndSavePoint} from '../../src/game/entities/rim-wind-end';
import type {TrackNative,Stroke} from './pamir-track-native';
import {ROAD,RECEIPT as APPROACH,TRACK7,history,windRoadBoot,windRoadRead,windFine,windWait,windControl,windEnter,windLower,windUpper,windTouch,continuousTrackKeys,D,L,R,J,U,C} from './rim-wind-road-native';
import {RIM_WIND_END_ROOM as END,RIM_WIND_END_RECEIPT as RECEIPT} from '../../src/world/wind-rim-end-route';
import {oldFlags} from './pamir-track-native';
import {BEACON} from './pamir-track-seven-native';
import {sixHop} from './pamir-track-six-native';
import {drop} from './rim-kiln-native';
export {ROAD,END,APPROACH,RECEIPT,TRACK7,windRoadBoot,windRoadRead,windFine,windWait,windControl,windEnter,windLower,windUpper,windTouch,continuousTrackKeys,D,L,R,J,U,C,sixHop,drop};
type W=Window&{__game:Game};
export async function endBoot(page:Page,room=ROAD,extra:Partial<SaveData>={}){return windRoadBoot(page,room,{visited:[...history,ROAD,...(room===END?[END]:[])],flags:{...oldFlags,[APPROACH]:1},...extra});}
export async function endIndependentHook(page:Page,room=TRACK7,extra:Partial<SaveData>={}){return windRoadBoot(page,room,{abilities:['hook'],bosses:['leopard'],visited:[BEACON,...history,...(room===ROAD||room===END?[ROAD]:[]),...(room===END?[END]:[])],flags:{p_observatory_shutter:1,...(room===TRACK7?{}:{[APPROACH]:1})},...extra});}
export async function endRead(page:Page,render=false){const b=await windRoadRead(page,render),extra=await page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play,a=p.windEndTrial,s=p.ents.find(e=>'sitting'in e&&'saveId'in e&&e.saveId==='rim_wind_end') as WindEndSavePoint|undefined,m=p.modal as {sp?:{saveId:string};sel?:number;items?:(p:Play)=>string[];stops?:{id:string}[];t?:number}|null;
 return {end:a?{phase:a.phase,hook:a.hookWitness,pop:a.hookReleased,landing:a.landingWitness,deployed:a.ladderDeployed,rested:a.rested,canRest:a.canRest(p),slats:a.steps.map(v=>({x:v.x/16,y:v.y/16,w:v.w/16,h:v.h,active:v.active,mounted:p.map.solids.includes(v),oneWay:v.oneWay}))}:null,
  savePoint:s?{id:s.saveId,sitting:s.sitting,x:s.cx/16,f:(s.y+s.h)/16}:null,max:p.maxHearts,lightMax:p.save.lightMax,menu:m?.constructor.name??null,tea:m?.sp?.saveId??null,teaItems:m?.sp?m.items?.(p)??[]:[],selection:m?.sel??null,travel:m?.stops?.map(d=>d.id)??[],menuT:m?.t??0};});return {...b,...extra};}
export async function travelList(j:TrackNative){await installPureObservers(j.page);return j.page.evaluate(async()=>{const p=(window as unknown as W).__game.scene as Play,path='/__pamir_e2e_pure_observers.js',m=await import(/* @vite-ignore */path) as typeof import('../../src/ui/worldmap');return m.travelStops(p.save.visited,p.save.flags,p.save.bosses,p.save.abilities).map(d=>d.id);});}
type EState=Awaited<ReturnType<typeof endRead>>;
export async function endWait(j:TrackNative,h:Stroke,keys:string[]|((s:EState)=>string[]),want:(s:EState)=>boolean,max=150){let s=await endRead(j.page);for(let i=0;i<max&&!want(s);i++){await h(typeof keys==='function'?keys(s):keys,1);s=await endRead(j.page);}expect(want(s),JSON.stringify(s)).toBe(true);return s;}
const ground=(s:EState,f:number)=>s.ground&&s.vy>=0&&s.f===f;
export async function oldEndMouth(j:TrackNative,h:Stroke,fromFar=false){
 if(fromFar){await windFine(j,h,42.5,18);await sixHop(j,45.5,17,h);for(const f of [20,23,26,28])await drop(j,h,f);}
 else{await windControl(j,h);await windWait(j,h,[R],s=>s.x>=23.5,150);await windWait(j,h,[],s=>s.ground&&s.f===29,100);await windFine(j,h,42.5,29);await sixHop(j,45.5,26,h);await drop(j,h,28);}
 await windFine(j,h,52.5,28);
}
export async function endEnter(j:TrackNative,h:Stroke){await windWait(j,h,[R],s=>s.room===END,120);await windWait(j,h,[],s=>s.ground&&s.f===45,100);await windFine(j,h,8.5,45);}
export async function endControl(j:TrackNative,h:Stroke){await windFine(j,h,31.5,45);for(const f of [42,39,36,33,30,27])await sixHop(j,31.5,f,h);await windFine(j,h,36.5,27);}
export async function finalHook(j:TrackNative,h:Stroke,shot?:(n:string)=>Promise<unknown>){await windFine(j,h,36.5,27);await h([],2);await h([R,C],1);const pull=await endRead(j.page);expect(pull).toMatchObject({state:'hook',target:[41.5,22.5],end:{phase:'hook',hook:true,pop:false,landing:false,deployed:false}});expect(pull.hookT).toBeLessThan(50);if(shot)await shot('actual-last-native-hook');const pop=await endWait(j,h,[R],s=>s.end?.pop===true,65);expect(pop).toMatchObject({state:'normal',vy:-5,end:{phase:'flight',pop:true,landing:false}});if(shot)await shot('actual-last-native-pop');const land=await endWait(j,h,[R],s=>ground(s,24),110);expect(land.end).toMatchObject({phase:'landed',hook:true,pop:true,landing:true,deployed:false,rested:false});await windFine(j,h,50.5,24);if(shot)await shot('actual-warm-window-before-ladder');}
export async function lowerLadder(j:TrackNative,h:Stroke){await windFine(j,h,54.5,24);await h([],2);await h([U],1);expect((await endRead(j.page)).end).toMatchObject({phase:'deployed',landing:true,deployed:true,rested:false,slats:[26,29,32,35,38,41,44].map(y=>expect.objectContaining({x:55,y,w:3,active:true,mounted:true,oneWay:true}))});await h([],3);}
export async function oldLeave(j:TrackNative,h:Stroke){await windFine(j,h,8.5,45);await windWait(j,h,[L],s=>s.room===ROAD,120);await windFine(j,h,52.5,28);await h([],45);}
export async function launchLeave(j:TrackNative,h:Stroke){await windFine(j,h,31.5,27);for(const f of [30,33,36,39,42,45])await drop(j,h,f);await oldLeave(j,h);}
export async function settledRetry(j:TrackNative,h:Stroke){const s=await endWait(j,h,[],s=>s.ground&&s.vy>=0&&[30,33].includes(s.f)&&Math.abs(s.vx)<.7,100),t=s.roomTime;
 if(s.f===33){await windFine(j,h,38.5,33);await sixHop(j,38.5,30,h);}await windFine(j,h,38.5,30);await h([],2);await endWait(j,h,[J],s=>s.f<=26.95,90);await endWait(j,h,[L,J],s=>s.x<=36.5,90);await endWait(j,h,[],s=>ground(s,27),100);await windFine(j,h,36.5,27);expect((await endRead(j.page)).roomTime-t).toBeLessThan(240);}
export async function unloweredBack(j:TrackNative,h:Stroke){await endWait(j,h,[L],s=>s.x<=44.5,100);await settledRetry(j,h);await launchLeave(j,h);}
export async function ladderBack(j:TrackNative,h:Stroke,detour=false,shot?:(n:string)=>Promise<unknown>){await windFine(j,h,54.5,24);await sixHop(j,56.5,23,h);await windFine(j,h,56.5,23);
 if(detour){for(const f of [20,17,14,11])await sixHop(j,56.5,f,h);await windFine(j,h,45.5,11);if(shot)await shot('actual-upper-window-view');await windFine(j,h,56.5,11);for(const f of [14,17,20,23])await drop(j,h,f);}
 for(const f of [26,29,32,35,38,41,44,45]){await drop(j,h,f);if(shot&&f===35)await shot('actual-supported-deployed-slats');}
 await oldLeave(j,h);}
export async function waitMenu(j:TrackNative,h:Stroke,name:string){for(let i=0;i<40;i++){if((await endRead(j.page)).menu===name)return;await h([],3);await j.page.waitForTimeout(10);}throw Error('Actual menu missing '+JSON.stringify(await endRead(j.page)));}
export async function rest(j:TrackNative,h:Stroke){await windFine(j,h,50.5,24);await h([],3);await h([U],1);expect(await endRead(j.page)).toMatchObject({state:'sit',end:{rested:true,deployed:true},savePoint:{id:END,sitting:true}});await h([],3);await waitMenu(j,h,'ChaykhanaMenu');}
export async function standFromTea(j:TrackNative,h:Stroke){const m=await endRead(j.page);expect(m.menu).toBe('ChaykhanaMenu');await h([],13);const dest=m.teaItems.indexOf('Встать');expect(dest).toBeGreaterThanOrEqual(0);for(let i=0;i<Math.abs(dest-(m.selection??0));i++){await h([dest<(m.selection??0)?U:D],1);await h([],3);}await h([J],1);await h([],8);expect(await endRead(j.page)).toMatchObject({state:'normal',menu:null,savePoint:{sitting:false}});}
export async function travelSelect(j:TrackNative,h:Stroke,to:string){const m=await endRead(j.page);expect(m.menu).toBe('ChaykhanaMenu');const dest=m.teaItems.indexOf('В путь');expect(dest).toBeGreaterThanOrEqual(0);await h([],13);
 for(let i=0;i<Math.abs(dest-(m.selection??0));i++){await h([dest<(m.selection??0)?U:D],1);await h([],3);}await h([J],1);await h([],13);const route=await endRead(j.page);expect(route.menu).toBe('TravelView');expect(route.travel).toContain(to);const index=route.travel.indexOf(to),delta=index-(route.selection??0);
 for(let i=0;i<Math.abs(delta);i++){await h([delta<0?U:D],1);await h([],3);}expect((await endRead(j.page)).selection).toBe(index);return route.travel;}
