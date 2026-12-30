/** Card 179: live legal old Continue and actual keyboard/contact routes. */
import {expect,type Page} from '@playwright/test';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {frameBoot,oldHall,frame,hall,keep,purse} from './under-frame-native';
import {chalkOldBoot,retake,chalk,D,J,L,R,U} from './under-retake-native';
import {chalkLower,chalkMiss,chalkRetry,chalkRead} from './under-chalk-native';
import {waves,completed} from './under-waves-native';
import {stepDown,straightUp} from './measure-native';
import {hopToward} from './road-native';
import type {HallNative} from './under-hall-native';

export {waves,retake,chalk,frame,hall,keep,purse,completed,D,J,L,R,U,chalkLower,chalkMiss,chalkRetry,chalkRead};
export const cut='x_cut';
export const safe={ground:true,hp:5,deaths:0,wet:false,air:600,clip:false};
export const positions={stations:[115.5,90.5,50.5],choice:20.5,cue:45.5,roof:74.5,shaft:14.5} as const;
export async function oldWaves(page:Page,extra:Partial<SaveData>={},lang:Lang='en'){
 return frameBoot(page,{room:waves,saveId:waves,visited:[...oldHall.visited,frame,chalk,retake,waves],...extra},lang);
}
export async function oldChalk(page:Page,extra:Partial<SaveData>={}){
 return chalkOldBoot(page,['double'],extra);
}
export async function oldCut(page:Page,from:'waves'|'chalk'='waves',extra:Partial<SaveData>={},lang:Lang='en'){
 const visited=from==='waves'?[...oldHall.visited,frame,chalk,retake,waves,cut]:[...oldHall.visited,frame,chalk,cut];
 return frameBoot(page,{room:cut,saveId:cut,visited,...extra},lang);
}
type Actor={playing:number|null;tick:number;seen:boolean[];choosing:boolean;solved:boolean;heroVisible:boolean;visibleSteps:readonly number[];reviewing:number|null;cueVisible(p:Play):boolean};
type W=Window&{__game:Game};
export function cutRead(page:Page){
 return page.evaluate(({T,cut,waves,chalk,completed})=>{
  const p=(window as unknown as W).__game.scene as Play,z=p.player;
  const actor=p.ents.find(e=>'playing'in e&&'tick'in e&&'seen'in e&&'choosing'in e&&'solved'in e) as unknown as Actor|undefined;
  const rock=(x:number,y:number,w:number,h:number)=>Array.from({length:w*h},(_,i)=>p.map.get(x+i%w,y+Math.floor(i/w))).every(c=>c===T.SOLID);
  const gates=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
    [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active,physical:p.map.solidRect(e.x+1,e.y+1,e.w-2,e.h-2)}]:[]);
  return {room:p.def.id,x:z.cx/16,f:z.bottom/16,ground:z.onGround,wet:z.inWater,air:z.air,hp:p.hp,deaths:p.save.deaths,clip:p.map.solidRect(z.x,z.y,z.body.w,z.body.h),
   mode:z.state,double:z.doubleAvail,velocity:z.body.vx,coins:p.save.coins,collected:[...p.save.collected],flags:{...p.save.flags},bosses:[...p.save.bosses],abilities:[...p.save.abilities],amulets:[...p.save.amulets],light:p.light,
   visits:[...p.save.visited],saveId:p.save.saveId,saveRoom:p.save.room,stops:p.ents.filter(e=>'saveId'in e&&'sitting'in e).length,
   waveProof:p.save.flags[completed]??0,gates,
   frame:p.def.id===cut?p.def.footprint?.join('/'):null,
   future:p.def.id===cut?[rock(0,6,1,5),rock(73,16,4,1)]:null,
   chalkNet:p.def.id===chalk?Array.from({length:5},(_,i)=>p.map.get(72+i,32)):null,
   cutDoor:p.def.id===cut?[rock(149,6,1,5),rock(73,0,4,1)]:p.def.id===waves?[rock(0,6,1,5)]:p.def.id===chalk?[rock(73,33,4,1)]:null,
   actor:actor?{playing:actor.playing,tick:actor.tick,seen:[...actor.seen],choosing:actor.choosing,solved:actor.solved,heroVisible:actor.heroVisible,visibleSteps:[...actor.visibleSteps],reviewing:actor.reviewing,cue:actor.cueVisible(p)}:null,
   compare:p.modal&&'selected'in p.modal&&'feedback'in p.modal?{selected:p.modal.selected,feedback:p.modal.feedback}:null,
   toast:p.toast?.raw??p.toast?.text??null,modal:!!p.modal,boss:!!p.bossActive,locked:p.lockedDoors,
   preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null};
 },{cut,waves,chalk,T,completed});
}
export async function fromWaves(j:HallNative){
 await j.walk(2.5,.22);await j.stand(waves,11);
 await j.through([L],cut,80);await j.drive([],20);await j.stand(cut,11);
}
export async function toWaves(j:HallNative){
 await j.walk(147.5,.22);await j.stand(cut,11);
 await j.through([R],waves,80);await j.drive([],20);await j.stand(waves,11);
}
export async function fromChalk(j:HallNative){
 await chalkLower(j);await chalkMiss(j);await j.walk(74.5,.22);await j.stand(chalk,32);
 await j.through([D,J],cut,100);await j.drive([],25);await j.stand(cut,3);
}
export async function downRoof(j:HallNative){
 await j.walk(positions.roof,.22);
 for(const f of [7,11])await stepDown(j,cut,f);
}
export async function liftDouble(j:HallNative,f:number){
 await j.drive([],2);
 await j.drive([J],17);await j.drive([],1);
 await j.page.keyboard.down(J);
 try{
  const before=(await cutRead(j.page)).double;
  await j.drive([],1);
  expect(before).toBe(true);expect((await cutRead(j.page)).double).toBe(false);
  await j.drive([],19);
 }finally{await j.page.keyboard.up(J);}
 await j.drive([],45);await j.stand(cut,f);
}
export async function toChalk(j:HallNative){
 await j.walk(positions.roof,.22);await j.stand(cut,11);
 for(const f of [7,3])await liftDouble(j,f);
 await j.through([J],chalk,70);await j.drive([],30);await j.stand(chalk,32);
}
export async function acrossDip(j:HallNative,east:boolean,miss=false){
 await j.walk(east?100.5:104.5,.22);await j.stand(cut,11);
 if(miss){
  await j.walk(102.5,.22);await j.drive([],25);await j.stand(cut,13);
 }
 await hopToward(j.page,j,cut,east?104.5:100.5,11);
}
export async function choosePosition(j:HallNative,target:number){
 const s=await cutRead(j.page);
 if(s.x>104&&target<101)await acrossDip(j,false);
 else if(s.x<101&&target>104)await acrossDip(j,true);
 await j.walk(target,.22);await j.stand(cut,11);
}
export async function freshUp(j:HallNative,ticks=1){
 await j.drive([],3);await j.drive([U],ticks);await j.drive([],3);return cutRead(j.page);
}
export async function watchRecording(j:HallNative,i:number){
 await choosePosition(j,positions.stations[i]!);
 const first=await freshUp(j);expect(first.actor?.playing).toBe(i);
 await j.drive([],112);
 const s=await cutRead(j.page);expect(s.actor?.playing).toBeNull();expect(s.actor?.seen[i]).toBe(true);
 return s;
}
export async function lower(j:HallNative){
 await j.walk(positions.shaft,.22);
 for(const f of [15,19,23,27,31,35,39,43,47])await stepDown(j,cut,f);
 await j.walk(positions.cue,.22);await j.stand(cut,47);
}
export async function lowerReturn(j:HallNative){
 await j.walk(positions.shaft,.22);await j.stand(cut,47);
 for(const f of [43,39,35,31,27,23,19,15,11])await liftDouble(j,f);
}
export async function coldPage(page:Page,room:string,x:number,y:number){
 // Explicit scratch direct fixture for a negative barrier test only, not proof of an accessible route.
 await page.addInitScript(()=>{
  localStorage.setItem('expedition4:pamir_shadow_settings',JSON.stringify({lang:'en',music:0,sfx:0,keysAsked:true,shake:false}));
  let loop:{stop:()=>void};Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v){loop=v;v.stop();}});
 });
 await page.goto('/?world=expedition&hd=1&room='+room+'&tx='+x+'&ty='+y);
 await page.waitForFunction(()=>!!(window as unknown as W).__game);
 await coldDrive(page,[],20);
 expect((await cutRead(page)).abilities).toEqual([]);
}
export async function coldDrive(page:Page,keys:string[],n:number){
 for(const k of keys)await page.keyboard.down(k);
 try{await page.evaluate(n=>{const g=(window as unknown as W).__game;for(let i=0;i<n;i++)g.update();},n);}
 finally{for(const k of keys)await page.keyboard.up(k);}
 return cutRead(page);
}
export async function coldCapture(page:Page,path:string){
 await page.evaluate(()=>(window as unknown as W).__game.render(1));
 await page.screenshot({path});
}
export {straightUp};
