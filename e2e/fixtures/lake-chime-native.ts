/** Card 191: actual lake archive roots and native dry/wet movement. */
import {expect,type Page,type TestInfo} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {T} from '../../src/engine/tilemap';
import {BIRD,CHIME,HORN,bootRigger,at,birdUpper,birdLower,birdRead,stripHistoricalKit} from './bird-native';
import type {BirdJourney} from './bird-native';
import {crown,threads,net,west} from './rigger-native';
import {BEACH,WHEEL,hornRiseLower,hornLower,echoRead} from './lake-horn-native';
import {netRaw,netWrites,watchNetWrites} from './high-net-native';
import {D,J,L,R,U} from './well-native';
import {hopToward} from './road-native';
export {BIRD,CHIME,HORN,BEACH,WHEEL,crown,threads,net,west,at,birdUpper,birdLower,birdRead,stripHistoricalKit,
 hornRiseLower,hornLower,echoRead,netRaw,netWrites,watchNetWrites,D,J,L,R,U,hopToward};
export const RIM='rim_mirror_road';
export const birdHistory=[threads,crown,BIRD],hornHistory=[threads,crown,BEACH,HORN];
export const oldKit=['swim','double'] satisfies SaveData['abilities'];
export type ChimeNative=BirdJourney;
type W=Window&{__game:Game};
type Rect=readonly[number,number,number,number];
type Trial={phase:string;settings:readonly[number,number];arrived:readonly boolean[];reflected:readonly boolean[];pulsePositions:readonly (readonly[number,number])[]};
export const safeChime={ground:true,hp:5,wet:false,air:600,deaths:0,clip:false};
export async function oldBird(page:Page,extra:Partial<SaveData>={}){
 const j=await bootRigger(page,{room:BIRD,saveId:BIRD,visited:birdHistory,abilities:oldKit,flags:{[net]:1,[west]:1},...extra});
 await j.boot();return j;
}
export async function oldHorn(page:Page,extra:Partial<SaveData>={}){
 const j=await bootRigger(page,{room:HORN,saveId:HORN,visited:hornHistory,abilities:oldKit,flags:{[net]:true as unknown as number,[west]:1},...extra});
 await j.boot();return j;
}
export async function oldChime(page:Page,extra:Partial<SaveData>={}){
 const j=await bootRigger(page,{room:CHIME,saveId:CHIME,visited:[...birdHistory,CHIME],abilities:oldKit,flags:{[net]:1,[west]:1},...extra});
 await j.boot();return j;
}
export function chimeRead(page:Page,rects:readonly Rect[]=[],render=false){
 return page.evaluate(({rects,render})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,h=p.player;
  if(render)g.render(1);
  const trial=p.ents.find(e=>'pulsePositions'in e&&'settings'in e&&'reflected'in e) as unknown as Trial|undefined;
  const gates=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
    [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active,physical:p.map.solidRect(e.x+1,e.y+1,e.w-2,e.h-2),
     overlaps:h.x<e.x+e.w&&h.x+h.body.w>e.x&&h.y<e.y+e.h&&h.bottom>e.y,
     allowed:'isOpen'in e?(e as unknown as {isOpen(p:Play):boolean}).isOpen(p):null}]:[]);
  return {room:p.def.id,roomTime:p.roomTime,x:h.cx/16,y:h.cy/16,f:h.bottom/16,hp:p.hp,ground:h.onGround,wet:h.inWater,wading:h.wading,
    swimming:h.swimming,air:h.air,deaths:p.save.deaths,clip:p.map.solidRect(h.x,h.y,h.body.w,h.body.h),vx:h.body.vx,vy:h.body.vy,state:h.state,
    abilities:[...p.save.abilities],flags:{...p.save.flags},coins:p.save.coins,collected:[...p.save.collected],bosses:[...p.save.bosses],
    heartShards:p.save.heartShards,light:p.light,lighting:p.lighting,saveId:p.save.saveId,visits:[...p.save.visited],shape:p.def.footprint?.join('/'),gates,
    actor:trial?{phase:trial.phase,settings:[...trial.settings],arrived:[...trial.arrived],reflected:[...trial.reflected],pulsePositions:trial.pulsePositions.map(([x,y])=>[x/16,y/16])}:null,
    tiles:rects.map(([x,y,w,h])=>Array.from({length:w*h},(_,i)=>p.map.get(x+i%w,y+Math.floor(i/w)))),
    preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null,
    toast:p.toast?.raw??p.toast?.text??null,modal:!!p.modal,sfx:g.settings.sfx,music:g.settings.music,
    stops:(p.def.ents??[]).filter(e=>e.type==='save').length};
 },{rects,render});
}
export type ChimeState=Awaited<ReturnType<typeof chimeRead>>;
export type Stroke=(keys:string[],n:number)=>Promise<unknown>;
export async function untilChime(j:ChimeNative,keys:string[],want:(s:ChimeState)=>boolean,limit:number,stroke:Stroke=j.drive){
 let s=await chimeRead(j.page);
 if(stroke===j.drive){
  for(const k of keys)await j.page.keyboard.down(k);
  try{for(let t=0;t<limit&&!want(s);t+=3){await j.drive([],3);s=await chimeRead(j.page);}}
  finally{for(const k of keys)await j.page.keyboard.up(k);}
 }else for(let t=0;t<limit&&!want(s);t+=3){await stroke(keys,3);s=await chimeRead(j.page);}
 expect(want(s),JSON.stringify(s)).toBe(true);return s;
}
export async function dryChimeWalk(j:ChimeNative,room:string,x:number,f:number){
 await j.walk(x,.22);await untilChime(j,[],s=>s.room===room&&s.ground&&s.f===f&&!s.wet,100);return j.stand(room,f);
}
export async function captureChime(j:ChimeNative,info:TestInfo,name:string,n=0){
 if(n)await j.page.evaluate(n=>{const g=(window as unknown as W).__game;for(let i=0;i<n;i++){g.update();g.render(1);}},n);
 await j.capture(info,name);
}
export const chimeInventory=(s:ChimeState)=>({abilities:s.abilities,coins:s.coins,collected:s.collected,bosses:s.bosses,
 heartShards:s.heartShards,light:s.light,flags:s.flags});
export const rawOpen=(r:Rect)=>Array(r[2]*r[3]).fill(T.EMPTY);
export const chimeGate=(r:Rect,closed:boolean)=>expect.objectContaining({flag:net,x:r[0],y:r[1],w:r[2],h:r[3],closed,physical:closed,allowed:!closed});
export async function setNetDiagnostic(page:Page,value:number|string|boolean){
 return page.evaluate(({key,value})=>{const p=(window as unknown as W).__game.scene as Play;p.save.flags[key]=value as number;return p.save.flags[key];},{key:net,value});
}
export async function freshChime(j:ChimeNative,keys:string[],n=1,settle=3,stroke:Stroke=j.drive){
 await stroke([],3);await stroke(keys,n);if(settle)await stroke([],settle);return chimeRead(j.page);
}
export async function dropChime(j:ChimeNative,room:string,f:number,stroke:Stroke=j.drive){
 await stroke([],3);await stroke([D,J],2);await untilChime(j,[],s=>s.room===room&&s.ground&&s.f===f,150,stroke);
 return j.stand(room,f);
}
export async function riseChime(j:ChimeNative,room:string,f:number,stroke:Stroke=j.drive){
 await stroke([],3);await stroke([J],3);await untilChime(j,[J],s=>s.room===room&&s.ground&&s.f===f,140,stroke);
 await stroke([],7);return j.stand(room,f);
}

export async function birdChimeRoof(j:ChimeNative){
 await birdUpper(j);await dryChimeWalk(j,BIRD,44.5,11);
 for(const f of [9,6,3])await riseChime(j,BIRD,f);
}
export async function birdFromChimeRoof(j:ChimeNative){
 await dryChimeWalk(j,BIRD,44.5,3);
 for(const f of [6,9,11])await dropChime(j,BIRD,f);
}
export async function hornChimeRoof(j:ChimeNative){
 await hornRiseLower(j);await dryChimeWalk(j,HORN,14.5,28);
 for(const f of [26,23,20])await riseChime(j,HORN,f);
}
export async function hornFromChimeRoof(j:ChimeNative){
 await dryChimeWalk(j,HORN,14.5,20);
 for(const f of [23,26,28])await dropChime(j,HORN,f);
}
export async function birdToChime(j:ChimeNative,stroke:Stroke=j.drive){
 await untilChime(j,[J],s=>s.room===CHIME,100,stroke);
 await untilChime(j,[],s=>s.room===CHIME&&s.ground&&s.f===47,120,stroke);return j.stand(CHIME,47);
}
export async function hornToChime(j:ChimeNative,stroke:Stroke=j.drive){
 await untilChime(j,[J],s=>s.room===CHIME,100,stroke);
 await untilChime(j,[],s=>s.room===CHIME&&s.ground&&s.f===47,120,stroke);return j.stand(CHIME,47);
}
export async function chimeToBird(j:ChimeNative,stroke:Stroke=j.drive){
 await dryChimeWalk(j,CHIME,104.5,47);
 await untilChime(j,[D,J],s=>s.room===BIRD,110,stroke);await stroke([],25);return j.stand(BIRD,3);
}
export async function chimeToHorn(j:ChimeNative,stroke:Stroke=j.drive){
 await dryChimeWalk(j,CHIME,164.5,47);
 await untilChime(j,[D,J],s=>s.room===HORN,110,stroke);await stroke([],25);return j.stand(HORN,20);
}

export async function chimeRiseUpper(j:ChimeNative){
 await dryChimeWalk(j,CHIME,104.5,47);
 for(const f of [44,41,38,35,32,29,26,23,20,17,14,11]){
  if(f===35)await dryChimeWalk(j,CHIME,108.5,38);
  if(f===23)await dryChimeWalk(j,CHIME,102.5,26);
  await hopToward(j.page,j,CHIME,f===35||f===32?108.5:f===23?102.5:104.5,f);
 }
}
export async function chimeDropLower(j:ChimeNative){
 await dryChimeWalk(j,CHIME,104.5,11);
 for(const f of [14,17,20,23,26,29,32,35,38,41,44,47]){
  if(f===23)await dryChimeWalk(j,CHIME,102.5,20);
  if(f===35)await dryChimeWalk(j,CHIME,108.5,32);
  await dropChime(j,CHIME,f);
  if(f===38)await dryChimeWalk(j,CHIME,104.5,38);
 }
}
export async function chimeEastTube(j:ChimeNative){
 await dryChimeWalk(j,CHIME,82.5,11);
}
export async function chimeWet(j:ChimeNative){
 const w=await untilChime(j,[],s=>s.room===CHIME&&s.ground&&s.f===15,100);
 expect(w).toMatchObject({hp:5,wet:true,wading:true,swimming:false,air:600,deaths:0,clip:false});
 return w;
}
async function verifyQuickRecovery(j:ChimeNative,begin:ChimeState){
 const end=await chimeRead(j.page);expect(end).toMatchObject({room:CHIME,f:11,...safeChime});
 expect(end.roomTime-begin.roomTime).toBeLessThan(320);
}
export async function chimeEastToReceiver(j:ChimeNative,witness?:(name:string)=>Promise<unknown>){
 await dryChimeWalk(j,CHIME,77.5,13);await untilChime(j,[L],s=>s.x<=73.5,100);
 const wet=await chimeWet(j);if(witness)await witness('191-actual-east-shallow-f15-full-air');
 await untilChime(j,[L],s=>s.x<=64.5,210);await hopToward(j.page,j,CHIME,62.5,13);await hopToward(j.page,j,CHIME,59.5,11);
 await dryChimeWalk(j,CHIME,57.5,11);await verifyQuickRecovery(j,wet);
}
export async function chimeReceiverToWest(j:ChimeNative,witness?:(name:string)=>Promise<unknown>){
 await untilChime(j,[L],s=>s.x<=50.5,110);const wet=await chimeWet(j);
 if(witness)await witness('191-actual-west-shallow-f15-full-air');
 await untilChime(j,[L],s=>s.x<=40.5,210);await hopToward(j.page,j,CHIME,38.5,13);await hopToward(j.page,j,CHIME,34.5,11);
 await dryChimeWalk(j,CHIME,33.5,11);await verifyQuickRecovery(j,wet);
}
export async function chimeWestToReceiver(j:ChimeNative){
 await dryChimeWalk(j,CHIME,38.5,13);await untilChime(j,[R],s=>s.x>=42.5,100);const wet=await chimeWet(j);
 await untilChime(j,[R],s=>s.x>=50.5,210);await hopToward(j.page,j,CHIME,52.5,13);await hopToward(j.page,j,CHIME,55.5,11);
 await dryChimeWalk(j,CHIME,57.5,11);await verifyQuickRecovery(j,wet);
}
export async function chimeReceiverToEast(j:ChimeNative){
 await untilChime(j,[R],s=>s.x>=65.5,110);const wet=await chimeWet(j);
 await untilChime(j,[R],s=>s.x>=75.5,210);await hopToward(j.page,j,CHIME,77.5,13);await hopToward(j.page,j,CHIME,81.5,11);
 await dryChimeWalk(j,CHIME,82.5,11);await verifyQuickRecovery(j,wet);
}
export const chimeInitial={phase:'idle',settings:[1,1],arrived:[],reflected:[],pulsePositions:[]};
export async function tuneChime(j:ChimeNative,expected:readonly[number,number],stroke:Stroke=j.drive){
 const s=await freshChime(j,[U],1,3,stroke);
 expect(s.actor).toMatchObject({phase:'idle',settings:[...expected],arrived:[],reflected:[]});
 return s;
}
export async function launchChime(j:ChimeNative,stroke:Stroke=j.drive){
 const s=await freshChime(j,[U],1,0,stroke);
 expect(s.actor).toMatchObject({phase:'outbound',arrived:[false,false],reflected:[false,false]});
 expect(s.actor?.pulsePositions).toHaveLength(2);
 return s;
}
