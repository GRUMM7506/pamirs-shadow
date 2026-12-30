/** Card 201: genuine old wind-carriage checkpoint and actual snow-sequence body/state. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {PamirTrackSnow} from '../../src/game/entities/pamir-track-snow';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {T} from '../../src/engine/tilemap';
import {bootRigger} from './rigger-native';
import {oldBosses,historic,oldHistory,oldFlags,isolateTrackKit,dryTrackWalk,hopToward,dropTrack,riseTrack,type TrackNative,type Stroke} from './pamir-track-native';
import {TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,TRACK8,TRACK9,TRACK10,ROPE,RIM,BEACON,BACK,D,R,L,J,U,A,C,oldTrackNine} from './pamir-track-nine-native';
export {TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,TRACK8,TRACK9,TRACK10,ROPE,RIM,BEACON,BACK,D,R,L,J,U,A,C,T};
export const SNOW='design:snow';
type W=Window&{__game:Game};
type Rect=readonly[number,number,number,number];
export async function oldTrackTen(page:Page,extra:Partial<SaveData>={}){
 const j=await bootRigger(page,{room:TRACK10,saveId:TRACK10,abilities:historic,bosses:oldBosses,visited:[...oldHistory,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,TRACK8,TRACK9,TRACK10],flags:oldFlags,...extra});
 await j.boot();return j;
}
export async function lawfulTrackNine(page:Page,trialKit=false){
 const j=await oldTrackNine(page);if(!trialKit)await isolateTrackKit(page,true);return j;
}
export function trackTenRead(page:Page,rects:readonly Rect[]=[],render=false){
 return page.evaluate(({rects,render,ROPE,RIM})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,h=p.player;
  if(render)g.render(1);
  const aim=h.aimAnchor(p),a=p.ents.find(e=>'completedBands'in e) as PamirTrackSnow|undefined;
  const gates=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
   [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active,physical:p.map.solidRect(e.x+1,e.y+1,e.w-2,e.h-2),
     overlaps:h.x<e.x+e.w&&h.x+h.body.w>e.x&&h.y<e.y+e.h&&h.bottom>e.y,
     allowed:'isOpen'in e?(e as unknown as {isOpen(p:Play):boolean}).isOpen(p):null}]:[]);
  return {snowPattern:p.snowPattern,actor:a?{phase:a.phase,completedBands:a.completedBands,strikeWitness:a.strikeWitness,firstReleased:a.firstReleased,secondReleased:a.secondReleased,secondWitness:a.secondWitness,doubleX:a.doubleX,released:a.released}:null,room:p.def.id,roomTime:p.roomTime,time:p.time,x:h.cx/16,y:h.cy/16,f:h.bottom/16,hp:p.hp,ground:h.onGround,wet:h.inWater,air:h.air,
   slot:p.slot,saveRoom:p.save.room,ngPlus:p.save.ngPlus,deaths:p.save.deaths,clip:p.map.solidRect(h.x,h.y,h.body.w,h.body.h),vx:h.body.vx,vy:h.body.vy,state:h.state,wallDir:h.wallDir,
   target:h.hookTarget?[h.hookTarget.x/16,h.hookTarget.y/16]:null,aim:aim?[aim.x/16,aim.y/16]:null,hookT:h.hookT,
   abilities:[...p.save.abilities],flags:{...p.save.flags},coins:p.save.coins,collected:[...p.save.collected],bosses:[...p.save.bosses],
   heartShards:p.save.heartShards,light:p.light,lighting:p.lighting,saveId:p.save.saveId,visits:[...p.save.visited],shape:p.def.footprint?.join('/'),gates,
   tiles:rects.map(([x,y,w,h])=>Array.from({length:w*h},(_,i)=>p.map.get(x+i%w,y+Math.floor(i/w)))),
   preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null,
   toast:p.toast?.raw??p.toast?.text??null,modal:!!p.modal,stops:(p.def.ents??[]).filter(e=>e.type==='save').length,
   anchors:p.anchors().map(a=>[a.x/16,a.y/16,a.active]),futureMarkerEntities:p.ents.filter(e=>'to'in e&&(e.to===ROPE||e.to===RIM)).length,
   futureMarkers:p.ents.filter(e=>'to'in e&&(e.to===ROPE||e.to===RIM)&&(e as unknown as {available?:(p:Play)=>boolean}).available?.(p)!==false).length};
 },{rects,render,ROPE,RIM});
}
export type TrackTenState=Awaited<ReturnType<typeof trackTenRead>>;
export async function untilTen(j:TrackNative,keys:string[],want:(s:TrackTenState)=>boolean,limit:number,stroke:Stroke=j.drive,step=3){
 let s=await trackTenRead(j.page);
 if(stroke===j.drive){
  for(const k of keys)await j.page.keyboard.down(k);
  try{for(let t=0;t<limit&&!want(s);t+=step){await j.drive([],step);s=await trackTenRead(j.page);}}
  finally{for(const k of keys)await j.page.keyboard.up(k);}
 }else for(let t=0;t<limit&&!want(s);t+=step){await stroke(keys,step);s=await trackTenRead(j.page);}
 expect(want(s),JSON.stringify(s)).toBe(true);return s;
}
export const tenInventory=(s:TrackTenState)=>({abilities:s.abilities,coins:s.coins,collected:s.collected,bosses:s.bosses,heartShards:s.heartShards,light:s.light,flags:s.flags});




export async function nineToTenRoof(j:TrackNative){
 await dryTrackWalk(j,TRACK9,26.5,45);await dryTrackWalk(j,TRACK9,20.5,45);await hopToward(j.page,j,TRACK9,16.5,44);
 await dryTrackWalk(j,TRACK9,15.5,44);for(const f of [41,38,35,32,29,26,23,20,17,14,11])await riseTrack(j,TRACK9,f);
 await dryTrackWalk(j,TRACK9,16.5,11);for(const f of [9,6])await riseTrack(j,TRACK9,f);await hopToward(j.page,j,TRACK9,14.5,3);
}
export async function nineRoofReturn(j:TrackNative){
 for(const f of [6,9,11])await dropTrack(j,TRACK9,f);
 await dryTrackWalk(j,TRACK9,15.5,11);for(const f of [14,17,20,23,26,29,32,35,38,41,44])await dropTrack(j,TRACK9,f);
 await dryTrackWalk(j,TRACK9,26.5,45);
}
export async function nineToTen(j:TrackNative,stroke:Stroke=j.drive){
 await stroke([],3);await untilTen(j,[J],s=>s.room===TRACK10,110,stroke,1);await stroke([],40);await j.stand(TRACK10,49);
}
export async function tenToNine(j:TrackNative,stroke:Stroke=j.drive){
 await stroke([],3);await stroke([D,J],2);await untilTen(j,[],s=>s.room===TRACK9,110,stroke,1);await stroke([],40);await j.stand(TRACK9,3);
}
/** Durable audit: read real persisted slot immediately, and capture ordinary current Play save checkpoint. */
export async function snowSlot(page:Page){
 return page.evaluate(()=>{
  const p=(window as unknown as W).__game.scene as Play,raw=localStorage.getItem('expedition4:pamir_shadow_slot_0');
  return {raw,json:raw?JSON.parse(raw) as SaveData:null,slot:p.slot,disposable:p.disposablePreview,save:JSON.parse(JSON.stringify(p.save)) as SaveData,
   other:[localStorage.getItem('expedition4:pamir_shadow_slot_1'),localStorage.getItem('expedition4:pamir_shadow_slot_2')]};
 });
}

export async function tenControl(j:TrackNative){
 await dryTrackWalk(j,TRACK10,47.5,49);await dryTrackWalk(j,TRACK10,32.5,49);await hopToward(j.page,j,TRACK10,32.5,47);await hopToward(j.page,j,TRACK10,32.5,44);await dryTrackWalk(j,TRACK10,35.5,45);
}
export async function tenBottom(j:TrackNative){
 await dryTrackWalk(j,TRACK10,35.5,45);await hopToward(j.page,j,TRACK10,33.5,44);
 for(const f of [47,49])await dropTrack(j,TRACK10,f);await dryTrackWalk(j,TRACK10,44.5,49);
}

export const snowInitial={phase:'idle',completedBands:0,strikeWitness:false,firstReleased:false,secondReleased:false,secondWitness:false,released:false};
export async function snowArm(j:TrackNative,h:Stroke){
 await h([],3);await h([U],1);await h([],2);
 expect((await trackTenRead(j.page)).actor).toMatchObject({phase:'armed',completedBands:0});
}
export async function snowPogo(j:TrackNative,h:Stroke,hold=11){
 await untilTen(j,[R],s=>s.x>=38.5,100,h,1);await h([R,J],1+hold);
 await untilTen(j,[R],s=>s.x*16+12>42*16&&s.f*16>=45*16-20&&s.f*16<=45*16-6&&s.vy>0,80,h,1);
 await h([R,D,A],1);expect(await trackTenRead(j.page)).toMatchObject({vy:-5.2,actor:{phase:'bounce'}});
}
export async function snowFirst(j:TrackNative,h:Stroke){
 await h([R,C],1);
 expect(await trackTenRead(j.page)).toMatchObject({state:'hook',target:[53.5,38.5]});
 await untilTen(j,[R],s=>s.state==='normal',60,h,1);
 expect(await trackTenRead(j.page)).toMatchObject({actor:{firstReleased:true},vy:-5});
}
export async function snowSecond(j:TrackNative,h:Stroke){
 await untilTen(j,[R],s=>s.vy>0&&s.aim?.[0]===62.5,60,h,1);
 await h([R,C],1);expect(await trackTenRead(j.page)).toMatchObject({state:'hook',target:[62.5,39.5]});
 await untilTen(j,[R],s=>s.state==='normal',60,h,1);
 expect(await trackTenRead(j.page)).toMatchObject({actor:{secondReleased:true}});
}
export async function snowDouble(j:TrackNative,h:Stroke,delay=20){
 await untilTen(j,[R],s=>s.x>=70.5,100,h,1);await h([R,J],1+delay);await h([R],1);await h([R,J],1);
}
