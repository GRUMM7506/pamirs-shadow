/** Card 199: independent genuine old continuous-chain checkpoint and actual shadow bridge observations. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {T} from '../../src/engine/tilemap';
import type {PamirTrackShadow} from '../../src/game/entities/pamir-track-shadow';
import type {MovingPlatform} from '../../src/game/entities/mech';
import {sixFine,sixHop} from './pamir-track-six-native';
import {bootRigger} from './rigger-native';
import {oldBosses,historic,oldHistory,oldFlags,isolateTrackKit,dryTrackWalk,dropTrack,riseTrack,hopToward,type TrackNative,type Stroke} from './pamir-track-native';
import {TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,TRACK8,ROPE,RIM,BEACON,BACK,D,R,L,J,U,A,C,oldTrackSeven} from './pamir-track-seven-native';
export {TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,TRACK8,ROPE,RIM,BEACON,BACK,D,R,L,J,U,A,C,T};
export const TRACK9='p_track_09';
type W=Window&{__game:Game};
type Rect=readonly[number,number,number,number];
export async function oldTrackEight(page:Page,extra:Partial<SaveData>={}){
 const j=await bootRigger(page,{room:TRACK8,saveId:TRACK8,abilities:historic,bosses:oldBosses,visited:[...oldHistory,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,TRACK8],flags:oldFlags,...extra});
 await j.boot();return j;
}
export async function lawfulTrackSeven(page:Page,trialKit=false){
 const j=await oldTrackSeven(page);if(!trialKit)await isolateTrackKit(page,true);return j;
}
export function trackEightRead(page:Page,rects:readonly Rect[]=[],render=false){
 return page.evaluate(({rects,render,TRACK9,RIM})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,h=p.player;
  if(render)g.render(1);
  const aim=h.aimAnchor(p);
  const a=p.ents.find(e=>'shadowX'in e&&'boardWitness'in e) as PamirTrackShadow|undefined;
  const b=p.ents.find(e=>'solid'in e&&'dxT'in e&&'period'in e&&e.period===220) as MovingPlatform|undefined;
  const gates=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
   [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active,physical:p.map.solidRect(e.x+1,e.y+1,e.w-2,e.h-2),
     overlaps:h.x<e.x+e.w&&h.x+h.body.w>e.x&&h.y<e.y+e.h&&h.bottom>e.y,
     allowed:'isOpen'in e?(e as unknown as {isOpen(p:Play):boolean}).isOpen(p):null}]:[]);
  return {room:p.def.id,roomTime:p.roomTime,time:p.time,x:h.cx/16,y:h.cy/16,f:h.bottom/16,hp:p.hp,ground:h.onGround,wet:h.inWater,air:h.air,
   deaths:p.save.deaths,clip:p.map.solidRect(h.x,h.y,h.body.w,h.body.h),vx:h.body.vx,vy:h.body.vy,state:h.state,wallDir:h.wallDir,
   target:h.hookTarget?[h.hookTarget.x/16,h.hookTarget.y/16]:null,aim:aim?[aim.x/16,aim.y/16]:null,hookT:h.hookT,
   abilities:[...p.save.abilities],flags:{...p.save.flags},coins:p.save.coins,collected:[...p.save.collected],bosses:[...p.save.bosses],
   heartShards:p.save.heartShards,light:p.light,lighting:p.lighting,saveId:p.save.saveId,visits:[...p.save.visited],shape:p.def.footprint?.join('/'),gates,
   tiles:rects.map(([x,y,w,h])=>Array.from({length:w*h},(_,i)=>p.map.get(x+i%w,y+Math.floor(i/w)))),
   preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null,
   toast:p.toast?.raw??p.toast?.text??null,modal:!!p.modal,stops:(p.def.ents??[]).filter(e=>e.type==='save').length,
   actor:a?{phase:a.phase,boardWitness:a.boardWitness,rideDistance:a.rideDistance,departureWitness:a.departureWitness,deckX:a.deckX,deckY:a.deckY,deckWidth:a.deckWidth,shadowX:a.shadowX,shadowY:a.shadowY,boardWindow:a.boardWindow,earned:a.earned}:null,
   bridge:b?{t:b.t,phase:b.t%220,x:b.solid.x,y:b.solid.y,w:b.solid.w,dx:b.solid.dx,active:b.solid.active,oneWay:b.solid.oneWay,riding:h.onGround&&h.bottom===b.solid.y&&h.x+h.body.w>b.solid.x&&h.x<b.solid.x+b.solid.w,carried:h.platformDx}:null,
   anchors:p.anchors().map(a=>[a.x/16,a.y/16,a.active]),futureMarkers:p.ents.filter(e=>'to'in e&&(e.to===TRACK9||e.to===RIM)).length};
 },{rects,render,TRACK9,RIM});
}
export type TrackEightState=Awaited<ReturnType<typeof trackEightRead>>;
export async function untilEight(j:TrackNative,keys:string[],want:(s:TrackEightState)=>boolean,limit:number,stroke:Stroke=j.drive,step=3){
 let s=await trackEightRead(j.page);
 if(stroke===j.drive){
  for(const k of keys)await j.page.keyboard.down(k);
  try{for(let t=0;t<limit&&!want(s);t+=step){await j.drive([],step);s=await trackEightRead(j.page);}}
  finally{for(const k of keys)await j.page.keyboard.up(k);}
 }else for(let t=0;t<limit&&!want(s);t+=step){await stroke(keys,step);s=await trackEightRead(j.page);}
 expect(want(s),JSON.stringify(s)).toBe(true);return s;
}
export const eightInventory=(s:TrackEightState)=>({abilities:s.abilities,coins:s.coins,collected:s.collected,bosses:s.bosses,heartShards:s.heartShards,light:s.light,flags:s.flags});


export async function sevenToEightMouth(j:TrackNative){
 await dryTrackWalk(j,TRACK7,74.5,11);await dryTrackWalk(j,TRACK7,70.5,11);
 await dryTrackWalk(j,TRACK7,66.5,13);await dryTrackWalk(j,TRACK7,60.5,13);await hopToward(j.page,j,TRACK7,58.5,10);
 await dryTrackWalk(j,TRACK7,46.5,10);await dryTrackWalk(j,TRACK7,43.5,13);await dryTrackWalk(j,TRACK7,30.5,13);await hopToward(j.page,j,TRACK7,28.5,11);
 await dryTrackWalk(j,TRACK7,13.5,11);for(const f of [14,17,20,23,26,29,32,35,38,41,44])await dropTrack(j,TRACK7,f);
 await dryTrackWalk(j,TRACK7,5.5,44);
}
export async function sevenMouthReturn(j:TrackNative){
 await dryTrackWalk(j,TRACK7,2.5,45);await hopToward(j.page,j,TRACK7,5.5,44);await dryTrackWalk(j,TRACK7,13.5,44);
 for(const f of [41,38,35,32,29,26,23,20,17,14,11])await riseTrack(j,TRACK7,f);
 await dryTrackWalk(j,TRACK7,28.5,11);await dryTrackWalk(j,TRACK7,32.5,13);await dryTrackWalk(j,TRACK7,43.5,13);await hopToward(j.page,j,TRACK7,46.5,10);
 await dryTrackWalk(j,TRACK7,58.5,10);await dryTrackWalk(j,TRACK7,61.5,13);await dryTrackWalk(j,TRACK7,68.5,13);await hopToward(j.page,j,TRACK7,71.5,11);
 await dryTrackWalk(j,TRACK7,82.5,11);
}
export async function sevenToEight(j:TrackNative,stroke:Stroke=j.drive){
 await stroke([],3);await untilEight(j,[L],s=>s.room===TRACK8,160,stroke,1);await stroke([],40);await j.stand(TRACK8,28);
}
export async function eightToSeven(j:TrackNative,stroke:Stroke=j.drive){
 await stroke([],3);await untilEight(j,[R],s=>s.room===TRACK7,160,stroke,1);await stroke([],40);await j.stand(TRACK7,45);
}

export const eightInitial={phase:'idle',boardWitness:false,rideDistance:0,departureWitness:false,earned:false};
export async function eightToControl(j:TrackNative){
 await dryTrackWalk(j,TRACK8,113.5,28);await dryTrackWalk(j,TRACK8,109.5,28);await hopToward(j.page,j,TRACK8,107.5,25);
 await dryTrackWalk(j,TRACK8,100.5,25);await dryTrackWalk(j,TRACK8,97.5,28);await dryTrackWalk(j,TRACK8,79.5,28);
}
export async function eightControlToEast(j:TrackNative){
 await dryTrackWalk(j,TRACK8,97.5,28);await dryTrackWalk(j,TRACK8,98.5,28);await hopToward(j.page,j,TRACK8,101.5,25);
 await dryTrackWalk(j,TRACK8,107.5,25);await dryTrackWalk(j,TRACK8,110.5,28);await dryTrackWalk(j,TRACK8,113.5,28);
}
export function exactShadow(s:TrackEightState){
 expect(s.actor).not.toBeNull();expect(s.bridge).not.toBeNull();
 expect(s.actor!.shadowX).toBe(s.bridge!.x);expect(s.actor!.deckX).toBe(s.bridge!.x);
 expect(s.actor!.deckY).toBe(s.bridge!.y);expect(s.actor!.deckWidth).toBe(s.bridge!.w);
 expect(s.actor!.shadowY).toBe(32*16);expect(s.bridge).toMatchObject({active:true,oneWay:true});
}
export async function shadowLaunch(j:TrackNative,stroke:Stroke,phase:number,armed=true,witness?:(n:string)=>Promise<unknown>){
 await sixFine(j,79.5,28,stroke);await stroke([],3);
 if(armed){await stroke([U],1);await stroke([],2);expect((await trackEightRead(j.page)).actor).toMatchObject({phase:'armed',boardWitness:false,earned:false});}
 await sixFine(j,78.5,28,stroke);await stroke([],2);
 const s=await untilEight(j,[],q=>q.bridge?.phase===phase,240,stroke,1);exactShadow(s);
 if(witness)await witness('live-shadow-at-launch-'+phase);
 return s;
}
export async function shadowBoard(j:TrackNative,stroke:Stroke,witness?:(n:string)=>Promise<unknown>){
 await stroke([L,J],1);
 const s=await untilEight(j,[L,J],q=>q.ground&&q.vy>=0&&(q.f===26||q.f===32),100,stroke,1);exactShadow(s);
 if(witness)await witness('actual-physical-board-or-catch-'+s.f);
 return s;
}
export async function shadowCarry(j:TrackNative,stroke:Stroke,witness?:(n:string)=>Promise<unknown>){
 const boarded=await trackEightRead(j.page);expect(boarded.bridge?.riding).toBe(true);
 const s=await untilEight(j,[],q=>!!q.bridge&&q.bridge.x<=63.5*16,130,stroke,1);exactShadow(s);
 expect(s.bridge).toMatchObject({riding:true,carried:s.bridge!.dx});expect(s.bridge!.dx).toBeLessThan(0);
 expect(boarded.x*16-s.x*16).toBeGreaterThanOrEqual(96);
 if(witness)await witness('actual-moving-deck-far-carry');
 return s;
}
export async function shadowDepart(j:TrackNative,stroke:Stroke,witness?:(n:string)=>Promise<unknown>){
 await stroke([L,J],1);
 const s=await untilEight(j,[L,J],q=>q.ground&&q.vy>=0&&q.f===25,110,stroke,1);await stroke([],3);exactShadow(s);
 if(witness)await witness('actual-far-hard-ledge');
 return s;
}
export async function shadowRetry(j:TrackNative,stroke:Stroke){
 let s=await trackEightRead(j.page);
 if(s.f===25){
  await untilEight(j,[R],q=>q.x>=68.5,120,stroke,1);await stroke([],2);
  s=await untilEight(j,[],q=>q.ground&&q.f===32,110,stroke,1);
 }
 expect(s.f).toBe(32);const start=s.roomTime;
 await sixFine(j,76.5,32,stroke);await sixHop(j,76.5,30,stroke);await stroke([],2);
 await untilEight(j,[J],q=>q.f<=27.95,45,stroke,1);await untilEight(j,[R,J],q=>q.x>=79.5,55,stroke,1);await stroke([],2);
 await untilEight(j,[],q=>q.ground&&q.f===28,90,stroke,1);await sixFine(j,79.5,28,stroke);
 const elapsed=(await trackEightRead(j.page)).roomTime-start;expect(elapsed).toBeLessThan(270);console.log('Actual shadow catch retry ticks',elapsed);
}
