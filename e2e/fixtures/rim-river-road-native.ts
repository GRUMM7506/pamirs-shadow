/** Native held input, no player position or witness substitution. */
import {expect,type Page,type BrowserContext} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {BIT} from '../../src/engine/input';
import {T} from '../../src/engine/tilemap';
import {FannTouch,type FannWindow} from '../fann-input';
import {oldMoor,moorRead,spoorArchive,yardHistory,NET,COTTON,MOOR,RIM,L,R,U,D,J,continuousKeys,type Stroke,type MoorNative} from './moor-native';
import {reedBoot} from './reed-native';
export {L,R,U,D,J,MOOR,RIM,continuousKeys};
export const RECEIPT='design:rim_river_approach',GATE='all:boss:boar,ab:swim';
export const riverVisits=[...yardHistory,NET,COTTON,MOOR,RIM];
export const riverBosses=[...spoorArchive.bosses,'boar'] as SaveData['bosses'];
type W=Window&{__game:Game};
export async function riverBoot(page:Page,extra:Partial<SaveData>={}){return oldMoor(page,{abilities:['double','swim'],bosses:riverBosses,...extra});}
export async function riverArchive(page:Page,extra:Partial<SaveData>={}){const j=await reedBoot(page,RIM,{...spoorArchive,visited:riverVisits,abilities:['double','swim'],bosses:riverBosses,...extra},{quality:0});await j.boot();return j;}
export async function riverRead(page:Page,render=false){
 const base=await moorRead(page,render),extra=await page.evaluate(TW=>{const p=(window as unknown as W).__game.scene as Play,q=p.player,a=p.riverRoadTrial;return {head:p.map.at(q.cx,q.y+2)===TW,headLeap:p.map.at(q.cx,q.y+4)===TW,torso:p.map.at(q.cx,q.cy)===TW,top:q.y/16,deep:q.y>=27*16,flow:p.current(q.cx,q.cy),river:a?{phase:a.phase,first:a.firstWitness,airRecovery:a.airRecovery,pocket:a.pocketWitness,second:a.secondWitness,surface:a.surfaceWitness,bank:a.bankWitness,earned:a.earned}:null};},T.WATER);return {...base,...extra};
}
type State=Awaited<ReturnType<typeof riverRead>>;
export function riverController(j:MoorNative,h:Stroke=continuousKeys(j)){
 const read=()=>riverRead(j.page),ground=(s:State,f:number)=>s.ground&&s.vy>=0&&s.f===f;
 const steer=(s:State,x:number,tol=.2)=>Math.abs(s.x-x)<tol?[]:s.x<x?[R]:[L];
 const until=async(want:(s:State)=>boolean,limit:number,keys:string[]|((s:State)=>string[])=[])=>{let s=await read();for(let i=0;i<limit&&!want(s);i++){await h(typeof keys==='function'?keys(s):keys,1);s=await read();}expect(want(s),JSON.stringify(s)).toBe(true);return s;};
 const fine=async(x:number,f:number)=>{await until(s=>Math.abs(s.x-x)<.125&&ground(s,f)&&Math.abs(s.vx)<.7,600,s=>steer(s,x,.125));await h([],3);};
 const jump=async(x:number,f:number)=>{await h([],2);let s=await read(),ok=false;for(let i=0;i<120;i++){if(i>0&&ground(s,f)&&Math.abs(s.x-x)<.26){ok=true;break;}await h([...steer(s,x),...(i<24?[J]:[])],1);s=await read();}expect(ok,JSON.stringify(s)).toBe(true);await h([],3);};
 const drop=async(f:number)=>{await h([],2);await h([D,J],1);await until(s=>ground(s,f),100);await h([],3);};
 const oldUpper=async()=>{await fine(43.5,45);await until(s=>s.x<=33.5,130,[L]);await until(s=>ground(s,46),100);await jump(31.5,44);await jump(28.5,42);await fine(27.5,42);await until(s=>s.x<=22.5,100,[L]);await until(s=>ground(s,46),100);await until(s=>s.x<=12.5,250,[L]);await h([],10);await jump(9.5,45);await fine(6.5,45);for(const f of [42,39,36,33,30,27,24,21,18,15,12,11]){if(f===30)await fine(9.5,33);if(f===18)await fine(6.5,21);await jump(f===30||f===12?9.5:6.5,f);}await fine(14.5,11);};
 const roof=async()=>{for(const f of [9,6,3])await jump(14.5,f);};
 const enter=async()=>{await roof();await h([],2);await until(s=>s.room===RIM,100,[J]);let s=await until(s=>[25,28,31,33].some(f=>ground(s,f)),140);if(s.f===25){await drop(28);s=await read();}if(s.f===28)await drop(31);await fine(17.5,33);};
 const control=async()=>{for(const f of [31,28,25])await jump(14.5,f);await fine(18.5,25);};
 const depth=(s:State)=>s.y<29.3?[D]:s.y>30.3?[U]:[];
 const pocket=(s:State)=>s.y<25.12?[D]:s.head||s.y>25.42?[U]:[];
 const first=async(low=false)=>{await fine(18.5,25);await h([U],1);expect((await read()).river?.phase).toBe('entry');await until(s=>s.x>=21.5,100,[R]);await until(s=>s.head&&s.torso&&s.deep,120,[D]);await until(s=>s.x>=31.3,220,s=>[R,...depth(s)]);expect((await read()).river?.first).toBe(true);if(low)await until(s=>s.air<=80,600,[D]);await until(s=>s.river?.pocket===true,160,s=>[...steer(s,31.3,.35),...pocket(s)]);await until(s=>s.air===600,180,s=>[...steer(s,31.3,.35),...pocket(s)]);};
 const second=async()=>{await until(s=>s.head&&s.torso&&s.deep,140,s=>[...steer(s,31.3,.4),D]);await until(s=>s.x>=45.5,280,s=>[R,...depth(s)]);expect((await read()).river?.second).toBe(true);await until(s=>s.x>=47.5&&!s.head&&!s.headLeap&&s.torso&&s.swimming,140,s=>[R,...(s.y<25.12?[D]:s.headLeap?[U]:pocket(s))]);};
 const bank=async()=>{expect(await read()).toMatchObject({headLeap:false,torso:true,swimming:true});await h([R,J],1);expect((await read()).river?.surface).toBe(true);await until(s=>s.x>=49.8,110,[R]);await until(s=>ground(s,25),110);expect((await read()).river?.bank).toBe(true);};
 const readMark=async()=>{await fine(51.5,25);await jump(51.5,22);await fine(55.5,22);await h([U],1);expect((await read()).river?.earned).toBe(true);};
 const dryRetreat=async()=>{await fine(51.5,22);for(const f of [19,16,13,11])await jump(51.5,f);await fine(9.5,11);for(const f of [14,17,20,23])await drop(f);await fine(14.5,25);for(const f of [28,31])await drop(f);await fine(17.5,33);};
 const leave=async()=>{await jump(14.5,31);await h([],2);await until(s=>s.room===MOOR,100,[D,J]);await until(s=>ground(s,3),100);await until(s=>s.gates.some(g=>g.flag===GATE&&g.closed&&g.physical),100);for(const f of [6,9,11])await drop(f);await fine(14.5,11);};
 const dryMark=async()=>{for(const f of [31,28,25])await jump(14.5,f);await jump(9.5,23);for(const f of [20,17,14,11])await jump(9.5,f);await fine(51.5,11);for(const f of [13,16,19,22])await drop(f);await fine(55.5,22);};
 return {read,ground,steer,until,fine,jump,drop,oldUpper,roof,enter,control,first,second,bank,readMark,dryRetreat,leave,dryMark};
}
export async function riverTouch(j:MoorNative,ctx:BrowserContext):Promise<Stroke>{const page=j.page,touch=new FannTouch(page,await ctx.newCDPSession(page));let held=0;return async(keys,n)=>{const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0,bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0);if(bits!==held){if(held)await touch.releaseAtNextFrame();await page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(bits)await touch.mask(bits);held=bits;}await j.drive([],n);};}
