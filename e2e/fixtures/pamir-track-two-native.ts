/** Card 193: genuine old sled traversal and opposite-wind trial. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {T} from '../../src/engine/tilemap';
import type {PamirTrackGust} from '../../src/game/entities/pamir-track-gust';
import {TRACK_GUST_MAX,trackGustValue,trackGustDeclining,type GustIndex} from '../../src/story/expedition-pamir-track-two';
import {bootRigger} from './rigger-native';
import {BACK,TRACK,TRACK2,ROPE,BEACON,oldBosses,historic,oldHistory,oldFlags,oldRear,oldTrack,
 D,R,L,J,U,trackRead,untilTrack,isolateTrackKit,rearTrackApproach,rearToTrack,
 dryTrackWalk,hopToward,dropTrack,riseTrack,trackToLaunch,startSled,boardSled,sledWindow,sledLandMarker,readTrackMarker,continuousTrackKeys,trackNetRecover,
 type TrackNative,type Stroke} from './pamir-track-native';
export const TRACK3='p_track_03';
export {BACK,TRACK,TRACK2,ROPE,BEACON,D,R,L,J,U,T};
type W=Window&{__game:Game};
type Rect=readonly[number,number,number,number];
export async function oldTrackTwo(page:Page,extra:Partial<SaveData>={}){
 const j=await bootRigger(page,{room:TRACK2,saveId:TRACK2,abilities:historic,bosses:oldBosses,visited:[...oldHistory,TRACK,TRACK2],flags:oldFlags,...extra});
 await j.boot();return j;
}
export async function trackOneEarnedDeck(page:Page,fromRear=false){
 const j=fromRear?await oldRear(page):await oldTrack(page);
 await isolateTrackKit(page,true);
 if(fromRear){await rearTrackApproach(j);await rearToTrack(j);}
 await trackToLaunch(j);await startSled(j);await boardSled(j);
 const hold=continuousTrackKeys(j);
 await sledWindow(j,hold);await sledLandMarker(j,hold);await hold([],3);
 await readTrackMarker(j,j.drive);
 return j;
}
export function trackTwoRead(page:Page,rects:readonly Rect[]=[],render=false){
 return page.evaluate(({rects,render,ROPE})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,h=p.player;
  if(render)g.render(1);
  const a=p.ents.find(e=>'turnWitness'in e&&'foldProgress'in e) as PamirTrackGust|undefined;
  const gates=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
   [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active,physical:p.map.solidRect(e.x+1,e.y+1,e.w-2,e.h-2),
     overlaps:h.x<e.x+e.w&&h.x+h.body.w>e.x&&h.y<e.y+e.h&&h.bottom>e.y,
     allowed:'isOpen'in e?(e as unknown as {isOpen(p:Play):boolean}).isOpen(p):null}]:[]);
  return {room:p.def.id,roomTime:p.roomTime,time:p.time,x:h.cx/16,y:h.cy/16,f:h.bottom/16,hp:p.hp,ground:h.onGround,wet:h.inWater,air:h.air,
   deaths:p.save.deaths,clip:p.map.solidRect(h.x,h.y,h.body.w,h.body.h),vx:h.body.vx,vy:h.body.vy,state:h.state,
   abilities:[...p.save.abilities],flags:{...p.save.flags},coins:p.save.coins,collected:[...p.save.collected],bosses:[...p.save.bosses],
   heartShards:p.save.heartShards,light:p.light,lighting:p.lighting,saveId:p.save.saveId,visits:[...p.save.visited],shape:p.def.footprint?.join('/'),gates,
   actor:a?{phase:a.phase,crossings:a.crossings,turnWitness:a.turnWitness,flight:a.flight,waningWitnesses:a.waningWitnesses,foldProgress:a.foldProgress,folded:a.folded,winds:[a.wind(0,p),a.wind(1,p)],waning:[a.waning(0,p),a.waning(1,p)]}:null,
   tiles:rects.map(([x,y,w,h])=>Array.from({length:w*h},(_,i)=>p.map.get(x+i%w,y+Math.floor(i/w)))),
   preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null,
   toast:p.toast?.raw??p.toast?.text??null,modal:!!p.modal,stops:(p.def.ents??[]).filter(e=>e.type==='save').length,
   futureMarkers:p.ents.filter(e=>'to'in e&&e.to===ROPE).length};
 },{rects,render,ROPE});
}
export type TrackTwoState=Awaited<ReturnType<typeof trackTwoRead>>;
export async function untilTwo(j:TrackNative,keys:string[],want:(s:TrackTwoState)=>boolean,limit:number,stroke:Stroke=j.drive,step=3){
 let s=await trackTwoRead(j.page);
 if(stroke===j.drive){
  for(const k of keys)await j.page.keyboard.down(k);
  try{for(let t=0;t<limit&&!want(s);t+=step){await j.drive([],step);s=await trackTwoRead(j.page);}}
  finally{for(const k of keys)await j.page.keyboard.up(k);}
 }else for(let t=0;t<limit&&!want(s);t+=step){await stroke(keys,step);s=await trackTwoRead(j.page);}
 expect(want(s),JSON.stringify(s)).toBe(true);return s;
}
export async function oneToCollar(j:TrackNative){
 expect(await trackRead(j.page)).toMatchObject({room:TRACK,f:40,actor:{deckOpen:true}});
 await dryTrackWalk(j,TRACK,57.5,43);await dryTrackWalk(j,TRACK,58.5,45);
}
export async function trackOneToTwo(j:TrackNative,stroke:Stroke=j.drive){
 await oneToCollar(j);
 await untilTwo(j,[R],s=>s.room===TRACK2,150,stroke);await stroke([],25);
}
export const twoInventory=(s:TrackTwoState)=>({abilities:s.abilities,coins:s.coins,collected:s.collected,bosses:s.bosses,heartShards:s.heartShards,light:s.light,flags:s.flags});

export const twoInitial={phase:'idle',crossings:0,turnWitness:false,folded:false,foldProgress:0,flight:null,waningWitnesses:[]};
export async function twoToOne(j:TrackNative,stroke:Stroke=j.drive){
 await dryTrackWalk(j,TRACK2,5.5,28);await untilTwo(j,[L],s=>s.room===TRACK,150,stroke);await stroke([],25);await j.stand(TRACK,45);
}
export async function oneCollarToNet(j:TrackNative){
 await dryTrackWalk(j,TRACK,58.5,45);await hopToward(j.page,j,TRACK,57.5,43);
 const hold=continuousTrackKeys(j);await hold([],2);await untilTrack(j,[J],s=>s.f<=39.95,45,hold,1);
 await untilTrack(j,[L,J],s=>s.x<=55.5,50,hold,1);await hold([],2);await untilTrack(j,[],s=>s.ground&&s.f===40,100,hold);
 await untilTrack(j,[L],s=>s.x<=48.5,100,hold,1);await hold([],1);await untilTrack(j,[],s=>s.ground&&s.f===48,100,hold);
 return trackRead(j.page);
}
export async function oneNetToLever(j:TrackNative){
 // Reuse the actual former sled retry including the hard winch support
 // at x17. The real Rope hatch made x13..16 one-way at this floor;
 // grounded f43 alone no longer proves that the lever can be operated.
 // The shared route observes all old landings, no damage, <=300 ticks,
 // hard support and an idle sled; the following Up is unchanged.
 await trackNetRecover(j);
 return j.stand(TRACK,43);
}
export async function twoLowerToUpper(j:TrackNative){
 await dryTrackWalk(j,TRACK2,38.5,28);await hopToward(j.page,j,TRACK2,41.5,25);await dryTrackWalk(j,TRACK2,52.5,25);
 await dryTrackWalk(j,TRACK2,55.5,28);await dryTrackWalk(j,TRACK2,66.5,28);await hopToward(j.page,j,TRACK2,69.5,25);
 await dryTrackWalk(j,TRACK2,77.5,25);await dryTrackWalk(j,TRACK2,80.5,28);await dryTrackWalk(j,TRACK2,85.5,28);
 for(const f of [25,22,19,16,13,10])await riseTrack(j,TRACK2,f);
}
export async function twoUpperToLower(j:TrackNative){
 await dryTrackWalk(j,TRACK2,85.5,10);for(const f of [13,16,19,22,25,28])await dropTrack(j,TRACK2,f);
 await dryTrackWalk(j,TRACK2,80.5,28);await hopToward(j.page,j,TRACK2,77.5,25);await dryTrackWalk(j,TRACK2,69.5,25);
 await dryTrackWalk(j,TRACK2,66.5,28);await dryTrackWalk(j,TRACK2,54.5,28);await hopToward(j.page,j,TRACK2,52.5,25);
 await dryTrackWalk(j,TRACK2,41.5,25);await dryTrackWalk(j,TRACK2,38.5,28);
}
export async function waitGust(j:TrackNative,i:GustIndex,weak:boolean,stroke:Stroke=j.drive){
 return untilTwo(j,[],s=>{
  const t=s.time+25,amp=Math.abs(trackGustValue(i,t))/TRACK_GUST_MAX;
  return weak?trackGustDeclining(i,t)&&amp>=.55&&amp<=.63:amp>=.98;
 },700,stroke,1);
}
export async function gustGap(j:TrackNative,gap:0|1,dir:1|-1,stroke:Stroke=continuousTrackKeys(j)){
 const d=dir===1?R:L,target=gap===0?(dir===1?23.5:27.5):(dir===1?94.5:98.5);
 await untilTwo(j,[d],s=>dir===1?s.x>=target:s.x<=target,110,stroke,1);
 const start=await trackTwoRead(j.page);
 await stroke([d,J],1);const leap=await trackTwoRead(j.page);
 expect(leap.vy).toBeLessThan(0);
 await stroke([d,J],32);await stroke([],1);
 const land=await untilTwo(j,[],s=>s.room===TRACK2&&s.ground&&s.vy>=0,100,stroke,1);
 return {start,leap,land};
}
export async function twoLowerRetry(j:TrackNative){
 if((await trackTwoRead(j.page)).f>30)await hopToward(j.page,j,TRACK2,24.5,30);else await dryTrackWalk(j,TRACK2,24.5,30);await hopToward(j.page,j,TRACK2,22.5,28);await dryTrackWalk(j,TRACK2,21.5,28);
}
export async function twoUpperRetry(j:TrackNative){
 return twoUpperRetryTouch(j,continuousTrackKeys(j));
}
export async function twoFine(j:TrackNative,x:number,f:number,stroke:Stroke){
 for(let t=0;t<360;t++){
  const s=await trackTwoRead(j.page);
  if(s.f===f&&s.ground&&Math.abs(s.x-x)<=.20&&Math.abs(s.vx)<=.45){await stroke([],2);return trackTwoRead(j.page);}
  const d=x-s.x;
  await stroke(d>.16?[R]:d<-.16?[L]:[],1);
 }
 throw Error('Failed actual fine alignment '+JSON.stringify(await trackTwoRead(j.page)));
}
export async function twoHop(j:TrackNative,x:number,f:number,stroke:Stroke){
 const a=await trackTwoRead(j.page);
 if(a.f===f)return twoFine(j,x,f,stroke);
 await stroke([],2);
 for(let t=0;t<110;t++){
  const s=await trackTwoRead(j.page);
  if(t>1&&s.ground&&s.f===f&&s.vy>=0){await stroke([],4);return twoFine(j,x,f,stroke);}
  const d=x-s.x;
  await stroke(d>.25?[R,J]:d<-.25?[L,J]:[J],1);
 }
 throw Error('Failed actual hop '+JSON.stringify(await trackTwoRead(j.page)));
}
export async function twoLowerRetryTouch(j:TrackNative,stroke:Stroke){
 const s=await trackTwoRead(j.page);if(s.f>30)await twoHop(j,24.5,30,stroke);else await twoFine(j,24.5,30,stroke);
 await twoHop(j,22.5,28,stroke);await twoFine(j,21.5,28,stroke);
}
export async function twoUpperRetryTouch(j:TrackNative,stroke:Stroke){
 await twoHop(j,97.5,13,stroke);await twoFine(j,97.2,13,stroke);
 await stroke([],1);
 for(let i=0;i<45;i++){
  const s=await trackTwoRead(j.page);if(s.f<=9.95)break;
  await stroke(s.x>97.30?[L,J]:s.x<97.05?[R,J]:[J],1);
 }
 expect((await trackTwoRead(j.page)).f).toBeLessThanOrEqual(9.95);
 await untilTwo(j,[R,J],s=>s.x>=99.5,50,stroke,1);await stroke([],1);
 await untilTwo(j,[],s=>s.ground&&s.f===10,100,stroke,1);await twoFine(j,100.5,10,stroke);
}
