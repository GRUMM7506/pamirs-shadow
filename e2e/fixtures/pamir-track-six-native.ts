/** Card 197: genuine old ice room archive, actual native paired Hook observations. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {T} from '../../src/engine/tilemap';
import type {PamirTrackRings} from '../../src/game/entities/pamir-track-rings';
import {bootRigger} from './rigger-native';
import {oldBosses,historic,oldHistory,oldFlags,isolateTrackKit,dryTrackWalk,dropTrack,riseTrack,hopToward,continuousTrackKeys,type TrackNative,type Stroke} from './pamir-track-native';
import {TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,ROPE,BEACON,BACK,D,R,L,J,U,oldTrackFive,lawfulTrackFour,fourToSide,fourToFive,fiveToControl,fiveFromControl,bounceRecover} from './pamir-track-five-native';
export {TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,ROPE,BEACON,BACK,D,R,L,J,U,T};
export const TRACK7='p_track_07',C='KeyC';
type W=Window&{__game:Game};
type Rect=readonly[number,number,number,number];
export async function oldTrackSix(page:Page,extra:Partial<SaveData>={}){
 const j=await bootRigger(page,{room:TRACK6,saveId:TRACK6,abilities:historic,bosses:oldBosses,visited:[...oldHistory,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6],flags:oldFlags,...extra});
 await j.boot();return j;
}
export async function lawfulTrackFive(page:Page,fromFour=false){
 if(fromFour){const j=await lawfulTrackFour(page);await fourToSide(j);await fourToFive(j);return j;}
 const j=await oldTrackFive(page);await isolateTrackKit(page,true);return j;
}
export function trackSixRead(page:Page,rects:readonly Rect[]=[],render=false){
 return page.evaluate(({rects,render,TRACK7,ROPE})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,h=p.player;
  if(render)g.render(1);
  const aim=h.aimAnchor(p);
  const a=p.ents.find(e=>'firstWitness'in e&&'secondReleased'in e&&'fallingCatch'in e) as PamirTrackRings|undefined;
  const gates=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
   [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active,physical:p.map.solidRect(e.x+1,e.y+1,e.w-2,e.h-2),
     overlaps:h.x<e.x+e.w&&h.x+h.body.w>e.x&&h.y<e.y+e.h&&h.bottom>e.y,
     allowed:'isOpen'in e?(e as unknown as {isOpen(p:Play):boolean}).isOpen(p):null}]:[]);
  return {room:p.def.id,roomTime:p.roomTime,time:p.time,x:h.cx/16,y:h.cy/16,f:h.bottom/16,hp:p.hp,ground:h.onGround,wet:h.inWater,air:h.air,
   deaths:p.save.deaths,clip:p.map.solidRect(h.x,h.y,h.body.w,h.body.h),vx:h.body.vx,vy:h.body.vy,state:h.state,
   target:h.hookTarget?[h.hookTarget.x/16,h.hookTarget.y/16]:null,aim:aim?[aim.x/16,aim.y/16]:null,hookT:h.hookT,
   abilities:[...p.save.abilities],flags:{...p.save.flags},coins:p.save.coins,collected:[...p.save.collected],bosses:[...p.save.bosses],
   heartShards:p.save.heartShards,light:p.light,lighting:p.lighting,saveId:p.save.saveId,visits:[...p.save.visited],shape:p.def.footprint?.join('/'),gates,
   actor:a?{phase:a.phase,firstWitness:a.firstWitness,firstReleased:a.firstReleased,secondWitness:a.secondWitness,secondReleased:a.secondReleased,fallingCatch:a.fallingCatch,earned:a.earned}:null,
   anchors:p.anchors().map(a=>[a.x/16,a.y/16,a.active]),
   tiles:rects.map(([x,y,w,h])=>Array.from({length:w*h},(_,i)=>p.map.get(x+i%w,y+Math.floor(i/w)))),
   preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null,
   toast:p.toast?.raw??p.toast?.text??null,modal:!!p.modal,stops:(p.def.ents??[]).filter(e=>e.type==='save').length,
   futureMarkers:p.ents.filter(e=>'to'in e&&(e.to===TRACK7||e.to===ROPE)).length};
 },{rects,render,TRACK7,ROPE});
}
export type TrackSixState=Awaited<ReturnType<typeof trackSixRead>>;
export async function untilSix(j:TrackNative,keys:string[],want:(s:TrackSixState)=>boolean,limit:number,stroke:Stroke=j.drive,step=3){
 let s=await trackSixRead(j.page);
 if(stroke===j.drive){
  for(const k of keys)await j.page.keyboard.down(k);
  try{for(let t=0;t<limit&&!want(s);t+=step){await j.drive([],step);s=await trackSixRead(j.page);}}
  finally{for(const k of keys)await j.page.keyboard.up(k);}
 }else for(let t=0;t<limit&&!want(s);t+=step){await stroke(keys,step);s=await trackSixRead(j.page);}
 expect(want(s),JSON.stringify(s)).toBe(true);return s;
}
export const sixInventory=(s:TrackSixState)=>({abilities:s.abilities,coins:s.coins,collected:s.collected,bosses:s.bosses,heartShards:s.heartShards,light:s.light,flags:s.flags});

export const sixInitial={phase:'idle',firstWitness:false,firstReleased:false,secondWitness:false,secondReleased:false,fallingCatch:0,earned:false};
export async function fiveToMouth(j:TrackNative){
 await fiveToControl(j);const h=continuousTrackKeys(j);
 await untilSix(j,[R],s=>s.x>=45.5,240,h,1);await h([],2);
 await untilSix(j,[],s=>s.ground&&s.f===42,100,h,1);await dryTrackWalk(j,TRACK5,45.5,42);
 await dropTrack(j,TRACK5,44);await dropTrack(j,TRACK5,47);await dryTrackWalk(j,TRACK5,44.5,47);
}
export async function fiveToSix(j:TrackNative,stroke:Stroke=j.drive){
 await stroke([],3);await stroke([D,J],2);await untilSix(j,[],s=>s.room===TRACK6,110,stroke,1);await stroke([],40);await j.stand(TRACK6,3);
}
export async function sixToControl(j:TrackNative){
 for(const f of [6,9,12])await dropTrack(j,TRACK6,f);
 await dryTrackWalk(j,TRACK6,20.5,12);await dryTrackWalk(j,TRACK6,28.5,12);await hopToward(j.page,j,TRACK6,31.5,10);
 await dryTrackWalk(j,TRACK6,36.5,10);await dryTrackWalk(j,TRACK6,40.5,12);await dryTrackWalk(j,TRACK6,43.5,12);
}
export async function sixControlToRoof(j:TrackNative){
 await dryTrackWalk(j,TRACK6,38.5,12);await hopToward(j.page,j,TRACK6,36.5,10);await dryTrackWalk(j,TRACK6,30.5,10);
 await dryTrackWalk(j,TRACK6,28.5,12);await dryTrackWalk(j,TRACK6,16.5,12);await riseTrack(j,TRACK6,9);await riseTrack(j,TRACK6,6);
 await hopToward(j.page,j,TRACK6,14.5,3);
}
export async function sixToFive(j:TrackNative,stroke:Stroke=j.drive){
 await stroke([],3);await untilSix(j,[J],s=>s.room===TRACK5,110,stroke,1);await stroke([],40);await j.stand(TRACK5,47);
}
export async function fiveMouthReturn(j:TrackNative){
 await bounceRecover(j,continuousTrackKeys(j));await fiveFromControl(j);
}
export async function sixFine(j:TrackNative,x:number,f:number,stroke:Stroke){
 for(let t=0;t<360;t++){
  const s=await trackSixRead(j.page);
  if(s.f===f&&s.ground&&Math.abs(s.x-x)<=.20&&Math.abs(s.vx)<=.45){await stroke([],2);return trackSixRead(j.page);}
  const d=x-s.x;await stroke(d>.16?[R]:d<-.16?[L]:[],1);
 }
 throw Error('Failed actual fine alignment '+JSON.stringify(await trackSixRead(j.page)));
}
export async function sixHop(j:TrackNative,x:number,f:number,stroke:Stroke){
 const start=await trackSixRead(j.page);if(start.f===f)return sixFine(j,x,f,stroke);
 await stroke([],2);
 for(let t=0;t<110;t++){
  const s=await trackSixRead(j.page);
  if(t>1&&s.ground&&s.f===f&&s.vy>=0){await stroke([],4);return sixFine(j,x,f,stroke);}
  const d=x-s.x;await stroke(d>.25?[R,J]:d<-.25?[L,J]:[J],1);
 }
 throw Error('Failed actual hop '+JSON.stringify(await trackSixRead(j.page)));
}
export async function ringsRetry(j:TrackNative,stroke:Stroke=continuousTrackKeys(j)){
 const begin=await trackSixRead(j.page);
 if(begin.f===11){await untilSix(j,[L],s=>s.x<=60.5,100,stroke,1);await stroke([],2);await untilSix(j,[],s=>s.ground&&s.f===13,100,stroke,1);}
 if((await trackSixRead(j.page)).f===13){await untilSix(j,[L],s=>s.x<=57.5,70,stroke,1);await stroke([],2);await untilSix(j,[],s=>s.ground&&s.f===16,100,stroke,1);}
 await sixFine(j,46.5,16,stroke);await sixHop(j,46.5,14,stroke);await sixHop(j,43.5,12,stroke);
 await sixFine(j,43.5,12,stroke);
 const after=await trackSixRead(j.page);expect(after.roomTime-begin.roomTime).toBeLessThan(270);console.log('Actual hook catch retry ticks',begin.f,after.roomTime-begin.roomTime);
}
export async function ringStart(j:TrackNative,stroke:Stroke=j.drive){
 await stroke([],3);await stroke([U],1);await stroke([],2);
 const s=await trackSixRead(j.page);expect(s.actor).toMatchObject({phase:'armed',earned:false,firstWitness:false});return s;
}
export async function ringFirst(j:TrackNative,stroke:Stroke,held=false,buffered=false,witness?:(name:string)=>Promise<unknown>){
 await ringStart(j,stroke);await stroke([R,C],1);
 const pull=await trackSixRead(j.page);expect(pull).toMatchObject({state:'hook',target:[48.5,7.5],actor:{firstWitness:true,firstReleased:false}});
 if(witness)await witness('actual-first-ring-pull');
 if(buffered){await stroke([R],7);await stroke([R,C],1);}
 const pop=await untilSix(j,held?[R,C]:[R],s=>s.state==='normal',60,stroke,1);
 expect(pop.vy).toBe(-5);
 if(held||buffered)expect(pop.actor).toMatchObject({phase:'miss',firstWitness:true,firstReleased:false,earned:false});
 else expect(pop.actor).toMatchObject({phase:'released',firstWitness:true,firstReleased:true});
 if(witness)await witness('actual-native-first-pop');
 return pop;
}
export async function ringSecond(j:TrackNative,stroke:Stroke,earned=true,witness?:(name:string)=>Promise<unknown>){
 const fall=await untilSix(j,[R],s=>s.vy>0&&s.aim?.[0]===57.5,70,stroke,1);
 expect(fall.ground).toBe(false);expect(fall.y).toBeLessThan(9.5);
 if(witness)await witness('actual-falling-second-window');
 await stroke([R,C],1);const pull=await trackSixRead(j.page);expect(pull).toMatchObject({state:'hook',target:[57.5,9.5]});
 if(earned){expect(pull.actor).toMatchObject({secondWitness:true});expect(pull.actor!.fallingCatch).toBeGreaterThan(0);}
 if(witness)await witness('actual-second-ring-pull');
 const pop=await untilSix(j,[R],s=>s.state==='normal',60,stroke,1);expect(pop.vy).toBe(-5);
 if(earned)expect(pop.actor).toMatchObject({secondReleased:true});
 const land=await untilSix(j,[R],s=>s.ground&&s.vy>=0&&s.f===11,110,stroke,1);await stroke([],3);
 expect(land.actor).toMatchObject({earned});
 if(witness)await witness('actual-far-hard-ledge');
 return land;
}
