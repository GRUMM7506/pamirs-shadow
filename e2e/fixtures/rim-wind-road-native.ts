/** Card225: legal old Track07 shelf, native timed Hook pulls and dry reciprocal. */
import {expect,type Page,type BrowserContext} from '@playwright/test';
import {BIT} from '../../src/engine/input';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {RIM_WIND_ROAD_ROOM as ROAD,RIM_WIND_ROAD_GATE as GATE,RIM_WIND_ROAD_RECEIPT as RECEIPT,rimWindRoadPhase} from '../../src/world/wind-rim-road-route';
import {historic,oldBosses,oldFlags,oldHistory,continuousTrackKeys,type TrackNative,type Stroke} from './pamir-track-native';
import {TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,oldTrackSeven,D,L,R,J,U,C} from './pamir-track-seven-native';
import {trackTenRead} from './pamir-track-ten-native';
import {sixHop} from './pamir-track-six-native';
import {drop} from './rim-kiln-native';
import {FannTouch,type FannWindow} from '../fann-input';
export {ROAD,GATE,RECEIPT,TRACK7,D,L,R,J,U,C,T,continuousTrackKeys};
export const END='rim_wind_end',CACHE='rim_wind_cache';
export const history=[...oldHistory,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7];
export const faces={prior:[89,6,1,5],west:[0,6,1,5],end:[59,23,1,5],cache:[43,0,4,1]} as const;
type W=Window&{__game:Game};
export async function windRoadBoot(page:Page,room=TRACK7,extra:Partial<SaveData>={}){
 return oldTrackSeven(page,{room,saveId:room,visited:[...history,...(room===ROAD?[ROAD]:[])],abilities:[...historic],bosses:[...oldBosses],flags:{...oldFlags},...extra});
}
export async function windRoadRead(page:Page,render=false){
 const base=await trackTenRead(page,[],render);
 const x=await page.evaluate(({END,CACHE})=>{
  const p=(window as unknown as W).__game.scene as Play,a=p.windRoadTrial;
  return {wind:p.wind(),trial:a?{phase:a.phase,lower:a.lowerWitness,pop1:a.lowerReleased,middle:a.middleWitness,upper:a.upperWitness,pop2:a.upperReleased,earned:a.earned}:null,
   future:p.def.id==='rim_wind_road'?{end:[23,24,25,26,27].map(y=>p.map.raw(59,y)),cache:[43,44,45,46].map(x=>p.map.raw(x,0))}:null,
   futureMarkers:p.ents.filter(e=>'to'in e&&(e.to===END||e.to===CACHE)).length,frescoes:[...p.save.frescoes]};
 },{END,CACHE});
 return {...base,...x};
}
export type WindState=Awaited<ReturnType<typeof windRoadRead>>;
export async function windWait(j:TrackNative,h:Stroke,keys:string[]|((s:WindState)=>string[]),want:(s:WindState)=>boolean,max=180){
 let s=await windRoadRead(j.page);for(let i=0;i<max&&!want(s);i++){await h(typeof keys==='function'?keys(s):keys,1);s=await windRoadRead(j.page);}expect(want(s),JSON.stringify(s)).toBe(true);return s;
}
const ground=(s:WindState,f:number)=>s.ground&&s.f===f&&s.vy>=0;
export async function windFine(j:TrackNative,h:Stroke,x:number,f:number){
 await windWait(j,h,s=>Math.abs(s.x-x)<.125?[]:[s.x<x?R:L],s=>Math.abs(s.x-x)<.125&&ground(s,f)&&Math.abs(s.vx)<.3,500);await h([],3);
}
export async function windPhase(j:TrackNative,h:Stroke,phase:0|1|2){
 const t=(await windRoadRead(j.page)).time;let n=0;while(n<330&&rimWindRoadPhase(t+n+1)!==phase)n++;
 expect(n).toBeLessThan(330);if(n)await h([],n);
 const ready=await windRoadRead(j.page);expect(rimWindRoadPhase(ready.time+1)).toBe(phase);return ready;
}
export async function windEnter(j:TrackNative,h:Stroke){
 expect(await windRoadRead(j.page)).toMatchObject({room:TRACK7,ground:true,f:11});
 await windWait(j,h,[R],s=>s.room===ROAD,150);await windWait(j,h,[],s=>ground(s,11),100);await windFine(j,h,6.5,11);
}
export async function windControl(j:TrackNative,h:Stroke){
 await windFine(j,h,12.5,11);for(const f of [14,17,20,22,24])await drop(j,h,f);await windFine(j,h,16.5,24);
}
export async function windArm(j:TrackNative,h:Stroke){
 await windFine(j,h,16.5,24);await h([U],1);expect((await windRoadRead(j.page)).trial).toMatchObject({phase:'ready',lower:false,earned:false});await h([],2);
}
export async function windLower(j:TrackNative,h:Stroke,shot?:(n:string)=>Promise<unknown>){
 await windArm(j,h);await windPhase(j,h,1);await h([R,C],1);
 const pull=await windRoadRead(j.page);expect(pull).toMatchObject({state:'hook',target:[21.5,19.5],trial:{phase:'lower',lower:true,pop1:false,earned:false}});
 expect(pull.anchors.filter(a=>a[2])).toEqual([[21.5,19.5,true]]);expect(rimWindRoadPhase(pull.time)).toBe(1);expect(pull.hookT).toBeLessThan(50);if(shot)await shot('lower-real-lull-hook');
 const pop=await windWait(j,h,[R],s=>s.trial?.pop1===true,65);
 expect(pop).toMatchObject({state:'normal',vy:-5,trial:{phase:'lower-flight',lower:true,pop1:true,middle:false}});if(shot)await shot('lower-real-native-pop');
 const land=await windWait(j,h,[R],s=>ground(s,21),100);expect(land.trial).toMatchObject({phase:'middle',middle:true,upper:false});
 await windFine(j,h,28.5,21);expect(await windRoadRead(j.page)).toMatchObject({ground:true,f:21,wind:0,trial:{phase:'middle',middle:true,upper:false,earned:false}});if(shot)await shot('actual-fixed-middle-lee');
}
export async function windUpper(j:TrackNative,h:Stroke,shot?:(n:string)=>Promise<unknown>){
 await windFine(j,h,28.5,21);await windPhase(j,h,2);await h([R,C],1);
 const pull=await windRoadRead(j.page);expect(pull).toMatchObject({state:'hook',target:[32.5,16.5],trial:{phase:'upper',middle:true,upper:true,pop2:false,earned:false}});
 expect(pull.anchors.filter(a=>a[2])).toEqual([[32.5,16.5,true]]);expect(rimWindRoadPhase(pull.time)).toBe(2);expect(pull.hookT).toBeLessThan(50);if(shot)await shot('upper-real-falling-gust-hook');
 const pop=await windWait(j,h,[R],s=>s.trial?.pop2===true,65);expect(pop).toMatchObject({state:'normal',vy:-5,trial:{phase:'upper-flight',pop2:true,earned:false}});if(shot)await shot('upper-real-native-pop');
 const land=await windWait(j,h,[R],s=>ground(s,18),100);expect(land.trial).toMatchObject({phase:'landed',middle:true,pop1:true,pop2:true,earned:false});
 await windFine(j,h,39.5,18);if(shot)await shot('actual-far-hard-ledge-before-read');
}
async function settledCatch(j:TrackNative,h:Stroke,x:number,rows:readonly number[]){
 let s=await windRoadRead(j.page);for(let i=0;i<100;i++){
  if(rows.some(f=>ground(s,f))&&Math.abs(s.x-x)<.125&&Math.abs(s.vx)<.3){await h([],3);s=await windRoadRead(j.page);if(rows.some(f=>ground(s,f)))return s.f;}
  await h(Math.abs(s.x-x)<.125?[]:[s.x<x?R:L],1);s=await windRoadRead(j.page);
 }throw Error('settled catch '+JSON.stringify(s));
}
export async function lowerMiss(j:TrackNative,h:Stroke,shot?:(n:string)=>Promise<unknown>){
 await windArm(j,h);await windPhase(j,h,2);await h([R,C],1);
 const bad=await windRoadRead(j.page);expect(bad.state).not.toBe('hook');expect(bad.trial).toMatchObject({lower:false,earned:false});expect(bad.anchors.filter(a=>a[2])).toEqual([[32.5,16.5,true]]);
 await windWait(j,h,[R],s=>s.x>=19.3,90);const caught=await windWait(j,h,[],s=>ground(s,27)||ground(s,29),100);expect(caught.trial).toMatchObject({phase:'miss',middle:false,earned:false});if(shot)await shot('lower-wrong-phase-safe-shelf');
 const t=caught.roomTime,actual=await settledCatch(j,h,19.5,[27,29]);if(actual===29)await sixHop(j,19.5,27,h);
 await windFine(j,h,19.5,27);await h([],2);await windWait(j,h,[J],s=>s.f<=23.95,90);await windWait(j,h,[L,J],s=>s.x<=16.5,95);await windWait(j,h,[],s=>ground(s,24),100);await windFine(j,h,16.5,24);const end=await windRoadRead(j.page);expect(end.roomTime-t).toBeLessThan(240);expect(end.hp).toBe(5);
}
export async function upperMiss(j:TrackNative,h:Stroke,shot?:(n:string)=>Promise<unknown>){
 await windFine(j,h,28.5,21);await windPhase(j,h,1);await h([R,C],1);const bad=await windRoadRead(j.page);
 expect(bad.state).not.toBe('hook');expect(bad.trial).toMatchObject({middle:true,upper:false,earned:false});expect(bad.anchors.filter(a=>a[2])).toEqual([[21.5,19.5,true]]);
 await windWait(j,h,[R],s=>s.x>=31.3,90);const caught=await windWait(j,h,[],s=>[22,24,27,29].some(f=>ground(s,f)),100);expect(caught.trial).toMatchObject({phase:'retry-upper',middle:true,upper:false,earned:false});if(shot)await shot('upper-wrong-phase-safe-shelf');
 const t=caught.roomTime,actual=await settledCatch(j,h,30.5,[22,24,27,29]);for(const f of [27,24,22])if(actual>f){await sixHop(j,30.5,f,h);await windFine(j,h,30.5,f);}
 await windFine(j,h,30.5,22);await sixHop(j,28.5,21,h);await windFine(j,h,28.5,21);const end=await windRoadRead(j.page);expect(end.trial).toMatchObject({phase:'middle',middle:true,upper:false});expect(end.roomTime-t).toBeLessThan(240);expect(end.hp).toBe(5);
}
export async function windLeaveLaunch(j:TrackNative,h:Stroke){
 await windFine(j,h,12.5,24);for(const f of [22,20,17,14,11])await sixHop(j,12.5,f,h);await windFine(j,h,4.5,11);
 await windWait(j,h,[L],s=>s.room===TRACK7,120);await windFine(j,h,82.5,11);await h([],40);
}
export async function windFarBack(j:TrackNative,h:Stroke,detour=false,shot?:(n:string)=>Promise<unknown>){
 await windFine(j,h,42.5,18);await sixHop(j,45.5,17,h);
 if(detour){for(const f of [14,11])await sixHop(j,45.5,f,h);await windFine(j,h,51.5,11);if(shot)await shot('upper-view-real-dead-end');await windFine(j,h,45.5,11);for(const f of [14,17])await drop(j,h,f);}
 for(const f of [20,23,26,28])await drop(j,h,f);
 if(detour){await windFine(j,h,52.5,28);await h([],45);const paid=(await windRoadRead(j.page)).flags[RECEIPT]===1;expect((await windRoadRead(j.page)).gates).toContainEqual(expect.objectContaining({flag:RECEIPT,x:59,y:23,w:1,h:5,closed:!paid,physical:!paid,allowed:paid}));if(paid)await windFine(j,h,57.5,28);else await h([R],80);await h([],4);expect(await windRoadRead(j.page)).toMatchObject({room:ROAD,ground:true,f:28});if(shot)await shot(paid?'linked-east-actual-warm':'linked-east-actual-cold');await windFine(j,h,45.5,28);}
 await windWait(j,h,[L],s=>s.x<=42.5,100);await windWait(j,h,[],s=>ground(s,29),100);await windFine(j,h,19.5,29);await sixHop(j,19.5,27,h);
 await h([],2);await windWait(j,h,[J],s=>s.f<=23.95,90);await windWait(j,h,[L,J],s=>s.x<=16.5,95);await windWait(j,h,[],s=>ground(s,24),100);await windFine(j,h,16.5,24);
 await windLeaveLaunch(j,h);
}
export async function windTouch(j:TrackNative,c:BrowserContext):Promise<Stroke>{
 const touch=new FannTouch(j.page,await c.newCDPSession(j.page));let held=0;
 return async(keys,n)=>{const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
  const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0)|(keys.includes(C)?BIT.dash:0);
  if(bits!==held){if(held)await touch.releaseAtNextFrame();await j.page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(keys.includes(C))await touch.button('dash');if(bits)await touch.mask(bits);held=bits;}await j.drive([],n);
 };
}
