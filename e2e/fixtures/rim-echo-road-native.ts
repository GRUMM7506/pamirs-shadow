import {expect,type Page,type BrowserContext} from '@playwright/test';
import {BIT} from '../../src/engine/input';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {type TrackNative,type Stroke,continuousTrackKeys} from './pamir-track-native';
import {trackTenRead,D,J,L,R,U} from './pamir-track-ten-native';
import {oldCut,cut,waves,retake,chalk,frame} from './under-cut-native';
import {oldHall} from './under-frame-native';
import {FannTouch,type FannWindow} from '../fann-input';
export {cut as CUT,L,R,D,U,J,T,continuousTrackKeys};
export const ROAD='rim_echo_road',GATE='all:ab:light,ab:hook',RECEIPT='design:rim_echo_approach',C='KeyC',V='KeyV';
export const oldEchoVisits=[...oldHall.visited,frame,chalk,retake,waves,cut];
type W=Window&{__game:Game};
export async function echoBoot(page:Page,extra:Partial<SaveData>={},room:string=cut){
 return oldCut(page,'waves',{room,saveId:cut,abilities:['double','light','hook'],visited:[...oldEchoVisits,...(room===ROAD?[ROAD]:[])],...extra});
}
export async function echoRead(page:Page,render=false){
 const b=await trackTenRead(page,[],render),e=await page.evaluate(({CUT,ROAD})=>{
  const p=(window as unknown as W).__game.scene as Play,q=p.player;
  // Production minification changes constructor.name. This live getter
  // finds the same actual instance used by Play's hook/event dispatch.
  const a=p.echoRoadTrial;
  const old=p.ents.find(e=>'playing'in e&&'seen'in e&&'solved'in e) as unknown as {playing:number|null;seen:boolean[];solved:boolean}|undefined;
  return {facing:q.facing,ringEntities:p.ents.filter(e=>'anchor'in e&&e.anchor===true).map(e=>[e.cx/16,e.cy/16]),trial:a?{phase:a.phase,samples:a.lightWitness,shining:a.shining,ready:a.ringReady(p),hook:a.hookWitness,pop:a.hookReleased,landing:a.landingWitness,earned:a.earned}:null,
   oldRecords:old?{playing:old.playing,seen:old.seen,solved:old.solved}:null,
   oldFloor:p.def.id===CUT?[73,74,75,76].map(x=>p.map.raw(x,16)):null,
   future:p.def.id===ROAD?{bottom:[13,14,15,16].map(x=>p.map.raw(x,33)),east:[23,24,25,26,27].map(y=>p.map.raw(59,y)),markers:p.ents.filter(e=>'to'in e&&(e.to==='rim_echo_end'||e.to==='rim_echo_cache')).length}:null};
 },{CUT:cut,ROAD});return {...b,...e};
}
type S=Awaited<ReturnType<typeof echoRead>>;
export function echoControl(j:TrackNative,h:Stroke=continuousTrackKeys(j)){
 const read=()=>echoRead(j.page),g=(s:Pick<S,'ground'|'vy'|'f'>,f:number)=>s.ground&&s.vy>=0&&s.f===f;
 const steer=(s:Pick<S,'x'>,x:number,t=.2)=>Math.abs(s.x-x)<t?[]:[s.x<x?R:L];
 const until=async(want:(s:S)=>boolean,limit:number,keys:string[]|((s:S)=>string[])=[])=>{let s=await read();for(let i=0;i<limit&&!want(s);i++){await h(typeof keys==='function'?keys(s):keys,1);s=await read();}expect(want(s),JSON.stringify(s)).toBe(true);return s;};
 const fine=async(x:number,f:number)=>{await until(s=>Math.abs(s.x-x)<.125&&g(s,f)&&Math.abs(s.vx)<.7,600,s=>steer(s,x,.125));await h([],3);};
 const hop=async(x:number,f:number)=>{await h([],2);for(let i=0;i<120;i++){const s=await read();if(i&&g(s,f)&&Math.abs(s.x-x)<.26){await h([],3);return;}await h([...steer(s,x),...(i<24?[J]:[])],1);}throw Error('hop '+JSON.stringify(await read()));};
 const drop=async(f:number)=>{await h([],2);await h([D,J],1);await until(s=>g(s,f),100);await h([],3);};
 const oldUpper=async()=>{await fine(104.5,11);await hop(100.5,11);await fine(74.5,11);};
 const oldLip=async()=>{await drop(14);};
 const enter=async()=>{await h([],2);await until(s=>s.room===ROAD,100,[D,J]);await until(s=>g(s,3),100);for(const f of [6,9,11])await drop(f);await fine(18.5,11);};
 // Correct native calibration: approach only rightwards, stop near control retaining facing.
 const align=async()=>{await fine(21.5,11);await until(s=>s.x>=22.25,100,[R]);await h([],5);const s=await read();expect(s).toMatchObject({ground:true,f:11,facing:1});expect(Math.abs(s.x-22.5)).toBeLessThanOrEqual(.75);expect(Math.abs(s.vx)).toBeLessThan(.8);};
 const light=async()=>{await align();await h([V],18);const s=await read();expect(s.trial).toMatchObject({phase:'ready',ready:true});expect(s.trial!.samples).toBeGreaterThanOrEqual(18);expect(s.light).toBeGreaterThan(0);await h([],1);};
 const hook=async()=>{await fine(23.5,11);expect((await read()).aim).toEqual([28.5,6.5]);await h([R,C],1);expect(await read()).toMatchObject({state:'hook',target:[28.5,6.5],trial:{phase:'hook',hook:true,pop:false}});const pop=await until(s=>s.trial?.pop===true,65,[R]);expect(pop).toMatchObject({state:'normal',vy:-5,trial:{phase:'flight',hook:true,pop:true}});};
 const land=async()=>{await until(s=>s.x>=39.5,150,[R]);await until(s=>g(s,13),120,s=>steer(s,39.5,.4));expect((await read()).trial).toMatchObject({phase:'landed',landing:true,earned:false});await fine(39.5,13);};
 const mark=async()=>fine(44.5,13);
 const fromCatch=async()=>{await fine(9.5,33);for(const f of [31,29,26,23,20,17,14,11])await hop(9.5,f);await fine(18.5,11);};
 const rightDown=async()=>{await fine(52.5,13);for(const f of [16,19,22,25,28,31]){await fine(52.5,f-3);await drop(f);}await fine(49.5,33);};
 const rightUp=async()=>{await fine(52.5,33);for(const f of [31,28,25,22,19,16,13])await hop(52.5,f);await fine(44.5,13);};
 const retreat=async()=>{await rightDown();await fromCatch();};
 const miss=async()=>{await fine(22.5,11);await until(s=>s.x>=28.5,100,[R]);await until(s=>g(s,33),120,s=>steer(s,28.5,.4));await fine(28.5,33);};
 const leave=async()=>{await fine(14.5,11);for(const f of [9,6,3])await hop(14.5,f);await h([],2);await until(s=>s.room===cut,100,[J]);const s=await until(s=>g(s,14)||g(s,11),100,s=>steer(s,74.5));await until(s=>s.gates.some(a=>a.flag===GATE&&a.x===73&&a.y===16&&a.closed&&a.physical),100);if(g(s,14))await hop(74.5,11);await fine(78.5,11);};
 return {read,g,steer,until,fine,hop,drop,oldUpper,oldLip,enter,align,light,hook,land,mark,miss,fromCatch,rightUp,rightDown,retreat,leave};
}
export async function echoTouch(j:TrackNative,c:BrowserContext):Promise<Stroke>{
 const t=new FannTouch(j.page,await c.newCDPSession(j.page));let held=0;
 return async(keys,n)=>{const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0,bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0)|(keys.includes(C)?BIT.dash:0)|(keys.includes(V)?BIT.light:0);if(bits!==held){if(held)await t.releaseAtNextFrame();await j.page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);if(x||y)await t.stick(x,y);if(keys.includes(J))await t.button('jump');if(keys.includes(C))await t.button('dash');if(keys.includes(V))await t.button('light');if(bits)await t.mask(bits);held=bits;}await j.drive([],n);};
}
