/** Card 183: independent legal old Tools/Siphon Continue, actual input and read-only route witnesses. */
import {expect,type Page,type TestInfo} from '@playwright/test';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {oldBellows,sump,bellows,drain,siphon,oldFlags,oldBosses,dry,original,L,R,D,U,J,type SumpNative,type Stroke} from './fann-sump-native';
import {tools,pipe,toStation,toolsRead,initialSort} from './fann-tools-native';
import {hopToward} from './road-native';

export {tools,pipe,sump,bellows,drain,siphon,oldFlags,oldBosses,dry,original,L,R,D,U,J,toStation,toolsRead,initialSort,hopToward};
export type {SumpNative,Stroke};
export const X='KeyX',kit=['swim','double','pogo'] as const;
const upstream=['l_cave','r_sogd_names',drain,siphon];
const toolRoot=[...upstream,bellows,sump,tools];
type W=Window&{__game:Game};
type Actor={phase:'idle'|'armed'|'landed'|'miss';remaining(now:number):number;progress(now:number):number};
export async function oldTools(page:Page,overrides:Partial<SaveData>={}){
 return oldBellows(page,{room:tools,saveId:tools,visited:toolRoot,abilities:[...kit],...overrides});
}
export async function oldSiphon(page:Page,overrides:Partial<SaveData>={}){
 return oldBellows(page,{room:siphon,saveId:siphon,visited:upstream,abilities:['swim','double'],...overrides});
}
export function pipeRead(page:Page,render=false){
 return page.evaluate(({T,tools,pipe,siphon,render})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,z=p.player;
  if(render)g.render(1);
  const actor=p.ents.find(e=>'phase'in e&&'remaining'in e&&'progress'in e) as unknown as Actor|undefined;
  const gates=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
    [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active,physical:p.map.solidRect(e.x+1,e.y+1,e.w-2,e.h-2)}]:[]);
  const currents=p.ents.flatMap(e=>'flow'in e&&'readable'in e?[{x:e.x/16,t:e.t,flow:Number(e.flow)}]:[]);
  const row=(x:number,y:number,w:number)=>Array.from({length:w},(_,i)=>p.map.get(x+i,y));
  const col=(x:number,y:number,h:number)=>Array.from({length:h},(_,i)=>p.map.get(x,y+i));
  return {room:p.def.id,x:z.cx/16,y:z.cy/16,f:z.bottom/16,ground:z.onGround,wet:z.inWater,swimming:z.swimming,
   air:z.air,hp:p.hp,deaths:p.save.deaths,clip:p.map.solidRect(z.x,z.y,z.body.w,z.body.h),state:z.state,pogo:z.pogoSafe,
   headWet:p.map.at(z.cx,z.y+2)===T.WATER,surface:p.map.at(z.cx,z.y+4)!==T.WATER,current:p.current(z.cx,z.cy),vx:z.body.vx,vy:z.body.vy,
   flags:{...p.save.flags},coins:p.save.coins,collected:[...p.save.collected],heartShards:p.save.heartShards,
   abilities:[...p.save.abilities],bosses:[...p.save.bosses],amulets:[...p.save.amulets],light:p.light,lighting:p.lighting,
   saveId:p.save.saveId,visits:[...p.save.visited],stops:p.ents.filter(e=>'saveId'in e&&'sitting'in e).length,
   toast:p.toast?.raw??p.toast?.text??null,gates,currents,actor:actor?{phase:actor.phase,remaining:actor.remaining(p.roomTime),progress:actor.progress(p.roomTime)}:null,
   double:z.doubleAvail,dash:z.dashAvail,star:z.starAvail,shape:p.def.footprint?.join('/')??null,
   toolsEdge:p.def.id===tools?col(89,6,5):null,
   pipeSide:p.def.id===pipe?col(30,23,5):null,pipeRoof:p.def.id===pipe?row(13,0,4):null,
   siphonFloor:p.def.id===siphon?row(13,50,4):null,
   preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null};
 },{T,tools,pipe,siphon,render});
}
export type PipeState=Awaited<ReturnType<typeof pipeRead>>;
export async function capture(j:SumpNative,info:TestInfo,label:string,n=0){
 await j.page.evaluate(n=>{const g=(window as unknown as W).__game;for(let i=0;i<n;i++){g.update();g.render(1);}},n);
 await j.capture(info,label);
}
export async function until(j:SumpNative,keys:string[],predicate:(s:PipeState)=>boolean,limit=175,stroke:Stroke=j.drive){
 let s=await pipeRead(j.page);
 if(stroke===j.drive){
  for(const key of keys)await j.page.keyboard.down(key);
  try{for(let i=0;i<limit&&!predicate(s);i+=3){await j.drive([],3);s=await pipeRead(j.page);}}
  finally{for(const key of keys)await j.page.keyboard.up(key);}
 }else for(let i=0;i<limit&&!predicate(s);i+=3){await stroke(keys,3);s=await pipeRead(j.page);}
 expect(predicate(s),JSON.stringify(s)).toBe(true);return s;
}
export async function swimTo(j:SumpNative,room:string,x:number,y:number,stroke:Stroke=j.drive,trace:PipeState[]=[],useFeet=false){
 for(let i=0;i<160;i++){
  const s=await pipeRead(j.page),dx=x-s.x,dy=y-(useFeet?s.f:s.y);trace.push(s);
  expect(s,JSON.stringify(s)).toMatchObject({room,hp:5,deaths:0,clip:false});
  const held:string[]=[];if(Math.abs(dx)>.35)held.push(dx<0?L:R);if(Math.abs(dy)>.26)held.push(dy<0?U:D);
  if(!held.length)return s;const d=Math.abs(dx)+Math.abs(dy);
  await stroke(held,d>5?13:d>1.35?7:3);
 }
 throw Error('Could not swim to '+x+'/'+y+': '+JSON.stringify(await pipeRead(j.page)));
}
type Throat={dry:number;bank:number;target:number;dryTarget:number;floor:number;jet:number;dir:string};
const eastOut:Throat={dry:121.6,bank:119.4,target:105.6,dryTarget:102.8,floor:10,jet:106,dir:L};
const westOut:Throat={dry:80.6,bank:78.6,target:66.6,dryTarget:63.5,floor:10,jet:67,dir:L};
async function throat(j:SumpNative,t:Throat){
 await j.walk(t.dry,.29);await j.drive([],12);let selected:PipeState['currents'][number]|undefined;
 const sign=t.dir===L?-1:1;
 for(let i=0;i<44;i++){
  const s=await pipeRead(j.page);expect(s).toMatchObject({room:siphon,...dry});
  const c=s.currents.find(c=>c.x===t.jet),other=s.currents.find(c=>c.x!==t.jet);
  if(c&&other&&Math.sign(c.flow)===sign&&Math.sign(other.flow)===-sign&&c.t%142<=20){selected=c;break;}
  await j.drive([],7);
 }
 expect(selected,'native phase selected from readable current').toBeDefined();
 await j.drive([t.dir,D],20);
 const trace:PipeState[]=[];await swimTo(j,siphon,t.bank,14.125,j.drive,trace,true);
 for(let i=0;i<46;i++){
  const s=await pipeRead(j.page);trace.push(s);
  if(t.dir===L?s.x<=t.target:s.x>=t.target)break;
  const held=[t.dir];if(s.f<13.83)held.push(D);else if(s.f>14.55)held.push(U);
  await j.drive(held,3);
 }
 expect(await pipeRead(j.page)).toMatchObject({room:siphon,swimming:true,hp:5,deaths:0});
 for(let i=0;i<18&&(await pipeRead(j.page)).f>10.75;i++)await j.drive([U],4);
 expect((await pipeRead(j.page)).f).toBeLessThanOrEqual(10.75);
 await j.drive([t.dir,U,J],23);await j.drive([],23);
 await j.walk(t.dryTarget,.43);await j.stand(siphon,t.floor);
 expect(trace.some(s=>s.swimming&&Math.sign(s.current)===sign&&Math.abs(s.current)>1&&s.air<590)).toBe(true);
 expect(Math.min(...trace.map(s=>s.air))).toBeGreaterThan(250);
}
export async function siphonWest(j:SumpNative){
 await j.stand(siphon,5);await j.walk(128.3,.28);await j.drive([],24);
 await j.walk(121.6,.29);await j.stand(siphon,11);
 await throat(j,eastOut);await throat(j,westOut);await j.walk(52.5,.33);await j.stand(siphon,10);
 await j.walk(23.5,.24);await j.drive([],15);await j.stand(siphon,12);
}

export async function fromTools(j:SumpNative){
 await toStation(j,87.5);await j.stand(tools,11);
 await j.through([R],pipe,90);await j.drive([],25);await j.stand(pipe,28);
}
export async function toTools(j:SumpNative){
 await j.walk(32.5,.22);await j.stand(pipe,28);
 await j.through([L],tools,90);await j.drive([],25);await j.stand(tools,11);
}
export async function upperPipe(j:SumpNative){
 await j.walk(35.5,.22);await j.stand(pipe,28);
 for(const f of [26,23,20,17,14,11]){await j.drive([J],39);await j.drive([],11);await j.stand(pipe,f);}
 await j.walk(40.5,.22);await j.stand(pipe,11);
}
export async function lowerPipe(j:SumpNative){
 await j.walk(35.5,.22);await j.stand(pipe,11);
 for(const f of [14,17,20,23,26,28]){await j.drive([D,J],2);await j.drive([],30);await j.stand(pipe,f);}
 await j.walk(37.5,.22);await j.stand(pipe,28);
}
export async function intoPipeBasin(j:SumpNative){
 await j.walk(34.5,.22);await j.stand(pipe,11);
 await hopToward(j.page,j,pipe,32.5,8);await hopToward(j.page,j,pipe,29.5,5);
 await until(j,[L,D],s=>s.swimming,110);
 await swimTo(j,pipe,14.5,6.5);
}
export async function pipeRoofOut(j:SumpNative,stroke:Stroke=j.drive){
 await swimTo(j,pipe,14.5,6.5,stroke);
 const crossed=await until(j,[U],s=>s.room===siphon,140,stroke);
 expect(Math.abs(crossed.vy)).toBeLessThanOrEqual(1.85);expect(crossed).toMatchObject({room:siphon,hp:5,deaths:0,clip:false});
}
export async function downSiphon(j:SumpNative,stroke:Stroke=j.drive){
 await j.walk(23.5,.22);await j.drive([],12);await j.stand(siphon,12);
 await stroke([D,J],2);await until(j,[D],s=>s.room===siphon&&s.y>=24.5,180,stroke);
 await swimTo(j,siphon,14.5,24.5,stroke);
}
export async function siphonIntoPipe(j:SumpNative,stroke:Stroke=j.drive){
 const crossed=await until(j,[D],s=>s.room===pipe,320,stroke);
 expect(Math.abs(crossed.vy)).toBeLessThanOrEqual(1.85);expect(crossed).toMatchObject({room:pipe,hp:5,deaths:0,clip:false});
 await until(j,[D],s=>s.room===pipe&&s.y>=6.5,100,stroke);
}
export async function pipeRefuge(j:SumpNative,stroke:Stroke=j.drive,low=false,witness?:(stage:'low'|'rising'|'full')=>Promise<unknown>){
 // Keep the actual player under the mouth rather than changing the oxygen counter.
 await swimTo(j,pipe,10.5,8.0,stroke);
 if(low){
  for(let n=0;n<620&&(await pipeRead(j.page)).air>60;n+=3){const p=await pipeRead(j.page);await stroke([p.y>8.5?U:D],3);}
  const at=await pipeRead(j.page);expect(at).toMatchObject({room:pipe,hp:5,deaths:0,headWet:true,swimming:true});expect(at.air).toBeGreaterThan(0);expect(at.air).toBeLessThanOrEqual(60);await witness?.('low');
 }
 await until(j,[U],s=>s.room===pipe&&!s.headWet&&s.air>0,125,stroke);
 if(low){await until(j,[U],s=>s.room===pipe&&s.air>=570,300,stroke);await witness?.('rising');}
 await until(j,[U],s=>s.room===pipe&&s.air===600,300,stroke);
 expect(await pipeRead(j.page)).toMatchObject({room:pipe,hp:5,deaths:0,air:600,headWet:false});await witness?.('full');
}
export async function pipeFromRefugeToBank(j:SumpNative,stroke:Stroke=j.drive,finishWalk=true){
 await swimTo(j,pipe,10.5,6.5,stroke);
 await swimTo(j,pipe,24.5,6.5,stroke);
 await until(j,[U],s=>s.surface,125,stroke);
 await until(j,[R,J],s=>s.x>=28.5,75,stroke);
 await until(j,[],s=>s.ground&&s.f===5&&!s.wet,105,stroke);
 await j.stand(pipe,5);if(finishWalk){await j.walk(40.5,.22);await j.drive([],12);await j.stand(pipe,11);}
}
export async function siphonRefuge(j:SumpNative,stroke:Stroke=j.drive,low=false,witness?:(stage:'low'|'rising'|'full')=>Promise<unknown>){
 // Avoid recrossing the genuine open seam: hold depth above the boundary
 // instead of a long diagonal Down across the adjacent roof aperture.
 await swimTo(j,siphon,14.5,48.5,stroke);
 await swimTo(j,siphon,19.5,48.5,stroke);
 if(low){
  const at=await until(j,[D],s=>s.room===siphon&&s.air<=60,620,stroke);
  expect(at).toMatchObject({room:siphon,hp:5,deaths:0,headWet:true,swimming:true});expect(at.air).toBeGreaterThan(0);await witness?.('low');
 }
 await until(j,[U],s=>s.room===siphon&&!s.headWet&&s.air>0,125,stroke);
 if(low){await until(j,[U],s=>s.room===siphon&&s.air>=570,300,stroke);await witness?.('rising');}
 await until(j,[U],s=>s.room===siphon&&s.air===600,300,stroke);
 expect(await pipeRead(j.page)).toMatchObject({room:siphon,hp:5,deaths:0,air:600,headWet:false});await witness?.('full');
}
export async function siphonRefugeToThroat(j:SumpNative,stroke:Stroke=j.drive){
 await swimTo(j,siphon,19.5,48.9,stroke);await swimTo(j,siphon,14.5,48.9,stroke);
}
export async function climbSiphon(j:SumpNative,stroke:Stroke=j.drive){
 await siphonRefugeToThroat(j,stroke);
 await until(j,[U],s=>s.room===siphon&&s.y<=24.5,320,stroke);await until(j,[R],s=>s.room===siphon&&s.x>=23.5,140,stroke);
 await until(j,[U],s=>s.room===siphon&&s.surface&&s.y<16,180,stroke);
 await stroke([U,J],24);await stroke([],65);
 await j.stand(siphon,13);await stroke([J],39);await stroke([],11);await j.stand(siphon,12);
}

export function continuousKeyboard(j:SumpNative):Stroke{
 let held:string[]=[];
 return async(keys,n)=>{
  for(const key of held)if(!keys.includes(key))await j.page.keyboard.up(key);
  for(const key of keys)if(!held.includes(key))await j.page.keyboard.down(key);
  held=[...keys];await j.drive([],n);
 };
}
export async function trialWaterReturn(j:SumpNative,stroke:Stroke=j.drive){
 await swimTo(j,pipe,40.5,29.5,stroke);
 await until(j,[U],s=>s.surface,100,stroke);
 await until(j,[L,J],s=>s.x<=38.5,75,stroke);
 await until(j,[],s=>s.ground&&[26,28].includes(s.f)&&!s.wet,110,stroke);
 if((await pipeRead(j.page)).f===26){await until(j,[R],s=>s.x>=38.5,75,stroke);await stroke([],22);}
 await j.stand(pipe,28);
}

export async function stageStrike(j:SumpNative){await j.walk(39.1,.16);await j.drive([],5);await j.stand(pipe,28);}
export async function primeStrike(j:SumpNative,stroke:Stroke=continuousKeyboard(j),staged=false){
 if(!staged)await stageStrike(j);
 await stroke([R,J],24);let s=await pipeRead(j.page);
 for(let i=0;i<40&&!(s.x>42.5&&s.vy>0&&s.f>=24.75&&s.f<=26.125);i++){
  await stroke([R],1);s=await pipeRead(j.page);
 }
 expect(s,JSON.stringify(s)).toMatchObject({room:pipe,ground:false,wet:false,hp:5,deaths:0});
 expect(s.x).toBeGreaterThan(42.5);expect(s.vy).toBeGreaterThan(0);expect(s.f).toBeGreaterThanOrEqual(24.75);expect(s.f).toBeLessThanOrEqual(26.125);
 await stroke([R,D,X],1);return pipeRead(j.page);
}
export async function earlyWater(j:SumpNative,stroke:Stroke=continuousKeyboard(j),staged=false){
 if(!staged)await stageStrike(j);
 await stroke([R,J],8);const rising=await pipeRead(j.page);expect(rising.vy).toBeLessThan(0);
 await stroke([R,D,X],1);expect((await pipeRead(j.page)).actor?.phase).toBe('idle');
 await until(j,[R],s=>s.room===pipe&&s.wet,120,stroke);
 const missed=await pipeRead(j.page);expect(missed).toMatchObject({room:pipe,wet:true,hp:5,deaths:0,actor:{phase:'idle'}});
 await stroke([],1);return missed;
}
export async function lateWater(j:SumpNative,stroke:Stroke=continuousKeyboard(j),staged=false){
 const armed=await primeStrike(j,stroke,staged);
 expect(armed).toMatchObject({room:pipe,actor:{phase:'armed'},ground:false,wet:false,hp:5,deaths:0});
 expect(armed.pogo).toBeGreaterThan(0);expect(armed.vy).toBeLessThan(0);
 // Wait in the genuine bounce without advancing toward the high bracket.
 await until(j,[],s=>s.room===pipe&&s.wet&&s.actor?.phase==='miss',115,stroke);
 const failed=await pipeRead(j.page);expect(failed).toMatchObject({room:pipe,wet:true,hp:5,deaths:0,actor:{phase:'miss'}});
 return failed;
}
export async function landHigh(j:SumpNative,stroke:Stroke=continuousKeyboard(j)){
 // Real horizontal continuation from the Pogo impulse, no second jump, Dash,
 // or Wall. The high one-way bracket is a physical landing at exactly f23.
 await until(j,[R],s=>s.room===pipe&&s.actor?.phase==='landed',44,stroke);
 await stroke([],4);const landed=await pipeRead(j.page);
 expect(landed).toMatchObject({room:pipe,f:23,...dry,actor:{phase:'landed'},double:true,star:true,dash:true});
 expect(landed.x).toBeGreaterThanOrEqual(46);expect(landed.x).toBeLessThan(59);return landed;
}

export async function tooLateStrike(j:SumpNative,stroke:Stroke=continuousKeyboard(j),staged=false){
 if(!staged)await stageStrike(j);
 await stroke([R,J],24);await until(j,[R],s=>s.f>26.4&&s.vy>0,65,stroke);
 const late=await pipeRead(j.page);expect(late).toMatchObject({room:pipe,ground:false,hp:5,deaths:0,actor:{phase:'idle'}});
 await stroke([R,D,X],1);expect((await pipeRead(j.page)).actor?.phase).toBe('idle');
 await until(j,[R],s=>s.wet,100,stroke);await stroke([],1);
 return pipeRead(j.page);
}
