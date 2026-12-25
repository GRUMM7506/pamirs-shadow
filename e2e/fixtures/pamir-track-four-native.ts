/** Card 195: actual prior mitten checkpoint and native second impulse observations. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {T} from '../../src/engine/tilemap';
import type {PamirTrackOverhang} from '../../src/game/entities/pamir-track-overhang';
import {bootRigger} from './rigger-native';
import {oldBosses,historic,oldHistory,oldFlags,isolateTrackKit,dryTrackWalk,hopToward,riseTrack,dropTrack,continuousTrackKeys,type TrackNative,type Stroke} from './pamir-track-native';
import {TRACK,TRACK2,TRACK3,TRACK4,ROPE,BEACON,BACK,D,R,L,J,U,oldTrackThree,lawfulTrackTwo,twoApproachRoof,twoToThree,threeToControl,threeFine} from './pamir-track-three-native';
export {TRACK,TRACK2,TRACK3,TRACK4,ROPE,BEACON,BACK,D,R,L,J,U,T};
export const TRACK5='p_track_05';
type W=Window&{__game:Game};
type Rect=readonly[number,number,number,number];
export async function oldTrackFour(page:Page,extra:Partial<SaveData>={}){
 const j=await bootRigger(page,{room:TRACK4,saveId:TRACK4,abilities:historic,bosses:oldBosses,visited:[...oldHistory,TRACK,TRACK2,TRACK3,TRACK4],flags:oldFlags,...extra});
 await j.boot();return j;
}
export async function lawfulTrackThree(page:Page,fromTwo=false,trialKit=false){
 if(fromTwo){const j=await lawfulTrackTwo(page);await twoApproachRoof(j);await twoToThree(j);return j;}
 const j=await oldTrackThree(page);if(trialKit)await isolateOverhangKit(page);else await isolateTrackKit(page,true);return j;
}
export async function isolateOverhangKit(page:Page){
 return page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play;
 p.save.abilities=p.save.abilities.filter(a=>a==='hook'||a==='double');return [...p.save.abilities];});
}
export function trackFourRead(page:Page,rects:readonly Rect[]=[],render=false){
 return page.evaluate(({rects,render,TRACK5,ROPE})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,h=p.player;
  if(render)g.render(1);
  const a=p.ents.find(e=>'takeoffWitness'in e&&'emergenceWitness'in e) as PamirTrackOverhang|undefined;
  const gates=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
   [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active,physical:p.map.solidRect(e.x+1,e.y+1,e.w-2,e.h-2),
     overlaps:h.x<e.x+e.w&&h.x+h.body.w>e.x&&h.y<e.y+e.h&&h.bottom>e.y,
     allowed:'isOpen'in e?(e as unknown as {isOpen(p:Play):boolean}).isOpen(p):null}]:[]);
  return {room:p.def.id,roomTime:p.roomTime,time:p.time,x:h.cx/16,y:h.cy/16,f:h.bottom/16,hp:p.hp,ground:h.onGround,wet:h.inWater,air:h.air,
   deaths:p.save.deaths,clip:p.map.solidRect(h.x,h.y,h.body.w,h.body.h),vx:h.body.vx,vy:h.body.vy,state:h.state,wallDir:h.wallDir,doubleAvail:h.doubleAvail,bodyLeft:h.x/16,bodyTop:h.y/16,
   abilities:[...p.save.abilities],flags:{...p.save.flags},coins:p.save.coins,collected:[...p.save.collected],bosses:[...p.save.bosses],
   heartShards:p.save.heartShards,light:p.light,lighting:p.lighting,saveId:p.save.saveId,visits:[...p.save.visited],shape:p.def.footprint?.join('/'),gates,
   actor:a?{phase:a.phase,takeoffWitness:a.takeoffWitness,emergenceWitness:a.emergenceWitness,secondWitness:a.secondWitness,secondX:a.secondX/16,secondY:a.secondY/16,stretched:a.stretched,progress:a.progress,net:{x:a.net.x/16,f:a.net.y/16,w:a.net.w/16,active:a.net.active,oneWay:a.net.oneWay,riding:h.onGround&&h.bottom===a.net.y&&h.x+h.body.w>a.net.x&&h.x<a.net.x+a.net.w}}:null,
   tiles:rects.map(([x,y,w,h])=>Array.from({length:w*h},(_,i)=>p.map.get(x+i%w,y+Math.floor(i/w)))),
   preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null,
   toast:p.toast?.raw??p.toast?.text??null,modal:!!p.modal,stops:(p.def.ents??[]).filter(e=>e.type==='save').length,
   futureMarkers:p.ents.filter(e=>'to'in e&&(e.to===TRACK5||e.to===ROPE)).length};
 },{rects,render,TRACK5,ROPE});
}
export type TrackFourState=Awaited<ReturnType<typeof trackFourRead>>;
export async function untilFour(j:TrackNative,keys:string[],want:(s:TrackFourState)=>boolean,limit:number,stroke:Stroke=j.drive,step=3){
 let s=await trackFourRead(j.page);
 if(stroke===j.drive){
  for(const k of keys)await j.page.keyboard.down(k);
  try{for(let t=0;t<limit&&!want(s);t+=step){await j.drive([],step);s=await trackFourRead(j.page);}}
  finally{for(const k of keys)await j.page.keyboard.up(k);}
 }else for(let t=0;t<limit&&!want(s);t+=step){await stroke(keys,step);s=await trackFourRead(j.page);}
 expect(want(s),JSON.stringify(s)).toBe(true);return s;
}
export const fourInventory=(s:TrackFourState)=>({abilities:s.abilities,coins:s.coins,collected:s.collected,bosses:s.bosses,heartShards:s.heartShards,light:s.light,flags:s.flags});

export const fourInitial={phase:'idle',takeoffWitness:false,emergenceWitness:false,secondWitness:false,stretched:false,progress:0,net:{active:false,oneWay:true}};
export async function threeToFarVista(j:TrackNative){
 await threeToControl(j);await dryTrackWalk(j,TRACK3,93.5,15);await hopToward(j.page,j,TRACK3,96.5,13);
 await hopToward(j.page,j,TRACK3,98.5,11);await dryTrackWalk(j,TRACK3,102.5,11);await dryTrackWalk(j,TRACK3,108.5,14);
 await dryTrackWalk(j,TRACK3,116.5,14);await hopToward(j.page,j,TRACK3,119.5,11);await dryTrackWalk(j,TRACK3,139.5,11);
}
export async function threeVistaHatch(j:TrackNative){
 await dryTrackWalk(j,TRACK3,134.5,11);for(const f of [14,17,20,23,26,29,32])await dropTrack(j,TRACK3,f);
}
export async function threeToFour(j:TrackNative,stroke:Stroke=j.drive){
 await stroke([],3);await stroke([D,J],2);await untilFour(j,[],s=>s.room===TRACK4,110,stroke,1);await stroke([],25);await j.stand(TRACK4,3);
}
export async function fourToStart(j:TrackNative){
 for(const f of [6,9,12])await dropTrack(j,TRACK4,f);await dryTrackWalk(j,TRACK4,20.5,12);
}
export async function fourToControl(j:TrackNative){
 await dryTrackWalk(j,TRACK4,32.5,12);
 for(const f of [15,18,21,24,27,30,33,36,39,42,45,48,51,54])await dropTrack(j,TRACK4,f);
 await dryTrackWalk(j,TRACK4,40.5,55);
}
export async function fourControlToRoof(j:TrackNative){
 await dryTrackWalk(j,TRACK4,36.5,55);await hopToward(j.page,j,TRACK4,33.5,54);await dryTrackWalk(j,TRACK4,32.5,54);
 for(const f of [51,48,45,42,39,36,33,30,27,24,21,18,15,12])await riseTrack(j,TRACK4,f);
 await dryTrackWalk(j,TRACK4,16.5,12);await riseTrack(j,TRACK4,9);await riseTrack(j,TRACK4,6);await hopToward(j.page,j,TRACK4,14.5,3);
}
export async function fourToThree(j:TrackNative,stroke:Stroke=j.drive){
 await stroke([],3);await untilFour(j,[J],s=>s.room===TRACK3,100,stroke,1);await stroke([],40);await j.stand(TRACK3,32);
}
export async function threeFarToOld(j:TrackNative){
 await dryTrackWalk(j,TRACK3,134.5,32);for(const f of [29,26,23,20,17,14,11])await riseTrack(j,TRACK3,f);
 await dryTrackWalk(j,TRACK3,139.5,11);await dryTrackWalk(j,TRACK3,118.5,11);await dryTrackWalk(j,TRACK3,115.5,14);
 await dryTrackWalk(j,TRACK3,105.5,14);await hopToward(j.page,j,TRACK3,102.5,11);await dryTrackWalk(j,TRACK3,97.5,11);
 await dropTrack(j,TRACK3,13);await dropTrack(j,TRACK3,15);await dryTrackWalk(j,TRACK3,67.5,15);
}
export async function fourFine(j:TrackNative,x:number,f:number,stroke:Stroke){return threeFine(j,x,f,stroke);}
export async function startOverhang(j:TrackNative,stroke:Stroke=j.drive){
 await stroke([],3);await stroke([U],1);await stroke([],2);return trackFourRead(j.page);
}
export async function doubleAttempt(j:TrackNative,delay:number,stroke:Stroke=continuousTrackKeys(j),witness?:(name:string)=>Promise<unknown>){
 await untilFour(j,[R],s=>s.x>=43.5,100,stroke,1);
 const base=await trackFourRead(j.page);expect(base).toMatchObject({f:55,ground:true,doubleAvail:true,actor:{phase:'armed'}});
 if(witness)await witness('actual-runup');
 await stroke([R,J],1);await stroke([R,J],delay);await stroke([R],1);
 const before=await trackFourRead(j.page);expect(before).toMatchObject({doubleAvail:true,actor:{takeoffWitness:true,secondWitness:false}});
 if(delay===20){expect(before.actor!.emergenceWitness).toBe(true);expect(before.bodyLeft).toBeGreaterThanOrEqual(46);}
 if(delay===8){expect(before.actor!.emergenceWitness).toBe(false);expect(before.bodyLeft).toBeLessThan(46);}
 if(witness)await witness('actual-before-second-'+delay);
 await stroke([R,J],1);const impulse=await trackFourRead(j.page);expect(impulse.doubleAvail).toBe(false);expect(impulse.vy).toBeLessThan(0);
 if(witness)await witness('actual-second-impulse-'+delay);
 await stroke([R,J],2);const land=await untilFour(j,[R,J],s=>s.room===TRACK4&&s.ground&&s.vy>=0,140,stroke,1);await stroke([],2);
 return {before,impulse,land};
}
export async function fourHop(j:TrackNative,x:number,f:number,stroke:Stroke){
 const start=await trackFourRead(j.page);if(start.f===f)return fourFine(j,x,f,stroke);
 await stroke([],2);
 for(let t=0;t<120;t++){
  const s=await trackFourRead(j.page);
  if(t>1&&s.ground&&s.f===f&&s.vy>=0){await stroke([],4);return fourFine(j,x,f,stroke);}
  const d=x-s.x;await stroke(d>.25?[R,J]:d<-.25?[L,J]:[J],1);
 }
 throw Error('Failed actual hop '+JSON.stringify(await trackFourRead(j.page)));
}
export async function overhangRetry(j:TrackNative,stroke:Stroke=continuousTrackKeys(j)){
 const start=await trackFourRead(j.page);expect(start).toMatchObject({room:TRACK4,ground:true,hp:5,actor:{phase:'miss',stretched:false}});
 if(start.f===62){await fourFine(j,48.5,62,stroke);await fourHop(j,48.5,59,stroke);await fourHop(j,48.5,57,stroke);}
 await fourFine(j,47.5,57,stroke);await stroke([],2);
 await untilFour(j,[J],s=>s.f<=54.95,40,stroke,1);await untilFour(j,[L,J],s=>s.x<=44.5,50,stroke,1);await stroke([],2);
 await untilFour(j,[],s=>s.ground&&s.f===55,90,stroke,1);await fourFine(j,40.5,55,stroke);
 expect((await trackFourRead(j.page)).roomTime-start.roomTime).toBeLessThan(240);
}
