/** Native read-only probes for 158. Movement is always through real input, not body mutation. */
import {expect,type Page} from '@playwright/test';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import {reachSpoorTracks,SPOOR,WAVES,spoorArchive} from './spoor-native';
import {reedBoot,reedDrop,type ReedNative} from './reed-native';
import {L,R,U,J} from './well-native';
import {hopToward} from './road-native';
import {straightUp} from './measure-native';

export const BELT_PATTERN='t_waves_belt_pattern';
export const safeYard={hp:5,ground:true,wet:false,clip:false,deaths:0};
export const yardHistory=[...spoorArchive.visited,SPOOR];
export const netRoof=[13,14,15,16];
type W=Window&{__game:Game};

export async function yardFromSpoor(page:Page){
  const j=await reedBoot(page,SPOOR,{...spoorArchive,visited:yardHistory,abilities:['double']});
  await j.boot();await j.stand(SPOOR,11);
  return j;
}

export function yardTerrain(page:Page){
  return page.evaluate(({yard,roof,stone,empty})=>{
    const p=(window as unknown as W).__game.scene as Play,h=p.player;
    const adj=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent;
    return {room:p.def.id,x:h.cx/16,y:h.cy/16,feet:h.bottom/16,ground:h.onGround,wet:h.inWater,
      hp:p.hp,clip:p.map.solidRect(h.body.x,h.body.y,h.body.w,h.body.h),deaths:p.save.deaths,
      abilities:[...p.save.abilities],flags:{...p.save.flags},coins:p.save.coins,visited:[...p.save.visited],
      ending:p.save.ending,locked:p.lockedDoors,preview:adj?.current?.room.id??null,
      netMark:p.ents.some(e=>'to'in e&&e.to==='t_net'),netRock:p.def.id===yard&&roof.every(x=>p.map.get(x,0)===stone),
      netMouth:p.def.id===yard&&roof.every(x=>p.map.get(x,0)===empty),
      toast:p.toast?.text??null,modal:p.modal!==null};
  },{yard:WAVES,roof:netRoof,stone:T.SOLID,empty:T.EMPTY});
}

export async function spoorEastToYardBank(j:ReedNative){
  await reachSpoorTracks(j);
  await j.walk(25.5,.22);
  for(const floor of [14,17,20,23,26,28,31,34,37,40,43])await reedDrop(j,SPOOR,floor);
  await j.walk(9.5,.22);await j.stand(SPOOR,43);
  await j.walk(6.5,.22);await j.stand(SPOOR,44);
  await j.walk(3.75,.23);await j.stand(SPOOR,45);
}
export async function enterYard(j:ReedNative){
  await j.through([L],WAVES,115);await j.drive([],18);await j.stand(WAVES,11);
}
export async function leaveYard(j:ReedNative){
  await j.through([R],SPOOR,145);await j.drive([],18);await j.stand(SPOOR,45);
}
export async function climbSpoorFromYard(j:ReedNative){
  await j.walk(3.75,.22);await hopToward(j.page,j,SPOOR,6.4,44);
  await hopToward(j.page,j,SPOOR,8.7,43);await j.walk(25.5,.22);await j.stand(SPOOR,43);
  for(const floor of [40,37,34,31,28,26,23,20,17,14,11])await straightUp(j,SPOOR,floor);
}
export async function yardGroundedUp(j:ReedNative,x:number,held=1){
  await j.walk(x,.20);await j.drive([],4);await j.stand(WAVES,11);
  expect((await yardTerrain(j.page)).x).toBeCloseTo(x,0);
  await j.drive([U],held);
}

/** Read-only real actor telemetry. Keep old wave object references across updates
 * so the proof sees the actual damage-to-death even if the controller resets. */
export function yardActor(page:Page,frames=0){
  return page.evaluate(({frames,key,room})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    type Runner={direction:number;cx:number;hp:number;dead:boolean;touchDamage:number;state:number;facing:number;windup:number;stun:number};
    const trial=p.ents.find(e=>'round'in e&&'wave'in e&&'warning'in e) as unknown as {
      phase:'idle'|'warning'|'live';round:0|1;warning:number;wave:Runner[];
    }|undefined;
    if(!trial)throw Error('no real wave controller in '+p.def.id);
    const deaths:Record<string,{id:string;hp:number;round:number;dir:number}>=Object.create(null);
    for(let t=0;t<frames&&(g.scene as Play).def.id===room;t++){
      const before=[...trial.wave],round=trial.round;
      g.update();
      for(const [index,e] of before.entries())if(e.dead&&e.hp<=0)deaths[round+':'+index]={id:round+':'+index,hp:e.hp,round,dir:e.direction};
    }
    return {phase:trial.phase,round:trial.round,warning:trial.warning,
      wave:trial.wave.map(e=>({dir:e.direction,x:e.cx/16,hp:e.hp,dead:e.dead,touch:e.touchDamage,state:e.state,windup:e.windup,stun:e.stun})),
      actualDeaths:Object.values(deaths),pattern:p.save.flags[key]??0,light:p.light,hp:p.hp,deaths:p.save.deaths,
      x:p.player.cx/16,f:p.player.bottom/16,ground:p.player.onGround,facing:p.player.facing,
      attack:!!p.attack,attackCd:p.attackCd,castCd:p.castCd,mode:p.player.state,toast:p.toast?.text??null,locked:p.lockedDoors};
  },{frames,key:BELT_PATTERN,room:WAVES});
}
export async function watchWave(j:ReedNative,keys:readonly string[],frames:number){
  for(const key of keys)await j.page.keyboard.down(key);
  try{return await yardActor(j.page,frames);}
  finally{for(const key of keys)await j.page.keyboard.up(key);}
}
export async function waitWave(j:ReedNative,phase:'idle'|'warning'|'live',round:0|1,limit=64){
  for(let t=0;t<=limit;t++){
    const state=await yardActor(j.page);
    if(state.phase===phase&&state.round===round)return state;
    await j.drive([],1);
  }
  throw Error('No actual '+phase+'/'+round+' within '+limit+': '+JSON.stringify(await yardActor(j.page)));
}

/** Ordinary sword/throw input only, guided by the visible actors/telegraphs.
 * The standard charged projectile does not require an unlocked ability. */
export async function fightYardRound(j:ReedNative,round:0|1){
  const killed=new Map<string,{id:string;hp:number;round:number;dir:number}>();
  let minHp=5,threat=0,t=0;
  for(;t<1900;){
    const s=await yardActor(j.page);
    expect(s.deaths).toBe(0);
    expect(s.hp).toBeGreaterThan(0);
    if(s.phase!=='live'||s.round!==round){
      expect([...killed.values()],JSON.stringify({s,t,threat})).toHaveLength(2);
      return {kills:[...killed.values()],minHp,threat,t};
    }
    const alive=s.wave.filter(e=>!e.dead);
    const foe=alive.sort((a,b)=>Math.abs(a.x-s.x)-Math.abs(b.x-s.x))[0];
    const dx=foe?foe.x-s.x:0,d=Math.abs(dx),dir=dx<0?L:R;
    const toward=s.facing===(dx<0?-1:1);
    let keys:string[]=[],frames=5;
    if(foe&&s.mode==='normal'){
      if(s.hp<=3&&s.x>70.1&&s.ground&&s.light>=1&&!s.attack){keys=['KeyR'];frames=54;}
      else if(s.ground&&s.castCd<=0&&s.light>=1&&d>=2.35&&d<13&&toward){keys=['KeyF'];frames=6;}
      else if(d<=2.3&&s.attackCd<=1&&toward){keys=['KeyX'];frames=6;}
      else if(s.ground&&foe.state===2&&foe.touch>0&&d<2&&s.x<=70&&s.x>32){
        keys=[s.x<64?R:L,J];frames=13;threat++;
      }else if(!toward&&d>=.65&&d<2.8){keys=[dir];frames=1;}
      else if(d>1.55&&s.x+Math.sign(dx)*.55>30.4&&s.x+Math.sign(dx)*.55<80.2){keys=[dir];frames=d>4?12:3;}
    }
    const next=await watchWave(j,keys,frames);t+=frames;
    for(const entry of next.actualDeaths)if(entry.round===round)killed.set(entry.id,entry);
    minHp=Math.min(minHp,next.hp);
    if(keys.includes('KeyX')||keys.includes('KeyF')||keys.includes(J)){
      const released=await watchWave(j,[],2);t+=2;
      for(const entry of released.actualDeaths)if(entry.round===round)killed.set(entry.id,entry);
      minHp=Math.min(minHp,released.hp);
    }
  }
  throw Error('Live wave was not cleared by real normal input: '+JSON.stringify({round,minHp,t,killed:[...killed],end:await yardActor(j.page)}));
}
