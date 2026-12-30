/** Card 194: genuine old Track Two archive and read-only wall/dash observations. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {T} from '../../src/engine/tilemap';
import type {PamirTrackGlove} from '../../src/game/entities/pamir-track-glove';
import {bootRigger} from './rigger-native';
import {oldBosses,historic,oldHistory,oldFlags,isolateTrackKit,dryTrackWalk,riseTrack,dropTrack,continuousTrackKeys,type TrackNative,type Stroke} from './pamir-track-native';
import {TRACK,TRACK2,TRACK3,ROPE,BEACON,BACK,D,R,L,J,U,oldTrackTwo,
 trackOneEarnedDeck,trackOneToTwo,waitGust,gustGap,twoLowerToUpper,twoUpperToLower} from './pamir-track-two-native';
export {TRACK,TRACK2,TRACK3,ROPE,BEACON,BACK,D,R,L,J,U,T};
export const TRACK4='p_track_04';
type W=Window&{__game:Game};
type Rect=readonly[number,number,number,number];
export async function oldTrackThree(page:Page,extra:Partial<SaveData>={}){
 const j=await bootRigger(page,{room:TRACK3,saveId:TRACK3,abilities:historic,bosses:oldBosses,visited:[...oldHistory,TRACK,TRACK2,TRACK3],flags:oldFlags,...extra});
 await j.boot();return j;
}
export async function lawfulTrackTwo(page:Page,fromOne=false,trialKit=false){
 if(fromOne){const j=await trackOneEarnedDeck(page);await trackOneToTwo(j);return j;}
 const j=await oldTrackTwo(page);if(trialKit)await isolateActualTrialKit(page);else await isolateTrackKit(page,true);return j;
}
export async function isolateActualTrialKit(page:Page){
 return page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play;
 p.save.abilities=p.save.abilities.filter(a=>a==='hook'||a==='wall'||a==='dash');return [...p.save.abilities];});
}
export function trackThreeRead(page:Page,rects:readonly Rect[]=[],render=false){
 return page.evaluate(({rects,render,ROPE})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,h=p.player;
  if(render)g.render(1);
  const a=p.ents.find(e=>'contactSides'in e&&'iceWitness'in e) as PamirTrackGlove|undefined;
  const gates=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
   [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active,physical:p.map.solidRect(e.x+1,e.y+1,e.w-2,e.h-2),
     overlaps:h.x<e.x+e.w&&h.x+h.body.w>e.x&&h.y<e.y+e.h&&h.bottom>e.y,
     allowed:'isOpen'in e?(e as unknown as {isOpen(p:Play):boolean}).isOpen(p):null}]:[]);
  return {room:p.def.id,roomTime:p.roomTime,time:p.time,x:h.cx/16,y:h.cy/16,f:h.bottom/16,hp:p.hp,ground:h.onGround,wet:h.inWater,air:h.air,
   deaths:p.save.deaths,clip:p.map.solidRect(h.x,h.y,h.body.w,h.body.h),vx:h.body.vx,vy:h.body.vy,state:h.state,wallDir:h.wallDir,onIce:h.onIce,
   abilities:[...p.save.abilities],flags:{...p.save.flags},coins:p.save.coins,collected:[...p.save.collected],bosses:[...p.save.bosses],
   heartShards:p.save.heartShards,light:p.light,lighting:p.lighting,saveId:p.save.saveId,visits:[...p.save.visited],shape:p.def.footprint?.join('/'),gates,
   actor:a?{phase:a.phase,contactSides:a.contactSides,wallJumps:a.wallJumps,iceWitness:a.iceWitness,iceLaunch:a.iceLaunch,dashWitness:a.dashWitness,dashDistance:a.dashDistance,earned:a.earned}:null,
   tiles:rects.map(([x,y,w,h])=>Array.from({length:w*h},(_,i)=>p.map.get(x+i%w,y+Math.floor(i/w)))),
   preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null,
   toast:p.toast?.raw??p.toast?.text??null,modal:!!p.modal,stops:(p.def.ents??[]).filter(e=>e.type==='save').length,
   futureMarkers:p.ents.filter(e=>'to'in e&&e.to===ROPE).length};
 },{rects,render,ROPE});
}
export type TrackThreeState=Awaited<ReturnType<typeof trackThreeRead>>;
export async function untilThree(j:TrackNative,keys:string[],want:(s:TrackThreeState)=>boolean,limit:number,stroke:Stroke=j.drive,step=3){
 let s=await trackThreeRead(j.page);
 if(stroke===j.drive){
  for(const k of keys)await j.page.keyboard.down(k);
  try{for(let t=0;t<limit&&!want(s);t+=step){await j.drive([],step);s=await trackThreeRead(j.page);}}
  finally{for(const k of keys)await j.page.keyboard.up(k);}
 }else for(let t=0;t<limit&&!want(s);t+=step){await stroke(keys,step);s=await trackThreeRead(j.page);}
 expect(want(s),JSON.stringify(s)).toBe(true);return s;
}
export const threeInventory=(s:TrackThreeState)=>({abilities:s.abilities,coins:s.coins,collected:s.collected,bosses:s.bosses,heartShards:s.heartShards,light:s.light,flags:s.flags});

export async function twoApproachRoof(j:TrackNative){
 await dryTrackWalk(j,TRACK2,21.5,28);const h=continuousTrackKeys(j);
 await waitGust(j,0,true,h);const first=await gustGap(j,0,1,h);expect(first.land.f).toBe(28);expect(first.land.x).toBeGreaterThan(27);
 await h([],2);await twoLowerToUpper(j);
 await dryTrackWalk(j,TRACK2,78.5,10);
 for(const f of [7,4])await riseTrack(j,TRACK2,f);
 await dryTrackWalk(j,TRACK2,74.5,4);await riseTrack(j,TRACK2,3);
}
export async function twoToThree(j:TrackNative,stroke:Stroke=j.drive){
 await stroke([],3);await untilThree(j,[J],s=>s.room===TRACK3,100,stroke,1);await stroke([],25);await j.stand(TRACK3,30);
}
export async function twoRoofToOldStart(j:TrackNative){
 await dryTrackWalk(j,TRACK2,74.5,3);await dropTrack(j,TRACK2,10);
 await twoUpperToLower(j);await dryTrackWalk(j,TRACK2,27.5,28);
 const h=continuousTrackKeys(j),back=await gustGap(j,0,-1,h);expect(back.land.f).toBe(28);expect(back.land.x).toBeLessThan(24);
 await h([],2);await dryTrackWalk(j,TRACK2,5.5,28);
}

export const threeInitial={phase:'idle',contactSides:[],wallJumps:0,iceWitness:false,iceLaunch:false,dashWitness:false,dashDistance:0,earned:false};
export async function threeToControl(j:TrackNative){
 await dryTrackWalk(j,TRACK3,44.5,30);for(const f of [27,24,21,18,15])await riseTrack(j,TRACK3,f);
 await dryTrackWalk(j,TRACK3,67.5,15);
}
export async function threeToHatch(j:TrackNative){
 await dryTrackWalk(j,TRACK3,44.5,15);for(const f of [18,21,24,27,30,32])await dropTrack(j,TRACK3,f);
}
export async function threeToTwo(j:TrackNative,stroke:Stroke=j.drive){
 await stroke([],3);await stroke([D,J],2);await untilThree(j,[],s=>s.room===TRACK2,120,stroke,1);await stroke([],25);
 await j.stand(TRACK2,3);
}
export async function threeFine(j:TrackNative,x:number,f:number,stroke:Stroke){
 for(let t=0;t<360;t++){
  const s=await trackThreeRead(j.page);
  if(s.f===f&&s.ground&&Math.abs(s.x-x)<=.22&&Math.abs(s.vx)<=.42){await stroke([],2);return trackThreeRead(j.page);}
  const d=x-s.x;await stroke(d>.15?[R]:d<-.15?[L]:[],1);
 }
 throw Error('Cannot physically fine align '+JSON.stringify(await trackThreeRead(j.page)));
}
export async function startGlove(j:TrackNative,stroke:Stroke=j.drive){
 await stroke([],3);await stroke([U],1);await stroke([],2);
 return trackThreeRead(j.page);
}
export async function wallSwap(j:TrackNative,stroke:Stroke=continuousTrackKeys(j),witness?:(name:string)=>Promise<unknown>){
 const begin=await trackThreeRead(j.page);expect(begin.actor).toMatchObject({phase:'armed',wallJumps:0,earned:false});
 const right=await untilThree(j,[R,J],s=>s.wallDir===1,60,stroke,1);
 expect(right.actor?.contactSides).toEqual([1]);expect(right.ground).toBe(false);
 if(witness)await witness('right-real-wall-contact');
 await stroke([R],1);
 const left=await untilThree(j,[L,J],s=>s.wallDir===-1,70,stroke,1);
 expect(left.actor).toMatchObject({contactSides:[1,-1],wallJumps:1});
 if(witness)await witness('left-real-wall-contact-after-first-native-jump');
 await stroke([L],1);await stroke([R,J],38);await stroke([],2);
 const land=await untilThree(j,[],s=>s.room===TRACK3&&s.ground&&s.f===8,100,stroke,1);
 expect(land.actor).toMatchObject({contactSides:[1,-1],wallJumps:2,earned:false});
 if(witness)await witness('second-native-walljump-over-lip');
 return land;
}
export async function iceDash(j:TrackNative,delay:number,stroke:Stroke=continuousTrackKeys(j),witness?:(name:string)=>Promise<unknown>){
 await untilThree(j,[R],s=>s.x>=76.5&&s.onIce&&s.ground,100,stroke,1);
 const ready=await trackThreeRead(j.page);expect(ready).toMatchObject({f:8,onIce:true,actor:{wallJumps:2,iceWitness:true,iceLaunch:false,earned:false}});
 if(witness)await witness('actual-ice-runup');
 await untilThree(j,[R],s=>s.x>=77.5,110,stroke,1);
 await stroke([R,J],1);if(delay)await stroke([R,J],delay);await stroke([R,J,'KeyC'],1);
 const leap=await trackThreeRead(j.page);
 if(witness)await witness('native-dash-delay-'+delay);
 await stroke([R,J],2);const land=await untilThree(j,[R,J],s=>s.room===TRACK3&&s.ground&&s.vy>=0&&s.f>=8,130,stroke,1);
 await stroke([],8);
 return {leap,land:await trackThreeRead(j.page),firstLanding:land};
}
export async function gloveCatchReturn(j:TrackNative,stroke:Stroke=continuousTrackKeys(j)){
 const begin=await trackThreeRead(j.page);expect(begin).toMatchObject({room:TRACK3,f:15,ground:true,hp:5,actor:{earned:false}});
 await untilThree(j,[L],s=>s.x<=67.5,240,stroke,1);await stroke([],8);
 await threeFine(j,67.5,15,stroke);
 expect((await trackThreeRead(j.page)).roomTime-begin.roomTime).toBeLessThan(240);
}
