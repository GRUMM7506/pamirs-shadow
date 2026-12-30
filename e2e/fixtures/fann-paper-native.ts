import {installPureObservers} from './preview-source-observers';
/** Independent Card 212: ordinary Continue, genuine inputs, read-only actor evidence. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {FannPaperTrial} from '../../src/game/entities/fann-paper-trial';
import {bootRigger} from './rigger-native';
import {oldFlags,continuousTrackKeys,type TrackNative,type Stroke} from './pamir-track-native';
import {sixFine,sixHop} from './pamir-track-six-native';
import {trackTenRead,untilTen,D,J,L,R,U} from './pamir-track-ten-native';
export {D,J,L,R,U};
export const CAVE='k_entry',PAPER='k_paper',LEDGER='h_open_ledger',DISCOVER='design:discover_k_paper',WATCH='hisor_watch_kept',WITNESS='h_ledger_witnessed',BOSS='boss:leopard',ENTRY='all:boss:leopard,hisor_watch_kept,h_ledger_witnessed';
export const F={cave:[73,0,4,1],bottom:[13,33,4,1],east:[59,6,1,5],ledger:[0,6,1,5]} as const;
export const flags={...oldFlags,'boss:serpent':1,'boss:dev':1,'boss:nahang':1,hisor_trace_read:1,[WATCH]:1,[WITNESS]:1};
export const caveVisits=['l_cave','r_sogd_names',CAVE],ledgerVisits=['c_alley','h_gate','h_tower','h_wall',LEDGER];
type W=Window&{__game:Game};
export async function paperBoot(page:Page,room=CAVE,extra:Partial<SaveData>={},star=false){
 if(star)await page.addInitScript(()=>{localStorage.setItem('expedition4:pamir_shadow_ach',JSON.stringify(['allstars']));localStorage.setItem('expedition4:pamir_shadow_skin','star');});
 const j=await bootRigger(page,{room,saveId:room,abilities:[],lightMax:0,bosses:['bronze','dark','leopard'],flags,visited:room===CAVE?caveVisits:room===LEDGER?ledgerVisits:[...caveVisits,PAPER],...extra});await j.boot();return j;
}
export async function paperRead(page:Page){
 const s=await trackTenRead(page);
 await installPureObservers(page);const e=await page.evaluate(async()=>{const p=(window as unknown as W).__game.scene as Play,a=p.ents.find(e=>'detent'in e&&'carryWitness'in e) as FannPaperTrial|undefined;
 const wp='/__pamir_e2e_pure_observers.js',mp='/__pamir_e2e_pure_observers.js';const [w,m]=await Promise.all([import(/* @vite-ignore */wp),import(/* @vite-ignore */mp)]) as [typeof import('../../src/world/world'),typeof import('../../src/ui/worldmap')];const room=w.getRoom('k_paper');
 return {actor:a?{phase:a.phase,detent:a.detent,alignedWitness:a.alignedWitness,carryWitness:a.carryWitness,earned:a.earned,latchProgress:a.latchProgress,beamTarget:a.beamTarget,beam:a.beam(p)}:null,mapKnown:room?m.known(p,room):null,secret:p.def.secret===true,star:p.perk('starjump'),frescoes:[...p.save.frescoes]};});
 return {...s,...e};
}
export const paperKeys=continuousTrackKeys;
export const stay=(j:TrackNative,h:Stroke,f:number,n=160)=>untilTen(j,[],s=>s.ground&&!s.wet&&s.f===f&&s.vy>=0,n,h,1);
export async function drop(j:TrackNative,h:Stroke,f:number){await h([],2);await h([D,J],1);await stay(j,h,f);}
export async function through(j:TrackNative,h:Stroke,dir:string,room:string,f:number){await untilTen(j,[dir],s=>s.room===room,500,h,1);await stay(j,h,f);}
export async function down(j:TrackNative,h:Stroke,room:string,f:number){await h([],3);await h([D,J],1);await untilTen(j,[],s=>s.room===room,120,h,1);await stay(j,h,f);}
export async function up(j:TrackNative,h:Stroke,room:string,f:number){await h([],3);await untilTen(j,[J],s=>s.room===room,120,h,1);await stay(j,h,f);}
export async function caveMouth(j:TrackNative,h:Stroke){await sixFine(j,61.5,11,h);await sixHop(j,64.5,9,h);await untilTen(j,[R],s=>s.x>=73.5,150,h,1);await stay(j,h,11);await sixFine(j,74.5,11,h);for(const f of [8,6,3])await sixHop(j,74.5,f,h);}
export async function caveReturn(j:TrackNative,h:Stroke){for(const f of [6,8,11])await drop(j,h,f);await sixFine(j,72.5,11,h);await h([],2);await untilTen(j,[J],s=>s.f<=8.95,50,h,1);await untilTen(j,[L,J],s=>s.x<=69.5,70,h,1);await stay(j,h,9);await untilTen(j,[L],s=>s.x<=61.5,100,h,1);await stay(j,h,11);await sixFine(j,24.5,11,h);}
export async function fromBottom(j:TrackNative,h:Stroke){await sixFine(j,14.5,32,h);for(const f of [29,26,23,20,17,14,11])await sixHop(j,14.5,f,h);}
export async function bottom(j:TrackNative,h:Stroke){await sixFine(j,14.5,11,h);for(const f of [14,17,20,23,26,29,32])await drop(j,h,f);}
export async function latch(j:TrackNative,h:Stroke){await sixFine(j,14.5,11,h);for(const f of [14,17,20,23,26,29])await drop(j,h,f);await sixFine(j,23.5,29,h);}
export async function fromLatch(j:TrackNative,h:Stroke){await sixFine(j,14.5,29,h);for(const f of [26,23,20,17,14,11])await sixHop(j,14.5,f,h);}
export async function ledgerDuty(j:TrackNative,h:Stroke){await untilTen(j,[R],s=>s.x>=19.5,180,h,1);await stay(j,h,13);await sixFine(j,20.5,13,h);await h([],2);await untilTen(j,[J],s=>s.f<=10.95,50,h,1);await untilTen(j,[R,J],s=>s.x>=22.5,70,h,1);await stay(j,h,11);await sixFine(j,29.5,11,h);}
export async function ledgerMouth(j:TrackNative,h:Stroke){await untilTen(j,[L],s=>s.x<=19.5,160,h,1);await stay(j,h,13);await sixFine(j,17.5,13,h);await h([],2);await untilTen(j,[J],s=>s.f<=10.95,50,h,1);await untilTen(j,[L,J],s=>s.x<=15.5,70,h,1);await stay(j,h,11);await sixFine(j,7.5,11,h);}
export async function fromOldLedger(j:TrackNative,h:Stroke){await stay(j,h,3);for(const f of [6,9,12,15])await drop(j,h,f);await sixFine(j,39.7,15,h);await sixHop(j,39.7,13,h);await sixFine(j,38.5,13,h);await sixHop(j,36.5,11,h);await sixFine(j,29.5,11,h);await ledgerMouth(j,h);}
export async function allReciprocals(j:TrackNative,h:Stroke){await fromLatch(j,h);await through(j,h,R,LEDGER,11);await ledgerDuty(j,h);await ledgerMouth(j,h);await through(j,h,L,PAPER,11);await bottom(j,h);await down(j,h,CAVE,3);await caveReturn(j,h);}
export async function pressUp(_j:TrackNative,h:Stroke){await h([],4);await h([U],1);await h([],4);}
export async function untilPaper(j:TrackNative,h:Stroke,keys:string[],want:(s:Awaited<ReturnType<typeof paperRead>>)=>boolean,n=150){let s=await paperRead(j.page);for(let t=0;t<n&&!want(s);t++){await h(keys,1);s=await paperRead(j.page);}expect(want(s),JSON.stringify(s)).toBe(true);return s;}
