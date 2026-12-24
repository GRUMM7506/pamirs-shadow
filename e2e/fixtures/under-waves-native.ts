/** Card 178: actual Retake and native arena movement, read-only battle evidence. */
import {expect,type Page} from '@playwright/test';
import {T} from '../../src/engine/tilemap';
import {BIT} from '../../src/engine/input';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {oldHall} from './under-frame-native';
import {chalkOldBoot,stageBoot,retake,chalk,frame,hall,stage,lower,lowerReturn,retakeToStage,win,D,J,L,R,U} from './under-retake-native';
import {stepDown,straightUp} from './measure-native';

import type {HallNative} from './under-hall-native';

export {retake,chalk,frame,hall,stage,lower,lowerReturn,retakeToStage,win,D,J,L,R,U};
export const waves='x_waves',completed='x_waves_completed',attack='KeyX';
export const dry={ground:true,hp:5,deaths:0,wet:false,air:600,clip:false};
export async function oldRetake(page:Page,kit:SaveData['abilities']=['double'],extra:Partial<SaveData>={}){
 const j=await chalkOldBoot(page,kit,{room:retake,saveId:retake,visited:[...oldHall.visited,frame,chalk,retake],...extra});
 return {...j,stand:async(id:string,bottom:number)=>{const s=await j.state();expect(s).toMatchObject({room:id,bottom,grounded:true,wet:false,air:600,deaths:0});expect(s.hp).toBeGreaterThan(0);return s;}};
}
export async function oldRetakeNoDouble(page:Page,extra:Partial<SaveData>={}){
 return stageBoot(page,retake,{room:retake,saveId:retake,bosses:['tigran'],visited:[hall,stage,retake],abilities:[],coins:73,...extra},'en');
}
type Shadow={cx:number;cy:number;hp:number;dead:boolean;defeated:boolean;facing:number;touchDamage:number;motion:string;pending:{due:number;dir:number;vx:number;vy:number}|null;replayed:boolean|number};
type Trial={phase:string;round:number;clock:number;recordedJumps:number;wave:Shadow[]};
export function wavesRead(page:Page,frames=0){
 return page.evaluate(({waves,retake,T,completed,frames})=>{
  const g=(window as unknown as {__game:Game}).__game,p=g.scene as Play,z=p.player;
  const actor=p.ents.find(e=>'phase'in e&&'round'in e&&'clock'in e&&'wave'in e) as unknown as Trial|undefined;
  const killed:{round:number;i:number;hp:number}[]=[];
  let replay=false,minHp=p.hp;
  for(let n=0;n<frames;n++){
   const old=actor?[...actor.wave]:[],round=actor?.round??-1;
   g.update();minHp=Math.min(minHp,p.hp);
   for(let i=0;i<old.length;i++){const e=old[i]!;if(e.dead&&e.defeated&&Number.isFinite(e.hp)&&e.hp<=0)killed.push({round,i,hp:e.hp});}
   if(actor?.wave.some(e=>e.motion==='replay'&&!e.dead))replay=true;
  }
  const gates=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
   [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active}]:[]);
  const rock=(x:number,y:number,w:number,h:number)=>Array.from({length:w*h},(_,i)=>p.map.get(x+i%w,y+Math.floor(i/w))).every(c=>c===T.SOLID);
  return {room:p.def.id,x:z.cx/16,f:z.bottom/16,ground:z.onGround,wet:z.inWater,air:z.air,clip:p.map.solidRect(z.x,z.y,z.body.w,z.body.h),
    hp:p.hp,deaths:p.save.deaths,deathT:p.deathT,respawnT:p.respawnT,mode:z.state,facing:z.facing,attackCd:p.attackCd,light:p.light,
    abilities:[...p.save.abilities],coins:p.save.coins,collected:[...p.save.collected],bosses:[...p.save.bosses],flags:{...p.save.flags},
    visits:[...p.save.visited],saveId:p.save.saveId,saveRoom:p.save.room,stops:p.ents.filter(e=>'saveId'in e&&'sitting'in e).length,
    proof:p.save.flags[completed]??0,actor:actor?{phase:actor.phase,round:actor.round,clock:actor.clock,recordedJumps:actor.recordedJumps,wave:actor.wave.map(e=>({x:e.cx/16,y:e.cy/16,hp:e.hp,dead:e.dead,defeated:e.defeated,face:e.facing,motion:e.motion,touch:e.touchDamage,pending:e.pending,replayed:e.replayed}))}:null,
    killed,replay,minHp,toast:p.toast?.raw??p.toast?.text??null,locked:p.lockedDoors,boss:!!p.bossActive,gates,
    roof:p.def.id===waves?Array.from({length:4},(_,i)=>p.map.get(43+i,0)):p.def.id===retake?Array.from({length:4},(_,i)=>p.map.get(103+i,50)):null,
    cut:p.def.id===waves?rock(0,6,1,5):null,preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null};
 },{waves,retake,T,completed,frames});
}
export async function watch(j:HallNative,keys:string[],frames=1){
 for(const key of keys)await j.page.keyboard.down(key);
 try{return await wavesRead(j.page,frames);}
 finally{for(const key of keys)await j.page.keyboard.up(key);}
}
export async function waveUntil(j:HallNative,ok:(s:Awaited<ReturnType<typeof wavesRead>>)=>boolean,limit=400,chunk=3){
 for(let n=0;n<=limit;n+=chunk){const s=await wavesRead(j.page);if(ok(s))return s;await watch(j,[],chunk);}
 throw Error('Native Waves wait expired '+JSON.stringify(await wavesRead(j.page)));
}
export async function retakeToWaves(j:HallNative){
 await lower(j);await j.walk(104.5,.22);await j.stand(retake,47);
 await j.through([D,J],waves,100);await j.drive([],25);await j.stand(waves,3);
}
export async function wavesLower(j:HallNative){
 await j.walk(44.5,.22);
 for(const f of [7,11])await stepDown(j,waves,f);
 await j.walk(32.5,.22);
 for(const f of [14,17,20,23,26,29,31])await stepDown(j,waves,f);
 await j.walk(36.5,.22);await j.stand(waves,31);
}
export async function wavesReturn(j:HallNative){
 await j.walk(32.5,.22);
 for(const f of [29,26,23,20,17,14,11])await straightUp(j,waves,f);
 await j.walk(44.5,.22);
 for(const f of [7,3])await roofDouble(j,f);
 await j.through([J],retake,70);await j.drive([],25);await j.stand(retake,47);
}
export async function roofDouble(j:HallNative,f:number){
 await j.drive([],2);let spent:boolean;
 // Actual fresh second jump at tick18, on the wide true roof shaft.
 await j.drive([J],17);await j.drive([],1);
 await j.page.keyboard.down(J);
 try{
  const before=await j.page.evaluate(()=>{const p=(window as unknown as {__game:Game}).__game.scene as Play;return p.player.doubleAvail;});
  await j.drive([],1);
  const after=await j.page.evaluate(()=>{const p=(window as unknown as {__game:Game}).__game.scene as Play;return p.player.doubleAvail;});
  spent=before&&!after;
  await j.drive([],19);
 }finally{await j.page.keyboard.up(J);}
 await j.drive([],45);expect(spent).toBe(true);await j.stand(waves,f);
}
export async function clapper(j:HallNative){
 await j.walk(36.5,.22);await j.stand(waves,31);
 await j.drive([],4);await j.drive([U],1);await j.drive([],3);return wavesRead(j.page);
}
/** Walk straight across the entrance threshold, stop before the first warned lunge. */
export async function enterCombat(j:HallNative){
 await j.page.keyboard.down(R);
 try{for(let i=0;i<65;i++){const s=await wavesRead(j.page,1);if(s.x>=39.25)break;}}
 finally{await j.page.keyboard.up(R);}
 await j.drive([],2);
 const s=await wavesRead(j.page);expect(s.x).toBeGreaterThanOrEqual(39.25);expect(s.ground).toBe(true);expect(s.mode).toBe('normal');
 return s;
}
/** Same native input-mask interface used by the existing full Stage battle.
 * No player, entity or Save mutation: only actual g.update with movement/sword. */
export async function fightWaves(j:HallNative,goal:'win'|'defeat'='win'){
 return j.page.evaluate(({bit,completed,waves,goal})=>{
  const g=(window as unknown as {__game:Game}).__game,p=g.scene as Play;
  const t=p.ents.find(e=>'phase'in e&&'round'in e&&'clock'in e&&'wave'in e) as unknown as Trial|undefined;
  if(!t||p.def.id!==waves||p.save.difficulty!=='normal')throw Error('Expected actual Normal arena');
  const oldPlayback=g.input.playback,oldIndex=g.input.playIndex;
  const kills=new Map<string,{round:number;i:number;hp:number}>();let ticks=0,minHp=p.hp,replayed=false,attackWait=0,enteredRound=-1;
  const input=(mask:number)=>{
   if(mask&~(bit.left|bit.right|bit.attack))throw Error('Unsupported arena input');
   const old=[...t.wave],round=t.round;g.input.playback=[mask];g.input.playIndex=0;g.update();ticks++;
   minHp=Math.min(minHp,p.hp);replayed||=t.wave.some(e=>e.motion==='replay'&&!e.dead);
   old.forEach((e,i)=>{if(e.dead&&e.defeated&&Number.isFinite(e.hp)&&e.hp<=0)kills.set(round+':'+i,{round,i,hp:e.hp});});
  };
  try{
   for(;ticks<4600;){
    if(goal==='defeat'&&p.deathT>0)return {ticks,minHp,replayed,kills:[...kills.values()],deaths:p.save.deaths};
    if(goal==='win'&&t.phase==='idle'&&p.save.flags[completed]===1)return {ticks,minHp,replayed,kills:[...kills.values()],deaths:p.save.deaths};
    if(p.hp<=0||p.def.id!==waves)throw Error('Unexpected defeat/room change');
    if(t.phase==='warning'){input(0);continue;}
    if(t.phase!=='live')throw Error('Unexpected retirement before goal');
    if(t.round!==enteredRound){enteredRound=t.round;attackWait=0;for(let i=0;i<65&&p.player.cx/16<39.25;i++)input(bit.right);input(0);input(0);}
    attackWait=Math.max(0,attackWait-1);
    const foe=t.wave.filter(e=>!e.dead).sort((a,b)=>Math.abs(a.cx-p.player.cx)-Math.abs(b.cx-p.player.cx))[0];
    if(!foe){input(0);continue;}
    const dx=foe.cx-p.player.cx,dir=dx>0?bit.right:bit.left;
    if(goal==='defeat'){input(Math.abs(dx)>15?dir:0);continue;}
    if(Math.abs(dx)>30||p.player.facing!==(dx>0?1:-1)){input(dir);continue;}
    if(Math.abs(dx)<8){input(dx>0&&p.player.cx/16>38.7?bit.left:bit.right);continue;}
    if(attackWait===0){input(bit.attack);attackWait=18;}else input(0);
   }
   throw Error('Native Waves battle limit '+JSON.stringify({ticks,hp:p.hp,phase:t.phase,round:t.round,x:p.player.cx/16,kills:[...kills.values()]}));
  }finally{g.input.playback=oldPlayback;g.input.playIndex=oldIndex;}
 },{bit:BIT,completed,waves,goal});
}
