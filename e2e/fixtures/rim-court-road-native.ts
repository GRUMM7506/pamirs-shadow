/** Card228: an existing post-Throne Watch save, two opposite actual native pulls and free return. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import {HISOR_GUARDIANS,type SaveData} from '../../src/game/save';
import {HISOR_WATCH_CHANGE_ROOM as WATCH,HISOR_WATCH_CHANGE_KEPT} from '../../src/world/expedition-hisor-watch-change';
import {HISOR_SEAL_TRIAL_READ} from '../../src/world/expedition-hisor-seal-test';
import {HISOR_LEDGER} from '../../src/world/hisor-ledger';
import {HISOR_HALL_OPEN} from '../../src/world/expedition-hisor-hall';
import {HISOR_THRONE_READY as READY,HISOR_THRONE_HATCH as HATCH} from '../../src/game/hisor-throne-ending';
import {RIM_COURT_ROAD_ROOM as ROAD,RIM_COURT_ROAD_GATE as GATE,RIM_COURT_ROAD_RECEIPT as RECEIPT} from '../../src/world/court-rim-road-route';
import {bootRigger} from './rigger-native';
import {windFine,windTouch,continuousTrackKeys,D,L,R,J,U,C,T} from './rim-wind-road-native';
import {trackTenRead} from './pamir-track-ten-native';
import {sixHop} from './pamir-track-six-native';
import {drop} from './rim-kiln-native';
import type {TrackNative,Stroke} from './pamir-track-native';
export {WATCH,ROAD,GATE,RECEIPT,READY,HATCH,T,D,L,R,J,U,C,windFine,windTouch,continuousTrackKeys,sixHop,drop};
export const oldCourtFlags={[HISOR_SEAL_TRIAL_READ]:1,[HISOR_WATCH_CHANGE_KEPT]:1,[HISOR_LEDGER.done]:1,[HISOR_HALL_OPEN]:1,[READY]:1,[HATCH]:1};
export const oldCourtVisits=['c_alley','h_gate','h_seal_test',WATCH,'h_wall','h_tower','h_open_ledger','h_hall','h_dungeon','h_throne'];
type W=Window&{__game:Game};
export async function courtBoot(page:Page,room=WATCH,extra:Partial<SaveData>={}){
 const j=await bootRigger(page,{room,saveId:'h_gate',visited:[...oldCourtVisits,...(room===ROAD?[ROAD]:[])],difficulty:'normal',abilities:['hook'],bosses:[...HISOR_GUARDIANS,'shadow'],coins:81,collected:['older-item'],flags:{...oldCourtFlags},ending:null,...extra});await j.boot();return j;
}
export async function courtRead(page:Page,render=false){
 const base=await trackTenRead(page,[],render),extra=await page.evaluate(()=>{
  const p=(window as unknown as W).__game.scene as Play,a=p.courtRoadTrial;
  return {court:a?{phase:a.phase,first:a.firstWitness,pop1:a.firstReleased,middle:a.middleWitness,stopped:a.middleStopped,second:a.secondWitness,pop2:a.secondReleased,earned:a.earned}:null,
   ending:p.save.ending,endingT:p.endingT,
   future:p.def.id==='rim_court_road'?{roof:[43,44,45,46].map(x=>p.map.raw(x,0)),west:[6,7,8,9,10].map(y=>p.map.raw(0,y))}:null,
   markers:p.ents.filter(e=>'to'in e&&(e.to==='rim_court_end'||e.to==='rim_court_cache')).length,frescoes:[...p.save.frescoes]};
 });return {...base,...extra};
}
export type CState=Awaited<ReturnType<typeof courtRead>>;
export async function courtWait(j:TrackNative,h:Stroke,keys:string[]|((s:CState)=>string[]),ok:(s:CState)=>boolean,max=180){let s=await courtRead(j.page);for(let i=0;i<max&&!ok(s);i++){await h(typeof keys==='function'?keys(s):keys,1);s=await courtRead(j.page);}expect(ok(s),JSON.stringify(s)).toBe(true);return s;}
const ground=(s:CState,f:number)=>s.ground&&s.f===f&&s.vy>=0;
async function oldWalk(j:TrackNative,h:Stroke,x:number){for(let i=0;i<86;i++){const s=await courtRead(j.page),d=x-s.x;if(Math.abs(d)<=.2)return;await h([d>0?R:L],Math.max(1,Math.min(55,Math.floor((Math.abs(d)-.2)*7))));await h([],8);}throw Error('old Watch walk '+x+' '+JSON.stringify(await courtRead(j.page)));}
export async function oldApron(j:TrackNative,h:Stroke,shot?:(n:string)=>Promise<unknown>){
 let s=await courtRead(j.page);expect(s).toMatchObject({room:WATCH,ground:true,f:11});expect(s.x).toBeGreaterThan(145);
 await oldWalk(j,h,116.8);await h([L,J],29);await h([],25);s=await courtRead(j.page);expect(s).toMatchObject({room:WATCH,ground:true,f:11});
 await oldWalk(j,h,109.7);await h([L,J],29);await h([],25);expect(await courtRead(j.page)).toMatchObject({room:WATCH,ground:true,f:11});
 await oldWalk(j,h,48.6);expect(await courtRead(j.page)).toMatchObject({room:WATCH,ground:true,f:16});await h([L,J],26);await h([],25);expect(await courtRead(j.page)).toMatchObject({room:WATCH,ground:true,f:13});await oldWalk(j,h,20.5);await windFine(j,h,18.5,13);if(shot)await shot('actual-old-watch-apron');
}
export async function courtRoof(j:TrackNative,h:Stroke){await sixHop(j,14.5,11,h);for(const f of [9,6,3])await sixHop(j,14.5,f,h);}
export async function courtEnterRoof(j:TrackNative,h:Stroke){await h([],2);await courtWait(j,h,[J],s=>s.room===ROAD,100);await courtWait(j,h,[],s=>[28,31,33].some(f=>ground(s,f)),100);if((await courtRead(j.page)).f===28)await drop(j,h,31);if((await courtRead(j.page)).f===31){await courtWait(j,h,[R],s=>s.x>=17.5,100);await courtWait(j,h,[],s=>ground(s,33),100);}await windFine(j,h,18.5,33);}
export async function courtControl(j:TrackNative,h:Stroke){await sixHop(j,14.5,31,h);await sixHop(j,14.5,28,h);await windFine(j,h,18.5,28);}
export async function courtArm(j:TrackNative,h:Stroke){await windFine(j,h,18.5,28);await h([U],1);expect((await courtRead(j.page)).court).toMatchObject({phase:'ready',first:false,pop1:false,second:false,earned:false});}
export async function courtFirst(j:TrackNative,h:Stroke,shot?:(n:string)=>Promise<unknown>){
 await courtArm(j,h);await h([R,C],1);const pull=await courtRead(j.page);expect(pull).toMatchObject({state:'hook',target:[23.5,23.5],court:{phase:'first',first:true,pop1:false}});expect(pull.hookT).toBeLessThan(50);if(shot)await shot('actual-right-first-native-hook');
 const pop=await courtWait(j,h,[R],s=>s.court?.pop1===true,65);expect(pop).toMatchObject({state:'normal',vy:-5,court:{phase:'first-flight',pop1:true,middle:false}});if(shot)await shot('actual-first-native-pop');await courtWait(j,h,[R],s=>s.x>=28.5,100);await courtWait(j,h,[],s=>ground(s,24),100);expect((await courtRead(j.page)).court).toMatchObject({phase:'middle',middle:true,second:false});await windFine(j,h,31.5,24);expect(await courtRead(j.page)).toMatchObject({ground:true,f:24,court:{phase:'middle',middle:true,stopped:true,second:false}});if(shot)await shot('actual-hard-middle-stable-reversal');
}
export async function courtSecond(j:TrackNative,h:Stroke,shot?:(n:string)=>Promise<unknown>){
 await windFine(j,h,31.5,24);expect((await courtRead(j.page)).court).toMatchObject({middle:true,stopped:true,second:false});await h([L,J],5);await h([L,C],1);
 const pull=await courtRead(j.page);expect(pull).toMatchObject({state:'hook',target:[27.5,17.5],court:{phase:'second',middle:true,stopped:true,second:true,pop2:false}});expect(pull.hookT).toBeLessThan(50);if(shot)await shot('actual-left-second-native-hook');
 const pop=await courtWait(j,h,[L],s=>s.court?.pop2===true,65);expect(pop).toMatchObject({state:'normal',vy:-5,court:{phase:'second-flight',pop2:true}});if(shot)await shot('actual-second-native-pop');
 await courtWait(j,h,[L],s=>s.x<=22.5,100);await courtWait(j,h,[],s=>ground(s,18),100);await windFine(j,h,21.5,18);expect(await courtRead(j.page)).toMatchObject({ground:true,f:18,court:{phase:'landed',middle:true,stopped:true,pop1:true,pop2:true,earned:false}});if(shot)await shot('actual-high-hard-landing');
}
export async function courtLeaveLower(j:TrackNative,h:Stroke){
 await windFine(j,h,18.5,33);await sixHop(j,14.5,31,h);await h([],2);await courtWait(j,h,[D,J],s=>s.room===WATCH,100);await courtWait(j,h,[],s=>ground(s,3),100);await courtWait(j,h,[],s=>s.gates.some(g=>g.flag===GATE&&g.closed===!(s.abilities.includes('hook')&&s.flags[HATCH]===1)),100);
 for(const f of [6,9,11])await drop(j,h,f);await courtWait(j,h,[R],s=>s.x>=18.5,100);await courtWait(j,h,[],s=>ground(s,13),100);await windFine(j,h,18.5,13);
}
export async function courtToCatch(j:TrackNative,h:Stroke){await courtWait(j,h,[R],s=>s.x>=25.5,100);await courtWait(j,h,[],s=>ground(s,24)||ground(s,33),100);if((await courtRead(j.page)).f===24){await courtWait(j,h,[L],s=>s.x<=26.5,100);await courtWait(j,h,[],s=>ground(s,33),100);}}
export async function courtLeave(j:TrackNative,h:Stroke){await courtToCatch(j,h);await courtLeaveLower(j,h);}
export async function firstRetry(j:TrackNative,h:Stroke){const start=await courtRead(j.page);expect(start).toMatchObject({ground:true,f:24,court:{phase:'miss',middle:false}});await windFine(j,h,22.5,29);await sixHop(j,19.5,28,h);await windFine(j,h,18.5,28);const end=await courtRead(j.page);expect(end).toMatchObject({ground:true,f:28,hp:5});expect(end.roomTime-start.roomTime).toBeLessThan(240);}
export async function secondRetry(j:TrackNative,h:Stroke){await courtToCatch(j,h);await windFine(j,h,36.5,33);for(const f of [30,27,24])await sixHop(j,36.5,f,h);await windFine(j,h,31.5,24);}
