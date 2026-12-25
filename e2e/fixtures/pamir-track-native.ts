/** Card 192: native old Watch Rear Continue, strict owned Hook and Leopard paths. */
import {expect,type Page,type TestInfo} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {T} from '../../src/engine/tilemap';
import {bootRigger,routeProof,net,west,floatReceipt} from './rigger-native';
import {netRaw,netWrites,watchNetWrites} from './high-net-native';
import {hopToward} from './road-native';
import {D,J,L,R,U} from './well-native';
export {D,J,L,R,U,hopToward,netRaw,netWrites,watchNetWrites,net,west,floatReceipt};
export const BACK='p_back',TRACK='p_track_01',BOWL='p_bowl',TURN='p_turn',BEACON='p_star_beacon',TRACK2='p_track_02',ROPE='p_rope';
export const BOSS='boss:leopard',HOOK='ab:hook';
export const oldBosses=['nahang','bronze','dark','leopard'];
export const historic=['dash','wall','pogo','light','swim','double','hook'] satisfies SaveData['abilities'];
export const oldHistory=['l_cave','r_sogd_names','p_whistle',BOWL,BACK];
export const oldFlags={...routeProof,[net]:1,[west]:1};
export type TrackNative=Awaited<ReturnType<typeof bootRigger>>;
type W=Window&{__game:Game};
type Rect=readonly[number,number,number,number];
type Trial={phase:string;sledX:number;direction:number;progress:number;rideDistance:number;released:boolean;deckOpen:boolean;windowOpen:boolean;
 sled:{x:number;y:number;w:number;active:boolean;oneWay:boolean;dx:number};deck:{x:number;y:number;w:number;active:boolean;oneWay:boolean}};
export const safeTrack={ground:true,hp:5,wet:false,air:600,deaths:0,clip:false};
export async function oldRear(page:Page,extra:Partial<SaveData>={}){
 const j=await bootRigger(page,{room:BACK,saveId:BACK,abilities:historic,bosses:oldBosses,visited:oldHistory,flags:oldFlags,...extra});
 await j.boot();return j;
}
export async function oldTrack(page:Page,extra:Partial<SaveData>={}){
 const j=await bootRigger(page,{room:TRACK,saveId:TRACK,abilities:historic,bosses:oldBosses,visited:[...oldHistory,TRACK],flags:oldFlags,...extra});
 await j.boot();return j;
}
export function trackRead(page:Page,rects:readonly Rect[]=[],render=false){
 return page.evaluate(({rects,render,ROPE})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,h=p.player;
  if(render)g.render(1);
  const trial=p.ents.find(e=>'sledX'in e&&'deckOpen'in e&&'windowOpen'in e) as unknown as Trial|undefined;
  const gates=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
   [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active,physical:p.map.solidRect(e.x+1,e.y+1,e.w-2,e.h-2),
     overlaps:h.x<e.x+e.w&&h.x+h.body.w>e.x&&h.y<e.y+e.h&&h.bottom>e.y,
     allowed:'isOpen'in e?(e as unknown as {isOpen(p:Play):boolean}).isOpen(p):null}]:[]);
  return {room:p.def.id,roomTime:p.roomTime,x:h.cx/16,y:h.cy/16,f:h.bottom/16,hp:p.hp,ground:h.onGround,wet:h.inWater,air:h.air,
   deaths:p.save.deaths,clip:p.map.solidRect(h.x,h.y,h.body.w,h.body.h),vx:h.body.vx,vy:h.body.vy,state:h.state,
   abilities:[...p.save.abilities],flags:{...p.save.flags},coins:p.save.coins,collected:[...p.save.collected],bosses:[...p.save.bosses],
   heartShards:p.save.heartShards,light:p.light,lighting:p.lighting,saveId:p.save.saveId,visits:[...p.save.visited],shape:p.def.footprint?.join('/'),gates,
   actor:trial?{phase:trial.phase,sledX:trial.sledX/16,direction:trial.direction,progress:trial.progress,rideDistance:trial.rideDistance/16,
    released:trial.released,deckOpen:trial.deckOpen,windowOpen:trial.windowOpen,
    sled:{x:trial.sled.x/16,f:trial.sled.y/16,w:trial.sled.w/16,active:trial.sled.active,oneWay:trial.sled.oneWay,dx:trial.sled.dx,
     riding:h.onGround&&h.bottom===trial.sled.y&&h.x+h.body.w>trial.sled.x&&h.x<trial.sled.x+trial.sled.w},
    deck:{x:trial.deck.x/16,f:trial.deck.y/16,w:trial.deck.w/16,active:trial.deck.active,oneWay:trial.deck.oneWay,
     riding:h.onGround&&h.bottom===trial.deck.y&&h.x+h.body.w>trial.deck.x&&h.x<trial.deck.x+trial.deck.w}}:null,
   tiles:rects.map(([x,y,w,h])=>Array.from({length:w*h},(_,i)=>p.map.get(x+i%w,y+Math.floor(i/w)))),
   preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null,
   toast:p.toast?.raw??p.toast?.text??null,modal:!!p.modal,stops:(p.def.ents??[]).filter(e=>e.type==='save').length,
   futureMarkerEntities:p.ents.filter(e=>'to'in e&&e.to===ROPE).length,
   futureMarkers:p.ents.filter(e=>'to'in e&&e.to===ROPE&&(e as unknown as {available?:(p:Play)=>boolean}).available?.(p)!==false).length};
 },{rects,render,ROPE});
}
export type TrackState=Awaited<ReturnType<typeof trackRead>>;
export type Stroke=(keys:string[],n:number)=>Promise<unknown>;
export async function untilTrack(j:TrackNative,keys:string[],want:(s:TrackState)=>boolean,limit:number,stroke:Stroke=j.drive,step=3){
 let s=await trackRead(j.page);
 if(stroke===j.drive){
  for(const k of keys)await j.page.keyboard.down(k);
  try{for(let t=0;t<limit&&!want(s);t+=step){await j.drive([],step);s=await trackRead(j.page);}}
  finally{for(const k of keys)await j.page.keyboard.up(k);}
 }else for(let t=0;t<limit&&!want(s);t+=step){await stroke(keys,step);s=await trackRead(j.page);}
 expect(want(s),JSON.stringify(s)).toBe(true);return s;
}
export async function dryTrackWalk(j:TrackNative,room:string,x:number,f:number){
 await j.walk(x,.22);await untilTrack(j,[],s=>s.room===room&&s.ground&&s.f===f&&!s.wet,120);return j.stand(room,f);
}
export async function captureTrack(j:TrackNative,info:TestInfo,name:string,n=0){
 if(n)await j.page.evaluate(n=>{const g=(window as unknown as W).__game;for(let i=0;i<n;i++){g.update();g.render(1);}},n);
 await j.capture(info,name);
}
export const trackInventory=(s:TrackState)=>({abilities:s.abilities,coins:s.coins,collected:s.collected,bosses:s.bosses,
 heartShards:s.heartShards,light:s.light,flags:s.flags});
export const rawOpen=(r:Rect)=>Array(r[2]*r[3]).fill(T.EMPTY);
export const trackGate=(r:Rect,closed:boolean)=>expect.objectContaining({flag:'all:ab:hook,boss:leopard',x:r[0],y:r[1],w:r[2],h:r[3],closed,physical:closed,allowed:!closed});
export const ropeGate=(r:Rect,closed:boolean)=>expect.objectContaining({flag:'all:ab:hook,boss:leopard,design:snow',x:r[0],y:r[1],w:r[2],h:r[3],closed,physical:closed,allowed:!closed});
export async function freshTrack(j:TrackNative,keys:string[],n=1,settle=3,stroke:Stroke=j.drive){
 await stroke([],3);await stroke(keys,n);if(settle)await stroke([],settle);return trackRead(j.page);
}
export async function dropTrack(j:TrackNative,room:string,f:number,stroke:Stroke=j.drive){
 await stroke([],3);await stroke([D,J],2);await untilTrack(j,[],s=>s.room===room&&s.ground&&s.f===f,150,stroke);
 return j.stand(room,f);
}
export async function riseTrack(j:TrackNative,room:string,f:number,stroke:Stroke=j.drive){
 await stroke([],3);await stroke([J],3);await untilTrack(j,[J],s=>s.room===room&&s.ground&&s.f===f,140,stroke);
 await stroke([],7);return j.stand(room,f);
}
/** Diagnostic only after legal old Continue. Does not set body, actor or proof. */
export async function isolateTrackKit(page:Page,keepHook=true){
 return page.evaluate(keepHook=>{const p=(window as unknown as W).__game.scene as Play;p.save.abilities=keepHook?['hook']:[];return [...p.save.abilities];},keepHook);
}
export async function revokeTrackProof(page:Page,missing:'hook'|'leopard'){
 return page.evaluate(({missing,HOOK,BOSS})=>{
  const p=(window as unknown as W).__game.scene as Play;
  if(missing==='hook'){p.save.abilities=p.save.abilities.filter(a=>a!=='hook');p.save.flags[HOOK]=1;}
  else{p.save.bosses=p.save.bosses.filter(b=>b!=='leopard');p.save.flags[BOSS]='1' as unknown as number;}
  return {abilities:p.save.abilities,bosses:p.save.bosses,flags:p.save.flags};
 },{missing,HOOK,BOSS});
}
export async function restoreTrackProof(page:Page,missing:'hook'|'leopard'){
 return page.evaluate(({missing,BOSS})=>{
  const p=(window as unknown as W).__game.scene as Play;
  if(missing==='hook'){if(!p.save.abilities.includes('hook'))p.save.abilities.push('hook');delete p.save.flags['ab:hook'];}
  else{if(!p.save.bosses.includes('leopard'))p.save.bosses.push('leopard');p.save.flags[BOSS]=1;}
  return true;
 },{missing,BOSS});
}

/** Actual new approach is carved separately from the historic north descent. */
export async function rearTrackApproach(j:TrackNative){
 await j.stand(BACK,11);await j.walk(20.5,.22);await untilTrack(j,[],s=>s.ground&&s.f===16,100);
 await dryTrackWalk(j,BACK,42.5,16);await dryTrackWalk(j,BACK,43.5,16);await hopToward(j.page,j,BACK,46.5,13);
 await dryTrackWalk(j,BACK,60.5,13);await dryTrackWalk(j,BACK,65.5,16);await dryTrackWalk(j,BACK,81.5,16);await hopToward(j.page,j,BACK,84.5,13);
 await dryTrackWalk(j,BACK,95.5,13);await hopToward(j.page,j,BACK,98.5,11);
 await dryTrackWalk(j,BACK,108.5,11);
 for(const f of [14,17,20,23,26,28])await dropTrack(j,BACK,f);
 await dryTrackWalk(j,BACK,115.5,28);
}
export async function rearTrackReturn(j:TrackNative){
 await dryTrackWalk(j,BACK,108.5,28);
 for(const f of [26,23,20,17,14,11])await riseTrack(j,BACK,f);
 await dryTrackWalk(j,BACK,96.5,13);await dryTrackWalk(j,BACK,82.5,16);await dryTrackWalk(j,BACK,63.5,16);
 await hopToward(j.page,j,BACK,61.5,13);
 await dryTrackWalk(j,BACK,45.5,13);await dryTrackWalk(j,BACK,42.5,16);await dryTrackWalk(j,BACK,24.5,16);
 await hopToward(j.page,j,BACK,22.5,13);await hopToward(j.page,j,BACK,17.5,11);await dryTrackWalk(j,BACK,5.5,11);
}
export async function rearToTrack(j:TrackNative,stroke:Stroke=j.drive){
 await untilTrack(j,[R],s=>s.room===TRACK,120,stroke);await stroke([],25);return j.stand(TRACK,11);
}
export async function trackToRear(j:TrackNative,stroke:Stroke=j.drive){
 await dryTrackWalk(j,TRACK,4.5,11);await untilTrack(j,[L],s=>s.room===BACK,120,stroke);await stroke([],25);return j.stand(BACK,28);
}

export const trackInitial={phase:'idle',sledX:19,direction:1,rideDistance:0,released:false,deckOpen:false,windowOpen:false};
export async function trackLookout(j:TrackNative){
 await dryTrackWalk(j,TRACK,29.5,11);await hopToward(j.page,j,TRACK,32.5,8);await dryTrackWalk(j,TRACK,44.5,8);
}
export async function fromTrackLookout(j:TrackNative){
 await dryTrackWalk(j,TRACK,29.5,11);
}
export async function trackToLaunch(j:TrackNative){
 await dryTrackWalk(j,TRACK,13.5,11);
 for(const f of [14,17,20,23,26,29,32,35,38,41,43])await dropTrack(j,TRACK,f);
 await dryTrackWalk(j,TRACK,17.5,43);
}
export async function trackLaunchToUpper(j:TrackNative){
 await dryTrackWalk(j,TRACK,13.5,43);
 for(const f of [41,38,35,32,29,26,23,20,17,14,11])await riseTrack(j,TRACK,f);
}
export async function startSled(j:TrackNative,stroke:Stroke=j.drive){
 await stroke([],3);await stroke([U],1);await stroke([],2);
 const s=await trackRead(j.page);expect(s.actor).toMatchObject({phase:'ready',sledX:19,rideDistance:0,deckOpen:false});
 return s;
}
export async function boardSled(j:TrackNative,stroke:Stroke=j.drive,relative=46){
 await untilTrack(j,[R],s=>s.actor?.phase==='outbound'&&s.actor.sled.riding===true,90,stroke,1);
 await untilTrack(j,[R],s=>s.actor!==null&&(s.x-s.actor.sledX)*16>=relative,70,stroke,1);
 if(relative===46)await stroke([],1);
 expect(await trackRead(j.page)).toMatchObject({room:TRACK,f:43,...safeTrack,actor:{sled:{active:true,oneWay:true,riding:true}}});
}
export async function trackNetRecover(j:TrackNative){
 return trackNetRecoverTouch(j,continuousTrackKeys(j));
}
export async function trackNetRecoverTouch(j:TrackNative,stroke:Stroke){
 const begin=await trackRead(j.page);expect(begin).toMatchObject({room:TRACK,f:48,...safeTrack});
 await untilTrack(j,[L],s=>s.x<=25.8,200,stroke,1);await stroke([],8);
 expect(await trackRead(j.page)).toMatchObject({room:TRACK,f:48,...safeTrack});
 for(const [x,f] of [[21.5,46],[17.5,43]]){
  await stroke([],1);await untilTrack(j,[L,J],s=>s.x<=x+.25,100,stroke,1);
  await untilTrack(j,[J],s=>s.room===TRACK&&s.ground&&s.f===f,120,stroke);
  await stroke([],8);
 }
 const landing=await trackRead(j.page);expect(landing).toMatchObject({room:TRACK,f:43,...safeTrack,actor:{deckOpen:false}});
 // The real new Rope hatch uses x13..16 one-way at f43; a safe retry
 // can land one tile left of the old hard winch support (x17).
 // Move to the actual hard grounded control before a fresh Up.
 const support=(await trackRead(j.page,[[Math.floor(landing.x),43,1,1]])).tiles[0]![0];
 for(let t=0;t<100;t++){
  const s=await trackRead(j.page),dx=17.5-s.x;
  if(Math.abs(dx)<=.20&&Math.abs(s.vx)<=.45){await stroke([],3);break;}
  await stroke(dx>.16?[R]:dx<-.16?[L]:[],1);
 }
 const after=await trackRead(j.page,[[17,43,1,1]]);
 expect(after).toMatchObject({room:TRACK,f:43,...safeTrack,actor:{deckOpen:false}});expect(Math.floor(after.x)).toBe(17);
 expect(after.tiles).toEqual([[T.SOLID]]);expect(after.roomTime-begin.roomTime).toBeLessThan(300);
 console.log('Actual old sled retry hard control',JSON.stringify({landingX:landing.x,support,alignedX:after.x,f:after.f,ticks:after.roomTime-begin.roomTime}));
 await untilTrack(j,[],s=>s.actor?.phase==='idle',180,stroke);
}
export async function releaseSled(j:TrackNative,stroke:Stroke=j.drive){
 const before=await trackRead(j.page);expect(before.actor?.sled.riding).toBe(true);
 await stroke([R,J],1);return trackRead(j.page);
}
export function continuousTrackKeys(j:TrackNative):Stroke{
 const held=new Set<string>();
 return async(keys,n)=>{
  for(const k of [...held])if(!keys.includes(k)){await j.page.keyboard.up(k);held.delete(k);}
  for(const k of keys)if(!held.has(k)){await j.page.keyboard.down(k);held.add(k);}
  await j.drive([],n);
 };
}
export async function sledFalseRelease(j:TrackNative,stroke:Stroke=continuousTrackKeys(j)){
 const before=await trackRead(j.page);expect(before.actor?.sled.riding).toBe(true);expect(before.actor?.windowOpen).toBe(false);
 await stroke([R,J],1);const failed=await trackRead(j.page);
 expect(failed.actor).toMatchObject({released:false,deckOpen:false});
 expect(failed.toast).toMatch(/Too early|already coming back/);
 await stroke([R,J],27);
 const caught=await untilTrack(j,[L],s=>s.room===TRACK&&s.f===48&&s.ground,160,stroke);
 expect(caught).toMatchObject({room:TRACK,f:48,...safeTrack,actor:{released:false,deckOpen:false}});
 await stroke([],1);return caught;
}
export async function sledWindow(j:TrackNative,stroke:Stroke=j.drive){
 await untilTrack(j,[],s=>s.x>=31.5&&s.actor?.sled.riding===true,120,stroke,1);
 await stroke([R],3);const s=await trackRead(j.page);
 expect(s.actor).toMatchObject({phase:'window',direction:1,deckOpen:false,released:false,sled:{dx:5,riding:true}});
 expect(s.actor!.rideDistance).toBeGreaterThanOrEqual(6);return s;
}
export async function sledLandMarker(j:TrackNative,stroke:Stroke=continuousTrackKeys(j),witness?:(name:string)=>Promise<unknown>){
 const leap=await releaseSled(j,stroke);
 expect(leap).toMatchObject({room:TRACK,actor:{released:true,deckOpen:false}});
 expect(leap.vy).toBeLessThan(0);expect(leap.f).toBeLessThan(43);
 await stroke([R,J],2);expect(await trackRead(j.page)).toMatchObject({room:TRACK,ground:false,actor:{released:true,deckOpen:false}});
 if(witness)await witness('192-actual-fresh-release-before-turn-airborne-no-deck');
 await untilTrack(j,[R,J],s=>s.x>=42.5&&s.room===TRACK,90,stroke);
 await stroke([],2);await untilTrack(j,[],s=>s.room===TRACK&&s.ground&&s.f===40,100,stroke);
 const land=await trackRead(j.page);expect(land).toMatchObject({room:TRACK,f:40,...safeTrack,actor:{phase:'open',released:true,deckOpen:true,deck:{active:true,oneWay:true}}});
 return land;
}
export async function readTrackMarker(j:TrackNative,stroke:Stroke=j.drive,witness?:(name:string)=>Promise<unknown>){
 await untilTrack(j,[R],s=>s.x>=48.5,95,stroke);await stroke([],6);
 const deck=await trackRead(j.page);expect(deck).toMatchObject({room:TRACK,f:40,...safeTrack,actor:{deck:{active:true,oneWay:true,riding:true}}});
 if(witness)await witness('192-actual-opened-deck-support-grounded');
 await untilTrack(j,[R],s=>s.x>=54.5,75,stroke);await stroke([],8);
 const s=await freshTrack(j,[U],1,8,stroke);
 expect(s).toMatchObject({room:TRACK,f:40,...safeTrack,actor:{phase:'open',deckOpen:true}});
 expect(s.toast).toContain('returning sled never travelled empty');return s;
}
export async function markReturnLaunch(j:TrackNative){
 await untilTrack(j,[L],s=>s.x<=39.5,180);await untilTrack(j,[],s=>s.room===TRACK&&s.ground&&s.f===48,100);
 await dryTrackWalk(j,TRACK,25.5,48);await hopToward(j.page,j,TRACK,21.5,46);await hopToward(j.page,j,TRACK,17.5,43);await j.stand(TRACK,43);
}
