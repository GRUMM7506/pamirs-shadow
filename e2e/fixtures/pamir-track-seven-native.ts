/** Card 198: independent genuine old paired-rings checkpoints and native aerial-chain body. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {T} from '../../src/engine/tilemap';
import type {PamirTrackContinuous} from '../../src/game/entities/pamir-track-continuous';
import {bootRigger} from './rigger-native';
import {oldBosses,historic,oldHistory,oldFlags,isolateTrackKit,dryTrackWalk,hopToward,dropTrack,riseTrack,continuousTrackKeys,type TrackNative,type Stroke} from './pamir-track-native';
import {TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,ROPE,BEACON,BACK,D,R,L,J,U,C,oldTrackSix,lawfulTrackFive,fiveToMouth,fiveToSix,sixToControl,sixFine} from './pamir-track-six-native';
export {TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,ROPE,BEACON,BACK,D,R,L,J,U,C,T};
export const TRACK8='p_track_08',RIM='rim_wind_road',A='KeyX';
type W=Window&{__game:Game};
type Rect=readonly[number,number,number,number];
export async function oldTrackSeven(page:Page,extra:Partial<SaveData>={}){
 const j=await bootRigger(page,{room:TRACK7,saveId:TRACK7,abilities:historic,bosses:oldBosses,visited:[...oldHistory,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7],flags:oldFlags,...extra});
 await j.boot();return j;
}
export async function lawfulTrackSix(page:Page,fromFive=false,trialKit=false){
 if(fromFive){const j=await lawfulTrackFive(page);await fiveToMouth(j);await fiveToSix(j);return j;}
 const j=await oldTrackSix(page);if(trialKit)await isolateAerialKit(page);else await isolateTrackKit(page,true);return j;
}
export async function isolateAerialKit(page:Page){
 return page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play;p.save.abilities=p.save.abilities.filter(a=>a==='hook'||a==='wall'||a==='pogo');return [...p.save.abilities];});
}
export function trackSevenRead(page:Page,rects:readonly Rect[]=[],render=false){
 return page.evaluate(({rects,render,RIM})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,h=p.player;
  if(render)g.render(1);
  const aim=h.aimAnchor(p);
  const a=p.ents.find(e=>'pogoRise'in e&&'hookReleased'in e) as PamirTrackContinuous|undefined;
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
   actor:a?{phase:a.phase,contactSides:a.contactSides,wallJumps:a.wallJumps,strikeWitness:a.strikeWitness,strikeX:a.strikeX,strikeY:a.strikeY,pogoRise:a.pogoRise,hookWitness:a.hookWitness,hookReleased:a.hookReleased,earned:a.earned}:null,
   anchors:p.anchors().map(a=>[a.x/16,a.y/16,a.active]),futureMarkers:p.ents.filter(e=>'to'in e&&(e.to===RIM)).length};
 },{rects,render,RIM});
}
export type TrackSevenState=Awaited<ReturnType<typeof trackSevenRead>>;
export async function untilSeven(j:TrackNative,keys:string[],want:(s:TrackSevenState)=>boolean,limit:number,stroke:Stroke=j.drive,step=3){
 let s=await trackSevenRead(j.page);
 if(stroke===j.drive){
  for(const k of keys)await j.page.keyboard.down(k);
  try{for(let t=0;t<limit&&!want(s);t+=step){await j.drive([],step);s=await trackSevenRead(j.page);}}
  finally{for(const k of keys)await j.page.keyboard.up(k);}
 }else for(let t=0;t<limit&&!want(s);t+=step){await stroke(keys,step);s=await trackSevenRead(j.page);}
 expect(want(s),JSON.stringify(s)).toBe(true);return s;
}
export const sevenInventory=(s:TrackSevenState)=>({abilities:s.abilities,coins:s.coins,collected:s.collected,bosses:s.bosses,heartShards:s.heartShards,light:s.light,flags:s.flags});

export const sevenInitial={phase:'idle',contactSides:[],wallJumps:0,strikeWitness:false,strikeX:0,strikeY:0,pogoRise:0,hookWitness:false,hookReleased:false,earned:false};
export async function sixToSevenMouth(j:TrackNative){
 const room=await trackSevenRead(j.page);
 if(room.f===3)await sixToControl(j);
 else{
  await dryTrackWalk(j,TRACK6,28.5,12);await hopToward(j.page,j,TRACK6,31.5,10);
  await dryTrackWalk(j,TRACK6,36.5,10);await dryTrackWalk(j,TRACK6,40.5,12);await dryTrackWalk(j,TRACK6,43.5,12);
 }
 await dryTrackWalk(j,TRACK6,50.5,16);await dryTrackWalk(j,TRACK6,59.5,16);await hopToward(j.page,j,TRACK6,59.5,13);
 const h=continuousTrackKeys(j);await h([],2);await untilSeven(j,[J],s=>s.f<=10.95,45,h,1);
 await untilSeven(j,[R,J],s=>s.x>=62.5,55,h,1);await h([],2);await untilSeven(j,[],s=>s.ground&&s.f===11,90,h,1);
 await dryTrackWalk(j,TRACK6,81.5,11);for(const f of [14,17,20,23,26,29,32,35,38,41,44,47])await dropTrack(j,TRACK6,f);
 await dryTrackWalk(j,TRACK6,74.5,47);
}
export async function sixToSeven(j:TrackNative,stroke:Stroke=j.drive){
 await stroke([],3);await stroke([D,J],2);await untilSeven(j,[],s=>s.room===TRACK7,110,stroke,1);await stroke([],40);await j.stand(TRACK7,3);
}
export async function sevenToControl(j:TrackNative){
 for(const f of [6,9,11])await dropTrack(j,TRACK7,f);
 await dryTrackWalk(j,TRACK7,82.5,11);await dryTrackWalk(j,TRACK7,74.5,11);await dryTrackWalk(j,TRACK7,70.5,11);
 await dryTrackWalk(j,TRACK7,66.5,13);await dryTrackWalk(j,TRACK7,60.5,13);await hopToward(j.page,j,TRACK7,58.5,10);
 await dryTrackWalk(j,TRACK7,46.5,10);await dryTrackWalk(j,TRACK7,43.5,13);await dryTrackWalk(j,TRACK7,30.5,13);await hopToward(j.page,j,TRACK7,28.5,11);
 await dryTrackWalk(j,TRACK7,13.5,11);for(const f of [14,17,20,23,26,29,32,35,38,41,44,47])await dropTrack(j,TRACK7,f);
 await dryTrackWalk(j,TRACK7,23.5,48);
}
export async function sevenControlToRoof(j:TrackNative){
 await dryTrackWalk(j,TRACK7,18.5,48);await hopToward(j.page,j,TRACK7,16.5,47);await dryTrackWalk(j,TRACK7,13.5,47);
 for(const f of [44,41,38,35,32,29,26,23,20,17,14,11])await riseTrack(j,TRACK7,f);
 await dryTrackWalk(j,TRACK7,28.5,11);await dryTrackWalk(j,TRACK7,32.5,13);await dryTrackWalk(j,TRACK7,43.5,13);
 await hopToward(j.page,j,TRACK7,46.5,10);await dryTrackWalk(j,TRACK7,58.5,10);await dryTrackWalk(j,TRACK7,61.5,13);
 await dryTrackWalk(j,TRACK7,68.5,13);await hopToward(j.page,j,TRACK7,71.5,11);await dryTrackWalk(j,TRACK7,76.5,11);
 await riseTrack(j,TRACK7,9);await riseTrack(j,TRACK7,6);await hopToward(j.page,j,TRACK7,74.5,3);
}
export async function sevenToSix(j:TrackNative,stroke:Stroke=j.drive){
 await stroke([],3);await untilSeven(j,[J],s=>s.room===TRACK6,110,stroke,1);await stroke([],40);await j.stand(TRACK6,47);
}
export async function sixMouthReturn(j:TrackNative){
 await dryTrackWalk(j,TRACK6,81.5,47);for(const f of [44,41,38,35,32,29,26,23,20,17,14,11])await riseTrack(j,TRACK6,f);
 await dryTrackWalk(j,TRACK6,65.5,11);const h=continuousTrackKeys(j);
 await untilSeven(j,[L],s=>s.x<=57.5,100,h,1);await h([],2);await untilSeven(j,[],s=>s.ground&&s.f===16,100,h,1);
 await dryTrackWalk(j,TRACK6,46.5,16);await hopToward(j.page,j,TRACK6,46.5,14);await hopToward(j.page,j,TRACK6,43.5,12);
 await dryTrackWalk(j,TRACK6,38.5,12);await hopToward(j.page,j,TRACK6,36.5,10);await dryTrackWalk(j,TRACK6,30.5,10);
 await dryTrackWalk(j,TRACK6,28.5,12);await dryTrackWalk(j,TRACK6,20.5,12);
}
export async function aerialStart(j:TrackNative,stroke:Stroke){
 await sixFine(j,23.5,48,stroke);await stroke([],3);await stroke([U],1);await stroke([],2);
 expect((await trackSevenRead(j.page)).actor).toMatchObject({phase:'armed',wallJumps:0,earned:false});
}
export async function aerialSwap(j:TrackNative,stroke:Stroke,witness?:(n:string)=>Promise<unknown>){
 await aerialStart(j,stroke);await stroke([R,J],1);
 let s=await untilSeven(j,[R,J],q=>q.wallDir===1,45,stroke,1);
 expect(s).toMatchObject({ground:false,actor:{contactSides:[1],wallJumps:0}});if(witness)await witness('actual-right-wall');
 await stroke([R],1);await stroke([L,J],1);
 s=await untilSeven(j,[L,J],q=>q.wallDir===-1,55,stroke,1);
 expect(s).toMatchObject({ground:false,actor:{contactSides:[1,-1],wallJumps:1}});if(witness)await witness('actual-left-wall');
 await stroke([L],1);await stroke([R,J],1);
 expect((await trackSevenRead(j.page)).actor).toMatchObject({phase:'swap',wallJumps:2,contactSides:[1,-1]});
}
export async function aerialPogo(j:TrackNative,stroke:Stroke,witness?:(n:string)=>Promise<unknown>){
 let s=await untilSeven(j,[R,J],q=>q.x>=25.875&&q.vy>0,70,stroke,1);
 expect(s.ground).toBe(false);expect(s.actor).toMatchObject({wallJumps:2,strikeWitness:false});
 await stroke([R,D,A],1);s=await trackSevenRead(j.page);
 expect(s).toMatchObject({ground:false,vy:-5.2,actor:{phase:'bounce',strikeWitness:true,hookWitness:false}});
 if(witness)await witness('actual-native-pogo');return s;
}
export async function aerialRetry(j:TrackNative,stroke:Stroke){
 const before=await trackSevenRead(j.page);
 if(before.f!==48){
  await untilSeven(j,[L],s=>s.x<= (before.x>30?34.5:24.5),90,stroke,1);await stroke([],2);
  await untilSeven(j,[],s=>s.ground&&s.f===48,100,stroke,1);
 }
 await sixFine(j,23.5,48,stroke);const after=await trackSevenRead(j.page);
 expect(after.roomTime-before.roomTime).toBeLessThan(270);
 console.log('Actual aerial catch retry ticks',before.f,after.roomTime-before.roomTime);
}
export async function aerialFinish(j:TrackNative,stroke:Stroke,witness?:(n:string)=>Promise<unknown>){
 await stroke([R],3);let s=await trackSevenRead(j.page);
 expect(s).toMatchObject({ground:false,aim:[32.5,38.5]});expect(s.actor!.pogoRise).toBeGreaterThanOrEqual(4);
 await stroke([R,C],1);s=await trackSevenRead(j.page);
 expect(s).toMatchObject({state:'hook',target:[32.5,38.5],actor:{hookWitness:true}});
 if(witness)await witness('actual-native-hook');
 s=await untilSeven(j,[R],q=>q.state==='normal',60,stroke,1);
 expect(s).toMatchObject({ground:false,actor:{hookReleased:true}});expect(s.vy).toBe(-5);
 s=await untilSeven(j,[R],q=>q.ground&&q.vy>=0&&q.f===41,90,stroke,1);
 expect(s).toMatchObject({actor:{phase:'earned',earned:true,wallJumps:2,strikeWitness:true,hookWitness:true,hookReleased:true}});
 await stroke([],3);if(witness)await witness('actual-earned-far-flag');return s;
}
