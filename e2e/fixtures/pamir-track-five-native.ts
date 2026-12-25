/** Card 196: genuine prior overhang archive and native ice/pogo body observations. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {T} from '../../src/engine/tilemap';
import type {PamirTrackIceRebound} from '../../src/game/entities/pamir-track-ice-rebound';
import {bootRigger} from './rigger-native';
import {oldBosses,historic,oldHistory,oldFlags,isolateTrackKit,dryTrackWalk,dropTrack,riseTrack,hopToward,continuousTrackKeys,type TrackNative,type Stroke} from './pamir-track-native';
import {TRACK,TRACK2,TRACK3,TRACK4,TRACK5,ROPE,BEACON,BACK,D,R,L,J,U,oldTrackFour,lawfulTrackThree,threeToFarVista,threeVistaHatch,threeToFour,fourToStart} from './pamir-track-four-native';
export {TRACK,TRACK2,TRACK3,TRACK4,TRACK5,ROPE,BEACON,BACK,D,R,L,J,U,T};
export const TRACK6='p_track_06';
type W=Window&{__game:Game};
type Rect=readonly[number,number,number,number];
export async function oldTrackFive(page:Page,extra:Partial<SaveData>={}){
 const j=await bootRigger(page,{room:TRACK5,saveId:TRACK5,abilities:historic,bosses:oldBosses,visited:[...oldHistory,TRACK,TRACK2,TRACK3,TRACK4,TRACK5],flags:oldFlags,...extra});
 await j.boot();return j;
}
export async function lawfulTrackFour(page:Page,fromThree=false,trialKit=false){
 if(fromThree){const j=await lawfulTrackThree(page);await threeToFarVista(j);await threeVistaHatch(j);await threeToFour(j);await fourToStart(j);return j;}
 const j=await oldTrackFour(page);if(trialKit)await isolateBounceKit(page);else await isolateTrackKit(page,true);return j;
}
export async function isolateBounceKit(page:Page){
 return page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play;
 p.save.abilities=p.save.abilities.filter(a=>a==='hook'||a==='pogo');return [...p.save.abilities];});
}
export function trackFiveRead(page:Page,rects:readonly Rect[]=[],render=false){
 return page.evaluate(({rects,render,ROPE})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,h=p.player;
  if(render)g.render(1);
  const a=p.ents.find(e=>'strikeWitness'in e&&'reversalWitness'in e&&'momentum'in e) as PamirTrackIceRebound|undefined;
  const gates=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
   [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active,physical:p.map.solidRect(e.x+1,e.y+1,e.w-2,e.h-2),
     overlaps:h.x<e.x+e.w&&h.x+h.body.w>e.x&&h.y<e.y+e.h&&h.bottom>e.y,
     allowed:'isOpen'in e?(e as unknown as {isOpen(p:Play):boolean}).isOpen(p):null}]:[]);
  return {room:p.def.id,roomTime:p.roomTime,time:p.time,x:h.cx/16,y:h.cy/16,f:h.bottom/16,hp:p.hp,ground:h.onGround,wet:h.inWater,air:h.air,
   deaths:p.save.deaths,clip:p.map.solidRect(h.x,h.y,h.body.w,h.body.h),vx:h.body.vx,vy:h.body.vy,state:h.state,wallDir:h.wallDir,onIce:h.onIce,
   abilities:[...p.save.abilities],flags:{...p.save.flags},coins:p.save.coins,collected:[...p.save.collected],bosses:[...p.save.bosses],
   heartShards:p.save.heartShards,light:p.light,lighting:p.lighting,saveId:p.save.saveId,visits:[...p.save.visited],shape:p.def.footprint?.join('/'),gates,
   actor:a?{phase:a.phase,momentum:a.momentum,strikeWitness:a.strikeWitness,reversalWitness:a.reversalWitness,reverseDistance:a.reverseDistance,strikeX:a.strikeX/16,strikeY:a.strikeY/16,earned:a.earned}:null,
   tiles:rects.map(([x,y,w,h])=>Array.from({length:w*h},(_,i)=>p.map.get(x+i%w,y+Math.floor(i/w)))),
   preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null,
   toast:p.toast?.raw??p.toast?.text??null,modal:!!p.modal,stops:(p.def.ents??[]).filter(e=>e.type==='save').length,
   futureMarkers:p.ents.filter(e=>'to'in e&&e.to===ROPE).length};
 },{rects,render,ROPE});
}
export type TrackFiveState=Awaited<ReturnType<typeof trackFiveRead>>;
export async function untilFive(j:TrackNative,keys:string[],want:(s:TrackFiveState)=>boolean,limit:number,stroke:Stroke=j.drive,step=3){
 let s=await trackFiveRead(j.page);
 if(stroke===j.drive){
  for(const k of keys)await j.page.keyboard.down(k);
  try{for(let t=0;t<limit&&!want(s);t+=step){await j.drive([],step);s=await trackFiveRead(j.page);}}
  finally{for(const k of keys)await j.page.keyboard.up(k);}
 }else for(let t=0;t<limit&&!want(s);t+=step){await stroke(keys,step);s=await trackFiveRead(j.page);}
 expect(want(s),JSON.stringify(s)).toBe(true);return s;
}
export const fiveInventory=(s:TrackFiveState)=>({abilities:s.abilities,coins:s.coins,collected:s.collected,bosses:s.bosses,heartShards:s.heartShards,light:s.light,flags:s.flags});

export async function fourToSide(j:TrackNative){
 await dryTrackWalk(j,TRACK4,32.5,12);
 for(const f of [15,18,21,24,27,30,33,36,39,42,45,48,51,54,57,60,62])await dropTrack(j,TRACK4,f);
 await dryTrackWalk(j,TRACK4,32.5,62);
}
export async function fourToFive(j:TrackNative,stroke:Stroke=j.drive){
 await untilFive(j,[L],s=>s.room===TRACK5,110,stroke,1);await stroke([],25);await j.stand(TRACK5,11);
}
export async function fiveToFour(j:TrackNative,stroke:Stroke=j.drive){
 await dryTrackWalk(j,TRACK5,85.5,11);await untilFive(j,[R],s=>s.room===TRACK4,120,stroke,1);
 await stroke([],25);await j.stand(TRACK4,62);
}
export async function fourSideToStart(j:TrackNative){
 await dryTrackWalk(j,TRACK4,32.5,62);
 for(const f of [60,57,54,51,48,45,42,39,36,33,30,27,24,21,18,15,12])await riseTrack(j,TRACK4,f);
 await dryTrackWalk(j,TRACK4,20.5,12);
}

export const fiveInitial={phase:'idle',momentum:0,strikeWitness:false,reversalWitness:false,reverseDistance:0,earned:false};
export async function fiveToControl(j:TrackNative){
 await dryTrackWalk(j,TRACK5,82.5,11);await dryTrackWalk(j,TRACK5,74.5,11);await dryTrackWalk(j,TRACK5,66.5,13);
 await dryTrackWalk(j,TRACK5,59.5,13);await hopToward(j.page,j,TRACK5,57.5,10);await dryTrackWalk(j,TRACK5,48.5,10);
 await dryTrackWalk(j,TRACK5,44.5,13);await dryTrackWalk(j,TRACK5,30.5,13);await hopToward(j.page,j,TRACK5,28.5,11);
 await dryTrackWalk(j,TRACK5,21.5,11);for(const f of [14,17,20,23,26,29,32,35,38,40])await dropTrack(j,TRACK5,f);
 const h=continuousTrackKeys(j);await untilFive(j,[R],s=>s.x>=31.8,150,h,1);await untilFive(j,[L],s=>s.vx<=0,90,h,1);await h([],4);
 expect(await trackFiveRead(j.page)).toMatchObject({room:TRACK5,f:40,ground:true,onIce:true});
}
export async function fiveFromControl(j:TrackNative){
 await dryTrackWalk(j,TRACK5,21.5,40);for(const f of [38,35,32,29,26,23,20,17,14,11])await riseTrack(j,TRACK5,f);
 await dryTrackWalk(j,TRACK5,28.5,11);await dryTrackWalk(j,TRACK5,32.5,13);await dryTrackWalk(j,TRACK5,45.5,13);
 await hopToward(j.page,j,TRACK5,48.5,10);await dryTrackWalk(j,TRACK5,57.5,10);await dryTrackWalk(j,TRACK5,60.5,13);
 await dryTrackWalk(j,TRACK5,70.5,13);await hopToward(j.page,j,TRACK5,73.5,11);await dryTrackWalk(j,TRACK5,82.5,11);
}
export async function fiveFine(j:TrackNative,x:number,f:number,stroke:Stroke){
 for(let t=0;t<360;t++){
  const s=await trackFiveRead(j.page);
  if(s.f===f&&s.ground&&Math.abs(s.x-x)<=.20&&Math.abs(s.vx)<=.45){await stroke([],2);return trackFiveRead(j.page);}
  const d=x-s.x;
  await stroke(d>.16?[R]:d<-.16?[L]:[],1);
 }
 throw Error('Failed actual fine alignment '+JSON.stringify(await trackFiveRead(j.page)));
}
export async function fiveHop(j:TrackNative,x:number,f:number,stroke:Stroke){
 const a=await trackFiveRead(j.page);
 if(a.f===f)return fiveFine(j,x,f,stroke);
 await stroke([],2);
 for(let t=0;t<110;t++){
  const s=await trackFiveRead(j.page);
  if(t>1&&s.ground&&s.f===f&&s.vy>=0){await stroke([],4);return fiveFine(j,x,f,stroke);}
  const d=x-s.x;await stroke(d>.25?[R,J]:d<-.25?[L,J]:[J],1);
 }
 throw Error('Failed actual hop '+JSON.stringify(await trackFiveRead(j.page)));
}
export async function startBounce(j:TrackNative,stroke:Stroke=j.drive){
 await stroke([],3);await stroke([U],1);await stroke([],2);return trackFiveRead(j.page);
}
export async function bounceRunup(j:TrackNative,hold:number,stroke:Stroke=continuousTrackKeys(j),witness?:(name:string)=>Promise<unknown>){
 await untilFive(j,[R],s=>s.x>=43.5,130,stroke,1);
 const base=await trackFiveRead(j.page);expect(base).toMatchObject({f:40,ground:true,onIce:true,actor:{phase:'armed'}});
 expect(base.vx).toBeGreaterThanOrEqual(1.6);
 if(witness)await witness('real-runup');
 await stroke([R,J],1);const leap=await trackFiveRead(j.page);expect(leap.actor).toMatchObject({phase:'flight'});
 expect(leap.actor!.momentum).toBeGreaterThanOrEqual(1.6);
 await stroke([R,J],hold);return leap;
}
export async function bounceStrike(j:TrackNative,stroke:Stroke,early=false){
 if(!early)await untilFive(j,[R],s=>s.x>=47.25,70,stroke,1);
 const before=await trackFiveRead(j.page);await stroke([R,D,'KeyX'],1);const hit=await trackFiveRead(j.page);
 return {before,hit};
}
export async function bounceRecover(j:TrackNative,stroke:Stroke=continuousTrackKeys(j)){
 const begin=await trackFiveRead(j.page);
 if(begin.f===43){
  await fiveFine(j,51.5,43,stroke);await stroke([],2);
  await untilFive(j,[J],s=>s.f<=39.95,45,stroke,1);await untilFive(j,[L,J],s=>s.x<=49.5,60,stroke,1);
  await stroke([],1);await untilFive(j,[],s=>s.ground&&s.f===40,100,stroke,1);
  await untilFive(j,[L],s=>s.x<=46.5,90,stroke,1);await stroke([],1);await untilFive(j,[],s=>s.ground&&s.f===42,100,stroke,1);
 }
 if((await trackFiveRead(j.page)).f===47){await fiveFine(j,45.5,47,stroke);await fiveHop(j,45.5,44,stroke);}
 if((await trackFiveRead(j.page)).f===44)await fiveHop(j,45.5,42,stroke);
 if((await trackFiveRead(j.page)).f===42){
  await fiveFine(j,44.5,42,stroke);await stroke([],2);
  await untilFive(j,[J],s=>s.f<=39.95,45,stroke,1);await untilFive(j,[L,J],s=>s.x<=42.5,60,stroke,1);
  await stroke([],1);await untilFive(j,[],s=>s.ground&&s.f===40,100,stroke,1);
 }
 await untilFive(j,[L],s=>s.x<=37.2,130,stroke,1);await untilFive(j,[R],s=>s.vx>=0,90,stroke,1);await stroke([],4);
 const end=await trackFiveRead(j.page);expect(end).toMatchObject({room:TRACK5,f:40,ground:true,onIce:true,hp:5,deaths:0});
 expect(Math.abs(end.x-34.5)).toBeLessThan(1);expect(Math.abs(end.vx)).toBeLessThanOrEqual(.72);
 console.log('Actual catch recovery ticks',begin.f,end.roomTime-begin.roomTime);expect(end.roomTime-begin.roomTime).toBeLessThan(270);
}
