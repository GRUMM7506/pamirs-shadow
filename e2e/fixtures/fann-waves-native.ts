/** Card 185: actual old Chain/Bucket or Sump Continue, real input, read-only actor witnesses. */
import {expect,type Page,type TestInfo} from '@playwright/test';
import {BIT} from '../../src/engine/input';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {oldBucket,chain,bucket,bellows,siphon,drain,original,oldBosses,oldFlags,dry,L,R,U,D,J,C,fromBucket,toBucket,downChain,upChain,bucketRightBank,isolateNone,hopToward,type SumpNative,type Stroke} from './fann-chain-native';
import {oldSump,sump} from './fann-tools-native';
import {sumpRead} from './fann-sump-native';
export {oldBucket,oldSump,chain,bucket,bellows,siphon,drain,sump,original,oldBosses,oldFlags,dry,L,R,U,D,J,C,fromBucket,toBucket,downChain,upChain,bucketRightBank,isolateNone,hopToward};
export type {SumpNative,Stroke};
export const waves='k_waves',X='KeyX',stamp='k_waves_engraving';
export const kit=['swim','double','dash'] as const;
const oldChainVisits=['l_cave','r_sogd_names',drain,siphon,bellows,bucket,chain];
type W=Window&{__game:Game};
export async function oldChain(page:Page,overrides:Partial<SaveData>={}){
 return oldBucket(page,{room:chain,saveId:chain,visited:oldChainVisits,abilities:[...kit],...overrides});
}
type Foe={cx:number;cy:number;hp:number;dead:boolean;defeated?:boolean;facing:number;touchDamage:number;motion?:string;timer?:number;state?:number;windup?:number};
type Trial={phase:string;round:number;clock:number;wave:Foe[];lampX:number;lampY:number;lampDocked:boolean;floorPhase:string;floorProgress:number;platform:{active:boolean};nameVisible?:(p:Play)=>boolean};
export function wavesRead(page:Page,frames=0,render=false){
 return page.evaluate(({T,waves,chain,sump,frames,render})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play,z=p.player;
  const actor=p.ents.find(e=>'phase'in e&&'round'in e&&'wave'in e) as unknown as Trial|undefined;
  const kills:{round:number;i:number;hp:number}[]=[];let minHp=p.hp;
  for(let n=0;n<frames;n++){
   const old=actor?[...actor.wave]:[],round=actor?.round??-1;
   g.update();minHp=Math.min(minHp,p.hp);
   for(let i=0;i<old.length;i++){const e=old[i]!;if(e.dead&&Number.isFinite(e.hp)&&e.hp<=0)kills.push({round,i,hp:e.hp});}
  }
  if(render)g.render(1);
  const gates=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
    [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active,physical:p.map.solidRect(e.x+1,e.y+1,e.w-2,e.h-2)}]:[]);
  const col=(x:number,y:number,h:number)=>Array.from({length:h},(_,i)=>p.map.get(x,y+i));
  const row=(x:number,y:number,w:number)=>Array.from({length:w},(_,i)=>p.map.get(x+i,y));
  // The production LightBolt constructor name is minified. Its unique live
  // projectile shape, direction, lifetime and pop behavior remain available.
  return {room:p.def.id,x:z.cx/16,y:z.cy/16,f:z.bottom/16,ground:z.onGround,wet:z.inWater,swimming:z.swimming,
   air:z.air,hp:p.hp,deaths:p.save.deaths,clip:p.map.solidRect(z.x,z.y,z.body.w,z.body.h),vx:z.body.vx,vy:z.body.vy,state:z.state,dash:z.dashAvail,
   flags:{...p.save.flags},coins:p.save.coins,collected:[...p.save.collected],heartShards:p.save.heartShards,
   abilities:[...p.save.abilities],bosses:[...p.save.bosses],amulets:[...p.save.amulets],light:p.light,lighting:p.lighting,
   saveId:p.save.saveId,visits:[...p.save.visited],stops:p.ents.filter(e=>'saveId'in e&&'sitting'in e).length,
   toast:p.toast?.raw??p.toast?.text??null,actor:actor?{phase:actor.phase,round:actor.round,clock:actor.clock,lampX:actor.lampX/16,lampY:actor.lampY/16,lampDocked:actor.lampDocked,floorPhase:actor.floorPhase,floorProgress:actor.floorProgress,platformActive:actor.platform.active,
    engravingVisible:actor.nameVisible?.(p)??null,wave:actor.wave.map(e=>({x:e.cx/16,y:e.cy/16,hp:e.hp,dead:e.dead,defeated:e.defeated,facing:e.facing,touch:e.touchDamage,motion:e.motion,timer:e.timer,state:e.state,windup:e.windup}))}:null,
   proof:p.save.flags['k_waves_engraving']??0,kills,minHp,locked:p.lockedDoors,boss:!!p.bossActive,deathT:p.deathT,respawnT:p.respawnT,hitstop:p.hitstop,bolts:p.ents.filter(e=>!e.dead&&!e.enemy&&!e.hittable&&e.w===8&&e.h===6&&e.z===1&&'life'in e&&typeof e.life==='number'&&e.life>=0&&e.life<=50&&'dir'in e&&(e.dir===1||e.dir===-1)&&'pop'in e&&typeof e.pop==='function').length,facing:z.facing,attackCd:p.attackCd,
   gates,shape:p.def.footprint?.join('/')??null,
   west:p.def.id===waves?col(0,6,5):p.def.id===sump?col(0,6,5):null,
   east:p.def.id===waves?col(89,6,5):p.def.id===chain?col(59,57,5):null,
   sumpRoof:p.def.id===sump?row(13,0,4):null,
   waterTile:p.map.at(z.cx,z.cy)===T.WATER,
   preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null};
 },{T,waves,chain,sump,frames,render});
}
export type WavesState=Awaited<ReturnType<typeof wavesRead>>;
export async function capture(j:SumpNative,info:TestInfo,label:string,n=0){
 await j.page.evaluate(n=>{const g=(window as unknown as W).__game;for(let i=0;i<n;i++){g.update();g.render(1);}},n);
 await j.capture(info,label);
}
export async function watch(j:SumpNative,keys:string[],frames=1){
 for(const key of keys)await j.page.keyboard.down(key);
 try{return await wavesRead(j.page,frames);}
 finally{for(const key of keys)await j.page.keyboard.up(key);}
}
export async function until(j:SumpNative,keys:string[],predicate:(s:WavesState)=>boolean,limit=180,stroke:Stroke=j.drive){
 let s=await wavesRead(j.page);
 if(stroke===j.drive){
  for(const key of keys)await j.page.keyboard.down(key);
  try{for(let i=0;i<limit&&!predicate(s);i+=3){await j.drive([],3);s=await wavesRead(j.page);}}
  finally{for(const key of keys)await j.page.keyboard.up(key);}
 }else for(let i=0;i<limit&&!predicate(s);i+=3){await stroke(keys,3);s=await wavesRead(j.page);}
 expect(predicate(s),JSON.stringify(s)).toBe(true);return s;
}
export async function fresh(j:SumpNative,keys:string[],n=1,settle=3){
 await j.drive([],3);await j.drive(keys,n);if(settle)await j.drive([],settle);return wavesRead(j.page);
}
export async function dashThrough(j:SumpNative,dir:typeof L|typeof R,target:string){
 const triggered=await fresh(j,[dir,C],1,0);expect(triggered.state).toBe('dash');expect(Math.abs(triggered.vx)).toBeGreaterThan(4);
 let last=triggered;
 await j.page.keyboard.down(dir);
 try{for(let i=0;i<75;i++){
  await j.drive([],1);const next=await wavesRead(j.page);
  if(next.room===target){expect(last.state).toBe('dash');expect(Math.abs(last.vx)).toBeGreaterThan(4);return;}
  last=next;
 }}finally{await j.page.keyboard.up(dir);}
 throw Error('No actual dash seam '+JSON.stringify(last));
}
export async function fromChain(j:SumpNative,fast=false){
 await j.walk(56.5,.22);await j.drive([],10);await j.stand(chain,62);
 if(fast)await dashThrough(j,R,waves);else await j.through([R],waves,100);
 await j.drive([],25);await j.stand(waves,11);
}
export async function toChain(j:SumpNative,fast=false){
 await j.walk(3.5,.22);await j.drive([],10);await j.stand(waves,11);
 if(fast)await dashThrough(j,L,chain);else await j.through([L],chain,100);
 await j.drive([],25);await j.stand(chain,62);
}
export async function toSump(j:SumpNative,fast=false){
 await j.walk(86.5,.22);await j.drive([],10);await j.stand(waves,11);
 if(fast)await dashThrough(j,R,sump);else await j.through([R],sump,100);
 await j.drive([],25);await j.stand(sump,11);
}
export async function fromSump(j:SumpNative,fast=false){
 await j.walk(3.5,.22);await j.drive([],10);await j.stand(sump,11);
 if(fast)await dashThrough(j,L,waves);else await j.through([L],waves,100);
 await j.drive([],25);await j.stand(waves,11);
}
export const control=6.5,engraving=8.5;
export async function arenaDown(j:SumpNative,stroke:Stroke=j.drive){
 await j.walk(4.5,.22);await j.drive([],8);await j.stand(waves,11);
 for(const f of [14,17,20,23,26,29]){
  await stroke([D,J],2);await stroke([],36);await j.stand(waves,f);
 }
 await j.walk(control,.22);await j.drive([],8);await j.stand(waves,29);
}
export async function arenaUp(j:SumpNative){
 await j.walk(4.5,.22);await j.drive([],8);await j.stand(waves,29);
 for(const f of [26,23,20,17,14,11]){await j.drive([J],39);await j.drive([],11);await j.stand(waves,f);}
}
/** Cross the actual bank lips by an ordinary held jump, or recover from the
 * physical hard f32 catch. Nothing changes the authored platform or actors. */
async function bank(j:SumpNative,right:boolean){
 const s=await wavesRead(j.page),target=right?18.5:12.5;
 if(s.f===32&&s.ground){await j.walk(right?16.5:13.5,.22);await hopToward(j.page,j,waves,target,29);return;}
 if(right&&s.x<13){await j.walk(12.5,.22);await hopToward(j.page,j,waves,18.5,29);}
 else if(!right&&s.x>17){await j.walk(18.5,.22);await hopToward(j.page,j,waves,12.5,29);}
 else if(s.x>13&&s.x<18){await j.walk(right?17.5:13.5,.22);if((await wavesRead(j.page)).f===32)await hopToward(j.page,j,waves,target,29);}
}
/** Actual Normal keyboard-equivalent native movement/sword packets. No combat,
 * player, tile, save, or actor mutation. Every packet drives a real game tick;
 * retain actor references to witness accepted HP-to-death even upon teardown. */
async function fightBank(j:SumpNative,right:boolean,leaveLast=false){
 await bank(j,right);
 return j.page.evaluate(({bit,waves,right,leaveLast})=>{
  const g=(window as unknown as W).__game,p=g.scene as Play;
  const t=p.ents.find(e=>'phase'in e&&'round'in e&&'wave'in e) as unknown as Trial|undefined;
  if(!t||p.def.id!==waves||p.save.difficulty!=='normal')throw Error('Expected live Normal mining arena');
  const oldPlayback=g.input.playback,oldIndex=g.input.playIndex,round=t.round;
  const killed=new Map<string,{round:number;i:number;hp:number}>();let ticks=0,minHp=p.hp,tell=false;
  const input=(mask:number)=>{
   if(mask&~(bit.left|bit.right|bit.attack))throw Error('Unexpected arena input');
   const old=t.wave.map(e=>({e,wasDead:e.dead}));g.input.playback=[mask];g.input.playIndex=0;g.update();ticks++;
   minHp=Math.min(minHp,p.hp);
   old.forEach(({e,wasDead},i)=>{if(!wasDead&&e.dead&&e.defeated&&Number.isFinite(e.hp)&&e.hp<=0)killed.set(round+':'+i,{round,i,hp:e.hp});});
  };
  try{
   for(let i=0;i<1300&&t.phase==='live'&&t.round===round;i++){
    const foes=t.wave.filter(e=>!e.dead&&(right?e.cx/16>=18:e.cx/16<13));
    const foe=foes.sort((a,b)=>Math.abs(a.cx-p.player.cx)-Math.abs(b.cx-p.player.cx))[0];
    if(!foe){input(0);break;}
    if(leaveLast&&foes.length===1&&foe.hp<=2)break;
    if(p.hp<=0||p.def.id!==waves)throw Error('Unexpected death or room change');
    if(p.player.state==='hurt'){input(0);continue;}
    if(p.player.onGround&&p.player.bottom/16===32)throw Error('Expected actual dry bank, reached catch');
    const dx=foe.cx-p.player.cx,dir=dx>=0?bit.right:bit.left;
    if(foe.motion==='tell')tell=true;
    if(Math.abs(dx)>26||p.player.facing!==(dx>=0?1:-1)||p.player.cx/16<10){
     input(p.player.cx/16<10?bit.right:dir);continue;
    }
    if(p.attackCd<=0){input(bit.attack);input(0);}else input(0);
   }
   const remaining=t.wave.filter(e=>!e.dead&&(right?e.cx/16>=18:e.cx/16<13));
   if(!leaveLast&&t.phase==='live'&&t.round===round&&remaining.length)throw Error('Bank not cleared '+JSON.stringify({round,right,ticks,hp:p.hp,remaining:remaining.map(e=>e.hp)}));
   return {ticks,minHp,tell,killed:[...killed.values()],deaths:p.save.deaths};
  }finally{g.input.playback=oldPlayback;g.input.playIndex=oldIndex;}
 },{bit:BIT,waves,right,leaveLast});
}
export async function fightNative(j:SumpNative,goal:'win'|'defeat'|'last'='win'){
 if(goal==='defeat'){
  return j.page.evaluate(({bit,waves})=>{
   const g=(window as unknown as W).__game,p=g.scene as Play;
   const before=g.input.playback,old=g.input.playIndex;
   let ticks=0,minHp=p.hp;
   try{
    for(;ticks<4600;){
     if(p.deathT>0)return {ticks,minHp,killed:[] as {round:number;i:number;hp:number}[],deaths:p.save.deaths};
     if(p.def.id!==waves)throw Error('Unexpected transition before death');
     const dx=11.15-p.player.cx/16;
     g.input.playback=[Math.abs(dx)>.2?(dx>0?bit.right:bit.left):0];g.input.playIndex=0;g.update();ticks++;minHp=Math.min(minHp,p.hp);
    }
    throw Error('Actual unsworded defeat not reached');
   }finally{g.input.playback=before;g.input.playIndex=old;}
  },{bit:BIT,waves});
 }
 const parts=[];
 parts.push(await fightBank(j,false));parts.push(await fightBank(j,true));
 await until(j,[],s=>s.actor?.phase==='live'&&s.actor.round===1,125);
 parts.push(await fightBank(j,true));parts.push(await fightBank(j,false,goal==='last'));
 if(goal==='win')await until(j,[],s=>s.actor?.phase==='won',80);
 if(goal==='win')expect(parts.every(p=>p.tell)).toBe(true);
 return {ticks:parts.reduce((n,p)=>n+p.ticks,0),minHp:Math.min(...parts.map(p=>p.minHp)),killed:parts.flatMap(p=>p.killed),deaths:Math.max(...parts.map(p=>p.deaths))};
}
/** New dry collar is deliberately raised at the old wet entrance. Owned Swim
 * can use that old basin; a naked character can retreat dry instead. */
export async function oldBankToSumpCollar(j:SumpNative){
 await j.walk(34.5,.22);await j.stand(sump,11);
 for(const [x,f] of [[31.5,10],[28.5,7],[24.5,4]] as const)await hopToward(j.page,j,sump,x,f);
 await until(j,[L],s=>s.x<=20.5,100);await until(j,[D],s=>s.y>=6.5,130);
 await until(j,[L],s=>s.x<=6.5,220);await j.drive([],40);await j.stand(sump,8);
 await j.walk(3.5,.22);await j.drive([],20);await j.stand(sump,11);
}
export async function sumpCollarToOldBank(j:SumpNative,witness?:(stage:'low'|'full')=>Promise<unknown>){
 await j.walk(4.5,.22);await j.stand(sump,11);
 await hopToward(j.page,j,sump,6.5,8);
 await until(j,[R],s=>s.x>=9.5,110);await until(j,[D],s=>s.y>=6.5,110);
 if(witness){
  await until(j,[R],s=>s.x>=10.5,90);
  for(let n=0;n<620&&(await sumpRead(j.page)).air>60;n+=3){const s=await sumpRead(j.page);await j.drive([s.y<7.5?D:U],3);}
  const low=await sumpRead(j.page);expect(low).toMatchObject({room:sump,headWet:true,hp:5,deaths:0});expect(low.air).toBeGreaterThan(0);expect(low.air).toBeLessThanOrEqual(60);
  await witness('low');
  await until(j,[U],s=>s.air===600,350);expect(await sumpRead(j.page)).toMatchObject({room:sump,headWet:false,air:600,hp:5,deaths:0});
  await witness('full');await until(j,[D],s=>s.y>=6.5,110);
 }
 await until(j,[R],s=>s.x>=20.5,180);
 await j.page.keyboard.down(U);
 try{for(let i=0;i<125&&!(await sumpRead(j.page)).surface;i++)await j.drive([],1);}finally{await j.page.keyboard.up(U);}
 expect((await sumpRead(j.page)).surface).toBe(true);
 await until(j,[R,J],s=>s.x>=24.5,75);
 await until(j,[],s=>s.ground&&s.f===4&&!s.wet,105);
 await j.walk(34.5,.22);await j.drive([],12);await j.stand(sump,11);
}
