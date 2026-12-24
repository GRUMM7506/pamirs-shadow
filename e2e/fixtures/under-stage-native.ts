/** 140: actual Hall→Stage inputs, read-only actor and checkpoint evidence. */
import {expect,type Page} from '@playwright/test';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {Lang} from '../../src/game/settings';
import type {SaveData} from '../../src/game/save';
import type {Tigran} from '../../src/game/entities/tigran';
import {awaitNewRed,hallBoot,hallWalkWest,hall,restAtBed,safe,stage,standFromBed,
  type HallNative} from './under-hall-native';
import {hopToward} from './road-native';
import {walkDropEast} from './under-drop-native';
import {J,L,R,U} from './well-native';

export {hall,stage,safe,restAtBed,standFromBed};
export const retake='x_retake',win='boss:tigran',heard='seen:overtime';
export const normalStage={hp:5,ground:true,wet:false,air:600,clip:false};
// Legal late-game Continue fixture: ten heart shards (five hearts), five
// vessel receipts, three notch purchases, Pomegranate adds the eleventh HP.
export const earnedHp=11;
export const earnedStage={difficulty:'easy',maxHp:10,heartShards:10,lightMax:8,slotsMax:6,
  abilities:['dash','pogo','wall','swim','light','double','hook'],bosses:['leopard','boar'],
  flags:{'shop:slot0':1,'shop:slot1':1,'shop:slot3':1},
  amulets:['blade','quick','long','pomegranate'],equipped:['blade','quick','long','pomegranate'],collected:[...hallReceiptsItems(),
    'heart:k_pool:27,9','heart:k_fann_return:8,12','heart:p_glacier:36,8','heart:p_star:4,14','heart:t_swamp:16,15','heart:t_den:3,14',
    'vessel:k_root:39,8','vessel:c_night_yard:15,2','vessel:c_metro:57,9','vessel:r_watch:14,2','vessel:a_salt:15,15',
    'heart:c_tower:24,6','heart:c_laundry_walkways:2,2','heart:v_falls:15,5','heart:v_top:13,7']} satisfies Partial<SaveData>;
function hallReceiptsItems(){return ['historic:stage-compatibility-item'];}
export const authoredStage='1111/0001';
export const hallReceipts={visited:[hall],collected:hallReceiptsItems(),coins:0};
type W=Window&{__game:Game};
export type ObservedTigran=Omit<Tigran,'encore'|'mt'|'talkS'|'stance'|'gone'|'ax'|'ay'|'floor'|'pass'|'restT'|'bx'|'by'|'low'|'t0'|'t1'|'hi'|'hist'> & {
  encore:boolean; mt:number; talkS:number; stance:number; gone:boolean; ax:number; ay:number; floor:number;
  pass:number;restT:number;bx:number;by:number;low:boolean;t0:number;t1:number;hi:number;hist:Float32Array;
  battleDeck?:{x:readonly[number,number];top:number;floor:number;pad:number};
  lagDestination?:readonly[number,number]|null;
};

export async function stageBoot(page:Page,room=hall,old:Partial<SaveData>={},lang:Lang='ru'){
  const j=await hallBoot(page,room,{...hallReceipts,...old,visited:old.visited??(room===hall?[hall]:[]),
    flags:{'fixture:unrelated':9,...old.flags}},lang);
  // Stage checks true HP at the approach and at payout separately; this
  // movement primitive works after a valid nonlethal fight as well as at HP5.
  return {...j,stand:async(id:string,bottom:number)=>{
    const s=await j.state();
    expect(s,JSON.stringify(s)).toMatchObject({room:id,bottom,grounded:true,wet:false,air:600,deaths:0});
    expect(s.hp).toBeGreaterThan(0);
    return s;
  }};
}

export function stageRead(page:Page,render=false){
  return page.evaluate(({render,hall,stage,win,heard,retake,rock})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,z=p.player;
    if(render)g.render(1);
    const a=p.ents.find(e=>'bossId'in e&&e.bossId==='tigran') as ObservedTigran|undefined;
    const m=p.modal as unknown as {i?:number;t?:number;script?:readonly {who:string;text:string}[];shown?:string;peek?:number}|null;
    const labels=(p as unknown as {labels:unknown[]}).labels.length;
    const adj=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null;
    const gates=p.map.solids.filter(s=>s.active&&!s.oneWay).map(s=>[s.x/16,s.y/16,s.w/16,s.h/16]);
    const col=(x:number,y:number)=>Array.from({length:5},(_,i)=>p.map.get(x,y+i));
    const row=(x:number,y:number)=>Array.from({length:4},(_,i)=>p.map.get(x+i,y));
    return {room:p.def.id,x:z.cx/16,feet:z.bottom/16,ground:z.onGround,wet:z.inWater,air:z.air,
      clip:p.map.solidRect(z.x,z.y,z.body.w,z.body.h),hp:p.hp,alive:z.state!=='dead',px:z.body.x,py:z.body.y,velocity:[z.body.vx,z.body.vy],
      state:z.state,deathT:p.deathT,respawnT:p.respawnT,deaths:p.save.deaths,hits:p.hitsTaken,light:p.light,coins:p.save.coins,
      checkpoint:p.save.saveId,visits:[...p.save.visited],abilities:[...p.save.abilities],bosses:[...p.save.bosses],collected:[...p.save.collected],flags:{...p.save.flags},
      victory:p.save.flags[win]??0,heard:p.save.flags[heard]??0,realLocked:p.lockedDoors,gates,
      active:p.bossActive!==null,temporaryBanner:p.victory?.head??null,interludeBanner:p.banner?.title??null,visualFlash:p.flash,flashes:g.settings.flashes,
      canvasW:(document.getElementById('game') as HTMLCanvasElement).width,adj,labels,lang:g.settings.lang,
      hallEast:p.def.id===hall?col(119,6):null,stageWest:p.def.id===stage?col(0,6):null,
      futureStone:p.def.id===stage?row(103,33).every(n=>n===rock):null,future:p.save.visited.includes(retake),
      retakeAperture:p.def.id===stage?row(103,33):null,
      retakeGate:p.def.id===stage?p.map.solids.find(s=>s.x===103*16&&s.y===33*16&&s.w===4*16&&s.h===16)?.active??null:null,
      retakeCurtain:p.def.id===stage?p.map.solids.find(s=>s.x===89*16&&s.y===8*16&&s.w===16&&s.h===7*16)?.active??null:null,
      loot:p.ents.flatMap(e=>!e.dead&&'value'in e&&'vx'in e&&!e.enemy&&typeof e.value==='number'?[{x:e.cx/16,y:e.cy/16,value:e.value}]:[]),
      roomShape:p.def.footprint?.join('/')??null,visibleStage:a?!a.gone:null,
      boss:a?{x:a.cx/16,y:a.cy/16,hp:a.hp,max:a.maxHp,round:a.phase,move:a.state,beat:a.mt,tell:a.windup,
        awake:a.awake,intro:a.introT,dying:a.dyingT,encore:a.encore,talk:a.talkS,floor:a.floor/16,
        marks:[a.ax/16,a.ay/16],deck:a.battleDeck??null,lag:a.lagDestination??null}:null,
      dialogue:m?.script?{line:m.i??0,text:m.script[m.i??0]?.text??'',size:m.script.length,t:m.t??0}:null,modal:!!m};
  },{render,hall,stage,win,heard,retake,rock:T.SOLID});
}
export type StageState=Awaited<ReturnType<typeof stageRead>>;

export async function stageUntil(j:HallNative,keys:string[],ok:(s:StageState)=>boolean,budget=180,batch=2){
  let s=await stageRead(j.page);
  for(let n=0;n<budget&&!ok(s);n+=batch){await j.drive(keys,batch);s=await stageRead(j.page);}
  expect(ok(s),JSON.stringify(s)).toBe(true);
  return s;
}

/** Published Hall's real low walk dodges BOTH live missiles before the right stair. */
export async function acrossHallToStage(j:HallNative){
  const initial=await stageRead(j.page);
  await j.walk(27.5,.22);await j.drive([],18);await j.stand(hall,14);
  await j.walk(29.5,.22);
  await hopToward(j.page,j,hall,33.5,11);
  expect((await walkDropEast(j.page,55.55,180)).hp).toBe(initial.hp);
  await expect.poll(async()=>{
    const seen=await j.page.evaluate(()=>{
      const p=(window as unknown as W).__game.scene as Play;
      return p.ents.some(e=>!e.dead&&'friendly'in e&&'color'in e&&e.color==='#e23a4b'&&e.w===6);
    });
    if(!seen)await j.drive([],1);
    return seen;
  },{timeout:10000,intervals:[20,20,20]}).toBe(true);
  expect((await walkDropEast(j.page,67.5,150)).hp).toBe(initial.hp);
  await hopToward(j.page,j,hall,72.25,11);
  await j.walk(94.5,.22);await j.drive([],16);await j.stand(hall,13);
  await j.walk(95.5,.22);await hopToward(j.page,j,hall,99.5,11);
  await j.walk(116.5,.23);
  const before=await stageRead(j.page,true);
  expect(before).toMatchObject({room:hall,feet:11,...normalStage,hp:initial.hp,adj:null,abilities:initial.abilities});
}
export async function enterStage(j:HallNative){
  const initial=await stageRead(j.page);
  await acrossHallToStage(j);
  await j.through([R],stage,100);
  await j.drive([],18);
  expect(await stageRead(j.page,true)).toMatchObject({room:stage,feet:11,...normalStage,hp:initial.hp,roomShape:authoredStage,active:false,realLocked:false,
    boss:{awake:false,intro:0}});
}

export async function approachChallenge(j:HallNative){
  const initial=await stageRead(j.page);
  await j.walk(34.5,.22);await j.drive([],16);
  expect(await stageRead(j.page,true)).toMatchObject({room:stage,feet:15,...normalStage,hp:initial.hp,active:false,realLocked:false});
}
export async function startChallenge(j:HallNative){
  await approachChallenge(j);
  await j.drive([U],1);
  return stageUntil(j,[],s=>s.active&&!!s.boss?.awake&&s.realLocked,60,1);
}

export async function enterAtRealCombatTempo(j:HallNative){
  await acrossHallToStage(j);
  await j.through([R],stage,100);
  await j.drive([],6);
  await stageUntil(j,[R],s=>s.room===stage&&s.x>=34.45,360,1);
  await j.drive([],10);
  const idle=await stageRead(j.page);
  expect(idle).toMatchObject({room:stage,feet:15,ground:true,active:false,realLocked:false});
  await j.drive([U],1);await j.drive([],2);
  expect(await stageRead(j.page)).toMatchObject({room:stage,active:true,realLocked:true,boss:{awake:true}});
}

export async function returnHall(j:HallNative){
  const s=await stageRead(j.page);
  if(s.feet===15){
    await j.walk(27.5,.22);await hopToward(j.page,j,stage,23.5,13);
  }
  if((await stageRead(j.page)).feet===13){
    await j.walk(22.7,.22);await hopToward(j.page,j,stage,19.5,11);
  }
  await j.through([L],hall,250);await j.drive([],18);
  return stageRead(j.page,true);
}

export async function goBackToHallBed(j:HallNative){
  await j.walk(87.5,.22);await j.stand(hall,13);
  await hopToward(j.page,j,hall,84.5,11);
  await hallWalkWest(j,72.65);
  expect(await awaitNewRed(j)).toMatchObject({red:true,hp:5});
  await hallWalkWest(j,41.6);
  await hopToward(j.page,j,hall,38.4,11);
  await hallWalkWest(j,27.4);await j.drive([],18);
  await hopToward(j.page,j,hall,22.6,11);
  await j.walk(20.5,.23);
}

// The false curtain is downtime, not a reward or a health reset. Only the
// native held Heal consumes real stored Light here before the next round.
export async function breatheDuringCurtain(j:HallNative){
  const before=await stageRead(j.page);
  await j.drive([],10);
  await j.drive(['KeyR'],175);
  const after=await stageRead(j.page);
  expect(after).toMatchObject({room:stage,victory:0,coins:0,realLocked:true,boss:{move:14}});
  expect(after.hp).toBeGreaterThanOrEqual(before.hp);
  if(after.hp>before.hp)expect(after.light).toBeLessThan(before.light);
  return after;
}

export async function advanceOvertimeDialogue(j:HallNative){
  const speech=await stageUntil(j,[],s=>s.dialogue!==null,400,2);
  expect(speech.dialogue?.size).toBeGreaterThan(1);
  expect(speech.realLocked).toBe(true);
  for(let n=0;n<75;n++){
    if(!(await stageRead(j.page)).dialogue)return speech;
    await j.drive([],12);await j.drive(['Enter'],1);
  }
  throw Error('Live encounter speech did not complete');
}

export async function standOneRealJumpFromTheBank(j:HallNative,floor:number){
  await j.drive([J],31);await j.drive([],19);
  return j.stand(stage,floor);
}
